import { UsersThreeIcon } from "@phosphor-icons/react";
import { MeetFeatureUnavailable } from "@/components/meet/meet-feature-unavailable";
import { getMeetLayout } from "@/components/meet/meet-layout";
import { requireMeetSession } from "@/components/meet/meet-require-session";
import type { NextPageWithLayout } from "@/pages/_app";

const TeamPage: NextPageWithLayout = () => {
	return (
		<MeetFeatureUnavailable
			title="Team"
			icon={
				<UsersThreeIcon
					className="size-10 text-aether-subtle"
					aria-hidden="true"
				/>
			}
			description="Teams are not available yet. This view will show the selected team once teams are enabled."
		/>
	);
};

TeamPage.getLayout = getMeetLayout;

export default TeamPage;
export const getServerSideProps = requireMeetSession;
