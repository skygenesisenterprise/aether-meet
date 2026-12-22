import { VideoCameraIcon } from "@phosphor-icons/react";
import { MeetFeatureUnavailable } from "@/components/meet/meet-feature-unavailable";
import { getMeetLayout } from "@/components/meet/meet-layout";
import { requireMeetSession } from "@/components/meet/meet-require-session";
import type { NextPageWithLayout } from "@/pages/_app";

const MeetingPage: NextPageWithLayout = () => {
	return (
		<MeetFeatureUnavailable
			title="Meeting"
			icon={
				<VideoCameraIcon
					className="size-10 text-aether-subtle"
					aria-hidden="true"
				/>
			}
			description="Meetings are not available yet. This view will show the selected meeting once meetings are enabled."
		/>
	);
};

MeetingPage.getLayout = getMeetLayout;

export default MeetingPage;
export const getServerSideProps = requireMeetSession;
