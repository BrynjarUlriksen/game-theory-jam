// The evening flow and its pure helpers. The admin moves through agenda steps;
// the screen (/skjerm) renders whatever the current step's kind says.

export const stepKinds = {
  info: "Info",
  intro: "Velkommen",
  mellomspill: "Mellomspill",
  oppgave: "Oppgave",
  spill: "Spill",
  resultat: "Resultat",
  teori: "Teori",
  vinner: "Dagens vinner",
  ledertavle: "Ledertavle",
} as const;
export type StepKind = keyof typeof stepKinds;

export const isStepKind = (v: string): v is StepKind => v in stepKinds;

type Step = { id: number; order: number };

/** The step before or after the current one; null at either end. No current step: the first one. */
export function moveStep<T extends Step>(items: T[], currentId: number | null, dir: 1 | -1): T | null {
  const sorted = [...items].sort((a, b) => a.order - b.order || a.id - b.id);
  const i = sorted.findIndex((a) => a.id === currentId);
  if (i === -1) return dir === 1 ? (sorted[0] ?? null) : null;
  return sorted[i + dir] ?? null;
}

/**
 * Reported scores to placements. Highest score is 1st (lowest when lowerWins).
 * Equal scores share a placement, the next one skips (1, 1, 3).
 */
export function placementsFromScores(
  scores: { playerId: string; score: number }[],
  lowerWins = false,
): { playerId: string; placement: number; score: number }[] {
  const better = (a: number, b: number) => (lowerWins ? a < b : a > b);
  return scores
    .map((s) => ({ ...s, placement: 1 + scores.filter((o) => better(o.score, s.score)).length }))
    .sort((a, b) => a.placement - b.placement || a.playerId.localeCompare(b.playerId));
}

/** Parses a reported score; accepts "12", "12,5", "-3". */
export function parseScore(v: unknown): number | null {
  const s = String(v ?? "").trim().replace(",", ".");
  if (s === "") return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}
