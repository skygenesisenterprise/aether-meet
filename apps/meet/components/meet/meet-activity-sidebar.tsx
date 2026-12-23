import { Sidebar, cn } from "@aether-meet/react";
import { GearSixIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { useRouter } from "next/router";
import * as React from "react";
import { api } from "@/utils/api";
import { MeetSidebarBrandTitle } from "./meet-sidebar-brand";

const FALLBACK_FILTERS = [
	{ id: "all" as const, label: "All" },
	{ id: "unread" as const, label: "Unread" },
];

/**
 * Contextual sidebar for Activity. Filters come from the server registry so
 * only event sources that are actually connected appear.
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
					{filters.map((filter) => {
						const active = filter.id === activeFilter;
						const href =
							filter.id === "all"
								? "/meet/activity"
								: `/meet/activity?filter=${filter.id}`;
						return (
							<Link
								key={filter.id}
								href={href}
								shallow
								scroll={false}
								aria-current={active ? "page" : undefined}
								className={cn(
									"flex h-8 items-center justify-between gap-2 rounded-md px-2 text-[13px] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-aether-brand",
									active
										? "bg-aether-base font-medium text-aether-default shadow-aether-xs ring-1 ring-aether-line"
										: "text-aether-subtle hover:bg-aether-base/70 hover:text-aether-default",
								)}
							>
								<span className="truncate">{filter.label}</span>
								{filter.id === "unread" && unreadCount > 0 && (
									<span className="inline-flex h-4 min-w-4 shrink-0 items-center justify-center rounded-full bg-aether-brand px-1 text-[10px] leading-none font-semibold text-aether-white tabular-nums">
										{unreadCount > 99 ? "99+" : unreadCount}
									</span>
								)}
							</Link>
						);
					})}
				</nav>
				<div className="mt-4 border-t border-aether-hairline px-2 pt-3">
					<Link
						href="/meet/settings#notifications"
						className="flex h-8 items-center gap-2 rounded-md px-1 text-[13px] text-aether-subtle outline-none transition-colors hover:bg-aether-base/70 hover:text-aether-default focus-visible:ring-2 focus-visible:ring-aether-brand"
					>
						<GearSixIcon className="size-4 shrink-0" aria-hidden="true" />
						<span className="truncate">Notification settings</span>
					</Link>
				</div>
			</Sidebar.Content>
		</>
	);
}
