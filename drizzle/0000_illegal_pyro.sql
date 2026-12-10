CREATE TYPE "public"."game_kind" AS ENUM('kveld', 'mellomspill');--> statement-breakpoint
CREATE TYPE "public"."game_mode" AS ENUM('mobil', 'manuell');--> statement-breakpoint
CREATE TYPE "public"."game_status" AS ENUM('planlagt', 'aapen', 'ferdig');--> statement-breakpoint
CREATE TYPE "public"."meeting_status" AS ENUM('planlagt', 'live', 'ferdig');--> statement-breakpoint
CREATE TABLE "adjustment" (
	"id" serial PRIMARY KEY NOT NULL,
	"player_id" text NOT NULL,
	"points" integer NOT NULL,
	"reason" text NOT NULL,
	"meeting_number" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "audit_log" (
	"id" serial PRIMARY KEY NOT NULL,
	"action" text NOT NULL,
	"details" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "game" (
	"id" serial PRIMARY KEY NOT NULL,
	"meeting_id" integer,
	"kind" "game_kind" DEFAULT 'kveld' NOT NULL,
	"name" text NOT NULL,
	"mode" "game_mode" DEFAULT 'manuell' NOT NULL,
	"order" integer DEFAULT 0 NOT NULL,
	"status" "game_status" DEFAULT 'planlagt' NOT NULL,
	"before_meeting_number" integer,
	"opens_at" timestamp with time zone,
	"closes_at" timestamp with time zone,
	"rules_text" text,
	"game_master_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "game_player" (
	"game_id" integer NOT NULL,
	"player_id" text NOT NULL,
	CONSTRAINT "game_player_game_id_player_id_pk" PRIMARY KEY("game_id","player_id")
);
--> statement-breakpoint
CREATE TABLE "meeting" (
	"id" serial PRIMARY KEY NOT NULL,
	"number" integer NOT NULL,
	"title" text NOT NULL,
	"date" date,
	"location" text,
	"theme" text,
	"status" "meeting_status" DEFAULT 'planlagt' NOT NULL,
	"summary" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "meeting_number_unique" UNIQUE("number")
);
--> statement-breakpoint
CREATE TABLE "meeting_player" (
	"meeting_id" integer NOT NULL,
	"player_id" text NOT NULL,
	"present" boolean DEFAULT false NOT NULL,
	CONSTRAINT "meeting_player_meeting_id_player_id_pk" PRIMARY KEY("meeting_id","player_id")
);
--> statement-breakpoint
CREATE TABLE "result" (
	"game_id" integer NOT NULL,
	"player_id" text NOT NULL,
	"placement" integer NOT NULL,
	"raw_value" text,
	CONSTRAINT "result_game_id_player_id_pk" PRIMARY KEY("game_id","player_id")
);
--> statement-breakpoint
ALTER TABLE "game" ADD CONSTRAINT "game_meeting_id_meeting_id_fk" FOREIGN KEY ("meeting_id") REFERENCES "public"."meeting"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "game_player" ADD CONSTRAINT "game_player_game_id_game_id_fk" FOREIGN KEY ("game_id") REFERENCES "public"."game"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "meeting_player" ADD CONSTRAINT "meeting_player_meeting_id_meeting_id_fk" FOREIGN KEY ("meeting_id") REFERENCES "public"."meeting"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "result" ADD CONSTRAINT "result_game_id_game_id_fk" FOREIGN KEY ("game_id") REFERENCES "public"."game"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "game_meeting_idx" ON "game" USING btree ("meeting_id");