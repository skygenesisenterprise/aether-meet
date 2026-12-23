import { TRPCError } from "@trpc/server";
import { db } from "@aether-meet/server/db";
import { and, asc, desc, eq, gt, inArray, isNull, ne } from "drizzle-orm";
import { z } from "zod";
import {
	ACTIVITY_EVENT_TYPES,
	publishActivityEvent,
} from "@aether-meet/server/activity";
import {
	conversation,
	conversationMember,
	member,
	message,
	messageReaction,
	messageSaved,
	user,
} from "@/server/db/schema";
import { createTRPCRouter, protectedProcedure } from "../trpc";

const escapeRegExp = (value: string) =>
	value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function mentionedUserIds(
	content: string,
	members: Array<{
		userId: string;
		email: string;
		firstName: string | null;
		lastName: string | null;
	}>,
	authorId: string,
): string[] {
	const lower = content.toLowerCase();
	const matched: string[] = [];
	for (const memberRow of members) {
		if (memberRow.userId === authorId) continue;
		const email = memberRow.email.toLowerCase();
		const fullName = `${memberRow.firstName ?? ""} ${memberRow.lastName ?? ""}`
			.trim()
			.toLowerCase();
		const firstName = memberRow.firstName?.trim().toLowerCase() ?? "";
		const mentionsEmail = lower.includes(`@${email}`);
		const mentionsFullName =
			fullName.length > 0 && lower.includes(`@${fullName}`);
		const mentionsFirstName =
			firstName.length > 1 &&
			new RegExp(`(^|\\s)@${escapeRegExp(firstName)}(\\b|$)`).test(lower);
		if (mentionsEmail || mentionsFullName || mentionsFirstName) {
			matched.push(memberRow.userId);
		}
	}
	return matched;
}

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

async function requireMessageAuthor(
	messageId: string,
	userId: string,
): Promise<{ id: string; conversationId: string; authorId: string }> {
	const [row] = await db
		.select({
			id: message.id,
			conversationId: message.conversationId,
			authorId: message.authorId,
		})
		.from(message)
		.where(eq(message.id, messageId))
		.limit(1);
	if (!row) {
		throw new TRPCError({ code: "NOT_FOUND", message: "Message not found" });
	}
	await requireMembership(row.conversationId, userId);
	if (row.authorId !== userId) {
		throw new TRPCError({
			code: "FORBIDDEN",
			message: "Only the author can change this message.",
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
					.where(
						and(
							eq(message.conversationId, row.conversationId),
							isNull(message.deletedAt),
						),
					)
					.orderBy(desc(message.createdAt))
					.limit(1);

				const unreadRows = await db
					.select({ id: message.id })
					.from(message)
					.where(
						and(
							eq(message.conversationId, row.conversationId),
							ne(message.authorId, ctx.user.id),
							gt(message.createdAt, new Date(row.lastReadAt)),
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

			const addedMembers = memberIds.filter((id) => id !== ctx.user.id);
			if (addedMembers.length > 0) {
				const conversationTitle = title ? ` "${title}"` : "";
				await publishActivityEvent({
					organizationId,
					actorId: ctx.user.id,
					eventType: ACTIVITY_EVENT_TYPES.chatConversationInvited,
					resourceType: "conversation",
					resourceId: created.id,
					payload: {
						title: "Added to a conversation",
						body: `You were added to${conversationTitle || " a new"} conversation.`,
						link: `/meet/${created.id}`,
						conversationId: created.id,
					},
					dedupeKey: `chat.conversation.invited:${created.id}`,
					recipients: addedMembers.map((userId) => ({
						userId,
						dedupeKey: `chat.conversation.invited:${created.id}:${userId}`,
					})),
				});
			}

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
					editedAt: message.editedAt,
					deletedAt: message.deletedAt,
					parentId: message.parentId,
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

			const ordered = rows.reverse();
			const messageIds = ordered.map((row) => row.id);
			const parentIds = [
				...new Set(
					ordered
						.map((row) => row.parentId)
						.filter((value): value is string => Boolean(value)),
				),
			];

			const reactionRows = messageIds.length
				? await db
						.select({
							messageId: messageReaction.messageId,
							userId: messageReaction.userId,
							emoji: messageReaction.emoji,
							firstName: user.firstName,
							lastName: user.lastName,
							email: user.email,
						})
						.from(messageReaction)
						.innerJoin(user, eq(messageReaction.userId, user.id))
						.where(inArray(messageReaction.messageId, messageIds))
				: [];

			const savedRows = messageIds.length
				? await db
						.select({ messageId: messageSaved.messageId })
						.from(messageSaved)
						.where(
							and(
								eq(messageSaved.userId, ctx.user.id),
								inArray(messageSaved.messageId, messageIds),
							),
						)
				: [];

			const parentRows = parentIds.length
				? await db
						.select({
							id: message.id,
							content: message.content,
							deletedAt: message.deletedAt,
							authorId: user.id,
							firstName: user.firstName,
							lastName: user.lastName,
							email: user.email,
						})
						.from(message)
						.innerJoin(user, eq(message.authorId, user.id))
						.where(inArray(message.id, parentIds))
				: [];

			const childRows = messageIds.length
				? await db
						.select({ parentId: message.parentId })
						.from(message)
						.where(inArray(message.parentId, messageIds))
				: [];

			const reactionsByMessage = new Map<
				string,
				Map<
					string,
					{
						emoji: string;
						count: number;
						reactedByMe: boolean;
						reactors: Array<{ id: string; name: string }>;
					}
				>
			>();
			for (const reaction of reactionRows) {
				const grouped = reactionsByMessage.get(reaction.messageId) ?? new Map();
				const existing = grouped.get(reaction.emoji) ?? {
					emoji: reaction.emoji,
					count: 0,
					reactedByMe: false,
					reactors: [],
				};
				existing.count += 1;
				existing.reactors.push({
					id: reaction.userId,
					name: displayName({
						firstName: reaction.firstName,
						lastName: reaction.lastName,
						email: reaction.email,
					}),
				});
				if (reaction.userId === ctx.user.id) existing.reactedByMe = true;
				grouped.set(reaction.emoji, existing);
				reactionsByMessage.set(reaction.messageId, grouped);
			}

			const savedIds = new Set(savedRows.map((row) => row.messageId));
			const parentById = new Map(parentRows.map((row) => [row.id, row]));
			const replyCounts = new Map<string, number>();
			for (const child of childRows) {
				if (!child.parentId) continue;
				replyCounts.set(
					child.parentId,
					(replyCounts.get(child.parentId) ?? 0) + 1,
				);
			}

			return ordered.map((row) => {
				const parent = row.parentId ? parentById.get(row.parentId) : undefined;
				return {
					id: row.id,
					content: row.deletedAt ? "" : row.content,
					createdAt: row.createdAt,
					editedAt: row.editedAt,
					deletedAt: row.deletedAt,
					parentId: row.parentId,
					savedByMe: savedIds.has(row.id),
					replyCount: replyCounts.get(row.id) ?? 0,
					replyTo: parent
						? {
								id: parent.id,
								authorName: displayName({
									firstName: parent.firstName,
									lastName: parent.lastName,
									email: parent.email,
								}),
								preview: parent.deletedAt
									? "Message deleted"
									: parent.content.slice(0, 160),
							}
						: null,
					author: toPerson({
						id: row.authorId,
						firstName: row.firstName,
						lastName: row.lastName,
						email: row.email,
						image: row.image,
					}),
					reactions: [...(reactionsByMessage.get(row.id)?.values() ?? [])],
				};
			});
		}),

	send: protectedProcedure
		.input(
			z.object({
				conversationId: z.string().min(1),
				content: z.string().trim().min(1).max(4000),
				parentId: z.string().min(1).nullish(),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			await requireMembership(input.conversationId, ctx.user.id);
			const now = new Date();

			const created = await db.transaction(async (tx) => {
				let parentId: string | null = input.parentId ?? null;
				if (parentId) {
					const [parent] = await tx
						.select({
							id: message.id,
							conversationId: message.conversationId,
						})
						.from(message)
						.where(eq(message.id, parentId))
						.limit(1);
					if (!parent || parent.conversationId !== input.conversationId) {
						parentId = null;
					}
				}

				const [row] = await tx
					.insert(message)
					.values({
						conversationId: input.conversationId,
						authorId: ctx.user.id,
						content: input.content,
						parentId,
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

			const conversationMembers = await db
				.select({
					userId: conversationMember.userId,
					email: user.email,
					firstName: user.firstName,
					lastName: user.lastName,
				})
				.from(conversationMember)
				.innerJoin(user, eq(conversationMember.userId, user.id))
				.where(eq(conversationMember.conversationId, input.conversationId));

			const mentioned = mentionedUserIds(
				created.content,
				conversationMembers,
				ctx.user.id,
			);
			if (mentioned.length > 0) {
				await publishActivityEvent({
					organizationId: ctx.session.activeOrganizationId || null,
					actorId: ctx.user.id,
					eventType: ACTIVITY_EVENT_TYPES.chatMessageMentioned,
					resourceType: "message",
					resourceId: created.id,
					payload: {
						title: "You were mentioned in a conversation",
						body: "You were mentioned in a conversation.",
						excerpt: created.content.slice(0, 280),
						link: `/meet/${input.conversationId}`,
						conversationId: input.conversationId,
					},
					dedupeKey: `chat.message.mentioned:${created.id}`,
					recipients: mentioned.map((userId) => ({
						userId,
						dedupeKey: `chat.message.mentioned:${created.id}:${userId}`,
					})),
				});
			}

			if (created.parentId) {
				const [parent] = await db
					.select({ authorId: message.authorId })
					.from(message)
					.where(eq(message.id, created.parentId))
					.limit(1);
				if (
					parent &&
					parent.authorId !== ctx.user.id &&
					!mentioned.includes(parent.authorId)
				) {
					await publishActivityEvent({
						organizationId: ctx.session.activeOrganizationId || null,
						actorId: ctx.user.id,
						eventType: ACTIVITY_EVENT_TYPES.chatMessageReplied,
						resourceType: "message",
						resourceId: created.id,
						payload: {
							title: "New reply to your message",
							body: "Someone replied to your message in a conversation.",
							excerpt: created.content.slice(0, 280),
							link: `/meet/${input.conversationId}`,
							conversationId: input.conversationId,
							replyId: created.id,
						},
						dedupeKey: `chat.message.replied:${created.id}`,
						recipients: [
							{
								userId: parent.authorId,
								dedupeKey: `chat.message.replied:${created.id}:${parent.authorId}`,
							},
						],
					});
				}
			}

			return {
				id: created.id,
				content: created.content,
				createdAt: created.createdAt,
			};
		}),

	editMessage: protectedProcedure
		.input(
			z.object({
				messageId: z.string().min(1),
				content: z.string().trim().min(1).max(4000),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			const row = await requireMessageAuthor(input.messageId, ctx.user.id);
			const now = new Date();
			await db
				.update(message)
				.set({ content: input.content, editedAt: now })
				.where(eq(message.id, row.id));
			await db
				.update(conversation)
				.set({ updatedAt: now })
				.where(eq(conversation.id, row.conversationId));
			return { success: true, editedAt: now };
		}),

	deleteMessage: protectedProcedure
		.input(z.object({ messageId: z.string().min(1) }))
		.mutation(async ({ ctx, input }) => {
			const row = await requireMessageAuthor(input.messageId, ctx.user.id);
			const now = new Date();
			await db
				.update(message)
				.set({ deletedAt: now, editedAt: now })
				.where(eq(message.id, row.id));
			return { success: true };
		}),

	markUnread: protectedProcedure
		.input(
			z.object({
				conversationId: z.string().min(1),
				messageId: z.string().min(1).optional(),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			await requireMembership(input.conversationId, ctx.user.id);
			let target = new Date();
			if (input.messageId) {
				const [row] = await db
					.select({ createdAt: message.createdAt })
					.from(message)
					.where(
						and(
							eq(message.id, input.messageId),
							eq(message.conversationId, input.conversationId),
						),
					)
					.limit(1);
				if (row) target = new Date(new Date(row.createdAt).getTime() - 1);
			}
			await db
				.update(conversationMember)
				.set({ lastReadAt: target })
				.where(
					and(
						eq(conversationMember.conversationId, input.conversationId),
						eq(conversationMember.userId, ctx.user.id),
					),
				);
			return { success: true };
		}),

	toggleSaved: protectedProcedure
		.input(z.object({ messageId: z.string().min(1) }))
		.mutation(async ({ ctx, input }) => {
			const [messageRow] = await db
				.select({ conversationId: message.conversationId })
				.from(message)
				.where(eq(message.id, input.messageId))
				.limit(1);
			if (!messageRow) {
				throw new TRPCError({ code: "NOT_FOUND", message: "Message not found" });
			}
			await requireMembership(messageRow.conversationId, ctx.user.id);

			const [existing] = await db
				.select({ id: messageSaved.id })
				.from(messageSaved)
				.where(
					and(
						eq(messageSaved.messageId, input.messageId),
						eq(messageSaved.userId, ctx.user.id),
					),
				)
				.limit(1);

			if (existing) {
				await db.delete(messageSaved).where(eq(messageSaved.id, existing.id));
				return { saved: false };
			}
			await db.insert(messageSaved).values({
				messageId: input.messageId,
				userId: ctx.user.id,
			});
			return { saved: true };
		}),

	savedMessages: protectedProcedure.query(async ({ ctx }) => {
		const rows = await db
			.select({
				id: message.id,
				content: message.content,
				createdAt: message.createdAt,
				deletedAt: message.deletedAt,
				conversationId: message.conversationId,
				conversationTitle: conversation.title,
				savedAt: messageSaved.createdAt,
				authorId: user.id,
				firstName: user.firstName,
				lastName: user.lastName,
				email: user.email,
				image: user.image,
			})
			.from(messageSaved)
			.innerJoin(message, eq(messageSaved.messageId, message.id))
			.innerJoin(conversation, eq(message.conversationId, conversation.id))
			.innerJoin(user, eq(message.authorId, user.id))
			.where(eq(messageSaved.userId, ctx.user.id))
			.orderBy(desc(messageSaved.createdAt));

		return rows.map((row) => ({
			id: row.id,
			content: row.deletedAt ? "" : row.content,
			deleted: Boolean(row.deletedAt),
			createdAt: row.createdAt,
			savedAt: row.savedAt,
			conversationId: row.conversationId,
			conversationTitle: row.conversationTitle ?? "Conversation",
			author: toPerson({
				id: row.authorId,
				firstName: row.firstName,
				lastName: row.lastName,
				email: row.email,
				image: row.image,
			}),
		}));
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

	toggleReaction: protectedProcedure
		.input(
			z.object({
				messageId: z.string().min(1),
				emoji: z.string().trim().min(1).max(16),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			const [messageRow] = await db
				.select({
					conversationId: message.conversationId,
					authorId: message.authorId,
					content: message.content,
				})
				.from(message)
				.where(eq(message.id, input.messageId))
				.limit(1);
			if (!messageRow) {
				throw new TRPCError({
					code: "NOT_FOUND",
					message: "Message not found",
				});
			}
			await requireMembership(messageRow.conversationId, ctx.user.id);

			const [existing] = await db
				.select({ id: messageReaction.id })
				.from(messageReaction)
				.where(
					and(
						eq(messageReaction.messageId, input.messageId),
						eq(messageReaction.userId, ctx.user.id),
						eq(messageReaction.emoji, input.emoji),
					),
				)
				.limit(1);

			if (existing) {
				await db
					.delete(messageReaction)
					.where(eq(messageReaction.id, existing.id));
				return { reacted: false };
			}

			await db.insert(messageReaction).values({
				messageId: input.messageId,
				userId: ctx.user.id,
				emoji: input.emoji,
			});
			if (messageRow.authorId !== ctx.user.id) {
				await publishActivityEvent({
					organizationId: ctx.session.activeOrganizationId || null,
					actorId: ctx.user.id,
					eventType: ACTIVITY_EVENT_TYPES.chatMessageReacted,
					resourceType: "message",
					resourceId: input.messageId,
					payload: {
						title: "New reaction to your message",
						body: `You received a ${input.emoji} reaction on your message.`,
						excerpt: messageRow.content.slice(0, 280),
						emoji: input.emoji,
						link: `/meet/${messageRow.conversationId}`,
						conversationId: messageRow.conversationId,
					},
					dedupeKey: `chat.message.reacted:${input.messageId}:${ctx.user.id}:${input.emoji}`,
					recipients: [
						{
							userId: messageRow.authorId,
							dedupeKey: `chat.message.reacted:${input.messageId}:${ctx.user.id}:${input.emoji}:${messageRow.authorId}`,
						},
					],
				});
			}
			return { reacted: true };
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
