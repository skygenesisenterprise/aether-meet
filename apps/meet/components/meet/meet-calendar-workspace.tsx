import * as React from "react";
import { MeetCalendarEventEditor } from "./meet-calendar-event-editor";
import { MeetCalendarGrid } from "./meet-calendar-grid";
import { useMeetCalendar } from "./meet-calendar-provider";
import { MeetCalendarToolbar } from "./meet-calendar-toolbar";
import {
	combineDateAndHour,
	formatPeriodLabel,
	isSameDay,
	type CalendarEvent,
} from "./meet-calendar-model";

interface EditorState {
	open: boolean;
	mode: "create" | "edit";
	event: CalendarEvent | null;
	defaultStart: Date | null;
}

/**
 * Composes the calendar toolbar, grid and event editor. Calendar data comes
 * from MeetCalendarProvider; the event editor stays open for future providers
 * but saving, invitations and Meet creation remain disabled without APIs.
 */
export function MeetCalendarWorkspace() {
	const {
		view,
		anchorDate,
		selectedDate,
		visibleEvents,
		calendars,
		visibleCalendarCount,
		timeZone,
		capabilities,
		setView,
		selectDate,
		goToday,
		goPrevious,
		goNext,
	} = useMeetCalendar();

	const [editor, setEditor] = React.useState<EditorState>({
		open: false,
		mode: "create",
		event: null,
		defaultStart: null,
	});

	const openNewEvent = React.useCallback(
		(start?: Date) => {
			let base: Date;
			if (start) {
				base = start;
			} else {
				const now = new Date();
				if (isSameDay(selectedDate, now)) {
					base = new Date(
						now.getFullYear(),
						now.getMonth(),
						now.getDate(),
						now.getHours() + 1,
						0,
						0,
						0,
					);
				} else {
					base = new Date(
						selectedDate.getFullYear(),
						selectedDate.getMonth(),
						selectedDate.getDate(),
						9,
						0,
						0,
						0,
					);
				}
			}
			setEditor({
				open: true,
				mode: "create",
				event: null,
				defaultStart: base,
			});
		},
		[selectedDate],
	);

	const openEditEvent = React.useCallback((event: CalendarEvent) => {
		setEditor({
			open: true,
			mode: "edit",
			event,
			defaultStart: null,
		});
	}, []);

	const handleEditorOpenChange = React.useCallback((open: boolean) => {
		setEditor((current) => ({ ...current, open }));
	}, []);

	const periodLabel = formatPeriodLabel(view, anchorDate);

	return (
		<>
			<h1 className="sr-only">Calendar</h1>
			<div
				className="flex h-full min-h-0 flex-1 flex-col bg-aether-base"
				data-meet-calendar-view={view}
			>
				<MeetCalendarToolbar
					view={view}
					onViewChange={setView}
					periodLabel={periodLabel}
					onToday={goToday}
					onPrevious={goPrevious}
					onNext={goNext}
					onNewEvent={() => openNewEvent()}
					meetNowAvailable={capabilities.meetMeetings}
				/>
				<MeetCalendarGrid
					view={view}
					anchorDate={anchorDate}
					selectedDate={selectedDate}
					timeZone={timeZone}
					events={visibleEvents}
					calendars={calendars}
					visibleCalendarCount={visibleCalendarCount}
					onSelectDate={selectDate}
					onCreateEventAt={(day, hour) => {
						const slot = combineDateAndHour(day, hour);
						selectDate(day);
						openNewEvent(slot);
					}}
					onOpenEvent={openEditEvent}
				/>
			</div>
			<MeetCalendarEventEditor
				open={editor.open}
				onOpenChange={handleEditorOpenChange}
				mode={editor.mode}
				event={editor.event}
				defaultStart={editor.defaultStart}
				calendars={calendars}
				defaultTimeZone={timeZone}
				capabilities={capabilities}
			/>
		</>
	);
}
