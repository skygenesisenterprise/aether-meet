import { db } from "@aether-meet/server/db";
import type { statements } from "@aether-meet/server/lib/access-control";
import { validateRequest } from "@aether-meet/server/lib/auth";
import { checkPermission } from "@aether-meet/server/services/permission";
import type { OpenApiMeta } from "@aether-meet/trpc-openapi";
import { initTRPC, TRPCError } from "@trpc/server";
import type { CreateNextContextOptions } from "@trpc/server/adapters/next";
import superjson from "superjson";
import { ZodError } from "zod";

type Resource = keyof typeof statements;
type ActionOf<R extends Resource> = (typeof statements)[R][number];

type ValidatedRequest = Awaited<ReturnType<typeof validateRequest>>;
interface AuthenticatedSession {
	id: string;
	userId: string;
	activeOrganizationId: string;
	impersonatedBy?: string | null;
}
interface AuthenticatedUser {
	id: string;
	email: string;
	role: string;
	ownerId: string;
}

interface CreateContextOptions {
	user: AuthenticatedUser | null;
	session: AuthenticatedSession | null;
	req: CreateNextContextOptions["req"];
	res: CreateNextContextOptions["res"];
}

const createInnerTRPCContext = (opts: CreateContextOptions) => ({
	session: opts.session,
	db,
	req: opts.req,
	res: opts.res,
	user: opts.user,
});

type TRPCContext = ReturnType<typeof createInnerTRPCContext>;

export const createTRPCContext = async (opts: CreateNextContextOptions) => {
	const { req, res } = opts;
	const validated = await validateRequest(req);
	const sessionRecord = validated.session as unknown as
		| Record<string, unknown>
		| null;
	const userRecord = validated.user as unknown as Record<string, unknown> | null;

	return createInnerTRPCContext({
		req,
		res,
		session: sessionRecord
			? {
					id: typeof sessionRecord.id === "string" ? sessionRecord.id : "",
					userId:
						typeof sessionRecord.userId === "string"
							? sessionRecord.userId
							: "",
					activeOrganizationId:
						typeof sessionRecord.activeOrganizationId === "string"
							? sessionRecord.activeOrganizationId
							: "",
					impersonatedBy:
						typeof sessionRecord.impersonatedBy === "string"
							? sessionRecord.impersonatedBy
							: null,
				}
			: null,
		user: userRecord
			? {
					id: typeof userRecord.id === "string" ? userRecord.id : "",
					email: typeof userRecord.email === "string" ? userRecord.email : "",
					role: typeof userRecord.role === "string" ? userRecord.role : "member",
					ownerId:
						typeof userRecord.ownerId === "string" ? userRecord.ownerId : "",
				}
			: null,
	});
};

const t = initTRPC
	.meta<OpenApiMeta>()
	.context<TRPCContext>()
	.create({
		transformer: superjson,
		errorFormatter({ shape, error }) {
			return {
				...shape,
				data: {
					...shape.data,
					zodError:
						error.cause instanceof ZodError ? error.cause.flatten() : null,
				},
			};
		},
	});

export const createTRPCRouter = t.router;
export const publicProcedure = t.procedure;

export const protectedProcedure = t.procedure.use(({ ctx, next }) => {
	if (!ctx.session || !ctx.user) {
		throw new TRPCError({ code: "UNAUTHORIZED" });
	}
	return next({
		ctx: {
			session: ctx.session,
			user: ctx.user,
		},
	});
});

const requireAdmin = t.procedure.use(({ ctx, next }) => {
	if (
		!ctx.session ||
		!ctx.user ||
		(ctx.user.role !== "owner" && ctx.user.role !== "admin")
	) {
		throw new TRPCError({ code: "UNAUTHORIZED" });
	}
	return next({
		ctx: {
			session: ctx.session,
			user: ctx.user,
		},
	});
});

export const adminProcedure = requireAdmin;
export const cliProcedure = requireAdmin;

/**
 * Permission-checked procedure factory. Permissions come from the generic
 * Aether Meet statements; unknown resources are rejected at compile time and
 * denied at runtime.
 */
export const withPermission = <R extends Resource>(
	resource: R,
	action: ActionOf<R>,
) =>
	protectedProcedure.use(async ({ ctx, next }) => {
		await checkPermission(ctx, { [resource]: [action] });
		return next();
	});
