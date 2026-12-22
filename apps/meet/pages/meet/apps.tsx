import { SquaresFourIcon } from "@phosphor-icons/react";
import { MeetFeatureUnavailable } from "@/components/meet/meet-feature-unavailable";
import { getMeetLayout } from "@/components/meet/meet-layout";
import { requireMeetSession } from "@/components/meet/meet-require-session";
import type { NextPageWithLayout } from "@/pages/_app";

const AppsPage: NextPageWithLayout = () => {
	return (
		<MeetFeatureUnavailable
			title="Apps"
			icon={
				<SquaresFourIcon
					className="size-10 text-aether-subtle"
					aria-hidden="true"
				/>
			}
		/>
	);
};

AppsPage.getLayout = getMeetLayout;

export default AppsPage;
export const getServerSideProps = requireMeetSession;
