import {
	Banner,
	Button,
	Collapsible,
	DropdownMenu,
	Input,
	Loader,
	Sidebar,
	SkeletonLine,
	Text,
	cn,
} from "@aether-meet/react";
import {
	CaretDownIcon,
	DotsThreeIcon,
	MagnifyingGlassIcon,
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
					"flex h-8 items-center gap-2 rounded-md px-2 outline-none transition-colors",
					"focus-visible:ring-2 focus-visible:ring-aether-brand",
					active
						? "bg-aether-base shadow-aether-xs ring-1 ring-aether-line"
						: "hover:bg-aether-base/70",
				)}
			>
				<MeetAvatar
					name={conversation.title}
					image={avatarPerson?.image ?? null}
					size="xs"
				/>
				<span
					className={cn(
						"min-w-0 flex-1 truncate text-[13px] text-aether-default",
						unread ? "font-semibold" : "font-normal",
					)}
				>
					{conversation.title}
				</span>
				{conversation.favorite && (
					<PushPinIcon
						className="size-3.5 shrink-0 text-aether-brand"
						weight="fill"
						aria-hidden="true"
					/>
				)}
				{unread && (
					<span
						className="size-2 shrink-0 rounded-full bg-aether-brand"
						aria-label={`${conversation.unreadCount} unread messages`}
					/>
				)}
			</Link>
			<div className="absolute top-0.5 right-1 flex items-center gap-0.5 rounded-md bg-aether-base pl-1 opacity-0 transition-opacity group-focus-within/row:opacity-100 group-hover/row:opacity-100">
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
	const [open, setOpen] = React.useState(true);
	const hasItems = React.Children.count(children) > 0;
	return (
		<Collapsible.Root open={open} onOpenChange={setOpen} className="px-1">
			<Collapsible.Trigger className="flex w-full items-center gap-1 rounded-md px-2 py-1.5 text-left text-xs font-medium text-aether-subtle outline-none hover:bg-aether-tint focus-visible:ring-2 focus-visible:ring-aether-brand">
				<CaretDownIcon
					className={cn(
						"size-3 shrink-0 transition-transform",
						!open && "-rotate-90",
					)}
					aria-hidden="true"
				/>
				<span className="flex-1 truncate">{label}</span>
			</Collapsible.Trigger>
			<Collapsible.Panel>
				{hasItems ? (
					<ul className="mt-0.5 flex flex-col gap-px">{children}</ul>
				) : (
					<p className="px-2 py-1 text-xs text-aether-subtle">
						{emptyLabel}
					</p>
				)}
			</Collapsible.Panel>
		</Collapsible.Root>
	);
}

function ConversationsSidebar({ activeId }: { activeId: string | null }) {
	const utils = api.useUtils();
	const [newChatOpen, setNewChatOpen] = React.useState(false);
	const [showSearch, setShowSearch] = React.useState(false);
	const [query, setQuery] = React.useState("");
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
	const normalizedQuery = query.trim().toLowerCase();
	const filtered = conversations.filter((conversation) => {
		if (filter === "unread" && conversation.unreadCount <= 0) return false;
		if (filter === "chats" && conversation.kind !== "chat") return false;
		if (filter === "groups" && conversation.kind !== "group") return false;
		if (
			normalizedQuery.length > 0 &&
			!`${conversation.title} ${conversation.preview ?? ""}`
				.toLowerCase()
				.includes(normalizedQuery)
		) {
			return false;
		}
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
								variant="ghost"
								shape="square"
								size="sm"
								icon={DotsThreeIcon}
								aria-label="Chat options"
							/>
						</DropdownMenu.Trigger>
						<DropdownMenu.Content align="end" className="w-52">
							<DropdownMenu.Item
								icon={NotePencilIcon}
								onClick={() => setNewChatOpen(true)}
							>
								New chat
							</DropdownMenu.Item>
							<DropdownMenu.Item
								onClick={() => void conversationsQuery.refetch()}
							>
								Refresh chats
							</DropdownMenu.Item>
						</DropdownMenu.Content>
					</DropdownMenu>
					<Button
						variant={showSearch ? "secondary" : "ghost"}
						shape="square"
						size="sm"
						icon={MagnifyingGlassIcon}
						aria-label="Search chats"
						aria-pressed={showSearch}
						onClick={() => {
							setShowSearch((value) => !value);
							if (showSearch) setQuery("");
						}}
					/>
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
				<div
					className="flex items-center gap-1.5 overflow-x-auto px-2 pt-2 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
					role="group"
					aria-label="Filter chats"
				>
					{FILTERS.map((option) => (
						<Button
							key={option.value}
							size="xs"
							variant="ghost"
							aria-pressed={filter === option.value}
							onClick={() => setFilter(option.value)}
							className={cn(
								"h-7 w-auto shrink-0 rounded-full border px-3 whitespace-nowrap",
								filter === option.value
									? "border-aether-line bg-aether-base text-aether-default shadow-aether-xs"
									: "border-aether-line/70 bg-transparent text-aether-subtle",
							)}
						>
							{option.label}
						</Button>
					))}
				</div>

				{showSearch && (
					<div className="px-2 pb-2">
						<Input
							size="sm"
							autoFocus
							aria-label="Search chats"
							placeholder="Search chats"
							value={query}
							onChange={(event) => setQuery(event.target.value)}
							className="w-full"
						/>
					</div>
				)}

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
