import { relations } from "drizzle-orm";
import {
	boolean,
	index,
	pgTable,
	primaryKey,
	text,
	timestamp,
} from "drizzle-orm/pg-core";
import { nanoid } from "nanoid";
import { organization } from "./account";
import { user } from "./user";

/**
 * Aether Meet conversations.
 *
 * A conversation belongs to the active organization context (or to no
 * organization for personal chats). Access is always derived from
 * `conversation_member`; the server never trusts a client-supplied membership.
 */
export const conversation = pgTable(
	"conversation",
	{
		id: text("id")
			.notNull()
			.primaryKey()
			.$defaultFn(() => nanoid()),
		organizationId: text("organization_id").references(() => organization.id, {
			onDelete: "cascade",
		}),
		title: text("title"),
		kind: text("kind", { enum: ["chat", "group"] })
			.notNull()
			.default("chat"),
		createdById: text("created_by_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		createdAt: timestamp("created_at").notNull().defaultNow(),
		updatedAt: timestamp("updated_at").notNull().defaultNow(),
	},
	(table) => [
		index("conversation_organization_idx").on(table.organizationId),
		index("conversation_updated_idx").on(table.updatedAt),
	],
);

export const conversationMember = pgTable(
	"conversation_member",
	{
		conversationId: text("conversation_id")
			.notNull()
			.references(() => conversation.id, { onDelete: "cascade" }),
		userId: text("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		favorite: boolean("favorite").notNull().default(false),
		lastReadAt: timestamp("last_read_at").notNull().defaultNow(),
		createdAt: timestamp("created_at").notNull().defaultNow(),
	},
	(table) => [
		primaryKey({ columns: [table.conversationId, table.userId] }),
		index("conversation_member_user_idx").on(table.userId),
	],
);

export const message = pgTable(
	"message",
	{
		id: text("id")
			.notNull()
			.primaryKey()
			.$defaultFn(() => nanoid()),
		conversationId: text("conversation_id")
			.notNull()
			.references(() => conversation.id, { onDelete: "cascade" }),
		authorId: text("author_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		content: text("content").notNull(),
		createdAt: timestamp("created_at").notNull().defaultNow(),
	},
	(table) => [
		index("message_conversation_created_idx").on(
			table.conversationId,
			table.createdAt,
		),
	],
);

export const conversationRelations = relations(conversation, ({ many }) => ({
	members: many(conversationMember),
	messages: many(message),
}));

export const conversationMemberRelations = relations(
	conversationMember,
	({ one }) => ({
		conversation: one(conversation, {
			fields: [conversationMember.conversationId],
			references: [conversation.id],
		}),
		user: one(user, {
			fields: [conversationMember.userId],
			references: [user.id],
		}),
	}),
);

export const messageRelations = relations(message, ({ one }) => ({
	conversation: one(conversation, {
		fields: [message.conversationId],
		references: [conversation.id],
	}),
	author: one(user, {
		fields: [message.authorId],
		references: [user.id],
	}),
}));
