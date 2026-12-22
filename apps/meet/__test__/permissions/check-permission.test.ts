import { beforeEach, describe, expect, it, vi } from "vitest";

const mockMemberData = (role: string, overrides: Record<string, unknown> = {}) => ({
	id: "member-1",
	role,
	userId: "user-1",
	organizationId: "org-1",
	createdAt: new Date(),
	teamId: null,
	isDefault: false,
	user: { id: "user-1", email: "test@test.com" },
	...overrides,
});

let memberToReturn: ReturnType<typeof mockMemberData> =
	mockMemberData("member");

vi.mock("@aether-meet/server/db", () => ({
	db: {
		query: {
			member: {
				findFirst: vi.fn(() => Promise.resolve(memberToReturn)),
				findMany: vi.fn(() => Promise.resolve([])),
			},
			organizationRole: {
				findFirst: vi.fn(),
				findMany: vi.fn(() => Promise.resolve([])),
			},
		},
	},
}));

const { checkPermission } = await import("@aether-meet/server/services/permission");

const ctx = {
	user: { id: "user-1" },
	session: { activeOrganizationId: "org-1" },
};

beforeEach(() => {
	vi.clearAllMocks();
});

describe("owner and admin have full access to domain resources", () => {
	it("owner is granted organization.update", async () => {
		memberToReturn = mockMemberData("owner");
		await expect(
			checkPermission(ctx, { organization: ["update"] }),
		).resolves.toBeUndefined();
	});

	it("admin is granted auditLog.read", async () => {
		memberToReturn = mockMemberData("admin");
		await expect(
			checkPermission(ctx, { auditLog: ["read"] }),
		).resolves.toBeUndefined();
	});

	it("owner is granted multiple permissions at once", async () => {
		memberToReturn = mockMemberData("owner");
		await expect(
			checkPermission(ctx, {
				organization: ["update"],
				member: ["create"],
				invitation: ["create"],
			}),
		).resolves.toBeUndefined();
	});
});

describe("member permissions are limited to static member role", () => {
	it("member is denied organization.update", async () => {
		memberToReturn = mockMemberData("member");
		await expect(
			checkPermission(ctx, { organization: ["update"] }),
		).rejects.toThrow();
	});

	it("member is denied auditLog.read", async () => {
		memberToReturn = mockMemberData("member");
		await expect(
			checkPermission(ctx, { auditLog: ["read"] }),
		).rejects.toThrow();
	});

	it("member is denied member.create", async () => {
		memberToReturn = mockMemberData("member");
		await expect(
			checkPermission(ctx, { member: ["create"] }),
		).rejects.toThrow();
	});

	it("member is denied invitation.create", async () => {
		memberToReturn = mockMemberData("member");
		await expect(
			checkPermission(ctx, { invitation: ["create"] }),
		).rejects.toThrow();
	});

	it("member can read notification and objectStorage", async () => {
		memberToReturn = mockMemberData("member");
		await expect(
			checkPermission(ctx, {
				notification: ["read"],
				objectStorage: ["read"],
			}),
		).resolves.toBeUndefined();
	});
});

describe("unknown resources are denied by default", () => {
	it("member is denied removed hosting resources", async () => {
		memberToReturn = mockMemberData("member");
		for (const permission of [
			{ server: ["read"] },
			{ deployment: ["read"] },
			{ docker: ["read"] },
			{ destination: ["read"] },
			{ gitProviders: ["create"] },
		] as const) {
			await expect(
				checkPermission(ctx, permission as never),
			).rejects.toThrow();
		}
	});

	it("owner is also denied unknown resources", async () => {
		memberToReturn = mockMemberData("owner");
		await expect(
			checkPermission(ctx, { server: ["read"] } as never),
		).rejects.toThrow();
	});
});
