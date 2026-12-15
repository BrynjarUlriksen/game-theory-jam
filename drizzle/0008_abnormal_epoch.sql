ALTER TABLE "game" ADD COLUMN "outcome" boolean;--> statement-breakpoint
ALTER TABLE "game" ADD COLUMN "theory" text;--> statement-breakpoint
UPDATE "game"
SET "score_rule" = CASE "name"
  WHEN '3/4 av snittet (0–1000)' THEN 'snitt34'
  WHEN 'Reisedilemmaet' THEN 'traveler'
  WHEN 'Tusenbeinet' THEN 'centipede'
  WHEN 'Stein, saks, papir' THEN 'rps'
  WHEN 'Alle betaler' THEN 'allPay'
  WHEN 'Krav' THEN 'nashDemand'
  WHEN 'Forfremmelsen' THEN 'tullock'
  WHEN 'Pizzavalget' THEN 'pizza'
  WHEN 'Hjort eller hare' THEN 'stagHunt'
  WHEN 'Pølsebua' THEN 'hotelling'
  WHEN 'Hvor sikker er du?' THEN 'brier'
  WHEN 'Fredagspils' THEN 'pub'
  WHEN 'Laveste unike tall' THEN 'lowestUnique'
  ELSE COALESCE("score_rule", 'highest')
END
WHERE "kind" = 'mellomspill';
