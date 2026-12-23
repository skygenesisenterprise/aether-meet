import {
	Banner,
	Button,
	Dialog,
	DropdownMenu,
	Empty,
	Input,
	Loader,
	Text,
	Textarea,
	Tooltip,
	cn,
} from "@aether-meet/react";
import {
	ArrowBendUpLeftIcon,
	ArrowLeftIcon,
	ArrowRightIcon,
	AtIcon,
	BookmarkSimpleIcon,
	ChatCircleDotsIcon,
	ChatCircleIcon,
	CopyIcon,
	DotsThreeIcon,
	EyeSlashIcon,
	MagnifyingGlassIcon,
	PaperclipIcon,
	PaperPlaneRightIcon,
	PencilSimpleIcon,
	SmileyIcon,
	StarIcon,
	TextAaIcon,
	TrashIcon,
	UsersThreeIcon,
	WarningCircleIcon,
	XIcon,
	type Icon,
} from "@phosphor-icons/react";
import { useRouter } from "next/router";
import * as React from "react";
import { toast } from "sonner";
import { api } from "@/utils/api";
import { useMeetAccount } from "./meet-account-provider";
import { MeetAvatar } from "./meet-avatar";
import { MeetConfirmDialog } from "./meet-confirm-dialog";
import { MeetContextPanel } from "./meet-context-panel";
import { MeetConversationHeader } from "./meet-conversation-header";
import {
	ConversationActivityPanel,
	ConversationFilesPanel,
	ConversationOrganizationPanel,
} from "./meet-conversation-tab-panels";
import { useConversationTab } from "./meet-conversation-tabs";
import {
	applyMessageFormat,
	filterConversationMessages,
	getConversationTypeLabel,
	insertTextAtSelection,
	type MessageFormat,
} from "./meet-conversation-utils";
import {
	formatDayDivider,
	formatMessageTime,
	isSameDay,
} from "./meet-format";
import { MeetMessageContent } from "./meet-message-content";
import { MeetReactions } from "./meet-reactions";

type MessageReactionItem = {
	emoji: string;
	count: number;
	reactedByMe: boolean;
	reactors?: Array<{ id: string; name: string }>;
};

type ReplyPreview = {
	id: string;
	authorName: string;
	preview: string;
};

type MessageItem = {
	id: string;
	content: string;
	createdAt: Date | string;
	editedAt: Date | string | null;
	deletedAt: Date | string | null;
	parentId: string | null;
	savedByMe: boolean;
	replyCount: number;
	replyTo: ReplyPreview | null;
	author: { id: string; name: string; email: string; image: string | null };
	reactions: MessageReactionItem[];
};

type PanelState = { type: "thread"; messageId: string } | null;

const QUICK_REACTIONS = ["👍", "❤️", "😄", "🎉", "😮", "🙏"] as const;
const EMOJI_GROUPS = [
	{
		id: "smileys",
		label: "Smileys and people",
		emojis: [
			"😀", "😃", "😄", "😁", "😆", "😅", "😂", "🤣", "🙂", "😊",
			"😇", "😍", "🥰", "😘", "😎", "🤩", "😮", "😱", "😢", "😭",
			"😡", "🤔", "😴", "🤯", "🥳", "😉", "🤗",
		],
	},
	{
		id: "people",
		label: "People",
		emojis: ["👍", "👎", "👏", "🙌", "🙏", "💪", "🤝", "👋", "👀", "🫡"],
	},
	{
		id: "symbols",
		label: "Symbols",
		emojis: [
			"❤️", "🔥", "✅", "❌", "⭐", "💯", "🎉", "🚀", "📌", "💡",
			"⚡", "🎯", "📎", "🔔", "🎁", "☕", "🌈", "💬",
		],
	},
] as const;
const RECENT_REACTIONS_KEY = "aether-meet:recent-reactions";

function copyText(value: string, success: string) {
	try {
		void navigator.clipboard.writeText(value);
		toast.success(success);
	} catch {
		toast.error("Could not copy to the clipboard.");
	}
}

function formatPreview(content: string): string {
	return content.replace(/\s+/g, " ").trim().slice(0, 160);
}

function ReactionPicker({
	onPick,
}: {
	onPick: (emoji: string) => void;
}) {
	const [query, setQuery] = React.useState("");
	const [activeGroup, setActiveGroup] = React.useState<string>("smileys");
	const [recent, setRecent] = React.useState<string[]>([]);

	React.useEffect(() => {
		try {
			const stored = window.localStorage.getItem(RECENT_REACTIONS_KEY);
			if (stored) {
				const parsed: unknown = JSON.parse(stored);
				if (Array.isArray(parsed)) {
					setRecent(
						parsed.filter((value): value is string => typeof value === "string"),
					);
				}
			}
		} catch {
			// Ignore unreadable localStorage content.
		}
	}, []);

	const choose = (emoji: string) => {
		const next = [emoji, ...recent.filter((item) => item !== emoji)].slice(0, 12);
		setRecent(next);
		try {
			window.localStorage.setItem(RECENT_REACTIONS_KEY, JSON.stringify(next));
		} catch {
			// Recent reactions are an enhancement; ignore storage errors.
		}
		onPick(emoji);
	};

	const normalized = query.trim();
	const group =
		EMOJI_GROUPS.find((item) => item.id === activeGroup) ?? EMOJI_GROUPS[0];
	const visible = normalized
		? EMOJI_GROUPS.flatMap((item) => item.emojis).filter((emoji) =>
				emoji.includes(normalized),
			)
		: [...group.emojis];

	return (
		<div className="flex w-[310px] max-w-[86vw] flex-col gap-2 p-2">
			<div className="relative">
				<MagnifyingGlassIcon
					className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-aether-subtle"
					aria-hidden="true"
				/>
				<Input
					size="sm"
					aria-label="Find a reaction"
					placeholder="Find reaction"
					value={query}
					onChange={(event) => setQuery(event.target.value)}
					className="w-full pl-8"
				/>
			</div>
			{!normalized && (
				<div className="flex flex-col gap-1">
					<div className="text-[11px] font-semibold text-aether-subtle">
						Recent
					</div>
					<div className="grid grid-cols-8 gap-0.5">
						{(recent.length > 0 ? recent : [...QUICK_REACTIONS]).map((emoji) => (
							<button
								key={emoji}
								type="button"
								aria-label={`React with ${emoji}`}
								onClick={() => choose(emoji)}
								className="flex size-8 items-center justify-center rounded-md text-lg outline-none hover:bg-aether-tint focus-visible:ring-2 focus-visible:ring-aether-brand"
							>
								<span aria-hidden="true">{emoji}</span>
							</button>
						))}
					</div>
				</div>
			)}
			<div className="text-[11px] font-semibold text-aether-subtle">
				{normalized ? "Results" : group.label}
			</div>
			<div className="grid max-h-48 grid-cols-8 gap-0.5 overflow-y-auto">
				{visible.length === 0 ? (
					<p className="col-span-8 py-3 text-center text-xs text-aether-subtle">
						No reaction found
					</p>
				) : (
					[...new Set(visible)].map((emoji) => (
						<button
							key={emoji}
							type="button"
							aria-label={`React with ${emoji}`}
							onClick={() => choose(emoji)}
							className="flex size-8 items-center justify-center rounded-md text-lg outline-none hover:bg-aether-tint focus-visible:ring-2 focus-visible:ring-aether-brand"
						>
							<span aria-hidden="true">{emoji}</span>
						</button>
					))
				)}
			</div>
			<div className="flex items-center gap-1 border-t border-aether-hairline pt-1.5">
				{EMOJI_GROUPS.map((item) => (
					<button
						key={item.id}
						type="button"
						onClick={() => {
							setActiveGroup(item.id);
							setQuery("");
						}}
						aria-pressed={!normalized && activeGroup === item.id}
						className={cn(
							"rounded-md px-2 py-1 text-[11px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-aether-brand",
							!normalized && activeGroup === item.id
								? "bg-aether-tint text-aether-default"
								: "text-aether-subtle hover:bg-aether-tint hover:text-aether-default",
						)}
					>
						{item.label.split(" ")[0]}
					</button>
				))}
			</div>
		</div>
	);
}

/**
 * Teams-style hover toolbar. Floating card above the message with quick
 * reactions, a full emoji picker and a "more" menu for message actions.
 */
function MessageHoverBar({
	message,
	isOwn,
	onToggleReaction,
	onReply,
	onForward,
	onEdit,
	onDelete,
	onToggleSave,
	onMarkUnread,
}: {
	message: MessageItem;
	isOwn: boolean;
	onToggleReaction: (emoji: string) => void;
	onReply: (message: MessageItem) => void;
	onForward: (message: MessageItem) => void;
	onEdit: () => void;
	onDelete: () => void;
	onToggleSave: () => void;
	onMarkUnread: () => void;
}) {
	const deleted = Boolean(message.deletedAt);
	const reactedByEmoji = (emoji: string) =>
		message.reactions.some(
			(reaction) => reaction.emoji === emoji && reaction.reactedByMe,
		);
	const iconClass =
		"rounded p-1 text-aether-subtle outline-none hover:bg-aether-tint hover:text-aether-default focus-visible:ring-2 focus-visible:ring-aether-brand";

	return (
		<div
			className={cn(
				"absolute -top-9 z-20 flex items-center gap-0.5 rounded-lg border border-aether-line bg-aether-base p-1 shadow-aether-sm transition-opacity focus-within:opacity-100 sm:opacity-0 sm:group-hover/msg:opacity-100 sm:group-focus-within/msg:opacity-100",
				isOwn ? "right-0" : "left-0",
			)}
		>
			{!deleted &&
				QUICK_REACTIONS.slice(0, 3).map((emoji) => (
					<button
						key={emoji}
						type="button"
						aria-label={`React ${emoji}`}
						aria-pressed={reactedByEmoji(emoji)}
						onClick={() => onToggleReaction(emoji)}
						className={cn(
							"flex size-7 items-center justify-center rounded-md text-base outline-none hover:bg-aether-tint focus-visible:ring-2 focus-visible:ring-aether-brand",
							reactedByEmoji(emoji) && "bg-aether-brand-subtle",
						)}
					>
						<span aria-hidden="true">{emoji}</span>
					</button>
				))}
			{!deleted && (
				<DropdownMenu>
					<DropdownMenu.Trigger>
						<Button
							type="button"
							variant="ghost"
							shape="square"
							size="xs"
							icon={SmileyIcon}
							aria-label="Open reaction picker"
							title="Find a reaction"
						/>
					</DropdownMenu.Trigger>
					<DropdownMenu.Content align="start" className="w-auto p-0">
						<ReactionPicker onPick={onToggleReaction} />
					</DropdownMenu.Content>
				</DropdownMenu>
			)}
			{!deleted && (
				<button
					type="button"
					aria-label="Reply to message"
					title="Reply"
					onClick={() => onReply(message)}
					className={iconClass}
				>
					<ArrowBendUpLeftIcon className="size-3.5" aria-hidden="true" />
				</button>
			)}
			<DropdownMenu>
				<DropdownMenu.Trigger>
					<Button
						type="button"
						variant="ghost"
						shape="square"
						size="xs"
						icon={DotsThreeIcon}
						aria-label="More message actions"
						title="More options"
					/>
				</DropdownMenu.Trigger>
				<DropdownMenu.Content align="end" className="w-48">
					{!deleted && (
						<DropdownMenu.Item
							icon={ArrowRightIcon}
							onClick={() => onForward(message)}
						>
							Forward
						</DropdownMenu.Item>
					)}
					{!deleted && (
						<DropdownMenu.Item
							icon={CopyIcon}
							onClick={() => copyText(message.content, "Message copied.")}
						>
							Copy message
						</DropdownMenu.Item>
					)}
					{isOwn && !deleted && (
						<DropdownMenu.Item icon={PencilSimpleIcon} onClick={onEdit}>
							Edit message
						</DropdownMenu.Item>
					)}
					{!deleted && (
						<DropdownMenu.Item
							icon={BookmarkSimpleIcon}
							onClick={onToggleSave}
						>
							{message.savedByMe ? "Remove from saved" : "Save message"}
						</DropdownMenu.Item>
					)}
					{!deleted && (
						<DropdownMenu.Item icon={EyeSlashIcon} onClick={onMarkUnread}>
							Mark as unread
						</DropdownMenu.Item>
					)}
					{isOwn && !deleted && (
						<DropdownMenu.Item
							icon={TrashIcon}
							variant="danger"
							onClick={onDelete}
						>
							Delete message
						</DropdownMenu.Item>
					)}
				</DropdownMenu.Content>
			</DropdownMenu>
		</div>
	);
}

function MessageBubble({
	message,
	currentUserId,
	showAuthor,
	onToggleReaction,
	onEdit,
	onDelete,
	onToggleSave,
	onMarkUnread,
	onReply,
	onForward,
	onOpenThread,
}: {
	message: MessageItem;
	currentUserId: string | null;
	showAuthor: boolean;
	onToggleReaction: (messageId: string, emoji: string) => void;
	onEdit: (messageId: string, content: string) => Promise<void>;
	onDelete: (messageId: string) => Promise<void>;
	onToggleSave: (messageId: string) => void;
	onMarkUnread: (messageId: string) => void;
	onReply: (message: MessageItem) => void;
	onForward: (message: MessageItem) => void;
	onOpenThread: (messageId: string) => void;
}) {
	const [editing, setEditing] = React.useState(false);
	const [editDraft, setEditDraft] = React.useState(message.content);
	const [busy, setBusy] = React.useState(false);
	const [deleteOpen, setDeleteOpen] = React.useState(false);
	const isOwn = message.author.id === currentUserId;
	const deleted = Boolean(message.deletedAt);
	const isWide =
		message.content.includes("```") ||
		message.content.length > 320 ||
		/\n\|.*\|/.test(message.content);

	const saveEdit = async () => {
		const content = editDraft.trim();
		if (!content || busy) return;
		setBusy(true);
		try {
			await onEdit(message.id, content);
			setEditing(false);
		} finally {
			setBusy(false);
		}
	};

	const confirmDelete = async () => {
		if (busy) return;
		setBusy(true);
		try {
			await onDelete(message.id);
			setDeleteOpen(false);
		} finally {
			setBusy(false);
		}
	};

	const body = editing ? (
		<div className="flex w-full min-w-0 flex-col gap-1.5">
			<Textarea
				aria-label="Edit message"
				value={editDraft}
				onChange={(event) => setEditDraft(event.target.value)}
				onKeyDown={(event) => {
					if (
						event.key === "Enter" &&
						!event.shiftKey &&
						!event.nativeEvent.isComposing
					) {
						event.preventDefault();
						void saveEdit();
					}
					if (event.key === "Escape") {
						event.preventDefault();
						setEditing(false);
						setEditDraft(message.content);
					}
				}}
				autoFocus
				autoResize
				minRows={2}
				maxRows={12}
				maxLength={4000}
				className="min-w-full"
			/>
			<div className="flex gap-1.5">
				<Button
					size="xs"
					variant="primary"
					className="w-auto"
					loading={busy}
					disabled={!editDraft.trim() || busy}
					onClick={() => void saveEdit()}
				>
					Save
				</Button>
				<Button
					size="xs"
					variant="ghost"
					className="w-auto"
					onClick={() => {
						setEditing(false);
						setEditDraft(message.content);
					}}
				>
					Cancel
				</Button>
			</div>
		</div>
	) : deleted ? (
		<p className="my-0.5 text-sm leading-6 text-aether-subtle italic">
			This message was deleted.
		</p>
	) : (
		<MeetMessageContent content={message.content} />
	);

	const meta = (
		<span className="mt-0.5 flex items-center gap-1.5 px-1 text-[11px] text-aether-subtle">
			{message.editedAt && !deleted && <span>Edited</span>}
			{message.savedByMe && !deleted && (
				<span className="inline-flex items-center gap-0.5">
					<BookmarkSimpleIcon className="size-3" aria-hidden="true" />
					Saved
				</span>
			)}
		</span>
	);

	const replyPreview = message.replyTo ? (
		<button
			type="button"
			onClick={() => onOpenThread(message.replyTo?.id ?? message.id)}
			className={cn(
				"mb-1 block w-full min-w-0 rounded border-l-2 border-aether-brand/50 bg-aether-base/70 px-2 py-1 text-left outline-none hover:bg-aether-tint focus-visible:ring-2 focus-visible:ring-aether-brand",
				isOwn ? "text-right" : "text-left",
			)}
			aria-label={`View reply to ${message.replyTo.authorName}`}
		>
			<span className="block truncate text-[11px] font-medium text-aether-default">
				{message.replyTo.authorName}
			</span>
			<span className="block truncate text-[11px] text-aether-subtle">
				{message.replyTo.preview}
			</span>
		</button>
	) : null;

	const replyCountButton =
		message.replyCount > 0 && !deleted ? (
			<button
				type="button"
				onClick={() => onOpenThread(message.id)}
				className={cn(
					"mt-1 inline-flex items-center gap-1 rounded px-1 text-[11px] font-medium text-aether-brand outline-none hover:underline focus-visible:ring-2 focus-visible:ring-aether-brand",
					isOwn && "self-end",
				)}
			>
				<ChatCircleIcon className="size-3.5" aria-hidden="true" />
				{message.replyCount} {message.replyCount === 1 ? "reply" : "replies"}
			</button>
		) : null;

	const bubbleClass = cn(
		"relative min-w-0 max-w-full rounded-lg px-3 py-2 text-aether-default",
		isOwn ? "bg-aether-brand-subtle" : "bg-aether-recessed",
		isWide && "w-full",
	);

	const hoverBar = deleted ? null : (
		<MessageHoverBar
			message={message}
			isOwn={isOwn}
			onToggleReaction={(emoji) => onToggleReaction(message.id, emoji)}
			onReply={onReply}
			onForward={onForward}
			onEdit={() => {
				setEditDraft(message.content);
				setEditing(true);
			}}
			onDelete={() => setDeleteOpen(true)}
			onToggleSave={() => onToggleSave(message.id)}
			onMarkUnread={() => onMarkUnread(message.id)}
		/>
	);

	const deleteDialog = (
		<MeetConfirmDialog
			open={deleteOpen}
			onOpenChange={setDeleteOpen}
			title="Delete message?"
			description="The message will be removed from the conversation."
			confirmLabel="Delete message"
			loading={busy}
			destructive
			onConfirm={() => void confirmDelete()}
		/>
	);

	if (isOwn) {
		return (
			<>
				<div className="flex flex-col items-end">
					<div
						className={cn(
							"mb-0.5 px-1 text-[11px] text-aether-subtle transition-opacity group-hover/msg:opacity-100 sm:opacity-0",
						)}
					>
						{formatMessageTime(message.createdAt)}
					</div>
					<div
						className={cn(
							"relative",
							isWide ? "w-full max-w-[92%] sm:max-w-[80%]" : "max-w-[85%] sm:max-w-[72%]",
						)}
					>
						{hoverBar}
						<div className={bubbleClass}>
							{replyPreview}
							{body}
						</div>
					</div>
					<div className="flex max-w-[90%] flex-col items-end">
						<MeetReactions
							reactions={message.reactions}
							compact
							onToggle={(emoji) => onToggleReaction(message.id, emoji)}
						/>
						{meta}
						{replyCountButton}
					</div>
				</div>
				{deleteDialog}
			</>
		);
	}

	return (
		<>
			<div className="flex items-start gap-2">
				{showAuthor ? (
					<MeetAvatar
						name={message.author.name}
						image={message.author.image}
						size="sm"
					/>
				) : (
					<div className="w-8 shrink-0" />
				)}
				<div className="min-w-0 flex-1">
					<div
						className={cn(
							"relative inline-block align-top",
							isWide
								? "w-full max-w-full sm:max-w-[86%]"
								: "max-w-[85%] sm:max-w-[78%]",
						)}
					>
						{hoverBar}
						<div className={bubbleClass}>
							{showAuthor && (
								<div className="mb-1 flex items-baseline gap-2">
									<span className="text-xs font-semibold text-aether-default">
										{message.author.name}
									</span>
									<span className="text-[11px] text-aether-subtle">
										{formatMessageTime(message.createdAt)}
									</span>
								</div>
							)}
							{replyPreview}
							{body}
						</div>
					</div>
					<div className="flex flex-col items-start">
						<MeetReactions
							reactions={message.reactions}
							compact
							onToggle={(emoji) => onToggleReaction(message.id, emoji)}
						/>
						{meta}
						{replyCountButton}
					</div>
				</div>
			</div>
			{deleteDialog}
		</>
	);
}

function MessageTimeline({
	messages,
	currentUserId,
	onReply,
	onForward,
	onToggleReaction,
	onEdit,
	onDelete,
	onToggleSave,
	onMarkUnread,
	onOpenThread,
}: {
	messages: MessageItem[];
	currentUserId: string | null;
	onReply: (message: MessageItem) => void;
	onForward: (message: MessageItem) => void;
	onToggleReaction: (messageId: string, emoji: string) => void;
	onEdit: (messageId: string, content: string) => Promise<void>;
	onDelete: (messageId: string) => Promise<void>;
	onToggleSave: (messageId: string) => void;
	onMarkUnread: (messageId: string) => void;
	onOpenThread: (messageId: string) => void;
}) {
	let previous: MessageItem | null = null;

	return (
		<div className="mx-auto flex w-full max-w-4xl flex-col gap-1.5">
			{messages.map((message) => {
				const currentDate = new Date(message.createdAt);
				const previousDate = previous ? new Date(previous.createdAt) : null;
				const showDay = !previousDate || !isSameDay(previousDate, currentDate);
				const showAuthor =
					showDay ||
					!previous ||
					previous.author.id !== message.author.id ||
					currentDate.getTime() - new Date(previous.createdAt).getTime() >
						5 * 60 * 1000;
				const startsGroup = Boolean(previous) && showAuthor && !showDay;
				const result = (
					<React.Fragment key={message.id}>
						{showDay && (
							<div className="my-2 text-center text-[11px] font-medium text-aether-subtle">
								{formatDayDivider(currentDate)}
							</div>
						)}
						<div className={cn("group/msg", startsGroup && "mt-3")}>
							<MessageBubble
								message={message}
								currentUserId={currentUserId}
								showAuthor={showAuthor}
								onToggleReaction={onToggleReaction}
								onEdit={onEdit}
								onDelete={onDelete}
								onToggleSave={onToggleSave}
								onMarkUnread={onMarkUnread}
								onReply={onReply}
								onForward={onForward}
								onOpenThread={onOpenThread}
							/>
						</div>
					</React.Fragment>
				);
				previous = message;
				return result;
			})}
		</div>
	);
}

function ComposerIconButton({
	icon,
	label,
	onClick,
}: {
	icon: Icon;
	label: string;
	onClick?: () => void;
}) {
	return (
		<Tooltip
			content={label}
			side="top"
			render={
				<span
					tabIndex={0}
					className="inline-flex rounded-md outline-none focus-visible:ring-2 focus-visible:ring-aether-brand"
				/>
			}
		>
			<Button
				type="button"
				variant="ghost"
				shape="square"
				size="sm"
				icon={icon}
				aria-label={label}
				onClick={onClick}
			/>
		</Tooltip>
	);
}

const FORMAT_ACTIONS: Array<{ format: MessageFormat; label: string }> = [
	{ format: "bold", label: "Bold" },
	{ format: "italic", label: "Italic" },
	{ format: "strike", label: "Strikethrough" },
	{ format: "code", label: "Inline code" },
	{ format: "codeBlock", label: "Code block" },
	{ format: "quote", label: "Quote" },
	{ format: "bullet", label: "Bulleted list" },
	{ format: "numbered", label: "Numbered list" },
];

/**
 * Human conversation workspace. Uses Teams structure (compact header with
 * Chat/Files tabs, avatar + name message layout, floating hover actions,
 * quick reactions, compact composer at the bottom, optional side panel) and
 * richer content presentation inspired by Claude/ChatGPT: Markdown, code copy,
 * tables, replies and threads, edit/delete, saved messages and mentions.
 */
export function MeetConversation({ conversationId }: { conversationId: string }) {
	const router = useRouter();
	const utils = api.useUtils();
	const { user } = useMeetAccount();
	const activeTab = useConversationTab();
	const [draft, setDraft] = React.useState("");
	const [replyTarget, setReplyTarget] = React.useState<ReplyPreview | null>(
		null,
	);
	const [threadDraft, setThreadDraft] = React.useState("");
	const [searchOpen, setSearchOpen] = React.useState(false);
	const [searchQuery, setSearchQuery] = React.useState("");
	const [infoOpen, setInfoOpen] = React.useState(false);
	const [attachmentsOpen, setAttachmentsOpen] = React.useState(false);
	const [forwardTarget, setForwardTarget] = React.useState<MessageItem | null>(
		null,
	);
	const [panel, setPanel] = React.useState<PanelState>(null);
	const bottomRef = React.useRef<HTMLDivElement>(null);
	const textareaRef = React.useRef<HTMLTextAreaElement | null>(null);

	const listQuery = api.conversation.list.useQuery(undefined, {
		refetchInterval: 4000,
		retry: false,
	});

	const messagesQuery = api.conversation.messages.useQuery(
		{ conversationId },
		{
			enabled: Boolean(conversationId),
			refetchInterval: 3000,
			retry: false,
		},
	);

	const conversation =
		listQuery.data?.find((item) => item.id === conversationId) ?? null;
	const messages = (messagesQuery.data ?? []) as MessageItem[];

	const markReadMutation = api.conversation.markRead.useMutation({
		onSuccess: () => utils.conversation.list.invalidate(),
	});

	const markUnreadMutation = api.conversation.markUnread.useMutation({
		onSuccess: async () => {
			toast.success("Marked as unread.");
			await utils.conversation.list.invalidate();
		},
		onError: (error) => {
			toast.error(error.message || "Could not mark the conversation as unread.");
		},
	});

	const reactionMutation = api.conversation.toggleReaction.useMutation({
		onSuccess: async () => {
			await utils.conversation.messages.invalidate({ conversationId });
		},
		onError: (error) => {
			toast.error(error.message || "Could not update the reaction.");
		},
	});

	const favoriteMutation = api.conversation.setFavorite.useMutation({
		onSuccess: async () => {
			toast.success(
				conversation?.favorite ? "Removed from favorites." : "Added to favorites.",
			);
			await utils.conversation.list.invalidate();
		},
		onError: (error) => {
			toast.error(error.message || "Could not update favorites.");
		},
	});

	const sendMutation = api.conversation.send.useMutation({
		onSuccess: async () => {
			setDraft("");
			setThreadDraft("");
			setReplyTarget(null);
			await Promise.all([
				utils.conversation.messages.invalidate({ conversationId }),
				utils.conversation.list.invalidate(),
			]);
		},
		onError: (error) => {
			toast.error(error.message || "Could not send the message.");
		},
	});

	const editMutation = api.conversation.editMessage.useMutation();
	const deleteMutation = api.conversation.deleteMessage.useMutation();
	const saveMutation = api.conversation.toggleSaved.useMutation();
	const forwardMutation = api.conversation.send.useMutation();

	const invalidateMessages = async () => {
		await utils.conversation.messages.invalidate({ conversationId });
	};

	const handleEdit = async (messageId: string, content: string) => {
		try {
			await editMutation.mutateAsync({ messageId, content });
			await invalidateMessages();
			toast.success("Message updated.");
		} catch (error) {
			toast.error(
				error instanceof Error && error.message
					? error.message
					: "Could not update the message.",
			);
		}
	};

	const handleDelete = async (messageId: string) => {
		try {
			await deleteMutation.mutateAsync({ messageId });
			await invalidateMessages();
			toast.success("Message deleted.");
		} catch (error) {
			toast.error(
				error instanceof Error && error.message
					? error.message
					: "Could not delete the message.",
			);
		}
	};

	const handleToggleSave = async (messageId: string) => {
		try {
			const result = await saveMutation.mutateAsync({ messageId });
			await invalidateMessages();
			toast.success(result.saved ? "Message saved." : "Removed from saved.");
		} catch (error) {
			toast.error(
				error instanceof Error && error.message
					? error.message
					: "Could not update saved messages.",
			);
		}
	};

	const handleForward = async (targetConversationId: string) => {
		if (!forwardTarget || forwardMutation.isPending) return;
		try {
			await forwardMutation.mutateAsync({
				conversationId: targetConversationId,
				content: forwardTarget.content,
			});
			toast.success("Message forwarded.");
			setForwardTarget(null);
			await utils.conversation.list.invalidate();
		} catch (error) {
			toast.error(
				error instanceof Error && error.message
					? error.message
					: "Could not forward the message.",
			);
		}
	};

	// Clear the unread state when the conversation is open or receives messages.
	const unreadCount = conversation?.unreadCount ?? 0;
	React.useEffect(() => {
		if (unreadCount > 0) {
			markReadMutation.mutate({ conversationId });
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [conversationId, unreadCount]);

	// Keep the latest message in view.
	const lastMessageId = messages[messages.length - 1]?.id ?? null;
	React.useEffect(() => {
		if (!searchQuery.trim()) {
			bottomRef.current?.scrollIntoView({ block: "end" });
		}
	}, [conversationId, lastMessageId, searchQuery]);

	const normalizedSearch = searchQuery.trim().toLowerCase();
	const visibleMessages = filterConversationMessages(messages, searchQuery);

	const handleSend = () => {
		const content = draft.trim();
		if (!content || sendMutation.isPending) return;
		sendMutation.mutate({
			conversationId,
			content,
			parentId: replyTarget?.id ?? null,
		});
	};

	const handleSendThread = (parentId: string) => {
		const content = threadDraft.trim();
		if (!content || sendMutation.isPending) return;
		sendMutation.mutate({ conversationId, content, parentId });
	};

	const applyEdit = (edit: {
		value: string;
		selectionStart: number;
		selectionEnd: number;
	}) => {
		setDraft(edit.value);
		requestAnimationFrame(() => {
			const textarea = textareaRef.current;
			if (!textarea) return;
			textarea.focus();
			textarea.setSelectionRange(edit.selectionStart, edit.selectionEnd);
		});
	};

	const applyFormat = (format: MessageFormat) => {
		const textarea = textareaRef.current;
		const start = textarea?.selectionStart ?? draft.length;
		const end = textarea?.selectionEnd ?? draft.length;
		applyEdit(applyMessageFormat(draft, start, end, format));
	};

	const insertAtCursor = (value: string) => {
		const textarea = textareaRef.current;
		const start = textarea?.selectionStart ?? draft.length;
		const end = textarea?.selectionEnd ?? draft.length;
		applyEdit(insertTextAtSelection(draft, start, end, value));
	};

	const handleReply = (message: MessageItem) => {
		setReplyTarget({
			id: message.id,
			authorName: message.author.name,
			preview: formatPreview(message.content),
		});
		requestAnimationFrame(() => textareaRef.current?.focus());
	};

	const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
		if (event.nativeEvent.isComposing) return;
		const mod = event.metaKey || event.ctrlKey;
		if (mod && !event.altKey) {
			const key = event.key.toLowerCase();
			if (key === "b") {
				event.preventDefault();
				applyFormat("bold");
				return;
			}
			if (key === "i") {
				event.preventDefault();
				applyFormat("italic");
				return;
			}
			if (key === "e") {
				event.preventDefault();
				applyFormat("code");
				return;
			}
			if (event.key === "Enter") {
				event.preventDefault();
				handleSend();
				return;
			}
		}
		if (event.key === "Enter" && !event.shiftKey) {
			event.preventDefault();
			handleSend();
		}
	};

	const notFound =
		messagesQuery.error?.data?.code === "NOT_FOUND" ||
		(listQuery.isSuccess &&
			!conversation &&
			!messagesQuery.isLoading &&
			!messagesQuery.isError);

	if (notFound) {
		return (
			<div className="flex h-full flex-1 flex-col bg-aether-base">
				<div className="flex h-12 shrink-0 items-center gap-2 border-b border-aether-line bg-aether-base px-4">
					<Text
						variant="heading"
						as="h1"
						DANGEROUS_className="truncate text-base font-semibold"
					>
						Conversation
					</Text>
				</div>
				<div className="flex min-h-0 flex-1 items-center justify-center p-6">
					<Empty
						size="base"
						className="max-w-xl"
						icon={
							<ChatCircleDotsIcon
								className="size-10 text-aether-subtle"
								aria-hidden="true"
							/>
						}
						title="Conversation not found"
						description="This conversation does not exist or you no longer have access to it."
						contents={
							<Button
								variant="secondary"
								size="sm"
								icon={ArrowLeftIcon}
								className="w-auto"
								onClick={() => void router.push("/meet")}
							>
								Back to conversations
							</Button>
						}
					/>
				</div>
			</div>
		);
	}

	const title = conversation?.title ?? "Conversation";
	const avatarPerson = conversation?.otherMembers[0] ?? null;
	const memberNames = conversation?.members
		.map((member) => member.name)
		.join(", ");
	const kindLabel = getConversationTypeLabel({
		kind: conversation?.kind,
		memberCount: conversation?.members.length ?? 1,
	});
	const participantCount = conversation?.members.length ?? 1;
	const mentionCandidates = (conversation?.members ?? []).filter(
		(member) => member.id !== user?.id,
	);

	const threadParent =
		panel?.type === "thread"
			? (messages.find((item) => item.id === panel.messageId) ?? null)
			: null;
	const threadReplies =
		panel?.type === "thread"
			? messages.filter((item) => item.parentId === panel.messageId)
			: [];

	return (
		<div className="flex h-full min-h-0 flex-1 flex-col bg-aether-base">
			<MeetConversationHeader
				title={title}
				avatarName={avatarPerson?.name ?? title}
				avatarImage={avatarPerson?.image ?? null}
				onAddPeople={() => setInfoOpen(true)}
				extraActions={
					<>
					<Button
						variant={searchOpen ? "secondary" : "ghost"}
						shape="square"
						size="sm"
						icon={MagnifyingGlassIcon}
						aria-label="Search in conversation"
						aria-pressed={searchOpen}
						onClick={() => {
							setSearchOpen((value) => !value);
							if (searchOpen) setSearchQuery("");
						}}
					/>
					<Tooltip
						content={memberNames || "Only you in this conversation"}
						side="bottom"
						render={
							<span
								tabIndex={0}
								className="inline-flex rounded-md outline-none focus-visible:ring-2 focus-visible:ring-aether-brand"
							/>
						}
					>
						<Button
							variant="ghost"
							size="sm"
							icon={UsersThreeIcon}
							className="w-auto gap-1.5 px-2"
							aria-label="Conversation participants"
							onClick={() => setInfoOpen(true)}
						>
							<span className="tabular-nums">{participantCount}</span>
						</Button>
					</Tooltip>
					<DropdownMenu>
						<DropdownMenu.Trigger>
							<Button
								variant="ghost"
								shape="square"
								size="sm"
								icon={DotsThreeIcon}
								aria-label="Conversation actions"
							/>
						</DropdownMenu.Trigger>
						<DropdownMenu.Content align="end" className="w-56">
							<DropdownMenu.Item onClick={() => void messagesQuery.refetch()}>
								Reload messages
							</DropdownMenu.Item>
							<DropdownMenu.Item
								icon={UsersThreeIcon}
								onClick={() => setInfoOpen(true)}
							>
								Conversation details
							</DropdownMenu.Item>
							<DropdownMenu.Item
								icon={StarIcon}
								disabled={!conversation || favoriteMutation.isPending}
								onClick={() => {
									if (!conversation) return;
									favoriteMutation.mutate({
										conversationId,
										favorite: !conversation.favorite,
									});
								}}
							>
								{conversation?.favorite
									? "Remove from favorites"
									: "Add to favorites"}
							</DropdownMenu.Item>
							<DropdownMenu.Item
								disabled={!conversation || conversation.unreadCount === 0}
								onClick={() => markReadMutation.mutate({ conversationId })}
							>
								Mark as read
							</DropdownMenu.Item>
						</DropdownMenu.Content>
					</DropdownMenu>
					</>
				}
			/>

			{activeTab === "chat" && searchOpen && (
				<div className="flex shrink-0 items-center gap-2 border-b border-aether-hairline bg-aether-base px-3 py-2 sm:px-4">
					<div className="relative min-w-0 flex-1">
						<MagnifyingGlassIcon
							className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-aether-subtle"
							aria-hidden="true"
						/>
						<Input
							size="sm"
							autoFocus
							aria-label="Search in conversation"
							placeholder="Search messages and people"
							value={searchQuery}
							onChange={(event) => setSearchQuery(event.target.value)}
							className="w-full pl-8"
						/>
					</div>
					{normalizedSearch && (
						<span className="text-[11px] whitespace-nowrap text-aether-subtle">
							{visibleMessages.length} of {messages.length}
						</span>
					)}
					<Button
						variant="ghost"
						shape="square"
						size="sm"
						icon={XIcon}
						aria-label="Close search"
						onClick={() => {
							setSearchOpen(false);
							setSearchQuery("");
						}}
					/>
				</div>
			)}

			{activeTab === "chat" ? (
			<div className="flex min-h-0 flex-1 overflow-hidden">
				<section
					aria-label="Messages"
					className="flex min-h-0 min-w-0 flex-1 flex-col"
				>
					<div className="min-h-0 flex-1 overflow-y-auto px-2 pt-2 pb-4 sm:px-5">
						{messagesQuery.isLoading && (
							<div
								className="flex items-center justify-center gap-2 py-10"
								role="status"
								aria-live="polite"
							>
								<Loader size={16} />
								<Text variant="secondary" size="sm" as="span">
									Loading messages
								</Text>
							</div>
						)}

						{!messagesQuery.isLoading && messagesQuery.isError && (
							<div className="mx-auto max-w-md py-8">
								<Banner
									variant="error"
									size="sm"
									icon={<WarningCircleIcon className="size-4" />}
									description="Could not load messages for this conversation."
								/>
								<Button
									variant="secondary"
									size="sm"
									className="mt-2 w-auto"
									onClick={() => void messagesQuery.refetch()}
								>
									Retry
								</Button>
							</div>
						)}

						{!messagesQuery.isLoading &&
							!messagesQuery.isError &&
							messages.length === 0 && (
								<div className="flex flex-col items-center justify-center gap-2 py-12 text-center">
									<ChatCircleDotsIcon
										className="size-8 text-aether-subtle"
										aria-hidden="true"
									/>
									<Text size="sm" bold as="p">
										No messages yet
									</Text>
									<Text variant="secondary" size="sm" as="p">
										Send the first message to start this conversation.
									</Text>
								</div>
							)}

						{!messagesQuery.isLoading &&
							!messagesQuery.isError &&
							messages.length > 0 &&
							visibleMessages.length === 0 && (
								<div className="flex flex-col items-center justify-center gap-2 py-12 text-center">
									<MagnifyingGlassIcon
										className="size-7 text-aether-subtle"
										aria-hidden="true"
									/>
									<Text size="sm" bold as="p">
										No messages match your search
									</Text>
									<Button
										variant="secondary"
										size="xs"
										className="w-auto"
										onClick={() => setSearchQuery("")}
									>
										Clear search
									</Button>
								</div>
							)}

						{!messagesQuery.isLoading &&
							!messagesQuery.isError &&
							visibleMessages.length > 0 && (
								<MessageTimeline
									messages={visibleMessages}
									currentUserId={user?.id ?? null}
									onReply={handleReply}
									onForward={setForwardTarget}
									onToggleReaction={(messageId, emoji) =>
										reactionMutation.mutate({ messageId, emoji })
									}
									onEdit={handleEdit}
									onDelete={handleDelete}
									onToggleSave={(messageId) => void handleToggleSave(messageId)}
									onMarkUnread={(messageId) =>
										markUnreadMutation.mutate({ conversationId, messageId })
									}
									onOpenThread={(messageId) =>
										setPanel({ type: "thread", messageId })
									}
								/>
							)}
						<div ref={bottomRef} />
					</div>

					<form
						className="shrink-0 bg-aether-base px-3 pt-2 pb-3 sm:px-5"
						onSubmit={(event) => {
							event.preventDefault();
							handleSend();
						}}
					>
						<div className="mx-auto w-full max-w-4xl">
							<div className="flex flex-col rounded-lg border border-aether-line bg-aether-base shadow-aether-xs transition-colors focus-within:border-aether-brand focus-within:ring-2 focus-within:ring-aether-brand/20">
								{replyTarget && (
									<div className="flex items-center justify-between gap-2 border-b border-aether-hairline px-3 py-1.5">
										<div className="min-w-0">
											<span className="block text-[11px] font-medium text-aether-default">
												Replying to {replyTarget.authorName}
											</span>
											<span className="block truncate text-[11px] text-aether-subtle">
												{replyTarget.preview}
											</span>
										</div>
										<Button
											type="button"
											variant="ghost"
											shape="square"
											size="xs"
											icon={XIcon}
											aria-label="Cancel reply"
											onClick={() => setReplyTarget(null)}
										/>
									</div>
								)}
								<Textarea
									ref={textareaRef}
									aria-label="Message"
									placeholder={
										replyTarget ? "Write a reply" : "Type a new message"
									}
									value={draft}
									onChange={(event) => setDraft(event.target.value)}
									onKeyDown={handleKeyDown}
									autoResize
									minRows={1}
									maxRows={10}
									maxLength={4000}
									className="min-h-9 w-full border-0! bg-transparent! px-3! py-2! text-sm ring-0! focus:ring-0!"
								/>
							</div>
							<div className="mt-1 flex items-center justify-between gap-1 px-1">
								<div className="flex min-w-0 items-center gap-0.5">
										<DropdownMenu>
											<DropdownMenu.Trigger>
												<Button
													type="button"
													variant="ghost"
													shape="square"
													size="sm"
													icon={TextAaIcon}
													aria-label="Format message"
												/>
											</DropdownMenu.Trigger>
											<DropdownMenu.Content align="start" className="w-52">
												{FORMAT_ACTIONS.map((action) => (
													<DropdownMenu.Item
														key={action.format}
														onClick={() => applyFormat(action.format)}
													>
														{action.label}
													</DropdownMenu.Item>
												))}
											</DropdownMenu.Content>
										</DropdownMenu>
										<ComposerIconButton
											icon={PaperclipIcon}
											label="Attachments (not connected yet)"
											onClick={() => setAttachmentsOpen(true)}
										/>
										<DropdownMenu>
											<DropdownMenu.Trigger>
												<Button
													type="button"
													variant="ghost"
													shape="square"
													size="sm"
													icon={AtIcon}
													aria-label="Mention a participant"
												/>
											</DropdownMenu.Trigger>
											<DropdownMenu.Content align="start" className="w-56">
												<div className="px-2 py-1.5 text-[11px] font-medium text-aether-subtle">
													Mention a participant
												</div>
												{mentionCandidates.length === 0 ? (
													<DropdownMenu.Item disabled>
														No other participants
													</DropdownMenu.Item>
												) : (
													mentionCandidates.map((member) => (
														<DropdownMenu.Item
															key={member.id}
															onClick={() => insertAtCursor(`@${member.name} `)}
														>
															<span className="flex min-w-0 items-center gap-2">
																<MeetAvatar
																	name={member.name}
																	image={member.image}
																	size="xs"
																/>
																<span className="truncate">{member.name}</span>
															</span>
														</DropdownMenu.Item>
													))
												)}
											</DropdownMenu.Content>
										</DropdownMenu>
										<DropdownMenu>
											<DropdownMenu.Trigger>
												<Button
													type="button"
													variant="ghost"
													shape="square"
													size="sm"
													icon={SmileyIcon}
													aria-label="Insert emoji"
												/>
											</DropdownMenu.Trigger>
											<DropdownMenu.Content align="start" className="w-auto">
												<div className="flex items-center gap-0.5 p-1">
													{QUICK_REACTIONS.map((emoji) => (
														<button
															key={emoji}
															type="button"
															aria-label={`Insert ${emoji}`}
															onClick={() => insertAtCursor(emoji)}
															className="flex size-7 items-center justify-center rounded-md text-base outline-none hover:bg-aether-tint focus-visible:ring-2 focus-visible:ring-aether-brand"
														>
															<span aria-hidden="true">{emoji}</span>
														</button>
													))}
												</div>
											</DropdownMenu.Content>
										</DropdownMenu>
									</div>
									<Button
										type="submit"
										variant="ghost"
										shape="square"
										size="sm"
										icon={PaperPlaneRightIcon}
										className="text-aether-subtle"
										aria-label="Send message"
										loading={sendMutation.isPending}
										disabled={!draft.trim() || sendMutation.isPending}
									/>
								</div>
							</div>
					</form>
				</section>

				<MeetContextPanel
					open={panel?.type === "thread"}
					onClose={() => setPanel(null)}
					title="Thread"
					icon={
						<ChatCircleIcon
							className="size-4 text-aether-subtle"
							aria-hidden="true"
						/>
					}
				>
					{threadParent && (
						<div className="flex min-h-full flex-col gap-3">
							<div className="flex items-start gap-2 rounded-lg bg-aether-recessed px-3 py-2">
								<MeetAvatar
									name={threadParent.author.name}
									image={threadParent.author.image}
									size="sm"
								/>
								<div className="min-w-0 flex-1">
									<div className="flex items-baseline gap-2">
										<span className="text-xs font-semibold text-aether-default">
											{threadParent.author.name}
										</span>
									</div>
									<div className="mt-0.5 min-w-0">
										{threadParent.deletedAt ? (
											<p className="text-sm text-aether-subtle italic">
												This message was deleted.
											</p>
										) : (
											<MeetMessageContent content={threadParent.content} />
										)}
									</div>
								</div>
							</div>

							<div className="flex flex-col gap-2.5 border-l-2 border-aether-hairline pl-3">
								{threadReplies.length === 0 ? (
									<p className="text-xs text-aether-subtle">
										No replies yet. Write the first reply below.
									</p>
								) : (
									threadReplies.map((reply) => (
										<div key={reply.id} className="flex items-start gap-2">
											<MeetAvatar
												name={reply.author.name}
												image={reply.author.image}
												size="xs"
											/>
											<div className="min-w-0 flex-1">
												<div className="flex items-baseline gap-2">
													<span className="text-xs font-semibold text-aether-default">
														{reply.author.name}
													</span>
												</div>
												<div className="mt-0.5 min-w-0">
													{reply.deletedAt ? (
														<p className="text-sm text-aether-subtle italic">
															This message was deleted.
														</p>
													) : (
														<MeetMessageContent content={reply.content} />
													)}
												</div>
												<MeetReactions
													reactions={reply.reactions}
													compact
													onToggle={(emoji) =>
														reactionMutation.mutate({
															messageId: reply.id,
															emoji,
														})
													}
												/>
											</div>
										</div>
									))
								)}
							</div>

							<form
								className="mt-auto flex items-end gap-1.5 rounded-lg border border-aether-line bg-aether-base p-1.5 focus-within:border-aether-brand focus-within:ring-2 focus-within:ring-aether-brand/20"
								onSubmit={(event) => {
									event.preventDefault();
									handleSendThread(threadParent.id);
								}}
							>
								<Textarea
									aria-label="Reply in thread"
									placeholder="Reply in thread"
									value={threadDraft}
									onChange={(event) => setThreadDraft(event.target.value)}
									onKeyDown={(event) => {
										if (
											event.key === "Enter" &&
											!event.shiftKey &&
											!event.nativeEvent.isComposing
										) {
											event.preventDefault();
											handleSendThread(threadParent.id);
										}
									}}
									autoResize
									minRows={1}
									maxRows={6}
									maxLength={4000}
									className="min-h-7 flex-1 border-0! bg-transparent! px-1! py-1.5! ring-0! focus:ring-0!"
								/>
								<Button
									type="submit"
									variant="primary"
									shape="square"
									size="sm"
									icon={PaperPlaneRightIcon}
									aria-label="Send reply"
									loading={sendMutation.isPending}
									disabled={!threadDraft.trim() || sendMutation.isPending}
								/>
							</form>
						</div>
					)}
				</MeetContextPanel>
			</div>
			) : (
				<div className="min-h-0 flex-1 overflow-y-auto">
					{activeTab === "files" && <ConversationFilesPanel />}
					{activeTab === "organization" && (
						<ConversationOrganizationPanel
							members={conversation?.members ?? []}
						/>
					)}
					{activeTab === "activity" && (
						<ConversationActivityPanel conversationId={conversationId} />
					)}
				</div>
			)}

			<Dialog.Root open={infoOpen} onOpenChange={setInfoOpen}>
				<Dialog className="w-full max-w-sm p-5">
					<div className="flex flex-col gap-3">
						<div className="flex items-center justify-between gap-2">
							<Dialog.Title className="text-base font-semibold text-aether-default">
								Conversation details
							</Dialog.Title>
							<Dialog.Close
								render={(props) => (
									<Button {...props} variant="ghost" size="xs">
										Close
									</Button>
								)}
							/>
						</div>
						<div className="flex flex-col gap-1">
							<p className="text-sm font-medium text-aether-default">{title}</p>
							<p className="text-xs text-aether-subtle">
								{kindLabel} · {participantCount} participant
								{participantCount === 1 ? "" : "s"}
							</p>
						</div>
						<ul className="flex max-h-72 flex-col gap-2 overflow-y-auto border-t border-aether-hairline pt-3">
							{(conversation?.members ?? []).map((member) => (
								<li key={member.id} className="flex items-center gap-2.5">
									<MeetAvatar
										name={member.name}
										image={member.image}
										size="sm"
									/>
									<div className="min-w-0 flex-1">
										<p className="truncate text-sm text-aether-default">
											{member.name}
											{member.id === user?.id && (
												<span className="ml-1 text-[11px] text-aether-subtle">
													(you)
												</span>
											)}
										</p>
										<p className="truncate text-[11px] text-aether-subtle">
											{member.email}
										</p>
									</div>
								</li>
							))}
						</ul>
					</div>
				</Dialog>
			</Dialog.Root>

			<Dialog.Root open={attachmentsOpen} onOpenChange={setAttachmentsOpen}>
				<Dialog className="w-full max-w-sm p-5">
					<div className="flex flex-col gap-3">
						<div className="flex items-center justify-between gap-2">
							<Dialog.Title className="text-base font-semibold text-aether-default">
								Attachments
							</Dialog.Title>
							<Dialog.Close
								render={(props) => (
									<Button {...props} variant="ghost" size="xs">
										Close
									</Button>
								)}
							/>
						</div>
						<p className="text-sm leading-6 text-aether-subtle">
							File and image attachments are not connected yet. Sending files
							requires the object storage and Aether Drive integration.
						</p>
						<ul className="ml-4 list-disc space-y-1 text-xs leading-5 text-aether-subtle">
							<li>Images and documents will show previews inside messages.</li>
							<li>Shared files will be listed in the side panel.</li>
							<li>Permissions will follow conversation membership.</li>
						</ul>
					</div>
				</Dialog>
			</Dialog.Root>

			<Dialog.Root
				open={Boolean(forwardTarget)}
				onOpenChange={(open) => {
					if (!open) setForwardTarget(null);
				}}
			>
				<Dialog className="w-full max-w-sm p-5">
					<div className="flex flex-col gap-3">
						<div className="flex items-center justify-between gap-2">
							<Dialog.Title className="text-base font-semibold text-aether-default">
								Forward message
							</Dialog.Title>
							<Dialog.Close
								render={(props) => (
									<Button {...props} variant="ghost" size="xs">
										Close
									</Button>
								)}
							/>
						</div>
						{forwardTarget && (
							<div className="rounded-md border border-aether-hairline bg-aether-recessed px-2 py-1.5 text-xs text-aether-subtle">
								<span className="font-medium text-aether-default">
									{forwardTarget.author.name}
								</span>
								<p className="mt-0.5 line-clamp-2 whitespace-pre-wrap">
									{forwardTarget.content}
								</p>
							</div>
						)}
						<div className="flex flex-col gap-1 border-t border-aether-hairline pt-2">
							<span className="px-1 text-[11px] font-medium text-aether-subtle">
								Send to conversation
							</span>
							{(listQuery.data ?? []).filter(
								(item) => item.id !== conversationId,
							).length === 0 ? (
								<p className="px-1 py-2 text-xs text-aether-subtle">
									No other conversations available. Start a new conversation
									first.
								</p>
							) : (
								<ul className="flex max-h-64 flex-col gap-1 overflow-y-auto">
									{(listQuery.data ?? [])
										.filter((item) => item.id !== conversationId)
										.map((item) => {
											const person =
												item.otherMembers[0] ?? null;
											return (
												<li key={item.id}>
													<button
														type="button"
														disabled={forwardMutation.isPending}
														onClick={() => void handleForward(item.id)}
														className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left outline-none hover:bg-aether-tint focus-visible:ring-2 focus-visible:ring-aether-brand disabled:opacity-50"
													>
														<MeetAvatar
															name={item.title}
															image={person?.image ?? null}
															size="sm"
														/>
														<span className="min-w-0 flex-1 truncate text-sm text-aether-default">
															{item.title}
														</span>
														<ArrowRightIcon
															className="size-3.5 shrink-0 text-aether-subtle"
															aria-hidden="true"
														/>
													</button>
												</li>
											);
										})}
								</ul>
							)}
						</div>
					</div>
				</Dialog>
			</Dialog.Root>
		</div>
	);
}
