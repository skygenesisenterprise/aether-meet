import type { Icon } from "@phosphor-icons/react";
import {
	BellIcon,
	ChatCircleDotsIcon,
	ClockCounterClockwiseIcon,
	EyeIcon,
	GearSixIcon,
	LaptopIcon,
	PaletteIcon,
	SparkleIcon,
	UserIcon,
	VideoCameraIcon,
	WheelchairIcon,
} from "@phosphor-icons/react";

export const PERSONAL_SETTINGS_SECTIONS = [
	"general",
	"profile",
	"appearance",
	"notifications",
	"privacy",
	"devices",
	"sessions",
	"chat",
	"calls",
	"copilot",
	"accessibility",
] as const;

export type PersonalSettingsSectionId =
	(typeof PERSONAL_SETTINGS_SECTIONS)[number];

export interface PersonalSettingsNavItem {
	id: PersonalSettingsSectionId;
	title: string;
	icon: Icon;
}

export interface PersonalSettingsNavGroup {
	key: string;
	label: string;
	items: PersonalSettingsNavItem[];
}

/** Teams-style grouping of personal settings. Order follows the product spec. */
export const PERSONAL_SETTINGS_GROUPS: readonly PersonalSettingsNavGroup[] = [
	{
		key: "account",
		label: "Account",
		items: [
			{ id: "general", title: "General", icon: GearSixIcon },
			{ id: "profile", title: "Profile", icon: UserIcon },
		],
	},
	{
		key: "personal",
		label: "Personal",
		items: [
			{ id: "appearance", title: "Appearance", icon: PaletteIcon },
			{ id: "notifications", title: "Notifications", icon: BellIcon },
			{ id: "privacy", title: "Privacy", icon: EyeIcon },
		],
	},
	{
		key: "devices",
		label: "Devices",
		items: [
			{ id: "devices", title: "Devices", icon: LaptopIcon },
			{ id: "sessions", title: "Sessions", icon: ClockCounterClockwiseIcon },
		],
	},
	{
		key: "communication",
		label: "Communication",
		items: [
			{ id: "chat", title: "Chat and messaging", icon: ChatCircleDotsIcon },
			{ id: "calls", title: "Calls and meetings", icon: VideoCameraIcon },
		],
	},
	{
		key: "ai",
		label: "AI",
		items: [{ id: "copilot", title: "Copilot", icon: SparkleIcon }],
	},
	{
		key: "accessibility",
		label: "Accessibility",
		items: [
			{ id: "accessibility", title: "Accessibility", icon: WheelchairIcon },
		],
	},
] as const;

export const PERSONAL_SETTINGS_ITEMS: PersonalSettingsNavItem[] =
	PERSONAL_SETTINGS_GROUPS.flatMap((group) => group.items);

export function resolvePersonalSettingsSection(
	value: string | string[] | undefined,
): PersonalSettingsSectionId {
	const raw = Array.isArray(value) ? value[0] : value;
	return PERSONAL_SETTINGS_SECTIONS.find((id) => id === raw) ?? "general";
}

export function findPersonalSettingsItem(
	id: PersonalSettingsSectionId,
): PersonalSettingsNavItem {
	return (
		PERSONAL_SETTINGS_ITEMS.find((item) => item.id === id) ??
		PERSONAL_SETTINGS_ITEMS[0]!
	);
}
