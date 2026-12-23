import { cn } from "@aether-meet/react";
import type { Icon } from "@phosphor-icons/react";
import * as React from "react";

/**
 * Secondary sidebar title. Sits on the same 48px line as the global header so
 * the active application name stays vertically aligned with the header.
 */
export function MeetSidebarBrandTitle({
	title,
	icon: Icon,
	className,
}: {
	title: string;
	icon?: Icon;
	className?: string;
}) {
	return (
		<h2
			className={cn(
				"flex min-w-0 items-center gap-1.5 text-base leading-5 font-semibold text-aether-default",
				className,
			)}
		>
			{Icon && (
				<Icon
					className="size-4 shrink-0 text-aether-subtle"
					aria-hidden="true"
				/>
			)}
			<span className="truncate">{title}</span>
		</h2>
	);
}
