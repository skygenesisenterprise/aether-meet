import { MagnifyingGlassIcon } from "@phosphor-icons/react";
import { MeetFeatureUnavailable } from "@/components/meet/meet-feature-unavailable";
import { getMeetLayout } from "@/components/meet/meet-layout";
import { requireMeetSession } from "@/components/meet/meet-require-session";
import type { NextPageWithLayout } from "@/pages/_app";

const SearchPage: NextPageWithLayout = () => {
	return (
		<MeetFeatureUnavailable
			title="Search"
			icon={
				<MagnifyingGlassIcon
					className="size-10 text-aether-subtle"
					aria-hidden="true"
				/>
			}
			description="Search across messages, files and people is not available yet. Use the global search in the header to jump to a section."
		/>
	);
};

SearchPage.getLayout = getMeetLayout;

export default SearchPage;
export const getServerSideProps = requireMeetSession;
