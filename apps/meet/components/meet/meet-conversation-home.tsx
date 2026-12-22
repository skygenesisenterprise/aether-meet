import {
	Banner,
	Button,
	Checkbox,
	DropdownMenu,
	Loader,
	Text,
	Textarea,
	cn,
} from "@aether-meet/react";
import {
	ChatCircleDotsIcon,
	CheckIcon,
	FolderIcon,
	PaperPlaneRightIcon,
	UserPlusIcon,
	UsersThreeIcon,
	WarningCircleIcon,
	XIcon,
} from "@phosphor-icons/react";
import Link from "next/link";
import { useRouter } from "next/router";
import * as React from "react";
import { toast } from "sonner";
import { api } from "@/utils/api";
import type { RouterOutputs } from "@/utils/api";
import { useMeetAccount } from "./meet-account-provider";
import { MeetAvatar } from "./meet-avatar";
import {
	getConversationTypeLabel,
	getGreetingForHour,
} from "./meet-conversation-utils";
import { formatConversationTime } from "./meet-format";

type ConversationItem = RouterOutputs["conversation"]["list"][number];

export type MeetHomeState = "first-use" | "no-selection";

function WorkspaceContextSelector() {
	const {
		activeOrganizationId,
		organizations,
		organizationsLoading,
		switchOrganization,
		switchingOrganization,
	} = useMeetAccount();
	const current = organizations.find((org) => org.id === activeOrganizationId);

	return (
		<DropdownMenu>
			<DropdownMenu.Trigger>
				<Button
					type="button"
					variant="ghost"
					size="xs"
					icon={UsersThreeIcon}
					className="w-auto max-w-48 gap-1.5"
					loading={Boolean(switchingOrganization)}
					disabled={organizationsLoading}
				>
					<span className="truncate">{current?.name ?? "Personal workspace"}</span>
				</Button>
			</DropdownMenu.Trigger>
			<DropdownMenu.Content align="end" className="w-56">
				<div className="px-2 py-1.5 text-[11px] font-medium text-aether-subtle">
					Workspace context
				</div>
				{organizations.length === 0 ? (
					<DropdownMenu.Item disabled>Personal workspace</DropdownMenu.Item>
				) : (
					organizations.map((org) => (
						<DropdownMenu.Item
							key={org.id}
							disabled={Boolean(switchingOrganization)}
							onClick={() => {
								if (org.id !== activeOrganizationId) {
									void switchOrganization(org.id);
								}
							}}
						>
							<span className="flex w-full items-center justify-between gap-2">
								<span className="truncate">{org.name}</span>
								{org.id === activeOrganizationId && (
									<CheckIcon className="size-3.5 shrink-0" aria-hidden="true" />
								)}
							</span>
						</DropdownMenu.Item>
					))
				)}
			</DropdownMenu.Content>
		</DropdownMenu>
	);
}

function conversationTypeLabel(conversation: ConversationItem): string {
	return getConversationTypeLabel({
		kind: conversation.kind,
		memberCount: conversation.members.length,
	});
}

function RecentConversations() {
	const listQuery = api.conversation.list.useQuery(undefined, {
		refetchInterval: 5000,
		retry: false,
	});
	const conversations = (listQuery.data ?? []).slice(0, 5);

	return (
		<section aria-labelledby="recent-conversations-heading" className="min-w-0">
			<div className="flex items-center justify-between gap-2">
				<Text
					variant="heading"
					as="h2"
					id="recent-conversations-heading"
					DANGEROUS_className="text-sm font-semibold"
				>
					Recent conversations
				</Text>
			</div>

			{listQuery.isLoading && (
				<div
					className="mt-2 flex items-center gap-2 py-4 text-xs text-aether-subtle"
					role="status"
					aria-live="polite"
				>
					<Loader size={14} />
					Loading conversations
				</div>
			)}

			{!listQuery.isLoading && listQuery.isError && (
				<div className="mt-2 rounded-md border border-aether-line p-3">
					<Banner
						variant="error"
						size="sm"
						icon={<WarningCircleIcon className="size-4" />}
						description="Could not load recent conversations."
					/>
					<Button
						type="button"
						variant="secondary"
						size="sm"
						className="mt-2 w-auto"
						onClick={() => void listQuery.refetch()}
					>
						Retry
					</Button>
				</div>
			)}

			{!listQuery.isLoading &&
				!listQuery.isError &&
				conversations.length === 0 && (
					<div className="mt-2 rounded-lg border border-dashed border-aether-line px-4 py-5 text-center">
						<p className="text-sm font-medium text-aether-default">
							No conversations yet
						</p>
						<p className="mt-1 text-xs text-aether-subtle">
							Write a message below to start your first conversation.
						</p>
					</div>
				)}

			{!listQuery.isLoading && !listQuery.isError && conversations.length > 0 && (
				<ul className="mt-2 divide-y divide-aether-hairline border-y border-aether-hairline">
					{conversations.map((conversation) => {
						const avatarPerson =
							conversation.otherMembers[0] ?? conversation.members[0] ?? null;
						const unread = conversation.unreadCount > 0;
						return (
							<li key={conversation.id}>
								<Link
									href={`/meet/${conversation.id}`}
									className="group flex items-center gap-3 px-1 py-2.5 outline-none transition-colors hover:bg-aether-tint/60 focus-visible:ring-2 focus-visible:ring-aether-brand"
								>
									<MeetAvatar
										name={conversation.title}
										image={avatarPerson?.image ?? null}
										size="sm"
									/>
									<div className="min-w-0 flex-1">
										<div className="flex min-w-0 items-center gap-2">
											<span
												className={cn(
													"truncate text-sm text-aether-default",
													unread ? "font-semibold" : "font-medium",
												)}
											>
												{conversation.title}
											</span>
											<span className="hidden shrink-0 rounded-full border border-aether-line px-1.5 py-0 text-[10px] text-aether-subtle sm:inline">
												{conversationTypeLabel(conversation)}
											</span>
										</div>
										<p className="truncate text-xs text-aether-subtle">
											{conversation.preview ?? "No messages yet"}
										</p>
									</div>
									<div className="flex shrink-0 flex-col items-end gap-1">
										<span className="text-[11px] text-aether-subtle">
											{formatConversationTime(conversation.updatedAt)}
										</span>
										{unread && (
											<span
												className="size-2 rounded-full bg-aether-brand"
												aria-label={`${conversation.unreadCount} unread messages`}
											/>
										)}
									</div>
								</Link>
							</li>
						);
					})}
				</ul>
			)}
		</section>
	);
}

/**
 * Neutral /meet state. It keeps the same Teams workspace structure as an open
 * conversation: compact pane header, central body and composer pinned at the
 * bottom. No message is simulated; the body shows the greeting, recent
 * conversations and the honest empty artifacts area.
 */
export function MeetConversationHome({
	state = "first-use",
}: {
	state?: MeetHomeState;
}) {
	const router = useRouter();
	const utils = api.useUtils();
	const { user, activeOrganizationId, organizations } = useMeetAccount();

	const [draft, setDraft] = React.useState("");
	const [selectedIds, setSelectedIds] = React.useState<string[]>([]);
	const [pickerOpen, setPickerOpen] = React.useState(false);
	const [pending, setPending] = React.useState(false);

	const peopleQuery = api.conversation.people.useQuery(undefined, {
		enabled: pickerOpen,
		retry: false,
	});

	const createMutation = api.conversation.create.useMutation();
	const sendMutation = api.conversation.send.useMutation();

	const people = peopleQuery.data ?? [];
	const selectedPeople = people.filter((person) => selectedIds.includes(person.id));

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
		if (!content || pending) return;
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

	const firstName = user?.name?.trim().split(/\s+/)[0] ?? "there";
	const greeting = getGreetingForHour(new Date().getHours());
	const workspaceLabel = activeOrganizationId
		? organizations.find((org) => org.id === activeOrganizationId)?.name ??
			"Organization workspace"
		: "Personal workspace";

	return (
		<div className="flex h-full min-h-0 flex-1 flex-col bg-aether-base">
			<header className="flex h-12 shrink-0 items-center gap-2 border-b border-aether-line bg-aether-base px-3 sm:px-4">
				<span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-aether-brand-subtle text-aether-brand">
					<ChatCircleDotsIcon className="size-4" aria-hidden="true" />
				</span>
				<div className="flex min-w-0 flex-1 items-center gap-1.5">
					<Text
						variant="heading"
						as="h1"
						DANGEROUS_className="min-w-0 truncate text-sm font-semibold"
					>
						New conversation
					</Text>
					<span className="hidden shrink-0 rounded-md bg-aether-tint px-2 py-0.5 text-[11px] font-medium text-aether-default sm:inline">
						Chat
					</span>
				</div>
				<div className="flex shrink-0 items-center gap-0.5">
					<WorkspaceContextSelector />
				</div>
			</header>

			<div className="min-h-0 flex-1 overflow-y-auto px-3 py-5 sm:px-6">
				<div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
					<section className="flex flex-col gap-1">
						<span className="flex items-center gap-1.5 text-[11px] font-medium tracking-wide text-aether-subtle uppercase">
							<span className="inline-flex size-5 items-center justify-center rounded-md bg-aether-brand-subtle text-aether-brand">
								<ChatCircleDotsIcon className="size-3" aria-hidden="true" />
							</span>
							Aether Meet · {workspaceLabel}
						</span>
						<Text
							variant="heading"
							as="h2"
							DANGEROUS_className="text-balance text-2xl leading-8 font-semibold text-aether-default sm:text-[26px] sm:leading-8"
						>
							{greeting}, {firstName}.
						</Text>
						<Text
							variant="secondary"
							size="base"
							as="p"
							DANGEROUS_className="text-sm leading-6 text-aether-subtle"
						>
							What would you like to work on today?
						</Text>
					</section>

					<RecentConversations />

					<section aria-labelledby="recent-artifacts-heading">
						<Text
							variant="heading"
							as="h2"
							id="recent-artifacts-heading"
							DANGEROUS_className="text-sm font-semibold"
						>
							Recent artifacts
						</Text>
						<div className="mt-2 flex flex-col items-center gap-1 rounded-lg border border-dashed border-aether-line px-4 py-5 text-center">
							<FolderIcon
								className="size-5 text-aether-subtle"
								aria-hidden="true"
							/>
							<p className="mt-1 text-sm font-medium text-aether-default">
								No artifacts yet
							</p>
							<p className="max-w-md text-xs leading-5 text-aether-subtle">
								Aether Drive is not connected yet. Generated documents, reports
								and agent results will appear here once the integration is
								available.
							</p>
						</div>
					</section>
				</div>
			</div>

			<form
				onSubmit={(event) => {
					event.preventDefault();
					void handleSubmit();
				}}
				className="shrink-0 border-t border-aether-hairline bg-aether-base px-3 pt-2 pb-3 sm:px-5"
			>
				<div className="mx-auto w-full max-w-4xl">
					<div className="rounded-lg border border-aether-line bg-aether-control shadow-aether-xs transition-colors focus-within:border-aether-brand focus-within:ring-2 focus-within:ring-aether-brand/20">
						<div className="flex flex-wrap items-center gap-1.5 border-b border-aether-hairline px-2 py-1.5">
							<span className="px-1 text-[11px] font-medium text-aether-subtle">
								To
							</span>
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
							<Button
								type="button"
								variant="ghost"
								size="xs"
								icon={UserPlusIcon}
								className="w-auto"
								aria-expanded={pickerOpen}
								onClick={() => setPickerOpen((value) => !value)}
							>
								{selectedIds.length > 0 ? "Edit people" : "Add people"}
							</Button>
							{selectedIds.length > 0 && (
								<span className="ml-auto px-1 text-[11px] text-aether-subtle">
									{selectedIds.length + 1} participants
								</span>
							)}
							{pickerOpen && (
								<div className="max-h-48 w-full basis-full overflow-y-auto rounded-md border border-aether-line bg-aether-base p-1">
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

						<div className="flex items-end gap-1 px-2 py-1.5">
							<Textarea
								aria-label="Message"
								placeholder={
									state === "no-selection"
										? "Start a new conversation..."
										: "Type a message"
								}
								value={draft}
								onChange={(event) => setDraft(event.target.value)}
								onKeyDown={onKeyDown}
								autoResize
								minRows={1}
								maxRows={10}
								maxLength={4000}
								className="min-h-7 flex-1 border-0! bg-transparent! px-1! py-1.5! ring-0! focus:ring-0!"
							/>
							<Button
								type="submit"
								variant="primary"
								shape="square"
								size="sm"
								icon={PaperPlaneRightIcon}
								aria-label="Start conversation"
								loading={pending}
								disabled={!draft.trim() || pending}
							/>
						</div>
					</div>
				</div>
			</form>
		</div>
	);
}
