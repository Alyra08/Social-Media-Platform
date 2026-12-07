DROP INDEX "ad_metrics_day_idx";--> statement-breakpoint
DROP INDEX "web_metrics_day_idx";--> statement-breakpoint
CREATE UNIQUE INDEX "ad_metrics_day_idx" ON "ad_metrics" USING btree ("platform","campaign_id","date","is_sandbox");--> statement-breakpoint
CREATE UNIQUE INDEX "web_metrics_day_idx" ON "web_metrics" USING btree ("date","source","medium","is_sandbox");