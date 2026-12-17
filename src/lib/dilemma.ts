import { placementsFromScores } from "./evening";

type Move = { playerId: string; opponentId: string; cooperate: boolean; turn?: number };
export type Decision = { opponentId: string; cooperate?: boolean; locked: boolean };
export const repeatedRule = "dilemmaRepeated";
export const isDilemma = (rule: string | null) => rule === "dilemma" || rule === repeatedRule;

export function dilemmaPayoff(cooperate: boolean, opponentCooperates: boolean) {
  return cooperate ? (opponentCooperates ? 3 : 0) : (opponentCooperates ? 5 : 1);
}

// Neither duplicates nor a reply from a different turn count as a new encounter.
export function settledMoves(moves: Move[]) {
  const key = (turn: number, a: string, b: string) => JSON.stringify([turn, a, b]);
  const byKey = new Map(moves.map(m => [key(m.turn ?? 1, m.playerId, m.opponentId), m]));
  return [...byKey.values()].flatMap(m => {
    const turn = m.turn ?? 1;
    const reply = byKey.get(key(turn, m.opponentId, m.playerId));
    if (!reply || m.playerId === m.opponentId) return [];
    return [{ ...m, turn, opponentCooperates: reply.cooperate, payoff: dilemmaPayoff(m.cooperate, reply.cooperate) }];
  });
}

export function dilemmaPlacements(moves: Move[]) {
  const totals = new Map<string, number>();
  for (const { playerId, payoff } of settledMoves(moves)) {
    totals.set(playerId, (totals.get(playerId) ?? 0) + payoff);
  }
  return placementsFromScores([...totals].map(([playerId, score]) => ({ playerId, score })));
}

export function validPairs(groups: string[][] | null, players: string[]) {
  if (!groups?.length || groups.some(pair => pair.length !== 2)) return false;
  const assigned = new Set(groups.flat());
  return assigned.size === 2 * groups.length && assigned.size === players.length && players.every(id => assigned.has(id));
}

// Rotate one side of the shuffled pairs. Nobody keeps the previous opponent.
export function changePairs(groups: string[][], random = Math.random) {
  if (groups.length < 2 || !validPairs(groups, groups.flat())) return null;
  const rows = groups.map(([a, b]) => random() < 0.5 ? [a, b] : [b, a]);
  const shift = 1 + Math.floor(random() * (rows.length - 1));
  return rows.map(([a], i) => [a, rows[(i + shift) % rows.length][1]]);
}

export function decisionsFor(me: string, players: string[], own: Pick<Move, "opponentId" | "cooperate">[], replies: Set<string>): Decision[] {
  return players.filter(id => id !== me).sort().map(opponentId => {
    const move = own.find(m => m.opponentId === opponentId);
    if (move && replies.has(opponentId)) return { opponentId, locked: true };
    return { opponentId, cooperate: move?.cooperate, locked: false };
  });
}
