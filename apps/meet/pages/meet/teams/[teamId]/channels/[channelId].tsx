import { HashIcon } from "@phosphor-icons/react";
import { MeetFeatureUnavailable } from "@/components/meet/meet-feature-unavailable";
import { getMeetLayout } from "@/components/meet/meet-layout";
import { requireMeetSession } from "@/components/meet/meet-require-session";
import type { NextPageWithLayout } from "@/pages/_app";

const ChannelPage: NextPageWithLayout = () => {
	return (
		<MeetFeatureUnavailable
			title="Channel"
			icon={
				<HashIcon className="size-10 text-aether-subtle" aria-hidden="true" />
			}
			description="Channels are not available yet. This view will show the selected channel once teams and channels are enabled."
		/>
	);
};

ChannelPage.getLayout = getMeetLayout;

export default ChannelPage;
export const getServerSideProps = requireMeetSession;
