import {
	createPost,
	createReply,
	deletePost,
	deleteReply,
	listChannelPosts,
	toggleReaction,
	updatePost,
	updateReply,
} from "@aether-meet/server/services/team-posts";
import { z } from "zod";
import { audit } from "@/server/api/utils/audit";
import { createTRPCRouter, protectedProcedure } from "../trpc";

export const postRouter = createTRPCRouter({
	list: protectedProcedure
		.input(
			z.object({
				channelId: z.string().min(1),
				limit: z.number().int().min(1).max(100).optional(),
				cursor: z.string().min(1).nullable().optional(),
			}),
		)
		.query(async ({ ctx, input }) => listChannelPosts(ctx, input)),

	create: protectedProcedure
		.input(
			z.object({
				channelId: z.string().min(1),
				content: z.string().trim().min(1).max(4000),
			}),
		)
		.mutation(async ({ ctx, input }) => createPost(ctx, input)),

	update: protectedProcedure
		.input(
			z.object({
				postId: z.string().min(1),
				content: z.string().trim().min(1).max(4000),
			}),
		)
		.mutation(async ({ ctx, input }) => updatePost(ctx, input)),

	delete: protectedProcedure
		.input(z.object({ postId: z.string().min(1) }))
		.mutation(async ({ ctx, input }) => {
			const result = await deletePost(ctx, input.postId);
			await audit(ctx, {
				action: "delete",
				resourceType: "channelPost",
				resourceId: input.postId,
			});
			return result;
		}),

	createReply: protectedProcedure
		.input(
			z.object({
				postId: z.string().min(1),
				content: z.string().trim().min(1).max(4000),
			}),
		)
		.mutation(async ({ ctx, input }) => createReply(ctx, input)),

	updateReply: protectedProcedure
		.input(
			z.object({
				replyId: z.string().min(1),
				content: z.string().trim().min(1).max(4000),
			}),
		)
		.mutation(async ({ ctx, input }) => updateReply(ctx, input)),

	deleteReply: protectedProcedure
		.input(z.object({ replyId: z.string().min(1) }))
		.mutation(async ({ ctx, input }) => deleteReply(ctx, input.replyId)),

	toggleReaction: protectedProcedure
		.input(
			z.object({
				postId: z.string().min(1),
				replyId: z.string().min(1).nullable().optional(),
				emoji: z.string().trim().min(1).max(16),
			}),
		)
		.mutation(async ({ ctx, input }) => toggleReaction(ctx, input)),
});
