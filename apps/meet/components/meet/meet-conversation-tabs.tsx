import { cn } from "@aether-meet/react";
import Link from "next/link";
import { useRouter } from "next/router";
import * as React from "react";

export type MeetConversationTab =
	| "chat"
	| "files"
	| "organization"
	| "activity";

export const CONVERSATION_TABS: readonly {
	id: MeetConversationTab;
	label: string;
}[] = [
	{ id: "chat", label: "Chat" },
	{ id: "files", label: "Files" },
	{ id: "organization", label: "Organization" },
	{ id: "activity", label: "Activity" },
];

/** Resolve the active tab from the URL. `chat` is the default. */
export function parseConversationTab(value: unknown): MeetConversationTab {
	if (
		value === "files" ||
		value === "organization" ||
		value === "activity"
	) {
		return value;
	}
	return "chat";
}

/** Active conversation tab derived from the URL query (`?tab=`). */
export function useConversationTab(): MeetConversationTab {
	const router = useRouter();
	return parseConversationTab(router.query.tab);
}

const TAB_CLASS =
	"flex h-full shrink-0 items-center border-b-2 px-2 text-[13px] whitespace-nowrap outline-none transition-colors focus-visible:ring-2 focus-visible:ring-aether-brand focus-visible:ring-inset";

function tabClass(active: boolean): string {
	return cn(
		TAB_CLASS,
		active
			? "border-aether-brand font-semibold text-aether-default"
			: "border-transparent font-medium text-aether-subtle hover:text-aether-default",
	);
}

/**
 * Teams-style contextual conversation tabs. The active tab lives in the URL
 * (`?tab=`) so it belongs to the selected conversation, survives reloads and
 * works with browser back and forward. No local tab state is kept.
 */
export function ConversationTabs() {
	const router = useRouter();
	const active = parseConversationTab(router.query.tab);
	const listRef = React.useRef<HTMLDivElement | null>(null);

	const onKeyDown = (
		event: React.KeyboardEvent<HTMLAnchorElement>,
		index: number,
	) => {
		const last = CONVERSATION_TABS.length - 1;
		let next = index;
		if (event.key === "ArrowRight") next = index === last ? 0 : index + 1;
		else if (event.key === "ArrowLeft") next = index === 0 ? last : index - 1;
		else if (event.key === "Home") next = 0;
		else if (event.key === "End") next = last;
		else return;

		event.preventDefault();
		const target = listRef.current?.querySelectorAll<HTMLAnchorElement>(
			'[role="tab"]',
		)[next];
		target?.focus();
		target?.click();
	};

	return (
		<div
			ref={listRef}
			role="tablist"
			aria-label="Conversation sections"
			className="flex h-full min-w-0 items-stretch gap-0.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
		>
			{CONVERSATION_TABS.map((tab, index) => {
				const selected = active === tab.id;
				return (
					<Link
						key={tab.id}
						role="tab"
						aria-selected={selected}
						tabIndex={selected ? 0 : -1}
						href={{
							pathname: router.pathname,
							query: { ...router.query, tab: tab.id },
						}}
						shallow
						scroll={false}
						onKeyDown={(event) => onKeyDown(event, index)}
						className={tabClass(selected)}
					>
						{tab.label}
					</Link>
				);
			})}
		</div>
	);
}
