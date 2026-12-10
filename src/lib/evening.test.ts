import { describe, expect, it } from "vitest";
import { agendaFromTemplate, gameTemplates } from "@/config/games";
import { moveStep, parseScore, placementsFromScores } from "./evening";

describe("evening steps", () => {
  const items = agendaFromTemplate(gameTemplates[0]).map((a, i) => ({ ...a, id: i + 10 }));

  it("follows the agreed order", () => {
    expect(items.map((a) => `${a.kind}${a.round ?? ""}`)).toEqual([
      "intro",
      "mellomspill",
      "oppgave1",
      "spill1",
      "resultat1",
      "teori",
      "oppgave2",
      "spill2",
      "resultat2",
      "vinner",
      "ledertavle",
    ]);
  });

  it("theory and everything in round 2 are secret", () => {
    const secret = items.filter((a) => a.secret).map((a) => `${a.kind}${a.round ?? ""}`);
    expect(secret).toEqual(["teori", "oppgave2", "spill2", "resultat2"]);
  });

  it("moves forward and back, null at the ends", () => {
    expect(moveStep(items, null, 1)?.kind).toBe("intro");
    expect(moveStep(items, null, -1)).toBeNull();
    expect(moveStep(items, items[0].id, 1)?.kind).toBe("mellomspill");
    expect(moveStep(items, items[1].id, -1)?.kind).toBe("intro");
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
