ALTER TABLE "game" ADD COLUMN "counts_for_bonus" boolean DEFAULT true NOT NULL;
UPDATE "game" SET "counts_for_bonus" = true WHERE "kind" = 'mellomspill';
