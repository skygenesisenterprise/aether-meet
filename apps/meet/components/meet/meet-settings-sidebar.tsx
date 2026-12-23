import { Sidebar, Text, cn } from "@aether-meet/react";
import { GearSixIcon, ShieldCheckIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { useRouter } from "next/router";
import * as React from "react";
import { useMeetAdminAccess } from "./meet-admin-access";
import {
	PERSONAL_SETTINGS_GROUPS,
	resolvePersonalSettingsSection,
} from "./meet-settings-navigation";

/**
 * Compact contextual sidebar for personal settings, like the Teams Desktop
 * settings list. It replaces the Chat sidebar inside the existing shell only
 * on `/meet/settings`. Organization administration stays in `/meet/settings/admin`.
 */
export function MeetSettingsSidebar() {
	const router = useRouter();
	const active = resolvePersonalSettingsSection(router.query.section);
	const { canAdmin } = useMeetAdminAccess();

	return (
		<Sidebar className="[--sidebar-bg:var(--color-aether-recessed)] [--sidebar-active-bg:var(--color-aether-base)]">
			<Sidebar.ResizeHandle />
			<Sidebar.Header className="h-12 gap-2 px-3">
				<span className="inline-flex size-6 shrink-0 items-center justify-center rounded-md bg-aether-brand-subtle text-aether-brand">
					<GearSixIcon className="size-4" aria-hidden="true" />
				</span>
				<Text
					variant="heading"
					as="h2"
					DANGEROUS_className="min-w-0 flex-1 truncate text-sm font-semibold text-aether-default"
				>
					Settings
				</Text>
			</Sidebar.Header>
			<Sidebar.Content>
				<nav
					aria-label="Personal settings sections"
					className="flex flex-col gap-4 px-2 pt-2 pb-4"
				>
					{PERSONAL_SETTINGS_GROUPS.map((group) => (
						<div key={group.key} className="flex flex-col gap-0.5">
							<div className="px-2 pb-1 text-[11px] font-semibold text-aether-subtle">
								{group.label}
							</div>
							{group.items.map((entry) => {
								const Icon = entry.icon;
								const isActive = active === entry.id;
								return (
									<Link
										key={entry.id}
										href={{
											pathname: "/meet/settings",
											query: { section: entry.id },
										}}
										aria-current={isActive ? "page" : undefined}
										className={cn(
											"flex h-8 items-center gap-2 rounded-md px-2 text-[13px] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-aether-brand",
											isActive
												? "bg-aether-base font-medium text-aether-default shadow-aether-xs ring-1 ring-aether-line"
												: "text-aether-subtle hover:bg-aether-base/70 hover:text-aether-default",
										)}
									>
										<Icon className="size-4 shrink-0" aria-hidden="true" />
										<span className="min-w-0 flex-1 truncate">
											{entry.title}
										</span>
									</Link>
								);
							})}
						</div>
					))}
				</nav>
				<div className="mt-auto flex flex-col gap-2 border-t border-aether-hairline p-2">
					<p className="px-2 text-[11px] leading-4 text-aether-subtle">
						Personal settings follow your account in every organization.
					</p>
					{canAdmin && (
						<Link
							href="/meet/settings/admin"
							className="flex h-8 items-center gap-2 rounded-md px-2 text-[13px] text-aether-subtle outline-none transition-colors hover:bg-aether-base/70 hover:text-aether-default focus-visible:ring-2 focus-visible:ring-aether-brand"
						>
							<ShieldCheckIcon className="size-4 shrink-0" aria-hidden="true" />
							<span className="min-w-0 flex-1 truncate">Admin center</span>
						</Link>
					)}
				</div>
			</Sidebar.Content>
		</Sidebar>
	);
}
