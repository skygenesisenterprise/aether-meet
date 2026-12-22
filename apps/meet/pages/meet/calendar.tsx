import Head from "next/head";
import { MeetCalendarWorkspace } from "@/components/meet/meet-calendar-workspace";
import { getMeetLayout } from "@/components/meet/meet-layout";
import { requireMeetSession } from "@/components/meet/meet-require-session";
import type { NextPageWithLayout } from "@/pages/_app";

const CalendarPage: NextPageWithLayout = () => {
	return (
		<>
			<Head>
				<title>Calendar | Aether Meet</title>
			</Head>
			<MeetCalendarWorkspace />
		</>
	);
};

CalendarPage.getLayout = getMeetLayout;

export default CalendarPage;
export const getServerSideProps = requireMeetSession;
