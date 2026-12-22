import {
	CALENDAR_CAPABILITIES_NONE,
	type CalendarCapabilities,
	type CalendarEvent,
	type CalendarEventQuery,
	type CalendarSource,
} from "./meet-calendar-model";

export interface CalendarListContext {
	userId: string | null;
	organizationId: string | null;
	timeZone: string;
}

/**
 * Boundary between the calendar UI and a calendar provider (future Aether
 * Calendar API, CalDAV/iCalendar, or external sync). The UI never calls a
 * provider directly; it reads state exposed by MeetCalendarProvider.
 */
export interface MeetCalendarAdapter {
	id: string;
	capabilities: CalendarCapabilities;
	listCalendars(context: CalendarListContext): Promise<CalendarSource[]>;
	listEvents(query: CalendarEventQuery): Promise<CalendarEvent[]>;
}

/**
 * Default adapter used until a real calendar API exists. It reports no
 * capabilities and returns no remote calendars or events. The signed-in
 * account still gets its personal calendar from the session in the provider.
 */
export const unavailableCalendarAdapter: MeetCalendarAdapter = {
	id: "unavailable",
	capabilities: { ...CALENDAR_CAPABILITIES_NONE },
	async listCalendars() {
		return [];
	},
	async listEvents() {
		return [];
	},
};
