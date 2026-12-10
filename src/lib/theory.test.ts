import { describe, expect, it } from "vitest";
import { gameTemplates } from "@/config/games";
import { roundMath } from "@/config/theory-math";
import { paretoOptimal, pureNash, type Matrix } from "./theory";

const m = (id: string, round: 1 | 2, i = 0) => roundMath[id][round].matrices![i];
const label = (mx: Matrix, cells: [number, number][]) => cells.map(([r, c]) => `${mx.rows[r]}/${mx.cols[c]}`);

describe("theory math", () => {
  it("has worked math for both rounds of every season evening", () => {
    for (const t of gameTemplates) {
      expect(roundMath[t.id], t.id).toBeDefined();
      expect(roundMath[t.id][1].steps.length).toBeGreaterThan(2);
      expect(roundMath[t.id][2].steps.length).toBeGreaterThan(2);
    }
  });

  it("prisoner's dilemma: only (Svik, Svik), and it is not Pareto-optimal", () => {
    const pd = m("svik-eller-samarbeid", 1);
    expect(label(pd, pureNash(pd))).toEqual(["Svik/Svik"]);
    expect(label(pd, paretoOptimal(pd))).not.toContain("Svik/Svik");
  });

  it("repeated PD: cooperation pays 18 vs 10 at δ = 5/6, threshold δ = 1/2", () => {
    const d = 5 / 6;
    expect(3 / (1 - d)).toBeCloseTo(18);
    expect(5 + d / (1 - d)).toBeCloseTo(10);
    // 3/(1-δ) = 5 + δ/(1-δ)  <=>  δ = 1/2
    const t = 0.5;
    expect(3 / (1 - t)).toBeCloseTo(5 + t / (1 - t));
  });

  it("public goods: payoffs 10/28/2/20 with N = 10", () => {
    const pay = (g: number, others: number) => 10 - g + (2 * (g + others)) / 10;
    expect([pay(0, 0), pay(0, 90), pay(10, 0), pay(10, 90)]).toEqual([10, 28, 2, 20]);
    expect(m("felleskassen", 1).cells.flat().map((c) => c[0])).toEqual([10, 28, 2, 20]);
  });

  it("entry game: two Nash equilibria, one subgame perfect", () => {
    const e = m("kakefordeling", 2);
    expect(label(e, pureNash(e)).sort()).toEqual(["Inn/Dele", "Ut/Priskrig"]);
  });

  it("coordination has two pure equilibria; penalties have none", () => {
    const c = m("tankelesing", 1);
    expect(pureNash(c)).toHaveLength(2);
    expect(pureNash(m("tankelesing", 2, 0))).toHaveLength(0);
    expect(pureNash(m("tankelesing", 2, 1))).toHaveLength(0);
  });

  it("penalties: keeper left 1/4, shooter 1/2, goal 70 %", () => {
    const p = (80 - 60) / (80 - 60 + (100 - 40));
    const q = (100 - 60) / (100 - 60 + (80 - 40));
    expect(p).toBeCloseTo(0.25);
    expect(q).toBeCloseTo(0.5);
    expect(40 * p + 80 * (1 - p)).toBeCloseTo(70);
    expect(100 * p + 60 * (1 - p)).toBeCloseTo(70);
    expect(40 * q + 100 * (1 - q)).toBeCloseTo(70);
  });

  it("winner's curse: expected max error ≈ 25 kr with 10 bidders", () => {
    expect((30 * 9) / 11).toBeCloseTo(24.55, 2);
  });

  it("lemons: buyer value is 0.75 · price", () => {
    for (const row of m("myntglasset", 2).cells) expect(row[1][0]).toBeCloseTo(0.75 * 2 * Number(row[0][0]));
  });

  it("two issues: middle is not Pareto-optimal, (Lav, Treg) is", () => {
    const n = m("handelen", 2);
    const po = label(n, paretoOptimal(n));
    expect(po).toContain("Lav/Treg");
    expect(po).not.toContain("Middels/Middels");
  });

  it("Nash bargaining: 40/60, then 50/50 with a better BATNA", () => {
    const nbs = (a: number, b: number) => [a + (100 - a - b) / 2, b + (100 - a - b) / 2];
    expect(nbs(20, 40)).toEqual([40, 60]);
    expect(nbs(40, 40)).toEqual([50, 50]);
  });

  it("signaling: separating equilibrium holds", () => {
    expect(20 - 4).toBeGreaterThan(10);
    expect(20 - 12).toBeLessThan(10);
  });

  it("moral hazard: bonus ≥ 9, profit 17.5 vs 22 observable vs 15 fixed", () => {
    const b = 3 / (5 / 6 - 1 / 2);
    expect(b).toBeCloseTo(9);
    expect((5 / 6) * (30 - 9)).toBeCloseTo(17.5);
    expect((5 / 6) * 30 - 3).toBeCloseTo(22);
    expect((5 / 6) * 9 - 3).toBeCloseTo(4.5);
  });

  it("Shapley: A 40, B 30, C 20", () => {
    const cells = m("gruppa-bestemmer", 1).cells;
    const avg = [0, 1, 2].map((i) => cells.reduce((s, r) => s + Number(r[i][0]), 0) / 6);
    expect(avg).toEqual([40, 30, 20]);
  });

  it("voting: plurality Pasta, runoff Kebab, Borda and Condorcet Sushi", () => {
    const profile: [number, string[]][] = [
      [6, ["Pasta", "Sushi", "Kebab"]],
      [5, ["Kebab", "Sushi", "Pasta"]],
      [4, ["Sushi", "Kebab", "Pasta"]],
    ];
    const first = (c: string) => profile.filter(([, r]) => r[0] === c).reduce((s, [n]) => s + n, 0);
    const borda = (c: string) => profile.reduce((s, [n, r]) => s + n * (2 - r.indexOf(c)), 0);
    const beats = (a: string, b: string) =>
      profile.filter(([, r]) => r.indexOf(a) < r.indexOf(b)).reduce((s, [n]) => s + n, 0);
    expect([first("Pasta"), first("Kebab"), first("Sushi")]).toEqual([6, 5, 4]);
    expect(beats("Kebab", "Pasta")).toBe(9);
    expect([borda("Pasta"), borda("Kebab"), borda("Sushi")]).toEqual([12, 14, 19]);
    expect([beats("Sushi", "Pasta"), beats("Sushi", "Kebab")]).toEqual([9, 10]);
  });
});

describe("theory tables", () => {
  it("auction table matches 30 · (n − 1)/(n + 1)", () => {
    const rows = roundMath.myntglasset[1].matrices![0];
    rows.rows.forEach((n, i) => {
      expect(String(rows.cells[i][0][0])).toBe(`+${Math.round((30 * (Number(n) - 1)) / (Number(n) + 1))} kr`);
    });
  });

  it("bargaining table matches the Nash bargaining solution", () => {
    const t = roundMath.handelen[1].matrices![0];
    t.rows.forEach((a, r) =>
      t.cols.forEach((b, c) => {
        const A = Number(a), Bv = Number(b);
        const want = A + Bv <= 100 ? [A + (100 - A - Bv) / 2, Bv + (100 - A - Bv) / 2] : ["–", "–"];
        expect(t.cells[r][c]).toEqual(want);
      }),
    );
  });
});

describe("evenings 9–12", () => {
  const binGe = (n: number, k: number) => {
    let p = 0;
    for (let i = 0; i < k; i++) {
      let c = 1;
      for (let j = 0; j < i; j++) c = (c * (n - j)) / (j + 1);
      p += c * (1 / 6) ** i * (5 / 6) ** (n - i);
    }
    return 1 - p;
  };

  it("bankrun: two equilibria, mixed at 6/11; guarantee leaves one", () => {
    const b = m("bankrun", 1);
    expect(label(b, pureNash(b)).sort()).toEqual(["Ta ut/Ta ut", "Vent/Vent"]);
    const q = 6 / 11;
    expect(15 * q).toBeCloseTo(10 * q + 6 * (1 - q));
    expect(label(m("bankrun", 2), pureNash(m("bankrun", 2)))).toEqual(["Vent/Vent"]);
  });

  it("platform: payoffs and tipping point at 6 of 11", () => {
    const t = m("plattform", 1);
    t.rows.forEach((a, r) => {
      const A = Number(a);
      expect(t.cells[r][0][0]).toBe(2 * A + 1);
      expect(t.cells[r][1][0]).toBe(2 * (11 - A));
      const bestA = 2 * A + 1 >= 2 * (11 - A);
      expect(t.highlight).toContainEqual([r, bestA ? 0 : 1]);
    });
  });

  it("platform: subsidy 27 − 4k, total 78", () => {
    const t = m("plattform", 2);
    let sum = 0;
    t.rows.forEach((k, r) => {
      const K = Number(k);
      expect(t.cells[r].map((c) => c[0])).toEqual([2 * (12 - K) + 1, 2 * (K - 1), 27 - 4 * K]);
      sum += 27 - 4 * K;
    });
    expect(sum).toBe(78);
  });

  it("liar's dice tables match Bin(n, 1/6)", () => {
    const one = m("liars-dice", 1);
    one.rows.forEach((k, r) => expect(one.cells[r][0][0]).toBe(`${Math.round(binGe(15, Number(k)) * 100)} %`));
    const two = m("liars-dice", 2);
    two.rows.forEach((k, r) => expect(two.cells[r][1][0]).toBe(`${Math.round(binGe(14, Number(k)) * 100)} %`));
    const prior = binGe(5, 2);
    expect(prior).toBeCloseTo(0.196, 3);
    expect((0.8 * prior) / (0.8 * prior + 0.2 * (1 - prior))).toBeCloseTo(0.494, 3);
  });

  it("bots: equilibria, tournament totals and invasion threshold", () => {
    const b = m("bots", 1);
    expect(label(b, pureNash(b)).sort()).toEqual(["Alltid svik/Alltid svik", "Tit-for-tat/Tit-for-tat"]);
    const u = b.cells.map((row) => row.map((c) => Number(c[0])));
    const total = (i: number, counts: number[]) => counts.reduce((s, n, j) => s + n * u[i][j], 0);
    expect([0, 1, 2].map((i) => total(i, [1, 1, 1]))).toEqual([34, 39, 30]);
    expect([0, 1, 2].map((i) => total(i, [3, 1, 1]))).toEqual([64, 57, 60]);
    const x = 1 / 7;
    expect(15 * x + 4 * (1 - x)).toBeCloseTo(9 * x + 5 * (1 - x));
    const t = m("bots", 2);
    [0, 0.1, 1 / 7, 0.5, 1].forEach((x, r) => {
      const f = (v: number) => v.toFixed(1).replace(".", ",");
      expect(t.cells[r].map((c) => c[0])).toEqual([f(11 * x + 4), f(4 * x + 5)]);
    });
  });
});

describe("mellomspill", () => {
  const nash = (S: number[], u: (a: number, b: number) => number) =>
    S.flatMap((a) => S.map((b) => [a, b] as const)).filter(
      ([a, b]) => u(a, b) === Math.max(...S.map((x) => u(x, b))) && u(b, a) === Math.max(...S.map((y) => u(y, a))),
    );
  const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

  it("traveler's dilemma: only (2, 2)", () => {
    const u = (a: number, b: number) => (a === b ? a : a < b ? a + 2 : b - 2);
    expect(nash(range(2, 100), u)).toEqual([[2, 2]]);
  });

  it("centipede: someone stops in round 1 in every equilibrium", () => {
    const u = (a: number, b: number) => (a < b ? 0.75 * 2 ** a : a > b ? 0.25 * 2 ** b : 0.25 * 2 ** a);
    const eq = nash(range(1, 10), u);
    expect(eq.length).toBeGreaterThan(0);
    for (const [a, b] of eq) expect(Math.min(a, b)).toBe(1);
  });

  it("Hotelling with two: only (50, 50)", () => {
    const u = (a: number, b: number) => (a === b ? 50 : a < b ? (a + b) / 2 : 100 - (a + b) / 2);
    expect(nash(range(0, 100), u)).toEqual([[50, 50]]);
  });

  it("Tullock with 12: ≈ 1.5 hours each, 18.3 of 20 spent", () => {
    const x = (20 * 11) / 144;
    expect(x).toBeCloseTo(1.53, 2);
    expect(12 * x).toBeCloseTo(18.33, 2);
  });

  it("Brier: truth-telling beats 100 %", () => {
    const p = 1 - (5 / 6) ** 4;
    const loss = (r: number) => p * (1 - r) ** 2 + (1 - p) * r ** 2;
    expect(p).toBeCloseTo(0.518, 3);
    expect(loss(p)).toBeCloseTo(0.25, 3);
    expect(loss(1)).toBeCloseTo(0.482, 3);
  });

  it("one mellomspill before every meeting", async () => {
    const { mellomspillTemplates, season } = await import("@/config/games");
    expect(mellomspillTemplates.map((m) => m.before).filter(Boolean)).toEqual(season.map((_, i) => i + 1));
  });
});
