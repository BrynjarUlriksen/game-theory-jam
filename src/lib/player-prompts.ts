import "server-only";
import { and, asc, desc, eq, inArray, isNull, ne, or } from "drizzle-orm";
import { db } from "@/db";
import { foodBallot, game, gamePlayer, gameScore, meeting } from "@/db/schema";
import { isDilemma, repeatedRule } from "./dilemma";
import { dilemmaDecisions } from "./dilemma-store";
import { isScoreRule } from "./evening";

// Same eligibility query for reads and submissions. A linked open mellomspill
// trusts the invite; evening games require explicit participation in a live meeting.
export async function openPromptsFor(me: string, gameId?: number, meetingNumber?: number) {
  const rows = await db.select({ id: game.id, name: game.name, kind: game.kind,
    rulesText: game.rulesText, lowerWins: game.lowerWins, scoreRule: game.scoreRule,
    beforeMeetingNumber: game.beforeMeetingNumber, groups: game.groups, foodOptions: game.foodOptions, gameMasterId: game.gameMasterId,
    dilemmaTurn: game.dilemmaTurn,
  }).from(game)
    .leftJoin(meeting, eq(meeting.id, game.meetingId))
    .leftJoin(gamePlayer, and(eq(gamePlayer.gameId, game.id), eq(gamePlayer.playerId, me)))
    .where(and(eq(game.status, "aapen"), gameId === undefined ? undefined : eq(game.id, gameId),
      or(and(eq(game.kind, "mellomspill"), meetingNumber === undefined ? undefined : eq(game.beforeMeetingNumber, meetingNumber)),
        and(eq(game.mode, "mobil"), eq(meeting.status, "live"), meetingNumber === undefined ? undefined : eq(meeting.number, meetingNumber), eq(gamePlayer.playerId, me),
        or(isNull(game.gameMasterId), ne(game.gameMasterId, me))))))
    .orderBy(asc(game.order), asc(game.id));
  return rows.map(({ groups, ...prompt }) => ({ ...prompt,
    group: groups?.find(group => group.includes(me)) ?? [me],
  }));
}

export async function playerPrompts(me: string, meetingNumber?: number) {
  const prompts = await openPromptsFor(me, undefined, meetingNumber);
  if (!prompts.length) return [];
  const mine = await db.select({ gameId: gameScore.gameId, playerId: gameScore.playerId,
    score: gameScore.score, reportId: gameScore.reportId }).from(gameScore)
    .where(and(eq(gameScore.reportedBy, me), inArray(gameScore.gameId, prompts.map(p => p.id))))
    .orderBy(desc(gameScore.id));
  const food = await db.select({ gameId: foodBallot.gameId, vote: foodBallot.vote, prediction: foodBallot.prediction }).from(foodBallot)
    .where(and(eq(foodBallot.playerId, me), inArray(foodBallot.gameId, prompts.map(p => p.id))));
  return Promise.all(prompts.map(async p => ({ ...p,
    ...(isDilemma(p.scoreRule) ? await dilemmaDecisions(p.id, me, p.gameMasterId, p.dilemmaTurn,
      p.scoreRule === repeatedRule ? p.group : undefined) : { decisions: [], last: undefined }),
    ballot: food.find(b => b.gameId === p.id), reports: mine.filter(r => r.gameId === p.id &&
    (r.playerId === me || (p.kind === "kveld" && !isScoreRule(p.scoreRule) && p.group.includes(r.playerId)))) })));
}
