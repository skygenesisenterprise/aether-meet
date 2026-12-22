import {
	Banner,
	Button,
	DropdownMenu,
	Empty,
	Loader,
	Text,
	Textarea,
	Tooltip,
	cn,
} from "@aether-meet/react";
import {
	ArrowLeftIcon,
	ChatCircleDotsIcon,
	DotsThreeIcon,
	GifIcon,
	PaperclipIcon,
	PaperPlaneRightIcon,
	PhoneIcon,
	PlusIcon,
	SmileyIcon,
	TextAaIcon,
	UsersThreeIcon,
	WarningCircleIcon,
	type Icon,
} from "@phosphor-icons/react";
import { useRouter } from "next/router";
import * as React from "react";
import { toast } from "sonner";
import { api } from "@/utils/api";
import { useMeetAccount } from "./meet-account-provider";
import { MeetAvatar } from "./meet-avatar";
import { formatDayDivider, isSameDay } from "./meet-format";

type MessageItem = {
	id: string;
	content: string;
	createdAt: Date | string;
	author: { id: string; name: string; email: string; image: string | null };
};

function ComposerAction({
	icon,
	label,
	hint,
}: {
	icon: Icon;
	label: string;
	hint: string;
}) {
	return (
		<Tooltip
			content={hint}
			side="top"
			render={
				<span
					tabIndex={0}
					className="inline-flex rounded-md outline-none focus-visible:ring-2 focus-visible:ring-aether-brand"
				/>
			}
		>
			<Button
				variant="ghost"
				shape="square"
				size="sm"
				icon={icon}
				aria-label={label}
				disabled
			/>
		</Tooltip>
	);
}

function MessageTimeline({
	messages,
	currentUserId,
}: {
	messages: MessageItem[];
	currentUserId: string | null;
}) {
	let previous: MessageItem | null = null;

	return (
		<div className="flex flex-col gap-1">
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
				const result = (
					<React.Fragment key={message.id}>
						{showDay && (
							<div className="my-2 text-center text-[11px] font-medium text-aether-subtle">
								{formatDayDivider(currentDate)}
							</div>
						)}
						<div
							className={cn(
								"flex items-start gap-2",
								isOwn && "justify-end",
								startsGroup && "mt-2",
							)}
						>
							{!isOwn && (
								<div className="w-7 shrink-0 pt-3.5">
									{showAuthor && (
										<MeetAvatar
											name={message.author.name}
											image={message.author.image}
											size="xs"
										/>
									)}
								</div>
							)}
							<div
								className={cn(
									"flex min-w-0 max-w-[78%] flex-col",
									isOwn && "items-end",
								)}
							>
								{!isOwn && showAuthor && (
									<span className="mb-0.5 px-0.5 text-xs font-medium text-aether-subtle">
										{message.author.name}
									</span>
								)}
								<div
									className={cn(
										"rounded-md px-3 py-1.5 text-sm leading-5 break-words whitespace-pre-wrap",
										isOwn
											? "bg-aether-brand-subtle text-aether-default"
											: "bg-aether-recessed text-aether-default",
									)}
								>
									{message.content}
								</div>
							</div>
						</div>
					</React.Fragment>
				);
				previous = message;
				return result;
			})}
		</div>
	);
}

/**
 * Real conversation workspace backed by the conversation API: header, message
 * timeline, send action, mark-as-read and polling refresh (no simulated data).
 */
export function MeetConversation({ conversationId }: { conversationId: string }) {
	const router = useRouter();
	const utils = api.useUtils();
	const { user } = useMeetAccount();
	const [draft, setDraft] = React.useState("");
	const bottomRef = React.useRef<HTMLDivElement>(null);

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
		bottomRef.current?.scrollIntoView({ block: "end" });
	}, [conversationId, lastMessageId]);

	const handleSend = () => {
		const content = draft.trim();
		if (!content || sendMutation.isPending) return;
		sendMutation.mutate({ conversationId, content });
	};

	const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
		if (
			event.key === "Enter" &&
			!event.shiftKey &&
			!event.nativeEvent.isComposing
		) {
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

	return (
		<div className="flex h-full min-h-0 flex-1 flex-col bg-aether-base">
			<div className="flex h-12 shrink-0 items-center gap-2 border-b border-aether-line bg-aether-base px-3 sm:px-4">
				<MeetAvatar
					name={title}
					image={avatarPerson?.image ?? null}
					size="sm"
				/>
				<Text
					variant="heading"
					as="h1"
					truncate
					DANGEROUS_className="min-w-0 shrink truncate text-base font-semibold"
				>
					{title}
				</Text>
				<div className="ml-1 hidden h-full items-center gap-1 sm:flex">
					<span
						aria-current="page"
						className="relative flex h-full items-center px-2 text-sm font-semibold text-aether-default after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:rounded-full after:bg-aether-brand"
					>
						Chat
					</span>
					<Tooltip
						content="Shared files are not available yet."
						side="bottom"
						render={
							<span
								tabIndex={0}
								className="inline-flex rounded-md outline-none focus-visible:ring-2 focus-visible:ring-aether-brand"
							/>
						}
					>
						<Button variant="ghost" size="sm" className="w-auto" disabled>
							Shared
						</Button>
					</Tooltip>
				</div>
				<div className="ml-auto flex items-center gap-0.5">
					<Tooltip
						content="Meet now is not available yet."
						side="bottom"
						render={
							<span
								tabIndex={0}
								className="hidden rounded-md outline-none focus-visible:ring-2 focus-visible:ring-aether-brand sm:inline-flex"
							/>
						}
					>
						<Button
							variant="ghost"
							size="sm"
							icon={PhoneIcon}
							className="w-auto gap-1.5"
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
								className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-xs font-medium text-aether-subtle outline-none focus-visible:ring-2 focus-visible:ring-aether-brand"
							/>
						}
					>
						<span className="inline-flex items-center gap-1">
							<UsersThreeIcon className="size-4" aria-hidden="true" />
							<span className="tabular-nums">
								{conversation?.members.length ?? 1}
							</span>
						</span>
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
						<DropdownMenu.Content align="end" className="w-52">
							<DropdownMenu.Item
								onClick={() => void messagesQuery.refetch()}
							>
								Reload messages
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

			<div className="min-h-0 flex-1 overflow-y-auto px-3 py-4 sm:px-6">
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
							className="mt-2"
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
					messages.length > 0 && (
						<MessageTimeline
							messages={messages}
							currentUserId={user?.id ?? null}
						/>
					)}
				<div ref={bottomRef} />
			</div>

			<form
				className="shrink-0 bg-aether-base px-3 pb-4 pt-2 sm:px-6"
				onSubmit={(event) => {
					event.preventDefault();
					handleSend();
				}}
			>
				<div className="flex items-end gap-1 rounded-lg border border-aether-line bg-aether-control px-2 py-1.5 shadow-aether-xs focus-within:border-aether-brand focus-within:ring-2 focus-within:ring-aether-brand/20">
					<Textarea
						aria-label="Message"
						placeholder="Type a message"
						value={draft}
						onChange={(event) => setDraft(event.target.value)}
						onKeyDown={handleKeyDown}
						autoResize
						minRows={1}
						maxRows={8}
						maxLength={4000}
						className="min-h-7 flex-1 border-0! bg-transparent! px-1! py-1.5! ring-0! focus:ring-0!"
					/>
					<div className="flex shrink-0 items-center gap-0.5">
						<ComposerAction
							icon={TextAaIcon}
							label="Formatting is not available yet"
							hint="Formatting is not available yet."
						/>
						<ComposerAction
							icon={SmileyIcon}
							label="Emoji are not available yet"
							hint="Emoji are not available yet."
						/>
						<ComposerAction
							icon={GifIcon}
							label="GIFs are not available yet"
							hint="GIFs are not available yet."
						/>
						<ComposerAction
							icon={PaperclipIcon}
							label="Attachments are not available yet"
							hint="Attachments are not available yet."
						/>
						<ComposerAction
							icon={PlusIcon}
							label="More actions are not available yet"
							hint="More actions are not available yet."
						/>
						<Button
							type="submit"
							variant="ghost"
							shape="square"
							size="sm"
							icon={PaperPlaneRightIcon}
							aria-label="Send message"
							loading={sendMutation.isPending}
							disabled={!draft.trim() || sendMutation.isPending}
						/>
					</div>
				</div>
				<span className="sr-only">
					Enter to send. Shift+Enter for a new line.
				</span>
			</form>
		</div>
	);
}
