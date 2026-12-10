import { colBestResponses, paretoOptimal, pureNash, rowBestResponses, type Matrix, type TheoryMath } from "@/lib/theory";

const has = (list: [number, number][] | undefined, r: number, c: number) => !!list?.some(([a, b]) => a === r && b === c);

function MatrixTable({ m }: { m: Matrix }) {
  const two = m.mode !== "plain";
  const rb = m.mode === "nash" ? rowBestResponses(m) : null;
  const cb = m.mode === "nash" ? colBestResponses(m) : null;
  const marked = m.mode === "nash" ? pureNash(m) : m.mode === "pareto" ? paretoOptimal(m) : (m.highlight ?? []);
  return (
    <figure className="overflow-x-auto">
      <table className="border-separate border-spacing-1 text-sm tabular-nums">
        <thead>
          <tr>
            <th className="px-2 text-left text-xs font-semibold text-burgunder-50">
              {m.rowLabel}
              {m.colLabel && ` ╲ ${m.colLabel}`}
            </th>
            {m.cols.map((c) => (
              <th key={c} className="px-3 py-1 text-center font-semibold text-burgunder">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {m.rows.map((row, r) => (
            <tr key={row}>
              <th className="px-2 py-1 text-left font-semibold text-burgunder">{row}</th>
              {m.cells[r].map((cell, c) => (
                <td
                  key={c}
                  className={`min-w-20 rounded-lg px-3 py-2 text-center ${
                    has(marked, r, c) ? "bg-korall font-bold text-white" : "bg-lys-krem"
                  }`}
                >
                  {two ? (
                    <>
                      <span className={rb?.[r][c] ? "underline decoration-2 underline-offset-4" : ""}>{cell[0]}</span>
                      {", "}
                      <span className={cb?.[r][c] ? "underline decoration-2 underline-offset-4" : ""}>{cell[1]}</span>
                    </>
                  ) : (
                    cell[0]
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <figcaption className="mt-1 text-xs text-burgunder-50">
        {m.mode === "nash" && (marked.length ? "Rød: Nash-likevekt. Strek: beste svar." : "Ingen ren Nash-likevekt. Strek: beste svar.")}
        {m.mode === "pareto" && "Rød: Pareto-optimal."}
        {m.caption && (m.mode === "plain" ? m.caption : ` ${m.caption}`)}
      </figcaption>
    </figure>
  );
}

/** Payoff matrices + worked solution. */
export function TheoryMathBlock({ math }: { math: TheoryMath }) {
  return (
    <div className="mt-3 flex flex-col gap-4">
      {math.matrices?.map((m, i) => <MatrixTable key={i} m={m} />)}
      <ol className="flex list-decimal flex-col gap-1 pl-5 text-sm">
        {math.steps.map((s, i) => (
          <li key={i}>{s}</li>
        ))}
      </ol>
    </div>
  );
}
