ALTER TABLE "message" ADD COLUMN "parent_id" text;
--> statement-breakpoint
ALTER TABLE "message" ADD COLUMN "edited_at" timestamp;
--> statement-breakpoint
ALTER TABLE "message" ADD COLUMN "deleted_at" timestamp;
--> statement-breakpoint
ALTER TABLE "message" ADD CONSTRAINT "message_parent_id_message_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."message"("id") ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
CREATE INDEX "message_parent_idx" ON "message" USING btree ("parent_id");
--> statement-breakpoint
CREATE TABLE "message_saved" (
	"id" text PRIMARY KEY NOT NULL,
	"message_id" text NOT NULL,
	"user_id" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "message_saved" ADD CONSTRAINT "message_saved_message_id_message_id_fk" FOREIGN KEY ("message_id") REFERENCES "public"."message"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "message_saved" ADD CONSTRAINT "message_saved_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
CREATE UNIQUE INDEX "message_saved_message_user_unique" ON "message_saved" USING btree ("message_id","user_id");
--> statement-breakpoint
CREATE INDEX "message_saved_user_idx" ON "message_saved" USING btree ("user_id");
