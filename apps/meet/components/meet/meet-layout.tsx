import type { ReactElement, ReactNode } from "react";
import { MeetAppShell } from "./meet-app-shell";

/** Persistent layout of every authenticated /meet page. */
export function MeetLayout({ children }: { children: ReactNode }) {
	return <MeetAppShell>{children}</MeetAppShell>;
}

/** Pages Router `getLayout` helper that keeps the shell mounted. */
export function getMeetLayout(page: ReactElement) {
	return <MeetLayout>{page}</MeetLayout>;
}
