import { PhoneIcon } from "@phosphor-icons/react";
import { MeetFeatureUnavailable } from "@/components/meet/meet-feature-unavailable";
import { getMeetLayout } from "@/components/meet/meet-layout";
import { requireMeetSession } from "@/components/meet/meet-require-session";
import type { NextPageWithLayout } from "@/pages/_app";

const CallsPage: NextPageWithLayout = () => {
	return (
		<MeetFeatureUnavailable
			title="Calls"
			icon={<PhoneIcon className="size-10 text-aether-subtle" aria-hidden="true" />}
		/>
	);
};

CallsPage.getLayout = getMeetLayout;

export default CallsPage;
export const getServerSideProps = requireMeetSession;
