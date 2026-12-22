import { Button, Text, useSidebar } from "@aether-meet/react";
import { SidebarSimpleIcon } from "@phosphor-icons/react";
import * as React from "react";
import {
	MeetConversationHome,
	type MeetHomeState,
} from "./meet-conversation-home";

export type { MeetHomeState };

/** Top bar of a workspace pane, like the Teams content header. */
export function MeetPaneHeader({
	title,
	subtitle,
	icon,
	children,
}: {
	title: string;
	subtitle?: string;
	icon?: React.ReactNode;
	children?: React.ReactNode;
}) {
	return (
		<div className="flex h-12 shrink-0 items-center gap-2 border-b border-aether-line bg-aether-base px-4">
			{icon}
			<Text
				variant="heading"
				as="h1"
				DANGEROUS_className="truncate text-sm font-semibold"
			>
				{title}
			</Text>
			{subtitle && (
				<Text
					variant="secondary"
					size="xs"
					as="span"
					DANGEROUS_className="hidden truncate sm:inline"
				>
					{subtitle}
				</Text>
			)}
			{children && (
				<div className="ml-auto flex shrink-0 items-center gap-1">
					{children}
				</div>
			)}
		</div>
	);
}

/** Main content surface of the application shell. */
export function MeetWorkspace({ children }: { children: React.ReactNode }) {
	const { isMobile, openMobile, toggleSidebar } = useSidebar();

	return (
		<main
			id="meet-main"
			tabIndex={-1}
			className="flex min-h-0 min-w-0 flex-1 flex-col bg-aether-canvas text-aether-default outline-none"
		>
			{isMobile && (
				<div className="flex h-12 shrink-0 items-center gap-2 border-b border-aether-line bg-aether-base px-2">
					<Button
						variant="ghost"
						shape="square"
						size="sm"
						icon={SidebarSimpleIcon}
						aria-label={
							openMobile ? "Close navigation" : "Open navigation"
						}
						onClick={toggleSidebar}
					/>
					<Text variant="secondary" size="sm" as="span">
						Navigation
					</Text>
				</div>
			)}
			<div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
				{children}
			</div>
		</main>
	);
}

/**
 * Workspace neutral state shown on /meet when no conversation is selected.
 * Kept as a thin adapter for the existing page API.
 */
export function MeetHome({ state = "first-use" }: { state?: MeetHomeState }) {
	return <MeetConversationHome state={state} />;
}
