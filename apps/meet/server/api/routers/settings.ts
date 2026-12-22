import { getConfiguredProduct, IS_CLOUD } from "@aether-meet/server";
import { db } from "@aether-meet/server/db";
import { generateOpenApiDocument } from "@aether-meet/trpc-openapi";
import { sql } from "drizzle-orm";
import packageInfo from "../../../package.json";
import { appRouter } from "../root";
import { createTRPCRouter, protectedProcedure, publicProcedure } from "../trpc";

const INSTANCE_PRODUCT = getConfiguredProduct();

export const settingsRouter = createTRPCRouter({
	isCloud: publicProcedure.query(() => IS_CLOUD),

	getProduct: publicProcedure.query(() => INSTANCE_PRODUCT),

	health: publicProcedure.query(async () => {
		await db.execute(sql`SELECT 1`);
		return { status: "ok" };
	}),

	getOpenApiDocument: protectedProcedure.query(
		async ({ ctx }): Promise<unknown> => {
			const protocol = ctx.req.headers["x-forwarded-proto"];
			const url = `${protocol}://${ctx.req.headers.host}/api`;
			const openApiDocument = generateOpenApiDocument(appRouter, {
				title: "Aether Meet API",
				version: packageInfo.version,
				baseUrl: url,
				docsUrl: `${url}/settings.getOpenApiDocument`,
				tags: [
					"organization",
					"onboarding",
					"user",
					"notification",
					"objectStorage",
					"sso",
					"scim",
					"whitelabeling",
					"customRole",
					"auditLog",
					"settings",
				],
			});

			openApiDocument.info = {
				title: "Aether Meet API",
				description: "Aether Meet collaboration backend API",
				version: packageInfo.version,
			};

			openApiDocument.components = {
				...openApiDocument.components,
				securitySchemes: {
					apiKey: {
						type: "apiKey",
						in: "header",
						name: "x-api-key",
						description: "API key authentication",
					},
				},
			};

			openApiDocument.security = [{ apiKey: [] }];
			return openApiDocument;
		},
	),
});
