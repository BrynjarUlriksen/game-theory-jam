export const foodRules = "Velg hva du vil spise, og gjett hvilken mat som får flest stemmer. Riktig tips gir 3 sesongpoeng, også ved delt førsteplass.";
export const foodTheory = "Stemmen din påvirker bestillingen. Tipset ditt gjelder hva gruppa velger. Hvis din stemme avgjør, kan de to valgene påvirke hverandre.";
export const defaultFoods = ["Pizza", "Sushi", "Indisk"];
export type Ballot = { playerId: string; vote: string; prediction: string };

export function parseMenu(text: string) {
  const menu = text.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  if (menu.length < 2 || menu.length > 20 || menu.some(s => s.length > 80) ||
    new Set(menu.map(s => s.toLocaleLowerCase("nb"))).size !== menu.length) {
    throw new Error("Velg 2–20 ulike matretter (maks 80 tegn hver).");
  }
  return menu;
}

export function foodResult(menu: string[], ballots: Ballot[]) {
  const tally = menu.map(food => ({ food, votes: ballots.filter(b => b.vote === food).length }));
  const high = Math.max(0, ...tally.map(r => r.votes));
  const top = tally.filter(r => high > 0 && r.votes === high).map(r => r.food);
  const points = ballots.map(b => ({ playerId: b.playerId, points: top.includes(b.prediction) ? 3 : 0 }));
  return { tally, top, points };
}
