"use server";

import { and, eq } from "drizzle-orm";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import * as t from "@/db/schema";
import { getPlayer, hostId, playerIds } from "@/config/players";
import { agendaFromTemplate, gamesFromTemplate, getTemplate, media, meetingInfoFromTemplate, mellomspillTemplates, plays } from "@/config/games";
import { defaultFoods, foodResult, parseMenu } from "@/lib/matvalg";
import { audit } from "@/lib/audit";
import { requireAdmin } from "@/lib/auth";
import { changePairs, isDilemma, repeatedRule, validPairs } from "@/lib/dilemma";
import { startPresentation } from "@/lib/start-presentation";
import { moveStep } from "@/lib/evening";
import { syncResults } from "@/lib/results";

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

const tpl = (f: FormData) => mellomspillTemplates.find((x) => x.name === str(f, "template"));

export async function createGame(meetingId: number | null, f: FormData) {
  await requireAdmin();
  const kind = meetingId === null ? "mellomspill" : "kveld";
  const template = kind === "mellomspill" ? tpl(f) : undefined;
  const values = {
    meetingId,
    kind,
    name: required(str(f, "name") ?? template?.name ?? null, "Navn"),
    mode: meetingId === null ? "mobil" : oneOf(str(f, "mode"), gameModes, "manuell"),
    order: int(f, "order") ?? 0,
    rulesText: str(f, "rulesText") ?? template?.rules ?? null,
    ...(meetingId === null ? { play: "alle", medium: "app" } : formatFields(f)),
    ...(meetingId === null ? {
      scoreRule: template?.scoreRule ?? "highest",
      foodOptions: template?.scoreRule === "matvalg" ? defaultFoods : null,
      countsForBonus: template ? template.points === "bonus" : true,
      theory: template?.theory ?? null,
      outcome: template?.outcome ?? null,
    } : {}),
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
  const template = existing.kind === "mellomspill" ? tpl(f) : undefined;
  if ((existing.scoreRule === "matvalg" || template?.scoreRule === "matvalg") && template && template.scoreRule !== existing.scoreRule) throw new Error("Opprett et nytt spill for en annen mal.");
  const values = {
    name: required(str(f, "name"), "Navn"),
    mode: oneOf(str(f, "mode"), gameModes, "manuell"),
    order: int(f, "order") ?? 0,
    ...(existing.scoreRule === "matvalg" || existing.scoreRule === repeatedRule ? {} : { status: oneOf(str(f, "status"), gameStatuses, "planlagt") }),
    rulesText: existing.kind === "mellomspill" ? (template?.rules ?? str(f, "rulesText")) : str(f, "rulesText"),
    ...formatFields(f),
    scoreRule: existing.kind === "mellomspill" ? template?.scoreRule ?? (str(f, "template") ? "highest" : existing.scoreRule) : existing.scoreRule,
    countsForBonus: existing.kind === "mellomspill" ? (template ? template.points === "bonus" : existing.countsForBonus) : existing.countsForBonus,
    theory: existing.kind === "mellomspill" ? (template?.theory ?? str(f, "theory") ?? existing.theory) : existing.theory,
    outcome: existing.kind === "mellomspill" ? (template ? template.outcome ?? null : (f.get("outcome") === "true" ? true : f.get("outcome") === "false" ? false : existing.outcome)) : existing.outcome,
    gameMasterId: existing.kind === "kveld" ? player(str(f, "gameMasterId")) : null,
    beforeMeetingNumber: existing.kind === "mellomspill" ? int(f, "beforeMeetingNumber") : null,
  };
  await db.transaction(async tx => {
    if (isDilemma(existing.scoreRule)) {
      const [current] = await tx.select().from(t.game).where(eq(t.game.id, id)).for("update");
      const [started] = await tx.select({ id: t.dilemmaMove.gameId }).from(t.dilemmaMove).where(eq(t.dilemmaMove.gameId, id)).limit(1);
      if (started || (existing.scoreRule === repeatedRule && current.groups)) values.gameMasterId = current.gameMasterId;
      if (existing.scoreRule === repeatedRule) values.order = current.order;
    }
    await tx.update(t.game).set(values).where(eq(t.game.id, id));
  });
  if (existing.kind === "mellomspill" && values.status === "ferdig") await syncResults(id);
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
  const [game] = await db.select().from(t.game).where(eq(t.game.id, gameId));
  if (!game || game.kind !== "kveld" || game.mode !== "manuell" || isDilemma(game.scoreRule)) throw new Error("Automatisk poengberegning");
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
  await goToStep(meetingId, itemId);
  refresh();
}

export async function saveSchedule(meetingId: number, form: FormData) {
  await requireAdmin();
  await db.update(t.meeting).set({ date: str(form, "date"), location: str(form, "location") })
    .where(and(eq(t.meeting.id, meetingId), eq(t.meeting.status, "planlagt")));
  await audit("meeting.schedule", { meetingId });
  refresh();
}

export async function startEvening(meetingId: number, form: FormData) {
  await requireAdmin();
  await startPresentation(meetingId, form);
  refresh();
}

// Bind the current slide, not an offset. Retries and stale tabs must not skip a reveal.
export async function advanceEvening(meetingId: number, currentId: number | null) {
  await requireAdmin();
  const items = await db.select().from(t.agendaItem).where(eq(t.agendaItem.meetingId, meetingId));
  const next = moveStep(items, currentId, 1);
  if (next || currentId !== null) await goToStep(meetingId, next?.id ?? null, currentId);
  refresh();
}

async function goToStep(meetingId: number, itemId: number | null, expected?: number | null) {
  await db.transaction(async tx => {
    const games = await tx.select().from(t.game).where(and(eq(t.game.meetingId, meetingId), eq(t.game.kind, "kveld")))
      .orderBy(t.game.id).for("update");
    const [m] = await tx.select().from(t.meeting).where(eq(t.meeting.id, meetingId)).for("update");
    if (!m || m.status === "ferdig" || (expected !== undefined && (m.status !== "live" || m.currentAgendaItemId !== expected))) return;
    const items = await tx.select().from(t.agendaItem).where(eq(t.agendaItem.meetingId, meetingId));
    const item = items.find(a => a.id === itemId);
    if (itemId !== null && !item) return;
    const g = item?.round ? games.find(game => game.order === item.round) : undefined;
    const active = games.find(game => game.status === "aapen");
    if (active && (active.scoreRule === repeatedRule || active.id !== g?.id || item?.kind !== "resultat")) return;
    if (g && item?.kind === "spill") {
      if (g.status !== "planlagt") return;
      const roster = await tx.select().from(t.gamePlayer).where(eq(t.gamePlayer.gameId, g.id));
      if (g.scoreRule === repeatedRule && !validPairs(g.groups, roster.map(p => p.playerId))) return;
      if (!roster.length) {
        const present = await tx.select().from(t.meetingPlayer).where(and(eq(t.meetingPlayer.meetingId, meetingId), eq(t.meetingPlayer.present, true)));
        if (present.length) await tx.insert(t.gamePlayer).values(present.map(p => ({ gameId: g.id, playerId: p.playerId })));
      }
      await tx.update(t.game).set({ status: "aapen" }).where(eq(t.game.id, g.id));
    }
    if (g && item?.kind === "resultat") {
      if (g.scoreRule === repeatedRule && g.status !== "ferdig") return;
      if (g.scoreRule === "dilemma") {
        const roster = await tx.select().from(t.gamePlayer).where(eq(t.gamePlayer.gameId, g.id));
        const n = roster.filter(p => p.playerId !== g.gameMasterId).length;
        const moves = await tx.select({ id: t.dilemmaMove.playerId }).from(t.dilemmaMove).where(eq(t.dilemmaMove.gameId, g.id));
        if (n < 2 || moves.length !== n * (n - 1)) return;
      }
      await tx.update(t.game).set({ status: "ferdig" }).where(eq(t.game.id, g.id));
      await syncResults(g.id, tx);
    }
    const finish = itemId === null && expected !== undefined;
    await tx.update(t.meeting).set({ currentAgendaItemId: itemId, recapGameId: null,
      status: finish ? "ferdig" : "live" }).where(eq(t.meeting.id, meetingId));
    await tx.insert(t.auditLog).values({ action: finish ? "meeting.finish" : "agenda.current", details: { meetingId, itemId, kind: item?.kind } });
  });
}

export async function setGameStatus(gameId: number, status: "planlagt" | "aapen" | "ferdig") {
  await requireAdmin();
  const [game] = await db.select().from(t.game).where(eq(t.game.id, gameId));
  if (!game) throw new Error("Spillet finnes ikke");
  if (game.kind !== "mellomspill") return;
  await db.transaction(async tx => {
    await tx.update(t.game).set({ status, ...(status !== "ferdig" && { orderedFood: null }) }).where(eq(t.game.id, gameId));
    if (status !== "ferdig") await tx.update(t.meeting).set({ recapGameId: null }).where(eq(t.meeting.recapGameId, gameId));
    await syncResults(gameId, tx);
  });
  await audit("game.status", { gameId, status });
  refresh();
}

export async function continueDilemma(gameId: number, turn: number, mode: "reveal" | "same" | "new" | "finish") {
  await requireAdmin();
  if (!["reveal", "same", "new", "finish"].includes(mode)) return;
  await db.transaction(async tx => {
    const [g] = await tx.select().from(t.game).where(eq(t.game.id, gameId)).for("update");
    if (!g?.meetingId || g.scoreRule !== repeatedRule || g.status !== "aapen" || g.dilemmaTurn !== turn || !g.groups) return;
    const [m] = await tx.select().from(t.meeting).where(eq(t.meeting.id, g.meetingId)).for("update");
    if (m.status !== "live") return;
    const items = await tx.select().from(t.agendaItem).where(and(eq(t.agendaItem.meetingId, m.id), eq(t.agendaItem.round, g.order)));
    const play = items.find(i => i.kind === "spill");
    const result = items.find(i => i.kind === "resultat");
    if (!play || !result || m.currentAgendaItemId !== (mode === "reveal" ? play.id : result.id)) return;
    const roster = await tx.select().from(t.gamePlayer).where(eq(t.gamePlayer.gameId, gameId));
    const moves = await tx.select({ player: t.dilemmaMove.playerId, opponent: t.dilemmaMove.opponentId }).from(t.dilemmaMove)
      .where(and(eq(t.dilemmaMove.gameId, gameId), eq(t.dilemmaMove.turn, turn)));
    if (!validPairs(g.groups, roster.map(p => p.playerId)) || !g.groups.every(([a,b]) =>
      moves.some(r => r.player === a && r.opponent === b) && moves.some(r => r.player === b && r.opponent === a))) return;
    if (mode === "reveal") {
      // Keep the exercise open. Only finish awards placement points.
      await tx.update(t.meeting).set({ currentAgendaItemId: result.id }).where(eq(t.meeting.id, m.id));
    } else if (mode === "finish") {
      await tx.update(t.game).set({ status: "ferdig" }).where(eq(t.game.id, gameId));
    } else {
      const groups = mode === "new" ? changePairs(g.groups) : g.groups;
      if (!groups) return;
      await tx.update(t.game).set({ groups, dilemmaTurn: turn + 1 }).where(eq(t.game.id, gameId));
      await tx.update(t.meeting).set({ currentAgendaItemId: play.id }).where(eq(t.meeting.id, m.id));
    }
    await tx.insert(t.auditLog).values({ action: "dilemma.turn", details: { gameId, turn, mode } });
  });
  refresh();
}

export async function revealRecap(meetingId: number, gameId: number) {
  await requireAdmin();
  await db.transaction(async tx => {
    const [g] = await tx.select().from(t.game).where(eq(t.game.id, gameId)).for("update");
    const [m] = await tx.select().from(t.meeting).where(eq(t.meeting.id, meetingId)).for("update");
    const [step] = m?.currentAgendaItemId ? await tx.select().from(t.agendaItem).where(eq(t.agendaItem.id, m.currentAgendaItemId)) : [];
    if (!m || m.status !== "live" || step?.kind !== "mellomspill" || step.meetingId !== m.id ||
        g?.kind !== "mellomspill" || g.status !== "ferdig" || g.beforeMeetingNumber !== m.number) throw new Error("Spillet kan ikke vises nå.");
    await tx.update(t.meeting).set({ recapGameId: gameId }).where(eq(t.meeting.id, meetingId));
  });
  await audit("recap.reveal", { meetingId, gameId });
  refresh();
}

export async function saveFoodMenu(gameId: number, form: FormData) {
  await requireAdmin();
  const menu = parseMenu(String(form.get("menu") ?? ""));
  await db.transaction(async tx => {
    const [g] = await tx.select().from(t.game).where(eq(t.game.id, gameId)).for("update");
    const [ballot] = await tx.select({ id: t.foodBallot.gameId }).from(t.foodBallot).where(eq(t.foodBallot.gameId, gameId)).limit(1);
    if (g?.scoreRule !== "matvalg" || g.status !== "planlagt" || ballot) throw new Error("Menyen er låst.");
    await tx.update(t.game).set({ foodOptions: menu }).where(eq(t.game.id, gameId));
  });
  await audit("food.menu", { gameId });
  refresh();
}

export async function chooseFood(gameId: number, form: FormData) {
  await requireAdmin();
  const food = String(form.get("food") ?? "");
  await db.transaction(async tx => {
    const [g] = await tx.select().from(t.game).where(eq(t.game.id, gameId)).for("update");
    if (g?.scoreRule !== "matvalg" || g.status !== "ferdig") throw new Error("Steng Matvalg først.");
    const ballots = await tx.select().from(t.foodBallot).where(eq(t.foodBallot.gameId, gameId));
    if (!foodResult(g.foodOptions ?? [], ballots).top.includes(food)) throw new Error("Velg en matrett med flest stemmer.");
    await tx.update(t.game).set({ orderedFood: food }).where(eq(t.game.id, gameId));
  });
  await audit("food.order", { gameId });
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
    await tx.update(t.meeting).set({ ...meetingInfoFromTemplate(tpl), templateId: null, currentAgendaItemId: null }).where(eq(t.meeting.id, meetingId));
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
  if (!g?.meetingId || g.scoreRule === repeatedRule) return;
  const present = await db
    .select({ playerId: t.meetingPlayer.playerId })
    .from(t.meetingPlayer)
    .where(and(eq(t.meetingPlayer.meetingId, g.meetingId), eq(t.meetingPlayer.present, true)));
  await db.transaction(async tx => {
    await tx.select({ id: t.game.id }).from(t.game).where(eq(t.game.id, gameId)).for("update");
    if (g.scoreRule === "dilemma") {
      const [started] = await tx.select({ id: t.dilemmaMove.gameId }).from(t.dilemmaMove).where(eq(t.dilemmaMove.gameId, gameId)).limit(1);
      if (started) throw new Error("Spillerlisten er låst.");
    }
    await tx.delete(t.gamePlayer).where(eq(t.gamePlayer.gameId, gameId));
    if (present.length) await tx.insert(t.gamePlayer).values(present.map(p => ({ gameId, playerId: p.playerId })));
  });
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

/* ---------- Player PINs ---------- */

/** New random 3-digit PIN for one player. Logs that player out on their phone. */
export async function regeneratePin(playerId: string) {
  await requireAdmin();
  if (!getPlayer(playerId)) throw new Error("Ukjent spiller");
  const { randomInt } = await import("node:crypto");
  const pin = String(100 + randomInt(900));
  await db.insert(t.playerPin).values({ playerId, pin }).onConflictDoUpdate({ target: t.playerPin.playerId, set: { pin } });
  await audit("pin.regenerate", { playerId });
  refresh();
}

/** Creates PINs for players that have none. */
export async function ensurePins() {
  await requireAdmin();
  const { randomInt } = await import("node:crypto");
  await db
    .insert(t.playerPin)
    .values(playerIds.map((playerId) => ({ playerId, pin: String(100 + randomInt(900)) })))
    .onConflictDoNothing();
  await audit("pin.ensure", {});
  refresh();
}

/* ---------- Groups ---------- */

/** Present players for the game's meeting; falls back to the game's participants. */
async function groupPool(g: t.Game) {
  if (g.meetingId) {
    const present = await db
      .select({ playerId: t.meetingPlayer.playerId })
      .from(t.meetingPlayer)
      .where(and(eq(t.meetingPlayer.meetingId, g.meetingId), eq(t.meetingPlayer.present, true)));
    if (present.length) return present.map((x) => x.playerId).filter((id) => id !== g.gameMasterId);
  }
  const gp = await db.select().from(t.gamePlayer).where(eq(t.gamePlayer.gameId, g.id));
  return gp.map((x) => x.playerId).filter((id) => id !== g.gameMasterId);
}

/**
 * Random groups of `size` from the players who are present. Also sets who plays the game.
 * The host joins when that makes the groups even; otherwise the host is game master and sits out.
 */
export async function shuffleGroups(gameId: number, f: FormData) {
  await requireAdmin();
  const { hostPlays, splitGroups } = await import("@/lib/evening");
  const [g] = await db.select().from(t.game).where(eq(t.game.id, gameId));
  if (!g) throw new Error("Spillet finnes ikke");
  if (g.scoreRule === "dilemma") throw new Error("Alle møter alle.");
  const size = g.scoreRule === repeatedRule ? 2 : Math.max(1, Number(f.get("size")) || 2);
  const present = await groupPool({ ...g, gameMasterId: null });
  // Another player set as game master by hand keeps that role; the host rule only applies otherwise.
  const otherMaster = g.gameMasterId && g.gameMasterId !== hostId ? g.gameMasterId : null;
  const others = present.filter((id) => id !== hostId && id !== otherMaster);
  const hostHere = present.includes(hostId) && !otherMaster;
  const everyone = size >= others.length + (hostHere ? 1 : 0);
  const hostIn = hostHere && hostPlays(others.length, size, everyone);
  const pool = hostIn ? [...others, hostId] : others;
  const gameMasterId = otherMaster ?? (hostHere && !hostIn ? hostId : null);
  if (g.scoreRule === repeatedRule && (pool.length < 2 || pool.length % 2)) return;
  const groups = splitGroups(pool, size);
  const changed = await db.transaction(async (tx) => {
    if (g.scoreRule === repeatedRule) {
      const [current] = await tx.select().from(t.game).where(eq(t.game.id, gameId)).for("update");
      if (current.status !== "planlagt" || current.dilemmaTurn !== 1) return false;
    }
    await tx.update(t.game).set({ groups, gameMasterId }).where(eq(t.game.id, gameId));
    if (pool.length) {
      await tx.delete(t.gamePlayer).where(eq(t.gamePlayer.gameId, gameId));
      await tx.insert(t.gamePlayer).values(pool.map((playerId) => ({ gameId, playerId })));
    }
    return true;
  });
  if (changed) await audit("game.groups", { gameId, groups });
  refresh();
}

/** Moves one player to another group (index), or to a new group (index = length). */
export async function movePlayerToGroup(gameId: number, playerId: string, f: FormData) {
  await requireAdmin();
  const [g] = await db.select().from(t.game).where(eq(t.game.id, gameId));
  if (!g?.groups || isDilemma(g.scoreRule)) return;
  const to = Number(f.get("to"));
  const groups = g.groups.map((x) => x.filter((id) => id !== playerId));
  if (to >= groups.length) groups.push([playerId]);
  else groups[to].push(playerId);
  const cleaned = groups.filter((x) => x.length > 0);
  await db.update(t.game).set({ groups: cleaned }).where(eq(t.game.id, gameId));
  await audit("game.groups", { gameId, groups: cleaned });
  refresh();
}

export async function clearGroups(gameId: number) {
  await requireAdmin();
  const [game] = await db.select().from(t.game).where(eq(t.game.id, gameId));
  if (!game || isDilemma(game.scoreRule)) return;
  await db.update(t.game).set({ groups: null }).where(eq(t.game.id, gameId));
  await audit("game.groups", { gameId, groups: null });
  refresh();
}
