import {
	AddressBookIcon,
	BellIcon,
	BookmarkSimpleIcon,
	CalendarBlankIcon,
	ChatCircleDotsIcon,
	FolderIcon,
	GearSixIcon,
	PhoneIcon,
	SquaresFourIcon,
	UsersThreeIcon,
	VideoCameraIcon,
} from "@phosphor-icons/react";
import type { Icon } from "@phosphor-icons/react";

export interface MeetNavItem {
	key: string;
	/** Visible label and accessible name. */
	label: string;
	/** Short label under the rail icon, like the Teams app bar. */
	railLabel?: string;
	/** Route of the section in the Pages Router. */
	href: string;
	icon: Icon;
}

/** Main sections shown in the permanent application rail. */
export const MEET_PRIMARY_NAV: MeetNavItem[] = [
	{
		key: "activity",
		label: "Activity",
		href: "/meet/activity",
		icon: BellIcon,
	},
	{
		key: "conversations",
		label: "Conversations",
		railLabel: "Chat",
		href: "/meet",
		icon: ChatCircleDotsIcon,
	},
	{
		key: "teams",
		label: "Teams",
		href: "/meet/teams",
		icon: UsersThreeIcon,
	},
	{
		key: "calendar",
		label: "Calendar",
		href: "/meet/calendar",
		icon: CalendarBlankIcon,
	},
	{
		key: "calls",
		label: "Calls",
		href: "/meet/calls",
		icon: PhoneIcon,
	},
	{
		key: "meetings",
		label: "Meetings",
		href: "/meet/meetings",
		icon: VideoCameraIcon,
	},
	{
		key: "contacts",
		label: "Contacts",
		href: "/meet/contacts",
		icon: AddressBookIcon,
	},
	{
		key: "files",
		label: "Files",
		href: "/meet/files",
		icon: FolderIcon,
	},
	{
		key: "saved",
		label: "Saved",
		href: "/meet/saved",
		icon: BookmarkSimpleIcon,
	},
	{
		key: "apps",
		label: "Apps",
		href: "/meet/apps",
		icon: SquaresFourIcon,
	},
];

/** Utility sections kept apart at the bottom of the rail. */
export const MEET_SECONDARY_NAV: MeetNavItem[] = [
	{
		key: "settings",
		label: "Settings",
		href: "/meet/settings",
		icon: GearSixIcon,
	},
];

export const MEET_NAV_ITEMS: MeetNavItem[] = [
	...MEET_PRIMARY_NAV,
	...MEET_SECONDARY_NAV,
];

/** Removes the query string and hash from `asPath`. */
export function meetPathname(asPath: string): string {
	const withoutQuery = asPath.split(/[?#]/, 1)[0] ?? "/meet";
	const trimmed = withoutQuery.replace(/\/+$/, "");
	return trimmed.length > 0 ? trimmed : "/meet";
}

/** A section matches its own route and every nested route. */
function matchesSection(pathname: string, href: string): boolean {
	return pathname === href || pathname.startsWith(`${href}/`);
}

/** The static section a path belongs to, or null for a conversation route. */
export function getMeetSection(pathname: string): MeetNavItem | null {
	return (
		MEET_NAV_ITEMS.find(
			(item) => item.href !== "/meet" && matchesSection(pathname, item.href),
		) ?? null
	);
}

/** Whether a rail entry is active for the current path. */
export function isMeetNavActive(pathname: string, item: MeetNavItem): boolean {
	if (item.href === "/meet") {
		if (pathname === "/meet") return true;
		// `/meet/<chatId>` is the conversation route. Exclude every known section.
		return getMeetSection(pathname) === null;
	}
	return matchesSection(pathname, item.href);
}
