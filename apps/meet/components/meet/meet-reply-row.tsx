import { Button, DropdownMenu, Textarea } from "@aether-meet/react";
import { DotsThreeIcon, PencilSimpleIcon, TrashIcon } from "@phosphor-icons/react";
import * as React from "react";
import { MeetAvatar } from "./meet-avatar";
import { MeetConfirmDialog } from "./meet-confirm-dialog";
import { formatConversationTime } from "./meet-format";
import { MeetMessageContent } from "./meet-message-content";
import { MeetReactions } from "./meet-reactions";
import type { ChannelReplyItem } from "./meet-post-types";

export function MeetReplyRow({
	reply,
	currentUserId,
	canModerate,
	onToggleReaction,
	onEditReply,
	onDeleteReply,
}: {
	reply: ChannelReplyItem;
	currentUserId: string | null;
	canModerate: boolean;
	onToggleReaction: (emoji: string, replyId: string) => Promise<void>;
	onEditReply: (replyId: string, content: string) => Promise<void>;
	onDeleteReply: (replyId: string) => Promise<void>;
}) {
	const [editing, setEditing] = React.useState(false);
	const [deleteOpen, setDeleteOpen] = React.useState(false);
	const [draft, setDraft] = React.useState(reply.content);
	const [busy, setBusy] = React.useState(false);
	const isOwn = reply.author.id === currentUserId;
	const canEdit = isOwn || canModerate;

	const save = async () => {
		const content = draft.trim();
		if (!content || busy) return;
		setBusy(true);
		try {
			await onEditReply(reply.id, content);
			setEditing(false);
		} finally {
			setBusy(false);
		}
	};

	const remove = async () => {
		if (busy) return;
		setBusy(true);
		try {
			await onDeleteReply(reply.id);
			setDeleteOpen(false);
		} finally {
			setBusy(false);
		}
	};

	return (
		<li className="flex items-start gap-2">
			<div className="pt-1">
				<MeetAvatar
					name={reply.author.name}
					image={reply.author.image}
					size="xs"
				/>
			</div>
			<div className="min-w-0 flex-1">
				<div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
					<span className="text-xs font-semibold text-aether-default">
						{reply.author.name}
					</span>
					<span className="text-[11px] text-aether-subtle">
						{formatConversationTime(reply.createdAt)}
					</span>
					{reply.editedAt && (
						<span className="text-[11px] text-aether-subtle">Edited</span>
					)}
				</div>
				{editing ? (
					<div className="mt-1 flex flex-col gap-1.5">
						<Textarea
							aria-label="Edit reply"
							value={draft}
							onChange={(event) => setDraft(event.target.value)}
							autoResize
							minRows={1}
							maxRows={6}
							maxLength={4000}
						/>
						<div className="flex gap-1.5">
							<Button
								size="xs"
								variant="primary"
								className="w-auto"
								loading={busy}
								disabled={!draft.trim() || busy}
								onClick={() => void save()}
							>
								Save
							</Button>
							<Button
								size="xs"
								variant="ghost"
								className="w-auto"
								onClick={() => {
									setEditing(false);
									setDraft(reply.content);
								}}
							>
								Cancel
							</Button>
						</div>
					</div>
				) : (
					<div className="mt-0.5 min-w-0">
						<MeetMessageContent content={reply.content} />
					</div>
				)}
				<div className="flex items-start gap-1">
					<MeetReactions
						reactions={reply.reactions}
						compact
						onToggle={(emoji) => void onToggleReaction(emoji, reply.id)}
					/>
					{canEdit && !editing && (
						<DropdownMenu>
							<DropdownMenu.Trigger>
								<Button
									variant="ghost"
									shape="square"
									size="xs"
									icon={DotsThreeIcon}
									aria-label="Reply actions"
									className="mt-1"
								/>
							</DropdownMenu.Trigger>
							<DropdownMenu.Content align="start" className="w-44">
								<DropdownMenu.Item
									icon={PencilSimpleIcon}
									onClick={() => {
										setDraft(reply.content);
										setEditing(true);
									}}
								>
									Edit reply
								</DropdownMenu.Item>
								<DropdownMenu.Item
									icon={TrashIcon}
									variant="danger"
									onClick={() => setDeleteOpen(true)}
								>
									Delete reply
								</DropdownMenu.Item>
							</DropdownMenu.Content>
						</DropdownMenu>
					)}
				</div>
			</div>

			<MeetConfirmDialog
				open={deleteOpen}
				onOpenChange={setDeleteOpen}
				title="Delete reply?"
				description="This reply will be removed permanently."
				confirmLabel="Delete reply"
				loading={busy}
				destructive
				onConfirm={() => void remove()}
			/>
		</li>
	);
}
