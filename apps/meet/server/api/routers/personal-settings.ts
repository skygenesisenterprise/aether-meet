import { db } from "@aether-meet/server/db";
import {
	userMeetPreference,
	type MeetPersonalPreferences,
} from "@aether-meet/server/db/schema";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { createTRPCRouter, protectedProcedure } from "../trpc";

const DEFAULT_PREFERENCES: MeetPersonalPreferences = {
	general: { language: "en", timezone: "UTC" },
	appearance: { theme: "system" },
	presence: {
		status: "available",
		message: "",
		expiresAt: null,
		workLocation: null,
		showMessageWithPresence: true,
	},
	notifications: { pausedUntil: null },
	privacy: {
		showPresence: true,
		readReceipts: true,
		showProfilePhoto: true,
		allowMentionSuggestions: true,
	},
	devices: {
		autoJoinAudio: true,
		autoJoinVideo: false,
		noiseSuppression: true,
		mirrorVideo: true,
	},
	chat: {
		enterToSend: true,
		messagePreviews: true,
		markReadOnOpen: true,
		playSound: true,
	},
	calls: {
		autoMuteMicrophone: true,
		autoTurnOffCamera: true,
		joinWithAudio: true,
		backgroundBlur: false,
	},
	copilot: {
		enabled: true,
		includeChatContext: true,
		includeMeetingContext: false,
		showSuggestions: true,
	},
	accessibility: {
		reduceMotion: false,
		captionFontSize: "medium",
		screenReaderAnnouncements: true,
	},
};

const timeZoneSchema = z
	.string()
	.trim()
	.min(1)
	.max(64)
	.refine((value) => {
		try {
			new Intl.DateTimeFormat("en", { timeZone: value });
			return true;
		} catch {
			return false;
		}
	}, "Unknown time zone.");

const preferencesSchema = z.object({
	general: z.object({
		language: z.enum(["en", "fr", "de", "es", "pt"]),
		timezone: timeZoneSchema,
	}),
	appearance: z.object({
		theme: z.enum(["system", "light", "dark"]),
	}),
	presence: z.object({
		status: z.enum([
			"available",
			"busy",
			"do-not-disturb",
			"away",
			"be-right-back",
			"offline",
		]),
		message: z.string().trim().max(280),
		expiresAt: z.string().datetime().nullable(),
		workLocation: z.enum(["office", "remote"]).nullable(),
		showMessageWithPresence: z.boolean(),
	}),
	notifications: z.object({
		pausedUntil: z.string().datetime().nullable(),
	}),
	privacy: z.object({
		showPresence: z.boolean(),
		readReceipts: z.boolean(),
		showProfilePhoto: z.boolean(),
		allowMentionSuggestions: z.boolean(),
	}),
	devices: z.object({
		autoJoinAudio: z.boolean(),
		autoJoinVideo: z.boolean(),
		noiseSuppression: z.boolean(),
		mirrorVideo: z.boolean(),
	}),
	chat: z.object({
		enterToSend: z.boolean(),
		messagePreviews: z.boolean(),
		markReadOnOpen: z.boolean(),
		playSound: z.boolean(),
	}),
	calls: z.object({
		autoMuteMicrophone: z.boolean(),
		autoTurnOffCamera: z.boolean(),
		joinWithAudio: z.boolean(),
		backgroundBlur: z.boolean(),
	}),
	copilot: z.object({
		enabled: z.boolean(),
		includeChatContext: z.boolean(),
		includeMeetingContext: z.boolean(),
		showSuggestions: z.boolean(),
	}),
	accessibility: z.object({
		reduceMotion: z.boolean(),
		captionFontSize: z.enum(["small", "medium", "large"]),
		screenReaderAnnouncements: z.boolean(),
	}),
});

const preferencesPatchSchema = z.object({
	general: preferencesSchema.shape.general.partial().optional(),
	appearance: preferencesSchema.shape.appearance.partial().optional(),
	presence: preferencesSchema.shape.presence.partial().optional(),
	notifications: preferencesSchema.shape.notifications.partial().optional(),
	privacy: preferencesSchema.shape.privacy.partial().optional(),
	devices: preferencesSchema.shape.devices.partial().optional(),
	chat: preferencesSchema.shape.chat.partial().optional(),
	calls: preferencesSchema.shape.calls.partial().optional(),
	copilot: preferencesSchema.shape.copilot.partial().optional(),
	accessibility: preferencesSchema.shape.accessibility.partial().optional(),
});

function mergePreferences(
	stored: Partial<MeetPersonalPreferences> | null | undefined,
): MeetPersonalPreferences {
	return {
		general: { ...DEFAULT_PREFERENCES.general, ...stored?.general },
		appearance: { ...DEFAULT_PREFERENCES.appearance, ...stored?.appearance },
		presence: { ...DEFAULT_PREFERENCES.presence, ...stored?.presence },
		notifications: { ...DEFAULT_PREFERENCES.notifications, ...stored?.notifications },
		privacy: { ...DEFAULT_PREFERENCES.privacy, ...stored?.privacy },
		devices: { ...DEFAULT_PREFERENCES.devices, ...stored?.devices },
		chat: { ...DEFAULT_PREFERENCES.chat, ...stored?.chat },
		calls: { ...DEFAULT_PREFERENCES.calls, ...stored?.calls },
		copilot: { ...DEFAULT_PREFERENCES.copilot, ...stored?.copilot },
		accessibility: {
			...DEFAULT_PREFERENCES.accessibility,
			...stored?.accessibility,
		},
	};
}

function applyPatch(
	current: MeetPersonalPreferences,
	patch: z.infer<typeof preferencesPatchSchema>,
): MeetPersonalPreferences {
	return preferencesSchema.parse({
		general: { ...current.general, ...patch.general },
		appearance: { ...current.appearance, ...patch.appearance },
		presence: { ...current.presence, ...patch.presence },
		notifications: { ...current.notifications, ...patch.notifications },
		privacy: { ...current.privacy, ...patch.privacy },
		devices: { ...current.devices, ...patch.devices },
		chat: { ...current.chat, ...patch.chat },
		calls: { ...current.calls, ...patch.calls },
		copilot: { ...current.copilot, ...patch.copilot },
		accessibility: { ...current.accessibility, ...patch.accessibility },
	});
}

async function readPreferences(
	userId: string,
): Promise<MeetPersonalPreferences> {
	const [row] = await db
		.select({ preferences: userMeetPreference.preferences })
		.from(userMeetPreference)
		.where(eq(userMeetPreference.userId, userId))
		.limit(1);
	return mergePreferences(row?.preferences);
}

/**
 * Personal Meet preferences for the signed-in account. Stored per user and
 * independent from the active organization; organization policies stay in
 * `organization_app_policy` and are read through `navigation.get`.
 */
export const personalSettingsRouter = createTRPCRouter({
	get: protectedProcedure.query(async ({ ctx }) => readPreferences(ctx.user.id)),

	update: protectedProcedure
		.input(preferencesPatchSchema)
		.mutation(async ({ ctx, input }) => {
			const current = await readPreferences(ctx.user.id);
			const next = applyPatch(current, input);
			const now = new Date();
			await db
				.insert(userMeetPreference)
				.values({
					userId: ctx.user.id,
					preferences: next,
					updatedAt: now,
				})
				.onConflictDoUpdate({
					target: userMeetPreference.userId,
					set: { preferences: next, updatedAt: now },
				});
			return next;
		}),
});
