import { describe, expect, it } from "vitest";
import { foodResult, parseMenu } from "./matvalg";
import { scoreGame } from "./scoring";
import { mellomspillTemplates } from "@/config/games";

describe("Matvalg", () => {
  it("takes season slot two and keeps Traveler in slot eight", () => {
    expect(mellomspillTemplates.find(t => t.before === 2)?.scoreRule).toBe("matvalg");
    expect(mellomspillTemplates.find(t => t.before === 8)?.scoreRule).toBe("traveler");
  });
  it("counts votes only, pays all top predictions and no consolation points", () => {
    const ballots = [ ['A','B'], ['A','C'], ['B','B'], ['B','C'] ].map(([vote,prediction],i) => ({ playerId: String(i), vote, prediction }));
    const { tally, top, points } = foodResult(['A','B','C'], ballots);
    expect(tally.map(r => r.votes)).toEqual([2,2,0]);
    expect(top).toEqual(['A','B']);
    const game = { id: 2, kind: 'mellomspill' as const, meetingId: null, gameMasterId: null, scoreRule: 'matvalg', results: points.map(p => ({ playerId: p.playerId, placement: p.points ? 1 : 2 })) };
    expect(scoreGame(game).map(p => p.points)).toEqual([3,0,3,0]);
    expect(scoreGame({...game, results: [{playerId:'only',placement:2}]})[0].points).toBe(0);
  });
  it("does not choose a food without votes", () => {
    expect(foodResult(['A','B'],[]).top).toEqual([]);
  });
  it("requires distinct real options", () => {
    expect(parseMenu(' Sushi \n\nTaco')).toEqual(['Sushi','Taco']);
    expect(() => parseMenu('Sushi\nsushi')).toThrow();
  });
});
