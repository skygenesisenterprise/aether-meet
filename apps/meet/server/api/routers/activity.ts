import {
	getAvailableActivityFilters,
	getNotificationPreferences,
	getUnreadActivityCount,
	listActivityFeed,
	markActivityRead,
	markAllActivitiesRead,
	setActivityArchived,
	setActivitySaved,
	updateNotificationPreferences,
} from "@aether-meet/server/activity";
import { isActivityCategory } from "@aether-meet/server/activity";
import { z } from "zod";
import { createTRPCRouter, protectedProcedure } from "../trpc";
import {
	activityFilterSchema,
	activityPeriodSchema,
} from "@aether-meet/server/activity";

const preferenceCategorySchema = z
	.string()
	.refine(isActivityCategory, { message: "Unknown activity category." });

export const activityRouter = createTRPCRouter({
	list: protectedProcedure
		.input(
			z.object({
				filter: activityFilterSchema.optional(),
				search: z.string().trim().max(200).optional(),
				cursor: z.string().min(1).nullish(),
				limit: z.number().int().min(1).max(100).optional(),
				period: activityPeriodSchema.optional(),
			}),
		)
		.query(async ({ ctx, input }) => listActivityFeed(ctx, input)),

	unreadCount: protectedProcedure.query(async ({ ctx }) =>
		getUnreadActivityCount(ctx),
	),

	filters: protectedProcedure.query(() => getAvailableActivityFilters()),

	markRead: protectedProcedure
		.input(z.object({ activityId: z.string().min(1) }))
		.mutation(async ({ ctx, input }) =>
			markActivityRead(ctx, input.activityId, true),
		),

	markUnread: protectedProcedure
		.input(z.object({ activityId: z.string().min(1) }))
		.mutation(async ({ ctx, input }) =>
			markActivityRead(ctx, input.activityId, false),
		),

	markAllRead: protectedProcedure.mutation(async ({ ctx }) =>
		markAllActivitiesRead(ctx),
	),

	setSaved: protectedProcedure
		.input(
			z.object({ activityId: z.string().min(1), saved: z.boolean() }),
		)
		.mutation(async ({ ctx, input }) =>
			setActivitySaved(ctx, input.activityId, input.saved),
		),

	setArchived: protectedProcedure
		.input(
			z.object({ activityId: z.string().min(1), archived: z.boolean() }),
		)
		.mutation(async ({ ctx, input }) =>
			setActivityArchived(ctx, input.activityId, input.archived),
		),

	preferences: protectedProcedure.query(async ({ ctx }) =>
		getNotificationPreferences(ctx),
	),

	updatePreferences: protectedProcedure
		.input(
			z.object({
				categories: z
					.array(
						z.object({
							category: preferenceCategorySchema,
							inAppEnabled: z.boolean().optional(),
							soundEnabled: z.boolean().optional(),
						}),
					)
					.min(1)
					.max(20),
			}),
		)
		.mutation(async ({ ctx, input }) =>
			updateNotificationPreferences(ctx, {
				categories: input.categories.map((item) => ({
					category: item.category as Parameters<
						typeof updateNotificationPreferences
					>[1]["categories"][number]["category"],
					inAppEnabled: item.inAppEnabled,
					soundEnabled: item.soundEnabled,
				})),
			}),
		),
});
