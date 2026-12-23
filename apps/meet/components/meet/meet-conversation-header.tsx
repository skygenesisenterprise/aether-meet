import { Button, Text, Tooltip, cn } from "@aether-meet/react";
import {
	ArrowSquareOutIcon,
	ExportIcon,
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
import {
	CONTEXTUAL_TAB_UNAVAILABLE,
	ConversationTabs,
} from "./meet-conversation-tabs";

/**
 * Teams-style conversation header shared by an open conversation and the
 * neutral /meet state. Avatar with presence dot only when a person is given,
 * bold title, section tabs with a bottom active underline, the joined call
 * buttons and share/add/pop-out shortcuts. Every control maps to a real route
 * or an explicit handler.
 */
export function MeetConversationHeader({
	title,
	avatarName,
	avatarImage,
	chatTabLabel,
	contextualTabsDisabled = false,
	headerUnavailable = false,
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
	chatTabLabel?: string;
	contextualTabsDisabled?: boolean;
	headerUnavailable?: boolean;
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
	const unavailable = headerUnavailable;
	const disabledClass = unavailable ? "cursor-not-allowed opacity-60" : undefined;

	return (
		<header className="flex h-12 shrink-0 items-center gap-2 border-b border-aether-line bg-aether-base pl-3 sm:pl-4">
			<div className="flex min-w-0 shrink items-center gap-2">
				{(avatarName || avatarImage) && (
					<MeetAvatar
						name={avatarName ?? title}
						image={avatarImage ?? null}
						presence="available"
						size="sm"
					/>
				)}
				<Text
					variant="heading"
					as="h1"
					DANGEROUS_className="min-w-0 max-w-[240px] shrink truncate text-base leading-6 font-semibold tracking-[-0.01em] text-aether-default"
				>
					{title}
				</Text>
			</div>

			<div className="flex h-full min-w-0 flex-1 items-center gap-0.5 overflow-hidden">
				<ConversationTabs
					chatLabel={chatTabLabel}
					contextualTabsDisabled={contextualTabsDisabled}
				/>
				{unavailable ? (
					<Tooltip
						content={CONTEXTUAL_TAB_UNAVAILABLE}
						side="bottom"
						render={
							<span
								tabIndex={0}
								className="inline-flex h-full items-center outline-none focus-visible:ring-2 focus-visible:ring-aether-brand focus-visible:ring-inset"
							/>
						}
					>
						<span
							aria-disabled="true"
							aria-label="Add a tab from Apps"
							className="flex h-full shrink-0 cursor-not-allowed items-center px-1.5 text-aether-subtle opacity-60"
						>
							<PlusIcon className="size-4" aria-hidden="true" />
						</span>
					</Tooltip>
				) : (
					<Link
						href="/meet/apps"
						aria-label="Add a tab from Apps"
						className="flex h-full shrink-0 items-center px-1.5 text-aether-subtle outline-none transition-colors hover:text-aether-default focus-visible:ring-2 focus-visible:ring-aether-brand focus-visible:ring-inset"
					>
						<PlusIcon className="size-4" aria-hidden="true" />
					</Link>
				)}
			</div>

			<div className="flex shrink-0 items-center gap-1 pr-2 sm:gap-1.5 sm:pr-3">
				{extraActions}

				<div className="inline-flex items-center overflow-hidden rounded-md border border-aether-line bg-aether-base">
					<Tooltip
						content={unavailable ? CONTEXTUAL_TAB_UNAVAILABLE : "Meetings"}
						side="bottom"
						render={
							<span
								tabIndex={0}
								className="inline-flex outline-none focus-visible:ring-2 focus-visible:ring-aether-brand"
							/>
						}
					>
						{onVideo || unavailable ? (
							<button
								type="button"
								aria-label="Meetings"
								disabled={unavailable}
								onClick={unavailable ? undefined : onVideo}
								className={cn(
									"flex size-8 items-center justify-center text-aether-subtle outline-none transition-colors hover:bg-aether-tint hover:text-aether-default focus-visible:ring-2 focus-visible:ring-aether-brand",
									disabledClass,
								)}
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
						content={unavailable ? CONTEXTUAL_TAB_UNAVAILABLE : "Calls"}
						side="bottom"
						render={
							<span
								tabIndex={0}
								className="inline-flex border-l border-aether-line outline-none focus-visible:ring-2 focus-visible:ring-aether-brand"
							/>
						}
					>
						{onCall || unavailable ? (
							<button
								type="button"
								aria-label="Calls"
								disabled={unavailable}
								onClick={unavailable ? undefined : onCall}
								className={cn(
									"flex size-8 items-center justify-center border-l border-aether-line text-aether-subtle outline-none transition-colors hover:bg-aether-tint hover:text-aether-default focus-visible:ring-2 focus-visible:ring-aether-brand",
									disabledClass,
								)}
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
					content={
						unavailable ? CONTEXTUAL_TAB_UNAVAILABLE : "Share conversation"
					}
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
						icon={ExportIcon}
						aria-label="Share conversation"
						className={cn(actionButtonClass, "hidden sm:inline-flex", disabledClass)}
						disabled={unavailable}
						onClick={unavailable ? undefined : handleShare}
					/>
				</Tooltip>

				<Tooltip
					content={
						unavailable ? CONTEXTUAL_TAB_UNAVAILABLE : "Add or view people"
					}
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
						className={cn(actionButtonClass, "hidden sm:inline-flex", disabledClass)}
						disabled={unavailable}
						onClick={unavailable ? undefined : onAddPeople}
					/>
				</Tooltip>

				<Tooltip
					content={
						unavailable ? CONTEXTUAL_TAB_UNAVAILABLE : "Open in new window"
					}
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
						className={cn(actionButtonClass, "hidden sm:inline-flex", disabledClass)}
						disabled={unavailable}
						onClick={unavailable ? undefined : handlePopout}
					/>
				</Tooltip>
			</div>
		</header>
	);
}
