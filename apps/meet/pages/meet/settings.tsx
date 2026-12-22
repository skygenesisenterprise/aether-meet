import { GearSixIcon } from "@phosphor-icons/react";
import { MeetFeatureUnavailable } from "@/components/meet/meet-feature-unavailable";
import { getMeetLayout } from "@/components/meet/meet-layout";
import { requireMeetSession } from "@/components/meet/meet-require-session";
import type { NextPageWithLayout } from "@/pages/_app";

const SettingsPage: NextPageWithLayout = () => {
	return (
		<MeetFeatureUnavailable
			title="Settings"
			icon={
				<GearSixIcon
					className="size-10 text-aether-subtle"
					aria-hidden="true"
				/>
			}
			description="Settings are not available yet. Profile, presence and organization controls are in the account menu for now."
		/>
	);
};

SettingsPage.getLayout = getMeetLayout;

export default SettingsPage;
export const getServerSideProps = requireMeetSession;
