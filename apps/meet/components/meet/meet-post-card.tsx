import { Button, DropdownMenu, Textarea } from "@aether-meet/react";
import {
	ChatCircleIcon,
	CopyIcon,
	DotsThreeIcon,
	PaperPlaneRightIcon,
	PencilSimpleIcon,
	TrashIcon,
} from "@phosphor-icons/react";
import * as React from "react";
import { toast } from "sonner";
import { MeetAvatar } from "./meet-avatar";
import { MeetConfirmDialog } from "./meet-confirm-dialog";
import { formatConversationTime } from "./meet-format";
import { MeetMessageContent } from "./meet-message-content";
import { MeetReactions } from "./meet-reactions";
import { MeetReplyRow } from "./meet-reply-row";
import type { ChannelPostItem } from "./meet-post-types";

export function MeetPostCard({
	post,
	teamId,
	currentUserId,
	canModerate,
	onToggleReaction,
	onEditPost,
	onDeletePost,
	onCreateReply,
	onEditReply,
	onDeleteReply,
}: {
	post: ChannelPostItem;
	teamId: string;
	currentUserId: string | null;
	canModerate: boolean;
	onToggleReaction: (
		postId: string,
		emoji: string,
		replyId?: string | null,
	) => Promise<void>;
	onEditPost: (postId: string, content: string) => Promise<void>;
	onDeletePost: (postId: string) => Promise<void>;
	onCreateReply: (postId: string, content: string) => Promise<void>;
	onEditReply: (replyId: string, content: string) => Promise<void>;
	onDeleteReply: (replyId: string) => Promise<void>;
}) {
	const [editing, setEditing] = React.useState(false);
	const [editDraft, setEditDraft] = React.useState(post.content);
	const [busy, setBusy] = React.useState(false);
	const [deleteOpen, setDeleteOpen] = React.useState(false);
	const [replyOpen, setReplyOpen] = React.useState(false);
	const [replyDraft, setReplyDraft] = React.useState("");
	const [replyBusy, setReplyBusy] = React.useState(false);

	const canEdit = post.author.id === currentUserId || canModerate;

	const savePost = async () => {
		const content = editDraft.trim();
		if (!content || busy) return;
		setBusy(true);
		try {
			await onEditPost(post.id, content);
			setEditing(false);
		} finally {
			setBusy(false);
		}
	};

	const removePost = async () => {
		if (busy) return;
		setBusy(true);
		try {
			await onDeletePost(post.id);
			setDeleteOpen(false);
		} finally {
			setBusy(false);
		}
	};

	const submitReply = async () => {
		const content = replyDraft.trim();
		if (!content || replyBusy) return;
		setReplyBusy(true);
		try {
			await onCreateReply(post.id, content);
			setReplyDraft("");
			setReplyOpen(false);
		} finally {
			setReplyBusy(false);
		}
	};

	const copyLink = async () => {
		try {
			const url = `${window.location.origin}/meet/teams/${teamId}/channels/${post.channelId}#post-${post.id}`;
			await navigator.clipboard.writeText(url);
			toast.success("Post link copied.");
		} catch {
			toast.error("Could not copy the post link.");
		}
	};

	return (
		<article
			id={`post-${post.id}`}
			className="flex scroll-mt-4 items-start gap-3 border-b border-aether-hairline px-1 py-4 last:border-b-0"
		>
			<MeetAvatar
				name={post.author.name}
				image={post.author.image}
				size="sm"
			/>
			<div className="min-w-0 flex-1">
				<div className="flex items-start gap-2">
					<div className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2 gap-y-0.5">
						<span className="text-sm font-semibold text-aether-default">
							{post.author.name}
						</span>
						<span className="text-[11px] text-aether-subtle">
							{formatConversationTime(post.createdAt)}
						</span>
						{post.editedAt && (
							<span className="text-[11px] text-aether-subtle">Edited</span>
						)}
					</div>
					<DropdownMenu>
						<DropdownMenu.Trigger>
							<Button
								variant="ghost"
								shape="square"
								size="xs"
								icon={DotsThreeIcon}
								aria-label="Post actions"
								className="-mt-1 shrink-0"
							/>
						</DropdownMenu.Trigger>
						<DropdownMenu.Content align="end" className="w-44">
							<DropdownMenu.Item icon={CopyIcon} onClick={() => void copyLink()}>
								Copy link
							</DropdownMenu.Item>
							{canEdit && !editing && (
								<>
									<DropdownMenu.Item
										icon={PencilSimpleIcon}
										onClick={() => {
											setEditDraft(post.content);
											setEditing(true);
										}}
									>
										Edit post
									</DropdownMenu.Item>
									<DropdownMenu.Item
										icon={TrashIcon}
										variant="danger"
										onClick={() => setDeleteOpen(true)}
									>
										Delete post
									</DropdownMenu.Item>
								</>
							)}
						</DropdownMenu.Content>
					</DropdownMenu>
				</div>

				{editing ? (
					<div className="mt-1.5 flex flex-col gap-1.5">
						<Textarea
							aria-label="Edit post"
							value={editDraft}
							onChange={(event) => setEditDraft(event.target.value)}
							autoResize
							minRows={2}
							maxRows={10}
							maxLength={4000}
						/>
						<div className="flex gap-1.5">
							<Button
								size="xs"
								variant="primary"
								className="w-auto"
								loading={busy}
								disabled={!editDraft.trim() || busy}
								onClick={() => void savePost()}
							>
								Save
							</Button>
							<Button
								size="xs"
								variant="ghost"
								className="w-auto"
								onClick={() => {
									setEditing(false);
									setEditDraft(post.content);
								}}
							>
								Cancel
							</Button>
						</div>
					</div>
				) : (
					<div className="mt-1 min-w-0">
						<MeetMessageContent content={post.content} />
					</div>
				)}

				<div className="mt-1 flex flex-wrap items-center gap-1">
					<MeetReactions
						reactions={post.reactions}
						onToggle={(emoji) => void onToggleReaction(post.id, emoji)}
					/>
					<Button
						variant="ghost"
						size="xs"
						icon={ChatCircleIcon}
						className="w-auto"
						aria-expanded={replyOpen}
						onClick={() => setReplyOpen((value) => !value)}
					>
						{post.replyCount > 0
							? `${post.replyCount} ${
									post.replyCount === 1 ? "reply" : "replies"
								}`
							: "Reply"}
					</Button>
				</div>

				{(post.replies.length > 0 || replyOpen) && (
					<div className="mt-2 flex flex-col gap-2 border-l-2 border-aether-hairline pl-3">
						{post.replies.length > 0 && (
							<ul className="flex flex-col gap-2.5">
								{post.replies.map((reply) => (
									<MeetReplyRow
										key={reply.id}
										reply={reply}
										currentUserId={currentUserId}
										canModerate={canModerate}
										onToggleReaction={(emoji, replyId) =>
											onToggleReaction(post.id, emoji, replyId)
										}
										onEditReply={onEditReply}
										onDeleteReply={onDeleteReply}
									/>
								))}
							</ul>
						)}
						{replyOpen && (
							<form
								className="flex items-end gap-1.5"
								onSubmit={(event) => {
									event.preventDefault();
									void submitReply();
								}}
							>
								<Textarea
									aria-label="Write a reply"
									placeholder="Reply to this post"
									value={replyDraft}
									onChange={(event) => setReplyDraft(event.target.value)}
									onKeyDown={(event) => {
										if (
											event.key === "Enter" &&
											!event.shiftKey &&
											!event.nativeEvent.isComposing
										) {
											event.preventDefault();
											void submitReply();
										}
									}}
									autoFocus
									autoResize
									minRows={1}
									maxRows={6}
									maxLength={4000}
									className="flex-1"
								/>
								<Button
									type="submit"
									variant="primary"
									shape="square"
									size="sm"
									icon={PaperPlaneRightIcon}
									aria-label="Send reply"
									loading={replyBusy}
									disabled={!replyDraft.trim() || replyBusy}
								/>
								<Button
									type="button"
									variant="ghost"
									size="xs"
									className="w-auto"
									onClick={() => {
										setReplyOpen(false);
										setReplyDraft("");
									}}
								>
									Cancel
								</Button>
							</form>
						)}
					</div>
				)}
			</div>

			<MeetConfirmDialog
				open={deleteOpen}
				onOpenChange={setDeleteOpen}
				title="Delete post?"
				description="This post and its replies will be removed permanently."
				confirmLabel="Delete post"
				loading={busy}
				destructive
				onConfirm={() => void removePost()}
			/>
		</article>
	);
}
