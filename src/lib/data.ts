import "server-only";
import { asc, desc } from "drizzle-orm";
import { requireAdmin } from "./auth";
import { isDilemma } from "./dilemma";
import { foodResult } from "./matvalg";
import { hostGameView } from "./privacy";
import { db } from "@/db";
import * as t from "@/db/schema";
import { getTemplate, meetingInfoFromTemplate } from "@/config/games";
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
  food: Pick<ReturnType<typeof foodResult>, "tally" | "top"> | null;
  foodRespondents: string[];
  dilemmaProgress: { playerId: string; submitted: number }[];
  results: t.Result[];
  /** Reported score rows from phones. */
  scores: ReturnType<typeof hostGameView>["scores"];
};

export type AllData = {
  meetings: t.Meeting[];
  agenda: t.AgendaItem[];
  attendance: Map<number, Set<string>>;
  games: GameWithData[];
  adjustments: t.Adjustment[];
};

export async function loadAll(): Promise<AllData> {
  await requireAdmin();
  const [meetings, mp, games, gp, results, adjustments, agenda, scores, ballots, moves] = await Promise.all([
    db.select().from(t.meeting).orderBy(asc(t.meeting.number)),
    db.select().from(t.meetingPlayer),
    db.select().from(t.game).orderBy(asc(t.game.order), asc(t.game.id)),
    db.select().from(t.gamePlayer),
    db.select().from(t.result),
    db.select().from(t.adjustment).orderBy(desc(t.adjustment.createdAt)),
    db.select().from(t.agendaItem).orderBy(asc(t.agendaItem.order), asc(t.agendaItem.id)),
    db.select().from(t.gameScore).orderBy(asc(t.gameScore.createdAt), asc(t.gameScore.id)),
    db.select().from(t.foodBallot),
    db.select({ gameId: t.dilemmaMove.gameId, playerId: t.dilemmaMove.playerId, turn: t.dilemmaMove.turn }).from(t.dilemmaMove),
  ]);

  const attendance = new Map<number, Set<string>>();
  for (const row of mp) {
    if (!row.present) continue;
    if (!attendance.has(row.meetingId)) attendance.set(row.meetingId, new Set());
    attendance.get(row.meetingId)!.add(row.playerId);
  }
  return {
    meetings: meetings.map(m => {
      const template = m.status === "planlagt" && m.templateId ? getTemplate(m.templateId) : null;
      return template ? { ...m, ...meetingInfoFromTemplate(template) } : m;
    }),
    agenda,
    attendance,
    games: games.map(g => {
      const participantIds = gp.filter(p => p.gameId === g.id).map(p => p.playerId);
      const votes = ballots.filter(b => b.gameId === g.id);
      const food = g.scoreRule === "matvalg" && g.status === "ferdig" ? foodResult(g.foodOptions ?? [], votes) : null;
      return {
      ...g,
      food: food ? { tally: food.tally, top: food.top } : null,
      foodRespondents: votes.map(b => b.playerId),
      participantIds,
      dilemmaProgress: !isDilemma(g.scoreRule) ? [] : participantIds.filter(id => id !== g.gameMasterId).map(playerId => ({
        playerId, submitted: moves.filter(r => r.gameId === g.id && r.turn === g.dilemmaTurn && r.playerId === playerId).length,
      })),
      ...hostGameView(g, scores.filter((x) => x.gameId === g.id),
        food ? food.points.map(p => ({ gameId: g.id, playerId: p.playerId, placement: p.points === 3 ? 1 : 2, rawValue: null }))
          : results.filter((r) => r.gameId === g.id).sort((a, b) => a.placement - b.placement)),
    }; }),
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
      countsForBonus: g.countsForBonus,
      scoreRule: g.scoreRule,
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
  /** "I dag" column: the live meeting, else the last finished one. Includes its mellomspill. */
  today: { meetingId: number; label: string; points: Record<string, number> } | null;
  timeline: ReturnType<typeof tellerTimeline>;
  meetings: t.Meeting[];
  completedCount: number;
};

export async function getLeaderboard(existing?: AllData): Promise<Leaderboard> {
  const data = existing ?? await loadAll();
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
    today: latest
      ? { meetingId: latest.id, label: isToday ? "I dag" : `#${latest.number}`, points: Object.fromEntries(dayPoints(data, latest)) }
      : null,
    timeline,
    meetings: data.meetings,
    completedCount: data.meetings.filter((m) => m.status === "ferdig").length,
  };
}

/** The evening games for a meeting. Between-meeting games stay separate from the session score. */
export function dayGames(data: AllData, m: t.Meeting) {
  return data.games.filter((g) => g.kind === "kveld" && g.meetingId === m.id);
}

/** Points per player during the meeting, excluding between-meeting bonuses. */
export function dayPoints(data: AllData, m: t.Meeting): Map<string, number> {
  const out = new Map<string, number>(playerIds.map((id) => [id, 0]));
  for (const g of dayGames(data, m)) for (const e of gamePoints(g)) out.set(e.playerId, (out.get(e.playerId) ?? 0) + e.points);
  return out;
}

/** The live meeting, else null. */
export function liveMeeting(data: AllData) {
  return data.meetings.find((m) => m.status === "live") ?? null;
}

/** The meeting's evening game for round 1 or 2. */
export function roundGame(data: AllData, m: t.Meeting, round: number | null) {
  if (!round) return null;
  return data.games.find((g) => g.kind === "kveld" && g.meetingId === m.id && g.order === round) ?? null;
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
    scoreRule: g.scoreRule,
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
