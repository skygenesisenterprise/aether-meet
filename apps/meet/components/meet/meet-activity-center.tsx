import {
	Banner,
	Button,
	cn,
	DropdownMenu,
	Empty,
	Input,
	Loader,
	SkeletonLine,
	Text,
} from "@aether-meet/react";
import {
	ArrowCounterClockwiseIcon,
	BellIcon,
	CheckIcon,
	DotsThreeIcon,
	GearSixIcon,
	MagnifyingGlassIcon,
	WarningCircleIcon,
	XIcon,
} from "@phosphor-icons/react";
import type { InfiniteData } from "@tanstack/react-query";
import { useRouter } from "next/router";
import * as React from "react";
import { toast } from "sonner";
import { api, type RouterInputs, type RouterOutputs } from "@/utils/api";
import { useMeetAccount } from "./meet-account-provider";
import { MeetActivityRow } from "./meet-activity-row";
import {
	ACTIVITY_SETTINGS_PARAM,
	closeActivityNotificationSettings,
	openActivityNotificationSettings,
	updateActivityQuery,
} from "./meet-activity-url";
import {
	type ActivityViewFilter,
	groupActivitiesByDate,
	matchesActivityView,
} from "./meet-activity-utils";
import { MeetActivityViewBar } from "./meet-activity-view-bar";
import { MeetNotificationSettingsDialog } from "./meet-notification-settings-dialog";

type ActivityItem = RouterOutputs["activity"]["list"]["items"][number];
type ActivityPage = RouterOutputs["activity"]["list"];
type ActivityInfiniteData = InfiniteData<ActivityPage, string | null>;
type ActivityFilterId = NonNullable<RouterInputs["activity"]["list"]["filter"]>;

interface FeedSnapshot {
	list: ActivityInfiniteData | undefined;
	unread: number | undefined;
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
 * Activity feed: server-backed notifications displayed as a dense, chronological
 * timeline with category navigation in the sidebar and view filters above.
 */
export function MeetActivityCenter() {
	const router = useRouter();
	const utils = api.useUtils();
	const { activeOrganizationId, organizations } = useMeetAccount();
	const activeOrganization =
		organizations.find(
			(organization) => organization.id === activeOrganizationId,
		) ?? null;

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
	const activeFilterLabel =
		filterOptions.find((filter) => filter.id === activeFilter)?.label ?? "All";

	const [view, setView] = React.useState<ActivityViewFilter>("all");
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

	const visibleItems = React.useMemo(
		() => items.filter((item) => matchesActivityView(item, view, now)),
		[items, view, now],
	);

	const groups = React.useMemo(
		() => groupActivitiesByDate(visibleItems, now),
		[visibleItems, now],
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

	const toggleReadState = React.useCallback(
		(item: ActivityItem) => changeReadState(item, !item.readAt),
		[changeReadState],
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

	const toggleSaved = React.useCallback(
		(item: ActivityItem) => changeSaved(item, !item.savedAt),
		[changeSaved],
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
						pageItems.map((item) => (item.readAt ? item : { ...item, readAt })),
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

	const hasActiveSearch = debouncedSearch.length > 0;
	const isFiltered =
		activeFilter !== "all" || view !== "all" || hasActiveSearch;
	const clearFilters = () => {
		setSearchInput("");
		setView("all");
		updateActivityQuery(router, { filter: null });
	};

	const settingsOpen =
		router.query[ACTIVITY_SETTINGS_PARAM] === "notifications";

	const emptyState = hasActiveSearch
		? {
				title: `No results for “${debouncedSearch}”`,
				description: "Try a different name or keyword, or clear the search.",
				action: "Clear search",
			}
		: view === "unread"
			? {
					title: "No unread activity",
					description:
						"You're all caught up — everything in this view has been read.",
					action: "Show all activity",
				}
			: view === "saved"
				? {
						title: "No saved activity",
						description:
							"Use the bookmark action on any notification to keep it here.",
						action: "Show all activity",
					}
				: activeFilter !== "all"
					? {
							title: `No ${activeFilterLabel.toLowerCase()} activity`,
							description:
								"Nothing matches this category right now. Try another category or clear the filter.",
							action: "Show all activity",
						}
					: view !== "all"
						? {
								title: "No activity in this period",
								description:
									"Try a different time range to see older notifications.",
								action: "Show all activity",
							}
						: {
								title: "You're all caught up.",
								description:
									"Mentions, replies, reactions and other workspace activity will appear here.",
								action: undefined,
							};

	return (
		<div className="flex h-full min-h-0 flex-1 flex-col bg-aether-base">
			<header className="flex h-12 shrink-0 items-center gap-2 border-b border-aether-line bg-aether-base px-3 sm:px-4">
				<div className="flex min-w-0 items-baseline gap-2">
					<h1 className="truncate text-sm font-semibold text-aether-default">
						Activity
					</h1>
					<span className="hidden truncate text-[11px] text-aether-subtle sm:inline">
						{activeOrganization ? `${activeOrganization.name} · ` : ""}
						{unreadCount > 0 ? `${unreadCount} unread` : "All caught up"}
					</span>
				</div>

				<div className="ml-auto flex shrink-0 items-center gap-1.5">
					<div className="relative">
						<MagnifyingGlassIcon
							className="pointer-events-none absolute top-1/2 left-2 size-3.5 -translate-y-1/2 text-aether-subtle"
							aria-hidden="true"
						/>
						<Input
							size="sm"
							aria-label="Search activity"
							placeholder="Search activity"
							value={searchInput}
							onChange={(event) => setSearchInput(event.target.value)}
							className="w-36 pl-7 sm:w-56"
						/>
						{searchInput && (
							<button
								type="button"
								aria-label="Clear search"
								onClick={() => setSearchInput("")}
								className="absolute top-1/2 right-1.5 -translate-y-1/2 rounded p-0.5 text-aether-subtle outline-none hover:text-aether-default focus-visible:ring-2 focus-visible:ring-aether-brand"
							>
								<XIcon className="size-3.5" aria-hidden="true" />
							</button>
						)}
					</div>

					<Button
						variant="ghost"
						shape="square"
						size="sm"
						icon={GearSixIcon}
						aria-label="Notification settings"
						onClick={() => openActivityNotificationSettings(router)}
					/>

					<DropdownMenu>
						<DropdownMenu.Trigger>
							<Button
								variant="ghost"
								shape="square"
								size="sm"
								icon={DotsThreeIcon}
								aria-label="More activity options"
							/>
						</DropdownMenu.Trigger>
						<DropdownMenu.Content align="end" className="w-52">
							<DropdownMenu.Item
								icon={CheckIcon}
								disabled={unreadCount === 0 || markAllMutation.isPending}
								onSelect={() => void markAllRead()}
							>
								Mark all as read
							</DropdownMenu.Item>
							<DropdownMenu.Item
								icon={ArrowCounterClockwiseIcon}
								onSelect={() => void invalidateActivity()}
							>
								Refresh
							</DropdownMenu.Item>
							<DropdownMenu.Separator />
							<DropdownMenu.Item
								icon={GearSixIcon}
								onSelect={() => openActivityNotificationSettings(router)}
							>
								Notification settings
							</DropdownMenu.Item>
						</DropdownMenu.Content>
					</DropdownMenu>
				</div>
			</header>

			<MeetActivityViewBar
				value={view}
				unreadCount={unreadCount}
				onChange={setView}
				onOpenNotificationSettings={() =>
					openActivityNotificationSettings(router)
				}
			/>

			<div className="min-h-0 flex-1 overflow-y-auto">
				{listQuery.isLoading && (
					<div
						className="flex flex-col gap-2 px-3 py-3 sm:px-4"
						role="status"
						aria-live="polite"
					>
						<div className="flex items-center gap-2 pb-1">
							<Loader size={14} />
							<Text variant="secondary" size="sm" as="span">
								Loading activity
							</Text>
						</div>
						{[0, 1, 2, 3].map((row) => (
							<div key={row} className="flex items-start gap-3 py-2">
								<SkeletonLine className="size-8 shrink-0 rounded-full" />
								<div className="flex min-w-0 flex-1 flex-col gap-1.5">
									<SkeletonLine className="h-3 w-1/3" />
									<SkeletonLine className="h-3.5 w-2/3" />
									<SkeletonLine className="h-3 w-1/2" />
								</div>
							</div>
						))}
					</div>
				)}

				{!listQuery.isLoading && listQuery.isError && !listQuery.data && (
					<div className="mx-auto max-w-md px-4 py-8">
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
					visibleItems.length === 0 && (
						<Empty
							size="base"
							className={cn(
								"mx-auto mt-8 max-w-md border-0 bg-transparent",
								"shadow-none",
							)}
							icon={
								<BellIcon
									className="size-9 text-aether-subtle"
									aria-hidden="true"
								/>
							}
							title={emptyState.title}
							description={emptyState.description}
							contents={
								hasActiveSearch ? (
									<Button
										variant="secondary"
										size="sm"
										className="w-auto"
										onClick={() => setSearchInput("")}
									>
										{emptyState.action}
									</Button>
								) : isFiltered ? (
									<Button
										variant="secondary"
										size="sm"
										className="w-auto"
										onClick={clearFilters}
									>
										{emptyState.action}
									</Button>
								) : undefined
							}
						/>
					)}

				{!listQuery.isLoading && !listQuery.isError && groups.length > 0 && (
					<div className="flex flex-col">
						{listQuery.isError && (
							<div className="px-3 pt-2 sm:px-4">
								<Banner
									variant="error"
									size="sm"
									icon={<WarningCircleIcon className="size-4" />}
									description="Could not refresh activity. Showing the last loaded items."
								/>
							</div>
						)}
						{groups.map((group) => (
							<section key={group.key} aria-label={group.label}>
								<h2 className="sticky top-0 z-10 flex h-8 items-center border-b border-aether-hairline bg-aether-base/95 px-3 text-[11px] font-semibold text-aether-subtle backdrop-blur-xs sm:px-4">
									{group.label}
								</h2>
								<ul className="flex flex-col">
									{group.items.map((item) => (
										<MeetActivityRow
											key={item.id}
											item={item}
											now={now}
											busy={busyIds.has(item.id)}
											onOpen={openItem}
											onToggleRead={toggleReadState}
											onToggleSaved={toggleSaved}
											onDismiss={dismissItem}
										/>
									))}
								</ul>
							</section>
						))}

						{listQuery.hasNextPage && (
							<div className="flex justify-center py-3">
								<Button
									variant="secondary"
									size="sm"
									icon={ArrowCounterClockwiseIcon}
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

			<MeetNotificationSettingsDialog
				open={settingsOpen}
				onClose={() => closeActivityNotificationSettings(router)}
			/>
		</div>
	);
}
