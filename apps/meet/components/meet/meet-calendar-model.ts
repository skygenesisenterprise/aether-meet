/**
 * Pure calendar model: event/calendar types, date and time-zone helpers, and
 * overlap layout. This module has no React or API dependency so the display
 * layer can later consume Aether Calendar, CalDAV or iCalendar providers.
 */

export type CalendarView = "day" | "work-week" | "week" | "month";

export const CALENDAR_VIEW_OPTIONS: readonly {
	value: CalendarView;
	label: string;
}[] = [
	{ value: "day", label: "Day" },
	{ value: "work-week", label: "Work week" },
	{ value: "week", label: "Week" },
	{ value: "month", label: "Month" },
];

export function isCalendarView(value: string): value is CalendarView {
	return CALENDAR_VIEW_OPTIONS.some((option) => option.value === value);
}

export type CalendarColor =
	| "brand"
	| "blue"
	| "teal"
	| "orange"
	| "red"
	| "purple";

/**
 * Calendar colors map to existing semantic library tokens so light and dark
 * themes stay consistent without a separate color system.
 */
export const CALENDAR_COLOR_VAR: Record<CalendarColor, string> = {
	brand: "var(--color-aether-brand)",
	blue: "var(--color-aether-info)",
	teal: "var(--color-aether-success)",
	orange: "var(--color-aether-warning)",
	red: "var(--color-aether-danger)",
	purple: "var(--color-aether-purple-600)",
};

export interface CalendarSource {
	id: string;
	name: string;
	/** Color token used for indicators and event surfaces. */
	color: CalendarColor;
	/** Owner name or email when the provider knows it. */
	owner: string | null;
	/** Shared calendars come from another owner or organization. */
	isShared: boolean;
}

export interface CalendarEvent {
	id: string;
	calendarId: string;
	title: string;
	description: string;
	/** ISO date-time. For all-day events it marks the first day. */
	start: string;
	/** ISO date-time, exclusive for all-day events. */
	end: string;
	allDay: boolean;
	/** IANA time zone identifier, for example "Europe/Paris". */
	timeZone: string;
	location: string;
	attendees: string[];
	/** iCalendar RRULE draft, null when the event does not repeat. */
	recurrenceRule: string | null;
	reminderMinutes: number | null;
	isMeetMeeting: boolean;
}

/** Editable event payload used by the event editor. */
export interface CalendarEventDraft {
	title: string;
	description: string;
	start: string;
	end: string;
	allDay: boolean;
	timeZone: string;
	calendarId: string;
	location: string;
	attendees: string[];
	recurrenceRule: string | null;
	reminderMinutes: number | null;
	isMeetMeeting: boolean;
}

export interface CalendarEventQuery {
	calendarIds: string[];
	start: string;
	end: string;
	timeZone: string;
}

export interface CalendarCapabilities {
	createCalendar: boolean;
	saveEvents: boolean;
	invitations: boolean;
	meetMeetings: boolean;
	sharedCalendars: boolean;
	externalSync: boolean;
}

export const CALENDAR_CAPABILITIES_NONE: CalendarCapabilities = {
	createCalendar: false,
	saveEvents: false,
	invitations: false,
	meetMeetings: false,
	sharedCalendars: false,
	externalSync: false,
};

export const HOUR_HEIGHT = 56;
export const DAY_MINUTES = 24 * 60;
const MINUTE_MS = 60_000;
const DAY_MS = 86_400_000;

// ---------------------------------------------------------------------------
// Date helpers (local calendar dates)
// ---------------------------------------------------------------------------

export function startOfDay(value: Date): Date {
	return new Date(value.getFullYear(), value.getMonth(), value.getDate());
}

export function addDays(value: Date, amount: number): Date {
	const next = startOfDay(value);
	next.setDate(next.getDate() + amount);
	return next;
}

export function addMonths(value: Date, amount: number): Date {
	return new Date(value.getFullYear(), value.getMonth() + amount, 1);
}

export function addMinutes(value: Date, amount: number): Date {
	return new Date(value.getTime() + amount * MINUTE_MS);
}

/** Monday-first week start. */
export function startOfWeek(value: Date): Date {
	const day = startOfDay(value);
	const weekday = (day.getDay() + 6) % 7; // Monday = 0
	return addDays(day, -weekday);
}

export function startOfMonth(value: Date): Date {
	return new Date(value.getFullYear(), value.getMonth(), 1);
}

export function endOfMonth(value: Date): Date {
	return new Date(value.getFullYear(), value.getMonth() + 1, 1);
}

export function isSameDay(left: Date, right: Date): boolean {
	return (
		left.getFullYear() === right.getFullYear() &&
		left.getMonth() === right.getMonth() &&
		left.getDate() === right.getDate()
	);
}

export function isSameMonth(left: Date, right: Date): boolean {
	return (
		left.getFullYear() === right.getFullYear() &&
		left.getMonth() === right.getMonth()
	);
}

export function isToday(value: Date): boolean {
	return isSameDay(value, new Date());
}

/** Six 7-day rows (42 days) starting on Monday for the month grid. */
export function buildMonthGrid(anchor: Date): Date[] {
	const first = startOfWeek(startOfMonth(anchor));
	return Array.from({ length: 42 }, (_, index) => addDays(first, index));
}

export function getWeekDays(anchor: Date, workWeek: boolean): Date[] {
	const start = startOfWeek(anchor);
	const count = workWeek ? 5 : 7;
	return Array.from({ length: count }, (_, index) => addDays(start, index));
}

/** Visible period as a half-open [start, end) range. */
export function getViewRange(
	view: CalendarView,
	anchor: Date,
): { start: Date; end: Date } {
	if (view === "day") {
		const start = startOfDay(anchor);
		return { start, end: addDays(start, 1) };
	}
	if (view === "month") {
		const start = startOfWeek(startOfMonth(anchor));
		return { start, end: addDays(start, 42) };
	}
	const start = startOfWeek(anchor);
	return { start, end: addDays(start, view === "work-week" ? 5 : 7) };
}

export function formatDateInputValue(value: Date): string {
	const month = String(value.getMonth() + 1).padStart(2, "0");
	const day = String(value.getDate()).padStart(2, "0");
	return `${value.getFullYear()}-${month}-${day}`;
}

export function formatTimeInputValue(value: Date): string {
	const hours = String(value.getHours()).padStart(2, "0");
	const minutes = String(value.getMinutes()).padStart(2, "0");
	return `${hours}:${minutes}`;
}

export function parseDateInput(value: string): Date | null {
	const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
	if (!match) return null;
	const year = Number(match[1]);
	const month = Number(match[2]);
	const day = Number(match[3]);
	const date = new Date(year, month - 1, day);
	return Number.isNaN(date.getTime()) ? null : date;
}

export function parseDateAndTimeInputs(
	dateValue: string,
	timeValue: string,
): Date | null {
	const date = parseDateInput(dateValue);
	const timeMatch = /^(\d{2}):(\d{2})$/.exec(timeValue);
	if (!date || !timeMatch) return null;
	const hours = Number(timeMatch[1]);
	const minutes = Number(timeMatch[2]);
	if (hours > 23 || minutes > 59) return null;
	date.setHours(hours, minutes, 0, 0);
	return date;
}

export function combineDateAndHour(day: Date, hour: number): Date {
	return new Date(day.getFullYear(), day.getMonth(), day.getDate(), hour, 0, 0, 0);
}

// ---------------------------------------------------------------------------
// Formatting (browser locale)
// ---------------------------------------------------------------------------

const weekdayShortFormatter = new Intl.DateTimeFormat(undefined, {
	weekday: "short",
});
const weekdayLongFormatter = new Intl.DateTimeFormat(undefined, {
	weekday: "long",
});
const monthShortFormatter = new Intl.DateTimeFormat(undefined, {
	month: "short",
});
const monthYearFormatter = new Intl.DateTimeFormat(undefined, {
	month: "long",
	year: "numeric",
});
const fullDateFormatter = new Intl.DateTimeFormat(undefined, {
	weekday: "long",
	month: "long",
	day: "numeric",
	year: "numeric",
});
const timeFormatter = new Intl.DateTimeFormat(undefined, {
	hour: "numeric",
	minute: "2-digit",
});
const hourFormatter = new Intl.DateTimeFormat(undefined, { hour: "numeric" });

export const WEEKDAY_INITIALS = ["M", "T", "W", "T", "F", "S", "S"] as const;
export const WEEKDAY_SHORT_LABELS = [
	"Mon",
	"Tue",
	"Wed",
	"Thu",
	"Fri",
	"Sat",
	"Sun",
] as const;

export function formatWeekdayShort(value: Date): string {
	return weekdayShortFormatter.format(value);
}

export function formatWeekdayLong(value: Date): string {
	return weekdayLongFormatter.format(value);
}

export function formatMonthShort(value: Date): string {
	return monthShortFormatter.format(value);
}

export function formatMonthYear(value: Date): string {
	return monthYearFormatter.format(value);
}

export function formatFullDate(value: Date): string {
	return fullDateFormatter.format(value);
}

export function formatTime(value: Date): string {
	return timeFormatter.format(value);
}

export function formatHourLabel(hour: number): string {
	const sample = new Date(2026, 0, 1, hour, 0, 0, 0);
	return hourFormatter.format(sample);
}

export function formatPeriodLabel(view: CalendarView, anchor: Date): string {
	if (view === "day") return formatFullDate(anchor);
	if (view === "month") return formatMonthYear(anchor);
	const days = getWeekDays(anchor, view === "work-week");
	const start = days[0] ?? anchor;
	const end = days[days.length - 1] ?? anchor;
	if (start.getFullYear() === end.getFullYear()) {
		if (start.getMonth() === end.getMonth()) {
			return `${formatMonthShort(start)} ${start.getDate()} – ${end.getDate()}, ${end.getFullYear()}`;
		}
		return `${formatMonthShort(start)} ${start.getDate()} – ${formatMonthShort(end)} ${end.getDate()}, ${end.getFullYear()}`;
	}
	return `${formatMonthShort(start)} ${start.getDate()}, ${start.getFullYear()} – ${formatMonthShort(end)} ${end.getDate()}, ${end.getFullYear()}`;
}

// ---------------------------------------------------------------------------
// Time zones (IANA identifiers)
// ---------------------------------------------------------------------------

const FALLBACK_TIME_ZONES = [
	"UTC",
	"Europe/Paris",
	"Europe/London",
	"Europe/Berlin",
	"America/New_York",
	"America/Chicago",
	"America/Denver",
	"America/Los_Angeles",
	"Asia/Tokyo",
	"Asia/Singapore",
	"Australia/Sydney",
];

export function getBrowserTimeZone(): string {
	try {
		return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
	} catch {
		return "UTC";
	}
}

export function getTimeZoneOptions(include: string): string[] {
	let zones: string[] = [];
	try {
		const intlWithZones = Intl as typeof Intl & {
			supportedValuesOf?: (key: string) => string[];
		};
		if (typeof intlWithZones.supportedValuesOf === "function") {
			zones = intlWithZones.supportedValuesOf("timeZone");
		}
	} catch {
		zones = [];
	}
	if (zones.length === 0) zones = [...FALLBACK_TIME_ZONES];
	const unique = new Set(zones);
	unique.add(include);
	unique.add("UTC");
	return [...unique].sort((left, right) => left.localeCompare(right));
}

export function getTimeZoneShortLabel(timeZone: string): string {
	try {
		const parts = new Intl.DateTimeFormat(undefined, {
			timeZone,
			timeZoneName: "short",
		}).formatToParts(new Date());
		return (
			parts.find((part) => part.type === "timeZoneName")?.value ?? timeZone
		);
	} catch {
		return timeZone;
	}
}

// ---------------------------------------------------------------------------
// Events and overlap layout
// ---------------------------------------------------------------------------

export function getEventRange(event: CalendarEvent): { start: Date; end: Date } {
	const startValue = new Date(event.start);
	const rawStart = Number.isNaN(startValue.getTime())
		? new Date()
		: startValue;
	if (event.allDay) {
		const start = startOfDay(rawStart);
		const rawEnd = new Date(event.end);
		let end = Number.isNaN(rawEnd.getTime())
			? addDays(start, 1)
			: startOfDay(rawEnd);
		if (end.getTime() <= start.getTime()) end = addDays(start, 1);
		return { start, end };
	}
	const start = rawStart;
	const rawEnd = new Date(event.end);
	let end = Number.isNaN(rawEnd.getTime()) ? new Date(start.getTime() + 30 * MINUTE_MS) : rawEnd;
	if (end.getTime() <= start.getTime()) {
		end = new Date(start.getTime() + 30 * MINUTE_MS);
	}
	return { start, end };
}

export function eventOccursOnDay(event: CalendarEvent, day: Date): boolean {
	const { start, end } = getEventRange(event);
	const dayStart = startOfDay(day).getTime();
	const dayEnd = dayStart + DAY_MS;
	return start.getTime() < dayEnd && end.getTime() > dayStart;
}

/** Events that touch the given day, sorted with all-day events first. */
export function getEventsForDay(
	events: readonly CalendarEvent[],
	day: Date,
): CalendarEvent[] {
	return events
		.filter((event) => eventOccursOnDay(event, day))
		.sort((left, right) => {
			if (left.allDay !== right.allDay) return left.allDay ? -1 : 1;
			const leftRange = getEventRange(left);
			const rightRange = getEventRange(right);
			const startDiff = leftRange.start.getTime() - rightRange.start.getTime();
			if (startDiff !== 0) return startDiff;
			return left.title.localeCompare(right.title);
		});
}

export interface PositionedEvent {
	event: CalendarEvent;
	/** Pixels from the top of the day column. */
	top: number;
	height: number;
	column: number;
	columns: number;
}

/**
 * Places timed events in a day column. Overlapping events share the column
 * width fairly, so simultaneous meetings stay readable.
 */
export function layoutTimedEvents(
	events: readonly CalendarEvent[],
	day: Date,
): PositionedEvent[] {
	const dayStart = startOfDay(day).getTime();
	const dayEnd = dayStart + DAY_MS;
	const intervals = events
		.filter((event) => !event.allDay)
		.map((event) => {
			const range = getEventRange(event);
			return {
				event,
				startMs: Math.max(range.start.getTime(), dayStart),
				endMs: Math.min(range.end.getTime(), dayEnd),
			};
		})
		.filter((item) => item.endMs > item.startMs)
		.sort((left, right) => {
			if (left.startMs !== right.startMs) return left.startMs - right.startMs;
			return right.endMs - left.endMs;
		});

	const positioned: PositionedEvent[] = [];
	let cluster: typeof intervals = [];
	let clusterEnd = -Infinity;

	const flushCluster = () => {
		if (cluster.length === 0) return;
		const columnEnds: number[] = [];
		const assignments: { item: (typeof intervals)[number]; column: number }[] =
			[];
		let columnCount = 0;
		for (const item of cluster) {
			let column = columnEnds.findIndex((end) => end <= item.startMs);
			if (column === -1) {
				column = columnEnds.length;
				columnEnds.push(item.endMs);
			} else {
				columnEnds[column] = item.endMs;
			}
			columnCount = Math.max(columnCount, column + 1);
			assignments.push({ item, column });
		}
		for (const { item, column } of assignments) {
			const top = ((item.startMs - dayStart) / 3_600_000) * HOUR_HEIGHT;
			const rawHeight =
				((item.endMs - item.startMs) / 3_600_000) * HOUR_HEIGHT;
			positioned.push({
				event: item.event,
				top,
				height: Math.max(22, rawHeight - 2),
				column,
				columns: columnCount,
			});
		}
		cluster = [];
		clusterEnd = -Infinity;
	};

	for (const item of intervals) {
		if (cluster.length === 0 || item.startMs < clusterEnd) {
			cluster.push(item);
			clusterEnd = Math.max(clusterEnd, item.endMs);
		} else {
			flushCluster();
			cluster.push(item);
			clusterEnd = item.endMs;
		}
	}
	flushCluster();
	return positioned;
}

export function getEventColorStyle(color: CalendarColor): {
	borderLeftColor: string;
	backgroundColor: string;
} {
	const token = CALENDAR_COLOR_VAR[color];
	return {
		borderLeftColor: token,
		backgroundColor: `color-mix(in srgb, ${token} 14%, var(--color-aether-base))`,
	};
}

export function getCurrentTimeTop(now: Date): number {
	const minutes = now.getHours() * 60 + now.getMinutes();
	return (minutes / 60) * HOUR_HEIGHT;
}
