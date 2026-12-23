import {
	Banner,
	Button,
	Empty,
	Loader,
	Text,
} from "@aether-meet/react";
import {
	ClockIcon,
	FolderIcon,
	UsersThreeIcon,
	WarningCircleIcon,
} from "@phosphor-icons/react";
import { useRouter } from "next/router";
import * as React from "react";
import { api } from "@/utils/api";
import { useMeetAccount } from "./meet-account-provider";
import { MeetAvatar } from "./meet-avatar";
import type { MeetConversationTab } from "./meet-conversation-tabs";
import { formatDayLabel, formatMessageTime } from "./meet-format";

export interface ConversationMember {
	id: string;
	name: string;
	email: string;
	image: string | null;
}

function PanelShell({ children }: { children: React.ReactNode }) {
	return (
		<div className="mx-auto flex w-full max-w-3xl flex-col gap-5 p-4 sm:p-6">
			{children}
		</div>
	);
}

/** Files shared in this conversation. Aether Drive is not connected yet. */
export function ConversationFilesPanel() {
	return (
		<div className="flex min-h-full items-center justify-center p-6">
			<Empty
				size="base"
				className="max-w-xl"
				icon={
					<FolderIcon
						className="size-10 text-aether-subtle"
						aria-hidden="true"
					/>
				}
				title="No shared files yet"
				description="File sharing in conversations is not connected yet. Files from Aether Drive will appear here when the integration is available."
			/>
		</div>
	);
}

/** Participants, organization context and conversation permissions. */
export function ConversationOrganizationPanel({
	members,
}: {
	members: ConversationMember[];
}) {
	const { user, activeOrganizationId, organizations, organizationsLoading } =
		useMeetAccount();
	const organization =
		organizations.find((item) => item.id === activeOrganizationId) ?? null;

	return (
		<PanelShell>
			<section aria-labelledby="conversation-participants-heading">
				<div className="mb-2 flex items-baseline gap-2">
					<Text
						variant="heading"
						as="h2"
						DANGEROUS_className="text-sm font-semibold text-aether-default"
					>
						<span id="conversation-participants-heading">Participants</span>
					</Text>
					<span className="text-[11px] text-aether-subtle tabular-nums">
						{members.length}
					</span>
				</div>
				<ul className="flex flex-col gap-1 rounded-lg border border-aether-line bg-aether-base p-1.5">
					{members.map((member) => (
						<li key={member.id} className="flex items-center gap-2.5 rounded-md px-1.5 py-1.5">
							<MeetAvatar
								name={member.name}
								image={member.image}
								size="sm"
							/>
							<div className="min-w-0 flex-1">
								<p className="truncate text-sm text-aether-default">
									{member.name}
									{member.id === user?.id && (
										<span className="ml-1 text-[11px] text-aether-subtle">
											(you)
										</span>
									)}
								</p>
								<p className="truncate text-[11px] text-aether-subtle">
									{member.email}
								</p>
							</div>
						</li>
					))}
				</ul>
			</section>

			<section aria-labelledby="conversation-organization-heading">
				<Text
					variant="heading"
					as="h2"
					DANGEROUS_className="mb-2 text-sm font-semibold text-aether-default"
				>
					<span id="conversation-organization-heading">Organization</span>
				</Text>
				<div className="flex flex-col gap-1 rounded-lg border border-aether-line bg-aether-base px-3 py-2.5">
					{organizationsLoading ? (
						<span className="flex items-center gap-2 text-xs text-aether-subtle">
							<Loader size={12} />
							Loading organization
						</span>
					) : organization ? (
						<>
							<span className="text-sm font-medium text-aether-default">
								{organization.name}
							</span>
							<span className="text-xs text-aether-subtle">
								Active organization
							</span>
						</>
					) : (
						<>
							<span className="text-sm font-medium text-aether-default">
								Personal workspace
							</span>
							<span className="text-xs text-aether-subtle">
								This conversation is outside an organization.
							</span>
						</>
					)}
				</div>
			</section>

			<section aria-labelledby="conversation-permissions-heading">
				<Text
					variant="heading"
					as="h2"
					DANGEROUS_className="mb-2 text-sm font-semibold text-aether-default"
				>
					<span id="conversation-permissions-heading">
						Permissions and settings
					</span>
				</Text>
				<p className="rounded-lg border border-aether-hairline bg-aether-recessed px-3 py-2.5 text-xs leading-5 text-aether-subtle">
					Only conversation members can see this conversation. Changing
					participants or conversation settings is not available yet.
				</p>
			</section>
		</PanelShell>
	);
}

/** Real activity events linked to this conversation. */
export function ConversationActivityPanel({
	conversationId,
}: {
	conversationId: string;
}) {
	const activityQuery = api.activity.list.useQuery(
		{ limit: 100 },
		{ retry: false },
	);

	const items = React.useMemo(
		() =>
			(activityQuery.data?.items ?? []).filter(
				(item) =>
					item.conversationId === conversationId ||
					(item.resourceType === "conversation" &&
						item.resourceId === conversationId),
			),
		[activityQuery.data, conversationId],
	);

	if (activityQuery.isLoading) {
		return (
			<div
				className="flex items-center justify-center gap-2 py-12"
				role="status"
				aria-live="polite"
			>
				<Loader size={16} />
				<Text variant="secondary" size="sm" as="span">
					Loading activity
				</Text>
			</div>
		);
	}

	if (activityQuery.isError) {
		return (
			<PanelShell>
				<Banner
					variant="error"
					size="sm"
					icon={<WarningCircleIcon className="size-4" />}
					description="Could not load activity for this conversation."
				/>
				<Button
					variant="secondary"
					size="sm"
					className="w-auto self-start"
					onClick={() => void activityQuery.refetch()}
				>
					Retry
				</Button>
			</PanelShell>
		);
	}

	if (items.length === 0) {
		return (
			<div className="flex min-h-full items-center justify-center p-6">
				<Empty
					size="base"
					className="max-w-xl"
					icon={
						<ClockIcon
							className="size-10 text-aether-subtle"
							aria-hidden="true"
						/>
					}
					title="No activity yet"
					description="Conversation events, member changes and related calls or meetings will appear here."
				/>
			</div>
		);
	}

	return (
		<PanelShell>
			<ul
				aria-label="Conversation activity"
				className="flex flex-col gap-1.5"
			>
				{items.map((item) => (
					<li
						key={item.id}
						className="flex items-start gap-2.5 rounded-lg border border-aether-line bg-aether-base px-3 py-2.5"
					>
						<MeetAvatar
							name={item.actor?.name ?? item.title}
							image={item.actor?.image ?? null}
							size="sm"
						/>
						<div className="min-w-0 flex-1">
							<div className="flex flex-wrap items-baseline justify-between gap-x-2">
								<span className="text-sm font-medium text-aether-default">
									{item.title}
								</span>
								<span className="text-[11px] text-aether-subtle">
									{formatDayLabel(item.createdAt)},{" "}
									{formatMessageTime(item.createdAt)}
								</span>
							</div>
							{(item.body || item.excerpt) && (
								<p className="mt-0.5 text-xs leading-5 text-aether-subtle">
									{item.body || item.excerpt}
								</p>
							)}
						</div>
					</li>
				))}
			</ul>
		</PanelShell>
	);
}

const NEW_TAB_COPY: Record<
	Exclude<MeetConversationTab, "chat">,
	{
		title: string;
		description: string;
		icon: React.ReactNode;
	}
> = {
	files: {
		title: "Files for this conversation",
		description:
			"Files shared in the conversation will appear here after you send the first message.",
		icon: (
			<FolderIcon
				className="size-10 text-aether-subtle"
				aria-hidden="true"
			/>
		),
	},
	organization: {
		title: "Conversation organization",
		description:
			"Participants and organization details will appear here after you start the conversation.",
		icon: (
			<UsersThreeIcon
				className="size-10 text-aether-subtle"
				aria-hidden="true"
			/>
		),
	},
	activity: {
		title: "Conversation activity",
		description:
			"Conversation events will appear here after you start the conversation.",
		icon: (
			<ClockIcon
				className="size-10 text-aether-subtle"
				aria-hidden="true"
			/>
		),
	},
};

/** Empty state for non-chat tabs before a conversation is persisted. */
export function ConversationNewTabEmpty({
	tab,
}: {
	tab: Exclude<MeetConversationTab, "chat">;
}) {
	const router = useRouter();
	const copy = NEW_TAB_COPY[tab];

	return (
		<div className="flex min-h-full items-center justify-center p-6">
			<Empty
				size="base"
				className="max-w-xl"
				icon={copy.icon}
				title={copy.title}
				description={copy.description}
				contents={
					<Button
						variant="secondary"
						size="sm"
						className="w-auto"
						onClick={() =>
							void router.push(
								{
									pathname: router.pathname,
									query: { ...router.query, tab: "chat" },
								},
								undefined,
								{ shallow: true, scroll: false },
							)
						}
					>
						Go to Chat
					</Button>
				}
			/>
		</div>
	);
}
