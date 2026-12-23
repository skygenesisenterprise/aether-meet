import { describe, expect, it } from "vitest";
import {
	formatRelativeActivityTime,
	getActivityDateGroup,
	groupActivitiesByDate,
} from "@/components/meet/meet-activity-utils";
import {
	getActivityEventTypesForFilter,
	getAvailableActivityFilters,
} from "@aether-meet/server/activity/event.registry";

const NOW = new Date(2026, 11, 23, 12, 0, 0);

function item(id: string, date: Date) {
	return { id, createdAt: date };
}

describe("activity timeline grouping", () => {
	it("buckets timestamps into Today, Yesterday, This week and Earlier", () => {
		expect(
			getActivityDateGroup(new Date(2026, 11, 23, 9, 0, 0), NOW),
		).toBe("today");
		expect(
			getActivityDateGroup(new Date(2026, 11, 22, 23, 59, 0), NOW),
		).toBe("yesterday");
		expect(
			getActivityDateGroup(new Date(2026, 11, 18, 10, 0, 0), NOW),
		).toBe("this_week");
		expect(
			getActivityDateGroup(new Date(2026, 11, 1, 10, 0, 0), NOW),
		).toBe("earlier");
	});

	it("keeps group order and skips empty groups", () => {
		const groups = groupActivitiesByDate(
			[
				item("today", new Date(2026, 11, 23, 8, 0, 0)),
				item("earlier", new Date(2026, 10, 2, 8, 0, 0)),
				item("yesterday", new Date(2026, 11, 22, 8, 0, 0)),
				item("today-2", new Date(2026, 11, 23, 7, 0, 0)),
			],
			NOW,
		);
		expect(groups.map((group) => group.key)).toEqual([
			"today",
			"yesterday",
			"earlier",
		]);
		expect(groups[0]?.items.map((entry) => entry.id)).toEqual([
			"today",
			"today-2",
		]);
	});

	it("formats compact relative timestamps", () => {
		expect(
			formatRelativeActivityTime(new Date(2026, 11, 23, 11, 59, 30), NOW),
		).toBe("Just now");
		expect(
			formatRelativeActivityTime(new Date(2026, 11, 23, 11, 45, 0), NOW),
		).toBe("15m ago");
		expect(
			formatRelativeActivityTime(new Date(2026, 11, 23, 9, 0, 0), NOW),
		).toBe("3h ago");
		expect(
			formatRelativeActivityTime(new Date(2026, 11, 22, 9, 0, 0), NOW),
		).toBe("Yesterday");
	});
});

describe("activity filter availability", () => {
	it("only exposes filters backed by an available event source", () => {
		const ids = getAvailableActivityFilters().map((filter) => filter.id);
					expect(ids).toEqual([
			"all",
			"unread",
			"mentions",
			"replies",
			"reactions",
			"teams",
			"invitations",
		]);
		expect(ids).not.toContain("meetings");
		expect(ids).not.toContain("calls");
		expect(ids).not.toContain("copilot");
	});

	it("ignores unavailable event sources in specific filters", () => {
		const replyTypes = getActivityEventTypesForFilter("replies");
		expect(replyTypes).toContain("chat.message.replied");
		expect(replyTypes).toContain("channels.post.replied");
		expect(getActivityEventTypesForFilter("calls")).toEqual([]);
	});
});
