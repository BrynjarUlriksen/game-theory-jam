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

/** Default group size for a play format: pairs for 1 mot 1, teams of 3 for lag, everyone for the rest. */
export function defaultGroupSize(play: string | null | undefined, n: number): number {
  if (play === "1v1" || play === "rundbord") return 2;
  if (play === "lag") return Math.max(2, Math.ceil(n / 2));
  return n;
}

/**
 * Random split into groups of `size`. Leftovers join the last groups one each,
 * so 7 players in pairs gives 2 + 2 + 3, never someone alone.
 */
export function splitGroups(ids: string[], size: number, random: () => number = Math.random): string[][] {
  const pool = [...ids];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  if (pool.length === 0) return [];
  const s = Math.max(1, Math.min(size, pool.length));
  const count = Math.max(1, Math.floor(pool.length / s));
  const groups: string[][] = Array.from({ length: count }, (_, i) => pool.slice(i * s, i * s + s));
  pool.slice(count * s).forEach((id, i) => groups[groups.length - 1 - (i % count)].push(id));
  return groups;
}

/**
 * Whether the host joins the groups. The host plays when that makes the groups even
 * (or when everyone plays together); otherwise the host sits out as game master.
 */
export function hostPlays(othersCount: number, size: number, everyone: boolean): boolean {
  if (everyone) return true;
  return (othersCount + 1) % Math.max(1, size) === 0;
}

/** Ranking rules for reported answers. Null rule = highest (or lowest) score wins. */
export const scoreRules = {
  snitt34: { label: "Nærmest 3/4 av snittet", min: 0, max: 1000 },
} as const;
export type ScoreRule = keyof typeof scoreRules;
export const isScoreRule = (v: unknown): v is ScoreRule => typeof v === "string" && v in scoreRules;

/** 3/4 of the mean of all answers; null with no answers. */
export function snitt34Target(answers: number[]): number | null {
  if (answers.length === 0) return null;
  return (0.75 * answers.reduce((a, b) => a + b, 0)) / answers.length;
}

/**
 * Placements for a rule-based game. One answer per player (the caller passes the latest).
 * snitt34: closest to 3/4 of the mean is 1st; equal distance shares the placement.
 */
export function placementsByRule(
  rule: ScoreRule,
  answers: { playerId: string; score: number }[],
): { playerId: string; placement: number; score: number }[] {
  const target = snitt34Target(answers.map((a) => a.score)) ?? 0;
  // Rounded so float noise does not split a real tie.
  const dist = (x: number) => Math.round(Math.abs(x - target) * 1e6);
  return answers
    .map((a) => ({ ...a, placement: 1 + answers.filter((o) => dist(o.score) < dist(a.score)).length }))
    .sort((a, b) => a.placement - b.placement || a.playerId.localeCompare(b.playerId));
}
