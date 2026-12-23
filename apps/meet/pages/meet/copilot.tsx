import { SparkleIcon } from "@phosphor-icons/react";
import { MeetFeatureUnavailable } from "@/components/meet/meet-feature-unavailable";
import { getMeetLayout } from "@/components/meet/meet-layout";
import { requireMeetSession } from "@/components/meet/meet-require-session";
import type { NextPageWithLayout } from "@/pages/_app";

const CopilotPage: NextPageWithLayout = () => {
	return (
		<MeetFeatureUnavailable
			title="Copilot"
			icon={
				<SparkleIcon
					className="size-10 text-aether-subtle"
					aria-hidden="true"
				/>
			}
			description="Copilot is prepared as an Aether Meet module. Its conversational assistance will appear here when the service is connected."
		/>
	);
};

CopilotPage.getLayout = getMeetLayout;

export default CopilotPage;
export const getServerSideProps = requireMeetSession;
