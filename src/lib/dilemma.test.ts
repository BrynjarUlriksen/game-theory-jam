import { describe, expect, it } from "vitest";
import { gameTemplates, gamesFromTemplate } from "@/config/games";
import { changePairs, decisionsFor, dilemmaPayoff, dilemmaPlacements, settledMoves, validPairs } from "./dilemma";

import { placementsFromScores } from "./evening";
import { scoreGame } from "./scoring";

const move = (playerId: string, opponentId: string, cooperate: boolean) => ({ playerId, opponentId, cooperate });

it("converts different payoff scales to the same ten-player standings", () => {
  const scores = (max: number) => {
    const results = placementsFromScores(Array.from({ length: 10 }, (_, i) => ({ playerId: String(i), score: max * (9 - i) / 9 })));
    return scoreGame({ id: 1, meetingId: 1, kind: "kveld", gameMasterId: null, results }).map(r => r.points);
  };
  expect(scores(2)).toEqual([10,9,8,7,6,5,4,3,2,1]);
  expect(scores(200)).toEqual(scores(2));
});

describe("Fangens dilemma", () => {
  it("opens with repeated pairs and keeps the one-shot protocol for the finale", () => {
    const games = gameTemplates.flatMap(gamesFromTemplate).filter(g => g.scoreRule);
    expect(games.map(g => [g.order, g.play, g.scoreRule])).toEqual([
      [1, "1v1", "dilemmaRepeated"], [2, "rundbord", "dilemma"],
    ]);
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
  it("counts each turn once and never pairs moves across turns", () => {
    const first = { ...move("a", "b", true), turn: 1 };
    const second = { ...move("b", "a", false), turn: 2 };
    expect(settledMoves([first, second])).toEqual([]);
    const moves = [first, first, second, { ...second, turn: 1, cooperate: true }, { ...first, turn: 2 }];
    expect(dilemmaPlacements(moves)).toEqual([
      { playerId: "b", score: 8, placement: 1 }, { playerId: "a", score: 3, placement: 2 },
    ]);
  });
  it("changes every opponent without losing a player", () => {
    const pairs = [["a", "b"], ["c", "d"], ["e", "f"], ["g", "h"], ["i", "j"]];
    expect(changePairs([pairs[0]])).toBeNull();
    for (const rand of [0, 0.25, 0.75, 0.999]) {
      const changed = changePairs(pairs, () => rand)!;
      expect(validPairs(changed, pairs.flat())).toBe(true);
      for (const [a, b] of changed) expect(pairs.find(p => p.includes(a))).not.toContain(b);
    }
  });
  it("requires distinct full pairs covering the roster", () => {
    const ids = ["a", "b", "c", "d"];
    expect(validPairs([["a", "b"], ["c", "d"]], ids)).toBe(true);
    expect(validPairs([["a", "b"], ["c", "a"]], ids)).toBe(false);
    expect(validPairs([["a", "b", "c"], ["d"]], ids)).toBe(false);
    expect(validPairs(null, ids)).toBe(false);
  });
  it("shows only editable own moves, hides pending replies and locks independently", () => {
    const own = [move("a", "b", false), move("a", "c", true)];
    expect(decisionsFor("a", ["a", "b", "c", "d"], own, new Set(["b", "d"]))).toEqual([
      { opponentId: "b", locked: true }, { opponentId: "c", locked: false, cooperate: true },
      { opponentId: "d", locked: false, cooperate: undefined },
    ]);
  });
});
