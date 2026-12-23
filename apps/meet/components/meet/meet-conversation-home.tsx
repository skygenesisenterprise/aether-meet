import {
	Button,
	DropdownMenu,
	Text,
	Textarea,
	Tooltip,
} from "@aether-meet/react";
import {
	ArrowsClockwiseIcon,
	DotsThreeIcon,
	GifIcon,
	PaperclipIcon,
	PaperPlaneRightIcon,
	SmileyIcon,
	SquaresFourIcon,
	StickerIcon,
	TextAaIcon,
	UserIcon,
	WarningCircleIcon,
} from "@phosphor-icons/react";
import { useRouter } from "next/router";
import * as React from "react";
import { toast } from "sonner";
import { api } from "@/utils/api";
import { MeetConversationHeader } from "./meet-conversation-header";
import { CONTEXTUAL_TAB_UNAVAILABLE } from "./meet-conversation-tabs";
import { EmojiCatalogPicker } from "./meet-emoji-picker";
import {
	applyMessageFormat,
	insertTextAtSelection,
	type MessageFormat,
} from "./meet-conversation-utils";

export type MeetHomeState = "first-use" | "no-selection";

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

const TOOLBAR_BUTTON =
	"size-9! shrink-0 text-aether-subtle hover:bg-aether-tint hover:text-aether-default active:bg-aether-tint focus-visible:ring-2 focus-visible:ring-aether-brand";
const TOOLBAR_ICON = "size-[18px]";

function UnavailableTip({
	show = false,
	label,
	children,
}: {
	show?: boolean;
	label: string;
	children: React.ReactElement;
}) {
	return (
		<Tooltip
			content={show ? CONTEXTUAL_TAB_UNAVAILABLE : label}
			side="top"
			delay={500}
			render={
				<span className="inline-flex rounded-md outline-none focus-within:ring-2 focus-within:ring-aether-brand" />
			}
		>
			{children}
		</Tooltip>
	);
}

/**
 * Neutral /meet state. It shares the same Teams chat layout as an open
 * conversation: compact pane header with the Chat tab, central body and the
 * compact composer pinned at the bottom of the pane. No message is simulated.
 */
export function MeetConversationHome({
	state = "first-use",
}: {
	state?: MeetHomeState;
}) {
	const router = useRouter();
	const utils = api.useUtils();

	const [draft, setDraft] = React.useState("");
	const [pending, setPending] = React.useState(false);
	const textareaRef = React.useRef<HTMLTextAreaElement | null>(null);

	const createMutation = api.conversation.create.useMutation();
	const sendMutation = api.conversation.send.useMutation();

	const handleSubmit = async () => {
		const content = draft.trim();
		if (!content || pending) return;
		setPending(true);
		try {
			const created = await createMutation.mutateAsync({
				memberIds: [],
			});
			try {
				await sendMutation.mutateAsync({
					conversationId: created.id,
					content,
				});
			} catch (error) {
				toast.error(
					error instanceof Error && error.message
						? error.message
						: "The conversation was created, but the first message could not be sent.",
				);
			}
			await utils.conversation.list.invalidate();
			setDraft("");
			await router.push(`/meet/${created.id}`);
		} catch (error) {
			toast.error(
				error instanceof Error && error.message
					? error.message
					: "Could not start the conversation.",
			);
		} finally {
			setPending(false);
		}
	};

	const onKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
		if (
			event.key === "Enter" &&
			!event.shiftKey &&
			!event.nativeEvent.isComposing
		) {
			event.preventDefault();
			void handleSubmit();
		}
	};

	const applyEdit = (edit: {
		value: string;
		selectionStart: number;
		selectionEnd: number;
	}) => {
		setDraft(edit.value);
		requestAnimationFrame(() => {
			const target = textareaRef.current;
			if (!target) return;
			target.focus();
			target.setSelectionRange(edit.selectionStart, edit.selectionEnd);
		});
	};

	const insertAtCursor = (value: string) => {
		const textarea = textareaRef.current;
		const start = textarea?.selectionStart ?? draft.length;
		const end = textarea?.selectionEnd ?? draft.length;
		applyEdit(insertTextAtSelection(draft, start, end, value));
	};

	const applyFormat = (format: MessageFormat) => {
		const textarea = textareaRef.current;
		const start = textarea?.selectionStart ?? draft.length;
		const end = textarea?.selectionEnd ?? draft.length;
		applyEdit(applyMessageFormat(draft, start, end, format));
	};

	const formatShortcut = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
		if (!(event.metaKey || event.ctrlKey) || event.altKey) return false;
		const key = event.key.toLowerCase();
		if (key === "b") {
			event.preventDefault();
			applyFormat("bold");
			return true;
		}
		if (key === "i") {
			event.preventDefault();
			applyFormat("italic");
			return true;
		}
		return false;
	};

	return (
		<div
			className="relative flex h-full min-h-0 flex-1 flex-col bg-aether-base"
			data-state={state}
		>
			<MeetConversationHeader
				title="New conversation"
				avatarName={null}
				avatarImage={null}
				chatTabLabel="Chats"
				contextualTabsDisabled
				headerUnavailable
			/>

			<>
				<div className="min-h-0 flex-1 overflow-y-auto px-3 pt-6 pb-44 sm:px-6">
					<div className="mx-auto flex min-h-full w-full max-w-4xl flex-col items-center justify-center gap-5 text-center">
						<div
							aria-hidden="true"
							className="relative flex size-52 items-center justify-center sm:size-56"
						>
							<div className="absolute inset-3 rounded-full bg-aether-brand-subtle" />
							<div className="absolute top-8 left-6 flex h-16 w-28 flex-col gap-1.5 rounded-lg border border-aether-line bg-aether-base p-2 shadow-aether-xs">
								<span className="h-1.5 w-10 rounded-full bg-aether-brand" />
								<span className="h-1.5 w-full rounded-full bg-aether-hairline" />
								<span className="h-1.5 w-2/3 rounded-full bg-aether-hairline" />
							</div>
							<div className="absolute right-6 bottom-14 flex h-20 w-32 flex-col gap-1.5 rounded-lg bg-aether-brand p-2 shadow-aether-xs">
								<span className="h-1.5 w-12 rounded-full bg-aether-white/90" />
								<span className="h-1.5 w-full rounded-full bg-aether-white/50" />
								<span className="h-1.5 w-3/4 rounded-full bg-aether-white/50" />
							</div>
							<div className="absolute bottom-12 left-10 flex items-center gap-1 rounded-full border border-aether-line bg-aether-base px-2 py-1.5 shadow-aether-xs">
								<span className="size-1 rounded-full bg-aether-brand" />
								<span className="size-1 rounded-full bg-aether-brand/60" />
								<span className="size-1 rounded-full bg-aether-brand/40" />
							</div>
							<span className="absolute top-[76px] left-4 flex size-7 items-center justify-center rounded-full bg-aether-brand text-aether-white ring-2 ring-aether-base">
								<UserIcon className="size-4" aria-hidden="true" />
							</span>
							<span className="absolute right-4 bottom-10 flex size-6 items-center justify-center rounded-full bg-aether-base text-aether-brand ring-2 ring-aether-base">
								<UserIcon className="size-3.5" aria-hidden="true" />
							</span>
						</div>

						<div className="flex flex-col gap-2">
							<Text
								variant="heading"
								as="h2"
								DANGEROUS_className="text-balance text-2xl leading-8 font-semibold text-aether-default sm:text-[26px] sm:leading-8"
							>
								Great things start
								<br />
								with a conversation.
							</Text>
							<p className="text-sm leading-6 text-aether-subtle">
								Connect with your colleagues and collaborate in one place.
							</p>
						</div>
					</div>
				</div>

				<div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-aether-base via-aether-base to-transparent px-3 pt-8 pb-3 sm:px-5">
				<form
					onSubmit={(event) => {
						event.preventDefault();
						void handleSubmit();
					}}
					className="pointer-events-auto mx-auto w-full max-w-4xl"
				>
						<div className="relative rounded-lg border border-aether-line bg-aether-base shadow-aether-xs transition-colors focus-within:border-aether-brand focus-within:ring-2 focus-within:ring-aether-brand/20">
							<Textarea
								ref={textareaRef}
								aria-label="Message"
								placeholder={
									state === "no-selection"
										? "Start a new conversation..."
										: "Type a new message"
								}
								value={draft}
								onChange={(event) => setDraft(event.target.value)}
								onKeyDown={(event) => {
									if (formatShortcut(event)) return;
									onKeyDown(event);
								}}
								autoResize
								minRows={1}
								maxRows={10}
								maxLength={4000}
								className="min-h-9 w-full border-0! bg-transparent! py-2! pr-16! pl-3! text-sm ring-0! focus:ring-0!"
							/>
							{draft.length > 0 && (
								<span
									aria-live="polite"
									className="pointer-events-none absolute right-3 bottom-2 text-[11px] leading-4 text-aether-subtle tabular-nums"
								>
									{draft.length}/4000
								</span>
							)}
						</div>
						<div className="mt-1 flex items-center justify-between gap-1 px-1">
							<div className="flex min-w-0 items-center gap-0.5">
								<UnavailableTip label="Format message">
									<DropdownMenu>
										<DropdownMenu.Trigger>
											<Button
												type="button"
												variant="ghost"
												shape="square"
												size="sm"
												icon={<TextAaIcon className={TOOLBAR_ICON} aria-hidden="true" />}
												aria-label="Format message"
												className={TOOLBAR_BUTTON}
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
								</UnavailableTip>
								<UnavailableTip label="Mark as important">
									<Button
										type="button"
										variant="ghost"
										shape="square"
										size="sm"
										icon={<WarningCircleIcon className={TOOLBAR_ICON} aria-hidden="true" />}
										aria-label="Mark as important"
										className={TOOLBAR_BUTTON}
										onClick={() =>
											toast.info(
												"Marking messages as important is not connected yet.",
											)
										}
									/>
								</UnavailableTip>
								<UnavailableTip label="Insert a Loop component">
									<Button
										type="button"
										variant="ghost"
										shape="square"
										size="sm"
										icon={<ArrowsClockwiseIcon className={TOOLBAR_ICON} aria-hidden="true" />}
										aria-label="Insert a Loop component"
										className={TOOLBAR_BUTTON}
										onClick={() =>
											toast.info("Loop components are not connected yet.")
										}
									/>
								</UnavailableTip>
								<UnavailableTip label="Attach file">
									<Button
										type="button"
										variant="ghost"
										shape="square"
										size="sm"
										icon={<PaperclipIcon className={TOOLBAR_ICON} aria-hidden="true" />}
										aria-label="Attach file"
										className={TOOLBAR_BUTTON}
										onClick={() =>
											toast.info(
												"File attachments are not connected yet. Send the message first to start the conversation.",
											)
										}
									/>
								</UnavailableTip>
								<UnavailableTip label="Insert emoji">
									<DropdownMenu>
										<DropdownMenu.Trigger>
											<Button
												type="button"
												variant="ghost"
												shape="square"
												size="sm"
												icon={<SmileyIcon className={TOOLBAR_ICON} aria-hidden="true" />}
												aria-label="Insert emoji"
												className={TOOLBAR_BUTTON}
											/>
										</DropdownMenu.Trigger>
										<DropdownMenu.Content align="start" className="w-auto p-0">
											<EmojiCatalogPicker
												onPick={insertAtCursor}
												searchLabel="Find emoji"
												placeholder="Find emoji"
											/>
										</DropdownMenu.Content>
									</DropdownMenu>
								</UnavailableTip>
								<UnavailableTip label="Insert a GIF">
									<Button
										type="button"
										variant="ghost"
										shape="square"
										size="sm"
										icon={<GifIcon className={TOOLBAR_ICON} aria-hidden="true" />}
										aria-label="Insert a GIF"
										className={TOOLBAR_BUTTON}
										onClick={() => toast.info("GIFs are not connected yet.")}
									/>
								</UnavailableTip>
								<UnavailableTip label="Insert a sticker">
									<Button
										type="button"
										variant="ghost"
										shape="square"
										size="sm"
										icon={<StickerIcon className={TOOLBAR_ICON} aria-hidden="true" />}
										aria-label="Insert a sticker"
										className={TOOLBAR_BUTTON}
										onClick={() =>
											toast.info("Stickers are not connected yet.")
										}
									/>
								</UnavailableTip>
								<UnavailableTip label="Open apps">
									<Button
										type="button"
										variant="ghost"
										shape="square"
										size="sm"
										icon={<SquaresFourIcon className={TOOLBAR_ICON} aria-hidden="true" />}
										aria-label="Open apps"
										className={TOOLBAR_BUTTON}
										onClick={() => void router.push("/meet/apps")}
									/>
								</UnavailableTip>
								<UnavailableTip label="More message options">
									<DropdownMenu>
										<DropdownMenu.Trigger>
											<Button
												type="button"
												variant="ghost"
												shape="square"
												size="sm"
												icon={<DotsThreeIcon className={TOOLBAR_ICON} aria-hidden="true" />}
												aria-label="More message options"
												className={TOOLBAR_BUTTON}
											/>
										</DropdownMenu.Trigger>
										<DropdownMenu.Content align="start" className="w-52">
											<DropdownMenu.Item
												onClick={() =>
													toast.info(
														"Marking messages as important is not connected yet.",
													)
												}
											>
												Mark as important
											</DropdownMenu.Item>
											<DropdownMenu.Item
												onClick={() =>
													toast.info("Scheduled sending is not connected yet.")
												}
											>
												Send later
											</DropdownMenu.Item>
										</DropdownMenu.Content>
									</DropdownMenu>
								</UnavailableTip>
							</div>
							<UnavailableTip label="Start conversation">
								<Button
									type="submit"
									variant="ghost"
									shape="square"
									size="sm"
									icon={<PaperPlaneRightIcon className={TOOLBAR_ICON} aria-hidden="true" />}
									aria-label="Start conversation"
									className={TOOLBAR_BUTTON}
									loading={pending}
									disabled={!draft.trim() || pending}
								/>
							</UnavailableTip>
						</div>
				</form>
				</div>
			</>
		</div>
	);
}
