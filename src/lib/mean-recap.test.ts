import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { MeanRecap } from "@/components/mean-recap";
import type { GameWithData } from "./data";
import { meanRecap, meanTheory } from "./mean-recap";

const game = {
  kind: "mellomspill",
  status: "ferdig",
  scoreRule: "snitt34",
  theory: null,
  results: [
    { gameId: 1, playerId: "a", placement: 1, rawValue: "0" },
    { gameId: 1, playerId: "b", placement: 2, rawValue: "101" },
  ],
  scores: [],
} satisfies Parameters<typeof meanRecap>[0];

function render(overrides: Partial<GameWithData> = {}) {
  return renderToStaticMarkup(createElement(MeanRecap, { game: { ...game, ...overrides } as GameWithData }));
}

describe("MeanRecap", () => {
  it("hides even populated results and theory outside closed snitt34 mellomspill", () => {
    expect(render({ status: "aapen", theory: "Skjult" })).toBe("");
    expect(render({ status: "planlagt" })).toBe("");
    expect(render({ kind: "kveld" })).toBe("");
    expect(render({ scoreRule: "highest" })).toBe("");
  });

  it("shows the mean and target with Norwegian decimals and default theory", () => {
    const html = render();
    expect(html).toContain("Snitt");
    expect(html).toContain("50,5");
    expect(html).toContain("3/4 av snittet");
    expect(html).toContain("37,88");
    expect(html).toContain(meanTheory);
  });

  it("preserves custom theory instead of adding the default", () => {
    const html = render({ theory: "Egen teori" });
    expect(html).toContain("Egen teori");
    expect(html).not.toContain(meanTheory);
  });

  it("counts only the last report per player when settled results are absent", () => {
    const report = (playerId: string, score: number | null) => ({ playerId, reportedBy: playerId, reportId: playerId, score });
    const scores = [report("a", 900), report("a", 0), report("b", 100), report("c", null)];
    expect(meanRecap({ ...game, results: [], scores })).toMatchObject({ count: 2, mean: 50, target: 37.5 });
  });

  it("shows only the count and theory for fewer than two answers", () => {
    expect(render({ results: [] })).toContain("0 svar");
    const html = render({ results: game.results.slice(0, 1) });
    expect(html).toContain("1 svar");
    expect(html).toContain(meanTheory);
    expect(html).not.toMatch(/<dl|vinner/i);
  });
});
