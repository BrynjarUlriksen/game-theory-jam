export type DropRule = {
  /** Applies once this many meetings have status `ferdig`. */
  afterMeetings: number;
  /** Number of worst meeting scores to drop. */
  drop: number;
};

// No drops: every point counts. Add rules here to drop the worst meetings later.
export const dropRules: DropRule[] = [];

// Evening games: with N players, 1st gets N, last gets 1. Not playing gives 0.

/** Bonus per placement in a between-meeting game (mellomspill). */
export const mellomspillPlacementPoints = [3, 2, 1];
