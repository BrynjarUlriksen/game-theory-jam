// The evening flow and its pure helpers. The admin moves through agenda steps;
// the screen (/skjerm) renders whatever the current step's kind says.

export const stepKinds = {
  info: "Info",
  intro: "Velkommen",
  mellomspill: "Mellomspill",
  svar: "Resultat",
  forklaring: "Teori",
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
  highest: {
    label: "Tall, høyest vinner",
    input: { type: "number", min: 0, max: 1000000, step: 1 },
  },
  snitt34: {
    label: "Nærmest 3/4 av snittet",
    input: { type: "number", min: 0, max: 1000, step: 1 },
  },
  traveler: {
    label: "Krav, 2–100",
    input: { type: "number", min: 2, max: 100, step: 1 },
  },
  centipede: {
    label: "Stopp i runde, 1–10",
    input: { type: "number", min: 1, max: 10, step: 1 },
  },
  rps: {
    label: "Trekk",
    input: { type: "choice", options: [{ value: 0, label: "Stein" }, { value: 1, label: "Saks" }, { value: 2, label: "Papir" }] },
  },
  allPay: {
    label: "Bud, 0–100",
    input: { type: "number", min: 0, max: 100, step: 1 },
  },
  nashDemand: {
    label: "Krav av 100",
    input: { type: "number", min: 0, max: 100, step: 1 },
  },
  tullock: {
    label: "Innsats i timer, 0–10",
    input: { type: "number", min: 0, max: 10, step: 0.5 },
  },
  pizza: {
    label: "Velg pizza",
    input: { type: "choice", options: [{ value: 1, label: "Pizza 1" }, { value: 2, label: "Pizza 2" }, { value: 3, label: "Pizza 3" }, { value: 4, label: "Pizza 4" }] },
  },
  stagHunt: {
    label: "Valg",
    input: { type: "choice", options: [{ value: 1, label: "Hjort" }, { value: 0, label: "Hare" }] },
  },
  hotelling: {
    label: "Plassering, 0–100",
    input: { type: "number", min: 0, max: 100, step: 1 },
  },
  brier: {
    label: "Sannsynlighet i prosent",
    input: { type: "number", min: 0, max: 100, step: 1 },
  },
  pub: {
    label: "Valg",
    input: { type: "choice", options: [{ value: 1, label: "Gå" }, { value: 0, label: "Bli hjemme" }] },
  },
  lowestUnique: {
    label: "Positivt heltall",
    input: { type: "number", min: 1, max: 1000, step: 1 },
  },
} as const;
export type ScoreRule = keyof typeof scoreRules;
export type ScoreRuleInput = (typeof scoreRules)[ScoreRule]["input"];
export const isScoreRule = (v: unknown): v is ScoreRule => typeof v === "string" && Object.hasOwn(scoreRules, v);

/**
 * Rank one private answer per player after the game closes.
 * Some games compare every answer against every other answer.
 */
export function placementsByRule(
  rule: ScoreRule,
  answers: { playerId: string; score: number; outcome?: boolean | null }[],
): { playerId: string; placement: number; score: number }[] {
  if (answers.length < 2) return [];
  const payoffs = new Map<string, number>();
  const sumAgainstOthers = (playerIndex: number, payoff: (mine: number, other: number) => number) =>
    answers.reduce((sum, other, otherIndex) => otherIndex === playerIndex ? sum : sum + payoff(answers[playerIndex].score, other.score), 0);

  switch (rule) {
    case "snitt34": {
      const target = snitt34Target(answers.map((x) => x.score)) ?? 0;
      for (const x of answers) payoffs.set(x.playerId, -Math.round(Math.abs(x.score - target) * 1e6));
      break;
    }
    case "highest":
      for (const x of answers) payoffs.set(x.playerId, x.score);
      break;
    case "traveler": {
      for (let i = 0; i < answers.length; i++) {
        const x = answers[i];
        const others = answers.filter((_, j) => i !== j);
        const total = others.reduce((sum, other) => {
          if (x.score === other.score) return sum + x.score;
          return sum + (x.score < other.score ? x.score + 2 : other.score - 2);
        }, 0);
        payoffs.set(x.playerId, total);
      }
      break;
    }
    case "centipede": {
      const totals = new Map<string, number>();
      answers.forEach((x, i) => totals.set(x.playerId, sumAgainstOthers(i, (a, b) => a < b ? 0.75 * 2 ** a : a > b ? 0.25 * 2 ** b : 0.25 * 2 ** a)));
      for (const [playerId, score] of totals) payoffs.set(playerId, score);
      break;
    }
    case "rps": {
      const totals = new Map<string, number>();
      answers.forEach((x, i) => totals.set(x.playerId, sumAgainstOthers(i, (a, b) => Number((a - b + 3) % 3 === 2))));
      for (const [playerId, score] of totals) payoffs.set(playerId, score);
      break;
    }
    case "allPay": {
      const highest = Math.max(...answers.map((x) => x.score));
      const winners = answers.filter((x) => x.score === highest).length;
      for (const x of answers) payoffs.set(x.playerId, (x.score === highest ? 100 / winners : 0) - x.score);
      break;
    }
    case "nashDemand": {
      const totals = new Map<string, number>();
      answers.forEach((x, i) => totals.set(x.playerId, sumAgainstOthers(i, (a, b) => a + b <= 100 ? a : 0)));
      for (const [playerId, score] of totals) payoffs.set(playerId, score);
      break;
    }
    case "tullock": {
      const totalEffort = answers.reduce((sum, x) => sum + x.score, 0);
      for (const x of answers) payoffs.set(x.playerId, totalEffort === 0 ? 0 : (20 * x.score) / totalEffort - x.score);
      break;
    }
    case "pizza": {
    const sums = new Map<number, number>();
    const counts = new Map<number, number>();
    for (const x of answers) {
      sums.set(x.score, (sums.get(x.score) ?? 0) + x.score);
      counts.set(x.score, (counts.get(x.score) ?? 0) + 1);
    }
    for (const x of answers) payoffs.set(x.playerId, (sums.get(x.score) ?? 0) / (counts.get(x.score) ?? 1));
      break;
    }
    case "stagHunt": {
      const deer = answers.filter((x) => x.score === 1).length;
      const threshold = answers.length / 2;
      for (const x of answers) payoffs.set(x.playerId, x.score === 1 ? (deer >= threshold ? 3 : 0) : 1);
      break;
    }
    case "hotelling": {
      const positions = [...new Set(answers.map((x) => x.score))].sort((a, b) => a - b);
      const marketShare = new Map<number, number>();
      positions.forEach((position, i) => {
        const left = i === 0 ? 0 : (positions[i - 1] + position) / 2;
        const right = i === positions.length - 1 ? 100 : (position + positions[i + 1]) / 2;
        marketShare.set(position, right - left);
      });
      const atPosition = new Map<number, number>();
      for (const x of answers) atPosition.set(x.score, (atPosition.get(x.score) ?? 0) + 1);
      for (const x of answers) payoffs.set(x.playerId, (marketShare.get(x.score) ?? 0) / (atPosition.get(x.score) ?? 1));
      break;
    }
    case "brier": {
      for (const x of answers) {
        const outcome = x.outcome === true ? 1 : x.outcome === false ? 0 : 1 - (5 / 6) ** 4;
        payoffs.set(x.playerId, -((x.score / 100 - outcome) ** 2));
      }
      break;
    }
    case "pub": {
      const going = answers.filter((x) => x.score === 1).length;
      for (const x of answers) payoffs.set(x.playerId, x.score === 1 ? (going / answers.length < 0.6 ? 2 : 0) : 1);
      break;
    }
    case "lowestUnique": {
      const counts = new Map<number, number>();
      for (const x of answers) counts.set(x.score, (counts.get(x.score) ?? 0) + 1);
      const unique = answers.filter((x) => counts.get(x.score) === 1);
      if (unique.length === 0) {
        for (const x of answers) payoffs.set(x.playerId, 0);
      } else {
        for (const x of answers) payoffs.set(x.playerId, counts.get(x.score) === 1 ? -x.score : -Infinity);
      }
      break;
    }
  }

  return answers
    .map((answer) => ({
      ...answer,
      placement: 1 + answers.filter((other) => (payoffs.get(other.playerId) ?? 0) > (payoffs.get(answer.playerId) ?? 0)).length,
    }))
    .sort((a, b) => a.placement - b.placement || a.playerId.localeCompare(b.playerId));
}

/** 3/4 of the mean of all answers; null with no answers. */
export function snitt34Target(answers: number[]): number | null {
  if (answers.length === 0) return null;
  return (0.75 * answers.reduce((a, b) => a + b, 0)) / answers.length;
}
