import "server-only";
import { asc, eq, or } from "drizzle-orm";
import { db } from "@/db";
import * as t from "@/db/schema";
import { agendaFromTemplate, gamesFromTemplate, meetingInfoFromTemplate } from "@/config/games";
import { playerIds } from "@/config/players";
import { plannedTemplate, presentation } from "./presentation";

/** Freeze the current program when play starts. Keep existing game IDs and custom agendas. */
export async function startPresentation(meetingId: number, form: FormData) {
  const selected = new Set(form.getAll("present"));
  const present = playerIds.filter(id => selected.has(id));
  await db.transaction(async tx => {
    const [target] = await tx.select().from(t.meeting).where(eq(t.meeting.id, meetingId));
    if (target?.status !== "planlagt") return;
    const games = await tx.select().from(t.game).where(or(eq(t.game.meetingId, meetingId),
      eq(t.game.beforeMeetingNumber, target.number))).orderBy(asc(t.game.order), asc(t.game.id)).for("update");
    // One projector. A second tab cannot start another evening or replay Start.
    const meetings = await tx.select().from(t.meeting).orderBy(asc(t.meeting.id)).for("update");
    const m = meetings.find(row => row.id === meetingId);
    if (m?.status !== "planlagt" || m.number !== target.number || meetings.some(row => row.status === "live")) return;
    const ballots = games.filter(g => g.kind === "mellomspill" && g.beforeMeetingNumber === m.number);
    if (ballots.some(g => g.status === "aapen")) return;
    const rounds = games.filter(g => g.kind === "kveld" && g.meetingId === m.id);
    const items = await tx.select().from(t.agendaItem).where(eq(t.agendaItem.meetingId, m.id))
      .orderBy(asc(t.agendaItem.order), asc(t.agendaItem.id));
    const template = plannedTemplate(m, items, rounds);
    const source = template ? agendaFromTemplate(template) : items;
    const slides = presentation(source, ballots);
    if (!slides.length) return;
    if (template && !rounds.length) {
      await tx.insert(t.game).values(gamesFromTemplate(template).map(g => ({ ...g, meetingId, kind: "kveld" as const })));
    }
    if (items.length) await tx.delete(t.agendaItem).where(eq(t.agendaItem.meetingId, meetingId));
    const agenda = await tx.insert(t.agendaItem).values(slides.map(s => ({ ...s, id: undefined, meetingId }))).returning();
    const first = agenda.find(a => a.order === 0)!;
    await tx.delete(t.meetingPlayer).where(eq(t.meetingPlayer.meetingId, meetingId));
    if (present.length) await tx.insert(t.meetingPlayer).values(present.map(playerId => ({ meetingId, playerId, present: true })));
    await tx.update(t.meeting).set({ ...(template && meetingInfoFromTemplate(template)),
      currentAgendaItemId: first.id, recapGameId: null, status: "live" }).where(eq(t.meeting.id, meetingId));
    // Custom evenings may begin directly at a phone game.
    if (first.kind === "spill" && first.round) {
      const g = rounds.find(g => g.order === first.round);
      if (g) {
        await tx.update(t.game).set({ status: "aapen" }).where(eq(t.game.id, g.id));
        const roster = await tx.select().from(t.gamePlayer).where(eq(t.gamePlayer.gameId, g.id));
        if (!roster.length && present.length) await tx.insert(t.gamePlayer).values(present.map(playerId => ({ gameId: g.id, playerId })));
      }
    }
    await tx.insert(t.auditLog).values({ action: "meeting.start", details: { meetingId, present } });
  });
}
