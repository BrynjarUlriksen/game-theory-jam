import type { GameWithData } from "./data";
import { parseScore, snitt34Target } from "./evening";

export const meanTheory =
  "Venter du et snitt på 400, sikter du mot 300. Hvis alle tenker slik og velger 300, blir målet 225. For hvert slikt steg nærmer målet seg null.";

// Existing games can still contain the original template's claim of a unique equilibrium.
const oldTemplate =
  "Over 750 kan aldri vinne. Da kan ikke over 562 vinne, og så videre. Eneste Nash-likevekt er 0. Snittet sier hvor mange steg gruppa faktisk tenker.";

export function recapTheory(game: { scoreRule: string | null; theory: string | null }) {
  return game.scoreRule === "snitt34" && (!game.theory || game.theory === oldTemplate) ? meanTheory : game.theory;
}

export function meanRecap(game: Pick<GameWithData, "kind" | "status" | "scoreRule" | "results" | "scores" | "theory">) {
  if (game.status !== "ferdig" || game.kind !== "mellomspill" || game.scoreRule !== "snitt34") return null;

  // Use settled answers when available. Otherwise match syncResults: last report per player.
  const answers = game.results.length
    ? game.results.map((row) => parseScore(row.rawValue))
    : [...new Map(game.scores.map((row) => [row.playerId, row.score])).values()];
  const values = answers.filter((n): n is number => n !== null && Number.isFinite(n));
  const theory = recapTheory(game);
  const count = values.length;
  if (count < 2) return { count, mean: null, target: null, theory };

  return {
    count,
    mean: values.reduce((sum, n) => sum + n, 0) / count,
    target: snitt34Target(values),
    theory,
  };
}
