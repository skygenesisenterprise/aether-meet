import { cn } from "@aether-meet/react";
import * as React from "react";
import {
	HOUR_HEIGHT,
	WEEKDAY_SHORT_LABELS,
	type CalendarColor,
	type CalendarEvent,
	type CalendarSource,
	type CalendarView,
	buildMonthGrid,
	formatFullDate,
	formatHourLabel,
	formatTime,
	formatWeekdayShort,
	getCurrentTimeTop,
	getEventColorStyle,
	getEventRange,
	getEventsForDay,
	getTimeZoneShortLabel,
	getViewRange,
	getWeekDays,
	isSameDay,
	isSameMonth,
	isToday,
	layoutTimedEvents,
	startOfDay,
	type PositionedEvent,
} from "./meet-calendar-model";

interface MeetCalendarGridProps {
	view: CalendarView;
	anchorDate: Date;
	selectedDate: Date;
	timeZone: string;
	events: readonly CalendarEvent[];
	calendars: readonly CalendarSource[];
	visibleCalendarCount: number;
	onSelectDate: (date: Date) => void;
	onCreateEventAt: (day: Date, hour: number) => void;
	onOpenEvent: (event: CalendarEvent) => void;
}

function useNow(intervalMs = 60_000): Date {
	const [now, setNow] = React.useState(() => new Date());
	React.useEffect(() => {
		const interval = window.setInterval(() => setNow(new Date()), intervalMs);
		return () => window.clearInterval(interval);
	}, [intervalMs]);
	return now;
}

function eventColor(
	event: CalendarEvent,
	calendarById: ReadonlyMap<string, CalendarSource>,
): CalendarColor {
	return calendarById.get(event.calendarId)?.color ?? "brand";
}

function formatEventRange(event: CalendarEvent): string {
	const range = getEventRange(event);
	return `${formatTime(range.start)} – ${formatTime(range.end)}`;
}

function EventBlock({
	positioned,
	color,
	onOpenEvent,
}: {
	positioned: PositionedEvent;
	color: CalendarColor;
	onOpenEvent: (event: CalendarEvent) => void;
}) {
	const { event, top, height, column, columns } = positioned;
	return (
		<button
			type="button"
			onClick={(clickEvent) => {
				clickEvent.stopPropagation();
				onOpenEvent(event);
			}}
			aria-label={`${event.title}, ${formatEventRange(event)}`}
			className="absolute z-10 overflow-hidden rounded-md border-l-[3px] px-1.5 py-0.5 text-left text-xs shadow-aether-xs outline-none hover:z-20 hover:opacity-90 focus-visible:ring-2 focus-visible:ring-aether-brand"
			style={{
				top,
				height,
				left: `calc(${(column / columns) * 100}% + 2px)`,
				width: `calc(${100 / columns}% - 4px)`,
				color: "var(--text-color-aether-default)",
				...getEventColorStyle(color),
			}}
		>
			<span className="block truncate font-semibold">{event.title}</span>
			{height >= 38 && (
				<span className="block truncate text-[11px] text-aether-subtle">
					{formatEventRange(event)}
				</span>
			)}
		</button>
	);
}

function TimeGrid({
	view,
	anchorDate,
	timeZone,
	events,
	calendarById,
	onSelectDate,
	onCreateEventAt,
	onOpenEvent,
}: {
	view: Exclude<CalendarView, "month">;
	anchorDate: Date;
	timeZone: string;
	events: readonly CalendarEvent[];
	calendarById: ReadonlyMap<string, CalendarSource>;
	onSelectDate: (date: Date) => void;
	onCreateEventAt: (day: Date, hour: number) => void;
	onOpenEvent: (event: CalendarEvent) => void;
}) {
	const now = useNow();
	const days = React.useMemo(
		() =>
			view === "day"
				? [startOfDay(anchorDate)]
				: getWeekDays(anchorDate, view === "work-week"),
		[view, anchorDate],
	);
	const hours = React.useMemo(
		() => Array.from({ length: 24 }, (_, hour) => hour),
		[],
	);
	const gridStyle = React.useMemo<React.CSSProperties>(
		() => ({
			gridTemplateColumns: `64px repeat(${days.length}, minmax(0, 1fr))`,
		}),
		[days.length],
	);
	const minWidthClass =
		days.length === 1
			? "min-w-[320px]"
			: days.length === 5
				? "min-w-[760px]"
				: "min-w-[900px]";

	const currentTimeTop = getCurrentTimeTop(now);

	return (
		<div className="min-h-0 flex-1 overflow-auto">
			<div className={cn("flex min-h-full flex-col", minWidthClass)}>
				<div className="sticky top-0 z-20 bg-aether-base">
					<div
						className="grid border-b border-aether-line"
						style={gridStyle}
					>
						<div className="flex items-end justify-end border-r border-aether-line px-1.5 pb-1 text-[10px] text-aether-subtle">
							{getTimeZoneShortLabel(timeZone)}
						</div>
						{days.map((day) => {
							const currentDay = isSameDay(day, now);
							const selected = isSameDay(day, startOfDay(anchorDate));
							return (
								<div
									key={day.toISOString()}
									aria-label={formatFullDate(day)}
									className={cn(
										"flex flex-col items-center gap-0.5 border-r border-aether-line/70 px-1 py-1.5 last:border-r-0",
										currentDay && "bg-aether-brand-subtle/40",
										selected && !currentDay && "bg-aether-tint/50",
									)}
								>
									<span className="text-[11px] font-medium tracking-wide text-aether-subtle uppercase">
										{formatWeekdayShort(day)}
									</span>
									<span
										className={cn(
											"flex size-7 items-center justify-center rounded-full text-sm",
											currentDay
												? "bg-aether-brand font-semibold text-aether-white"
												: "text-aether-default",
										)}
									>
										{day.getDate()}
									</span>
								</div>
							);
						})}
					</div>

					<div
						className="grid border-b border-aether-line"
						style={gridStyle}
					>
						<div className="flex items-center justify-end border-r border-aether-line px-1.5 py-1 text-[10px] text-aether-subtle">
							All day
						</div>
						{days.map((day) => {
							const allDayEvents = getEventsForDay(events, day).filter(
								(event) => event.allDay,
							);
							return (
								<div
									key={day.toISOString()}
									className="flex min-h-7 flex-col gap-0.5 border-r border-aether-line/70 p-1 last:border-r-0"
								>
									{allDayEvents.map((event) => (
										<button
											key={event.id}
											type="button"
											onClick={() => onOpenEvent(event)}
											aria-label={`${event.title}, all day`}
											className="block w-full truncate rounded-sm border-l-[3px] px-1.5 py-0.5 text-left text-[11px] font-medium outline-none hover:opacity-90 focus-visible:ring-2 focus-visible:ring-aether-brand"
											style={{
												color: "var(--text-color-aether-default)",
												...getEventColorStyle(
													eventColor(event, calendarById),
												),
											}}
										>
											{event.title}
										</button>
									))}
								</div>
							);
						})}
					</div>
				</div>

				<div className="grid flex-1" style={gridStyle}>
					<div className="border-r border-aether-line bg-aether-base">
						{hours.map((hour) => (
							<div
								key={hour}
								className="relative"
								style={{ height: HOUR_HEIGHT }}
							>
								<span
									className={cn(
										"absolute right-1.5 rounded bg-aether-base px-0.5 text-[10px] text-aether-subtle",
										hour === 0 ? "top-0.5" : "-top-1.5",
									)}
								>
									{formatHourLabel(hour)}
								</span>
							</div>
						))}
					</div>

					{days.map((day) => {
						const dayEvents = getEventsForDay(events, day);
						const positioned = layoutTimedEvents(
							dayEvents.filter((event) => !event.allDay),
							day,
						);
						const currentDay = isSameDay(day, now);
						const selected = isSameDay(day, startOfDay(anchorDate));
						return (
							<div
								key={day.toISOString()}
								className={cn(
									"relative border-r border-aether-line/70 last:border-r-0",
									currentDay && "bg-aether-brand-subtle/10",
									selected && !currentDay && "bg-aether-tint/20",
								)}
								style={{ height: HOUR_HEIGHT * 24 }}
							>
								{hours.map((hour) => (
									<button
										key={hour}
										type="button"
										onClick={() => {
											onSelectDate(day);
											onCreateEventAt(day, hour);
										}}
										aria-label={`Create event on ${formatFullDate(day)} at ${formatHourLabel(hour)}`}
										className="block w-full border-b border-aether-hairline text-left outline-none transition-colors hover:bg-aether-tint/50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-aether-brand"
										style={{ height: HOUR_HEIGHT }}
									/>
								))}

								{positioned.map((item) => (
									<EventBlock
										key={item.event.id}
										positioned={item}
										color={eventColor(item.event, calendarById)}
										onOpenEvent={onOpenEvent}
									/>
								))}

								{currentDay && (
									<div
										aria-hidden="true"
										className="pointer-events-none absolute right-0 left-0 z-10"
										style={{ top: currentTimeTop }}
									>
										<div
											className="h-px w-full"
											style={{
												backgroundColor: "var(--color-aether-danger)",
											}}
										/>
										<div
											className="absolute -top-1 -left-1 size-2 rounded-full"
											style={{
												backgroundColor: "var(--color-aether-danger)",
											}}
										/>
									</div>
								)}
							</div>
						);
					})}
				</div>
			</div>
		</div>
	);
}

function MonthGrid({
	anchorDate,
	selectedDate,
	events,
	calendarById,
	onSelectDate,
	onOpenEvent,
}: {
	anchorDate: Date;
	selectedDate: Date;
	events: readonly CalendarEvent[];
	calendarById: ReadonlyMap<string, CalendarSource>;
	onSelectDate: (date: Date) => void;
	onOpenEvent: (event: CalendarEvent) => void;
}) {
	const days = React.useMemo(
		() => buildMonthGrid(anchorDate),
		[anchorDate],
	);

	return (
		<div className="min-h-0 flex-1 overflow-auto">
			<div className="flex min-h-full min-w-[720px] flex-col">
				<div className="sticky top-0 z-20 grid grid-cols-7 border-b border-aether-line bg-aether-base">
					{WEEKDAY_SHORT_LABELS.map((label, index) => (
						<div
							key={`${label}-${index}`}
							className="px-2 py-1.5 text-center text-[11px] font-medium tracking-wide text-aether-subtle uppercase"
						>
							{label}
						</div>
					))}
				</div>
				<div className="grid flex-1 grid-cols-7 grid-rows-6">
					{days.map((day) => {
						const dayEvents = getEventsForDay(events, day);
						const visibleEvents = dayEvents.slice(0, 3);
						const hiddenCount = dayEvents.length - visibleEvents.length;
						const current = isToday(day);
						const inMonth = isSameMonth(day, anchorDate);
						const selected = isSameDay(day, selectedDate);
						return (
							<div
								key={day.toISOString()}
								className={cn(
									"flex min-h-[96px] flex-col gap-0.5 border-r border-b border-aether-line/70 p-1 [&:nth-child(7n)]:border-r-0",
									!inMonth && "bg-aether-recessed/50",
									selected && "ring-1 ring-aether-brand ring-inset",
								)}
							>
								<button
									type="button"
									onClick={() => onSelectDate(day)}
									aria-label={`Select ${formatFullDate(day)}`}
									aria-pressed={selected}
									className="flex w-fit items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-aether-brand"
								>
									<span
										className={cn(
											"flex size-6 items-center justify-center rounded-full text-xs",
											current
												? "bg-aether-brand font-semibold text-aether-white"
												: inMonth
													? "text-aether-default hover:bg-aether-tint"
													: "text-aether-inactive hover:bg-aether-tint",
										)}
									>
										{day.getDate()}
									</span>
								</button>

								{visibleEvents.map((event) => (
									<button
										key={event.id}
										type="button"
										onClick={() => onOpenEvent(event)}
										aria-label={
											event.allDay
												? `${event.title}, all day`
												: `${event.title}, ${formatEventRange(event)}`
										}
										className="block w-full truncate rounded-sm border-l-[3px] px-1.5 py-0.5 text-left text-[11px] outline-none hover:opacity-90 focus-visible:ring-2 focus-visible:ring-aether-brand"
										style={{
											color: "var(--text-color-aether-default)",
											...getEventColorStyle(
												eventColor(event, calendarById),
											),
										}}
									>
										{event.allDay
											? event.title
											: `${formatTime(getEventRange(event).start)} ${event.title}`}
									</button>
								))}

								{hiddenCount > 0 && (
									<span className="px-1 text-[10px] font-medium text-aether-subtle">
										+{hiddenCount} more
									</span>
								)}
							</div>
						);
					})}
				</div>
			</div>
		</div>
	);
}

/**
 * Calendar workspace: Day, Work week, Week and Month views. The time grid
 * stays functional with zero events and supports all-day, timed and
 * simultaneous events.
 */
export function MeetCalendarGrid({
	view,
	anchorDate,
	selectedDate,
	timeZone,
	events,
	calendars,
	visibleCalendarCount,
	onSelectDate,
	onCreateEventAt,
	onOpenEvent,
}: MeetCalendarGridProps) {
	const calendarById = React.useMemo(
		() => new Map(calendars.map((calendar) => [calendar.id, calendar])),
		[calendars],
	);
	const periodRange = React.useMemo(
		() => getViewRange(view, anchorDate),
		[view, anchorDate],
	);
	const hasEventsInPeriod = React.useMemo(() => {
		const startMs = periodRange.start.getTime();
		const endMs = periodRange.end.getTime();
		return events.some((event) => {
			const range = getEventRange(event);
			return (
				range.start.getTime() < endMs && range.end.getTime() > startMs
			);
		});
	}, [events, periodRange]);

	const emptyMessage =
		visibleCalendarCount === 0
			? "No calendars are visible. Show a calendar in the sidebar."
			: !hasEventsInPeriod
				? "No events scheduled in this period."
				: null;

	return (
		<div className="relative flex min-h-0 flex-1 flex-col bg-aether-base">
			{view === "month" ? (
				<MonthGrid
					anchorDate={anchorDate}
					selectedDate={selectedDate}
					events={events}
					calendarById={calendarById}
					onSelectDate={onSelectDate}
					onOpenEvent={onOpenEvent}
				/>
			) : (
				<TimeGrid
					view={view}
					anchorDate={anchorDate}
					timeZone={timeZone}
					events={events}
					calendarById={calendarById}
					onSelectDate={onSelectDate}
					onCreateEventAt={onCreateEventAt}
					onOpenEvent={onOpenEvent}
				/>
			)}
			{emptyMessage && (
				<div
					role="status"
					className="pointer-events-none absolute bottom-4 left-1/2 z-30 -translate-x-1/2 rounded-full border border-aether-line bg-aether-base/95 px-3 py-1 text-xs text-aether-subtle shadow-aether-xs"
				>
					{emptyMessage}
				</div>
			)}
		</div>
	);
}
