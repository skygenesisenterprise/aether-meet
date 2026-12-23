import type { Icon } from "@phosphor-icons/react";
import {
	AddressBookIcon,
	BellIcon,
	BookmarkSimpleIcon,
	CalendarBlankIcon,
	ChatCircleDotsIcon,
	FolderIcon,
	GearSixIcon,
	PhoneIcon,
	SparkleIcon,
	SquaresFourIcon,
	UsersThreeIcon,
	VideoCameraIcon,
} from "@phosphor-icons/react";

export type MeetAppCategory =
	| "communication"
	| "productivity"
	| "intelligence"
	| "platform";

export interface MeetAppSidebarSection {
	key: string;
	label: string;
	href: string;
}

/**
 * Central description of an Aether Meet module. The application rail, the
 * Apps catalog and the contextual sidebars are generated from this registry
 * instead of hard-coded component lists.
 */
export interface MeetAppDefinition {
	id: string;
	name: string;
	/** Short label shown under the rail icon, like the Teams app bar. */
	railLabel: string;
	description: string;
	href: string;
	icon: Icon;
	category: MeetAppCategory;
	order: number;
	available: boolean;
	/** Permissions an organization must grant to enable the app. */
	requiredPermissions: string[];
	/** Notification source that drives the rail badge, when one exists. */
	notificationKey?: "activity" | "chat" | "teams";
	/** Shown on the primary rail by default; others live in the More menu. */
	defaultPrimary?: boolean;
	sidebarSections?: MeetAppSidebarSection[];
}

export const MEET_APP_CATEGORIES: readonly {
	id: MeetAppCategory;
	label: string;
}[] = [
	{ id: "communication", label: "Communication" },
	{ id: "productivity", label: "Productivity" },
	{ id: "intelligence", label: "Intelligence" },
	{ id: "platform", label: "Platform" },
];

export const MEET_APPS: readonly MeetAppDefinition[] = [
	{
		id: "activity",
		name: "Activity",
		railLabel: "Activity",
		description: "Mentions, replies and notifications across your workspace.",
		href: "/meet/activity",
		icon: BellIcon,
		category: "communication",
		order: 10,
		available: true,
		defaultPrimary: true,
		requiredPermissions: [],
		notificationKey: "activity",
		sidebarSections: [
			{ key: "all", label: "All activity", href: "/meet/activity" },
			{
				key: "unread",
				label: "Unread",
				href: "/meet/activity?filter=unread",
			},
		],
	},
	{
		id: "chat",
		name: "Conversations",
		railLabel: "Chats",
		description: "Direct and group conversations with rich messages.",
		href: "/meet",
		icon: ChatCircleDotsIcon,
		category: "communication",
		order: 20,
		available: true,
		defaultPrimary: true,
		requiredPermissions: [],
		notificationKey: "chat",
	},
	{
		id: "teams",
		name: "Teams",
		railLabel: "Teams",
		description: "Organize channels, posts and replies for your teams.",
		href: "/meet/teams",
		icon: UsersThreeIcon,
		category: "communication",
		order: 30,
		available: true,
		defaultPrimary: true,
		requiredPermissions: [],
		notificationKey: "teams",
	},
	{
		id: "calendar",
		name: "Calendar",
		railLabel: "Calendar",
		description: "Schedule events and manage your calendar.",
		href: "/meet/calendar",
		icon: CalendarBlankIcon,
		category: "communication",
		order: 40,
		available: true,
		defaultPrimary: true,
		requiredPermissions: [],
		sidebarSections: [{ key: "my", label: "My calendar", href: "/meet/calendar" }],
	},
	{
		id: "calls",
		name: "Calls",
		railLabel: "Calls",
		description: "Call history and call controls.",
		href: "/meet/calls",
		icon: PhoneIcon,
		category: "communication",
		order: 50,
		available: true,
		defaultPrimary: true,
		requiredPermissions: [],
		sidebarSections: [{ key: "all", label: "All calls", href: "/meet/calls" }],
	},
	{
		id: "meetings",
		name: "Meetings",
		railLabel: "Meetings",
		description: "Plan and join online meetings.",
		href: "/meet/meetings",
		icon: VideoCameraIcon,
		category: "communication",
		order: 60,
		available: true,
		requiredPermissions: [],
		sidebarSections: [
			{ key: "all", label: "All meetings", href: "/meet/meetings" },
		],
	},
	{
		id: "contacts",
		name: "Contacts",
		railLabel: "Contacts",
		description: "People in your organization and their profiles.",
		href: "/meet/contacts",
		icon: AddressBookIcon,
		category: "productivity",
		order: 70,
		available: true,
		requiredPermissions: [],
		sidebarSections: [
			{ key: "all", label: "All contacts", href: "/meet/contacts" },
		],
	},
	{
		id: "files",
		name: "Files",
		railLabel: "Files",
		description: "Shared files and documents from your workspace.",
		href: "/meet/files",
		icon: FolderIcon,
		category: "productivity",
		order: 80,
		available: true,
		defaultPrimary: true,
		requiredPermissions: [],
		sidebarSections: [{ key: "all", label: "All files", href: "/meet/files" }],
	},
	{
		id: "saved",
		name: "Saved",
		railLabel: "Saved",
		description: "Messages you saved to read again later.",
		href: "/meet/saved",
		icon: BookmarkSimpleIcon,
		category: "productivity",
		order: 90,
		available: true,
		requiredPermissions: [],
		sidebarSections: [
			{ key: "saved", label: "Saved messages", href: "/meet/saved" },
		],
	},
	{
		id: "copilot",
		name: "Copilot",
		railLabel: "Copilot",
		description: "Conversational assistance for your workspace.",
		href: "/meet/copilot",
		icon: SparkleIcon,
		category: "intelligence",
		order: 100,
		available: true,
		requiredPermissions: [],
		sidebarSections: [{ key: "copilot", label: "Copilot", href: "/meet/copilot" }],
	},
	{
		id: "apps",
		name: "Apps",
		railLabel: "Apps",
		description: "Discover the available Aether Meet modules and integrations.",
		href: "/meet/apps",
		icon: SquaresFourIcon,
		category: "platform",
		order: 110,
		available: true,
		requiredPermissions: [],
		sidebarSections: [{ key: "catalog", label: "App catalog", href: "/meet/apps" }],
	},
	{
		id: "settings",
		name: "Settings",
		railLabel: "Settings",
		description: "Workspace and account settings.",
		href: "/meet/settings",
		icon: GearSixIcon,
		category: "platform",
		order: 200,
		available: true,
		requiredPermissions: [],
		sidebarSections: [
			{ key: "settings", label: "Workspace settings", href: "/meet/settings" },
		],
	},
];

export interface NavigationPolicyEntry {
	appId: string;
	enabled: boolean;
	forced: boolean;
}

export interface NavigationPreferences {
	order: string[];
	pinned: string[];
	hidden: string[];
}

export interface ResolvedAppNavigation {
	/** Apps the account is allowed to see (before personal hiding). */
	allowed: MeetAppDefinition[];
	/** Visible apps in display order, with user pinned state. */
	visible: Array<{ app: MeetAppDefinition; pinned: boolean; forced: boolean }>;
	/** Apps shown directly on the primary rail (Settings excluded). */
	primary: Array<{ app: MeetAppDefinition; pinned: boolean; forced: boolean }>;
	/** Apps reachable from the More menu (Settings excluded). */
	more: Array<{ app: MeetAppDefinition; pinned: boolean; forced: boolean }>;
	/** Apps disabled by the organization policy. */
	disabledByOrg: Set<string>;
	/** Apps the organization requires every member to keep. */
	forced: Set<string>;
	/** Personal hiding, excluding apps that the organization forces. */
	hiddenByUser: Set<string>;
}

/** Initial primary rail apps. Settings never belongs to the rail list. */
export const DEFAULT_PRIMARY_APP_IDS: readonly string[] = MEET_APPS.filter(
	(app) => app.defaultPrimary,
).map((app) => app.id);

export function getMeetApp(id: string): MeetAppDefinition | null {
	return MEET_APPS.find((app) => app.id === id) ?? null;
}

export function sortAppsByOrder(
	apps: readonly MeetAppDefinition[],
	order: readonly string[],
): MeetAppDefinition[] {
	const index = new Map(order.map((id, position) => [id, position]));
	return [...apps].sort((a, b) => {
		const aIndex = index.get(a.id);
		const bIndex = index.get(b.id);
		if (aIndex !== undefined && bIndex !== undefined) return aIndex - bIndex;
		if (aIndex !== undefined) return -1;
		if (bIndex !== undefined) return 1;
		return a.order - b.order;
	});
}

/**
 * Applies organization policy on top of user preferences. The server
 * validates and persists both, and this helper mirrors the same rules so the
 * UI never shows an app the server would reject.
 */
export function resolveAppNavigation(
	preferences: NavigationPreferences,
	policies: readonly NavigationPolicyEntry[],
): ResolvedAppNavigation {
	const policyById = new Map(policies.map((entry) => [entry.appId, entry]));
	const disabledByOrg = new Set<string>();
	const forced = new Set<string>();

	for (const app of MEET_APPS) {
		const policy = policyById.get(app.id);
		if (!policy) continue;
		if (policy.forced) {
			forced.add(app.id);
		} else if (!policy.enabled) {
			disabledByOrg.add(app.id);
		}
	}

	const allowed = MEET_APPS.filter(
		(app) => app.available && !disabledByOrg.has(app.id),
	);

	const hiddenByUser = new Set(
		preferences.hidden.filter((id) => !forced.has(id)),
	);

	const visibleBase = allowed.filter(
		(app) => forced.has(app.id) || !hiddenByUser.has(app.id),
	);

	// A saved preference always stores the full order, so an empty order means
	// the account never customized navigation: use the default primary rail.
	const hasSavedPreferences =
		preferences.order.length > 0 ||
		preferences.pinned.length > 0 ||
		preferences.hidden.length > 0;
	const pinnedIds = new Set(
		hasSavedPreferences ? preferences.pinned : DEFAULT_PRIMARY_APP_IDS,
	);

	const orderIndex = new Map(
		preferences.order.map((id, position) => [id, position]),
	);
	const sortByOrder = (apps: MeetAppDefinition[]) =>
		[...apps].sort((a, b) => {
			const aIndex = orderIndex.get(a.id);
			const bIndex = orderIndex.get(b.id);
			if (aIndex !== undefined && bIndex !== undefined) {
				return aIndex - bIndex;
			}
			if (aIndex !== undefined) return -1;
			if (bIndex !== undefined) return 1;
			return a.order - b.order;
		});

	const railApps = visibleBase.filter((app) => app.id !== "settings");
	// Forced apps stay in the primary rail so organization policy wins.
	const primaryApps = sortByOrder(
		railApps.filter((app) => pinnedIds.has(app.id) || forced.has(app.id)),
	);
	const moreApps = sortByOrder(
		railApps.filter((app) => !pinnedIds.has(app.id) && !forced.has(app.id)),
	);

	const toEntry = (app: MeetAppDefinition, pinned: boolean) => ({
		app,
		pinned,
		forced: forced.has(app.id),
	});

	const primary = primaryApps.map((app) =>
		toEntry(app, pinnedIds.has(app.id) || forced.has(app.id)),
	);
	const more = moreApps.map((app) => toEntry(app, false));
	const visible = [...primary, ...more];

	return {
		allowed,
		visible,
		primary,
		more,
		disabledByOrg,
		forced,
		hiddenByUser,
	};
}
