import { Loader } from "@aether-meet/react";
import Head from "next/head";
import { useRouter } from "next/router";
import { getMeetLayout } from "@/components/meet/meet-layout";
import { requireMeetSession } from "@/components/meet/meet-require-session";
import { MeetTeamSettings } from "@/components/meet/meet-team-settings";
import type { NextPageWithLayout } from "@/pages/_app";

const TeamSettingsPage: NextPageWithLayout = () => {
	const router = useRouter();
	const teamId = typeof router.query.teamId === "string" ? router.query.teamId : "";
	return (
		<>
			<Head>
				<title>Team settings | Aether Meet</title>
			</Head>
			{teamId ? (
				<MeetTeamSettings teamId={teamId} />
			) : (
				<div
					className="flex h-full flex-1 items-center justify-center"
					role="status"
					aria-live="polite"
				>
					<Loader size={16} />
				</div>
			)}
		</>
	);
};

TeamSettingsPage.getLayout = getMeetLayout;

export default TeamSettingsPage;
export const getServerSideProps = requireMeetSession;
