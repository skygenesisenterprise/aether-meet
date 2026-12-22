import Head from "next/head";
import { getMeetLayout } from "@/components/meet/meet-layout";
import { requireMeetSession } from "@/components/meet/meet-require-session";
import { MeetTeamsWorkspace } from "@/components/meet/meet-teams-workspace";
import type { NextPageWithLayout } from "@/pages/_app";

const TeamsPage: NextPageWithLayout = () => {
	return (
		<>
			<Head>
				<title>Teams | Aether Meet</title>
			</Head>
			<MeetTeamsWorkspace />
		</>
	);
};

TeamsPage.getLayout = getMeetLayout;

export default TeamsPage;
export const getServerSideProps = requireMeetSession;
