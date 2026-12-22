import { FolderIcon } from "@phosphor-icons/react";
import { MeetFeatureUnavailable } from "@/components/meet/meet-feature-unavailable";
import { getMeetLayout } from "@/components/meet/meet-layout";
import { requireMeetSession } from "@/components/meet/meet-require-session";
import type { NextPageWithLayout } from "@/pages/_app";

const FilesPage: NextPageWithLayout = () => {
	return (
		<MeetFeatureUnavailable
			title="Files"
			icon={
				<FolderIcon className="size-10 text-aether-subtle" aria-hidden="true" />
			}
		/>
	);
};

FilesPage.getLayout = getMeetLayout;

export default FilesPage;
export const getServerSideProps = requireMeetSession;
