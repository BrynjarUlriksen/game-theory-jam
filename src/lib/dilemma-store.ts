import "server-only";
import { and, eq, or } from "drizzle-orm";
import { db } from "@/db";
import { agendaItem, dilemmaMove, game, gamePlayer, meeting, result } from "@/db/schema";
import { requireAdmin } from "./auth";
import { decisionsFor, dilemmaPlacements, isDilemma, repeatedRule, settledMoves, validPairs } from "./dilemma";

/** Only the live result slide may read payoffs for a still-open exercise. */
export async function revealedPayoffs(gameId: number, turn: number) {
  await requireAdmin();
  const rows = await db.select({ playerId: dilemmaMove.playerId, opponentId: dilemmaMove.opponentId,
    cooperate: dilemmaMove.cooperate }).from(dilemmaMove)
    .innerJoin(game, eq(game.id, dilemmaMove.gameId))
    .innerJoin(meeting, eq(meeting.id, game.meetingId))
    .innerJoin(agendaItem, eq(agendaItem.id, meeting.currentAgendaItemId))
    .where(and(eq(game.id, gameId), eq(game.scoreRule, repeatedRule), eq(game.status, "aapen"),
      eq(game.dilemmaTurn, turn), eq(dilemmaMove.turn, turn), eq(meeting.status, "live"),
      eq(agendaItem.meetingId, meeting.id), eq(agendaItem.kind, "resultat"), eq(agendaItem.round, game.order)));
  return new Map(settledMoves(rows).map(r => [r.playerId, r.payoff]));
}

export async function dilemmaDecisions(gameId: number, me: string, master: string | null, turn: number, pair?: string[]) {
  const players = pair ?? (await db.select({ id: gamePlayer.playerId }).from(gamePlayer)
    .where(eq(gamePlayer.gameId, gameId))).map(r => r.id).filter(id => id !== master);
  const moves = await db.select().from(dilemmaMove).where(and(eq(dilemmaMove.gameId, gameId),
    or(eq(dilemmaMove.playerId, me), eq(dilemmaMove.opponentId, me))));
  const current = moves.filter(m => m.turn === turn);
  const own = current.filter(m => m.playerId === me);
  const replies = new Set(current.filter(m => m.opponentId === me).map(m => m.playerId));
  // Only a completed encounter can supply context for the next decision.
  const last = pair ? settledMoves(moves).filter(m => m.playerId === me && m.turn <= turn)
    .sort((a, b) => b.turn - a.turn)[0] : undefined;
  return { decisions: decisionsFor(me, players, own, replies), last };
}

export async function submitDilemma(gameId: number, me: string, opponentId: string, choice: string, turn: number) {
  if (opponentId === me || (choice !== "cooperate" && choice !== "defect")) return "invalid";
  const cooperate = choice === "cooperate";
  return db.transaction(async tx => {
    // Serialize edits, settlement and host closure. Never wait for other pairs to finish.
    const [g] = await tx.select().from(game).where(eq(game.id, gameId)).for("update");
    if (g?.kind !== "kveld" || !isDilemma(g.scoreRule) || g.status !== "aapen" || !g.meetingId ||
        g.dilemmaTurn !== turn || g.gameMasterId === me || g.gameMasterId === opponentId) return "invalid";
    const [m] = await tx.select({ status: meeting.status }).from(meeting).where(eq(meeting.id, g.meetingId)).for("share");
    if (m?.status !== "live") return "invalid";
    const players = (await tx.select().from(gamePlayer).where(eq(gamePlayer.gameId, gameId)))
      .map(p => p.playerId).filter(id => id !== g.gameMasterId);
    if (!players.includes(me) || !players.includes(opponentId)) return "invalid";
    if (g.scoreRule === repeatedRule && (!validPairs(g.groups, players) ||
      !g.groups?.some(pair => pair.includes(me) && pair.includes(opponentId)))) return "invalid";

    const moves = await tx.select().from(dilemmaMove).where(eq(dilemmaMove.gameId, gameId));
    const own = moves.find(r => r.turn === turn && r.playerId === me && r.opponentId === opponentId);
    const reply = moves.find(r => r.turn === turn && r.playerId === opponentId && r.opponentId === me);
    if (own && reply) return "locked";
    const move = { gameId, playerId: me, opponentId, cooperate, turn };
    await tx.insert(dilemmaMove).values(move).onConflictDoUpdate({
      target: [dilemmaMove.gameId, dilemmaMove.playerId, dilemmaMove.opponentId, dilemmaMove.turn], set: { cooperate },
    });
    if (!reply) return "saved";

    const placed = dilemmaPlacements([...moves, move]);
    await tx.delete(result).where(eq(result.gameId, gameId));
    await tx.insert(result).values(placed.map(({ playerId, placement, score }) => ({
      playerId, placement, gameId, rawValue: String(score),
    })));
    return "settled";
  });
}
