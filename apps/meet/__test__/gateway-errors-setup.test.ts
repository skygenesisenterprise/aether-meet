import {
	buildGatewayErrorsEnv,
	getGatewayErrorsImage,
} from "@aether-meet/server";
import { describe, expect, test } from "vitest";

const dockerWithImage = (image: string) =>
	({
		getContainer: () => ({
			inspect: async () => ({ Config: { Image: image } }),
		}),
	}) as unknown as Parameters<typeof getGatewayErrorsImage>[0];

describe("buildGatewayErrorsEnv", () => {
	test("passes the validated page configuration to the sidecar", () => {
		const env = buildGatewayErrorsEnv({
			AETHER_MEET_GATEWAY_BRAND_NAME: "Acme",
			AETHER_MEET_GATEWAY_DOCS_URL: "https://docs.example.com",
			AETHER_MEET_GATEWAY_STATUS_URL: "https://status.example.com",
			AETHER_MEET_GATEWAY_SUPPORT_URL: "javascript:alert(1)",
			AETHER_MEET_GATEWAY_LOCALE: "fr",
			IS_CLOUD: "true",
		});

		expect(env).toContain("AETHER_MEET_GATEWAY_BRAND_NAME=Acme");
		expect(env).toContain(
			"AETHER_MEET_GATEWAY_DOCS_URL=https://docs.example.com/",
		);
		expect(env).toContain(
			"AETHER_MEET_GATEWAY_STATUS_URL=https://status.example.com/",
		);
		expect(env).toContain("AETHER_MEET_GATEWAY_LOCALE=fr");
		expect(env).toContain("AETHER_MEET_GATEWAY_PORT=8080");
		expect(env).toContain("IS_CLOUD=true");
		expect(env.some((value) => value.startsWith("AETHER_MEET_GATEWAY_SUPPORT_URL="))).toBe(
			false,
		);
	});

	test("uses safe defaults when no overrides are present", () => {
		const env = buildGatewayErrorsEnv({});
		expect(env).toContain("AETHER_MEET_GATEWAY_BRAND_NAME=Aether Meet");
		expect(env).toContain("AETHER_MEET_GATEWAY_LOCALE=en");
		expect(env).toContain("IS_CLOUD=false");
	});
});

describe("getGatewayErrorsImage", () => {
	test("prefers the explicit sidecar image", async () => {
		const image = await getGatewayErrorsImage(
			dockerWithImage("ignored:latest"),
			undefined,
			{ AETHER_MEET_GATEWAY_ERRORS_IMAGE: "node:24-alpine" },
		);
		expect(image).toBe("node:24-alpine");
	});

	test("reuses the running control-plane image", async () => {
		const image = await getGatewayErrorsImage(
			dockerWithImage("aether-meet:local"),
			undefined,
			{},
		);
		expect(image).toBe("aether-meet:local");
	});

	test("builds the image from AETHER_MEET_IMAGE and AETHER_MEET_VERSION", async () => {
		const image = await getGatewayErrorsImage(
			dockerWithImage("aether-meet:local"),
			"server-1",
			{
				AETHER_MEET_IMAGE: "ghcr.io/example/aether-meet",
				AETHER_MEET_VERSION: "v1.2.3",
			},
		);
		expect(image).toBe("ghcr.io/example/aether-meet:v1.2.3");
	});

	test("does not append a tag to an image that already has one", async () => {
		const image = await getGatewayErrorsImage(
			dockerWithImage("aether-meet:local"),
			"server-1",
			{ AETHER_MEET_IMAGE: "ghcr.io/example/aether-meet:canary" },
		);
		expect(image).toBe("ghcr.io/example/aether-meet:canary");
	});
});
