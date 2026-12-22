import { Loader, Text } from "@aether-meet/react";
import Head from "next/head";
import { getMeetLayout } from "@/components/meet/meet-layout";
import { requireMeetSession } from "@/components/meet/meet-require-session";
import { MeetHome } from "@/components/meet/meet-workspace";
import type { NextPageWithLayout } from "@/pages/_app";
import { api } from "@/utils/api";

const MeetPage: NextPageWithLayout = () => {
	const listQuery = api.conversation.list.useQuery(undefined, {
		refetchInterval: 4000,
		retry: false,
	});
	const hasConversations = (listQuery.data?.length ?? 0) > 0;

	return (
		<>
			<Head>
				<title>Conversations | Aether Meet</title>
			</Head>
			{listQuery.isLoading ? (
				<div
					className="flex h-full min-h-0 flex-1 items-center justify-center gap-2 bg-aether-base"
					role="status"
					aria-live="polite"
				>
					<Loader size={16} />
					<Text variant="secondary" size="sm" as="span">
						Loading conversations
					</Text>
				</div>
			) : (
				<MeetHome state={hasConversations ? "no-selection" : "first-use"} />
			)}
		</>
	);
};

MeetPage.getLayout = getMeetLayout;

export default MeetPage;
export const getServerSideProps = requireMeetSession;
