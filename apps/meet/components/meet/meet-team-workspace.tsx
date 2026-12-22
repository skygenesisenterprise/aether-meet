import {
	Banner,
	Badge,
	Button,
	DropdownMenu,
	Empty,
	Loader,
	Tabs,
	Text,
} from "@aether-meet/react";
import {
	ArrowLeftIcon,
	ArrowRightIcon,
	DotsThreeIcon,
	HashIcon,
	PlusIcon,
	SignOutIcon,
	TrashIcon,
	UserPlusIcon,
	UsersThreeIcon,
	WarningCircleIcon,
} from "@phosphor-icons/react";
import Link from "next/link";
import { useRouter } from "next/router";
import * as React from "react";
import { toast } from "sonner";
import { api } from "@/utils/api";
import { useMeetAccount } from "./meet-account-provider";
import { MeetAvatar } from "./meet-avatar";
import { MeetConfirmDialog } from "./meet-confirm-dialog";
import { MeetCreateChannelDialog } from "./meet-create-channel-dialog";
import { MeetTeamAvatar } from "./meet-team-avatar";
import { MeetTeamMembers } from "./meet-team-members";

export type MeetTeamTab = "overview" | "members" | "about";

const ROLE_LABEL: Record<string, string> = {
	owner: "Owner",
	"co-owner": "Co-owner",
	member: "Member",
	guest: "Guest",
};

/**
 * Team workspace: compact header with grouped actions, Overview, Members and
 * About tabs, with Settings exposed as its own permission-gated tab.
 */
export function MeetTeamWorkspace({
	teamId,
	fixedTab,
}: {
	teamId: string;
	fixedTab?: MeetTeamTab;
}) {
	const router = useRouter();
	const utils = api.useUtils();
	const { user } = useMeetAccount();
	const [newChannelOpen, setNewChannelOpen] = React.useState(false);
	const [deleteOpen, setDeleteOpen] = React.useState(false);

	const teamQuery = api.team.get.useQuery(
		{ teamId },
		{ enabled: Boolean(teamId), refetchInterval: 5000, retry: false },
	);

	const membersQuery = api.team.members.useQuery(
		{ teamId },
		{
			enabled: Boolean(teamId) && teamQuery.isSuccess,
			refetchInterval: 10000,
			retry: false,
		},
	);

	const markReadMutation = api.team.markRead.useMutation({
		onSuccess: () => utils.team.list.invalidate(),
	});
	const leaveMutation = api.team.leave.useMutation({
		onSuccess: async () => {
			await Promise.all([
				utils.team.list.invalidate(),
				utils.team.discover.invalidate(),
			]);
			toast.success("You left the team.");
			void router.push("/meet/teams");
		},
		onError: (error) =>
			toast.error(error.message || "Could not leave the team."),
	});
	const deleteMutation = api.team.delete.useMutation({
		onSuccess: async () => {
			setDeleteOpen(false);
			await Promise.all([
				utils.team.list.invalidate(),
				utils.team.discover.invalidate(),
			]);
			toast.success("Team deleted.");
			void router.push("/meet/teams");
		},
		onError: (error) =>
			toast.error(error.message || "Could not delete the team."),
	});

	const loadedTeamId = markReadMutation.variables?.teamId;
	React.useEffect(() => {
		if (teamQuery.data && loadedTeamId !== teamId) {
			markReadMutation.mutate({ teamId });
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [teamId, teamQuery.data]);

	const queryTab = typeof router.query.tab === "string" ? router.query.tab : null;
	const activeTab: MeetTeamTab =
		fixedTab ?? (queryTab === "about" ? "about" : "overview");

	const handleTabChange = (value: string) => {
		if (value === "members") {
			void router.push(`/meet/teams/${teamId}/members`);
			return;
		}
		if (value === "about") {
			void router.push(`/meet/teams/${teamId}?tab=about`);
			return;
		}
		if (value === "settings") {
			void router.push(`/meet/teams/${teamId}/settings`);
			return;
		}
		void router.push(`/meet/teams/${teamId}`);
	};

	if (teamQuery.isLoading) {
		return (
			<div
				className="flex h-full flex-1 items-center justify-center gap-2"
				role="status"
				aria-live="polite"
			>
				<Loader size={16} />
				<Text variant="secondary" size="sm" as="span">
					Loading team
				</Text>
			</div>
		);
	}

	const notFound =
		teamQuery.error?.data?.code === "NOT_FOUND" ||
		teamQuery.error?.data?.code === "FORBIDDEN";

	if (teamQuery.isError || !teamQuery.data) {
		return (
			<div className="flex h-full flex-1 flex-col">
				<div className="flex h-12 shrink-0 items-center gap-2 border-b border-aether-line bg-aether-base px-4">
					<Text variant="heading" as="h1" DANGEROUS_className="text-sm font-semibold">
						Team
					</Text>
				</div>
				<div className="flex min-h-0 flex-1 items-center justify-center p-6">
					{notFound ? (
						<Empty
							size="base"
							className="max-w-xl"
							icon={
								<UsersThreeIcon
									className="size-10 text-aether-subtle"
									aria-hidden="true"
								/>
							}
							title="Team not found"
							description="This team does not exist or you do not have access to it."
							contents={
								<Button
									variant="secondary"
									size="sm"
									icon={ArrowLeftIcon}
									className="w-auto"
									onClick={() => void router.push("/meet/teams")}
								>
									Back to Teams
								</Button>
							}
						/>
					) : (
						<div className="w-full max-w-md">
							<Banner
								variant="error"
								size="sm"
								icon={<WarningCircleIcon className="size-4" />}
								description="Could not load this team."
							/>
							<Button
								variant="secondary"
								size="sm"
								className="mt-2 w-auto"
								onClick={() => void teamQuery.refetch()}
							>
								Retry
							</Button>
						</div>
					)}
				</div>
			</div>
		);
	}

	const { team, role, channels, memberCount } = teamQuery.data;
	const canManage = role === "owner" || role === "co-owner";
	const isOwner = role === "owner";
	const members = membersQuery.data ?? [];
	const tabs = [
		{ value: "overview", label: "Overview" },
		{ value: "members", label: "Members" },
		{ value: "about", label: "About" },
		...(canManage ? [{ value: "settings", label: "Settings" }] : []),
	];
	const createdAt = new Intl.DateTimeFormat("en-US", {
		month: "long",
		day: "numeric",
		year: "numeric",
	}).format(new Date(team.createdAt));

	return (
		<div className="flex h-full min-h-0 flex-1 flex-col bg-aether-base">
			<div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-aether-line bg-aether-base px-3 py-2 sm:px-4">
				<MeetTeamAvatar name={team.name} image={team.avatar} size="sm" />
				<div className="min-w-0 flex-1">
					<div className="flex min-w-0 items-center gap-2">
						<Text
							variant="heading"
							as="h1"
							DANGEROUS_className="min-w-0 truncate text-sm font-semibold"
						>
							{team.name}
						</Text>
						<Badge variant="outline" className="hidden shrink-0 sm:inline-flex">
							{team.visibility === "private" ? "Private" : "Organization"}
						</Badge>
					</div>
					{team.description && (
						<p className="truncate text-xs text-aether-subtle">
							{team.description}
						</p>
					)}
				</div>
				<span className="hidden items-center gap-1 text-xs text-aether-subtle sm:inline-flex">
					<UsersThreeIcon className="size-3.5" aria-hidden="true" />
					<span className="tabular-nums">{memberCount}</span>
				</span>
				{canManage && (
					<Button
						variant="secondary"
						size="sm"
						icon={PlusIcon}
						className="w-auto"
						onClick={() => setNewChannelOpen(true)}
					>
						New channel
					</Button>
				)}
				{canManage && (
					<Button
						variant="ghost"
						size="sm"
						icon={UserPlusIcon}
						className="w-auto"
						onClick={() => void router.push(`/meet/teams/${teamId}/members`)}
					>
						Invite
					</Button>
				)}
				<DropdownMenu>
					<DropdownMenu.Trigger>
						<Button
							variant="ghost"
							shape="square"
							size="sm"
							icon={DotsThreeIcon}
							aria-label="Team actions"
						/>
					</DropdownMenu.Trigger>
					<DropdownMenu.Content align="end" className="w-52">
						<DropdownMenu.LinkItem href={`/meet/teams/${teamId}`}>
							Open team
						</DropdownMenu.LinkItem>
						<DropdownMenu.LinkItem href={`/meet/teams/${teamId}/members`}>
							Manage members
						</DropdownMenu.LinkItem>
						{canManage && (
							<DropdownMenu.Item
								icon={PlusIcon}
								onClick={() => setNewChannelOpen(true)}
							>
								Create channel
							</DropdownMenu.Item>
						)}
						{canManage && (
							<DropdownMenu.LinkItem href={`/meet/teams/${teamId}/settings`}>
								Edit team
							</DropdownMenu.LinkItem>
						)}
						<DropdownMenu.Separator />
						<DropdownMenu.Item
							icon={SignOutIcon}
							onClick={() => leaveMutation.mutate({ teamId })}
						>
							Leave team
						</DropdownMenu.Item>
						{isOwner && (
							<DropdownMenu.Item
								icon={TrashIcon}
								variant="danger"
								onClick={() => setDeleteOpen(true)}
							>
								Delete team
							</DropdownMenu.Item>
						)}
					</DropdownMenu.Content>
				</DropdownMenu>
			</div>

			<div className="shrink-0 border-b border-aether-line bg-aether-base px-3 sm:px-4">
				<Tabs
					variant="underline"
					size="sm"
					tabs={tabs}
					value={activeTab}
					onValueChange={handleTabChange}
				/>
			</div>

			<div className="min-h-0 flex-1 overflow-y-auto">
				{activeTab === "overview" && (
					<div className="mx-auto grid w-full max-w-5xl grid-cols-1 gap-x-8 gap-y-6 px-4 py-5 sm:px-6 lg:grid-cols-[minmax(0,1fr)_280px]">
						<div className="flex min-w-0 flex-col gap-6">
							<section aria-labelledby="team-channels-heading">
								<div className="flex items-center justify-between gap-2">
									<div className="flex items-baseline gap-2">
										<Text
											variant="heading"
											as="h2"
											id="team-channels-heading"
											DANGEROUS_className="text-sm font-semibold"
										>
											Channels
										</Text>
										<span className="text-xs text-aether-subtle tabular-nums">
											{channels.length}
										</span>
									</div>
									{canManage && (
										<Button
											variant="ghost"
											size="xs"
											icon={PlusIcon}
											className="w-auto"
											onClick={() => setNewChannelOpen(true)}
										>
											New channel
										</Button>
									)}
								</div>
								{channels.length > 0 ? (
									<ul className="mt-2 divide-y divide-aether-hairline border-y border-aether-hairline">
										{channels.map((channel) => (
											<li key={channel.id}>
												<Link
													href={`/meet/teams/${teamId}/channels/${channel.id}`}
													className="group flex items-center gap-3 px-1 py-2.5 outline-none transition-colors hover:bg-aether-tint/60 focus-visible:ring-2 focus-visible:ring-aether-brand"
												>
													<HashIcon
														className="size-4 shrink-0 text-aether-subtle"
														aria-hidden="true"
													/>
													<div className="min-w-0 flex-1">
														<div className="flex items-center gap-1.5">
															<span className="truncate text-sm font-medium text-aether-default">
																{channel.name}
															</span>
															{channel.isPrimary && (
																<Badge variant="secondary" className="shrink-0">
																	Primary
																</Badge>
															)}
														</div>
														{channel.description && (
															<p className="truncate text-xs text-aether-subtle">
																{channel.description}
															</p>
														)}
													</div>
													<ArrowRightIcon
														className="size-3.5 shrink-0 text-aether-subtle opacity-0 transition-opacity group-hover:opacity-100"
														aria-hidden="true"
													/>
												</Link>
											</li>
										))}
									</ul>
								) : (
									<div className="mt-2 rounded-md border border-dashed border-aether-line px-4 py-6 text-center">
										<HashIcon
											className="mx-auto size-6 text-aether-subtle"
											aria-hidden="true"
										/>
										<p className="mt-2 text-sm font-medium text-aether-default">
											No channels yet
										</p>
										<p className="mt-1 text-xs text-aether-subtle">
											Create a standard channel to start posting with the team.
										</p>
									</div>
								)}
							</section>

							<section aria-labelledby="team-members-heading">
								<div className="flex items-center justify-between gap-2">
									<div className="flex items-baseline gap-2">
										<Text
											variant="heading"
											as="h2"
											id="team-members-heading"
											DANGEROUS_className="text-sm font-semibold"
										>
											Members
										</Text>
										<span className="text-xs text-aether-subtle tabular-nums">
											{memberCount}
										</span>
									</div>
									<Link
										href={`/meet/teams/${teamId}/members`}
										className="text-xs font-medium text-aether-brand hover:underline focus-visible:ring-2 focus-visible:ring-aether-brand focus-visible:outline-none"
									>
										View all members
									</Link>
								</div>
								{membersQuery.isLoading && (
									<div
										className="flex items-center gap-2 py-4 text-xs text-aether-subtle"
										role="status"
									>
										<Loader size={12} />
										Loading members
									</div>
								)}
								{membersQuery.isError && (
									<p className="py-3 text-xs text-aether-subtle">
										Members are not available right now.
									</p>
								)}
								{!membersQuery.isLoading &&
									!membersQuery.isError &&
									members.length > 0 && (
										<ul className="mt-2 divide-y divide-aether-hairline border-y border-aether-hairline">
											{members.slice(0, 5).map((member) => (
												<li
													key={member.userId}
													className="flex items-center gap-3 px-1 py-2"
												>
													<MeetAvatar
														name={member.person.name}
														image={member.person.image}
														size="xs"
													/>
													<div className="min-w-0 flex-1">
														<p className="truncate text-sm text-aether-default">
															{member.person.name}
														</p>
														<p className="truncate text-[11px] text-aether-subtle">
															{member.person.email}
														</p>
													</div>
													<span className="shrink-0 text-[11px] text-aether-subtle">
														{ROLE_LABEL[member.role] ?? member.role}
													</span>
												</li>
											))}
										</ul>
									)}
							</section>
						</div>

						<aside className="flex min-w-0 flex-col gap-4">
							<section className="rounded-lg border border-aether-hairline p-4">
								<Text
									variant="heading"
									as="h2"
									DANGEROUS_className="text-sm font-semibold"
								>
									About this team
								</Text>
								<p className="mt-2 text-sm leading-5 text-aether-subtle">
									{team.description || "No description yet."}
								</p>
								<dl className="mt-3 flex flex-col gap-2 text-xs">
									<div className="flex items-center justify-between gap-2">
										<dt className="text-aether-subtle">Your role</dt>
										<dd className="text-aether-default">
											{ROLE_LABEL[role] ?? role}
										</dd>
									</div>
									<div className="flex items-center justify-between gap-2">
										<dt className="text-aether-subtle">Visibility</dt>
										<dd className="text-aether-default">
											{team.visibility === "private"
												? "Private"
												: "Listed in Discover"}
										</dd>
									</div>
									<div className="flex items-center justify-between gap-2">
										<dt className="text-aether-subtle">Members</dt>
										<dd className="text-aether-default tabular-nums">
											{memberCount}
										</dd>
									</div>
									<div className="flex items-center justify-between gap-2">
										<dt className="text-aether-subtle">Created</dt>
										<dd className="text-aether-default">{createdAt}</dd>
									</div>
								</dl>
							</section>
							<p className="px-1 text-xs leading-5 text-aether-subtle">
								Aether Drive, Calendar, Meet meetings and Copilot are prepared
								integrations. They are not connected to Teams yet.
							</p>
						</aside>
					</div>
				)}

				{activeTab === "members" && (
					<MeetTeamMembers
						teamId={teamId}
						myRole={role}
						currentUserId={user?.id ?? null}
					/>
				)}

				{activeTab === "about" && (
					<div className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 py-5 sm:px-6">
						<Text variant="heading" as="h2" DANGEROUS_className="text-base font-semibold">
							About {team.name}
						</Text>
						<dl className="grid grid-cols-1 gap-x-6 gap-y-3 border-y border-aether-hairline py-4 text-sm sm:grid-cols-[160px_1fr]">
							<dt className="text-aether-subtle">Description</dt>
							<dd className="text-aether-default">
								{team.description || "No description yet."}
							</dd>
							<dt className="text-aether-subtle">Visibility</dt>
							<dd className="text-aether-default">
								{team.visibility === "private"
									? "Private (hidden from Discover)"
									: "Listed in Discover"}
							</dd>
							<dt className="text-aether-subtle">Members</dt>
							<dd className="text-aether-default tabular-nums">{memberCount}</dd>
							<dt className="text-aether-subtle">Your role</dt>
							<dd className="text-aether-default">
								{ROLE_LABEL[role] ?? role}
							</dd>
							<dt className="text-aether-subtle">Created</dt>
							<dd className="text-aether-default">{createdAt}</dd>
							<dt className="text-aether-subtle">Channels</dt>
							<dd className="text-aether-default">
								{channels.length > 0 ? (
									<ul className="flex flex-wrap gap-1.5">
										{channels.map((channel) => (
											<li key={channel.id}>
												<Link
													href={`/meet/teams/${teamId}/channels/${channel.id}`}
													className="inline-flex items-center gap-1 rounded-full border border-aether-line px-2 py-0.5 text-xs text-aether-default hover:bg-aether-tint focus-visible:ring-2 focus-visible:ring-aether-brand focus-visible:outline-none"
												>
													<HashIcon className="size-3" aria-hidden="true" />
													{channel.name}
												</Link>
											</li>
										))}
									</ul>
								) : (
									"No channels"
								)}
							</dd>
						</dl>
					</div>
				)}
			</div>

			<MeetCreateChannelDialog
				open={newChannelOpen}
				onOpenChange={setNewChannelOpen}
				teamId={teamId}
			/>
			<MeetConfirmDialog
				open={deleteOpen}
				onOpenChange={setDeleteOpen}
				title="Delete team?"
				description={`This permanently deletes ${team.name}, its channels, posts and invitations.`}
				confirmLabel="Delete team"
				loading={deleteMutation.isPending}
				destructive
				onConfirm={() => deleteMutation.mutate({ teamId })}
			/>
		</div>
	);
}
