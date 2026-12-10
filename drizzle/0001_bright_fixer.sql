CREATE TABLE "agenda_item" (
	"id" serial PRIMARY KEY NOT NULL,
	"meeting_id" integer NOT NULL,
	"order" integer DEFAULT 0 NOT NULL,
	"time" text,
	"title" text NOT NULL,
	"body" text,
	"theory" text,
	"secret" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
ALTER TABLE "meeting" ADD COLUMN "current_agenda_item_id" integer;--> statement-breakpoint
ALTER TABLE "agenda_item" ADD CONSTRAINT "agenda_item_meeting_id_meeting_id_fk" FOREIGN KEY ("meeting_id") REFERENCES "public"."meeting"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "agenda_meeting_idx" ON "agenda_item" USING btree ("meeting_id");