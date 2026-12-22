import {
	addChannelMember,
	createChannel,
	deleteChannel,
	getChannel,
	listChannelMembers,
	listChannels,
	removeChannelMember,
	reorderChannels,
	setPrimaryChannel,
	updateChannel,
} from "@aether-meet/server/services/teams";
import { z } from "zod";
import { audit } from "@/server/api/utils/audit";
import { createTRPCRouter, protectedProcedure } from "../trpc";

const channelTypeSchema = z.enum(["standard", "private", "shared"]);

export const channelRouter = createTRPCRouter({
	list: protectedProcedure
		.input(z.object({ teamId: z.string().min(1) }))
		.query(async ({ ctx, input }) => listChannels(ctx, input.teamId)),

	get: protectedProcedure
		.input(z.object({ channelId: z.string().min(1) }))
		.query(async ({ ctx, input }) => getChannel(ctx, input.channelId)),

	create: protectedProcedure
		.input(
			z.object({
				teamId: z.string().min(1),
				name: z.string().trim().min(1).max(60),
				description: z.string().max(500).optional(),
				type: channelTypeSchema.optional(),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			const created = await createChannel(ctx, input);
			await audit(ctx, {
				action: "create",
				resourceType: "channel",
				resourceId: created.id,
				resourceName: created.name,
				metadata: { teamId: input.teamId },
			});
			return created;
		}),

	update: protectedProcedure
		.input(
			z.object({
				channelId: z.string().min(1),
				name: z.string().trim().min(1).max(60).optional(),
				description: z.string().max(500).optional(),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			const { channelId, ...changes } = input;
			const updated = await updateChannel(ctx, channelId, changes);
			await audit(ctx, {
				action: "update",
				resourceType: "channel",
				resourceId: channelId,
				resourceName: updated.name,
				metadata: { teamId: updated.teamId },
			});
			return updated;
		}),

	delete: protectedProcedure
		.input(z.object({ channelId: z.string().min(1) }))
		.mutation(async ({ ctx, input }) => {
			const { channel } = await getChannel(ctx, input.channelId);
			const result = await deleteChannel(ctx, input.channelId);
			await audit(ctx, {
				action: "delete",
				resourceType: "channel",
				resourceId: input.channelId,
				resourceName: channel.name,
				metadata: { teamId: channel.teamId },
			});
			return result;
		}),

	reorder: protectedProcedure
		.input(
			z.object({
				teamId: z.string().min(1),
				channelIds: z.array(z.string().min(1)).max(200),
			}),
		)
		.mutation(async ({ ctx, input }) => reorderChannels(ctx, input)),

	setPrimary: protectedProcedure
		.input(z.object({ channelId: z.string().min(1) }))
		.mutation(async ({ ctx, input }) => {
			const result = await setPrimaryChannel(ctx, input.channelId);
			await audit(ctx, {
				action: "update",
				resourceType: "channel",
				resourceId: input.channelId,
				metadata: { primary: true },
			});
			return result;
		}),

	members: protectedProcedure
		.input(z.object({ channelId: z.string().min(1) }))
		.query(async ({ ctx, input }) => listChannelMembers(ctx, input.channelId)),

	addMember: protectedProcedure
		.input(
			z.object({
				channelId: z.string().min(1),
				userId: z.string().min(1),
			}),
		)
		.mutation(async ({ ctx, input }) => addChannelMember(ctx, input)),

	removeMember: protectedProcedure
		.input(
			z.object({
				channelId: z.string().min(1),
				userId: z.string().min(1),
			}),
		)
		.mutation(async ({ ctx, input }) => removeChannelMember(ctx, input)),
});
