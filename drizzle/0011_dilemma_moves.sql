CREATE TABLE "dilemma_move" (
	"game_id" integer NOT NULL,
	"player_id" text NOT NULL,
	"opponent_id" text NOT NULL,
	"cooperate" boolean NOT NULL,
	CONSTRAINT "dilemma_move_game_id_player_id_opponent_id_pk" PRIMARY KEY("game_id","player_id","opponent_id")
);
--> statement-breakpoint
ALTER TABLE "dilemma_move" ADD CONSTRAINT "dilemma_move_game_id_game_id_fk" FOREIGN KEY ("game_id") REFERENCES "public"."game"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
-- Keep completed, customized and already-started games on their original protocol.
UPDATE game g SET score_rule = 'dilemma'
FROM meeting m WHERE g.meeting_id = m.id AND m.status = 'planlagt'
  AND g.kind = 'kveld' AND g.status = 'planlagt' AND g."order" = 1
  AND g.name = 'Fangens dilemma' AND g.play = 'rundbord' AND g.medium = 'app'
  AND g.score_rule IS NULL AND g.groups IS NULL
  AND NOT EXISTS (SELECT 1 FROM game_score WHERE game_id = g.id)
  AND NOT EXISTS (SELECT 1 FROM result WHERE game_id = g.id);
