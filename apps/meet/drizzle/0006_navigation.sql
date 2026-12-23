CREATE TABLE "user_navigation_preference" (
	"user_id" text PRIMARY KEY NOT NULL,
	"order" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"pinned" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"hidden" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "user_navigation_preference" ADD CONSTRAINT "user_navigation_preference_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
CREATE TABLE "organization_app_policy" (
	"organization_id" text NOT NULL,
	"app_id" text NOT NULL,
	"enabled" boolean DEFAULT true NOT NULL,
	"forced" boolean DEFAULT false NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "organization_app_policy_organization_id_app_id_pk" PRIMARY KEY("organization_id","app_id")
);
--> statement-breakpoint
ALTER TABLE "organization_app_policy" ADD CONSTRAINT "organization_app_policy_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
CREATE INDEX "organization_app_policy_organization_idx" ON "organization_app_policy" USING btree ("organization_id");
