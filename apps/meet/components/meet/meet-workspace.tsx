import { Button, Text, useSidebar } from "@aether-meet/react";
import { NotePencilIcon, SidebarSimpleIcon } from "@phosphor-icons/react";
import * as React from "react";
import { MeetNewChatDialog } from "./meet-new-chat-dialog";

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

export type MeetHomeState = "first-use" | "no-selection";

const EMPTY_STATE_COPY: Record<
	MeetHomeState,
	{ title: string; description: string }
> = {
	"first-use": {
		title: "Great things start with a conversation.",
		description: "Connect with your colleagues and collaborate in one place.",
	},
	"no-selection": {
		title: "Select a conversation",
		description:
			"Choose a chat from the sidebar to read and reply, or start a new one.",
	},
};

/**
 * Original illustration for the workspace empty state: overlapping chat bubbles
 * with people and a typing indicator. Uses library color tokens so it follows
 * light and dark themes.
 */
function MeetEmptyIllustration({ className }: { className?: string }) {
	return (
		<svg
			viewBox="0 0 320 220"
			fill="none"
			xmlns="http://www.w3.org/2000/svg"
			aria-hidden="true"
			className={className}
		>
			{/* Soft brand backdrop */}
			<ellipse
				cx="160"
				cy="112"
				rx="132"
				ry="88"
				style={{ fill: "var(--color-aether-brand-subtle)" }}
				opacity="0.75"
			/>

			{/* Collaboration connection */}
			<path
				d="M82 176 C 116 202, 204 202, 238 176"
				style={{ stroke: "var(--color-aether-line)" }}
				strokeWidth="1.5"
				strokeLinecap="round"
				strokeDasharray="4 6"
			/>

			{/* Incoming message bubble */}
			<rect
				x="38"
				y="46"
				width="148"
				height="66"
				rx="14"
				style={{
					fill: "var(--color-aether-elevated)",
					stroke: "var(--color-aether-line)",
				}}
				strokeWidth="1.5"
			/>
			<rect
				x="54"
				y="62"
				width="56"
				height="8"
				rx="4"
				style={{ fill: "var(--color-aether-brand)" }}
			/>
			<rect
				x="54"
				y="78"
				width="112"
				height="6"
				rx="3"
				style={{ fill: "var(--color-aether-line)" }}
			/>
			<rect
				x="54"
				y="90"
				width="82"
				height="6"
				rx="3"
				style={{ fill: "var(--color-aether-line)" }}
			/>

			{/* Sender avatar */}
			<circle
				cx="58"
				cy="124"
				r="17"
				style={{
					fill: "var(--color-aether-brand)",
					stroke: "var(--color-aether-base)",
				}}
				strokeWidth="2.5"
			/>
			<circle
				cx="58"
				cy="119"
				r="5"
				style={{ fill: "var(--color-aether-white)" }}
			/>
			<path
				d="M49 133c1.8-4.2 5.1-6.2 9-6.2s7.2 2 9 6.2"
				style={{ stroke: "var(--color-aether-white)" }}
				strokeWidth="3"
				strokeLinecap="round"
			/>

			{/* Outgoing message bubble */}
			<rect
				x="144"
				y="96"
				width="140"
				height="66"
				rx="14"
				style={{ fill: "var(--color-aether-brand)" }}
			/>
			<rect
				x="160"
				y="112"
				width="64"
				height="8"
				rx="4"
				style={{ fill: "var(--color-aether-white)" }}
				opacity="0.92"
			/>
			<rect
				x="160"
				y="128"
				width="106"
				height="6"
				rx="3"
				style={{ fill: "var(--color-aether-white)" }}
				opacity="0.55"
			/>
			<rect
				x="160"
				y="140"
				width="78"
				height="6"
				rx="3"
				style={{ fill: "var(--color-aether-white)" }}
				opacity="0.55"
			/>

			{/* Typing indicator */}
			<rect
				x="86"
				y="146"
				width="58"
				height="28"
				rx="14"
				style={{
					fill: "var(--color-aether-elevated)",
					stroke: "var(--color-aether-line)",
				}}
				strokeWidth="1.5"
			/>
			<circle
				cx="102"
				cy="160"
				r="3"
				style={{ fill: "var(--color-aether-brand)" }}
			/>
			<circle
				cx="115"
				cy="160"
				r="3"
				style={{ fill: "var(--color-aether-brand)" }}
				opacity="0.65"
			/>
			<circle
				cx="128"
				cy="160"
				r="3"
				style={{ fill: "var(--color-aether-brand)" }}
				opacity="0.35"
			/>

			{/* Collaborator avatar */}
			<circle
				cx="246"
				cy="174"
				r="16"
				style={{
					fill: "var(--color-aether-elevated)",
					stroke: "var(--color-aether-line)",
				}}
				strokeWidth="1.5"
			/>
			<circle
				cx="246"
				cy="169"
				r="4.5"
				style={{ fill: "var(--text-color-aether-subtle)" }}
			/>
			<path
				d="M238 182c1.5-3.6 4.4-5.4 8-5.4s6.5 1.8 8 5.4"
				style={{ stroke: "var(--text-color-aether-subtle)" }}
				strokeWidth="2.5"
				strokeLinecap="round"
			/>
		</svg>
	);
}

/**
 * Workspace state shown on /meet when no conversation is displayed.
 * - `first-use`: no conversation exists yet.
 * - `no-selection`: conversations exist, but none is currently selected.
 */
export function MeetHome({ state = "first-use" }: { state?: MeetHomeState }) {
	const [newChatOpen, setNewChatOpen] = React.useState(false);
	const copy = EMPTY_STATE_COPY[state];

	return (
		<div
			className="flex h-full min-h-0 flex-1 flex-col"
			data-meet-empty-state={state}
		>
			<MeetPaneHeader title="Conversations" />
			<div className="flex min-h-0 flex-1 items-center justify-center px-6 py-10">
				<div className="flex w-full max-w-lg flex-col items-center text-center">
					<MeetEmptyIllustration className="mb-6 h-auto w-full max-w-[280px]" />
					<Text
						variant="heading"
						as="h2"
						DANGEROUS_className="text-balance text-2xl leading-8 font-semibold text-aether-default sm:text-[28px] sm:leading-9"
					>
						{copy.title}
					</Text>
					<Text
						variant="secondary"
						size="base"
						as="p"
						DANGEROUS_className="mt-2 max-w-md text-balance text-sm leading-6 text-aether-subtle sm:text-base"
					>
						{copy.description}
					</Text>
					<Button
						variant="primary"
						icon={NotePencilIcon}
						className="mt-6 w-auto"
						onClick={() => setNewChatOpen(true)}
					>
						New chat
					</Button>
				</div>
			</div>
			<MeetNewChatDialog open={newChatOpen} onOpenChange={setNewChatOpen} />
		</div>
	);
}
