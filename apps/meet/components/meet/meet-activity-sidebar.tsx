import { cn, Sidebar } from "@aether-meet/react";
import { GearSixIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { useRouter } from "next/router";
import { api } from "@/utils/api";
import { iconForActivityFilter } from "./meet-activity-icons";
import {
	activityFilterHref,
	openActivityNotificationSettings,
} from "./meet-activity-url";
import { getMeetApp } from "./meet-app-registry";
import { MeetSidebarBrandTitle } from "./meet-sidebar-brand";

const FALLBACK_FILTERS = [
	{ id: "all" as const, label: "All" },
	{ id: "unread" as const, label: "Unread" },
];

const SECONDARY_APP_IDS = [
	"meetings",
	"calendar",
	"files",
	"copilot",
	"apps",
] as const;

/**
 * Contextual sidebar for Activity: server-backed event categories, workspace
 * shortcuts and an entry point to notification settings.
 */
export function MeetActivitySidebar() {
	const router = useRouter();
	const filtersQuery = api.activity.filters.useQuery(undefined, {
		staleTime: 300_000,
		retry: false,
	});
	const unreadQuery = api.activity.unreadCount.useQuery(undefined, {
		refetchInterval: 6000,
		retry: false,
	});
	const filters = filtersQuery.data ?? FALLBACK_FILTERS;
	const rawFilter =
		typeof router.query.filter === "string" ? router.query.filter : "all";
	const activeFilter = filters.some((filter) => filter.id === rawFilter)
		? rawFilter
		: "all";
	const unreadCount = unreadQuery.data ?? 0;
	const secondaryApps = SECONDARY_APP_IDS.map(getMeetApp).filter(
		(app): app is NonNullable<typeof app> => Boolean(app),
	);

	return (
		<>
			<Sidebar.Header className="h-12 justify-between gap-2 px-3">
				<MeetSidebarBrandTitle title="Activity" />
			</Sidebar.Header>
			<Sidebar.Content>
				<nav
					aria-label="Activity categories"
					className="flex flex-col gap-px px-1 pt-2"
				>
					<h3 className="px-2 pb-1 text-[11px] font-semibold text-aether-subtle">
						Feed
					</h3>
					{filters.map((filter) => {
						const active = filter.id === activeFilter;
						const Icon = iconForActivityFilter(filter.id);
						return (
							<Link
								key={filter.id}
								href={activityFilterHref(filter.id)}
								shallow
								scroll={false}
								aria-current={active ? "page" : undefined}
								className={cn(
									"flex h-8 items-center gap-2 rounded-md px-2 text-[13px] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-aether-brand",
									active
										? "bg-aether-base font-medium text-aether-default shadow-aether-xs ring-1 ring-aether-line"
										: "text-aether-subtle hover:bg-aether-base/70 hover:text-aether-default",
								)}
							>
								<Icon
									className={cn(
										"size-4 shrink-0",
										active ? "text-aether-brand" : "text-aether-subtle",
									)}
									aria-hidden="true"
								/>
								<span className="min-w-0 flex-1 truncate">{filter.label}</span>
								{filter.id === "unread" && unreadCount > 0 && (
									<span className="inline-flex h-4 min-w-4 shrink-0 items-center justify-center rounded-full bg-aether-brand px-1 text-[10px] leading-none font-semibold text-aether-white tabular-nums">
										{unreadCount > 99 ? "99+" : unreadCount}
									</span>
								)}
							</Link>
						);
					})}
				</nav>

				<nav
					aria-label="Workspace shortcuts"
					className="mt-4 flex flex-col gap-px px-1"
				>
					<h3 className="px-2 pb-1 text-[11px] font-semibold text-aether-subtle">
						Go to
					</h3>
					{secondaryApps.map((app) => {
						const Icon = app.icon;
						return (
							<Link
								key={app.id}
								href={app.href}
								className="flex h-8 items-center gap-2 rounded-md px-2 text-[13px] text-aether-subtle outline-none transition-colors hover:bg-aether-base/70 hover:text-aether-default focus-visible:ring-2 focus-visible:ring-aether-brand"
							>
								<Icon className="size-4 shrink-0" aria-hidden="true" />
								<span className="truncate">{app.name}</span>
							</Link>
						);
					})}
				</nav>

				<div className="mt-4 border-t border-aether-hairline px-2 pt-3">
					<button
						type="button"
						onClick={() => openActivityNotificationSettings(router)}
						className="flex h-8 w-full items-center gap-2 rounded-md px-1 text-[13px] text-aether-subtle outline-none transition-colors hover:bg-aether-base/70 hover:text-aether-default focus-visible:ring-2 focus-visible:ring-aether-brand"
					>
						<GearSixIcon className="size-4 shrink-0" aria-hidden="true" />
						<span className="truncate">Notification settings</span>
					</button>
				</div>
			</Sidebar.Content>
		</>
	);
}
