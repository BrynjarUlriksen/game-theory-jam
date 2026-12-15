import {
  dropRules as defaultDropRules,
  mellomspillPlacementPoints,
  type DropRule,
} from "@/config/rules";

// Pure scoring logic. Points are always derived from placements; nothing here
// touches the database.

export type MeetingStatus = "planlagt" | "live" | "ferdig";

export type ScoringMeeting = {
  id: number;
  number: number;
  status: MeetingStatus;
  /** Players marked present. Absent players score 0 for the meeting. */
  presentPlayerIds: string[];
};

export type ScoringResult = { playerId: string; placement: number };

export type ScoringGame = {
  id: number;
  kind: "kveld" | "mellomspill";
  status?: "planlagt" | "aapen" | "ferdig";
  meetingId: number | null;
  /** Set for `mellomspill`: the meeting number this game is played before. */
  beforeMeetingNumber?: number | null;
  countsForBonus?: boolean;
  scoreRule?: string | null;
  gameMasterId: string | null;
  /**
   * Who played this game. Participants without a placement get the
   * participation point (kveld only) but no placement. Omit to use the players
   * that have a result.
   */
  participantIds?: string[];
  results: ScoringResult[];
};

export type ScoringAdjustment = {
  playerId: string;
  points: number;
  /** Counted in snapshots from this meeting on; null = only in current standings. */
  meetingNumber?: number | null;
};

export type ScoringInput = {
  playerIds: string[];
  meetings: ScoringMeeting[];
  games: ScoringGame[];
  adjustments: ScoringAdjustment[];
  dropRules?: DropRule[];
};

export type RankedEntry = { playerId: string; rank: number; points: number };

export type MeetingScore = {
  meetingId: number;
  meetingNumber: number;
  score: number;
  present: boolean;
  completed: boolean;
  dropped: boolean;
};

export type Standing = {
  playerId: string;
  rank: number;
  /** Counting total: meeting scores after drops + bonus + adjustments. */
  teller: number;
  /** Everything, no drops. */
  totalt: number;
  meetingScores: MeetingScore[];
  bonus: number;
  adjustments: number;
  droppedPoints: number;
  /** placementCounts[0] = number of 1st places, [1] = 2nd, ... (all games). */
  placementCounts: number[];
  wins: number;
};

/**
 * Standard competition ranking (1,1,3). The stored placement only orders the
 * players; equal stored placements are ties. Game masters are removed first.
 */
export function rankGame(
  results: ScoringResult[],
  gameMasterId: string | null = null,
): { playerId: string; rank: number }[] {
  const eligible = results.filter((r) => r.playerId !== gameMasterId);
  return eligible
    .map((r) => ({
      playerId: r.playerId,
      rank: 1 + eligible.filter((o) => o.placement < r.placement).length,
    }))
    .sort((a, b) => a.rank - b.rank || a.playerId.localeCompare(b.playerId));
}

/** Evening: N players gives N for 1st down to 1 for last. Mellomspill: fixed bonus table. */
export function placementPoints(rank: number, kind: ScoringGame["kind"], playerCount: number): number {
  if (kind === "kveld") return Math.max(1, playerCount - rank + 1);
  return mellomspillPlacementPoints[rank - 1] ?? 0;
}

/** Points per player for one game, game master excluded. */
export function scoreGame(game: ScoringGame): RankedEntry[] {
  if (game.kind === "mellomspill" && game.scoreRule === "matvalg") {
    return game.results.map(({ playerId, placement }) => ({ playerId, rank: placement === 1 ? 1 : 0, points: placement === 1 ? 3 : 0 }));
  }
  const order = rankGame(game.results, game.gameMasterId);
  if (game.kind !== "kveld") {
    return order.map((r) => ({ ...r, points: placementPoints(r.rank, game.kind, order.length) }));
  }
  if (order.length === 0) return [];

  // Participants without a placement count as players and share last place (1 p).
  const rankedIds = new Set(order.map((r) => r.playerId));
  const unrankedIds = (game.participantIds ?? []).filter((id) => id !== game.gameMasterId && !rankedIds.has(id));
  const n = order.length + unrankedIds.length;
  return [
    ...order.map((r) => ({ ...r, points: placementPoints(r.rank, game.kind, n) })),
    ...unrankedIds.map((playerId) => ({ playerId, rank: 0, points: 1 })),
  ];
}

export function dropCountFor(completedMeetings: number, rules: DropRule[]): number {
  return rules.reduce(
    (max, r) => (completedMeetings >= r.afterMeetings ? Math.max(max, r.drop) : max),
    0,
  );
}

/**
 * Picks the meetings to drop: lowest score first, absences before present
 * players on equal score, then the earliest meeting.
 */
export function pickDropped(scores: MeetingScore[], count: number): Set<number> {
  const candidates = scores
    .filter((s) => s.completed)
    .sort(
      (a, b) =>
        a.score - b.score ||
        Number(a.present) - Number(b.present) ||
        a.meetingNumber - b.meetingNumber,
    );
  return new Set(candidates.slice(0, Math.max(0, count)).map((s) => s.meetingId));
}

function compareCountback(a: number[], b: number[]): number {
  const len = Math.max(a.length, b.length);
  for (let i = 0; i < len; i++) {
    const diff = (b[i] ?? 0) - (a[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

export type StandingsOptions = {
  /** Snapshot as of this meeting number (inclusive). Omit for current standings. */
  upToMeetingNumber?: number;
};

export function computeStandings(
  input: ScoringInput,
  options: StandingsOptions = {},
): Standing[] {
  const rules = input.dropRules ?? defaultDropRules;
  const upTo = options.upToMeetingNumber ?? Infinity;
  const snapshot = options.upToMeetingNumber !== undefined;

  const meetings = input.meetings
    .filter((m) => m.status !== "planlagt" && m.number <= upTo)
    .sort((a, b) => a.number - b.number);
  const meetingIds = new Set(meetings.map((m) => m.id));
  const completedCount = meetings.filter((m) => m.status === "ferdig").length;
  const dropCount = dropCountFor(completedCount, rules);

  const kveldGames = input.games.filter(
    (g) => g.kind === "kveld" && g.meetingId !== null && meetingIds.has(g.meetingId),
  );
  const mellanMeetingNumbers = new Set(
    input.meetings
      .filter((m) => m.status !== "planlagt" && (!snapshot || m.number <= upTo))
      .map((m) => m.number),
  );
  const mellomspill = input.games.filter(
    (g) =>
      g.kind === "mellomspill" &&
      g.beforeMeetingNumber != null &&
      mellanMeetingNumbers.has(g.beforeMeetingNumber) &&
      (!snapshot || g.beforeMeetingNumber <= upTo),
  );
  const adjustments = input.adjustments.filter(
    (a) => !snapshot || (a.meetingNumber != null && a.meetingNumber <= upTo),
  );

  type Acc = {
    perMeeting: Map<number, number>;
    bonus: number;
    adjustments: number;
    placementCounts: number[];
  };
  const acc = new Map<string, Acc>(
    input.playerIds.map((id) => [
      id,
      { perMeeting: new Map(), bonus: 0, adjustments: 0, placementCounts: [] },
    ]),
  );
  const countPlacement = (a: Acc, rank: number) => {
    if (rank < 1) return;
    while (a.placementCounts.length < rank) a.placementCounts.push(0);
    a.placementCounts[rank - 1]++;
  };

  for (const game of kveldGames) {
    for (const e of scoreGame(game)) {
      const a = acc.get(e.playerId);
      if (!a) continue;
      a.perMeeting.set(game.meetingId!, (a.perMeeting.get(game.meetingId!) ?? 0) + e.points);
      countPlacement(a, e.rank);
    }
  }
  for (const game of mellomspill) {
    for (const e of scoreGame(game)) {
      const a = acc.get(e.playerId);
      if (!a) continue;
      if (game.countsForBonus !== false) a.bonus += e.points;
      if (game.countsForBonus !== false) countPlacement(a, e.rank);
    }
  }
  for (const adj of adjustments) {
    const a = acc.get(adj.playerId);
    if (a) a.adjustments += adj.points;
  }

  const standings: Standing[] = input.playerIds.map((playerId) => {
    const a = acc.get(playerId)!;
    const scores: MeetingScore[] = meetings.map((m) => ({
      meetingId: m.id,
      meetingNumber: m.number,
      score: a.perMeeting.get(m.id) ?? 0,
      present: m.presentPlayerIds.includes(playerId),
      completed: m.status === "ferdig",
      dropped: false,
    }));
    const dropped = pickDropped(scores, dropCount);
    for (const s of scores) s.dropped = dropped.has(s.meetingId);

    const meetingTotal = scores.reduce((sum, s) => sum + s.score, 0);
    const droppedPoints = scores.filter((s) => s.dropped).reduce((sum, s) => sum + s.score, 0);
    const totalt = meetingTotal + a.bonus + a.adjustments;
    return {
      playerId,
      rank: 0,
      teller: totalt - droppedPoints,
      totalt,
      meetingScores: scores,
      bonus: a.bonus,
      adjustments: a.adjustments,
      droppedPoints,
      placementCounts: a.placementCounts,
      wins: a.placementCounts[0] ?? 0,
    };
  });

  const cmp = (x: Standing, y: Standing) =>
    y.teller - x.teller || compareCountback(x.placementCounts, y.placementCounts);
  standings.sort((x, y) => cmp(x, y) || x.playerId.localeCompare(y.playerId));
  standings.forEach((s, i) => {
    s.rank = i > 0 && cmp(standings[i - 1], s) === 0 ? standings[i - 1].rank : i + 1;
  });
  return standings;
}

/** Cumulative `teller` after each completed meeting, for the chart. */
export function tellerTimeline(
  input: ScoringInput,
): { meetingNumber: number; teller: Record<string, number>; rank: Record<string, number> }[] {
  return input.meetings
    .filter((m) => m.status === "ferdig")
    .sort((a, b) => a.number - b.number)
    .map((m) => {
      const standings = computeStandings(input, { upToMeetingNumber: m.number });
      return {
        meetingNumber: m.number,
        teller: Object.fromEntries(standings.map((s) => [s.playerId, s.teller])),
        rank: Object.fromEntries(standings.map((s) => [s.playerId, s.rank])),
      };
    });
}
