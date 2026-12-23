import { TRPCError } from "@trpc/server";
import { db } from "@aether-meet/server/db";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import {
	member,
	organizationAppPolicy,
	userNavigationPreference,
} from "@/server/db/schema";
import { createTRPCRouter, protectedProcedure } from "../trpc";

/**
 * Application ids known to the navigation registry. Keeping the list on the
 * server lets it reject unknown ids and enforce organization policy without
 * trusting the client.
 */
const KNOWN_APP_IDS = [
	"activity",
	"chat",
	"teams",
	"calendar",
	"calls",
	"meetings",
	"contacts",
	"files",
	"saved",
	"copilot",
	"apps",
	"settings",
] as const;

const KNOWN_APP_SET = new Set<string>(KNOWN_APP_IDS);

function filterKnown(ids: readonly string[]): string[] {
	const seen = new Set<string>();
	const result: string[] = [];
	for (const id of ids) {
		if (!KNOWN_APP_SET.has(id) || seen.has(id)) continue;
		seen.add(id);
		result.push(id);
	}
	return result;
}

async function requireOrganizationManager(
	organizationId: string,
	userId: string,
): Promise<void> {
	const [membership] = await db
		.select({ role: member.role })
		.from(member)
		.where(
			and(
				eq(member.organizationId, organizationId),
				eq(member.userId, userId),
			),
		)
		.limit(1);
	if (
		!membership ||
		(membership.role !== "owner" && membership.role !== "admin")
	) {
		throw new TRPCError({
			code: "FORBIDDEN",
			message: "Only organization owners and admins can change app policy.",
		});
	}
}

export const navigationRouter = createTRPCRouter({
	/**
	 * Navigation state for the signed-in account in the active organization
	 * context: personal preferences, organization policy and whether the
	 * account may change that policy.
	 */
	get: protectedProcedure.query(async ({ ctx }) => {
		const organizationId = ctx.session.activeOrganizationId || null;

		const [preference] = await db
			.select({
				order: userNavigationPreference.order,
				pinned: userNavigationPreference.pinned,
				hidden: userNavigationPreference.hidden,
			})
			.from(userNavigationPreference)
			.where(eq(userNavigationPreference.userId, ctx.user.id))
			.limit(1);

		const policies = organizationId
			? await db
					.select({
						appId: organizationAppPolicy.appId,
						enabled: organizationAppPolicy.enabled,
						forced: organizationAppPolicy.forced,
					})
					.from(organizationAppPolicy)
					.where(eq(organizationAppPolicy.organizationId, organizationId))
			: [];

		let canManage = false;
		if (organizationId) {
			const [membership] = await db
				.select({ role: member.role })
				.from(member)
				.where(
					and(
						eq(member.organizationId, organizationId),
						eq(member.userId, ctx.user.id),
					),
				)
				.limit(1);
			canManage =
				membership?.role === "owner" || membership?.role === "admin";
		}

		return {
			organizationId,
			canManage,
			preferences: {
				order: preference?.order ?? [],
				pinned: preference?.pinned ?? [],
				hidden: preference?.hidden ?? [],
			},
			policies,
		};
	}),

	/** Persist the account's personal navigation customization. */
	setPreferences: protectedProcedure
		.input(
			z.object({
				order: z.array(z.string().min(1)).max(50),
				pinned: z.array(z.string().min(1)).max(50),
				hidden: z.array(z.string().min(1)).max(50),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			const organizationId = ctx.session.activeOrganizationId || null;
			const order = filterKnown(input.order);
			const pinned = filterKnown(input.pinned);
			let hidden = filterKnown(input.hidden);

			// Organization policy wins over user preference: forced apps stay
			// visible, and apps disabled by the organization are not shown.
			if (organizationId) {
				const policies = await db
					.select({
						appId: organizationAppPolicy.appId,
						enabled: organizationAppPolicy.enabled,
						forced: organizationAppPolicy.forced,
					})
					.from(organizationAppPolicy)
					.where(eq(organizationAppPolicy.organizationId, organizationId));
				const forced = new Set(
					policies.filter((row) => row.forced).map((row) => row.appId),
				);
				hidden = hidden.filter((id) => !forced.has(id));
			}

			const now = new Date();
			await db
				.insert(userNavigationPreference)
				.values({
					userId: ctx.user.id,
					order,
					pinned,
					hidden,
					updatedAt: now,
				})
				.onConflictDoUpdate({
					target: userNavigationPreference.userId,
					set: { order, pinned, hidden, updatedAt: now },
				});

			return { success: true, hidden };
		}),

	/**
	 * Organization application policy. Only organization owners and admins may
	 * call this; the server is the authority for who sees which application.
	 */
	setOrgPolicy: protectedProcedure
		.input(
			z.object({
				appId: z.string().min(1),
				enabled: z.boolean().optional(),
				forced: z.boolean().optional(),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			const organizationId = ctx.session.activeOrganizationId;
			if (!organizationId) {
				throw new TRPCError({
					code: "FORBIDDEN",
					message: "Switch to an organization workspace to change app policy.",
				});
			}
			if (!KNOWN_APP_SET.has(input.appId)) {
				throw new TRPCError({
					code: "BAD_REQUEST",
					message: "Unknown application.",
				});
			}
			await requireOrganizationManager(organizationId, ctx.user.id);

			const [existing] = await db
				.select({
					enabled: organizationAppPolicy.enabled,
					forced: organizationAppPolicy.forced,
				})
				.from(organizationAppPolicy)
				.where(
					and(
						eq(organizationAppPolicy.organizationId, organizationId),
						eq(organizationAppPolicy.appId, input.appId),
					),
				)
				.limit(1);

			const forced = input.forced ?? existing?.forced ?? false;
			// A forced app must stay enabled.
			const enabled = forced
				? true
				: (input.enabled ?? existing?.enabled ?? true);

			await db
				.insert(organizationAppPolicy)
				.values({
					organizationId,
					appId: input.appId,
					enabled,
					forced,
					updatedAt: new Date(),
				})
				.onConflictDoUpdate({
					target: [
						organizationAppPolicy.organizationId,
						organizationAppPolicy.appId,
					],
					set: { enabled, forced, updatedAt: new Date() },
				});

			return { success: true, enabled, forced };
		}),
});
