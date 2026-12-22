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
	AtIcon,
	ChatCircleDotsIcon,
	CopyIcon,
	DotsThreeIcon,
	FolderIcon,
	MagnifyingGlassIcon,
	PaperclipIcon,
	PaperPlaneRightIcon,
	SmileyIcon,
	StarIcon,
	TextAaIcon,
	UsersThreeIcon,
	VideoCameraIcon,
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
import { MeetContextPanel } from "./meet-context-panel";
import {
	applyMessageFormat,
	filterConversationMessages,
	getConversationTypeLabel,
	insertTextAtSelection,
	type MessageFormat,
} from "./meet-conversation-utils";
import {
	formatConversationTime,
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
};

type MessageItem = {
	id: string;
	content: string;
	createdAt: Date | string;
	author: { id: string; name: string; email: string; image: string | null };
	reactions: MessageReactionItem[];
};

const EMOJIS = ["👍", "❤️", "😄", "🎉", "😮", "🙏"] as const;

function copyText(value: string, success: string) {
	try {
		void navigator.clipboard.writeText(value);
		toast.success(success);
	} catch {
		toast.error("Could not copy to the clipboard.");
	}
}

function MessageActions({
	message,
	onQuote,
}: {
	message: MessageItem;
	onQuote: (message: MessageItem) => void;
}) {
	return (
		<div className="flex shrink-0 items-center gap-0.5 self-end opacity-100 transition-opacity focus-within:opacity-100 sm:opacity-0 sm:group-focus-within/msg:opacity-100 sm:group-hover/msg:opacity-100">
			<button
				type="button"
				aria-label="Copy message"
				title="Copy message"
				onClick={() => copyText(message.content, "Message copied.")}
				className="rounded p-1 text-aether-subtle outline-none hover:bg-aether-tint hover:text-aether-default focus-visible:ring-2 focus-visible:ring-aether-brand"
			>
				<CopyIcon className="size-3.5" aria-hidden="true" />
			</button>
			<button
				type="button"
				aria-label="Quote message"
				title="Quote in the composer"
				onClick={() => onQuote(message)}
				className="rounded p-1 text-aether-subtle outline-none hover:bg-aether-tint hover:text-aether-default focus-visible:ring-2 focus-visible:ring-aether-brand"
			>
				<ArrowBendUpLeftIcon className="size-3.5" aria-hidden="true" />
			</button>
		</div>
	);
}

function MessageTimeline({
	messages,
	currentUserId,
	onQuote,
	onToggleReaction,
}: {
	messages: MessageItem[];
	currentUserId: string | null;
	onQuote: (message: MessageItem) => void;
	onToggleReaction: (messageId: string, emoji: string) => void;
}) {
	let previous: MessageItem | null = null;

	return (
		<div className="mx-auto flex w-full max-w-4xl flex-col gap-1">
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
				const isOwn = message.author.id === currentUserId;
				const isWide =
					message.content.includes("```") ||
					message.content.length > 320 ||
					/\n\|.*\|/.test(message.content);
				const result = (
					<React.Fragment key={message.id}>
						{showDay && (
							<div className="my-2 text-center text-[11px] font-medium text-aether-subtle">
								{formatDayDivider(currentDate)}
							</div>
						)}
						{isOwn ? (
							<div
								className={cn(
									"group/msg flex items-end justify-end gap-1.5",
									startsGroup && "mt-2",
								)}
							>
								<MessageActions message={message} onQuote={onQuote} />
								<div
									className={cn(
										"flex min-w-0 flex-col items-end gap-1",
										isWide ? "max-w-[88%] sm:max-w-[72%]" : "max-w-[78%]",
									)}
								>
									<div className="min-w-0 rounded-lg bg-aether-recessed px-3 py-1.5 text-aether-default">
										<MeetMessageContent content={message.content} />
									</div>
									<MeetReactions
										reactions={message.reactions}
										compact
										onToggle={(emoji) => onToggleReaction(message.id, emoji)}
									/>
								</div>
							</div>
						) : (
							<div
								className={cn(
									"group/msg flex items-start gap-2",
									startsGroup && "mt-2",
								)}
							>
								{showAuthor ? (
									<MeetAvatar
										name={message.author.name}
										image={message.author.image}
										size="sm"
									/>
								) : (
									<div className="w-8 shrink-0" />
								)}
								<div className="flex min-w-0 max-w-[85%] flex-col items-start sm:max-w-[78%]">
									{showAuthor && (
										<span className="mb-0.5 px-1 text-xs font-medium text-aether-subtle">
											{message.author.name}
										</span>
									)}
									<div className="flex items-start gap-1.5">
										<div className="flex min-w-0 flex-col items-start gap-1">
											<div
												className={cn(
													"min-w-0 rounded-lg bg-aether-recessed px-3 py-1.5 text-aether-default",
													isWide && "max-w-full",
												)}
											>
												<MeetMessageContent content={message.content} />
											</div>
											<MeetReactions
												reactions={message.reactions}
												compact
												onToggle={(emoji) =>
													onToggleReaction(message.id, emoji)
												}
											/>
										</div>
										<MessageActions message={message} onQuote={onQuote} />
									</div>
								</div>
							</div>
						)}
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
 * Human conversation workspace. Uses Teams structure (compact header, flat
 * timeline, composer at the bottom, optional side panel) and richer content
 * presentation inspired by Claude/ChatGPT: Markdown, code copy, tables,
 * quotes, formatting shortcuts, mention picker and explicit prepared entries.
 */
export function MeetConversation({ conversationId }: { conversationId: string }) {
	const router = useRouter();
	const utils = api.useUtils();
	const { user } = useMeetAccount();
	const [draft, setDraft] = React.useState("");
	const [searchOpen, setSearchOpen] = React.useState(false);
	const [searchQuery, setSearchQuery] = React.useState("");
	const [infoOpen, setInfoOpen] = React.useState(false);
	const [attachmentsOpen, setAttachmentsOpen] = React.useState(false);
	const [panel, setPanel] = React.useState<"files" | null>(null);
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
	const messages = messagesQuery.data ?? [];

	const markReadMutation = api.conversation.markRead.useMutation({
		onSuccess: () => utils.conversation.list.invalidate(),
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
			await Promise.all([
				utils.conversation.messages.invalidate({ conversationId }),
				utils.conversation.list.invalidate(),
			]);
		},
		onError: (error) => {
			toast.error(error.message || "Could not send the message.");
		},
	});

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
		sendMutation.mutate({ conversationId, content });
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

	const handleQuote = (message: MessageItem) => {
		const quoted = message.content
			.split("\n")
			.map((line) => `> ${line}`)
			.join("\n");
		const next = `${quoted}\n\n${draft}`;
		setDraft(next);
		requestAnimationFrame(() => {
			const textarea = textareaRef.current;
			if (!textarea) return;
			textarea.focus();
			textarea.setSelectionRange(next.length, next.length);
		});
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
	const avatarPerson =
		conversation?.otherMembers[0] ?? conversation?.members[0] ?? null;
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

	return (
		<div className="flex h-full min-h-0 flex-1 flex-col bg-aether-base">
			<div className="flex h-12 shrink-0 items-center gap-2 border-b border-aether-line bg-aether-base px-3 sm:px-4">
				<MeetAvatar
					name={title}
					image={avatarPerson?.image ?? null}
					size="sm"
				/>
				<div className="flex min-w-0 flex-1 items-center gap-1.5">
					<Text
						variant="heading"
						as="h1"
						DANGEROUS_className="min-w-0 truncate text-sm font-semibold"
					>
						{title}
					</Text>
					<span className="hidden shrink-0 rounded-md bg-aether-tint px-2 py-0.5 text-[11px] font-medium text-aether-default sm:inline">
						{kindLabel}
					</span>
					<button
						type="button"
						onClick={() =>
							setPanel((current) =>
								current === "files" ? null : "files",
							)
						}
						aria-pressed={panel === "files"}
						className={cn(
							"hidden shrink-0 rounded-md px-2 py-0.5 text-[11px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-aether-brand sm:inline",
							panel === "files"
								? "bg-aether-tint text-aether-default"
								: "text-aether-subtle hover:bg-aether-tint hover:text-aether-default",
						)}
					>
						Shared
					</button>
				</div>
				<div className="flex shrink-0 items-center gap-0.5">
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
						content="Shared files"
						side="bottom"
						render={
							<span
								tabIndex={0}
								className="inline-flex rounded-md outline-none focus-visible:ring-2 focus-visible:ring-aether-brand"
							/>
						}
					>
						<Button
							variant={panel === "files" ? "secondary" : "ghost"}
							shape="square"
							size="sm"
							icon={FolderIcon}
							aria-label="Shared files"
							aria-pressed={panel === "files"}
							onClick={() =>
								setPanel((current) => (current === "files" ? null : "files"))
							}
						/>
					</Tooltip>
					<Tooltip
						content="Calls are not available yet."
						side="bottom"
						render={
							<span
								tabIndex={0}
								className="hidden rounded-md outline-none focus-visible:ring-2 focus-visible:ring-aether-brand md:inline-flex"
							/>
						}
					>
						<Button
							variant="ghost"
							size="sm"
							icon={VideoCameraIcon}
							className="hidden w-auto gap-1.5 text-aether-subtle md:inline-flex"
							aria-label="Meet now (not available yet)"
							disabled
						>
							Meet now
						</Button>
					</Tooltip>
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
				</div>
			</div>

			{searchOpen && (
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

			<div className="flex min-h-0 flex-1 overflow-hidden">
				<section
					aria-label="Messages"
					className="flex min-h-0 min-w-0 flex-1 flex-col"
				>
					<div className="min-h-0 flex-1 overflow-y-auto px-2 py-4 sm:px-5">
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
									onQuote={handleQuote}
									onToggleReaction={(messageId, emoji) =>
										reactionMutation.mutate({ messageId, emoji })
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
							<div className="flex items-end gap-1 rounded-xl border border-aether-line bg-aether-control px-2 py-1.5 shadow-aether-xs transition-colors focus-within:border-aether-brand focus-within:ring-2 focus-within:ring-aether-brand/20">
								<Textarea
									ref={textareaRef}
									aria-label="Message"
									placeholder="Type a message"
									value={draft}
									onChange={(event) => setDraft(event.target.value)}
									onKeyDown={handleKeyDown}
									autoResize
									minRows={1}
									maxRows={10}
									maxLength={4000}
									className="min-h-7 flex-1 border-0! bg-transparent! px-1! py-1.5! ring-0! focus:ring-0!"
								/>
								<div className="flex shrink-0 items-center gap-0.5">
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
										<DropdownMenu.Content align="end" className="w-56">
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
												icon={TextAaIcon}
												aria-label="Format message"
											/>
										</DropdownMenu.Trigger>
										<DropdownMenu.Content align="end" className="w-52">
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
										<DropdownMenu.Content align="end" className="w-auto">
											<div className="flex items-center gap-0.5 p-1">
												{EMOJIS.map((emoji) => (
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
									<Button
										type="submit"
										variant="primary"
										shape="square"
										size="sm"
										icon={PaperPlaneRightIcon}
										aria-label="Send message"
										loading={sendMutation.isPending}
										disabled={!draft.trim() || sendMutation.isPending}
									/>
								</div>
							</div>
						</div>
					</form>
				</section>

				<MeetContextPanel
					open={panel === "files"}
					onClose={() => setPanel(null)}
					title="Shared files"
					icon={
						<FolderIcon
							className="size-4 text-aether-subtle"
							aria-hidden="true"
						/>
					}
				>
					<Empty
						size="sm"
						className="w-full max-w-none py-6"
						icon={
							<FolderIcon
								className="size-8 text-aether-subtle"
								aria-hidden="true"
							/>
						}
						title="No shared files yet"
						description="File sharing in conversations is not connected yet. Files from Aether Drive will appear here when the integration is available."
					/>
				</MeetContextPanel>
			</div>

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

		</div>
	);
}
