import { BookmarkSimpleIcon } from "@phosphor-icons/react";
import { MeetFeatureUnavailable } from "@/components/meet/meet-feature-unavailable";
import { getMeetLayout } from "@/components/meet/meet-layout";
import { requireMeetSession } from "@/components/meet/meet-require-session";
import type { NextPageWithLayout } from "@/pages/_app";

const SavedPage: NextPageWithLayout = () => {
	return (
		<MeetFeatureUnavailable
			title="Saved"
			icon={
				<BookmarkSimpleIcon
					className="size-10 text-aether-subtle"
					aria-hidden="true"
				/>
			}
		/>
	);
};

SavedPage.getLayout = getMeetLayout;

export default SavedPage;
export const getServerSideProps = requireMeetSession;
