CREATE TABLE "food_ballot" (
	"game_id" integer NOT NULL,
	"player_id" text NOT NULL,
	"vote" text NOT NULL,
	"prediction" text NOT NULL,
	CONSTRAINT "food_ballot_game_id_player_id_pk" PRIMARY KEY("game_id","player_id")
);
--> statement-breakpoint
ALTER TABLE "game" ADD COLUMN "food_options" jsonb;--> statement-breakpoint
ALTER TABLE "game" ADD COLUMN "ordered_food" text;--> statement-breakpoint
ALTER TABLE "meeting" ADD COLUMN "recap_game_id" integer;--> statement-breakpoint
ALTER TABLE "food_ballot" ADD CONSTRAINT "food_ballot_game_id_game_id_fk" FOREIGN KEY ("game_id") REFERENCES "public"."game"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
-- Keep live meetings, submitted answers, and completed results intact.
-- An unused pizza template can become Matvalg; never reinterpret an old vote.
UPDATE game g SET name='Matvalg', score_rule='matvalg', before_meeting_number=2,
  food_options='["Pizza","Sushi","Indisk"]'::jsonb,
  rules_text='Velg hva du vil spise, og gjett hvilken mat som får flest stemmer. Riktig tips gir 3 sesongpoeng, også ved delt førsteplass.',
  theory='Stemmen din påvirker bestillingen. Tipset ditt gjelder hva gruppa velger. Hvis din stemme avgjør, kan de to valgene påvirke hverandre.'
WHERE kind='mellomspill' AND name='Pizzavalget' AND before_meeting_number=8 AND status='planlagt'
  AND EXISTS (SELECT 1 FROM meeting WHERE number=2 AND status='planlagt')
  AND EXISTS (SELECT 1 FROM meeting WHERE number=8 AND status='planlagt')
  AND NOT EXISTS (SELECT 1 FROM game WHERE before_meeting_number=2 AND score_rule='matvalg')
  AND NOT EXISTS (SELECT 1 FROM game_score WHERE game_id=g.id)
  AND NOT EXISTS (SELECT 1 FROM result WHERE game_id=g.id);
--> statement-breakpoint
INSERT INTO game(kind,name,mode,play,medium,before_meeting_number,score_rule,food_options,rules_text,theory)
SELECT 'mellomspill','Matvalg','mobil','alle','app',2,'matvalg','["Pizza","Sushi","Indisk"]'::jsonb,
  'Velg hva du vil spise, og gjett hvilken mat som får flest stemmer. Riktig tips gir 3 sesongpoeng, også ved delt førsteplass.',
  'Stemmen din påvirker bestillingen. Tipset ditt gjelder hva gruppa velger. Hvis din stemme avgjør, kan de to valgene påvirke hverandre.'
FROM meeting WHERE number=2 AND status='planlagt'
  AND NOT EXISTS (SELECT 1 FROM game WHERE before_meeting_number=2 AND score_rule='matvalg');
--> statement-breakpoint
UPDATE game g SET before_meeting_number=8 WHERE kind='mellomspill' AND name='Reisedilemmaet'
  AND before_meeting_number=2 AND status='planlagt'
  AND EXISTS (SELECT 1 FROM meeting WHERE number=2 AND status='planlagt')
  AND EXISTS (SELECT 1 FROM meeting WHERE number=8 AND status='planlagt')
  AND NOT EXISTS (SELECT 1 FROM game_score WHERE game_id=g.id)
  AND NOT EXISTS (SELECT 1 FROM result WHERE game_id=g.id);
--> statement-breakpoint
-- Reuse the original recap row if present, without touching its custom content.
UPDATE agenda_item a SET "order"=(SELECT min(b."order")-1 FROM agenda_item b WHERE b.meeting_id=a.meeting_id)
FROM meeting m WHERE m.id=a.meeting_id AND m.status='planlagt' AND a.kind='mellomspill';
--> statement-breakpoint
INSERT INTO agenda_item(meeting_id, "order", title, kind)
SELECT m.id, COALESCE((SELECT min(a."order")-1 FROM agenda_item a WHERE a.meeting_id=m.id),0), 'Mellomspill','mellomspill'
FROM meeting m WHERE m.status='planlagt' AND NOT EXISTS (SELECT 1 FROM agenda_item a WHERE a.meeting_id=m.id AND a.kind='mellomspill');
