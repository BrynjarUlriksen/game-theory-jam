import { placementsFromScores } from "./evening";

type Move = { playerId: string; opponentId: string; cooperate: boolean };
export type Decision = { opponentId: string; cooperate?: boolean; locked: boolean };

export function dilemmaPayoff(cooperate: boolean, opponentCooperates: boolean) {
  return cooperate ? (opponentCooperates ? 3 : 0) : (opponentCooperates ? 5 : 1);
}

// Only completed pairs count. Rebuild totals from unique moves, never increment a stored total.
export function dilemmaPlacements(moves: Move[]) {
  const totals = new Map<string, number>();
  for (const move of moves) {
    const reply = moves.find(r => r.playerId === move.opponentId && r.opponentId === move.playerId);
    if (!reply || move.playerId === move.opponentId) continue;
    const points = dilemmaPayoff(move.cooperate, reply.cooperate);
    totals.set(move.playerId, (totals.get(move.playerId) ?? 0) + points);
  }
  return placementsFromScores([...totals].map(([playerId, score]) => ({ playerId, score })));
}

export function decisionsFor(me: string, players: string[], own: Pick<Move, "opponentId" | "cooperate">[], replies: Set<string>): Decision[] {
  return players.filter(id => id !== me).sort().map(opponentId => {
    const move = own.find(m => m.opponentId === opponentId);
    if (move && replies.has(opponentId)) return { opponentId, locked: true };
    return { opponentId, cooperate: move?.cooperate, locked: false };
  });
}
