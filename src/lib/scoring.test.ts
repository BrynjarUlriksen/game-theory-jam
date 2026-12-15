import { describe, expect, it } from "vitest";
import {
  computeStandings,
  dropCountFor,
  rankGame,
  scoreGame,
  tellerTimeline,
  type ScoringGame,
  type ScoringInput,
  type ScoringMeeting,
} from "./scoring";

const P = ["a", "b", "c", "d", "e"];

function meeting(n: number, present = P, status: ScoringMeeting["status"] = "ferdig"): ScoringMeeting {
  return { id: n, number: n, status, presentPlayerIds: present };
}

let gameId = 0;
/** Evening game; `order` lists players from 1st down (no ties). */
function kveld(meetingId: number, order: string[], gameMasterId: string | null = null): ScoringGame {
  return {
    id: ++gameId,
    kind: "kveld",
    meetingId,
    gameMasterId,
    results: order.map((playerId, i) => ({ playerId, placement: i + 1 })),
  };
}

function mellom(beforeMeetingNumber: number, order: string[], countsForBonus = true): ScoringGame {
  return {
    id: ++gameId,
    kind: "mellomspill",
    meetingId: null,
    beforeMeetingNumber,
    countsForBonus,
    gameMasterId: null,
    results: order.map((playerId, i) => ({ playerId, placement: i + 1 })),
  };
}

// Drop logic is tested with explicit rules; the live config has none.
const testDropRules = [
  { afterMeetings: 4, drop: 1 },
  { afterMeetings: 6, drop: 2 },
];

function input(partial: Partial<ScoringInput>): ScoringInput {
  return { playerIds: P, meetings: [], games: [], adjustments: [], dropRules: testDropRules, ...partial };
}

const byId = (s: ReturnType<typeof computeStandings>) =>
  Object.fromEntries(s.map((x) => [x.playerId, x]));

describe("rankGame / scoreGame", () => {
  it("gives N points for 1st down to 1 for last", () => {
    const pts = scoreGame(kveld(1, ["a", "b", "c", "d", "e"]));
    expect(pts.map((p) => [p.playerId, p.points])).toEqual([
      ["a", 5],
      ["b", 4],
      ["c", 3],
      ["d", 2],
      ["e", 1],
    ]);
  });

  it("uses standard competition ranking for ties (1,1,3)", () => {
    const game: ScoringGame = {
      id: 1,
      kind: "kveld",
      meetingId: 1,
      gameMasterId: null,
      results: [
        { playerId: "a", placement: 1 },
        { playerId: "b", placement: 1 },
        { playerId: "c", placement: 2 },
        { playerId: "d", placement: 3 },
      ],
    };
    expect(rankGame(game.results).map((r) => r.rank)).toEqual([1, 1, 3, 4]);
    expect(scoreGame(game).map((r) => r.points)).toEqual([4, 4, 2, 1]);
  });

  it("treats stored placements only as order (gaps are compacted)", () => {
    const ranks = rankGame([
      { playerId: "a", placement: 2 },
      { playerId: "b", placement: 7 },
    ]);
    expect(ranks).toEqual([
      { playerId: "a", rank: 1 },
      { playerId: "b", rank: 2 },
    ]);
  });

  it("excludes the game master from ranking and points", () => {
    // Game master stored at 1st place by mistake: everyone else moves up.
    const pts = scoreGame(kveld(1, ["a", "b", "c", "d"], "a"));
    expect(pts.find((p) => p.playerId === "a")).toBeUndefined();
    expect(pts.map((p) => [p.playerId, p.points])).toEqual([
      ["b", 3],
      ["c", 2],
      ["d", 1],
    ]);
  });

  it("counts participants without a placement as players in last place", () => {
    const game = { ...kveld(1, ["a", "b"]), participantIds: ["a", "b", "c", "gm"], gameMasterId: "gm" };
    expect(scoreGame(game).map((p) => [p.playerId, p.points])).toEqual([
      ["a", 3],
      ["b", 2],
      ["c", 1],
    ]);
  });

  it("gives mellomspill 3/2/1 and nothing below third, with ties", () => {
    const game: ScoringGame = {
      id: 1,
      kind: "mellomspill",
      meetingId: null,
      gameMasterId: null,
      participantIds: ["a", "b", "c", "d", "e"],
      results: [
        { playerId: "a", placement: 1 },
        { playerId: "b", placement: 2 },
        { playerId: "c", placement: 2 },
        { playerId: "d", placement: 4 },
      ],
    };
    expect(scoreGame(game).map((p) => [p.playerId, p.rank, p.points])).toEqual([
      ["a", 1, 3],
      ["b", 2, 2],
      ["c", 2, 2],
      ["d", 4, 0],
    ]);
  });
});

describe("dropCountFor", () => {
  const rules = [
    { afterMeetings: 4, drop: 1 },
    { afterMeetings: 6, drop: 2 },
  ];
  it.each([
    [0, 0],
    [3, 0],
    [4, 1],
    [5, 1],
    [6, 2],
    [8, 2],
  ])("%i completed meetings -> drop %i", (n, expected) => {
    expect(dropCountFor(n, rules)).toBe(expected);
  });
});

describe("computeStandings", () => {
  it("sums game points per meeting; attendance alone is 0", () => {
    const s = byId(
      computeStandings(
        input({
          meetings: [meeting(1)],
          games: [kveld(1, ["a", "b", "c"]), kveld(1, ["b", "a"])],
        }),
      ),
    );
    expect(s.a.teller).toBe(4); // 3 + 1
    expect(s.b.teller).toBe(4); // 2 + 2
    expect(s.c.teller).toBe(1);
    expect(s.d.teller).toBe(0); // present but played nothing
    expect(s.d.meetingScores[0]).toMatchObject({ present: true, score: 0 });
  });

  it("ignores planned meetings and their games", () => {
    const s = byId(
      computeStandings(
        input({ meetings: [meeting(1, P, "planlagt")], games: [kveld(1, ["a"])] }),
      ),
    );
    expect(s.a.totalt).toBe(0);
    expect(s.a.meetingScores).toHaveLength(0);
  });

  it("does not drop anything before the threshold", () => {
    const meetings = [1, 2, 3].map((n) => meeting(n));
    const games = [kveld(1, ["a", "b"]), kveld(2, ["b", "a"]), kveld(3, ["a", "b"])];
    const s = byId(computeStandings(input({ meetings, games })));
    expect(s.a.teller).toBe(s.a.totalt);
    expect(s.a.meetingScores.every((m) => !m.dropped)).toBe(true);
  });

  it("drops the worst meeting after 4 completed meetings, two after 6", () => {
    const meetings = [1, 2, 3, 4, 5, 6].map((n) => meeting(n));
    // a: 3, 2, 3, 1, 3, 2
    const games = [
      kveld(1, ["a", "b", "c"]),
      kveld(2, ["b", "a", "c"]),
      kveld(3, ["a", "b", "c"]),
      kveld(4, ["b", "c", "a"]),
      kveld(5, ["a", "b", "c"]),
      kveld(6, ["b", "a", "c"]),
    ];
    const four = byId(computeStandings(input({ meetings: meetings.slice(0, 4), games })));
    expect(four.a.totalt).toBe(9);
    expect(four.a.teller).toBe(8); // drops the 1 from meeting 4
    expect(four.a.meetingScores.filter((m) => m.dropped).map((m) => m.meetingNumber)).toEqual([4]);

    const six = byId(computeStandings(input({ meetings, games })));
    expect(six.a.totalt).toBe(14);
    expect(six.a.droppedPoints).toBe(3); // 1 (m4) + 2 (m2, earliest of the two 2s)
    expect(six.a.teller).toBe(11);
    expect(six.a.meetingScores.filter((m) => m.dropped).map((m) => m.meetingNumber)).toEqual([2, 4]);
  });

  it("counts only completed meetings toward the threshold and the drop pool", () => {
    const meetings = [meeting(1), meeting(2), meeting(3), meeting(4, P, "live")];
    const games = [kveld(1, ["a"]), kveld(2, ["a"]), kveld(3, ["a"]), kveld(4, ["b", "a"])];
    const s = byId(computeStandings(input({ meetings, games })));
    expect(s.a.totalt).toBe(4);
    expect(s.a.teller).toBe(4); // 3 completed: no drop yet; live meeting still counts
  });

  it("drops absences first", () => {
    const meetings = [meeting(1), meeting(2, ["b", "c"]), meeting(3), meeting(4)];
    const games = [
      kveld(1, ["b", "c", "a"]),
      kveld(2, ["b", "c"]),
      kveld(3, ["a", "b"]),
      kveld(4, ["a", "b"]),
    ];
    const s = byId(computeStandings(input({ meetings, games })));
    const dropped = s.a.meetingScores.filter((m) => m.dropped);
    expect(dropped).toEqual([expect.objectContaining({ meetingNumber: 2, present: false, score: 0 })]);
    expect(s.a.teller).toBe(5); // 1 + 2 + 2
  });

  it("prefers dropping an absence over a present 0-point meeting", () => {
    const meetings = [meeting(1), meeting(2), meeting(3, ["b"]), meeting(4)];
    const games = [kveld(1, ["a"]), kveld(3, ["b"]), kveld(4, ["a"])];
    const s = byId(computeStandings(input({ meetings, games })));
    // a: m1=1, m2=0 present, m3=0 absent, m4=1
    expect(s.a.meetingScores.find((m) => m.dropped)?.meetingNumber).toBe(3);
  });

  it("includes between-meeting scores when their linked meeting has started, not before", () => {
    const games = [{ ...mellom(1, ["a", "b"]), countsForBonus: true }];
    const planned = byId(computeStandings(input({ meetings: [meeting(1, [], "planlagt")], games })));
    expect(planned.a.bonus).toBe(0);
    const live = byId(computeStandings(input({ meetings: [meeting(1, [], "live")], games })));
    expect(live.a.bonus).toBe(3);
  });

  it("keeps preference and forecast games out of season points", () => {
    const games = [
      { ...mellom(1, ["a", "b"]), countsForBonus: false },
    ];
    const s = byId(computeStandings(input({ meetings: [meeting(1)], games })));
    expect(s.a.bonus).toBe(0);
    expect(s.a.placementCounts).toEqual([]);
  });

  it("never drops mellomspill bonus or adjustments", () => {
    const meetings = [1, 2, 3, 4, 5, 6].map((n) => meeting(n));
    const s = byId(
      computeStandings(
        input({
          meetings,
          games: [mellom(1, ["c", "a", "b"]), mellom(2, ["c"])],
          adjustments: [
            { playerId: "c", points: 4 },
            { playerId: "a", points: -1 },
          ],
        }),
      ),
    );
    expect(s.c.bonus).toBe(6);
    expect(s.c.adjustments).toBe(4);
    expect(s.c.teller).toBe(10);
    expect(s.c.totalt).toBe(10);
    expect(s.c.droppedPoints).toBe(0);
    expect(s.a.teller).toBe(1); // 2 bonus - 1 adjustment
  });

  it("game master gets 0 for that game but scores in other games", () => {
    const s = byId(
      computeStandings(
        input({
          meetings: [meeting(1)],
          games: [kveld(1, ["a", "b", "c"], "a"), kveld(1, ["a", "b"])],
        }),
      ),
    );
    expect(s.a.teller).toBe(2); // only the second game
    expect(s.b.teller).toBe(2 + 1);
    expect(s.a.placementCounts).toEqual([1]);
  });

  it("sorts by teller, not totalt", () => {
    const meetings = [1, 2, 3, 4].map((n) => meeting(n));
    const games = [
      kveld(1, ["a", "b"]),
      kveld(2, ["a", "b"]),
      kveld(3, ["a", "b"]),
      kveld(4, ["a", "b"]),
      kveld(4, ["b", "c"]),
      kveld(4, ["b", "c"]),
      kveld(4, ["b", "c"]),
    ];
    const s = computeStandings(input({ meetings, games }));
    // a: 2,2,2,2 -> totalt 8, teller 6. b: 1,1,1,7 -> totalt 10, teller 9.
    expect(s[0].playerId).toBe("b");
    expect(s[0]).toMatchObject({ teller: 9, totalt: 10 });
    expect(s[1]).toMatchObject({ playerId: "a", teller: 6, totalt: 8 });
  });

  it("breaks teller ties by countback over all games, incl. mellomspill", () => {
    const meetings = [meeting(1)];
    // a: 1st (3). b: 2nd + 3rd (2+1 = 3) -> a wins on more 1st places.
    const games = [kveld(1, ["a", "b", "c"]), kveld(1, ["c", "d", "b"])];
    const s = computeStandings(input({ meetings, games }));
    const a = s.find((x) => x.playerId === "a")!;
    const b = s.find((x) => x.playerId === "b")!;
    expect(a.teller).toBe(b.teller);
    expect(a.rank).toBeLessThan(b.rank);

    // Countback goes deeper: equal 1sts, more 2nds wins. Mellomspill 2nd place
    // breaks the tie even though it gives the same teller via adjustments.
    const s2 = byId(
      computeStandings(
        input({
          meetings,
          games: [kveld(1, ["a", "b"]), kveld(1, ["b", "a"]), mellom(1, ["c", "d", "a"])],
          adjustments: [{ playerId: "b", points: 1 }],
        }),
      ),
    );
    // a: 2+1+1(bonus 3rd) = 4 ; b: 1+2+1(adj) = 4. Both one 1st, one 2nd; a has a 3rd.
    expect(s2.a.teller).toBe(4);
    expect(s2.b.teller).toBe(4);
    expect(s2.a.rank).toBeLessThan(s2.b.rank);
  });

  it("gives a shared rank when teller and countback are equal", () => {
    const s = computeStandings(
      input({ meetings: [meeting(1)], games: [kveld(1, ["a", "b", "c"]), kveld(1, ["b", "a", "c"])] }),
    );
    const ranks = Object.fromEntries(s.map((x) => [x.playerId, x.rank]));
    expect(ranks.a).toBe(1);
    expect(ranks.b).toBe(1);
    expect(ranks.c).toBe(3);
    expect(ranks.d).toBe(4);
    expect(ranks.e).toBe(4);
  });

  it("builds snapshots per meeting for the chart", () => {
    const meetings = [1, 2, 3, 4, 5].map((n) => meeting(n));
    const games = [
      mellom(1, ["b"]),
      kveld(1, ["a", "b"]),
      kveld(2, ["a", "b"]),
      kveld(3, ["a", "b"]),
      kveld(4, ["b", "a"]),
      kveld(5, ["b", "a"]),
      mellom(6, ["a"]), // not yet reached in any snapshot
    ];
    const tl = tellerTimeline(input({ meetings, games, adjustments: [{ playerId: "a", points: 10, meetingNumber: 5 }] }));
    // a: 2,2,2,1,1 (+10 adj at m5). b: 1,1,1,2,2 (+3 bonus before m1). One drop from m4.
    expect(tl.map((t) => t.teller.a)).toEqual([2, 4, 6, 6, 17]);
    expect(tl.map((t) => t.teller.b)).toEqual([4, 5, 6, 7, 9]);
  });
});
