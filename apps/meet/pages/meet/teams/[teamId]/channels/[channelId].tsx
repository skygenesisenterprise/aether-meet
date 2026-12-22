import { Loader } from "@aether-meet/react";
import Head from "next/head";
import { useRouter } from "next/router";
import { getMeetLayout } from "@/components/meet/meet-layout";
import { requireMeetSession } from "@/components/meet/meet-require-session";
import { MeetChannelWorkspace } from "@/components/meet/meet-channel-workspace";
import type { NextPageWithLayout } from "@/pages/_app";

const ChannelPage: NextPageWithLayout = () => {
	const router = useRouter();
	const teamId = typeof router.query.teamId === "string" ? router.query.teamId : "";
	const channelId =
		typeof router.query.channelId === "string" ? router.query.channelId : "";
	return (
		<>
			<Head>
				<title>Channel | Aether Meet</title>
			</Head>
			{teamId && channelId ? (
				<MeetChannelWorkspace teamId={teamId} channelId={channelId} />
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

ChannelPage.getLayout = getMeetLayout;

export default ChannelPage;
export const getServerSideProps = requireMeetSession;
