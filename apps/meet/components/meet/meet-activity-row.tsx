import { Button, cn, DropdownMenu } from "@aether-meet/react";
import {
	ArrowSquareOutIcon,
	BookmarkSimpleIcon,
	CheckIcon,
	DotsThreeIcon,
	EyeSlashIcon,
	TrashIcon,
} from "@phosphor-icons/react";
import Link from "next/link";
import type { RouterOutputs } from "@/utils/api";
import { iconForActivity } from "./meet-activity-icons";
import {
	formatActivityTimestamp,
	formatRelativeActivityTime,
} from "./meet-activity-utils";
import { MeetAvatar } from "./meet-avatar";

type ActivityItem = RouterOutputs["activity"]["list"]["items"][number];

export interface MeetActivityRowProps {
	item: ActivityItem;
	now: Date;
	busy: boolean;
	onOpen: (item: ActivityItem) => void;
	onToggleRead: (item: ActivityItem) => void;
	onToggleSaved: (item: ActivityItem) => void;
	onDismiss: (item: ActivityItem) => void;
}

/**
 * Dense, borderless Teams-style activity row. Quick actions reveal on hover and
 * keyboard focus, and stay reachable on touch screens.
 */
export function MeetActivityRow({
	item,
	now,
	busy,
	onOpen,
	onToggleRead,
	onToggleSaved,
	onDismiss,
}: MeetActivityRowProps) {
	const unread = !item.readAt;
	const EventIcon = iconForActivity(item);
	const preview = item.excerpt || item.body;
	const timestamp =
		item.createdAt instanceof Date
			? item.createdAt.toISOString()
			: new Date(item.createdAt).toISOString();

	return (
		<li
			className={cn(
				"group/row relative flex min-h-14 items-start gap-3 border-b border-aether-hairline px-3 py-2 transition-colors last:border-b-0 sm:px-4",
				unread
					? "bg-aether-brand-subtle/25 before:absolute before:inset-y-1.5 before:left-0 before:w-[3px] before:rounded-r before:bg-aether-brand hover:bg-aether-brand-subtle/40"
					: "hover:bg-aether-tint/60 focus-within:bg-aether-tint/60",
			)}
		>
			<div className="relative mt-0.5 shrink-0">
				<MeetAvatar
					name={item.actor?.name ?? item.categoryLabel}
					image={item.actor?.image ?? null}
					size="sm"
				/>
				<span
					className="absolute -right-1 -bottom-1 inline-flex size-4 items-center justify-center rounded-full border border-aether-base bg-aether-recessed text-aether-subtle"
					aria-hidden="true"
				>
					<EventIcon className="size-2.5" />
				</span>
			</div>

			<div className="min-w-0 flex-1">
				<div className="flex min-w-0 items-center gap-1.5 text-[11px] leading-4">
					<span className="truncate font-semibold text-aether-default">
						{item.actor?.name ?? item.categoryLabel}
					</span>
					{item.actor && item.actor.type !== "user" && (
						<span className="shrink-0 rounded border border-aether-hairline bg-aether-recessed px-1 text-[10px] font-medium text-aether-subtle">
							{item.actor.type === "agent" ? "Agent" : "System"}
						</span>
					)}
					<span className="shrink-0 text-aether-subtle" aria-hidden="true">
						·
					</span>
					<span className="shrink-0 truncate text-aether-subtle">
						{item.eventLabel}
					</span>
					<span className="shrink-0 text-aether-subtle" aria-hidden="true">
						·
					</span>
					<span className="shrink-0 text-aether-subtle">
						{item.categoryLabel}
					</span>
					{item.savedAt && (
						<span className="inline-flex shrink-0 items-center gap-0.5 text-aether-subtle">
							<span aria-hidden="true">·</span>
							<BookmarkSimpleIcon
								className="size-3"
								weight="fill"
								aria-hidden="true"
							/>
							Saved
						</span>
					)}
				</div>

				<p className="mt-0.5 line-clamp-1 text-[13px] leading-5 text-aether-default">
					{unread && <span className="sr-only">Unread: </span>}
					{item.link ? (
						<Link
							href={item.link}
							onClick={() => {
								if (unread) onToggleRead(item);
							}}
							className={cn(
								"outline-none hover:underline focus-visible:rounded focus-visible:ring-2 focus-visible:ring-aether-brand",
								unread && "font-semibold",
							)}
						>
							{item.title}
						</Link>
					) : (
						<span className={cn(unread && "font-semibold")}>{item.title}</span>
					)}
				</p>

				{preview && (
					<p className="truncate text-xs leading-4 text-aether-subtle">
						{preview}
					</p>
				)}
			</div>

			<div className="flex shrink-0 items-center gap-1">
				<time
					dateTime={timestamp}
					title={formatActivityTimestamp(item.createdAt)}
					className="hidden text-[11px] leading-4 whitespace-nowrap text-aether-subtle sm:inline"
				>
					{formatRelativeActivityTime(item.createdAt, now)}
				</time>
				<div
					className={cn(
						"flex items-center gap-0.5 transition-opacity",
						"opacity-100 sm:opacity-0 sm:group-hover/row:opacity-100 sm:group-focus-within/row:opacity-100",
					)}
				>
					{item.link && (
						<Button
							variant="ghost"
							shape="square"
							size="xs"
							icon={ArrowSquareOutIcon}
							aria-label={`Open ${item.title}`}
							disabled={busy}
							onClick={() => onOpen(item)}
						/>
					)}
					<Button
						variant="ghost"
						shape="square"
						size="xs"
						icon={unread ? CheckIcon : EyeSlashIcon}
						aria-label={unread ? "Mark as read" : "Mark as unread"}
						disabled={busy}
						onClick={() => onToggleRead(item)}
					/>
					<Button
						variant="ghost"
						shape="square"
						size="xs"
						icon={BookmarkSimpleIcon}
						aria-label={item.savedAt ? "Remove from saved" : "Save activity"}
						disabled={busy}
						onClick={() => onToggleSaved(item)}
					/>
					<DropdownMenu>
						<DropdownMenu.Trigger>
							<Button
								variant="ghost"
								shape="square"
								size="xs"
								icon={DotsThreeIcon}
								aria-label={`More actions for ${item.title}`}
								disabled={busy}
							/>
						</DropdownMenu.Trigger>
						<DropdownMenu.Content align="end" className="w-52">
							{item.link && (
								<DropdownMenu.Item
									icon={ArrowSquareOutIcon}
									onSelect={() => onOpen(item)}
								>
									Open
								</DropdownMenu.Item>
							)}
							<DropdownMenu.Item
								icon={unread ? CheckIcon : EyeSlashIcon}
								onSelect={() => onToggleRead(item)}
							>
								{unread ? "Mark as read" : "Mark as unread"}
							</DropdownMenu.Item>
							<DropdownMenu.Item
								icon={BookmarkSimpleIcon}
								onSelect={() => onToggleSaved(item)}
							>
								{item.savedAt ? "Remove from saved" : "Save activity"}
							</DropdownMenu.Item>
							<DropdownMenu.Separator />
							<DropdownMenu.Item
								icon={TrashIcon}
								onSelect={() => onDismiss(item)}
							>
								Dismiss
							</DropdownMenu.Item>
						</DropdownMenu.Content>
					</DropdownMenu>
				</div>
			</div>
		</li>
	);
}
