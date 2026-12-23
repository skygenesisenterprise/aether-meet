import { cn, DropdownMenu, Tooltip } from "@aether-meet/react";
import { DotsThreeIcon, PushPinIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { useRouter } from "next/router";
import * as React from "react";
import { toast } from "sonner";
import { api } from "@/utils/api";
import {
	DEFAULT_PRIMARY_APP_IDS,
	MEET_APPS,
	resolveAppNavigation,
	type MeetAppDefinition,
} from "./meet-app-registry";
import { isMeetNavActive, meetPathname } from "./meet-navigation";

export interface RailEntry {
	app: MeetAppDefinition;
	pinned: boolean;
	forced: boolean;
}

function formatBadge(count: number): string {
	return count > 99 ? "99+" : String(count);
}

function Badge({ count }: { count: number }) {
	if (count <= 0) return null;
	return (
		<span
			className="inline-flex h-4 min-w-4 shrink-0 items-center justify-center rounded-full bg-aether-danger px-1 text-[10px] leading-none font-semibold text-aether-white tabular-nums"
			aria-hidden="true"
		>
			{formatBadge(count)}
		</span>
	);
}

function RailLink({
	app,
	active,
	badge,
}: {
	app: MeetAppDefinition;
	active: boolean;
	badge: number;
}) {
	const Icon = app.icon;
	return (
		<Tooltip
			content={badge > 0 ? `${app.name} · ${badge} unread` : app.name}
			side="right"
			delay={500}
			render={
				<Link
					href={app.href}
					aria-label={badge > 0 ? `${app.name}, ${badge} unread` : app.name}
					aria-current={active ? "page" : undefined}
					className={cn(
						"group relative flex w-full flex-col items-center gap-0.5 rounded-lg px-0.5 py-1.5 outline-none transition-colors",
						"focus-visible:ring-2 focus-visible:ring-aether-brand",
						active
							? "text-aether-brand"
							: "text-aether-subtle hover:bg-aether-tint hover:text-aether-default",
					)}
				/>
			}
		>
			{active && (
				<span
					className="absolute top-1/2 -left-1 h-6 w-[3px] -translate-y-1/2 rounded-r-full bg-aether-brand"
					aria-hidden="true"
				/>
			)}
			<span
				className={cn(
					"relative flex size-8 shrink-0 items-center justify-center rounded-lg transition-colors",
					active && "bg-aether-brand-subtle",
				)}
			>
				<Icon
					className="size-5 shrink-0"
					weight={active ? "fill" : "regular"}
					aria-hidden="true"
				/>
				{badge > 0 && (
					<span className="pointer-events-none absolute -top-1.5 -right-1.5 flex rounded-full ring-2 ring-aether-base">
						<Badge count={badge} />
					</span>
				)}
			</span>
			<span className="text-center text-[11px] leading-4 font-medium whitespace-nowrap">
				{app.railLabel}
			</span>
		</Tooltip>
	);
}

/**
 * Teams-style Application Rail generated from the central registry and the
 * server navigation state. Primary apps (default: Activity, Chat, Teams,
 * Calendar, Calls, Files) sit in one continuous column. Secondary apps live in
 * the More menu, where they can be opened, pinned to the rail or unpinned.
 * Settings stays alone at the bottom. Organization policy wins over user
 * preferences, and every preference change is persisted through the navigation
 * API.
 */
export function MeetAppRail() {
	const router = useRouter();
	const utils = api.useUtils();
	const pathname = meetPathname(router.asPath);
	const [moreOpen, setMoreOpen] = React.useState(false);

	const navQuery = api.navigation.get.useQuery(undefined, {
		retry: false,
		refetchInterval: 15000,
	});
	const conversationsQuery = api.conversation.list.useQuery(undefined, {
		retry: false,
		refetchInterval: 6000,
	});
	const teamsQuery = api.team.list.useQuery(undefined, {
		retry: false,
		refetchInterval: 10000,
	});
	const activityUnreadQuery = api.activity.unreadCount.useQuery(undefined, {
		retry: false,
		refetchInterval: 6000,
	});
	const preferenceMutation = api.navigation.setPreferences.useMutation({
		onSuccess: async () => {
			await utils.navigation.get.invalidate();
		},
		onError: (error) => {
			toast.error(error.message || "Could not update navigation.");
		},
	});

	const resolved = React.useMemo(() => {
		if (!navQuery.data) {
			return resolveAppNavigation(
				{ order: [], pinned: [], hidden: [] },
				[],
			);
		}
		return resolveAppNavigation(
			navQuery.data.preferences,
			navQuery.data.policies,
		);
	}, [navQuery.data]);

	const primaryEntries = resolved.primary;
	// The More menu only lists applications outside the default rail list.
	const moreEntries = resolved.more.filter(
		(entry) => !DEFAULT_PRIMARY_APP_IDS.includes(entry.app.id),
	);
	const settingsEntry = React.useMemo(() => {
		const allowed = resolved.allowed.find((app) => app.id === "settings");
		const settings =
			allowed ?? MEET_APPS.find((app) => app.id === "settings") ?? null;
		return settings ? { app: settings, pinned: false, forced: false } : null;
	}, [resolved.allowed]);

	const chatUnread = React.useMemo(
		() =>
			(conversationsQuery.data ?? []).reduce(
				(sum, conversation) => sum + conversation.unreadCount,
				0,
			),
		[conversationsQuery.data],
	);
	const teamsUnread = React.useMemo(
		() =>
			(teamsQuery.data ?? []).reduce((sum, team) => sum + team.unreadCount, 0),
		[teamsQuery.data],
	);

	const badgeFor = (app: MeetAppDefinition): number => {
		if (app.notificationKey === "activity")
			return activityUnreadQuery.data ?? 0;
		if (app.notificationKey === "chat") return chatUnread;
		if (app.notificationKey === "teams") return teamsUnread;
		return 0;
	};

	const updatePinned = (appId: string, pin: boolean) => {
		if (preferenceMutation.isPending) return;
		const saved = navQuery.data?.preferences;
		const order =
			saved && saved.order.length > 0
				? saved.order
				: MEET_APPS.map((app) => app.id);
		const currentPinned = primaryEntries
			.filter((entry) => entry.app.id !== "settings")
			.map((entry) => entry.app.id);
		const nextPinned = pin
			? currentPinned.includes(appId)
				? currentPinned
				: [...currentPinned, appId]
			: currentPinned.filter((id) => id !== appId);
		preferenceMutation.mutate({
			order,
			pinned: nextPinned,
			hidden: saved?.hidden ?? [],
		});
	};

	const isActive = (app: MeetAppDefinition) =>
		isMeetNavActive(pathname, {
			key: app.id,
			label: app.name,
			railLabel: app.railLabel,
			href: app.href,
			icon: app.icon,
			app,
		});

	const renderEntry = (entry: RailEntry) => (
		<RailLink
			key={entry.app.id}
			app={entry.app}
			active={isActive(entry.app)}
			badge={badgeFor(entry.app)}
		/>
	);


	return (
		<nav
			aria-label="Application navigation"
			className="flex h-full w-[72px] shrink-0 flex-col items-center border-r border-aether-line bg-aether-base py-1.5"
		>
			<div className="flex w-full min-h-0 flex-1 flex-col items-center gap-0.5 overflow-y-auto px-1 pt-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
				{primaryEntries.map(renderEntry)}

				<DropdownMenu open={moreOpen} onOpenChange={setMoreOpen}>
					<DropdownMenu.Trigger>
						<button
							type="button"
							aria-label="More applications"
							className={cn(
								"relative flex w-full flex-col items-center gap-0.5 rounded-lg px-0.5 py-1.5 text-aether-subtle outline-none transition-colors hover:bg-aether-tint hover:text-aether-default focus-visible:ring-2 focus-visible:ring-aether-brand",
								moreOpen && "bg-aether-tint text-aether-default",
							)}
						>
							<span className="flex size-8 shrink-0 items-center justify-center rounded-lg">
								<DotsThreeIcon className="size-5" aria-hidden="true" />
							</span>
							<span className="text-center text-[11px] leading-4 font-medium whitespace-nowrap">
								More
							</span>
						</button>
					</DropdownMenu.Trigger>
					<DropdownMenu.Content
						side="right"
						align="start"
						className="w-64 p-1.5"
					>
						<div className="flex flex-col gap-1">
							<div className="px-2 pt-1 pb-0.5 text-[11px] font-medium text-aether-subtle">
								More applications
							</div>
							{moreEntries.length === 0 ? (
								<p className="px-2 py-2 text-xs text-aether-subtle">
									All available applications are pinned to the rail.
								</p>
							) : (
								<div className="flex flex-col gap-0.5">
									{moreEntries.map((entry) => {
										const app = entry.app;
										const Icon = app.icon;
										const badge = badgeFor(app);
										return (
											<div
												key={app.id}
												className="group/row flex items-center gap-0.5 rounded-md px-1 hover:bg-aether-tint"
											>
												<Link
													href={app.href}
													aria-current={isActive(app) ? "page" : undefined}
													onClick={() => setMoreOpen(false)}
													className="flex min-w-0 flex-1 items-center gap-2 rounded px-1.5 py-1.5 text-sm text-aether-default outline-none focus-visible:ring-2 focus-visible:ring-aether-brand"
												>
													<Icon
														className="size-4 shrink-0 text-aether-subtle"
														aria-hidden="true"
													/>
													<span className="min-w-0 flex-1 truncate">
														{app.name}
													</span>
													<Badge count={badge} />
												</Link>
												<Tooltip
													content={
														preferenceMutation.isPending
															? "Saving..."
															: `Pin ${app.name} to rail`
													}
													side="right"
													render={
														<button
															type="button"
															aria-label={`Pin ${app.name} to rail`}
															disabled={preferenceMutation.isPending}
															onClick={() => updatePinned(app.id, true)}
																																		className="flex size-7 shrink-0 items-center justify-center rounded-md text-aether-subtle opacity-0 outline-none transition-opacity hover:bg-aether-base hover:text-aether-default focus-visible:ring-2 focus-visible:ring-aether-brand group-focus-within/row:opacity-100 group-hover/row:opacity-100 disabled:opacity-50"
														/>
													}
												>
													<PushPinIcon
														className="size-4"
														aria-hidden="true"
													/>
												</Tooltip>
											</div>
										);
									})}
								</div>
							)}

						</div>
					</DropdownMenu.Content>
				</DropdownMenu>
			</div>

			{settingsEntry && (
				<div className="flex w-full shrink-0 flex-col items-center gap-0.5 px-1 pt-1">
					{renderEntry(settingsEntry)}
				</div>
			)}
		</nav>
	);
}
