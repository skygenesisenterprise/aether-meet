import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@aether-meet/server/db";
import {
	member,
	organization,
	user,
} from "@aether-meet/server/db/schema";
import * as teamPosts from "@aether-meet/server/services/team-posts";
import * as teams from "@aether-meet/server/services/teams";
import { eq } from "drizzle-orm";
import { nanoid } from "nanoid";

interface Actor {
	id: string;
	email: string;
	ctx: { user: { id: string; email: string }; session: { activeOrganizationId: string } };
}

const suffix = nanoid(8);
const createdUserIds: string[] = [];
const createdOrgIds: string[] = [];

let owner!: Actor;
let memberActor!: Actor;
let invitee!: Actor;
let outsider!: Actor;
let orgA = "";
let orgB = "";
let teamId = "";
let generalChannelId = "";
let secondChannelId = "";
let postId = "";
let replyId = "";

async function createUser(label: string): Promise<{ id: string; email: string }> {
	const id = `test-user-${label}-${suffix}`;
	const email = `${label}-${suffix}@example.test`;
	await db.insert(user).values({
		id,
		email,
		firstName: label,
		lastName: "Tester",
		emailVerified: true,
		updatedAt: new Date(),
	});
	createdUserIds.push(id);
	return { id, email };
}

async function createOrg(name: string, ownerId: string) {
	const id = `test-org-${name}-${suffix}`;
	await db.insert(organization).values({
		id,
		name,
		slug: `${name}-${suffix}`,
		ownerId,
		createdAt: new Date(),
	});
	createdOrgIds.push(id);
	return id;
}

async function addOrgMember(organizationId: string, userId: string, role: string) {
	await db.insert(member).values({
		id: `test-member-${nanoid(8)}`,
		organizationId,
		userId,
		role,
		createdAt: new Date(),
	});
}

const actor = (
	person: { id: string; email: string },
	organizationId: string,
): Actor => ({
	...person,
	ctx: {
		user: { id: person.id, email: person.email },
		session: { activeOrganizationId: organizationId },
	},
});

beforeAll(async () => {
	const ownerUser = await createUser("owner");
	const memberUser = await createUser("member");
	const inviteeUser = await createUser("invitee");
	const outsiderUser = await createUser("outsider");

	orgA = await createOrg("org-a", ownerUser.id);
	orgB = await createOrg("org-b", outsiderUser.id);
	await addOrgMember(orgA, ownerUser.id, "owner");
	await addOrgMember(orgA, memberUser.id, "member");
	await addOrgMember(orgA, inviteeUser.id, "member");
	await addOrgMember(orgB, outsiderUser.id, "owner");

	owner = actor(ownerUser, orgA);
	memberActor = actor(memberUser, orgA);
	invitee = actor(inviteeUser, orgA);
	outsider = actor(outsiderUser, orgB);
});

afterAll(async () => {
	for (const id of createdOrgIds) {
		await db.delete(organization).where(eqId("organization", id));
	}
	for (const id of createdUserIds) {
		await db.delete(user).where(eqId("user", id));
	}
});

function eqId(table: "organization" | "user", id: string) {
	return table === "organization"
		? eq(organization.id, id)
		: eq(user.id, id);
}

describe("teams, channels, posts and security", () => {
	it("creates a team with owner membership and a primary General channel", async () => {
		const created = await teams.createTeam(owner.ctx, {
			name: `Engineering ${suffix}`,
			description: "Core engineering team",
		});
		teamId = created.id;

		const details = await teams.getTeam(owner.ctx, teamId);
		expect(details.role).toBe("owner");
		expect(details.memberCount).toBe(1);
		expect(details.channels).toHaveLength(1);
		expect(details.channels[0]?.name).toBe("General");
		expect(details.channels[0]?.isPrimary).toBe(true);
		generalChannelId = details.channels[0]!.id;

		const listed = await teams.listTeams(memberActor.ctx);
		expect(listed.some((item) => item.id === teamId)).toBe(false);
	});

	it("discovers public org teams but never exposes private teams", async () => {
		const discover = await teams.discoverTeams(memberActor.ctx);
		expect(discover.some((item) => item.id === teamId)).toBe(true);

		const privateTeam = await teams.createTeam(owner.ctx, {
			name: `Secret ${suffix}`,
			visibility: "private",
		});
		const discoverAfter = await teams.discoverTeams(memberActor.ctx);
		expect(discoverAfter.some((item) => item.id === privateTeam.id)).toBe(false);

		// A private team is still directly accessible to its own members only.
		await expect(
			teams.getTeam(memberActor.ctx, privateTeam.id),
		).rejects.toMatchObject({ code: "NOT_FOUND" });
	});

	it("derives every read and write from membership and role", async () => {
		await expect(teams.getTeam(memberActor.ctx, teamId)).rejects.toMatchObject({
			code: "NOT_FOUND",
		});
		await expect(
			teams.updateTeam(memberActor.ctx, teamId, { description: "hacked" }),
		).rejects.toMatchObject({ code: "NOT_FOUND" });

		await teams.addTeamMember(owner.ctx, {
			teamId,
			userId: memberActor.id,
			role: "member",
		});
		const memberView = await teams.getTeam(memberActor.ctx, teamId);
		expect(memberView.role).toBe("member");
		await expect(
			teams.updateTeam(memberActor.ctx, teamId, { description: "hacked" }),
		).rejects.toMatchObject({ code: "FORBIDDEN" });
		await expect(
			teams.addTeamMember(memberActor.ctx, {
				teamId,
				userId: invitee.id,
			}),
		).rejects.toMatchObject({ code: "FORBIDDEN" });

		// Co-owner can update the team but cannot delete it.
		await teams.updateTeamMemberRole(owner.ctx, {
			teamId,
			userId: memberActor.id,
			role: "co-owner",
		});
		const updated = await teams.updateTeam(memberActor.ctx, teamId, {
			description: "Updated by co-owner",
		});
		expect(updated.description).toBe("Updated by co-owner");
		await expect(
			teams.deleteTeam(memberActor.ctx, teamId),
		).rejects.toMatchObject({ code: "FORBIDDEN" });
		// Co-owner cannot remove the owner.
		await expect(
			teams.removeTeamMember(memberActor.ctx, {
				teamId,
				userId: owner.id,
			}),
		).rejects.toMatchObject({ code: "FORBIDDEN" });
	});

	it("keeps organization membership separate from team membership and protects the last owner", async () => {
		// Outsider is in org B, not org A: cannot be added nor invited.
		await expect(
			teams.addTeamMember(owner.ctx, { teamId, userId: outsider.id }),
		).rejects.toMatchObject({ code: "BAD_REQUEST" });
		await expect(
			teams.createTeamInvitation(owner.ctx, {
				teamId,
				email: outsider.email,
			}),
		).rejects.toMatchObject({ code: "BAD_REQUEST" });

		// Last owner cannot be demoted, removed, or leave.
		await expect(
			teams.updateTeamMemberRole(owner.ctx, {
				teamId,
				userId: owner.id,
				role: "member",
			}),
		).rejects.toMatchObject({ code: "FORBIDDEN" });
		await expect(
			teams.removeTeamMember(owner.ctx, { teamId, userId: owner.id }),
		).rejects.toMatchObject({ code: "FORBIDDEN" });
		await expect(teams.leaveTeam(owner.ctx, teamId)).rejects.toMatchObject({
			code: "BAD_REQUEST",
		});

		// Invite by email then accept as the addressed account.
		const invitation = await teams.createTeamInvitation(owner.ctx, {
			teamId,
			email: invitee.email,
		});
		await expect(
			teams.acceptTeamInvitation(outsider.ctx, invitation.id),
		).rejects.toMatchObject({ code: "NOT_FOUND" });
		await expect(
			teams.acceptTeamInvitation(memberActor.ctx, invitation.id),
		).rejects.toMatchObject({ code: "FORBIDDEN" });
		const accepted = await teams.acceptTeamInvitation(
			invitee.ctx,
			invitation.id,
		);
		expect(accepted.teamId).toBe(teamId);
		const acceptedAgain = await teams.acceptTeamInvitation(
			invitee.ctx,
			invitation.id,
		).catch((error) => error);
		expect(acceptedAgain).toMatchObject({ code: "BAD_REQUEST" });

		const members = await teams.listTeamMembers(owner.ctx, teamId);
		expect(members.map((item) => item.userId)).toContain(invitee.id);

		// Co-owner cannot promote another member to co-owner.
		await expect(
			teams.updateTeamMemberRole(memberActor.ctx, {
				teamId,
				userId: invitee.id,
				role: "co-owner",
			}),
		).rejects.toMatchObject({ code: "FORBIDDEN" });

		await teams.removeTeamMember(owner.ctx, {
			teamId,
			userId: invitee.id,
		});
		const afterRemove = await teams.listTeamMembers(owner.ctx, teamId);
		expect(afterRemove.map((item) => item.userId)).not.toContain(invitee.id);
	});

	it("manages standard channels with ordering, primary protection and role checks", async () => {
		await teams.addTeamMember(owner.ctx, {
			teamId,
			userId: invitee.id,
		});
		await expect(
			teams.createChannel(invitee.ctx, {
				teamId,
				name: "forbidden",
			}),
		).rejects.toMatchObject({ code: "FORBIDDEN" });
		await expect(
			teams.createChannel(owner.ctx, {
				teamId,
				name: "private-room",
				type: "private",
			}),
		).rejects.toMatchObject({ code: "BAD_REQUEST" });

		const channel = await teams.createChannel(owner.ctx, {
			teamId,
			name: "Project Updates",
			description: "Weekly updates",
		});
		secondChannelId = channel.id;
		await expect(
			teams.createChannel(owner.ctx, { teamId, name: "project updates" }),
		).rejects.toMatchObject({ code: "CONFLICT" });

		const updated = await teams.updateChannel(owner.ctx, secondChannelId, {
			description: "New description",
		});
		expect(updated.description).toBe("New description");

		await teams.reorderChannels(owner.ctx, {
			teamId,
			channelIds: [secondChannelId, generalChannelId],
		});
		const reordered = await teams.listChannels(owner.ctx, teamId);
		expect(reordered[0]?.id).toBe(secondChannelId);

		await expect(
			teams.deleteChannel(owner.ctx, generalChannelId),
		).rejects.toMatchObject({ code: "BAD_REQUEST" });

		await teams.setPrimaryChannel(owner.ctx, secondChannelId);
		const afterPrimary = await teams.listChannels(owner.ctx, teamId);
		const primary = afterPrimary.find((item) => item.id === secondChannelId);
		expect(primary?.isPrimary).toBe(true);
		await expect(
			teams.deleteChannel(owner.ctx, secondChannelId),
		).rejects.toMatchObject({ code: "BAD_REQUEST" });
		await teams.setPrimaryChannel(owner.ctx, generalChannelId);
	});

	it("supports posts, replies, reactions, mentions and moderation", async () => {
		const created = await teamPosts.createPost(memberActor.ctx, {
			channelId: generalChannelId,
			content: `Hello @${invitee.email} and @${owner.email}`,
		});
		postId = created.id;
		const page = await teamPosts.listChannelPosts(owner.ctx, {
			channelId: generalChannelId,
		});
		const found = page.items.find((item) => item.id === postId);
		expect(found?.author.id).toBe(memberActor.id);
		expect(found?.mentions).toEqual(expect.arrayContaining([invitee.id, owner.id]));

		await expect(
			teamPosts.updatePost(invitee.ctx, {
				postId,
				content: "Not my post",
			}),
		).rejects.toMatchObject({ code: "FORBIDDEN" });
		await teamPosts.updatePost(memberActor.ctx, {
			postId,
			content: "Edited post content",
		});
		const edited = await teamPosts.listChannelPosts(owner.ctx, {
			channelId: generalChannelId,
		});
		expect(edited.items.find((item) => item.id === postId)?.editedAt).toBeTruthy();

		const reply = await teamPosts.createReply(owner.ctx, {
			postId,
			content: "Thanks for the update",
		});
		replyId = reply.id;
		const reacted = await teamPosts.toggleReaction(owner.ctx, {
			postId,
			emoji: "👍",
		});
		expect(reacted.active).toBe(true);
		const reactedTwice = await teamPosts.toggleReaction(owner.ctx, {
			postId,
			emoji: "👍",
		});
		expect(reactedTwice.active).toBe(false);
		await teamPosts.toggleReaction(owner.ctx, {
			postId,
			replyId,
			emoji: "🎉",
		});

		const withReply = await teamPosts.listChannelPosts(owner.ctx, {
			channelId: generalChannelId,
			limit: 1,
		});
		expect(withReply.items[0]?.replies.some((item) => item.id === replyId)).toBe(
			true,
		);

		// Moderation: the owner can delete a member's post.
		await teamPosts.deletePost(owner.ctx, postId);
		const afterDelete = await teamPosts.listChannelPosts(owner.ctx, {
			channelId: generalChannelId,
		});
		expect(afterDelete.items.some((item) => item.id === postId)).toBe(false);
	});

	it("isolates organizations even with valid identifiers", async () => {
		await expect(
			teams.getTeam(outsider.ctx, teamId),
		).rejects.toMatchObject({ code: "NOT_FOUND" });
		await expect(
			teams.listTeamMembers(outsider.ctx, teamId),
		).rejects.toMatchObject({ code: "NOT_FOUND" });
		await expect(
			teams.listChannels(outsider.ctx, teamId),
		).rejects.toMatchObject({ code: "NOT_FOUND" });
		await expect(
			teams.getChannel(outsider.ctx, generalChannelId),
		).rejects.toMatchObject({ code: "NOT_FOUND" });
		await expect(
			teamPosts.listChannelPosts(outsider.ctx, {
				channelId: generalChannelId,
			}),
		).rejects.toMatchObject({ code: "NOT_FOUND" });
		await expect(
			teamPosts.createPost(outsider.ctx, {
				channelId: generalChannelId,
				content: "cross-org post",
			}),
		).rejects.toMatchObject({ code: "NOT_FOUND" });
		await expect(
			teams.createChannel(outsider.ctx, {
				teamId,
				name: "cross-org",
			}),
		).rejects.toMatchObject({ code: "NOT_FOUND" });
		const discovered = await teams.discoverTeams(outsider.ctx);
		expect(discovered.some((item) => item.id === teamId)).toBe(false);
	});

	it("deletes a team and its channels for owners only", async () => {
		const disposable = await teams.createTeam(owner.ctx, {
			name: `Disposable ${suffix}`,
		});
		await teams.deleteTeam(owner.ctx, disposable.id);
		await expect(
			teams.getTeam(owner.ctx, disposable.id),
		).rejects.toMatchObject({ code: "NOT_FOUND" });
	});
});
