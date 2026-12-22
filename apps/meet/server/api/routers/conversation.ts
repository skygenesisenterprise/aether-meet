import { TRPCError } from "@trpc/server";
import { db } from "@aether-meet/server/db";
import { and, asc, desc, eq, gt, inArray, isNull, ne } from "drizzle-orm";
import { z } from "zod";
import {
	conversation,
	conversationMember,
	member,
	message,
	user,
} from "@/server/db/schema";
import { createTRPCRouter, protectedProcedure } from "../trpc";

interface PersonRow {
	id: string;
	firstName: string;
	lastName: string;
	email: string;
	image: string | null;
}

function displayName(person: {
	firstName?: string | null;
	lastName?: string | null;
	email?: string | null;
}): string {
	const full = `${person.firstName ?? ""} ${person.lastName ?? ""}`.trim();
	return full || person.email || "Unknown user";
}

function toPerson(person: PersonRow) {
	return {
		id: person.id,
		name: displayName(person),
		email: person.email,
		image: person.image,
	};
}

/**
 * Returns the user ids this account may add to a conversation in its current
 * organization context. Without an organization, only the account itself is
 * available (personal chat / notes).
 */
async function accessibleUserIds(
	userId: string,
	organizationId: string | null,
): Promise<Set<string>> {
	if (!organizationId) return new Set([userId]);
	const rows = await db
		.select({ userId: member.userId })
		.from(member)
		.where(eq(member.organizationId, organizationId));
	const ids = new Set(rows.map((row) => row.userId));
	ids.add(userId);
	return ids;
}

async function requireMembership(
	conversationId: string,
	userId: string,
): Promise<{ favorite: boolean; lastReadAt: Date }> {
	const membership = await db
		.select({
			favorite: conversationMember.favorite,
			lastReadAt: conversationMember.lastReadAt,
		})
		.from(conversationMember)
		.where(
			and(
				eq(conversationMember.conversationId, conversationId),
				eq(conversationMember.userId, userId),
			),
		)
		.limit(1);

	const row = membership[0];
	if (!row) {
		throw new TRPCError({
			code: "NOT_FOUND",
			message: "Conversation not found",
		});
	}
	return row;
}

export const conversationRouter = createTRPCRouter({
	/**
	 * Conversations visible to the signed-in account in the active
	 * organization context (personal chats when no organization is active).
	 */
	list: protectedProcedure.query(async ({ ctx }) => {
		const organizationId = ctx.session.activeOrganizationId || null;

		const memberships = await db
			.select({
				conversationId: conversation.id,
				title: conversation.title,
				kind: conversation.kind,
				createdById: conversation.createdById,
				updatedAt: conversation.updatedAt,
				favorite: conversationMember.favorite,
				lastReadAt: conversationMember.lastReadAt,
			})
			.from(conversationMember)
			.innerJoin(
				conversation,
				eq(conversationMember.conversationId, conversation.id),
			)
			.where(
				and(
					eq(conversationMember.userId, ctx.user.id),
					organizationId
						? eq(conversation.organizationId, organizationId)
						: isNull(conversation.organizationId),
				),
			)
			.orderBy(desc(conversation.updatedAt));

		if (memberships.length === 0) return [];

		const conversationIds = memberships.map((row) => row.conversationId);

		const memberRows = await db
			.select({
				conversationId: conversationMember.conversationId,
				id: user.id,
				firstName: user.firstName,
				lastName: user.lastName,
				email: user.email,
				image: user.image,
			})
			.from(conversationMember)
			.innerJoin(user, eq(conversationMember.userId, user.id))
			.where(inArray(conversationMember.conversationId, conversationIds));

		const membersByConversation = new Map<
			string,
			ReturnType<typeof toPerson>[]
		>();
		for (const row of memberRows) {
			const list = membersByConversation.get(row.conversationId) ?? [];
			list.push(
				toPerson({
					id: row.id,
					firstName: row.firstName,
					lastName: row.lastName,
					email: row.email,
					image: row.image,
				}),
			);
			membersByConversation.set(row.conversationId, list);
		}

		const result = await Promise.all(
			memberships.map(async (row) => {
				const [lastMessage] = await db
					.select({
						content: message.content,
						createdAt: message.createdAt,
						authorId: message.authorId,
					})
					.from(message)
					.where(eq(message.conversationId, row.conversationId))
					.orderBy(desc(message.createdAt))
					.limit(1);

				const unreadRows = await db
					.select({ id: message.id })
					.from(message)
					.where(
						and(
							eq(message.conversationId, row.conversationId),
							ne(message.authorId, ctx.user.id),
							gt(message.createdAt, row.lastReadAt),
						),
					);

				const members = membersByConversation.get(row.conversationId) ?? [];
				const otherMembers = members.filter(
					(member) => member.id !== ctx.user.id,
				);
				const computedTitle =
					row.title?.trim() ||
					(otherMembers.length > 0
						? otherMembers.map((member) => member.name).join(", ")
						: "Notes");

				return {
					id: row.conversationId,
					title: computedTitle,
					kind: row.kind,
					favorite: row.favorite,
					unreadCount: unreadRows.length,
					preview: lastMessage?.content ?? null,
					updatedAt: lastMessage?.createdAt ?? row.updatedAt,
					members,
					otherMembers,
				};
			}),
		);

		return result;
	}),

	/** People available in the active organization context (excluding the account). */
	people: protectedProcedure.query(async ({ ctx }) => {
		const organizationId = ctx.session.activeOrganizationId || null;
		if (!organizationId) return [];

		const rows = await db
			.select({
				id: user.id,
				firstName: user.firstName,
				lastName: user.lastName,
				email: user.email,
				image: user.image,
			})
			.from(member)
			.innerJoin(user, eq(member.userId, user.id))
			.where(
				and(
					eq(member.organizationId, organizationId),
					ne(member.userId, ctx.user.id),
				),
			)
			.orderBy(asc(user.firstName), asc(user.email));

		return rows.map(toPerson);
	}),

	create: protectedProcedure
		.input(
			z.object({
				title: z.string().trim().max(120).optional(),
				memberIds: z.array(z.string().min(1)).max(50).default([]),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			const organizationId = ctx.session.activeOrganizationId || null;
			const allowed = await accessibleUserIds(ctx.user.id, organizationId);
			const requested = new Set(input.memberIds);
			requested.add(ctx.user.id);

			for (const id of requested) {
				if (!allowed.has(id)) {
					throw new TRPCError({
						code: "FORBIDDEN",
						message: "One or more members are not available in this workspace",
					});
				}
			}

			const memberIds = [...requested];
			const kind = memberIds.length > 2 ? "group" : "chat";
			const title = input.title?.trim() || null;

			const created = await db.transaction(async (tx) => {
				const [newConversation] = await tx
					.insert(conversation)
					.values({
						organizationId,
						title,
						kind,
						createdById: ctx.user.id,
					})
					.returning({ id: conversation.id });

				if (!newConversation) {
					throw new TRPCError({
						code: "INTERNAL_SERVER_ERROR",
						message: "Could not create the conversation",
					});
				}

				await tx.insert(conversationMember).values(
					memberIds.map((userId) => ({
						conversationId: newConversation.id,
						userId,
					})),
				);

				return newConversation;
			});

			return { id: created.id };
		}),

	messages: protectedProcedure
		.input(
			z.object({
				conversationId: z.string().min(1),
				limit: z.number().int().min(1).max(200).default(100),
			}),
		)
		.query(async ({ ctx, input }) => {
			await requireMembership(input.conversationId, ctx.user.id);

			const rows = await db
				.select({
					id: message.id,
					content: message.content,
					createdAt: message.createdAt,
					authorId: user.id,
					firstName: user.firstName,
					lastName: user.lastName,
					email: user.email,
					image: user.image,
				})
				.from(message)
				.innerJoin(user, eq(message.authorId, user.id))
				.where(eq(message.conversationId, input.conversationId))
				.orderBy(desc(message.createdAt))
				.limit(input.limit);

			return rows.reverse().map((row) => ({
				id: row.id,
				content: row.content,
				createdAt: row.createdAt,
				author: toPerson({
					id: row.authorId,
					firstName: row.firstName,
					lastName: row.lastName,
					email: row.email,
					image: row.image,
				}),
			}));
		}),

	send: protectedProcedure
		.input(
			z.object({
				conversationId: z.string().min(1),
				content: z.string().trim().min(1).max(4000),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			await requireMembership(input.conversationId, ctx.user.id);
			const now = new Date();

			const created = await db.transaction(async (tx) => {
				const [row] = await tx
					.insert(message)
					.values({
						conversationId: input.conversationId,
						authorId: ctx.user.id,
						content: input.content,
						createdAt: now,
					})
					.returning();

				if (!row) {
					throw new TRPCError({
						code: "INTERNAL_SERVER_ERROR",
						message: "Could not send the message",
					});
				}

				await tx
					.update(conversation)
					.set({ updatedAt: now })
					.where(eq(conversation.id, input.conversationId));

				await tx
					.update(conversationMember)
					.set({ lastReadAt: now })
					.where(
						and(
							eq(conversationMember.conversationId, input.conversationId),
							eq(conversationMember.userId, ctx.user.id),
						),
					);

				return row;
			});

			return {
				id: created.id,
				content: created.content,
				createdAt: created.createdAt,
			};
		}),

	markRead: protectedProcedure
		.input(z.object({ conversationId: z.string().min(1) }))
		.mutation(async ({ ctx, input }) => {
			await requireMembership(input.conversationId, ctx.user.id);
			await db
				.update(conversationMember)
				.set({ lastReadAt: new Date() })
				.where(
					and(
						eq(conversationMember.conversationId, input.conversationId),
						eq(conversationMember.userId, ctx.user.id),
					),
				);
			return { success: true };
		}),

	setFavorite: protectedProcedure
		.input(
			z.object({
				conversationId: z.string().min(1),
				favorite: z.boolean(),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			await requireMembership(input.conversationId, ctx.user.id);
			await db
				.update(conversationMember)
				.set({ favorite: input.favorite })
				.where(
					and(
						eq(conversationMember.conversationId, input.conversationId),
						eq(conversationMember.userId, ctx.user.id),
					),
				);
			return { success: true };
		}),
});
