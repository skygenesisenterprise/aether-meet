import { AddressBookIcon } from "@phosphor-icons/react";
import { MeetFeatureUnavailable } from "@/components/meet/meet-feature-unavailable";
import { getMeetLayout } from "@/components/meet/meet-layout";
import { requireMeetSession } from "@/components/meet/meet-require-session";
import type { NextPageWithLayout } from "@/pages/_app";

const ContactsPage: NextPageWithLayout = () => {
	return (
		<MeetFeatureUnavailable
			title="Contacts"
			icon={
				<AddressBookIcon
					className="size-10 text-aether-subtle"
					aria-hidden="true"
				/>
			}
		/>
	);
};

ContactsPage.getLayout = getMeetLayout;

export default ContactsPage;
export const getServerSideProps = requireMeetSession;
