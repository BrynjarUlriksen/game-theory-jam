import { describe, expect, it } from "vitest";
import { gameTemplates, gamesFromTemplate } from "@/config/games";
import { decisionsFor, dilemmaPayoff, dilemmaPlacements } from "./dilemma";

const move = (playerId: string, opponentId: string, cooperate: boolean) => ({ playerId, opponentId, cooperate });

describe("Fangens dilemma", () => {
  it("uses the one-shot protocol only for the first round", () => {
    const games = gameTemplates.flatMap(gamesFromTemplate).filter(g => g.scoreRule === "dilemma");
    expect(games.map(g => [g.name, g.play])).toEqual([["Fangens dilemma", "rundbord"]]);
  });
  it.each([
    [true, true, 3, 3], [true, false, 0, 5], [false, true, 5, 0], [false, false, 1, 1],
  ] as const)("scores %s against %s", (a, b, x, y) => {
    expect([dilemmaPayoff(a, b), dilemmaPayoff(b, a)]).toEqual([x, y]);
  });
  it("ignores a pending pair and sums each completed encounter once, including zero scores", () => {
    const moves = [move("a", "b", true), move("b", "a", false), move("a", "c", true), move("c", "a", true), move("b", "c", false)];
    expect(dilemmaPlacements(moves)).toEqual([
      { playerId: "b", score: 5, placement: 1 }, { playerId: "a", score: 3, placement: 2 }, { playerId: "c", score: 3, placement: 2 },
    ]);
    expect(dilemmaPlacements(moves.slice(0, 2))[1].score).toBe(0);
    expect(dilemmaPlacements(moves.slice(0, 1))).toEqual([]);
  });
  it("shows only editable own moves, hides pending replies and locks independently", () => {
    const own = [move("a", "b", false), move("a", "c", true)];
    expect(decisionsFor("a", ["a", "b", "c", "d"], own, new Set(["b", "d"]))).toEqual([
      { opponentId: "b", locked: true }, { opponentId: "c", locked: false, cooperate: true },
      { opponentId: "d", locked: false, cooperate: undefined },
    ]);
  });
});
