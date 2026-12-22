import { BellIcon } from "@phosphor-icons/react";
import { MeetFeatureUnavailable } from "@/components/meet/meet-feature-unavailable";
import { getMeetLayout } from "@/components/meet/meet-layout";
import { requireMeetSession } from "@/components/meet/meet-require-session";
import type { NextPageWithLayout } from "@/pages/_app";

const ActivityPage: NextPageWithLayout = () => {
	return (
		<MeetFeatureUnavailable
			title="Activity"
			icon={<BellIcon className="size-10 text-aether-subtle" aria-hidden="true" />}
		/>
	);
};

ActivityPage.getLayout = getMeetLayout;

export default ActivityPage;
export const getServerSideProps = requireMeetSession;
