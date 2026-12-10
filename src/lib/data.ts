import "server-only";
import { asc, desc } from "drizzle-orm";
import { connection } from "next/server";
import { db } from "@/db";
import * as t from "@/db/schema";
import { playerIds } from "@/config/players";
import { dropRules } from "@/config/rules";
import { theoryRevealed, visibleAgenda } from "@/lib/agenda";
import {
  computeStandings,
  scoreGame,
  tellerTimeline,
  type ScoringInput,
  type Standing,
} from "./scoring";

// The data set is tiny (10 players, ~8 meetings), so pages load everything
// and compute standings in memory.

export type GameWithData = t.Game & {
  participantIds: string[];
  results: t.Result[];
};

export type AllData = {
  meetings: t.Meeting[];
  agenda: t.AgendaItem[];
  attendance: Map<number, Set<string>>;
  games: GameWithData[];
  adjustments: t.Adjustment[];
};

export async function loadAll(): Promise<AllData> {
  // Always fresh data; stops prerendering before the DB query.
  await connection();
  const [meetings, mp, games, gp, results, adjustments, agenda] = await Promise.all([
    db.select().from(t.meeting).orderBy(asc(t.meeting.number)),
    db.select().from(t.meetingPlayer),
    db.select().from(t.game).orderBy(asc(t.game.order), asc(t.game.id)),
    db.select().from(t.gamePlayer),
    db.select().from(t.result),
    db.select().from(t.adjustment).orderBy(desc(t.adjustment.createdAt)),
    db.select().from(t.agendaItem).orderBy(asc(t.agendaItem.order), asc(t.agendaItem.id)),
  ]);

  const attendance = new Map<number, Set<string>>();
  for (const row of mp) {
    if (!row.present) continue;
    if (!attendance.has(row.meetingId)) attendance.set(row.meetingId, new Set());
    attendance.get(row.meetingId)!.add(row.playerId);
  }
  return {
    meetings,
    agenda,
    attendance,
    games: games.map((g) => ({
      ...g,
      participantIds: gp.filter((x) => x.gameId === g.id).map((x) => x.playerId),
      results: results
        .filter((r) => r.gameId === g.id)
        .sort((a, b) => a.placement - b.placement),
    })),
    adjustments,
  };
}

export function toScoringInput(data: AllData): ScoringInput {
  return {
    playerIds,
    dropRules,
    meetings: data.meetings.map((m) => ({
      id: m.id,
      number: m.number,
      status: m.status,
      presentPlayerIds: [...(data.attendance.get(m.id) ?? [])],
    })),
    games: data.games.map((g) => ({
      id: g.id,
      kind: g.kind,
      meetingId: g.meetingId,
      beforeMeetingNumber: g.beforeMeetingNumber,
      gameMasterId: g.gameMasterId,
      participantIds: g.participantIds,
      results: g.results.map((r) => ({ playerId: r.playerId, placement: r.placement })),
    })),
    adjustments: data.adjustments.map((a) => ({
      playerId: a.playerId,
      points: a.points,
      meetingNumber: a.meetingNumber,
    })),
  };
}

export type LeaderboardRow = Standing & {
  /** Positive = moved up since the previous completed meeting. Null = no history. */
  rankChange: number | null;
};

export type Leaderboard = {
  rows: LeaderboardRow[];
  /** Meeting shown in the "I dag" column: the live one, else the last finished one. */
  today: { meetingId: number; label: string } | null;
  timeline: ReturnType<typeof tellerTimeline>;
  meetings: t.Meeting[];
  completedCount: number;
};

export async function getLeaderboard(): Promise<Leaderboard> {
  const data = await loadAll();
  const input = toScoringInput(data);
  const standings = computeStandings(input);
  const timeline = tellerTimeline(input);

  // Compare with standings before the last completed meeting.
  const prev = timeline.length >= 2 ? timeline[timeline.length - 2].rank : null;
  const rows = standings.map((s) => ({
    ...s,
    rankChange: prev ? prev[s.playerId] - s.rank : null,
  }));
  const played = data.meetings.filter((m) => m.status !== "planlagt").sort((a, b) => b.number - a.number);
  const latest = played.find((m) => m.status === "live") ?? played[0];
  const isToday = latest && (latest.status === "live" || latest.date === new Date().toISOString().slice(0, 10));
  return {
    rows,
    today: latest ? { meetingId: latest.id, label: isToday ? "I dag" : `#${latest.number}` } : null,
    timeline,
    meetings: data.meetings,
    completedCount: data.meetings.filter((m) => m.status === "ferdig").length,
  };
}

/** Points per player in one game (game master excluded). */
export function gamePoints(g: GameWithData) {
  return scoreGame({
    id: g.id,
    kind: g.kind,
    meetingId: g.meetingId,
    gameMasterId: g.gameMasterId,
    participantIds: g.participantIds,
    results: g.results,
  });
}

/** Full agenda for one meeting (admin). */
export function agendaFor(data: AllData, meetingId: number) {
  return data.agenda.filter((a) => a.meetingId === meetingId);
}

/** Planned meetings show only their title in public. */
export function isRevealed(m: t.Meeting) {
  return m.status !== "planlagt";
}

/** Public agenda, see lib/agenda.ts for the reveal rules. */
export function publicAgendaFor(data: AllData, m: t.Meeting) {
  return visibleAgenda(agendaFor(data, m.id), m);
}

/** Meeting-level theory: once revealed, and only when the agenda does not already show it. */
export function meetingTheoryRevealed(data: AllData, m: t.Meeting) {
  const items = agendaFor(data, m.id);
  const inAgenda = visibleAgenda(items, m).some((a) => a.theoryRef && a.theoryRef === m.theoryRef);
  return theoryRevealed(items, m) && !inAgenda;
}

/** The live meeting and its current agenda item, if any. */
export function currentItem(data: AllData) {
  const m = data.meetings.find((x) => x.status === "live");
  if (!m) return null;
  const item = data.agenda.find((a) => a.id === m.currentAgendaItemId) ?? null;
  return { meeting: m, item };
}
