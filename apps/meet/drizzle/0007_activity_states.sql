ALTER TABLE "user_activities" ADD COLUMN "saved_at" timestamp;
--> statement-breakpoint
ALTER TABLE "user_activities" ADD COLUMN "archived_at" timestamp;
--> statement-breakpoint
CREATE INDEX "user_activity_user_archived_created_idx" ON "user_activities" USING btree ("user_id","archived_at","created_at");
