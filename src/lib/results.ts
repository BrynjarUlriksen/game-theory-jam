import "server-only";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import * as t from "@/db/schema";
import { isScoreRule, placementsByRule, placementsFromScores } from "./evening";

/**
 * Recomputes a game's results from reported scores.
 * Rule games (hidden answers, e.g. 3/4 av snittet) get results only once closed,
 * so nobody sees the others' answers while the game is open.
 */
export async function syncResults(gameId: number) {
  const [g] = await db.select().from(t.game).where(eq(t.game.id, gameId));
  // Ballots and paired moves settle separately from numeric reports.
  if (!g || g.scoreRule === "matvalg" || g.scoreRule === "dilemma") return;
  const rows = await db
    .select()
    .from(t.gameScore)
    .where(eq(t.gameScore.gameId, gameId))
    .orderBy(asc(t.gameScore.createdAt), asc(t.gameScore.id));

  let placed: { playerId: string; placement: number; score: number }[];
  if (isScoreRule(g.scoreRule)) {
    if (g.status !== "ferdig") placed = [];
    else {
      const latest = new Map<string, { score: number; outcome: boolean | null }>();
      for (const r of rows) latest.set(r.playerId, { score: r.score, outcome: g.outcome });
      if (g.scoreRule === "brier" && g.outcome === null) placed = [];
      else placed = placementsByRule(g.scoreRule, [...latest].map(([playerId, answer]) => ({ playerId, ...answer })));
    }
  } else {
    const totals = new Map<string, number>();
    for (const r of rows) totals.set(r.playerId, (totals.get(r.playerId) ?? 0) + r.score);
    placed = placementsFromScores([...totals].map(([playerId, score]) => ({ playerId, score })), g.lowerWins);
  }

  await db.transaction(async (tx) => {
    await tx.delete(t.result).where(eq(t.result.gameId, gameId));
    if (placed.length) {
      await tx
        .insert(t.result)
        .values(placed.map((p) => ({ gameId, playerId: p.playerId, placement: p.placement, rawValue: String(p.score) })));
      await tx
        .insert(t.gamePlayer)
        .values(placed.map((p) => ({ gameId, playerId: p.playerId })))
        .onConflictDoNothing();
    }
  });
}
