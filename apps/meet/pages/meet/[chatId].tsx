import Head from "next/head";
import { useRouter } from "next/router";
import { MeetConversation } from "@/components/meet/meet-conversation";
import { getMeetLayout } from "@/components/meet/meet-layout";
import { requireMeetSession } from "@/components/meet/meet-require-session";
import type { NextPageWithLayout } from "@/pages/_app";

const ConversationPage: NextPageWithLayout = () => {
	const router = useRouter();
	const chatId =
		typeof router.query.chatId === "string" ? router.query.chatId : null;

	return (
		<>
			<Head>
				<title>Conversation | Aether Meet</title>
			</Head>
			{chatId ? <MeetConversation conversationId={chatId} /> : null}
		</>
	);
};

ConversationPage.getLayout = getMeetLayout;

export default ConversationPage;
export const getServerSideProps = requireMeetSession;
