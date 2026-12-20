CREATE TABLE "trend_signals" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"key" text NOT NULL,
	"name" text NOT NULL,
	"summary" text NOT NULL,
	"why_now" text NOT NULL,
	"stage" text DEFAULT 'emerging' NOT NULL,
	"fit" text DEFAULT 'medium' NOT NULL,
	"platforms" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"pillar" text,
	"angle" text NOT NULL,
	"caution" text,
	"sources" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"times_seen" integer DEFAULT 1 NOT NULL,
	"status" text DEFAULT 'new' NOT NULL,
	"set_id" text,
	"first_seen" timestamp with time zone DEFAULT now() NOT NULL,
	"last_seen" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "trend_signals_key_unique" UNIQUE("key")
);
--> statement-breakpoint
CREATE INDEX "trend_signals_last_seen_idx" ON "trend_signals" USING btree ("last_seen");