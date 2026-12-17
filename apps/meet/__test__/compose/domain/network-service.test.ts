import { addAetherMeetNetworkToService } from "@aether-meet/server";
import { describe, expect, it } from "vitest";

describe("addAetherMeetNetworkToService", () => {
	it("should add network to an empty array", () => {
		const result = addAetherMeetNetworkToService([]);
		expect(result).toEqual(["aether-meet-network", "default"]);
	});

	it("should not add duplicate network to an array", () => {
		const result = addAetherMeetNetworkToService(["aether-meet-network"]);
		expect(result).toEqual(["aether-meet-network", "default"]);
	});

	it("should add network to an existing array with other networks", () => {
		const result = addAetherMeetNetworkToService(["other-network"]);
		expect(result).toEqual(["other-network", "aether-meet-network", "default"]);
	});

	it("should add network to an object if networks is an object", () => {
		const result = addAetherMeetNetworkToService({ "other-network": {} });
		expect(result).toEqual({
			"other-network": {},
			"aether-meet-network": {},
			default: {},
		});
	});

	it("should not duplicate default network when already present", () => {
		const result = addAetherMeetNetworkToService(["default", "aether-meet-network"]);
		expect(result).toEqual(["default", "aether-meet-network"]);
	});
});
