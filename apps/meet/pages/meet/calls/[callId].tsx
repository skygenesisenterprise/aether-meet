import { PhoneIcon } from "@phosphor-icons/react";
import { MeetFeatureUnavailable } from "@/components/meet/meet-feature-unavailable";
import { getMeetLayout } from "@/components/meet/meet-layout";
import { requireMeetSession } from "@/components/meet/meet-require-session";
import type { NextPageWithLayout } from "@/pages/_app";

const CallPage: NextPageWithLayout = () => {
	return (
		<MeetFeatureUnavailable
			title="Call"
			icon={<PhoneIcon className="size-10 text-aether-subtle" aria-hidden="true" />}
			description="Calls are not available yet. This view will host the call once calling is enabled."
		/>
	);
};

CallPage.getLayout = getMeetLayout;

export default CallPage;
export const getServerSideProps = requireMeetSession;
