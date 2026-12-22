import { getTeamIntegrationAvailability } from "@aether-meet/server/services/team-integrations";
import {
	acceptTeamInvitation,
	addTeamMember,
	cancelTeamInvitation,
	createTeam,
	createTeamInvitation,
	declineTeamInvitation,
	deleteTeam,
	discoverTeams,
	getTeam,
	leaveTeam,
	listAvailablePeople,
	listMyInvitations,
	listTeamInvitations,
	listTeamMembers,
	listTeams,
	markTeamRead,
	removeTeamMember,
	updateTeam,
	updateTeamMemberRole,
} from "@aether-meet/server/services/teams";
import { z } from "zod";
import { audit } from "@/server/api/utils/audit";
import { createTRPCRouter, protectedProcedure } from "../trpc";

const roleSchema = z.enum(["owner", "co-owner", "member", "guest"]);
const visibilitySchema = z.enum(["organization", "private"]);

export const teamRouter = createTRPCRouter({
	integrations: protectedProcedure.query(() => getTeamIntegrationAvailability()),

	list: protectedProcedure.query(async ({ ctx }) => listTeams(ctx)),

	discover: protectedProcedure.query(async ({ ctx }) => discoverTeams(ctx)),

	get: protectedProcedure
		.input(z.object({ teamId: z.string().min(1) }))
		.query(async ({ ctx, input }) => getTeam(ctx, input.teamId)),

	create: protectedProcedure
		.input(
			z.object({
				name: z.string().trim().min(1).max(100),
				description: z.string().max(1000).optional(),
				avatar: z.string().max(2048).nullable().optional(),
				visibility: visibilitySchema.optional(),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			const created = await createTeam(ctx, input);
			await audit(ctx, {
				action: "create",
				resourceType: "team",
				resourceId: created.id,
				resourceName: input.name.trim(),
			});
			return created;
		}),

	update: protectedProcedure
		.input(
			z.object({
				teamId: z.string().min(1),
				name: z.string().trim().min(1).max(100).optional(),
				description: z.string().max(1000).optional(),
				avatar: z.string().max(2048).nullable().optional(),
				visibility: visibilitySchema.optional(),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			const { teamId, ...changes } = input;
			const updated = await updateTeam(ctx, teamId, changes);
			await audit(ctx, {
				action: "update",
				resourceType: "team",
				resourceId: teamId,
				resourceName: updated.name,
			});
			return updated;
		}),

	delete: protectedProcedure
		.input(z.object({ teamId: z.string().min(1) }))
		.mutation(async ({ ctx, input }) => {
			const { team: found } = await getTeam(ctx, input.teamId);
			const result = await deleteTeam(ctx, input.teamId);
			await audit(ctx, {
				action: "delete",
				resourceType: "team",
				resourceId: input.teamId,
				resourceName: found.name,
			});
			return result;
		}),

	markRead: protectedProcedure
		.input(z.object({ teamId: z.string().min(1) }))
		.mutation(async ({ ctx, input }) => markTeamRead(ctx, input.teamId)),

	leave: protectedProcedure
		.input(z.object({ teamId: z.string().min(1) }))
		.mutation(async ({ ctx, input }) => leaveTeam(ctx, input.teamId)),

	members: protectedProcedure
		.input(z.object({ teamId: z.string().min(1) }))
		.query(async ({ ctx, input }) => listTeamMembers(ctx, input.teamId)),

	availablePeople: protectedProcedure
		.input(z.object({ teamId: z.string().min(1) }))
		.query(async ({ ctx, input }) => listAvailablePeople(ctx, input.teamId)),

	addMember: protectedProcedure
		.input(
			z.object({
				teamId: z.string().min(1),
				userId: z.string().min(1),
				role: roleSchema.optional(),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			const result = await addTeamMember(ctx, input);
			await audit(ctx, {
				action: "grant",
				resourceType: "teamMember",
				resourceId: input.userId,
				metadata: { teamId: input.teamId, role: input.role ?? "member" },
			});
			return result;
		}),

	updateMemberRole: protectedProcedure
		.input(
			z.object({
				teamId: z.string().min(1),
				userId: z.string().min(1),
				role: roleSchema,
			}),
		)
		.mutation(async ({ ctx, input }) => {
			const result = await updateTeamMemberRole(ctx, input);
			await audit(ctx, {
				action: "update",
				resourceType: "teamMember",
				resourceId: input.userId,
				metadata: { teamId: input.teamId, role: input.role },
			});
			return result;
		}),

	removeMember: protectedProcedure
		.input(
			z.object({
				teamId: z.string().min(1),
				userId: z.string().min(1),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			const result = await removeTeamMember(ctx, input);
			await audit(ctx, {
				action: "revoke",
				resourceType: "teamMember",
				resourceId: input.userId,
				metadata: { teamId: input.teamId },
			});
			return result;
		}),

	invitations: protectedProcedure
		.input(z.object({ teamId: z.string().min(1) }))
		.query(async ({ ctx, input }) => listTeamInvitations(ctx, input.teamId)),

	myInvitations: protectedProcedure.query(async ({ ctx }) =>
		listMyInvitations(ctx),
	),

	createInvitation: protectedProcedure
		.input(
			z.object({
				teamId: z.string().min(1),
				email: z.string().email(),
				role: roleSchema.optional(),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			const result = await createTeamInvitation(ctx, input);
			await audit(ctx, {
				action: "invite",
				resourceType: "teamInvitation",
				resourceId: result.id,
				resourceName: result.email,
				metadata: { teamId: input.teamId, role: result.role },
			});
			return result;
		}),

	acceptInvitation: protectedProcedure
		.input(z.object({ invitationId: z.string().min(1) }))
		.mutation(async ({ ctx, input }) => {
			const result = await acceptTeamInvitation(ctx, input.invitationId);
			await audit(ctx, {
				action: "acceptInvitation",
				resourceType: "teamInvitation",
				resourceId: input.invitationId,
				metadata: { teamId: result.teamId },
			});
			return result;
		}),

	declineInvitation: protectedProcedure
		.input(z.object({ invitationId: z.string().min(1) }))
		.mutation(async ({ ctx, input }) =>
			declineTeamInvitation(ctx, input.invitationId),
		),

	cancelInvitation: protectedProcedure
		.input(z.object({ invitationId: z.string().min(1) }))
		.mutation(async ({ ctx, input }) => {
			const result = await cancelTeamInvitation(ctx, input.invitationId);
			await audit(ctx, {
				action: "cancelInvitation",
				resourceType: "teamInvitation",
				resourceId: input.invitationId,
			});
			return result;
		}),
});
