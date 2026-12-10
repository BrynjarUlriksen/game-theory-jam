// Theory math for a round: payoff matrices plus the worked solution.
// Best responses, Nash equilibria and Pareto-optimal cells are computed here,
// never typed by hand, so a matrix can not show a wrong equilibrium.

export type Cell = (number | string)[];

export type Matrix = {
  /** Row player and column player. */
  rowLabel: string;
  colLabel: string;
  rows: string[];
  cols: string[];
  /** cells[r][c] = [row payoff, col payoff], or one value for plain tables. */
  cells: Cell[][];
  /**
   * nash: two payoffs per cell; best responses and pure Nash equilibria are marked.
   * pareto: two payoffs per cell; Pareto-optimal outcomes are marked.
   * plain: no analysis; `highlight` marks cells.
   */
  mode: "nash" | "pareto" | "plain";
  highlight?: [number, number][];
  caption?: string;
};

export type TheoryMath = {
  matrices?: Matrix[];
  /** Worked solution, one step per line. */
  steps: string[];
};

const num = (v: number | string | undefined) => (typeof v === "number" ? v : NaN);

/** Row player's best responses: for each column, the rows with the highest row payoff. */
export function rowBestResponses(m: Matrix): boolean[][] {
  return m.cells.map((row, r) =>
    row.map((_, c) => {
      const col = m.cells.map((x) => num(x[c][0]));
      return num(m.cells[r][c][0]) === Math.max(...col);
    }),
  );
}

/** Column player's best responses: for each row, the columns with the highest column payoff. */
export function colBestResponses(m: Matrix): boolean[][] {
  return m.cells.map((row) => {
    const best = Math.max(...row.map((x) => num(x[1])));
    return row.map((x) => num(x[1]) === best);
  });
}

/** Pure-strategy Nash equilibria: cells where both players play a best response. */
export function pureNash(m: Matrix): [number, number][] {
  const rb = rowBestResponses(m);
  const cb = colBestResponses(m);
  const out: [number, number][] = [];
  m.cells.forEach((row, r) => row.forEach((_, c) => rb[r][c] && cb[r][c] && out.push([r, c])));
  return out;
}

/** Outcomes no other outcome beats for one player without hurting the other. */
export function paretoOptimal(m: Matrix): [number, number][] {
  const all = m.cells.flatMap((row, r) => row.map((x, c) => ({ r, c, a: num(x[0]), b: num(x[1]) })));
  return all
    .filter((p) => !all.some((q) => q.a >= p.a && q.b >= p.b && (q.a > p.a || q.b > p.b)))
    .map((p) => [p.r, p.c] as [number, number]);
}
