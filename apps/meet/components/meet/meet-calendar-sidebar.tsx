import { Button, Checkbox, Sidebar, Text, Tooltip, cn } from "@aether-meet/react";
import {
	CaretLeftIcon,
	CaretRightIcon,
	PlusIcon,
} from "@phosphor-icons/react";
import * as React from "react";
import { useMeetCalendar } from "./meet-calendar-provider";
import {
	CALENDAR_COLOR_VAR,
	WEEKDAY_INITIALS,
	WEEKDAY_SHORT_LABELS,
	buildMonthGrid,
	eventOccursOnDay,
	formatFullDate,
	formatMonthYear,
	isSameDay,
	isSameMonth,
	isToday,
	startOfMonth,
} from "./meet-calendar-model";

function MiniCalendar() {
	const { events, selectedDate, anchorDate, selectDate } = useMeetCalendar();
	const anchorMonthTime = new Date(
		anchorDate.getFullYear(),
		anchorDate.getMonth(),
		1,
	).getTime();
	const [displayMonth, setDisplayMonth] = React.useState(() =>
		startOfMonth(anchorDate),
	);

	React.useEffect(() => {
		setDisplayMonth(new Date(anchorMonthTime));
	}, [anchorMonthTime]);

	const days = React.useMemo(
		() => buildMonthGrid(displayMonth),
		[displayMonth],
	);

	const shiftMonth = (amount: number) => {
		setDisplayMonth(
			(current) =>
				new Date(current.getFullYear(), current.getMonth() + amount, 1),
		);
	};

	return (
		<section aria-label="Mini calendar" className="px-2 pt-3">
			<div className="flex items-center justify-between px-1 pb-1.5">
				<Button
					variant="ghost"
					shape="square"
					size="xs"
					icon={CaretLeftIcon}
					aria-label="Previous month"
					onClick={() => shiftMonth(-1)}
				/>
				<Text
					size="sm"
					bold
					as="h3"
					aria-live="polite"
					DANGEROUS_className="text-center"
				>
					{formatMonthYear(displayMonth)}
				</Text>
				<Button
					variant="ghost"
					shape="square"
					size="xs"
					icon={CaretRightIcon}
					aria-label="Next month"
					onClick={() => shiftMonth(1)}
				/>
			</div>

			<div
				className="grid grid-cols-7 gap-0.5 pb-1"
				aria-hidden="true"
			>
				{WEEKDAY_INITIALS.map((initial, index) => (
					<span
						key={`${WEEKDAY_SHORT_LABELS[index]}-${index}`}
						title={WEEKDAY_SHORT_LABELS[index]}
						className="text-center text-[10px] font-medium text-aether-subtle"
					>
						{initial}
					</span>
				))}
			</div>

			<div className="grid grid-cols-7 gap-y-0.5">
				{days.map((day) => {
					const selected = isSameDay(day, selectedDate);
					const current = isToday(day);
					const inMonth = isSameMonth(day, displayMonth);
					const hasEvents = events.some((event) =>
						eventOccursOnDay(event, day),
					);
					return (
						<button
							key={day.toISOString()}
							type="button"
							onClick={() => selectDate(day)}
							aria-label={formatFullDate(day)}
							aria-pressed={selected}
							aria-current={current ? "date" : undefined}
							className={cn(
								"relative flex h-7 w-full items-center justify-center rounded-full text-xs outline-none transition-colors focus-visible:ring-2 focus-visible:ring-aether-brand",
								selected
									? "bg-aether-brand font-semibold text-aether-white"
									: current
										? "border border-aether-brand font-semibold text-aether-brand hover:bg-aether-tint"
										: inMonth
											? "text-aether-default hover:bg-aether-tint"
											: "text-aether-inactive hover:bg-aether-tint",
							)}
						>
							{day.getDate()}
							{hasEvents && (
								<span
									className={cn(
										"absolute bottom-0.5 size-1 rounded-full",
										selected ? "bg-aether-white" : "bg-aether-brand",
									)}
									aria-hidden="true"
								/>
							)}
						</button>
					);
				})}
			</div>
		</section>
	);
}

function CalendarList({
	calendars,
	visibleCalendarIds,
	onToggle,
}: {
	calendars: ReturnType<typeof useMeetCalendar>["myCalendars"];
	visibleCalendarIds: ReadonlySet<string>;
	onToggle: (calendarId: string) => void;
}) {
	return (
		<ul className="mt-1 flex flex-col gap-0.5">
			{calendars.map((calendar) => (
				<li key={calendar.id} className="rounded-md px-1 py-0.5">
					<Checkbox
						checked={visibleCalendarIds.has(calendar.id)}
						onCheckedChange={() => onToggle(calendar.id)}
						label={
							<span className="flex min-w-0 items-center gap-2">
								<span
									className="size-2.5 shrink-0 rounded-full"
									style={{
										backgroundColor: CALENDAR_COLOR_VAR[calendar.color],
									}}
									aria-hidden="true"
								/>
								<span className="truncate text-sm text-aether-default">
									{calendar.name}
								</span>
							</span>
						}
					/>
				</li>
			))}
		</ul>
	);
}

/**
 * Contextual sidebar of /meet/calendar: interactive mini calendar, My
 * calendars, Shared calendars and calendar visibility toggles.
 */
export function MeetCalendarSidebar() {
	const {
		myCalendars,
		sharedCalendars,
		visibleCalendarIds,
		toggleCalendar,
		capabilities,
	} = useMeetCalendar();

	const canCreateCalendar = capabilities.createCalendar;

	return (
		<>
			<Sidebar.Header className="h-12 justify-between gap-2 px-3">
				<Text
					variant="heading"
					as="h2"
					DANGEROUS_className="truncate text-base font-semibold"
				>
					Calendar
				</Text>
			</Sidebar.Header>
			<Sidebar.Content>
				<MiniCalendar />

				<section
					aria-label="My calendars"
					className="mt-3 border-t border-aether-hairline px-2 pt-3"
				>
					<div className="flex items-center justify-between px-1 pb-1">
						<Text variant="secondary" size="xs" bold as="h3">
							My calendars
						</Text>
						<Tooltip
							content={
								canCreateCalendar
									? "Create calendar"
									: "Calendar creation is not available yet."
							}
							side="top"
							render={
								<span
									tabIndex={0}
									className="inline-flex rounded-md outline-none focus-visible:ring-2 focus-visible:ring-aether-brand"
								/>
							}
						>
							<Button
								variant="ghost"
								shape="square"
								size="xs"
								icon={PlusIcon}
								aria-label="Create calendar"
								disabled={!canCreateCalendar}
							/>
						</Tooltip>
					</div>
					<CalendarList
						calendars={myCalendars}
						visibleCalendarIds={visibleCalendarIds}
						onToggle={toggleCalendar}
					/>
				</section>

				<section
					aria-label="Shared calendars"
					className="mt-3 border-t border-aether-hairline px-2 pt-3"
				>
					<div className="px-1 pb-1">
						<Text variant="secondary" size="xs" bold as="h3">
							Shared calendars
						</Text>
					</div>
					{sharedCalendars.length > 0 ? (
						<CalendarList
							calendars={sharedCalendars}
							visibleCalendarIds={visibleCalendarIds}
							onToggle={toggleCalendar}
						/>
					) : (
						<p className="px-1 py-1 text-xs text-aether-subtle">
							No shared calendars yet.
						</p>
					)}
				</section>
			</Sidebar.Content>
		</>
	);
}
