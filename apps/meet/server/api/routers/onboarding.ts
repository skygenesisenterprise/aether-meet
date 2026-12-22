import { TRPCError } from "@trpc/server";
import {
	createOwnedOrganization,
	OrganizationLimitReachedError,
	readOnboardingStatus,
} from "@aether-meet/server/services/onboarding";
import { z } from "zod";
import { createTRPCRouter, protectedProcedure } from "../trpc";

const OrganizationNameSchema = z
	.string()
	.trim()
	.min(2, "Enter at least 2 characters")
	.max(64, "Keep the name under 64 characters");

/**
 * Onboarding lifecycle: `getStatus` decides between the workspace and the
 * organization step, `createOrganization` creates the first workspace, and
 * `complete` verifies where the account has to land next.
 *
 * Every procedure is protected: the user id always comes from the session, never
 * from the input, and the destination is built from the persisted id.
 */
export const onboardingRouter = createTRPCRouter({
	getStatus: protectedProcedure.query(async ({ ctx }) =>
		readOnboardingStatus(ctx.user.id, ctx.session.activeOrganizationId),
	),

	complete: protectedProcedure.query(async ({ ctx }) => {
		const status = await readOnboardingStatus(
			ctx.user.id,
			ctx.session.activeOrganizationId,
		);
		return { ...status, completed: status.hasOrganization };
	}),

	createOrganization: protectedProcedure
		.input(z.object({ name: OrganizationNameSchema }))
		.mutation(async ({ ctx, input }) => {
			try {
				// Idempotent: a retry or a double click returns the existing workspace,
				// and the audit event commits with the creation.
				return await createOwnedOrganization({
					userId: ctx.user.id,
					name: input.name,
					audit: {
						userEmail: ctx.user.email,
						userRole: ctx.user.role,
					},
				});
			} catch (error) {
				if (error instanceof OrganizationLimitReachedError) {
					throw new TRPCError({ code: "FORBIDDEN", message: error.message });
				}
				throw error;
			}
		}),
});
