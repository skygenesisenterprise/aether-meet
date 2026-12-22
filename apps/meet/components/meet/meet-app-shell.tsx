import {
	LinkProvider,
	type LinkComponentProps,
	Sidebar,
	TooltipProvider,
} from "@aether-meet/react";
import NextLink from "next/link";
import * as React from "react";
import { MeetAccountProvider } from "./meet-account-provider";
import { MeetAppRail } from "./meet-app-rail";
import { MeetCalendarProvider } from "./meet-calendar-provider";
import { MeetHeader } from "./meet-header";
import { MeetSidebar } from "./meet-sidebar";
import { MeetWorkspace } from "./meet-workspace";

/**
 * Next.js adapter for the design-system LinkProvider: internal links use
 * client-side navigation so the shell stays mounted across routes.
 */
const MeetNextLink = React.forwardRef<HTMLAnchorElement, LinkComponentProps>(
	function MeetNextLink({ href, to, ...props }, ref) {
		return <NextLink ref={ref} href={href ?? to ?? ""} {...props} />;
	},
);

/** Application shell shared by every /meet route. */
export function MeetAppShell({ children }: { children: React.ReactNode }) {
	return (
		<MeetAccountProvider>
			<MeetCalendarProvider>
				<LinkProvider component={MeetNextLink}>
					<TooltipProvider>
					<div className="flex h-svh flex-col overflow-hidden bg-aether-canvas text-aether-default">
						<a
							href="#meet-main"
							className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-aether-base focus:px-3 focus:py-1.5 focus:text-sm focus:text-aether-default focus:shadow-md focus:ring-2 focus:ring-aether-brand"
						>
							Skip to main content
						</a>
						<MeetHeader />
						<div className="flex min-h-0 flex-1">
							<MeetAppRail />
							<Sidebar.Provider
								contained
								defaultOpen
								resizable
								defaultWidth={288}
								minWidth={240}
								maxWidth={420}
								collapsible="offcanvas"
								className="h-full min-h-0! min-w-0 flex-1"
							>
								<MeetSidebar />
								<MeetWorkspace>{children}</MeetWorkspace>
							</Sidebar.Provider>
						</div>
					</div>
									</TooltipProvider>
				</LinkProvider>
			</MeetCalendarProvider>
		</MeetAccountProvider>
	);
}
