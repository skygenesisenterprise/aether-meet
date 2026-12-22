import {
	Banner,
	Button,
	Dialog,
	Input,
	Select,
	Switch,
	Textarea,
	Tooltip,
	cn,
} from "@aether-meet/react";
import { InfoIcon, XIcon } from "@phosphor-icons/react";
import * as React from "react";
import {
	addDays,
	formatDateInputValue,
	formatTimeInputValue,
	getTimeZoneOptions,
	parseDateAndTimeInputs,
	parseDateInput,
	startOfDay,
	type CalendarCapabilities,
	type CalendarEvent,
	type CalendarEventDraft,
	type CalendarSource,
} from "./meet-calendar-model";

interface MeetCalendarEventEditorProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	mode: "create" | "edit";
	event?: CalendarEvent | null;
	defaultStart?: Date | null;
	calendars: readonly CalendarSource[];
	defaultTimeZone: string;
	capabilities: CalendarCapabilities;
	/** Wired when a real event provider exists. No provider means no save. */
	onSave?: (draft: CalendarEventDraft) => void | Promise<void>;
}

const RECURRENCE_OPTIONS = [
	{ value: "none", label: "Does not repeat", rrule: null },
	{ value: "daily", label: "Every day", rrule: "FREQ=DAILY" },
	{ value: "weekly", label: "Every week", rrule: "FREQ=WEEKLY" },
	{
		value: "weekdays",
		label: "Every weekday (Monday to Friday)",
		rrule: "FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR",
	},
	{ value: "monthly", label: "Every month", rrule: "FREQ=MONTHLY" },
	{ value: "yearly", label: "Every year", rrule: "FREQ=YEARLY" },
] as const;

const REMINDER_OPTIONS = [
	{ value: "none", label: "No reminder", minutes: null },
	{ value: "0", label: "At start time", minutes: 0 },
	{ value: "5", label: "5 minutes before", minutes: 5 },
	{ value: "15", label: "15 minutes before", minutes: 15 },
	{ value: "30", label: "30 minutes before", minutes: 30 },
	{ value: "60", label: "1 hour before", minutes: 60 },
	{ value: "1440", label: "1 day before", minutes: 1440 },
] as const;

function recurrenceValueFor(rule: string | null): string {
	if (!rule) return "none";
	return (
		RECURRENCE_OPTIONS.find((option) => option.rrule === rule)?.value ??
		"none"
	);
}

function reminderValueFor(minutes: number | null): string {
	if (minutes === null) return "none";
	return (
		REMINDER_OPTIONS.find((option) => option.minutes === minutes)?.value ??
		"none"
	);
}

/**
 * Event editor prepared for creation and modification. All fields exist now;
 * persistence, invitations and Meet meeting creation stay disabled until the
 * matching APIs exist. Nothing is saved or sent by default.
 */
export function MeetCalendarEventEditor({
	open,
	onOpenChange,
	mode,
	event = null,
	defaultStart = null,
	calendars,
	defaultTimeZone,
	capabilities,
	onSave,
}: MeetCalendarEventEditorProps) {
	const [title, setTitle] = React.useState("");
	const [description, setDescription] = React.useState("");
	const [allDay, setAllDay] = React.useState(false);
	const [startDate, setStartDate] = React.useState("");
	const [startTime, setStartTime] = React.useState("09:00");
	const [endDate, setEndDate] = React.useState("");
	const [endTime, setEndTime] = React.useState("10:00");
	const [eventTimeZone, setEventTimeZone] =
		React.useState(defaultTimeZone);
	const [calendarId, setCalendarId] = React.useState(
		calendars[0]?.id ?? "personal",
	);
	const [location, setLocation] = React.useState("");
	const [participants, setParticipants] = React.useState("");
	const [recurrence, setRecurrence] = React.useState("none");
	const [reminder, setReminder] = React.useState("15");

	React.useEffect(() => {
		if (!open) return;
		const base = event ? new Date(event.start) : (defaultStart ?? new Date());
		const baseEnd = event
			? new Date(event.end)
			: new Date(base.getTime() + 3_600_000);

		if (event) {
			setTitle(event.title);
			setDescription(event.description);
			setAllDay(event.allDay);
			setStartDate(formatDateInputValue(base));
			setStartTime(formatTimeInputValue(base));
			const endDay = event.allDay
				? addDays(startOfDay(baseEnd), -1)
				: baseEnd;
			setEndDate(
				formatDateInputValue(
					event.allDay && endDay.getTime() < base.getTime()
						? startOfDay(base)
						: endDay,
				),
			);
			setEndTime(formatTimeInputValue(baseEnd));
			setEventTimeZone(event.timeZone || defaultTimeZone);
			setCalendarId(event.calendarId || calendars[0]?.id || "personal");
			setLocation(event.location);
			setParticipants(event.attendees.join(", "));
			setRecurrence(recurrenceValueFor(event.recurrenceRule));
			setReminder(reminderValueFor(event.reminderMinutes));
		} else {
			setTitle("");
			setDescription("");
			setAllDay(false);
			setStartDate(formatDateInputValue(base));
			setStartTime(formatTimeInputValue(base));
			setEndDate(formatDateInputValue(baseEnd));
			setEndTime(formatTimeInputValue(baseEnd));
			setEventTimeZone(defaultTimeZone);
			setCalendarId(calendars[0]?.id ?? "personal");
			setLocation("");
			setParticipants("");
			setRecurrence("none");
			setReminder("15");
		}
	}, [open, event, defaultStart, calendars, defaultTimeZone]);

	const timeZoneOptions = React.useMemo(
		() => getTimeZoneOptions(eventTimeZone),
		[eventTimeZone],
	);

	const parsedStart = parseDateAndTimeInputs(
		startDate,
		allDay ? "00:00" : startTime,
	);
	const parsedEnd = allDay
		? (() => {
				const endDay = parseDateInput(endDate);
				return endDay ? addDays(endDay, 1) : null;
			})()
		: parseDateAndTimeInputs(endDate, endTime);
	const validRange = Boolean(
		parsedStart &&
			parsedEnd &&
			parsedEnd.getTime() > parsedStart.getTime(),
	);
	const canSave = Boolean(
		onSave &&
			capabilities.saveEvents &&
			title.trim().length > 0 &&
			validRange,
	);
	const saveHint =
		!onSave || !capabilities.saveEvents
			? "Event saving is not available yet."
			: !title.trim()
				? "Add a title."
				: !validRange
					? "Check the start and end date."
					: "Save event";

	const handleSubmit = (submitEvent: React.FormEvent) => {
		submitEvent.preventDefault();
		if (!canSave || !onSave || !parsedStart || !parsedEnd) return;
		const recurrenceOption = RECURRENCE_OPTIONS.find(
			(option) => option.value === recurrence,
		);
		const reminderOption = REMINDER_OPTIONS.find(
			(option) => option.value === reminder,
		);
		const attendees = participants
			.split(/[,;\s]+/)
			.map((value) => value.trim())
			.filter(Boolean);
		const draft: CalendarEventDraft = {
			title: title.trim(),
			description: description.trim(),
			start: parsedStart.toISOString(),
			end: parsedEnd.toISOString(),
			allDay,
			timeZone: eventTimeZone,
			calendarId,
			location: location.trim(),
			attendees,
			recurrenceRule: recurrenceOption?.rrule ?? null,
			reminderMinutes: reminderOption?.minutes ?? null,
			isMeetMeeting: false,
		};
		void onSave(draft);
	};

	return (
		<Dialog.Root open={open} onOpenChange={onOpenChange}>
			<Dialog className="max-h-[90vh] w-full max-w-2xl overflow-y-auto p-5">
				<form onSubmit={handleSubmit} className="flex flex-col gap-4">
					<div className="flex items-start justify-between gap-3">
						<div className="flex min-w-0 flex-col gap-1">
							<Dialog.Title className="text-base font-semibold text-aether-default">
								{mode === "edit" ? "Edit event" : "New event"}
							</Dialog.Title>
							<Dialog.Description className="text-xs text-aether-subtle">
								Prepare event details for your calendar.
							</Dialog.Description>
						</div>
						<Dialog.Close
							render={(props) => (
								<Button
									{...props}
									variant="ghost"
									shape="square"
									size="sm"
									icon={XIcon}
									aria-label="Close event editor"
								/>
							)}
						/>
					</div>

					<Input
						label="Title"
						placeholder="Add a title"
						value={title}
						onChange={(changeEvent) => setTitle(changeEvent.target.value)}
						maxLength={200}
					/>

					<Textarea
						label="Description"
						placeholder="Add details"
						value={description}
						onChange={(changeEvent) =>
							setDescription(changeEvent.target.value)
						}
						autoResize
						minRows={2}
						maxRows={5}
					/>

					<div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2">
						<div className="flex items-center sm:pb-1.5">
							<Switch
								label="All-day event"
								checked={allDay}
								onCheckedChange={setAllDay}
							/>
						</div>
						<Select
							label="Calendar"
							value={calendarId}
							onValueChange={(value) => setCalendarId(String(value))}
						>
							{calendars.map((calendar) => (
								<Select.Option key={calendar.id} value={calendar.id}>
									{calendar.name}
								</Select.Option>
							))}
						</Select>
					</div>

					<div className="flex flex-col gap-2">
						<div
							className={cn(
								"grid grid-cols-1 gap-3",
								!allDay && "sm:grid-cols-[1fr_140px]",
							)}
						>
							<Input
								label="Start date"
								type="date"
								value={startDate}
								onChange={(changeEvent) =>
									setStartDate(changeEvent.target.value)
								}
							/>
							{!allDay && (
								<Input
									label="Start time"
									type="time"
									value={startTime}
									onChange={(changeEvent) =>
										setStartTime(changeEvent.target.value)
									}
								/>
							)}
						</div>
						<div
							className={cn(
								"grid grid-cols-1 gap-3",
								!allDay && "sm:grid-cols-[1fr_140px]",
							)}
						>
							<Input
								label="End date"
								type="date"
								value={endDate}
								onChange={(changeEvent) =>
									setEndDate(changeEvent.target.value)
								}
							/>
							{!allDay && (
								<Input
									label="End time"
									type="time"
									value={endTime}
									onChange={(changeEvent) =>
										setEndTime(changeEvent.target.value)
									}
								/>
							)}
						</div>
						{allDay && (
							<p className="text-xs text-aether-subtle">
								All-day events include the selected end date.
							</p>
						)}
						{!validRange && startDate && endDate && (
							<p className="text-xs text-aether-danger">
								The end date and time must be after the start.
							</p>
						)}
					</div>

					<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
						<Select
							label="Time zone"
							value={eventTimeZone}
							onValueChange={(value) =>
								setEventTimeZone(String(value))
							}
							description="IANA time zone. Dates use your browser time zone for now."
						>
							{timeZoneOptions.map((zone) => (
								<Select.Option key={zone} value={zone}>
									{zone}
								</Select.Option>
							))}
						</Select>
						<Input
							label="Location"
							placeholder="Add a location"
							value={location}
							onChange={(changeEvent) =>
								setLocation(changeEvent.target.value)
							}
						/>
					</div>

					<Input
						label="Participants"
						placeholder="name@example.com, name2@example.com"
						value={participants}
						onChange={(changeEvent) =>
							setParticipants(changeEvent.target.value)
						}
						description="Invitations are not sent yet."
					/>

					<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
						<Select
							label="Recurrence"
							value={recurrence}
							onValueChange={(value) => setRecurrence(String(value))}
							description="Kept as an RRULE draft; no recurring series is generated yet."
						>
							{RECURRENCE_OPTIONS.map((option) => (
								<Select.Option key={option.value} value={option.value}>
									{option.label}
								</Select.Option>
							))}
						</Select>
						<Select
							label="Reminder"
							value={reminder}
							onValueChange={(value) => setReminder(String(value))}
						>
							{REMINDER_OPTIONS.map((option) => (
								<Select.Option key={option.value} value={option.value}>
									{option.label}
								</Select.Option>
							))}
						</Select>
					</div>

					<div className="flex flex-col gap-1 rounded-lg border border-aether-hairline bg-aether-recessed/40 px-3 py-2">
						<Switch
							label="Aether Meet meeting"
							checked={false}
							onCheckedChange={() => undefined}
							disabled
						/>
						<p
							id="calendar-meet-help"
							className="text-xs text-aether-subtle"
						>
							Meeting link creation is not available yet. No meeting is
							created.
						</p>
					</div>

					<Banner
						variant="default"
						size="sm"
						icon={<InfoIcon className="size-4" />}
						description={
							onSave && capabilities.saveEvents
								? "Fill in the event details, then save."
								: "Event persistence is not available yet. Nothing is saved, and no invitation or meeting is sent or created."
						}
					/>

					<div className="flex items-center justify-end gap-2">
						<Button
							type="button"
							variant="ghost"
							size="sm"
							className="w-auto"
							onClick={() => onOpenChange(false)}
						>
							Cancel
						</Button>
						<Tooltip
							content={saveHint}
							side="top"
							render={
								<span
									tabIndex={0}
									className="inline-flex rounded-md outline-none focus-visible:ring-2 focus-visible:ring-aether-brand"
								/>
							}
						>
							<Button
								type="submit"
								variant="primary"
								size="sm"
								className="w-auto"
								disabled={!canSave}
							>
								Save event
							</Button>
						</Tooltip>
					</div>
				</form>
			</Dialog>
		</Dialog.Root>
	);
}
