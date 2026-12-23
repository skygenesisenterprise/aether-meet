import {
	Banner,
	Button,
	Empty,
	Loader,
	Text,
} from "@aether-meet/react";
import {
	BookmarkSimpleIcon,
	ChatCircleDotsIcon,
	WarningCircleIcon,
} from "@phosphor-icons/react";
import Link from "next/link";
import { getMeetLayout } from "@/components/meet/meet-layout";
import { MeetAvatar } from "@/components/meet/meet-avatar";
import { formatConversationTime } from "@/components/meet/meet-format";
import { MeetMessageContent } from "@/components/meet/meet-message-content";
import { requireMeetSession } from "@/components/meet/meet-require-session";
import type { NextPageWithLayout } from "@/pages/_app";
import { api } from "@/utils/api";

const SavedPage: NextPageWithLayout = () => {
	const savedQuery = api.conversation.savedMessages.useQuery(undefined, {
		refetchInterval: 8000,
		retry: false,
	});
	const items = savedQuery.data ?? [];

	return (
		<div className="flex h-full min-h-0 flex-1 flex-col bg-aether-base">
			<header className="flex h-12 shrink-0 items-center gap-2 border-b border-aether-line bg-aether-base px-3 sm:px-4">
				<span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-aether-brand-subtle text-aether-brand">
					<BookmarkSimpleIcon className="size-4" aria-hidden="true" />
				</span>
				<Text
					variant="heading"
					as="h1"
					DANGEROUS_className="min-w-0 flex-1 truncate text-sm font-semibold"
				>
					Saved
				</Text>
			</header>

			<div className="min-h-0 flex-1 overflow-y-auto px-3 py-4 sm:px-6">
				<div className="mx-auto flex w-full max-w-3xl flex-col gap-3">
					{savedQuery.isLoading && (
						<div
							className="flex items-center justify-center gap-2 py-10"
							role="status"
							aria-live="polite"
						>
							<Loader size={16} />
							<Text variant="secondary" size="sm" as="span">
								Loading saved messages
							</Text>
						</div>
					)}

					{!savedQuery.isLoading && savedQuery.isError && (
						<div className="mx-auto max-w-md py-8">
							<Banner
								variant="error"
								size="sm"
								icon={<WarningCircleIcon className="size-4" />}
								description="Could not load saved messages."
							/>
							<Button
								variant="secondary"
								size="sm"
								className="mt-2 w-auto"
								onClick={() => void savedQuery.refetch()}
							>
								Retry
							</Button>
						</div>
					)}

					{!savedQuery.isLoading &&
						!savedQuery.isError &&
						items.length === 0 && (
							<Empty
								size="base"
								className="mx-auto max-w-xl"
								icon={
									<ChatCircleDotsIcon
										className="size-10 text-aether-subtle"
										aria-hidden="true"
									/>
								}
								title="No saved messages yet"
								description="Use Save message on any conversation message to keep it here for later."
							/>
						)}

					{!savedQuery.isLoading &&
						!savedQuery.isError &&
						items.length > 0 && (
							<ul className="divide-y divide-aether-hairline border-y border-aether-hairline">
								{items.map((item) => (
									<li key={item.id} className="py-3">
										<div className="flex items-start gap-3">
											<MeetAvatar
												name={item.author.name}
												image={item.author.image}
												size="sm"
											/>
											<div className="min-w-0 flex-1">
												<div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
													<span className="text-sm font-semibold text-aether-default">
														{item.author.name}
													</span>
													<span className="text-[11px] text-aether-subtle">
														{formatConversationTime(item.createdAt)}
													</span>
												</div>
												<div className="mt-1 min-w-0">
													{item.deleted ? (
														<p className="text-sm text-aether-subtle italic">
															This message was deleted.
														</p>
													) : (
														<MeetMessageContent content={item.content} />
													)}
												</div>
												<Link
													href={`/meet/${item.conversationId}`}
													className="mt-1.5 inline-block text-[11px] font-medium text-aether-brand outline-none hover:underline focus-visible:ring-2 focus-visible:ring-aether-brand"
												>
													Open conversation · {item.conversationTitle}
												</Link>
											</div>
										</div>
									</li>
								))}
							</ul>
						)}
				</div>
			</div>
		</div>
	);
};

SavedPage.getLayout = getMeetLayout;

export default SavedPage;
export const getServerSideProps = requireMeetSession;
