import "server-only";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { dilemmaMove, game, gamePlayer, meeting, result } from "@/db/schema";
import { decisionsFor, dilemmaPlacements } from "./dilemma";

export async function dilemmaDecisions(gameId: number, me: string, master: string | null) {
  const [roster, own, replies] = await Promise.all([
    db.select({ id: gamePlayer.playerId }).from(gamePlayer).where(eq(gamePlayer.gameId, gameId)),
    db.select({ opponentId: dilemmaMove.opponentId, cooperate: dilemmaMove.cooperate }).from(dilemmaMove)
      .where(and(eq(dilemmaMove.gameId, gameId), eq(dilemmaMove.playerId, me))),
    db.select({ id: dilemmaMove.playerId }).from(dilemmaMove)
      .where(and(eq(dilemmaMove.gameId, gameId), eq(dilemmaMove.opponentId, me))),
  ]);
  return decisionsFor(me, roster.map(r => r.id).filter(id => id !== master), own, new Set(replies.map(r => r.id)));
}

export async function submitDilemma(gameId: number, me: string, opponentId: string, choice: string) {
  if (opponentId === me || (choice !== "cooperate" && choice !== "defect")) return "invalid";
  const cooperate = choice === "cooperate";
  return db.transaction(async tx => {
    // Serialize edits, settlement and host closure. Never wait for other pairs to finish.
    const [g] = await tx.select().from(game).where(eq(game.id, gameId)).for("update");
    if (g?.kind !== "kveld" || g.scoreRule !== "dilemma" || g.status !== "aapen" || !g.meetingId ||
        g.gameMasterId === me || g.gameMasterId === opponentId) return "invalid";
    const [m] = await tx.select({ status: meeting.status }).from(meeting).where(eq(meeting.id, g.meetingId)).for("share");
    if (m?.status !== "live") return "invalid";
    const pair = await tx.select().from(gamePlayer).where(and(eq(gamePlayer.gameId, gameId), inArray(gamePlayer.playerId, [me, opponentId])));
    if (pair.length !== 2) return "invalid";

    const moves = await tx.select().from(dilemmaMove).where(eq(dilemmaMove.gameId, gameId));
    const own = moves.find(r => r.playerId === me && r.opponentId === opponentId);
    const reply = moves.find(r => r.playerId === opponentId && r.opponentId === me);
    if (own && reply) return "locked";
    const move = { gameId, playerId: me, opponentId, cooperate };
    await tx.insert(dilemmaMove).values(move).onConflictDoUpdate({
      target: [dilemmaMove.gameId, dilemmaMove.playerId, dilemmaMove.opponentId], set: { cooperate },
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
