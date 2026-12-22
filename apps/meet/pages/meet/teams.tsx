import { UsersThreeIcon } from "@phosphor-icons/react";
import { MeetFeatureUnavailable } from "@/components/meet/meet-feature-unavailable";
import { getMeetLayout } from "@/components/meet/meet-layout";
import { requireMeetSession } from "@/components/meet/meet-require-session";
import type { NextPageWithLayout } from "@/pages/_app";

const TeamsPage: NextPageWithLayout = () => {
	return (
		<MeetFeatureUnavailable
			title="Teams"
			icon={
				<UsersThreeIcon
					className="size-10 text-aether-subtle"
					aria-hidden="true"
				/>
			}
		/>
	);
};

TeamsPage.getLayout = getMeetLayout;

export default TeamsPage;
export const getServerSideProps = requireMeetSession;
