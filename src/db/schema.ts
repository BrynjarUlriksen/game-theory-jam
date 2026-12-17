import {
  boolean,
  doublePrecision,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
  date,
  index,
} from "drizzle-orm/pg-core";

// Players are hardcoded in src/config/players.ts; player_id columns hold the slug.

export const meetingStatus = pgEnum("meeting_status", ["planlagt", "live", "ferdig"]);
export const gameKind = pgEnum("game_kind", ["kveld", "mellomspill"]);
export const gameMode = pgEnum("game_mode", ["mobil", "manuell"]);
export const gameStatus = pgEnum("game_status", ["planlagt", "aapen", "ferdig"]);

export const meeting = pgTable("meeting", {
  id: serial("id").primaryKey(),
  number: integer("number").notNull().unique(),
  title: text("title").notNull(),
  date: date("date"),
  location: text("location"),
  theme: text("theme"),
  status: meetingStatus("status").notNull().default("planlagt"),
  /** Seeded plan to snapshot at start. Null keeps a custom agenda. */
  templateId: text("template_id"),
  /** Public pitch, shown on the meeting page in every status. */
  summary: text("summary"),
  /** Round 1 rules. Round 2 stays in the agenda as a secret item. */
  rules: text("rules"),
  theory: text("theory"),
  /** Worked math, "<template id>:<round>", see config/theory-math.ts. */
  theoryRef: text("theory_ref"),
  /** Where players submit answers (form or app link). */
  taskUrl: text("task_url"),
  /** Agenda item happening now; secret items become public while current. */
  currentAgendaItemId: integer("current_agenda_item_id"),
  recapGameId: integer("recap_game_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const agendaItem = pgTable(
  "agenda_item",
  {
    id: serial("id").primaryKey(),
    meetingId: integer("meeting_id")
      .notNull()
      .references(() => meeting.id, { onDelete: "cascade" }),
    order: integer("order").notNull().default(0),
    time: text("time"),
    title: text("title").notNull(),
    body: text("body"),
    theory: text("theory"),
    /** Hidden on public pages until current or the meeting is done. */
    secret: boolean("secret").notNull().default(false),
    /** Who plays whom, key of `plays` in config/games.ts. */
    play: text("play"),
    /** How answers are given, key of `media` in config/games.ts. */
    medium: text("medium"),
    /** Worked math, "<template id>:<round>", see config/theory-math.ts. */
    theoryRef: text("theory_ref"),
    /** What the screen shows for this step, see lib/evening.ts. */
    kind: text("kind").notNull().default("info"),
    /** Round 1 or 2 for oppgave/spill/resultat steps: the meeting's game with this order. */
    round: integer("round"),
    /** Fixed at start so a later ballot cannot change the presentation order. */
    recapId: integer("recap_id"),
  },
  (t) => [index("agenda_meeting_idx").on(t.meetingId)],
);

export const meetingPlayer = pgTable(
  "meeting_player",
  {
    meetingId: integer("meeting_id")
      .notNull()
      .references(() => meeting.id, { onDelete: "cascade" }),
    playerId: text("player_id").notNull(),
    present: boolean("present").notNull().default(false),
  },
  (t) => [primaryKey({ columns: [t.meetingId, t.playerId] })],
);

export const game = pgTable(
  "game",
  {
    id: serial("id").primaryKey(),
    /** Null for mellomspill. */
    meetingId: integer("meeting_id").references(() => meeting.id, { onDelete: "cascade" }),
    kind: gameKind("kind").notNull().default("kveld"),
    name: text("name").notNull(),
    mode: gameMode("mode").notNull().default("manuell"),
    order: integer("order").notNull().default(0),
    status: gameStatus("status").notNull().default("planlagt"),
    /** Mellomspill: the meeting number this game is played before. */
    beforeMeetingNumber: integer("before_meeting_number"),
    opensAt: timestamp("opens_at", { withTimezone: true }),
    closesAt: timestamp("closes_at", { withTimezone: true }),
    rulesText: text("rules_text"),
    /** Reported scores: lowest score wins instead of highest. */
    lowerWins: boolean("lower_wins").notNull().default(false),
    /** How reported answers become placements, see lib/evening.ts scoreRules. Null = sum of scores. */
    scoreRule: text("score_rule"),
    dilemmaTurn: integer("dilemma_turn").notNull().default(1),
    foodOptions: jsonb("food_options").$type<string[]>(),
    orderedFood: text("ordered_food"),
    /** Whether placements contribute bonus points. */
    countsForBonus: boolean("counts_for_bonus").notNull().default(true),
    /** Optional revealed outcome for event-based prediction games. */
    outcome: boolean("outcome"),
    /** Post-game explanation, revealed with mellemspill results. */
    theory: text("theory"),
    /** Who plays whom: player ids per group. Null = no split. */
    groups: jsonb("groups").$type<string[][]>(),
    play: text("play"),
    medium: text("medium"),
    gameMasterId: text("game_master_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("game_meeting_idx").on(t.meetingId)],
);

// One move per opponent per turn. The reciprocal row locks both moves.
export const dilemmaMove = pgTable("dilemma_move", {
  gameId: integer("game_id").notNull().references(() => game.id, { onDelete: "cascade" }),
  playerId: text("player_id").notNull(),
  opponentId: text("opponent_id").notNull(),
  turn: integer("turn").notNull().default(1),
  cooperate: boolean("cooperate").notNull(),
}, t => [primaryKey({ columns: [t.gameId, t.playerId, t.opponentId, t.turn] })]);

export const foodBallot = pgTable("food_ballot", {
  gameId: integer("game_id").notNull().references(() => game.id, { onDelete: "cascade" }),
  playerId: text("player_id").notNull(),
  vote: text("vote").notNull(),
  prediction: text("prediction").notNull(),
}, t => [primaryKey({ columns: [t.gameId, t.playerId] })]);

export const gamePlayer = pgTable(
  "game_player",
  {
    gameId: integer("game_id")
      .notNull()
      .references(() => game.id, { onDelete: "cascade" }),
    playerId: text("player_id").notNull(),
  },
  (t) => [primaryKey({ columns: [t.gameId, t.playerId] })],
);

export const result = pgTable(
  "result",
  {
    gameId: integer("game_id")
      .notNull()
      .references(() => game.id, { onDelete: "cascade" }),
    playerId: text("player_id").notNull(),
    /** Order only; equal values are ties. Points are computed, never stored. */
    placement: integer("placement").notNull(),
    rawValue: text("raw_value"),
  },
  (t) => [primaryKey({ columns: [t.gameId, t.playerId] })],
);

export const adjustment = pgTable("adjustment", {
  id: serial("id").primaryKey(),
  playerId: text("player_id").notNull(),
  points: integer("points").notNull(),
  reason: text("reason").notNull(),
  /** Counted in the leaderboard history from this meeting on; null = current only. */
  meetingNumber: integer("meeting_number"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/**
 * Scores reported from phones. One report can hold several players (a pair or a group).
 * A player's total in a game is the sum of their rows; results are derived from the totals.
 */
export const gameScore = pgTable(
  "game_score",
  {
    id: serial("id").primaryKey(),
    gameId: integer("game_id")
      .notNull()
      .references(() => game.id, { onDelete: "cascade" }),
    playerId: text("player_id").notNull(),
    score: doublePrecision("score").notNull(),
    /** Groups the rows sent together, so a report can be deleted as one. */
    reportId: text("report_id").notNull(),
    reportedBy: text("reported_by").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("game_score_game_idx").on(t.gameId)],
);

/** Personal player PINs, shown to admin so they can be handed out. */
export const playerPin = pgTable("player_pin", {
  playerId: text("player_id").primaryKey(),
  pin: text("pin").notNull(),
});

export const auditLog = pgTable("audit_log", {
  id: serial("id").primaryKey(),
  action: text("action").notNull(),
  details: jsonb("details"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Meeting = typeof meeting.$inferSelect;
export type Game = typeof game.$inferSelect;
export type AgendaItem = typeof agendaItem.$inferSelect;
export type Result = typeof result.$inferSelect;
export type Adjustment = typeof adjustment.$inferSelect;
export type AuditLog = typeof auditLog.$inferSelect;
export type PlayerPin = typeof playerPin.$inferSelect;
export type GameScore = typeof gameScore.$inferSelect;
