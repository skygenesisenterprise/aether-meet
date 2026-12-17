import { addAetherMeetNetworkToRoot } from "@aether-meet/server";
import { describe, expect, it } from "vitest";

describe("addAetherMeetNetworkToRoot", () => {
	it("should create network object if networks is undefined", () => {
		const result = addAetherMeetNetworkToRoot(undefined);
		expect(result).toEqual({ "aether-meet-network": { external: true } });
	});

	it("should add network to an empty object", () => {
		const result = addAetherMeetNetworkToRoot({});
		expect(result).toEqual({ "aether-meet-network": { external: true } });
	});

	it("should not modify existing network configuration", () => {
		const existing = { "aether-meet-network": { external: false } };
		const result = addAetherMeetNetworkToRoot(existing);
		expect(result).toEqual({ "aether-meet-network": { external: true } });
	});

	it("should add network alongside existing networks", () => {
		const existing = { "other-network": { external: true } };
		const result = addAetherMeetNetworkToRoot(existing);
		expect(result).toEqual({
			"other-network": { external: true },
			"aether-meet-network": { external: true },
		});
	});
});
