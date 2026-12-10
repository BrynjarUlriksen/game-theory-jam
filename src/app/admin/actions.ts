"use server";

import { and, eq } from "drizzle-orm";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import * as t from "@/db/schema";
import { getPlayer, playerIds } from "@/config/players";
import { agendaFromTemplate, gamesFromTemplate, getTemplate, media, meetingInfoFromTemplate, mellomspillTemplates, plays } from "@/config/games";
import { audit } from "@/lib/audit";
import { requireAdmin } from "@/lib/auth";

// Every admin write: requireAdmin() first, audit() after.

const str = (f: FormData, k: string) => {
  const v = String(f.get(k) ?? "").trim();
  return v === "" ? null : v;
};
const int = (f: FormData, k: string) => {
  const v = str(f, k);
  if (v === null) return null;
  const n = Number(v);
  return Number.isInteger(n) ? n : null;
};
const required = (v: string | null, name: string) => {
  if (!v) throw new Error(`${name} mangler`);
  return v;
};
const dateTime = (f: FormData, k: string) => {
  const v = str(f, k);
  return v ? new Date(v) : null;
};
const player = (v: string | null) => (v && getPlayer(v) ? v : null);

const meetingStatuses = ["planlagt", "live", "ferdig"] as const;
const gameStatuses = ["planlagt", "aapen", "ferdig"] as const;
const gameModes = ["mobil", "manuell"] as const;
function oneOf<T extends string>(v: string | null, allowed: readonly T[], fallback: T): T {
  return allowed.includes(v as T) ? (v as T) : fallback;
}

/* ---------- Meetings ---------- */

function meetingFields(f: FormData) {
  return {
    number: int(f, "number") ?? 0,
    title: required(str(f, "title"), "Tittel"),
    date: str(f, "date"),
    location: str(f, "location"),
    theme: str(f, "theme"),
    status: oneOf(str(f, "status"), meetingStatuses, "planlagt"),
    summary: str(f, "summary"),
    rules: str(f, "rules"),
    theory: str(f, "theory"),
    taskUrl: url(str(f, "taskUrl")),
  };
}

/** Only http(s) links, so a typo cannot become a javascript: link. */
function url(v: string | null) {
  if (!v) return null;
  const withScheme = /^https?:\/\//i.test(v) ? v : `https://${v}`;
  try {
    const u = new URL(withScheme);
    return u.protocol === "http:" || u.protocol === "https:" ? u.toString() : null;
  } catch {
    return null;
  }
}

export async function createMeeting(f: FormData) {
  await requireAdmin();
  const values = meetingFields(f);
  const [row] = await db.insert(t.meeting).values(values).returning({ id: t.meeting.id });
  await audit("meeting.create", { id: row.id, ...values });
  redirect(`/admin/moter/${row.id}`);
}

export async function updateMeeting(id: number, f: FormData) {
  await requireAdmin();
  const values = meetingFields(f);
  await db.update(t.meeting).set(values).where(eq(t.meeting.id, id));
  await audit("meeting.update", { id, ...values });
  refresh();
}

export async function deleteMeeting(id: number) {
  await requireAdmin();
  const [row] = await db.delete(t.meeting).where(eq(t.meeting.id, id)).returning();
  await audit("meeting.delete", { id, number: row?.number, title: row?.title });
  redirect("/admin/moter");
}

export async function saveAttendance(meetingId: number, f: FormData) {
  await requireAdmin();
  const present = new Set(f.getAll("present").map(String));
  await db.transaction(async (tx) => {
    await tx.delete(t.meetingPlayer).where(eq(t.meetingPlayer.meetingId, meetingId));
    await tx
      .insert(t.meetingPlayer)
      .values(playerIds.map((playerId) => ({ meetingId, playerId, present: present.has(playerId) })));
  });
  await audit("attendance.save", { meetingId, present: [...present] });
  refresh();
}

/* ---------- Games ---------- */

/** Play format and medium; unknown keys are stored as null. */
function formatFields(f: FormData) {
  const p = str(f, "play");
  const m = str(f, "medium");
  return { play: p && p in plays ? p : null, medium: m && m in media ? m : null };
}

const tplName = (f: FormData) => mellomspillTemplates.find((x) => x.name === str(f, "template"))?.name ?? null;
const tplRules = (f: FormData) => mellomspillTemplates.find((x) => x.name === str(f, "template"))?.rules ?? null;

export async function createGame(meetingId: number | null, f: FormData) {
  await requireAdmin();
  const kind = meetingId === null ? "mellomspill" : "kveld";
  const values = {
    meetingId,
    kind,
    name: required(str(f, "name") ?? tplName(f), "Navn"),
    mode: oneOf(str(f, "mode"), gameModes, "manuell"),
    order: int(f, "order") ?? 0,
    rulesText: str(f, "rulesText") ?? tplRules(f),
    ...(meetingId === null ? { play: "alle", medium: "app" } : formatFields(f)),
    beforeMeetingNumber: kind === "mellomspill" ? int(f, "beforeMeetingNumber") : null,
    gameMasterId: kind === "kveld" ? player(str(f, "gameMasterId")) : null,
  } as const;
  const [row] = await db.insert(t.game).values(values).returning({ id: t.game.id });

  // Evening games start with everyone marked present at the meeting.
  if (meetingId !== null) {
    const present = await db
      .select({ playerId: t.meetingPlayer.playerId })
      .from(t.meetingPlayer)
      .where(and(eq(t.meetingPlayer.meetingId, meetingId), eq(t.meetingPlayer.present, true)));
    if (present.length > 0) {
      await db.insert(t.gamePlayer).values(present.map((p) => ({ gameId: row.id, playerId: p.playerId })));
    }
  }
  await audit("game.create", { id: row.id, ...values });
  redirect(`/admin/spill/${row.id}`);
}

export async function updateGame(id: number, f: FormData) {
  await requireAdmin();
  const [existing] = await db.select().from(t.game).where(eq(t.game.id, id));
  if (!existing) throw new Error("Spillet finnes ikke");
  const values = {
    name: required(str(f, "name"), "Navn"),
    mode: oneOf(str(f, "mode"), gameModes, "manuell"),
    order: int(f, "order") ?? 0,
    status: oneOf(str(f, "status"), gameStatuses, "planlagt"),
    rulesText: str(f, "rulesText"),
    ...formatFields(f),
    gameMasterId: existing.kind === "kveld" ? player(str(f, "gameMasterId")) : null,
    beforeMeetingNumber: existing.kind === "mellomspill" ? int(f, "beforeMeetingNumber") : null,
    opensAt: existing.kind === "mellomspill" ? dateTime(f, "opensAt") : null,
    closesAt: existing.kind === "mellomspill" ? dateTime(f, "closesAt") : null,
  };
  await db.update(t.game).set(values).where(eq(t.game.id, id));
  await audit("game.update", { id, ...values });
  refresh();
}

export async function deleteGame(id: number) {
  await requireAdmin();
  const [row] = await db.delete(t.game).where(eq(t.game.id, id)).returning();
  await audit("game.delete", { id, name: row?.name, meetingId: row?.meetingId });
  redirect(row?.meetingId ? `/admin/moter/${row.meetingId}` : "/admin/mellomspill");
}

/**
 * Saves who played and their placements in one go. Placement only orders the
 * players; equal numbers are ties. A played row without placement stays
 * unranked (kveld: 1 participation point).
 */
export async function saveResults(gameId: number, f: FormData) {
  await requireAdmin();
  const played = playerIds.filter((id) => f.get(`played:${id}`) === "on");
  const results = played.flatMap((playerId) => {
    const placement = int(f, `placement:${playerId}`);
    return placement !== null && placement > 0
      ? [{ gameId, playerId, placement, rawValue: str(f, `raw:${playerId}`) }]
      : [];
  });
  await db.transaction(async (tx) => {
    await tx.delete(t.gamePlayer).where(eq(t.gamePlayer.gameId, gameId));
    await tx.delete(t.result).where(eq(t.result.gameId, gameId));
    if (played.length) await tx.insert(t.gamePlayer).values(played.map((playerId) => ({ gameId, playerId })));
    if (results.length) await tx.insert(t.result).values(results);
  });
  await audit("results.save", {
    gameId,
    played,
    results: results.map((r) => ({ playerId: r.playerId, placement: r.placement, rawValue: r.rawValue })),
  });
  refresh();
}

/* ---------- Adjustments ---------- */

export async function createAdjustment(f: FormData) {
  await requireAdmin();
  const values = {
    playerId: required(player(str(f, "playerId")), "Spiller"),
    points: int(f, "points") ?? 0,
    reason: required(str(f, "reason"), "Begrunnelse"),
    meetingNumber: int(f, "meetingNumber"),
  };
  if (values.points === 0) throw new Error("Poeng kan ikke være 0");
  const [row] = await db.insert(t.adjustment).values(values).returning({ id: t.adjustment.id });
  await audit("adjustment.create", { id: row.id, ...values });
  refresh();
}

export async function deleteAdjustment(id: number) {
  await requireAdmin();
  const [row] = await db.delete(t.adjustment).where(eq(t.adjustment.id, id)).returning();
  await audit("adjustment.delete", { id, playerId: row?.playerId, points: row?.points, reason: row?.reason });
  refresh();
}

/* ---------- Agenda ---------- */

function agendaFields(f: FormData) {
  return {
    order: int(f, "order") ?? 0,
    time: str(f, "time"),
    title: required(str(f, "title"), "Tittel"),
    body: str(f, "body"),
    theory: str(f, "theory"),
    secret: f.get("secret") === "on",
    ...formatFields(f),
  };
}

export async function createAgendaItem(meetingId: number, f: FormData) {
  await requireAdmin();
  const values = { meetingId, ...agendaFields(f) };
  const [row] = await db.insert(t.agendaItem).values(values).returning({ id: t.agendaItem.id });
  await audit("agenda.create", { id: row.id, ...values });
  refresh();
}

export async function updateAgendaItem(id: number, f: FormData) {
  await requireAdmin();
  const values = agendaFields(f);
  await db.update(t.agendaItem).set(values).where(eq(t.agendaItem.id, id));
  await audit("agenda.update", { id, ...values });
  refresh();
}

export async function deleteAgendaItem(id: number) {
  await requireAdmin();
  const [row] = await db.delete(t.agendaItem).where(eq(t.agendaItem.id, id)).returning();
  if (row) {
    await db
      .update(t.meeting)
      .set({ currentAgendaItemId: null })
      .where(and(eq(t.meeting.id, row.meetingId), eq(t.meeting.currentAgendaItemId, id)));
  }
  await audit("agenda.delete", { id, title: row?.title, meetingId: row?.meetingId });
  refresh();
}

/** Marks an agenda item as happening now (null clears). Also sets the meeting live. */
export async function setCurrentAgendaItem(meetingId: number, itemId: number | null) {
  await requireAdmin();
  await db
    .update(t.meeting)
    .set(itemId === null ? { currentAgendaItemId: null } : { currentAgendaItemId: itemId, status: "live" })
    .where(eq(t.meeting.id, meetingId));
  await audit("agenda.current", { meetingId, itemId });
  refresh();
}

/* ---------- Templates ---------- */

/** Fills a meeting from a template: title, theme, agenda (round 2 secret) and two games. Replaces existing agenda. */
export async function applyTemplate(meetingId: number, f: FormData) {
  await requireAdmin();
    const tpl = getTemplate(String(f.get("template") ?? ""));
  if (!tpl) throw new Error("Ukjent mal");
  const replaceGames = f.get("replaceGames") === "on";
  await db.transaction(async (tx) => {
    await tx.update(t.meeting).set({ ...meetingInfoFromTemplate(tpl), currentAgendaItemId: null }).where(eq(t.meeting.id, meetingId));
    await tx.delete(t.agendaItem).where(eq(t.agendaItem.meetingId, meetingId));
    await tx.insert(t.agendaItem).values(agendaFromTemplate(tpl).map((a) => ({ meetingId, ...a })));
    if (replaceGames) await tx.delete(t.game).where(eq(t.game.meetingId, meetingId));
    const existing = await tx.select({ id: t.game.id }).from(t.game).where(eq(t.game.meetingId, meetingId));
    if (existing.length === 0) {
      await tx.insert(t.game).values(gamesFromTemplate(tpl).map((g) => ({ meetingId, kind: "kveld" as const, ...g })));
    }
  });
  await audit("meeting.template", { meetingId, template: tpl.id, replaceGames });
  refresh();
}

/** Copies present players into a game (for games created before attendance was set). */
export async function fillGameFromAttendance(gameId: number) {
  await requireAdmin();
  const [g] = await db.select().from(t.game).where(eq(t.game.id, gameId));
  if (!g?.meetingId) return;
  const present = await db
    .select({ playerId: t.meetingPlayer.playerId })
    .from(t.meetingPlayer)
    .where(and(eq(t.meetingPlayer.meetingId, g.meetingId), eq(t.meetingPlayer.present, true)));
  await db.delete(t.gamePlayer).where(eq(t.gamePlayer.gameId, gameId));
  if (present.length) await db.insert(t.gamePlayer).values(present.map((p) => ({ gameId, playerId: p.playerId })));
  await audit("game.fillFromAttendance", { gameId, players: present.map((p) => p.playerId) });
  refresh();
}

export async function setMeetingStatus(meetingId: number, status: "planlagt" | "live" | "ferdig") {
  await requireAdmin();
  await db
    .update(t.meeting)
    .set(status === "ferdig" ? { status, currentAgendaItemId: null } : { status })
    .where(eq(t.meeting.id, meetingId));
  await audit("meeting.status", { meetingId, status });
  refresh();
}
