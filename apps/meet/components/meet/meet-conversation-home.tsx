import {
	Banner,
	Button,
	Checkbox,
	DropdownMenu,
	Loader,
	Text,
	Textarea,
	Tooltip,
	cn,
} from "@aether-meet/react";
import {
	ArrowsClockwiseIcon,
	AtIcon,
	DotsThreeIcon,
	GifIcon,
	PaperclipIcon,
	PaperPlaneRightIcon,
	SmileyIcon,
	SquaresFourIcon,
	StickerIcon,
	TextAaIcon,
	UserIcon,
	UserPlusIcon,
	WarningCircleIcon,
	XIcon,
} from "@phosphor-icons/react";
import { useRouter } from "next/router";
import * as React from "react";
import { toast } from "sonner";
import { api } from "@/utils/api";
import { MeetAvatar } from "./meet-avatar";
import { MeetConversationHeader } from "./meet-conversation-header";
import { CONTEXTUAL_TAB_UNAVAILABLE } from "./meet-conversation-tabs";
import {
	applyMessageFormat,
	insertTextAtSelection,
	type MessageFormat,
} from "./meet-conversation-utils";

export type MeetHomeState = "first-use" | "no-selection";

const HOME_EMOJIS = ["👍", "❤️", "😄", "🎉", "😮", "🙏"] as const;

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

function UnavailableTip({
	show,
	children,
}: {
	show: boolean;
	children: React.ReactElement;
}) {
	if (!show) return children;
	return (
		<Tooltip
			content={CONTEXTUAL_TAB_UNAVAILABLE}
			side="top"
			render={
				<span
					tabIndex={0}
					className="inline-flex rounded-md outline-none focus-visible:ring-2 focus-visible:ring-aether-brand"
				/>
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
	const [selectedIds, setSelectedIds] = React.useState<string[]>([]);
	const [pickerOpen, setPickerOpen] = React.useState(false);
	const [pending, setPending] = React.useState(false);
	const textareaRef = React.useRef<HTMLTextAreaElement | null>(null);

	const peopleQuery = api.conversation.people.useQuery(undefined, {
		enabled: pickerOpen,
		retry: false,
	});

	const createMutation = api.conversation.create.useMutation();
	const sendMutation = api.conversation.send.useMutation();

	const people = peopleQuery.data ?? [];
	const selectedPeople = people.filter((person) => selectedIds.includes(person.id));
	const needsRecipient = selectedIds.length === 0;
	const optionDisabledClass = needsRecipient ? "text-aether-subtle opacity-60" : undefined;
	const selectedRecipient =
		selectedPeople.length === 1 ? (selectedPeople[0] ?? null) : null;

	const togglePerson = (id: string, checked: boolean) => {
		setSelectedIds((current) =>
			checked
				? current.includes(id)
					? current
					: [...current, id]
				: current.filter((value) => value !== id),
		);
	};

	const handleSubmit = async () => {
		const content = draft.trim();
		if (!content || pending || needsRecipient) return;
		setPending(true);
		try {
			const created = await createMutation.mutateAsync({
				memberIds: selectedIds,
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
			setSelectedIds([]);
			setPickerOpen(false);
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
		if (needsRecipient) return false;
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
			className="flex h-full min-h-0 flex-1 flex-col bg-aether-base"
			data-state={state}
		>
			<MeetConversationHeader
				title={selectedRecipient?.name ?? "New conversation"}
				avatarName={selectedRecipient?.name ?? null}
				avatarImage={selectedRecipient?.image ?? null}
				chatTabLabel="Chats"
				contextualTabsDisabled
				headerUnavailable
			/>

			<>
			<div className="min-h-0 flex-1 overflow-y-auto px-3 py-6 sm:px-6">
				<div className="mx-auto flex h-full w-full max-w-4xl flex-col items-center justify-center gap-5 text-center">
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

			<form
				onSubmit={(event) => {
					event.preventDefault();
					void handleSubmit();
				}}
				className="shrink-0 bg-aether-base px-3 pt-2 pb-3 sm:px-5"
			>
				<div className="mx-auto w-full max-w-4xl">
					<div className="mb-1.5 rounded-lg border border-aether-line bg-aether-base px-2 py-1.5 transition-colors focus-within:border-aether-brand focus-within:ring-2 focus-within:ring-aether-brand/20">
							<div className="flex flex-wrap items-center gap-1.5">
								<span className="px-1 text-[11px] font-medium text-aether-subtle">
									To
								</span>
								{selectedIds.length === 0 && !pickerOpen && (
									<button
										type="button"
										onClick={() => setPickerOpen(true)}
										className="inline-flex h-6 items-center gap-1 rounded-full border border-dashed border-aether-line px-2 text-xs text-aether-subtle outline-none transition-colors hover:bg-aether-tint hover:text-aether-default focus-visible:ring-2 focus-visible:ring-aether-brand"
									>
										<UserPlusIcon className="size-3" aria-hidden="true" />
										Add people
									</button>
								)}
									{selectedPeople.map((person) => (
										<span
											key={person.id}
											className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-aether-line bg-aether-recessed py-0.5 pr-1 pl-1 text-xs text-aether-default"
										>
											<MeetAvatar
												name={person.name}
												image={person.image}
												size="xs"
											/>
											<span className="max-w-36 truncate">{person.name}</span>
											<button
												type="button"
												aria-label={`Remove ${person.name}`}
												onClick={() =>
													setSelectedIds((current) =>
														current.filter((id) => id !== person.id),
													)
												}
												className="rounded-full p-0.5 text-aether-subtle outline-none hover:bg-aether-tint hover:text-aether-default focus-visible:ring-2 focus-visible:ring-aether-brand"
											>
												<XIcon className="size-3" aria-hidden="true" />
											</button>
										</span>
									))}
									{selectedIds.length > 0 && (
										<span className="ml-auto px-1 text-[11px] text-aether-subtle">
											{selectedIds.length + 1} participants
										</span>
									)}
								</div>
								{pickerOpen && (
									<div className="mt-1.5 max-h-48 overflow-y-auto rounded-md border border-aether-line bg-aether-base p-1">
										{peopleQuery.isLoading && (
											<div className="flex items-center gap-2 px-2 py-2 text-xs text-aether-subtle">
												<Loader size={12} />
												Loading people
											</div>
										)}
										{peopleQuery.isError && (
											<div className="flex flex-col gap-1 p-2">
												<span className="text-xs text-aether-subtle">
													Could not load people in this workspace.
												</span>
												<Button
													type="button"
													variant="secondary"
													size="xs"
													className="w-auto self-start"
													onClick={() => void peopleQuery.refetch()}
												>
													Retry
												</Button>
											</div>
										)}
										{!peopleQuery.isLoading &&
											!peopleQuery.isError &&
											people.length === 0 && (
												<p className="px-2 py-2 text-xs text-aether-subtle">
													No other people are available in this workspace. The
													conversation will be private to you.
												</p>
											)}
										{!peopleQuery.isLoading &&
											!peopleQuery.isError &&
											people.length > 0 && (
												<ul className="flex flex-col gap-px">
													{people.map((person) => (
														<li
															key={person.id}
															className="rounded-md px-2 py-1.5 hover:bg-aether-tint"
														>
															<Checkbox
																label={
																	<span className="flex min-w-0 items-center gap-2">
																		<MeetAvatar
																			name={person.name}
																			image={person.image}
																			size="sm"
																		/>
																		<span className="flex min-w-0 flex-col">
																			<span className="truncate text-sm font-medium text-aether-default">
																				{person.name}
																			</span>
																			<span className="truncate text-[11px] text-aether-subtle">
																				{person.email}
																			</span>
																		</span>
																	</span>
																}
																checked={selectedIds.includes(person.id)}
																onCheckedChange={(checked) =>
																	togglePerson(person.id, checked === true)
																}
															/>
														</li>
													))}
												</ul>
											)}
									</div>
								)}
							</div>
						<div className="rounded-lg border border-aether-line bg-aether-base shadow-aether-xs transition-colors focus-within:border-aether-brand focus-within:ring-2 focus-within:ring-aether-brand/20">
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
								className="min-h-9 w-full border-0! bg-transparent! px-3! py-2! text-sm ring-0! focus:ring-0!"
							/>
						</div>
						<div className="mt-1 flex items-center justify-between gap-1 px-1">
							<div className="flex min-w-0 items-center gap-0.5">
							<DropdownMenu>
								<UnavailableTip show={needsRecipient}>
									<DropdownMenu.Trigger>
										<Button
											type="button"
											variant="ghost"
											shape="square"
											size="sm"
											icon={TextAaIcon}
											aria-label="Format message"
											disabled={needsRecipient}
											className={optionDisabledClass}
										/>
									</DropdownMenu.Trigger>
								</UnavailableTip>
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
							<UnavailableTip show={needsRecipient}>
								<Button
									type="button"
									variant="ghost"
									shape="square"
									size="sm"
									icon={WarningCircleIcon}
									aria-label="Mark as important"
									disabled={needsRecipient}
									className={optionDisabledClass}
									onClick={() =>
										toast.info(
											"Marking messages as important is not connected yet.",
										)
									}
								/>
							</UnavailableTip>
							<UnavailableTip show={needsRecipient}>
								<Button
									type="button"
									variant="ghost"
									shape="square"
									size="sm"
									icon={ArrowsClockwiseIcon}
									aria-label="Insert a Loop component"
									disabled={needsRecipient}
									className={optionDisabledClass}
									onClick={() =>
										toast.info("Loop components are not connected yet.")
									}
								/>
							</UnavailableTip>
							<UnavailableTip show={needsRecipient}>
								<Button
									type="button"
									variant="ghost"
									shape="square"
									size="sm"
									icon={PaperclipIcon}
									aria-label="Attachment (not connected yet)"
									className={cn("text-aether-subtle", optionDisabledClass)}
									disabled={needsRecipient}
									onClick={() =>
										toast.info(
											"File attachments are not connected yet. Send the message first to start the conversation.",
										)
									}
								/>
							</UnavailableTip>
							<DropdownMenu>
								<UnavailableTip show={needsRecipient}>
									<DropdownMenu.Trigger>
										<Button
											type="button"
											variant="ghost"
											shape="square"
											size="sm"
											icon={AtIcon}
											aria-label="Mention a participant"
											disabled={needsRecipient}
											className={optionDisabledClass}
										/>
									</DropdownMenu.Trigger>
								</UnavailableTip>
								<DropdownMenu.Content align="start" className="w-56">
									<div className="px-2 py-1.5 text-[11px] font-medium text-aether-subtle">
										Mention a participant
									</div>
									{selectedPeople.length === 0 ? (
										<DropdownMenu.Item disabled>
											Add people first
										</DropdownMenu.Item>
									) : (
										selectedPeople.map((person) => (
											<DropdownMenu.Item
												key={person.id}
												onClick={() => insertAtCursor(`@${person.name} `)}
											>
												<span className="flex min-w-0 items-center gap-2">
													<MeetAvatar
														name={person.name}
														image={person.image}
														size="xs"
													/>
													<span className="truncate">{person.name}</span>
												</span>
											</DropdownMenu.Item>
										))
									)}
								</DropdownMenu.Content>
							</DropdownMenu>
							<DropdownMenu>
								<UnavailableTip show={needsRecipient}>
									<DropdownMenu.Trigger>
										<Button
											type="button"
											variant="ghost"
											shape="square"
											size="sm"
											icon={SmileyIcon}
											aria-label="Insert emoji"
											disabled={needsRecipient}
											className={optionDisabledClass}
										/>
									</DropdownMenu.Trigger>
								</UnavailableTip>
								<DropdownMenu.Content align="start" className="w-auto">
									<div className="flex items-center gap-0.5 p-1">
										{HOME_EMOJIS.map((emoji) => (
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
							<UnavailableTip show={needsRecipient}>
								<Button
									type="button"
									variant="ghost"
									shape="square"
									size="sm"
									icon={GifIcon}
									aria-label="Insert a GIF"
									disabled={needsRecipient}
									className={optionDisabledClass}
									onClick={() => toast.info("GIFs are not connected yet.")}
								/>
							</UnavailableTip>
							<UnavailableTip show={needsRecipient}>
								<Button
									type="button"
									variant="ghost"
									shape="square"
									size="sm"
									icon={StickerIcon}
									aria-label="Insert a sticker"
									disabled={needsRecipient}
									className={optionDisabledClass}
									onClick={() =>
										toast.info("Stickers are not connected yet.")
									}
								/>
							</UnavailableTip>
							<UnavailableTip show={needsRecipient}>
								<Button
									type="button"
									variant="ghost"
									shape="square"
									size="sm"
									icon={SquaresFourIcon}
									aria-label="Open apps"
									disabled={needsRecipient}
									className={optionDisabledClass}
									onClick={() => void router.push("/meet/apps")}
								/>
							</UnavailableTip>
							<DropdownMenu>
								<UnavailableTip show={needsRecipient}>
									<DropdownMenu.Trigger>
										<Button
											type="button"
											variant="ghost"
											shape="square"
											size="sm"
											icon={DotsThreeIcon}
											aria-label="More message options"
											disabled={needsRecipient}
											className={optionDisabledClass}
										/>
									</DropdownMenu.Trigger>
								</UnavailableTip>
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
						</div>
						<UnavailableTip show={needsRecipient}>
							<Button
								type="submit"
								variant="ghost"
								shape="square"
								size="sm"
								icon={PaperPlaneRightIcon}
								aria-label="Start conversation"
								className={cn("text-aether-subtle", optionDisabledClass)}
								loading={pending}
								disabled={!draft.trim() || pending || needsRecipient}
							/>
						</UnavailableTip>
						</div>
					</div>
			</form>
			</>
		</div>
	);
}
