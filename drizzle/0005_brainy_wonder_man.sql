CREATE TABLE "game_score" (
	"id" serial PRIMARY KEY NOT NULL,
	"game_id" integer NOT NULL,
	"player_id" text NOT NULL,
	"score" double precision NOT NULL,
	"report_id" text NOT NULL,
	"reported_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "player_pin" (
	"player_id" text PRIMARY KEY NOT NULL,
	"pin" text NOT NULL
);
--> statement-breakpoint
ALTER TABLE "agenda_item" ADD COLUMN "kind" text DEFAULT 'info' NOT NULL;--> statement-breakpoint
ALTER TABLE "agenda_item" ADD COLUMN "round" integer;--> statement-breakpoint
ALTER TABLE "game" ADD COLUMN "lower_wins" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "game_score" ADD CONSTRAINT "game_score_game_id_game_id_fk" FOREIGN KEY ("game_id") REFERENCES "public"."game"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "game_score_game_idx" ON "game_score" USING btree ("game_id");