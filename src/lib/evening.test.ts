import { describe, expect, it } from "vitest";
import { agendaFromTemplate, gameTemplates } from "@/config/games";
import { defaultGroupSize, hostPlays, moveStep, parseScore, placementsByRule, placementsFromScores, snitt34Target, splitGroups } from "./evening";

describe("evening steps", () => {
  const items = agendaFromTemplate(gameTemplates[0]).map((a, i) => ({ ...a, id: i + 10 }));

  it("follows the agreed order", () => {
    expect(items.map((a) => `${a.kind}${a.round ?? ""}`)).toEqual([
      "mellomspill",
      "intro",
      "oppgave1",
      "spill1",
      "resultat1",
      "teori",
      "oppgave2",
      "spill2",
      "resultat2",
      "teori",
      "vinner",
      "ledertavle",
    ]);
  });

  it("theory and everything in round 2 are secret", () => {
    const secret = items.filter((a) => a.secret).map((a) => `${a.kind}${a.round ?? ""}`);
    expect(secret).toEqual(["teori", "oppgave2", "spill2", "resultat2", "teori"]);
  });

  it("moves forward and back, null at the ends", () => {
    expect(moveStep(items, null, 1)?.kind).toBe("mellomspill");
    expect(moveStep(items, null, -1)).toBeNull();
    expect(moveStep(items, items[0].id, 1)?.kind).toBe("intro");
    expect(moveStep(items, items[1].id, -1)?.kind).toBe("mellomspill");
    expect(moveStep(items, items.at(-1)!.id, 1)).toBeNull();
  });
});

describe("reported scores", () => {
  it("highest score wins, ties share a placement", () => {
    expect(
      placementsFromScores([
        { playerId: "a", score: 10 },
        { playerId: "b", score: 15 },
        { playerId: "c", score: 10 },
        { playerId: "d", score: 3 },
      ]).map((p) => [p.playerId, p.placement]),
    ).toEqual([
      ["b", 1],
      ["a", 2],
      ["c", 2],
      ["d", 4],
    ]);
  });

  it("lowerWins flips the order", () => {
    const p = placementsFromScores(
      [
        { playerId: "a", score: 0.2 },
        { playerId: "b", score: 0.5 },
      ],
      true,
    );
    expect(p[0]).toMatchObject({ playerId: "a", placement: 1 });
  });

  it("parses comma decimals and rejects junk", () => {
    expect(parseScore("12,5")).toBe(12.5);
    expect(parseScore("-3")).toBe(-3);
    expect(parseScore("")).toBeNull();
    expect(parseScore("abc")).toBeNull();
  });
});

describe("groups", () => {
  const ids = ["a", "b", "c", "d", "e", "f", "g"];
  const seeded = () => {
    let x = 1;
    return () => ((x = (x * 16807) % 2147483647) - 1) / 2147483646;
  };

  it("pairs with an odd count give one trio, nobody alone", () => {
    const g = splitGroups(ids, 2, seeded());
    expect(g.map((x) => x.length).sort()).toEqual([2, 2, 3]);
    expect(g.flat().sort()).toEqual(ids);
  });

  it("every player is in exactly one group", () => {
    for (const size of [2, 3, 4, 7, 10]) {
      const g = splitGroups(ids, size, seeded());
      expect(g.flat().sort()).toEqual(ids);
      expect(g.every((x) => x.length >= Math.min(size, ids.length))).toBe(true);
    }
  });

  it("default size follows the play format", () => {
    expect(defaultGroupSize("1v1", 9)).toBe(2);
    expect(defaultGroupSize("lag", 9)).toBe(5);
    expect(defaultGroupSize("alle", 9)).toBe(9);
  });
});

describe("host", () => {
  it("plays when that makes pairs even", () => {
    expect(hostPlays(7, 2, false)).toBe(true); // 8 → 4 pairs
    expect(hostPlays(8, 2, false)).toBe(false); // 9 → host sits out, 4 pairs
  });

  it("plays when that fills teams of 3", () => {
    expect(hostPlays(8, 3, false)).toBe(true);
    expect(hostPlays(9, 3, false)).toBe(false);
    expect(hostPlays(7, 3, false)).toBe(false); // 8 is not divisible by 3 either: host sits out
  });

  it("always plays when everyone plays together", () => {
    expect(hostPlays(8, 9, true)).toBe(true);
  });
});

describe("3/4 av snittet", () => {
  it("closest to 3/4 of the mean wins, not the highest", () => {
    // mean 400, target 300
    const p = placementsByRule("snitt34", [
      { playerId: "a", score: 1000 },
      { playerId: "b", score: 300 },
      { playerId: "c", score: 200 },
      { playerId: "d", score: 100 },
    ]);
    expect(snitt34Target([1000, 300, 200, 100])).toBe(300);
    expect(p.map((x) => [x.playerId, x.placement])).toEqual([
      ["b", 1],
      ["c", 2],
      ["d", 3],
      ["a", 4],
    ]);
  });

  it("equal distance shares the win (Den/de)", () => {
    // mean 200, target 150: 100 and 200 are both 50 away
    const p = placementsByRule("snitt34", [
      { playerId: "a", score: 100 },
      { playerId: "b", score: 200 },
      { playerId: "c", score: 300 },
    ]);
    expect(p.filter((x) => x.placement === 1).map((x) => x.playerId)).toEqual(["a", "b"]);
    expect(p.find((x) => x.playerId === "c")!.placement).toBe(3);
  });
});
