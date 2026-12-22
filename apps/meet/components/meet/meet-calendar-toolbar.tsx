import { Button, Tabs, Text, Tooltip } from "@aether-meet/react";
import {
	CaretLeftIcon,
	CaretRightIcon,
	PlusIcon,
	VideoCameraIcon,
} from "@phosphor-icons/react";
import {
	CALENDAR_VIEW_OPTIONS,
	type CalendarView,
	isCalendarView,
} from "./meet-calendar-model";

interface MeetCalendarToolbarProps {
	view: CalendarView;
	onViewChange: (view: CalendarView) => void;
	periodLabel: string;
	onToday: () => void;
	onPrevious: () => void;
	onNext: () => void;
	onNewEvent: () => void;
	meetNowAvailable: boolean;
	onMeetNow?: () => void;
}

const VIEW_TABS = CALENDAR_VIEW_OPTIONS.map((option) => ({
	value: option.value,
	label: option.label,
}));

export function MeetCalendarToolbar({
	view,
	onViewChange,
	periodLabel,
	onToday,
	onPrevious,
	onNext,
	onNewEvent,
	meetNowAvailable,
	onMeetNow,
}: MeetCalendarToolbarProps) {
	return (
		<div className="flex min-h-12 shrink-0 flex-wrap items-center gap-2 border-b border-aether-line bg-aether-base px-3 py-2 sm:px-4">
			<div className="flex shrink-0 items-center gap-1">
				<Button
					variant="secondary"
					size="sm"
					className="w-auto"
					onClick={onToday}
				>
					Today
				</Button>
				<Button
					variant="ghost"
					shape="square"
					size="sm"
					icon={CaretLeftIcon}
					aria-label="Previous period"
					onClick={onPrevious}
				/>
				<Button
					variant="ghost"
					shape="square"
					size="sm"
					icon={CaretRightIcon}
					aria-label="Next period"
					onClick={onNext}
				/>
			</div>

			<Text
				variant="heading"
				as="h2"
				DANGEROUS_className="min-w-0 flex-1 basis-40 truncate text-sm font-semibold sm:text-base"
			>
				{periodLabel}
			</Text>

			<div className="flex shrink-0 flex-wrap items-center gap-2">
				<Tabs
					variant="segmented"
					size="sm"
					tabs={VIEW_TABS}
					value={view}
					onValueChange={(value) => {
						if (isCalendarView(value)) onViewChange(value);
					}}
				/>
				<Tooltip
					content={
						meetNowAvailable
							? "Start an Aether Meet meeting"
							: "Meet now is not available yet."
					}
					side="bottom"
					render={
						<span
							tabIndex={0}
							className="inline-flex rounded-md outline-none focus-visible:ring-2 focus-visible:ring-aether-brand"
						/>
					}
				>
					<Button
						variant="secondary"
						size="sm"
						icon={VideoCameraIcon}
						className="w-auto"
						disabled={!meetNowAvailable}
						onClick={onMeetNow}
					>
						Meet now
					</Button>
				</Tooltip>
				<Button
					variant="primary"
					size="sm"
					icon={PlusIcon}
					className="w-auto"
					onClick={onNewEvent}
				>
					New event
				</Button>
			</div>
		</div>
	);
}
