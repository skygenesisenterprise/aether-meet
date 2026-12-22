import { VideoCameraIcon } from "@phosphor-icons/react";
import { MeetFeatureUnavailable } from "@/components/meet/meet-feature-unavailable";
import { getMeetLayout } from "@/components/meet/meet-layout";
import { requireMeetSession } from "@/components/meet/meet-require-session";
import type { NextPageWithLayout } from "@/pages/_app";

const MeetingsPage: NextPageWithLayout = () => {
	return (
		<MeetFeatureUnavailable
			title="Meetings"
			icon={
				<VideoCameraIcon
					className="size-10 text-aether-subtle"
					aria-hidden="true"
				/>
			}
		/>
	);
};

MeetingsPage.getLayout = getMeetLayout;

export default MeetingsPage;
export const getServerSideProps = requireMeetSession;
