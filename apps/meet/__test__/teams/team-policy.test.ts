import { describe, expect, it } from "vitest";
import {
	canAccessChannel,
	canAssignTeamRole,
	canDeleteTeam,
	canManageTeam,
	canRemoveTeamMember,
	parseMentions,
} from "@aether-meet/server/services/team-policy";

describe("team role policy", () => {
	it("allows owners to manage and delete teams, co-owners to manage only", () => {
		expect(canManageTeam("owner")).toBe(true);
		expect(canDeleteTeam("owner")).toBe(true);
		expect(canManageTeam("co-owner")).toBe(true);
		expect(canDeleteTeam("co-owner")).toBe(false);
		expect(canManageTeam("member")).toBe(false);
		expect(canManageTeam("guest")).toBe(false);
	});

	it("protects the last owner from demotion", () => {
		expect(
			canAssignTeamRole({
				actorRole: "owner",
				targetRole: "owner",
				nextRole: "member",
				ownerCount: 1,
			}).allowed,
		).toBe(false);
		expect(
			canAssignTeamRole({
				actorRole: "owner",
				targetRole: "owner",
				nextRole: "member",
				ownerCount: 2,
			}).allowed,
		).toBe(true);
	});

	it("prevents co-owners from managing owners and co-owners", () => {
		expect(
			canAssignTeamRole({
				actorRole: "co-owner",
				targetRole: "owner",
				nextRole: "member",
				ownerCount: 2,
			}).allowed,
		).toBe(false);
		expect(
			canAssignTeamRole({
				actorRole: "co-owner",
				targetRole: "member",
				nextRole: "co-owner",
				ownerCount: 2,
			}).allowed,
		).toBe(false);
		expect(
			canAssignTeamRole({
				actorRole: "co-owner",
				targetRole: "member",
				nextRole: "member",
				ownerCount: 2,
			}).allowed,
		).toBe(true);
	});

	it("keeps guest access unavailable and members read-only for roles", () => {
		expect(
			canAssignTeamRole({
				actorRole: "owner",
				targetRole: "member",
				nextRole: "guest",
				ownerCount: 1,
			}).allowed,
		).toBe(false);
		expect(
			canAssignTeamRole({
				actorRole: "member",
				targetRole: "member",
				nextRole: "member",
				ownerCount: 1,
			}).allowed,
		).toBe(false);
	});

	it("protects the last owner from removal and restricts co-owner removals", () => {
		expect(
			canRemoveTeamMember({
				actorRole: "owner",
				targetRole: "owner",
				ownerCount: 1,
			}).allowed,
		).toBe(false);
		expect(
			canRemoveTeamMember({
				actorRole: "co-owner",
				targetRole: "co-owner",
				ownerCount: 2,
			}).allowed,
		).toBe(false);
		expect(
			canRemoveTeamMember({
				actorRole: "co-owner",
				targetRole: "member",
				ownerCount: 2,
			}).allowed,
		).toBe(true);
		expect(
			canRemoveTeamMember({
				actorRole: "member",
				targetRole: "member",
				ownerCount: 1,
			}).allowed,
		).toBe(false);
	});

	it("limits private/shared channels to explicit members or managers", () => {
		expect(
			canAccessChannel({
				teamRole: "member",
				channelType: "standard",
				isChannelMember: false,
			}),
		).toBe(true);
		expect(
			canAccessChannel({
				teamRole: "member",
				channelType: "private",
				isChannelMember: false,
			}),
		).toBe(false);
		expect(
			canAccessChannel({
				teamRole: "member",
				channelType: "private",
				isChannelMember: true,
			}),
		).toBe(true);
		expect(
			canAccessChannel({
				teamRole: "owner",
				channelType: "shared",
				isChannelMember: false,
			}),
		).toBe(true);
		expect(
			canAccessChannel({
				teamRole: null,
				channelType: "standard",
				isChannelMember: true,
			}),
		).toBe(false);
	});
});

describe("mention parsing", () => {
	const members = [
		{ id: "u1", firstName: "Ada", lastName: "Lovelace", email: "ada@example.com" },
		{ id: "u2", firstName: "Grace", lastName: "Hopper", email: "grace@example.com" },
	];

	it("matches team members by email, local part, first name or full name", () => {
		expect(
			parseMentions("@ada@example.com @grace @Ada @unknown", members),
		).toEqual(["u1", "u2"]);
	});

	it("never mentions users outside the team", () => {
		expect(parseMentions("@outsider@example.com hello", members)).toEqual([]);
	});
});
