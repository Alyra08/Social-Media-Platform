CREATE TABLE "bank_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"bank_id" uuid NOT NULL,
	"week" integer NOT NULL,
	"day" integer NOT NULL,
	"pillar" text,
	"content_type" text,
	"title" text NOT NULL,
	"angle" text NOT NULL,
	"set_id" text,
	"status" text DEFAULT 'planned' NOT NULL,
	"error" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "content_banks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"start_date" timestamp with time zone NOT NULL,
	"weeks" integer NOT NULL,
	"ideas_per_week" integer NOT NULL,
	"sizes" jsonb NOT NULL,
	"style" text DEFAULT 'auto' NOT NULL,
	"focus" text,
	"is_demo" boolean DEFAULT false NOT NULL,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "bank_items" ADD CONSTRAINT "bank_items_bank_id_content_banks_id_fk" FOREIGN KEY ("bank_id") REFERENCES "public"."content_banks"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_banks" ADD CONSTRAINT "content_banks_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "bank_items_bank_idx" ON "bank_items" USING btree ("bank_id");