ALTER TABLE "posts" ADD COLUMN "set_id" text;--> statement-breakpoint
CREATE INDEX "posts_set_idx" ON "posts" USING btree ("set_id");