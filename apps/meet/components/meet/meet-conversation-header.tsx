import { Button, Text, Tooltip, cn } from "@aether-meet/react";
import {
	ArrowSquareOutIcon,
	ArrowUpRightIcon,
	PhoneIcon,
	PlusIcon,
	UserPlusIcon,
	VideoCameraIcon,
} from "@phosphor-icons/react";
import Link from "next/link";
import { useRouter } from "next/router";
import * as React from "react";
import { toast } from "sonner";
import { MeetAvatar } from "./meet-avatar";
import { ConversationTabs } from "./meet-conversation-tabs";

/**
 * Teams-style conversation header shared by an open conversation and the
 * neutral /meet state. Avatar with presence dot, bold title, section tabs with
 * a bottom active underline, the joined call buttons and share/add/pop-out
 * shortcuts. Every control maps to a real route or an explicit handler.
 */
export function MeetConversationHeader({
	title,
	avatarName,
	avatarImage,
	onVideo,
	onCall,
	onShare,
	onAddPeople,
	onPopout,
	extraActions,
}: {
	title: string;
	avatarName?: string | null;
	avatarImage?: string | null;
	onVideo?: () => void;
	onCall?: () => void;
	onShare?: () => void;
	onAddPeople?: () => void;
	onPopout?: () => void;
	extraActions?: React.ReactNode;
}) {
	const router = useRouter();

	const handleShare = () => {
		if (onShare) {
			onShare();
			return;
		}
		try {
			void navigator.clipboard.writeText(window.location.href);
			toast.success("Link copied.");
		} catch {
			toast.error("Could not copy the link.");
		}
	};

	const handlePopout = () => {
		if (onPopout) {
			onPopout();
			return;
		}
		window.open(router.asPath, "_blank", "noopener,noreferrer");
	};

	const actionButtonClass = "text-aether-subtle";

	return (
		<header className="flex h-12 shrink-0 items-center gap-2 border-b border-aether-line bg-aether-base pl-3 sm:pl-4">
			<MeetAvatar
				name={avatarName ?? title}
				image={avatarImage ?? null}
				presence="available"
				size="sm"
			/>
			<Text
				variant="heading"
				as="h1"
				DANGEROUS_className="min-w-0 max-w-[36%] shrink truncate text-[15px] leading-5 font-semibold text-aether-default"
			>
				{title}
			</Text>

			<div className="flex h-full min-w-0 flex-1 items-center gap-0.5 overflow-hidden">
				<ConversationTabs />
				<Link
					href="/meet/apps"
					aria-label="Add a tab from Apps"
					className="flex h-full shrink-0 items-center px-1.5 text-aether-subtle outline-none transition-colors hover:text-aether-default focus-visible:ring-2 focus-visible:ring-aether-brand focus-visible:ring-inset"
				>
					<PlusIcon className="size-4" aria-hidden="true" />
				</Link>
			</div>

			<div className="flex shrink-0 items-center gap-1 pr-2 sm:gap-1.5 sm:pr-3">
				{extraActions}

				<div className="inline-flex items-center overflow-hidden rounded-md border border-aether-line bg-aether-base">
					<Tooltip
						content="Meetings"
						side="bottom"
						render={
							<span
								tabIndex={0}
								className="inline-flex outline-none focus-visible:ring-2 focus-visible:ring-aether-brand"
							/>
						}
					>
						{onVideo ? (
							<button
								type="button"
								aria-label="Meetings"
								onClick={onVideo}
								className="flex size-8 items-center justify-center text-aether-subtle outline-none transition-colors hover:bg-aether-tint hover:text-aether-default focus-visible:ring-2 focus-visible:ring-aether-brand"
							>
								<VideoCameraIcon className="size-4" aria-hidden="true" />
							</button>
						) : (
							<Link
								href="/meet/meetings"
								aria-label="Meetings"
								className="flex size-8 items-center justify-center text-aether-subtle outline-none transition-colors hover:bg-aether-tint hover:text-aether-default focus-visible:ring-2 focus-visible:ring-aether-brand"
							>
								<VideoCameraIcon className="size-4" aria-hidden="true" />
							</Link>
						)}
					</Tooltip>
					<Tooltip
						content="Calls"
						side="bottom"
						render={
							<span
								tabIndex={0}
								className="inline-flex border-l border-aether-line outline-none focus-visible:ring-2 focus-visible:ring-aether-brand"
							/>
						}
					>
						{onCall ? (
							<button
								type="button"
								aria-label="Calls"
								onClick={onCall}
								className="flex size-8 items-center justify-center border-l border-aether-line text-aether-subtle outline-none transition-colors hover:bg-aether-tint hover:text-aether-default focus-visible:ring-2 focus-visible:ring-aether-brand"
							>
								<PhoneIcon className="size-4" aria-hidden="true" />
							</button>
						) : (
							<Link
								href="/meet/calls"
								aria-label="Calls"
								className="flex size-8 items-center justify-center border-l border-aether-line text-aether-subtle outline-none transition-colors hover:bg-aether-tint hover:text-aether-default focus-visible:ring-2 focus-visible:ring-aether-brand"
							>
								<PhoneIcon className="size-4" aria-hidden="true" />
							</Link>
						)}
					</Tooltip>
				</div>

				<Tooltip
					content="Share conversation"
					side="bottom"
					render={
						<span
							tabIndex={0}
							className="hidden rounded-md outline-none focus-visible:ring-2 focus-visible:ring-aether-brand sm:inline-flex"
						/>
					}
				>
					<Button
						type="button"
						variant="ghost"
						shape="square"
						size="sm"
						icon={ArrowUpRightIcon}
						aria-label="Share conversation"
						className={cn(actionButtonClass, "hidden sm:inline-flex")}
						onClick={handleShare}
					/>
				</Tooltip>

				<Tooltip
					content="Add or view people"
					side="bottom"
					render={
						<span
							tabIndex={0}
							className="hidden rounded-md outline-none focus-visible:ring-2 focus-visible:ring-aether-brand sm:inline-flex"
						/>
					}
				>
					<Button
						type="button"
						variant="ghost"
						shape="square"
						size="sm"
						icon={UserPlusIcon}
						aria-label="Add or view people"
						className={cn(actionButtonClass, "hidden sm:inline-flex")}
						onClick={onAddPeople}
					/>
				</Tooltip>

				<Tooltip
					content="Open in new window"
					side="bottom"
					render={
						<span
							tabIndex={0}
							className="hidden rounded-md outline-none focus-visible:ring-2 focus-visible:ring-aether-brand sm:inline-flex"
						/>
					}
				>
					<Button
						type="button"
						variant="ghost"
						shape="square"
						size="sm"
						icon={ArrowSquareOutIcon}
						aria-label="Open in new window"
						className={cn(actionButtonClass, "hidden sm:inline-flex")}
						onClick={handlePopout}
					/>
				</Tooltip>
			</div>
		</header>
	);
}
