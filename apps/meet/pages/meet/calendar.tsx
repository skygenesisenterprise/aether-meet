import { CalendarBlankIcon } from "@phosphor-icons/react";
import { MeetFeatureUnavailable } from "@/components/meet/meet-feature-unavailable";
import { getMeetLayout } from "@/components/meet/meet-layout";
import { requireMeetSession } from "@/components/meet/meet-require-session";
import type { NextPageWithLayout } from "@/pages/_app";

const CalendarPage: NextPageWithLayout = () => {
	return (
		<MeetFeatureUnavailable
			title="Calendar"
			icon={
				<CalendarBlankIcon
					className="size-10 text-aether-subtle"
					aria-hidden="true"
				/>
			}
		/>
	);
};

CalendarPage.getLayout = getMeetLayout;

export default CalendarPage;
export const getServerSideProps = requireMeetSession;
