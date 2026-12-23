import {
	Banner,
	Button,
	DropdownMenu,
	Loader,
	Sidebar,
	SkeletonLine,
	Text,
	cn,
} from "@aether-meet/react";
import {
	DotsThreeIcon,
	FunnelSimpleIcon,
	NotePencilIcon,
	PushPinIcon,
	UsersThreeIcon,
	WarningCircleIcon,
} from "@phosphor-icons/react";
import Link from "next/link";
import { useRouter } from "next/router";
import * as React from "react";
import { toast } from "sonner";
import { api } from "@/utils/api";
import type { RouterOutputs } from "@/utils/api";
import { MeetAvatar } from "./meet-avatar";
import { MeetActivitySidebar } from "./meet-activity-sidebar";
import { MeetAdminSidebar } from "./meet-admin-sidebar";
import { MeetSettingsSidebar } from "./meet-settings-sidebar";
import { MeetCalendarSidebar } from "./meet-calendar-sidebar";
import { getMeetSection, meetPathname, type MeetNavItem } from "./meet-navigation";
import { MeetNewChatDialog } from "./meet-new-chat-dialog";
import { MeetSidebarBrandTitle } from "./meet-sidebar-brand";
import { MeetTeamsSidebar } from "./meet-teams-sidebar";

type ConversationItem = RouterOutputs["conversation"]["list"][number];
type ConversationFilter = "all" | "unread" | "chats" | "groups";

const FILTERS: readonly { value: ConversationFilter; label: string }[] = [
	{ value: "all", label: "All" },
	{ value: "unread", label: "Unread" },
	{ value: "chats", label: "Chats" },
	{ value: "groups", label: "Groups" },
];

function formatConversationTime(value: Date): string {
	const date = new Date(value);
	const now = new Date();
	const startOfToday = new Date(
		now.getFullYear(),
		now.getMonth(),
		now.getDate(),
	);
	const startOfDate = new Date(
		date.getFullYear(),
		date.getMonth(),
		date.getDate(),
	);
	const dayDiff = Math.round(
		(startOfToday.getTime() - startOfDate.getTime()) / 86_400_000,
	);
	if (dayDiff === 0) {
		return date.toLocaleTimeString("en-US", {
			hour: "numeric",
			minute: "2-digit",
		});
	}
	if (dayDiff === 1) return "Yesterday";
	if (dayDiff > 1 && dayDiff < 7) {
		return date.toLocaleDateString("en-US", { weekday: "short" });
	}
	return date.toLocaleDateString("en-US", { month: "numeric", day: "numeric" });
}

function ConversationRow({
	conversation,
	active,
	onToggleFavorite,
	onMarkRead,
}: {
	conversation: ConversationItem;
	active: boolean;
	onToggleFavorite: (conversation: ConversationItem) => void;
	onMarkRead: (conversation: ConversationItem) => void;
}) {
	const unread = conversation.unreadCount > 0;
	const avatarPerson =
		conversation.otherMembers[0] ?? conversation.members[0] ?? null;

	return (
		<li className="group/row relative">
			<Link
				href={`/meet/${conversation.id}`}
				aria-current={active ? "page" : undefined}
				title={
					conversation.preview
						? `${conversation.title} — ${conversation.preview}`
						: conversation.title
				}
				className={cn(
					"flex items-center gap-2 rounded-lg py-1.5 pr-2 pl-1 outline-none transition-colors",
					"focus-visible:ring-2 focus-visible:ring-aether-brand",
					active
						? "bg-aether-base shadow-aether-xs ring-1 ring-aether-line"
						: "hover:bg-aether-base/70",
				)}
			>
				<span className="flex w-2 shrink-0 justify-center">
					{unread && (
						<span
							className="size-1.5 rounded-full bg-aether-brand"
							aria-label={`${conversation.unreadCount} unread messages`}
						/>
					)}
				</span>
				<MeetAvatar
					name={conversation.title}
					image={avatarPerson?.image ?? null}
					size="sm"
				/>
				<span className="flex min-w-0 flex-1 flex-col">
					<span className="flex items-center gap-2">
						<span
							className={cn(
								"flex min-w-0 flex-1 items-center gap-1 truncate text-[13px] leading-4 text-aether-default",
								unread || active ? "font-semibold" : "font-medium",
							)}
						>
							<span className="min-w-0 truncate">{conversation.title}</span>
							{conversation.favorite && (
								<PushPinIcon
									className="size-3 shrink-0 text-aether-subtle"
									weight="fill"
									aria-hidden="true"
								/>
							)}
						</span>
						<span className="shrink-0 text-[11px] leading-4 text-aether-subtle tabular-nums group-hover/row:invisible">
							{formatConversationTime(conversation.updatedAt)}
						</span>
					</span>
					{conversation.preview && (
						<span className="truncate text-[12px] leading-4 text-aether-subtle">
							{conversation.preview}
						</span>
					)}
				</span>
			</Link>
			<div
				className={cn(
					"absolute top-1/2 right-1 hidden -translate-y-1/2 items-center gap-0.5 rounded-md pl-1 shadow-aether-xs group-focus-within/row:flex group-hover/row:flex",
					active ? "bg-aether-base" : "bg-aether-recessed",
				)}
			>
				<DropdownMenu>
					<DropdownMenu.Trigger>
						<Button
							variant="ghost"
							shape="square"
							size="xs"
							icon={DotsThreeIcon}
							aria-label={`Actions for ${conversation.title}`}
						/>
					</DropdownMenu.Trigger>
					<DropdownMenu.Content align="end" className="w-56">
						<DropdownMenu.LinkItem href={`/meet/${conversation.id}`}>
							Open conversation
						</DropdownMenu.LinkItem>
						<DropdownMenu.Separator />
						<DropdownMenu.Item
							icon={PushPinIcon}
							onClick={() => onToggleFavorite(conversation)}
						>
							{conversation.favorite ? "Unpin" : "Pin"}
						</DropdownMenu.Item>
						<DropdownMenu.Item
							disabled={!unread}
							onClick={() => onMarkRead(conversation)}
						>
							Mark as read
						</DropdownMenu.Item>
						<DropdownMenu.Separator />
						<DropdownMenu.Item disabled>Mute (coming soon)</DropdownMenu.Item>
					</DropdownMenu.Content>
				</DropdownMenu>
			</div>
		</li>
	);
}

function ConversationGroup({
	label,
	emptyLabel,
	children,
}: {
	label: string;
	emptyLabel?: string;
	children?: React.ReactNode;
}) {
	const hasItems = React.Children.count(children) > 0;
	return (
		<div className="px-1">
			<p className="px-2 pt-2 pb-1 text-[11px] font-medium text-aether-subtle">
				{label}
			</p>
			{hasItems ? (
				<ul className="flex flex-col gap-px">{children}</ul>
			) : (
				<p className="px-2 py-1 text-xs text-aether-subtle">{emptyLabel}</p>
			)}
		</div>
	);
}

function ConversationsSidebar({ activeId }: { activeId: string | null }) {
	const utils = api.useUtils();
	const [newChatOpen, setNewChatOpen] = React.useState(false);
	const [filter, setFilter] = React.useState<ConversationFilter>("all");

	const conversationsQuery = api.conversation.list.useQuery(undefined, {
		refetchInterval: 4000,
		retry: false,
	});
	const teamsQuery = api.team.list.useQuery(undefined, {
		refetchInterval: 8000,
		retry: false,
	});

	const favoriteMutation = api.conversation.setFavorite.useMutation({
		onSuccess: () => utils.conversation.list.invalidate(),
		onError: (error) => toast.error(error.message || "Could not update the pin."),
	});

	const markReadMutation = api.conversation.markRead.useMutation({
		onSuccess: () => utils.conversation.list.invalidate(),
		onError: (error) =>
			toast.error(error.message || "Could not mark the chat as read."),
	});

	const conversations = conversationsQuery.data ?? [];
	const filtered = conversations.filter((conversation) => {
		if (filter === "unread" && conversation.unreadCount <= 0) return false;
		if (filter === "chats" && conversation.kind !== "chat") return false;
		if (filter === "groups" && conversation.kind !== "group") return false;
		return true;
	});

	const pinned = filtered.filter((conversation) => conversation.favorite);
	const recent = filtered.filter((conversation) => !conversation.favorite);
	const loading = conversationsQuery.isLoading;
	const error = conversationsQuery.isError
		? conversationsQuery.error.message || "Could not load conversations."
		: null;

	const handleToggleFavorite = (conversation: ConversationItem) => {
		favoriteMutation.mutate({
			conversationId: conversation.id,
			favorite: !conversation.favorite,
		});
	};

	const handleMarkRead = (conversation: ConversationItem) => {
		markReadMutation.mutate({ conversationId: conversation.id });
	};

	return (
		<>
			<Sidebar.Header className="h-12 justify-between gap-2 px-3">
				<MeetSidebarBrandTitle title="Conversations" />
				<div className="flex items-center gap-0.5">
					<DropdownMenu>
						<DropdownMenu.Trigger>
							<Button
								variant={filter !== "all" ? "secondary" : "ghost"}
								shape="square"
								size="sm"
								icon={FunnelSimpleIcon}
								aria-label="Filter chats"
							/>
						</DropdownMenu.Trigger>
						<DropdownMenu.Content align="end" className="w-40">
							{FILTERS.map((option) => (
								<DropdownMenu.Item
									key={option.value}
									onClick={() => setFilter(option.value)}
								>
									{option.label}
								</DropdownMenu.Item>
							))}
						</DropdownMenu.Content>
					</DropdownMenu>
					<Button
						variant="ghost"
						shape="square"
						size="sm"
						icon={NotePencilIcon}
						aria-label="New chat"
						onClick={() => setNewChatOpen(true)}
					/>
				</div>
			</Sidebar.Header>

			<Sidebar.Content>
				{loading && (
					<div
						className="flex flex-col gap-2 px-3 py-2"
						role="status"
						aria-live="polite"
					>
						<div className="flex items-center gap-2">
							<Loader size={14} />
							<Text variant="secondary" size="sm" as="span">
								Loading chats
							</Text>
						</div>
						<SkeletonLine
							className="h-4 w-full"
							minWidth={100}
							maxWidth={100}
							minDuration={1.5}
							maxDuration={1.5}
							minDelay={0}
							maxDelay={0}
						/>
						<SkeletonLine
							className="h-4 w-3/4"
							minWidth={75}
							maxWidth={75}
							minDuration={1.5}
							maxDuration={1.5}
							minDelay={0}
							maxDelay={0}
						/>
						<SkeletonLine
							className="h-4 w-5/6"
							minWidth={83}
							maxWidth={83}
							minDuration={1.5}
							maxDuration={1.5}
							minDelay={0}
							maxDelay={0}
						/>
					</div>
				)}

				{!loading && error && (
					<div className="px-2 py-2">
						<Banner
							variant="error"
							size="sm"
							icon={<WarningCircleIcon className="size-4" />}
							description={error}
						/>
						<Button
							variant="secondary"
							size="sm"
							className="mt-2"
							onClick={() => void conversationsQuery.refetch()}
						>
							Retry
						</Button>
					</div>
				)}

				{!loading && !error && (
					<div className="flex flex-col gap-2 pb-2">
						<ConversationGroup
							label="Pinned"
							emptyLabel={
								conversations.length === 0
									? "No pinned chats yet"
									: filtered.length === 0
										? "No pinned chats match"
										: "Pin a chat to add it to Pinned"
							}
						>
							{pinned.map((conversation) => (
								<ConversationRow
									key={conversation.id}
									conversation={conversation}
									active={conversation.id === activeId}
									onToggleFavorite={handleToggleFavorite}
									onMarkRead={handleMarkRead}
								/>
							))}
						</ConversationGroup>
						<ConversationGroup
							label="Recent"
							emptyLabel={
								conversations.length === 0
									? "No recent chats yet"
									: "No recent chats match"
							}
						>
							{recent.map((conversation) => (
								<ConversationRow
									key={conversation.id}
									conversation={conversation}
									active={conversation.id === activeId}
									onToggleFavorite={handleToggleFavorite}
									onMarkRead={handleMarkRead}
								/>
							))}
						</ConversationGroup>
						<ConversationGroup
							label="Teams and channels"
							emptyLabel={
								teamsQuery.isError
									? "Open Teams to manage teams and channels."
									: "No teams yet. Create one in Teams."
							}
						>
							{(teamsQuery.data ?? []).map((team) => (
								<li key={team.id}>
									<Link
										href={`/meet/teams/${team.id}`}
										className="flex h-8 items-center gap-2 rounded-md px-2 text-[13px] text-aether-default outline-none transition-colors hover:bg-aether-base/70 focus-visible:ring-2 focus-visible:ring-aether-brand"
									>
										<UsersThreeIcon
											className="size-4 shrink-0 text-aether-subtle"
											aria-hidden="true"
										/>
										<span className="min-w-0 flex-1 truncate">
											{team.name}
										</span>
										{team.unreadCount > 0 && (
											<span
												className="size-2 shrink-0 rounded-full bg-aether-brand"
												aria-label={`${team.unreadCount} unread posts`}
											/>
										)}
									</Link>
								</li>
							))}
						</ConversationGroup>
					</div>
				)}

			</Sidebar.Content>

			<MeetNewChatDialog open={newChatOpen} onOpenChange={setNewChatOpen} />
		</>
	);
}

function SectionSidebar({ section }: { section: MeetNavItem }) {
	const router = useRouter();
	const pathname = meetPathname(router.asPath);
	const Icon = section.icon;
	const entries = section.app.sidebarSections ?? [];
	return (
		<>
			<Sidebar.Header className="h-12 gap-2 px-3">
				<MeetSidebarBrandTitle title={section.label} icon={Icon} />
			</Sidebar.Header>
			<Sidebar.Content>
				{entries.length > 0 ? (
					<ul className="flex flex-col gap-px pt-2">
						{entries.map((entry) => {
							const active =
								pathname === entry.href ||
								pathname.startsWith(`${entry.href}/`);
							return (
								<li key={entry.key} className="px-1">
									<Link
										href={entry.href}
										aria-current={active ? "page" : undefined}
										className={cn(
											"flex h-8 items-center rounded-md px-2 text-[13px] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-aether-brand",
											active
												? "bg-aether-base font-medium text-aether-default shadow-aether-xs ring-1 ring-aether-line"
												: "text-aether-subtle hover:bg-aether-base/70 hover:text-aether-default",
										)}
									>
										{entry.label}
									</Link>
								</li>
							);
						})}
					</ul>
				) : (
					<div className="flex flex-col items-center gap-1.5 px-4 py-8 text-center">
						<Text size="sm" bold as="p">
							Nothing to show yet
						</Text>
						<Text variant="secondary" size="xs" as="p">
							{section.label} is not available yet.
						</Text>
					</div>
				)}
			</Sidebar.Content>
		</>
	);
}

/**
 * Contextual sidebar of the shell. On /meet and /meet/[chatId] it shows the
 * real conversations from the conversation API. Every other route shows the
 * matching section summary.
 */
export function MeetSidebar() {
	const router = useRouter();
	const pathname = meetPathname(router.asPath);
	const section = getMeetSection(pathname);
	const chatId =
		typeof router.query.chatId === "string" ? router.query.chatId : null;

	if (
		pathname === "/meet/settings/admin" ||
		pathname.startsWith("/meet/settings/admin/")
	) {
		return <MeetAdminSidebar />;
	}

	if (pathname === "/meet/settings") {
		return <MeetSettingsSidebar />;
	}

	return (
		<Sidebar className="[--sidebar-bg:var(--color-aether-recessed)] [--sidebar-active-bg:var(--color-aether-base)]">
			<Sidebar.ResizeHandle />
			{section?.key === "activity" ? (
				<MeetActivitySidebar />
			) : section?.key === "calendar" ? (
				<MeetCalendarSidebar />
			) : section?.key === "teams" ? (
				<MeetTeamsSidebar />
			) : section === null ? (
				<ConversationsSidebar activeId={chatId} />
			) : (
				<SectionSidebar section={section} />
			)}
		</Sidebar>
	);
}
