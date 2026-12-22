import { cn, Tooltip } from "@aether-meet/react";
import Link from "next/link";
import { useRouter } from "next/router";
import * as React from "react";
import {
	isMeetNavActive,
	MEET_PRIMARY_NAV,
	MEET_SECONDARY_NAV,
	meetPathname,
	type MeetNavItem,
} from "./meet-navigation";

function RailLink({ item, active }: { item: MeetNavItem; active: boolean }) {
	const Icon = item.icon;
	return (
		<Tooltip
			content={item.label}
			side="right"
			delay={500}
			render={
				<Link
					href={item.href}
					aria-label={item.label}
					aria-current={active ? "page" : undefined}
					className={cn(
						"relative flex w-full flex-col items-center gap-0.5 rounded-lg px-0.5 py-1.5 outline-none transition-colors",
						"focus-visible:ring-2 focus-visible:ring-aether-brand",
						active
							? "text-aether-brand"
							: "text-aether-subtle hover:bg-aether-tint hover:text-aether-default",
					)}
				/>
			}
		>
			<span
				className={cn(
					"relative flex size-8 items-center justify-center rounded-lg transition-colors",
					active && "bg-aether-brand-subtle",
				)}
			>
				{active && (
					<span
						className="absolute top-1/2 -left-2.5 h-5 w-0.5 -translate-y-1/2 rounded-r-full bg-aether-brand"
						aria-hidden="true"
					/>
				)}
				<Icon
					className="size-5"
					weight={active ? "fill" : "regular"}
					aria-hidden="true"
				/>
			</span>
			<span className="text-center text-[10px] leading-tight font-medium whitespace-nowrap">
				{item.railLabel ?? item.label}
			</span>
		</Tooltip>
	);
}

/** Permanent vertical navigation rail of the application shell. */
export function MeetAppRail() {
	const router = useRouter();
	const pathname = meetPathname(router.asPath);

	return (
		<nav
			aria-label="Main navigation"
			className="flex h-full w-[76px] shrink-0 flex-col items-center gap-1 border-r border-aether-line bg-aether-base px-1.5 py-2"
		>
			<div className="flex w-full min-h-0 flex-1 flex-col items-center gap-0.5 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
				{MEET_PRIMARY_NAV.map((item) => (
					<RailLink
						key={item.key}
						item={item}
						active={isMeetNavActive(pathname, item)}
					/>
				))}
			</div>
			<div
				className="my-0.5 h-px w-8 shrink-0 bg-aether-hairline"
				aria-hidden="true"
			/>
			<div className="flex w-full shrink-0 flex-col items-center gap-0.5">
				{MEET_SECONDARY_NAV.map((item) => (
					<RailLink
						key={item.key}
						item={item}
						active={isMeetNavActive(pathname, item)}
					/>
				))}
			</div>
		</nav>
	);
}
