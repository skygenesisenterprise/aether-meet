import {
	Banner,
	Button,
	DropdownMenu,
	Empty,
	Input,
	Loader,
	SkeletonLine,
	Text,
	cn,
} from "@aether-meet/react";
import type { Icon } from "@phosphor-icons/react";
import {
	ArrowSquareOutIcon,
	BellIcon,
	BookmarkSimpleIcon,
	ChatCircleDotsIcon,
	CheckIcon,
	DotsThreeIcon,
	EyeSlashIcon,
	GearSixIcon,
	MagnifyingGlassIcon,
	MegaphoneIcon,
	PhoneIcon,
	PlusIcon,
	SmileyIcon,
	SparkleIcon,
	TrashIcon,
	UsersThreeIcon,
	VideoCameraIcon,
	WarningCircleIcon,
} from "@phosphor-icons/react";
import type { InfiniteData } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/router";
import * as React from "react";
import { toast } from "sonner";
import { api, type RouterInputs, type RouterOutputs } from "@/utils/api";
import { useMeetAccount } from "./meet-account-provider";
import {
	formatActivityTimestamp,
	formatRelativeActivityTime,
	groupActivitiesByDate,
} from "./meet-activity-utils";
import { MeetAvatar } from "./meet-avatar";

type ActivityItem = RouterOutputs["activity"]["list"]["items"][number];
type ActivityPage = RouterOutputs["activity"]["list"];
type ActivityInfiniteData = InfiniteData<ActivityPage, string | null>;
type ActivityFilterId = NonNullable<RouterInputs["activity"]["list"]["filter"]>;

interface FeedSnapshot {
	list: ActivityInfiniteData | undefined;
	unread: number | undefined;
}

function iconForActivity(item: ActivityItem): Icon {
	if (item.eventType.includes("mentioned")) return MegaphoneIcon;
	if (item.eventType.includes("replied")) return ChatCircleDotsIcon;
	if (item.eventType.includes("reacted")) return SmileyIcon;
	if (item.category === "channels") return MegaphoneIcon;
	if (item.category === "teams") return UsersThreeIcon;
	if (item.category === "meetings") return VideoCameraIcon;
	if (item.category === "calls") return PhoneIcon;
	if (item.category === "copilot") return SparkleIcon;
	return ChatCircleDotsIcon;
}

function updateInfiniteItems(
	data: ActivityInfiniteData,
	updater: (items: ActivityItem[]) => ActivityItem[],
): ActivityInfiniteData {
	return {
		...data,
		pages: data.pages.map((page) => ({
			...page,
			items: updater(page.items),
		})),
	};
}

/**
 * Activity Center: normalized feed from the server activity API with
 * server-backed filters, cursor pagination, read/unread, saved and dismissed
 * states, optimistic feedback and a compact Teams-style timeline.
 */
export function MeetActivityCenter() {
	const router = useRouter();
	const utils = api.useUtils();
	const { activeOrganizationId, organizations } = useMeetAccount();
	const activeOrganization =
		organizations.find((organization) => organization.id === activeOrganizationId) ??
		null;

	const filtersQuery = api.activity.filters.useQuery(undefined, {
		staleTime: 300_000,
		retry: false,
	});
	const filterOptions = React.useMemo(
		() =>
			filtersQuery.data ?? [
				{ id: "all" as ActivityFilterId, label: "All" },
				{ id: "unread" as ActivityFilterId, label: "Unread" },
			],
		[filtersQuery.data],
	);
	const rawFilter =
		typeof router.query.filter === "string" ? router.query.filter : "all";
	const activeFilter: ActivityFilterId =
		filterOptions.find((filter) => filter.id === rawFilter)?.id ?? "all";

	const [searchInput, setSearchInput] = React.useState("");
	const [debouncedSearch, setDebouncedSearch] = React.useState("");
	React.useEffect(() => {
		const timer = window.setTimeout(
			() => setDebouncedSearch(searchInput.trim()),
			300,
		);
		return () => window.clearTimeout(timer);
	}, [searchInput]);

	const [now, setNow] = React.useState(() => new Date());
	React.useEffect(() => {
		const timer = window.setInterval(() => setNow(new Date()), 60_000);
		return () => window.clearInterval(timer);
	}, []);

	const listInput = React.useMemo(
		() => ({
			filter: activeFilter,
			search: debouncedSearch || undefined,
			limit: 30,
		}),
		[activeFilter, debouncedSearch],
	);

	const listQuery = api.activity.list.useInfiniteQuery(listInput, {
		getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
		refetchInterval: 8000,
		retry: false,
	});
	const unreadQuery = api.activity.unreadCount.useQuery(undefined, {
		refetchInterval: 6000,
		retry: false,
	});

	const markReadMutation = api.activity.markRead.useMutation();
	const markUnreadMutation = api.activity.markUnread.useMutation();
	const markAllMutation = api.activity.markAllRead.useMutation();
	const setSavedMutation = api.activity.setSaved.useMutation();
	const setArchivedMutation = api.activity.setArchived.useMutation();

	const unreadCount =
		unreadQuery.data ?? listQuery.data?.pages[0]?.unreadCount ?? 0;

	const items = React.useMemo(() => {
		const seen = new Set<string>();
		const all = (listQuery.data?.pages ?? []).flatMap((page) => page.items);
		return all.filter((item) => {
			if (seen.has(item.id)) return false;
			seen.add(item.id);
			// Optimistic read state removes the row from the Unread view before
			// the server invalidation finishes.
			if (activeFilter === "unread" && item.readAt) return false;
			return true;
		});
	}, [listQuery.data, activeFilter]);

	const groups = React.useMemo(
		() => groupActivitiesByDate(items, now),
		[items, now],
	);

	const invalidateActivity = React.useCallback(async () => {
		await Promise.all([
			utils.activity.list.invalidate(),
			utils.activity.unreadCount.invalidate(),
		]);
	}, [utils]);

	const takeSnapshot = React.useCallback(
		(): FeedSnapshot => ({
			list: utils.activity.list.getInfiniteData(listInput),
			unread: utils.activity.unreadCount.getData(),
		}),
		[listInput, utils],
	);

	const restoreSnapshot = React.useCallback(
		(snapshot: FeedSnapshot) => {
			if (snapshot.list) {
				utils.activity.list.setInfiniteData(listInput, snapshot.list);
			}
			if (typeof snapshot.unread === "number") {
				utils.activity.unreadCount.setData(undefined, snapshot.unread);
			}
		},
		[listInput, utils],
	);

	const patchItem = React.useCallback(
		(activityId: string, patch: Partial<ActivityItem>) => {
			utils.activity.list.setInfiniteData(listInput, (old) =>
				old
					? updateInfiniteItems(old, (pageItems) =>
							pageItems.map((item) =>
								item.id === activityId ? { ...item, ...patch } : item,
							),
						)
					: old,
			);
		},
		[listInput, utils],
	);

	const removeItem = React.useCallback(
		(activityId: string) => {
			utils.activity.list.setInfiniteData(listInput, (old) =>
				old
					? updateInfiniteItems(old, (pageItems) =>
							pageItems.filter((item) => item.id !== activityId),
						)
					: old,
			);
		},
		[listInput, utils],
	);

	const adjustUnreadCount = React.useCallback(
		(delta: number) => {
			utils.activity.unreadCount.setData(undefined, (current) =>
				Math.max(0, (current ?? 0) + delta),
			);
		},
		[utils],
	);

	// Prevents duplicate requests when a user clicks an action twice quickly.
	const busyRef = React.useRef<Set<string>>(new Set());
	const [busyIds, setBusyIds] = React.useState<Set<string>>(new Set());
	const syncBusy = React.useCallback(() => {
		setBusyIds(new Set(busyRef.current));
	}, []);

	const runItemAction = React.useCallback(
		async (activityId: string, task: () => Promise<void>) => {
			if (busyRef.current.has(activityId)) return;
			busyRef.current.add(activityId);
			syncBusy();
			try {
				await task();
			} finally {
				busyRef.current.delete(activityId);
				syncBusy();
			}
		},
		[syncBusy],
	);

	const errorMessage = (error: unknown, fallback: string) =>
		error instanceof Error && error.message ? error.message : fallback;

	const changeReadState = React.useCallback(
		(item: ActivityItem, read: boolean) =>
			runItemAction(item.id, async () => {
				if (Boolean(item.readAt) === read) return;
				const snapshot = takeSnapshot();
				patchItem(item.id, { readAt: read ? new Date() : null });
				adjustUnreadCount(read ? -1 : 1);
				try {
					await (read ? markReadMutation : markUnreadMutation).mutateAsync({
						activityId: item.id,
					});
					await invalidateActivity();
				} catch (error) {
					restoreSnapshot(snapshot);
					toast.error(errorMessage(error, "Could not update the activity."));
				}
			}),
		[
			adjustUnreadCount,
			invalidateActivity,
			markReadMutation,
			markUnreadMutation,
			patchItem,
			restoreSnapshot,
			runItemAction,
			takeSnapshot,
		],
	);

	const changeSaved = React.useCallback(
		(item: ActivityItem, saved: boolean) =>
			runItemAction(item.id, async () => {
				const snapshot = takeSnapshot();
				patchItem(item.id, { savedAt: saved ? new Date() : null });
				try {
					await setSavedMutation.mutateAsync({
						activityId: item.id,
						saved,
					});
					await invalidateActivity();
				} catch (error) {
					restoreSnapshot(snapshot);
					toast.error(errorMessage(error, "Could not update the activity."));
				}
			}),
		[
			invalidateActivity,
			patchItem,
			restoreSnapshot,
			runItemAction,
			setSavedMutation,
			takeSnapshot,
		],
	);

	const dismissItem = React.useCallback(
		(item: ActivityItem) =>
			runItemAction(item.id, async () => {
				const snapshot = takeSnapshot();
				removeItem(item.id);
				if (!item.readAt) adjustUnreadCount(-1);
				try {
					await setArchivedMutation.mutateAsync({
						activityId: item.id,
						archived: true,
					});
					toast.success("Activity dismissed.");
					await invalidateActivity();
				} catch (error) {
					restoreSnapshot(snapshot);
					toast.error(errorMessage(error, "Could not dismiss the activity."));
				}
			}),
		[
			adjustUnreadCount,
			invalidateActivity,
			removeItem,
			restoreSnapshot,
			runItemAction,
			setArchivedMutation,
			takeSnapshot,
		],
	);

	const markAllRead = React.useCallback(async () => {
		if (unreadCount === 0 || markAllMutation.isPending) return;
		const snapshot = takeSnapshot();
		const readAt = new Date();
		utils.activity.list.setInfiniteData(listInput, (old) =>
			old
				? updateInfiniteItems(old, (pageItems) =>
						pageItems.map((item) =>
							item.readAt ? item : { ...item, readAt },
						),
					)
				: old,
		);
		utils.activity.unreadCount.setData(undefined, 0);
		try {
			await markAllMutation.mutateAsync();
			toast.success("All activities marked as read.");
			await invalidateActivity();
		} catch (error) {
			restoreSnapshot(snapshot);
			toast.error(
				errorMessage(error, "Could not mark all activities as read."),
			);
		}
	}, [
		invalidateActivity,
		listInput,
		markAllMutation,
		restoreSnapshot,
		takeSnapshot,
		unreadCount,
		utils.activity.list,
		utils.activity.unreadCount,
	]);

	const openItem = (item: ActivityItem) => {
		if (!item.link) return;
		if (!item.readAt) void changeReadState(item, true);
		void router.push(item.link);
	};

	const filterHref = (filterId: ActivityFilterId) =>
		filterId === "all"
			? "/meet/activity"
			: { pathname: "/meet/activity", query: { filter: filterId } };

	const hasActiveSearch = debouncedSearch.length > 0;
	const isFiltered = activeFilter !== "all" || hasActiveSearch;
	const clearFilters = () => {
		setSearchInput("");
		void router.push("/meet/activity", undefined, {
			shallow: true,
			scroll: false,
		});
	};

	return (
		<div className="flex h-full min-h-0 flex-1 flex-col bg-aether-base">
			<header className="flex shrink-0 flex-col gap-2 border-b border-aether-line bg-aether-base px-3 pt-2.5 pb-2 sm:px-4">
				<div className="flex flex-wrap items-center gap-2">
					<span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-aether-brand-subtle text-aether-brand">
						<BellIcon className="size-4" aria-hidden="true" />
					</span>
					<div className="min-w-0">
						<Text
							variant="heading"
							as="h1"
							DANGEROUS_className="text-sm leading-5 font-semibold text-aether-default"
						>
							Activity
						</Text>
						<p className="text-[11px] leading-4 text-aether-subtle">
							{unreadCount > 0
								? `${unreadCount} unread`
								: "You're all caught up."}
						</p>
					</div>
					<div className="ml-auto flex flex-wrap items-center justify-end gap-1.5">
						<div className="relative">
							<MagnifyingGlassIcon
								className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-aether-subtle"
								aria-hidden="true"
							/>
							<Input
								size="sm"
								aria-label="Search activity"
								placeholder="Search activity"
								value={searchInput}
								onChange={(event) => setSearchInput(event.target.value)}
								className="w-44 pl-8 sm:w-60"
							/>
						</div>
						<Button
							variant="secondary"
							size="sm"
							icon={GearSixIcon}
							className="w-auto"
							onClick={() =>
								void router.push("/meet/settings#notifications")
							}
						>
							Notification settings
						</Button>
						<Button
							variant="primary"
							size="sm"
							icon={CheckIcon}
							className="w-auto"
							loading={markAllMutation.isPending}
							disabled={unreadCount === 0 || markAllMutation.isPending}
							onClick={() => void markAllRead()}
						>
							Mark all read
						</Button>
					</div>
				</div>

				<nav
					aria-label="Activity filters"
					className="flex items-center gap-1 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
				>
					{filterOptions.map((filter) => {
						const active = filter.id === activeFilter;
						return (
							<Link
								key={filter.id}
								href={filterHref(filter.id)}
								shallow
								scroll={false}
								aria-current={active ? "page" : undefined}
								className={cn(
									"inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full border px-2.5 text-xs outline-none transition-colors focus-visible:ring-2 focus-visible:ring-aether-brand",
									active
										? "border-aether-brand/40 bg-aether-brand-subtle font-medium text-aether-brand"
										: "border-transparent text-aether-subtle hover:bg-aether-tint hover:text-aether-default",
								)}
							>
								{filter.label}
								{filter.id === "unread" && unreadCount > 0 && (
									<span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-aether-brand px-1 text-[10px] leading-none font-semibold text-aether-white tabular-nums">
										{unreadCount > 99 ? "99+" : unreadCount}
									</span>
								)}
							</Link>
						);
					})}
				</nav>
			</header>

			<div className="min-h-0 flex-1 overflow-y-auto">
				<div className="mx-auto w-full max-w-4xl px-2 py-3 sm:px-4">
					{listQuery.isLoading && (
						<div
							className="flex flex-col gap-2 px-1 py-2"
							role="status"
							aria-live="polite"
						>
							<div className="flex items-center gap-2">
								<Loader size={14} />
								<Text variant="secondary" size="sm" as="span">
									Loading activity
								</Text>
							</div>
							{[0, 1, 2, 3].map((row) => (
								<div
									key={row}
									className="flex items-start gap-3 rounded-lg border border-aether-hairline px-3 py-2.5"
								>
									<SkeletonLine className="size-8 shrink-0 rounded-full" />
									<div className="flex min-w-0 flex-1 flex-col gap-1.5">
										<SkeletonLine className="h-3.5 w-2/3" />
										<SkeletonLine className="h-3 w-5/6" />
									</div>
								</div>
							))}
						</div>
					)}

					{!listQuery.isLoading && listQuery.isError && !listQuery.data && (
						<div className="mx-auto max-w-md py-8">
							<Banner
								variant="error"
								size="sm"
								icon={<WarningCircleIcon className="size-4" />}
								description={
									listQuery.error.message ||
									"Could not load activity. Check your connection and try again."
								}
							/>
							<Button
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
						items.length === 0 && (
							<Empty
								size="base"
								className="mx-auto max-w-xl"
								icon={
									<BellIcon
										className="size-10 text-aether-subtle"
										aria-hidden="true"
									/>
								}
								title={
									isFiltered
										? "No matching activity"
										: "You're all caught up."
								}
								description={
									isFiltered
										? "Try another filter or search term to find workspace updates."
										: "Important updates, mentions and activity from your workspace will appear here."
								}
								contents={
									isFiltered ? (
										<Button
											variant="secondary"
											size="sm"
											className="w-auto"
											onClick={clearFilters}
										>
											Show all activity
										</Button>
									) : undefined
								}
							/>
						)}

					{!listQuery.isLoading && !listQuery.isError && items.length > 0 && (
						<div className="flex flex-col gap-3">
							{listQuery.isError && (
								<Banner
									variant="error"
									size="sm"
									icon={<WarningCircleIcon className="size-4" />}
									description="Could not refresh activity. Showing the last loaded items."
								/>
							)}
							{groups.map((group) => (
								<section
									key={group.key}
									aria-label={group.label}
									className="flex flex-col"
								>
									<h2 className="px-2 pb-1 text-[11px] font-semibold text-aether-subtle">
										{group.label}
									</h2>
									<ul className="overflow-hidden rounded-lg border border-aether-line bg-aether-base">
										{group.items.map((item) => {
											const unread = !item.readAt;
											const busy = busyIds.has(item.id);
											const EventIcon = iconForActivity(item);
											return (
												<li
													key={item.id}
													className={cn(
														"group/row relative flex items-start gap-3 border-b border-aether-hairline px-3 py-2.5 last:border-b-0",
														unread
															? "bg-aether-brand-subtle/35"
															: "hover:bg-aether-tint/50",
													)}
												>
													{unread && (
														<span
															className="absolute top-1/2 left-1 h-2 w-2 -translate-y-1/2 rounded-full bg-aether-brand"
															aria-hidden="true"
														/>
													)}
													<div className="relative ml-1.5 shrink-0">
														<MeetAvatar
															name={item.actor?.name ?? item.categoryLabel}
															image={item.actor?.image ?? null}
															size="sm"
														/>
														<span className="absolute -right-1 -bottom-1 inline-flex size-4 items-center justify-center rounded-full border border-aether-base bg-aether-base text-aether-subtle">
															<EventIcon
																className="size-2.5"
																aria-hidden="true"
															/>
														</span>
													</div>

													<div className="min-w-0 flex-1">
														<p className="text-sm leading-5 text-aether-default">
															{unread && (
																<span className="sr-only">Unread: </span>
															)}
															{item.actor && (
																<>
																	<span className="font-semibold">
																		{item.actor.name}
																	</span>
																	{item.actor.type !== "user" && (
																		<span className="ml-1.5 inline-flex h-4 items-center rounded border border-aether-hairline bg-aether-recessed px-1 text-[10px] font-medium text-aether-subtle">
																			{item.actor.type === "agent"
																				? "Agent"
																				: "System"}
																		</span>
																	)}{" "}
																</>
															)}
															{item.link ? (
																<Link
																	href={item.link}
																	onClick={() => {
																		if (!item.readAt)
																			void changeReadState(item, true);
																	}}
																	className={cn(
																		"outline-none hover:underline focus-visible:rounded focus-visible:ring-2 focus-visible:ring-aether-brand",
																		unread && "font-medium",
																	)}
																>
																	{item.title}
																</Link>
															) : (
																<span className={cn(unread && "font-medium")}>
																	{item.title}
																</span>
															)}
														</p>
														{(item.excerpt || item.body) && (
															<p className="mt-0.5 line-clamp-2 text-xs leading-5 text-aether-subtle">
																{item.excerpt || item.body}
															</p>
														)}
														<div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-aether-subtle">
															<span>{item.eventLabel}</span>
															<span aria-hidden="true">·</span>
															<span>{item.categoryLabel}</span>
															{activeOrganization && (
																<>
																	<span aria-hidden="true">·</span>
																	<span className="truncate">
																		{activeOrganization.name}
																	</span>
																</>
															)}
															<span aria-hidden="true">·</span>
															<time
																dateTime={
																	item.createdAt instanceof Date
																		? item.createdAt.toISOString()
																		: new Date(item.createdAt).toISOString()
																}
																title={formatActivityTimestamp(item.createdAt)}
															>
																{formatRelativeActivityTime(item.createdAt, now)}
															</time>
															{item.savedAt && (
																<>
																	<span aria-hidden="true">·</span>
																	<span className="inline-flex items-center gap-1">
																		<BookmarkSimpleIcon
																			className="size-3"
																			aria-hidden="true"
																		/>
																		Saved
																	</span>
																</>
															)}
														</div>
													</div>

													<div className="flex shrink-0 items-center gap-0.5">
														{item.link && (
															<Button
																variant="ghost"
																shape="square"
																size="sm"
																icon={ArrowSquareOutIcon}
																aria-label={`Open ${item.title}`}
																disabled={busy}
																onClick={() => openItem(item)}
															/>
														)}
														<DropdownMenu>
															<DropdownMenu.Trigger>
																<Button
																	variant="ghost"
																	shape="square"
																	size="sm"
																	icon={DotsThreeIcon}
																	aria-label={`Actions for ${item.title}`}
																	disabled={busy}
																/>
															</DropdownMenu.Trigger>
															<DropdownMenu.Content align="end" className="w-52">
																{item.link && (
																	<DropdownMenu.Item
																		icon={ArrowSquareOutIcon}
																		onClick={() => openItem(item)}
																	>
																		Open
																	</DropdownMenu.Item>
																)}
																<DropdownMenu.Item
																	icon={unread ? CheckIcon : EyeSlashIcon}
																	onClick={() =>
																		void changeReadState(item, unread)
																	}
																>
																	{unread ? "Mark as read" : "Mark as unread"}
																</DropdownMenu.Item>
																<DropdownMenu.Item
																	icon={BookmarkSimpleIcon}
																	onClick={() =>
																		void changeSaved(item, !item.savedAt)
																	}
																>
																	{item.savedAt ? "Remove from saved" : "Save activity"}
																</DropdownMenu.Item>
																<DropdownMenu.Item
																	icon={TrashIcon}
																	onClick={() => void dismissItem(item)}
																>
																	Dismiss
																</DropdownMenu.Item>
															</DropdownMenu.Content>
														</DropdownMenu>
													</div>
												</li>
											);
										})}
									</ul>
								</section>
							))}

							{listQuery.hasNextPage && (
								<div className="flex justify-center py-2">
									<Button
										variant="secondary"
										size="sm"
										icon={PlusIcon}
										className="w-auto"
										loading={listQuery.isFetchingNextPage}
										onClick={() => void listQuery.fetchNextPage()}
									>
										Load older activity
									</Button>
								</div>
							)}
						</div>
					)}
				</div>
			</div>
		</div>
	);
}
