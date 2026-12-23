CREATE TABLE "user_meet_preference" (
	"user_id" text PRIMARY KEY NOT NULL,
	"preferences" jsonb DEFAULT '{"general":{"language":"en","timezone":"UTC"},"appearance":{"theme":"system"},"privacy":{"showPresence":true,"readReceipts":true,"showProfilePhoto":true,"allowMentionSuggestions":true},"devices":{"autoJoinAudio":true,"autoJoinVideo":false,"noiseSuppression":true,"mirrorVideo":true},"chat":{"enterToSend":true,"messagePreviews":true,"markReadOnOpen":true,"playSound":true},"calls":{"autoMuteMicrophone":true,"autoTurnOffCamera":true,"joinWithAudio":true,"backgroundBlur":false},"copilot":{"enabled":true,"includeChatContext":true,"includeMeetingContext":false,"showSuggestions":true},"accessibility":{"reduceMotion":false,"captionFontSize":"medium","screenReaderAnnouncements":true}}'::jsonb NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "user_meet_preference" ADD CONSTRAINT "user_meet_preference_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;
