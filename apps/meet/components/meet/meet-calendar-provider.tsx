import * as React from "react";
import { useMeetAccount } from "./meet-account-provider";
import {
	type MeetCalendarAdapter,
	unavailableCalendarAdapter,
} from "./meet-calendar-adapter";
import {
	type CalendarCapabilities,
	type CalendarEvent,
	type CalendarSource,
	type CalendarView,
	addDays,
	addMonths,
	getBrowserTimeZone,
	getViewRange,
	startOfDay,
} from "./meet-calendar-model";

interface MeetCalendarContextValue {
	timeZone: string;
	calendars: CalendarSource[];
	myCalendars: CalendarSource[];
	sharedCalendars: CalendarSource[];
	events: CalendarEvent[];
	visibleEvents: CalendarEvent[];
	visibleCalendarIds: ReadonlySet<string>;
	visibleCalendarCount: number;
	toggleCalendar: (calendarId: string) => void;
	capabilities: CalendarCapabilities;
	selectedDate: Date;
	anchorDate: Date;
	view: CalendarView;
	setView: (view: CalendarView) => void;
	selectDate: (date: Date) => void;
	goToday: () => void;
	goPrevious: () => void;
	goNext: () => void;
}

const MeetCalendarContext =
	React.createContext<MeetCalendarContextValue | null>(null);

export function useMeetCalendar(): MeetCalendarContextValue {
	const context = React.useContext(MeetCalendarContext);
	if (!context) {
		throw new Error(
			"useMeetCalendar must be used inside MeetCalendarProvider",
		);
	}
	return context;
}

/**
 * Shared calendar state for the contextual sidebar and the calendar workspace.
 * It keeps date navigation, view state, calendar visibility and provider data
 * in one place, separate from the presentational components.
 */
export function MeetCalendarProvider({
	children,
	adapter = unavailableCalendarAdapter,
}: {
	children: React.ReactNode;
	adapter?: MeetCalendarAdapter;
}) {
	const { user, activeOrganizationId } = useMeetAccount();
	const timeZone = React.useMemo(() => getBrowserTimeZone(), []);

	const [selectedDate, setSelectedDate] = React.useState(() => new Date());
	const [anchorDate, setAnchorDate] = React.useState(() => new Date());
	const [view, setViewState] = React.useState<CalendarView>("work-week");
	const [visibleIds, setVisibleIds] = React.useState<string[]>(["personal"]);
	const [remoteCalendars, setRemoteCalendars] = React.useState<
		CalendarSource[]
	>([]);
	const [events, setEvents] = React.useState<CalendarEvent[]>([]);

	const personalCalendar = React.useMemo<CalendarSource>(
		() => ({
			id: "personal",
			name: "Personal",
			color: "brand",
			owner: user?.email ?? null,
			isShared: false,
		}),
		[user?.email],
	);

	const calendars = React.useMemo<CalendarSource[]>(() => {
		const remote = remoteCalendars.filter(
			(calendar) => calendar.id !== personalCalendar.id,
		);
		return [personalCalendar, ...remote];
	}, [personalCalendar, remoteCalendars]);

	const myCalendars = React.useMemo(
		() => calendars.filter((calendar) => !calendar.isShared),
		[calendars],
	);
	const sharedCalendars = React.useMemo(
		() => calendars.filter((calendar) => calendar.isShared),
		[calendars],
	);

	// Future provider calendars (for example shared calendars) are loaded from
	// the adapter. The default adapter returns none.
	React.useEffect(() => {
		let cancelled = false;
		adapter
			.listCalendars({
				userId: user?.id ?? null,
				organizationId: activeOrganizationId,
				timeZone,
			})
			.then((list) => {
				if (!cancelled) setRemoteCalendars(list);
			})
			.catch(() => {
				if (!cancelled) setRemoteCalendars([]);
			});
		return () => {
			cancelled = true;
		};
	}, [adapter, user?.id, activeOrganizationId, timeZone]);

	// Keep visibility consistent when the calendar list changes.
	React.useEffect(() => {
		setVisibleIds((current) => {
			const known = current.filter((id) =>
				calendars.some((calendar) => calendar.id === id),
			);
			if (known.length > 0) return known;
			return calendars.length > 0 ? [calendars[0]!.id] : [];
		});
	}, [calendars]);

	const range = React.useMemo(
		() => getViewRange(view, anchorDate),
		[view, anchorDate],
	);

	// Events for the visible period come from the adapter. No fixtures are
	// injected: the unavailable adapter returns an empty list.
	React.useEffect(() => {
		let cancelled = false;
		if (visibleIds.length === 0) {
			setEvents([]);
			return;
		}
		adapter
			.listEvents({
				calendarIds: visibleIds,
				start: range.start.toISOString(),
				end: range.end.toISOString(),
				timeZone,
			})
			.then((list) => {
				if (!cancelled) setEvents(list);
			})
			.catch(() => {
				if (!cancelled) setEvents([]);
			});
		return () => {
			cancelled = true;
		};
	}, [adapter, visibleIds, range.start, range.end, timeZone]);

	const visibleCalendarIds = React.useMemo(
		() => new Set(visibleIds),
		[visibleIds],
	);

	const visibleEvents = React.useMemo(
		() => events.filter((event) => visibleCalendarIds.has(event.calendarId)),
		[events, visibleCalendarIds],
	);

	const toggleCalendar = React.useCallback((calendarId: string) => {
		setVisibleIds((current) =>
			current.includes(calendarId)
				? current.filter((id) => id !== calendarId)
				: [...current, calendarId],
		);
	}, []);

	const selectDate = React.useCallback((date: Date) => {
		const day = startOfDay(date);
		setSelectedDate(day);
		setAnchorDate(day);
	}, []);

	const setView = React.useCallback((nextView: CalendarView) => {
		setViewState(nextView);
	}, []);

	const goToday = React.useCallback(() => {
		const today = startOfDay(new Date());
		setSelectedDate(today);
		setAnchorDate(today);
	}, []);

	const shiftPeriod = React.useCallback(
		(direction: -1 | 1) => {
			const next =
				view === "month"
					? addMonths(anchorDate, direction)
					: addDays(
							anchorDate,
							view === "day" ? direction : direction * 7,
						);
			setAnchorDate(next);
			setSelectedDate(next);
		},
		[anchorDate, view],
	);

	const goPrevious = React.useCallback(() => shiftPeriod(-1), [shiftPeriod]);
	const goNext = React.useCallback(() => shiftPeriod(1), [shiftPeriod]);

	const value = React.useMemo<MeetCalendarContextValue>(
		() => ({
			timeZone,
			calendars,
			myCalendars,
			sharedCalendars,
			events,
			visibleEvents,
			visibleCalendarIds,
			visibleCalendarCount: visibleIds.length,
			toggleCalendar,
			capabilities: adapter.capabilities,
			selectedDate,
			anchorDate,
			view,
			setView,
			selectDate,
			goToday,
			goPrevious,
			goNext,
		}),
		[
			timeZone,
			calendars,
			myCalendars,
			sharedCalendars,
			events,
			visibleEvents,
			visibleCalendarIds,
			visibleIds.length,
			toggleCalendar,
			adapter.capabilities,
			selectedDate,
			anchorDate,
			view,
			setView,
			selectDate,
			goToday,
			goPrevious,
			goNext,
		],
	);

	return (
		<MeetCalendarContext.Provider value={value}>
			{children}
		</MeetCalendarContext.Provider>
	);
}
