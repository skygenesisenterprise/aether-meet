import { Loader } from "@aether-meet/react";
import Head from "next/head";
import { useRouter } from "next/router";
import { getMeetLayout } from "@/components/meet/meet-layout";
import { requireMeetSession } from "@/components/meet/meet-require-session";
import { MeetTeamWorkspace } from "@/components/meet/meet-team-workspace";
import type { NextPageWithLayout } from "@/pages/_app";

const TeamMembersPage: NextPageWithLayout = () => {
	const router = useRouter();
	const teamId = typeof router.query.teamId === "string" ? router.query.teamId : "";
	return (
		<>
			<Head>
				<title>Team members | Aether Meet</title>
			</Head>
			{teamId ? (
				<MeetTeamWorkspace teamId={teamId} fixedTab="members" />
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

TeamMembersPage.getLayout = getMeetLayout;

export default TeamMembersPage;
export const getServerSideProps = requireMeetSession;
