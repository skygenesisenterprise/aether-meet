import { UserCircleIcon } from "@phosphor-icons/react";
import { MeetFeatureUnavailable } from "@/components/meet/meet-feature-unavailable";
import { getMeetLayout } from "@/components/meet/meet-layout";
import { requireMeetSession } from "@/components/meet/meet-require-session";
import type { NextPageWithLayout } from "@/pages/_app";

const ContactPage: NextPageWithLayout = () => {
	return (
		<MeetFeatureUnavailable
			title="Contact"
			icon={
				<UserCircleIcon
					className="size-10 text-aether-subtle"
					aria-hidden="true"
				/>
			}
			description="Contacts are not available yet. This view will show the selected contact once contacts are enabled."
		/>
	);
};

ContactPage.getLayout = getMeetLayout;

export default ContactPage;
export const getServerSideProps = requireMeetSession;
