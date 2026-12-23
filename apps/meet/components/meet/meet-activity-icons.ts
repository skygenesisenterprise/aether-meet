import type {
	ActivityCategory,
	ActivityFilter,
} from "@aether-meet/server/activity";
import type { Icon } from "@phosphor-icons/react";
import {
	AtIcon,
	BellIcon,
	BellRingingIcon,
	ChatCircleDotsIcon,
	MegaphoneIcon,
	PhoneIcon,
	SmileyIcon,
	SparkleIcon,
	UserPlusIcon,
	UsersThreeIcon,
	VideoCameraIcon,
} from "@phosphor-icons/react";
import type { RouterOutputs } from "@/utils/api";

type ActivityItem = RouterOutputs["activity"]["list"]["items"][number];

const FILTER_ICONS: Partial<Record<ActivityFilter, Icon>> = {
	all: BellIcon,
	unread: BellRingingIcon,
	mentions: AtIcon,
	replies: ChatCircleDotsIcon,
	reactions: SmileyIcon,
	teams: UsersThreeIcon,
	invitations: UserPlusIcon,
	meetings: VideoCameraIcon,
	calls: PhoneIcon,
	copilot: SparkleIcon,
};

const CATEGORY_ICONS: Record<ActivityCategory, Icon> = {
	chat: ChatCircleDotsIcon,
	teams: UsersThreeIcon,
	channels: MegaphoneIcon,
	meetings: VideoCameraIcon,
	calls: PhoneIcon,
	contacts: UsersThreeIcon,
	copilot: SparkleIcon,
};

export function iconForActivityFilter(filter: ActivityFilter): Icon {
	return FILTER_ICONS[filter] ?? BellIcon;
}

/** Small icon overlaid on the actor avatar to identify the event shape. */
export function iconForActivity(item: ActivityItem): Icon {
	if (item.eventType.includes("mentioned")) return AtIcon;
	if (item.eventType.includes("replied")) return ChatCircleDotsIcon;
	if (item.eventType.includes("reacted")) return SmileyIcon;
	if (item.eventType.includes("invited")) return UserPlusIcon;
	return CATEGORY_ICONS[item.category] ?? ChatCircleDotsIcon;
}
