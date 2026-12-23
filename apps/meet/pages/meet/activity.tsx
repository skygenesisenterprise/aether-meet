import Head from "next/head";
import { MeetActivityCenter } from "@/components/meet/meet-activity-center";
import { getMeetLayout } from "@/components/meet/meet-layout";
import { requireMeetSession } from "@/components/meet/meet-require-session";
import type { NextPageWithLayout } from "@/pages/_app";

const ActivityPage: NextPageWithLayout = () => {
	return (
		<>
			<Head>
				<title>Activity Center | Aether Meet</title>
			</Head>
			<MeetActivityCenter />
		</>
	);
};

ActivityPage.getLayout = getMeetLayout;

export default ActivityPage;
export const getServerSideProps = requireMeetSession;
