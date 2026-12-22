import { Banner, Button, Loader, Text, Textarea } from "@aether-meet/react";
import {
	ChatCircleDotsIcon,
	PaperPlaneRightIcon,
	WarningCircleIcon,
} from "@phosphor-icons/react";
import * as React from "react";
import { toast } from "sonner";
import { api } from "@/utils/api";
import { formatDayLabel, isSameDay } from "./meet-format";
import { MeetAvatar } from "./meet-avatar";
import { MeetPostCard } from "./meet-post-card";

/**
 * Real channel post feed: compact composer that expands on click, paginated
 * history, reactions, replies and edit/delete actions backed by the post API.
 */
export function MeetChannelFeed({
	channelId,
	canModerate,
	currentUserId,
	currentUser,
}: {
	channelId: string;
	canModerate: boolean;
	currentUserId: string | null;
	currentUser: { name: string; image: string | null } | null;
}) {
	const utils = api.useUtils();
	const [draft, setDraft] = React.useState("");
	const [composerOpen, setComposerOpen] = React.useState(false);
	const textareaRef = React.useRef<HTMLTextAreaElement | null>(null);

	const postsQuery = api.post.list.useInfiniteQuery(
		{ channelId, limit: 30 },
		{
			getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
			refetchInterval: 4000,
			retry: false,
		},
	);

	const invalidate = async () => {
		await utils.post.list.invalidate();
	};

	const createPostMutation = api.post.create.useMutation({
		onSuccess: async () => {
			setDraft("");
			setComposerOpen(false);
			await invalidate();
		},
		onError: (error) =>
			toast.error(error.message || "Could not publish the post."),
	});
	const updatePostMutation = api.post.update.useMutation();
	const deletePostMutation = api.post.delete.useMutation();
	const createReplyMutation = api.post.createReply.useMutation();
	const updateReplyMutation = api.post.updateReply.useMutation();
	const deleteReplyMutation = api.post.deleteReply.useMutation();
	const reactionMutation = api.post.toggleReaction.useMutation();

	const run = async (
		action: () => Promise<unknown>,
		fallbackMessage: string,
	) => {
		try {
			await action();
			await invalidate();
		} catch (error) {
			toast.error(
				error instanceof Error && error.message
					? error.message
					: fallbackMessage,
			);
		}
	};

	const openComposer = () => {
		setComposerOpen(true);
		requestAnimationFrame(() => textareaRef.current?.focus());
	};

	const closeComposer = () => {
		setComposerOpen(false);
		setDraft("");
	};

	const handleSubmitPost = () => {
		const content = draft.trim();
		if (!content || createPostMutation.isPending) return;
		createPostMutation.mutate({ channelId, content });
	};

	const pages = postsQuery.data?.pages ?? [];
	const items = [...pages].reverse().flatMap((page) => page.items);
	const teamId = pages[0]?.team.id ?? "";

	return (
		<div className="flex min-h-0 flex-1 flex-col">
			<div className="shrink-0 border-b border-aether-hairline px-4 py-3">
				{composerOpen ? (
					<form
						onSubmit={(event) => {
							event.preventDefault();
							handleSubmitPost();
						}}
						className="flex flex-col gap-2 rounded-lg border border-aether-line bg-aether-base p-3 focus-within:border-aether-brand focus-within:ring-2 focus-within:ring-aether-brand/20"
					>
						<Textarea
							ref={textareaRef}
							aria-label="Write a post"
							placeholder="Share an update... Use @name or @email to mention a teammate."
							value={draft}
							onChange={(event) => setDraft(event.target.value)}
							onKeyDown={(event) => {
								if (
									event.key === "Enter" &&
									!event.shiftKey &&
									!event.nativeEvent.isComposing
								) {
									event.preventDefault();
									handleSubmitPost();
								}
							}}
							autoFocus
							autoResize
							minRows={3}
							maxRows={10}
							maxLength={4000}
							className="border-0! bg-transparent! px-1! py-1! ring-0! focus:ring-0!"
						/>
						<div className="flex flex-wrap items-center justify-between gap-2">
							<span className="text-[11px] text-aether-subtle">
								Enter to publish · Shift+Enter for a new line · @ to mention
							</span>
							<div className="flex items-center gap-1.5">
								<Button
									type="button"
									variant="ghost"
									size="sm"
									className="w-auto"
									disabled={createPostMutation.isPending}
									onClick={closeComposer}
								>
									Cancel
								</Button>
								<Button
									type="submit"
									variant="primary"
									size="sm"
									icon={PaperPlaneRightIcon}
									className="w-auto"
									loading={createPostMutation.isPending}
									disabled={!draft.trim() || createPostMutation.isPending}
								>
									Publish
								</Button>
							</div>
						</div>
					</form>
				) : (
					<div className="flex items-center gap-3">
						{currentUser && (
							<MeetAvatar
								name={currentUser.name}
								image={currentUser.image}
								size="sm"
							/>
						)}
						<button
							type="button"
							onClick={openComposer}
							className="flex h-9 min-w-0 flex-1 items-center rounded-md border border-aether-line bg-aether-base px-3 text-left text-sm text-aether-subtle outline-none transition-colors hover:bg-aether-tint focus-visible:ring-2 focus-visible:ring-aether-brand"
						>
							Start a post...
						</button>
					</div>
				)}
			</div>

			<div className="min-h-0 flex-1 overflow-y-auto px-2 py-3 sm:px-4">
				{postsQuery.isLoading && (
					<div
						className="flex items-center justify-center gap-2 py-10"
						role="status"
						aria-live="polite"
					>
						<Loader size={16} />
						<Text variant="secondary" size="sm" as="span">
							Loading posts
						</Text>
					</div>
				)}

				{!postsQuery.isLoading && postsQuery.isError && (
					<div className="mx-auto max-w-md py-8">
						<Banner
							variant="error"
							size="sm"
							icon={<WarningCircleIcon className="size-4" />}
							description="Could not load posts for this channel."
						/>
						<Button
							variant="secondary"
							size="sm"
							className="mt-2 w-auto"
							onClick={() => void postsQuery.refetch()}
						>
							Retry
						</Button>
					</div>
				)}

				{!postsQuery.isLoading &&
					!postsQuery.isError &&
					items.length === 0 && (
						<div className="flex flex-col items-center justify-center gap-2 py-12 text-center">
							<ChatCircleDotsIcon
								className="size-8 text-aether-subtle"
								aria-hidden="true"
							/>
							<Text size="sm" bold as="p">
								No posts yet
							</Text>
							<Text variant="secondary" size="sm" as="p">
								Start the conversation with the first post.
							</Text>
						</div>
					)}

				{!postsQuery.isLoading && !postsQuery.isError && items.length > 0 && (
					<div className="mx-auto max-w-3xl">
						{postsQuery.hasNextPage && (
							<div className="flex justify-center pb-2">
								<Button
									variant="secondary"
									size="xs"
									className="w-auto"
									loading={postsQuery.isFetchingNextPage}
									onClick={() => void postsQuery.fetchNextPage()}
								>
									Load older posts
								</Button>
							</div>
						)}
						{items.map((post, index) => {
							const previous = index > 0 ? items[index - 1] : null;
							const showDay =
								!previous || !isSameDay(previous.createdAt, post.createdAt);
							return (
								<React.Fragment key={post.id}>
									{showDay && (
										<div className="py-2 text-center text-[11px] font-medium text-aether-subtle">
											{formatDayLabel(post.createdAt)}
										</div>
									)}
									<MeetPostCard
										post={post}
										teamId={teamId}
										currentUserId={currentUserId}
										canModerate={canModerate}
										onToggleReaction={(postId, emoji, replyId) =>
											run(
												() =>
													reactionMutation.mutateAsync({
														postId,
														emoji,
														replyId: replyId ?? null,
													}),
												"Could not update the reaction.",
											)
										}
										onEditPost={(postId, content) =>
											run(
												() => updatePostMutation.mutateAsync({ postId, content }),
												"Could not update the post.",
											)
										}
										onDeletePost={(postId) =>
											run(
												() => deletePostMutation.mutateAsync({ postId }),
												"Could not delete the post.",
											)
										}
										onCreateReply={(postId, content) =>
											run(
												() =>
													createReplyMutation.mutateAsync({ postId, content }),
												"Could not send the reply.",
											)
										}
										onEditReply={(replyId, content) =>
											run(
												() =>
													updateReplyMutation.mutateAsync({
														replyId,
														content,
													}),
												"Could not update the reply.",
											)
										}
										onDeleteReply={(replyId) =>
											run(
												() => deleteReplyMutation.mutateAsync({ replyId }),
												"Could not delete the reply.",
											)
										}
									/>
								</React.Fragment>
							);
						})}
					</div>
				)}
			</div>
		</div>
	);
}
