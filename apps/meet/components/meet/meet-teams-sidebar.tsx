import {
	Banner,
	Button,
	Collapsible,
	DropdownMenu,
	Input,
	Loader,
	Sidebar,
	SkeletonLine,
	Text,
	cn,
} from "@aether-meet/react";
import {
	CaretDownIcon,
	CopyIcon,
	DotsThreeIcon,
	HashIcon,
	MagnifyingGlassIcon,
	PlusIcon,
	SignOutIcon,
	TrashIcon,
	WarningCircleIcon,
} from "@phosphor-icons/react";
import Link from "next/link";
import { useRouter } from "next/router";
import * as React from "react";
import { toast } from "sonner";
import { api } from "@/utils/api";
import type { RouterOutputs } from "@/utils/api";
import { MeetConfirmDialog } from "./meet-confirm-dialog";
import { MeetCreateChannelDialog } from "./meet-create-channel-dialog";
import { MeetCreateTeamDialog } from "./meet-create-team-dialog";
import { MeetTeamAvatar } from "./meet-team-avatar";
import { meetPathname } from "./meet-navigation";

type TeamItem = RouterOutputs["team"]["list"][number];
type DiscoverItem = RouterOutputs["team"]["discover"][number];

const ROLE_LABEL: Record<string, string> = {
	owner: "Owner",
	"co-owner": "Co-owner",
	member: "Member",
	guest: "Guest",
};

function SidebarGroup({
	label,
	emptyLabel,
	children,
}: {
	label: string;
	emptyLabel: string;
	children?: React.ReactNode;
}) {
	const [open, setOpen] = React.useState(true);
	const hasItems = React.Children.count(children) > 0;
	return (
		<Collapsible.Root open={open} onOpenChange={setOpen} className="px-1">
			<Collapsible.Trigger className="flex w-full items-center gap-1 rounded-md px-2 py-1.5 text-left text-xs font-medium text-aether-subtle outline-none hover:bg-aether-tint focus-visible:ring-2 focus-visible:ring-aether-brand">
				<CaretDownIcon
					className={cn(
						"size-3 shrink-0 transition-transform",
						!open && "-rotate-90",
					)}
					aria-hidden="true"
				/>
				<span className="flex-1 truncate">{label}</span>
			</Collapsible.Trigger>
			<Collapsible.Panel>
				{hasItems ? (
					<ul className="mt-0.5 flex flex-col gap-px">{children}</ul>
				) : (
					<p className="px-2 py-1 text-xs text-aether-subtle">{emptyLabel}</p>
				)}
			</Collapsible.Panel>
		</Collapsible.Root>
	);
}

function TeamRow({
	team,
	activeTeamId,
	activeChannelId,
	expanded,
	onToggle,
	onLeave,
	onCreateChannel,
	onDelete,
	onCopyChannelLink,
}: {
	team: TeamItem;
	activeTeamId: string | null;
	activeChannelId: string | null;
	expanded: boolean;
	onToggle: (teamId: string) => void;
	onLeave: (teamId: string) => void;
	onCreateChannel: (teamId: string) => void;
	onDelete: (team: TeamItem) => void;
	onCopyChannelLink: (teamId: string, channelId: string) => void;
}) {
	const active = team.id === activeTeamId;
	const canManage = team.role === "owner" || team.role === "co-owner";
	const isOwner = team.role === "owner";

	return (
		<li className="group/team">
			<div
				className={cn(
					"flex h-8 items-center gap-0.5 rounded-md pr-0.5 transition-colors",
					active
						? "bg-aether-base shadow-aether-xs ring-1 ring-aether-line"
						: "hover:bg-aether-base/70",
				)}
			>
				<button
					type="button"
					aria-label={expanded ? `Collapse ${team.name}` : `Expand ${team.name}`}
					aria-expanded={expanded}
					onClick={() => onToggle(team.id)}
					className="flex size-6 shrink-0 items-center justify-center rounded text-aether-subtle outline-none transition-colors hover:bg-aether-tint hover:text-aether-default focus-visible:ring-2 focus-visible:ring-aether-brand"
				>
					<CaretDownIcon
						className={cn(
							"size-3 transition-transform",
							!expanded && "-rotate-90",
						)}
						aria-hidden="true"
					/>
				</button>
				<Link
					href={`/meet/teams/${team.id}`}
					aria-current={active && !activeChannelId ? "page" : undefined}
					className="flex h-full min-w-0 flex-1 items-center gap-2 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-aether-brand"
				>
					<MeetTeamAvatar name={team.name} image={team.avatar} size="xs" />
					<span className="min-w-0 flex-1 truncate text-[13px] font-medium text-aether-default">
						{team.name}
					</span>
					{team.unreadCount > 0 ? (
						<span
							className="inline-flex h-4 min-w-4 shrink-0 items-center justify-center rounded-full bg-aether-brand px-1 text-[10px] font-semibold text-aether-white tabular-nums"
							aria-label={`${team.unreadCount} unread posts`}
						>
							{team.unreadCount > 99 ? "99+" : team.unreadCount}
						</span>
					) : (
						<span
							className="shrink-0 text-[10px] text-aether-subtle tabular-nums"
							aria-label={`${team.memberCount} members`}
						>
							{team.memberCount}
						</span>
					)}
				</Link>
				<DropdownMenu>
					<DropdownMenu.Trigger>
						<Button
							variant="ghost"
							shape="square"
							size="xs"
							icon={DotsThreeIcon}
							aria-label={`Actions for ${team.name}`}
						/>
					</DropdownMenu.Trigger>
					<DropdownMenu.Content align="end" className="w-52">
						<DropdownMenu.LinkItem href={`/meet/teams/${team.id}`}>
							Open team
						</DropdownMenu.LinkItem>
						<DropdownMenu.LinkItem href={`/meet/teams/${team.id}/members`}>
							Manage members
						</DropdownMenu.LinkItem>
						{canManage && (
							<DropdownMenu.Item
								icon={PlusIcon}
								onClick={() => onCreateChannel(team.id)}
							>
								Create channel
							</DropdownMenu.Item>
						)}
						{canManage && (
							<DropdownMenu.LinkItem href={`/meet/teams/${team.id}/settings`}>
								Edit team
							</DropdownMenu.LinkItem>
						)}
						<DropdownMenu.Separator />
						<DropdownMenu.Item
							icon={SignOutIcon}
							onClick={() => onLeave(team.id)}
						>
							Leave team
						</DropdownMenu.Item>
						{isOwner && (
							<DropdownMenu.Item
								icon={TrashIcon}
								variant="danger"
								onClick={() => onDelete(team)}
							>
								Delete team
							</DropdownMenu.Item>
						)}
					</DropdownMenu.Content>
				</DropdownMenu>
			</div>

			{expanded && team.channels.length > 0 && (
				<ul className="mt-0.5 mb-1 ml-4 flex flex-col gap-px border-l border-aether-hairline pl-2">
					{team.channels.map((channel) => {
						const channelActive = channel.id === activeChannelId;
						return (
							<li
								key={channel.id}
								className="group/channel flex h-7 items-center gap-0.5 rounded-md pr-0.5"
							>
								<Link
									href={`/meet/teams/${team.id}/channels/${channel.id}`}
									aria-current={channelActive ? "page" : undefined}
									className={cn(
										"flex h-full min-w-0 flex-1 items-center gap-1.5 rounded-md px-2 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-aether-brand",
										channelActive
											? "bg-aether-base text-aether-default shadow-aether-xs ring-1 ring-aether-line"
											: "text-aether-subtle hover:bg-aether-base/60 hover:text-aether-default",
									)}
								>
									<HashIcon className="size-3 shrink-0" aria-hidden="true" />
									<span className="truncate text-xs">{channel.name}</span>
								</Link>
								<DropdownMenu>
									<DropdownMenu.Trigger>
										<Button
											variant="ghost"
											shape="square"
											size="xs"
											icon={DotsThreeIcon}
											aria-label={`Actions for ${channel.name}`}
											className="opacity-100 transition-opacity sm:opacity-0 sm:group-focus-within/channel:opacity-100 sm:group-hover/channel:opacity-100"
										/>
									</DropdownMenu.Trigger>
									<DropdownMenu.Content align="end" className="w-48">
										<DropdownMenu.LinkItem
											href={`/meet/teams/${team.id}/channels/${channel.id}`}
										>
											Open channel
										</DropdownMenu.LinkItem>
										{canManage && (
											<DropdownMenu.LinkItem
												href={`/meet/teams/${team.id}/channels/${channel.id}?edit=1`}
											>
												Edit channel
											</DropdownMenu.LinkItem>
										)}
										<DropdownMenu.Item
											icon={CopyIcon}
											onClick={() => onCopyChannelLink(team.id, channel.id)}
										>
											Copy channel link
										</DropdownMenu.Item>
									</DropdownMenu.Content>
								</DropdownMenu>
							</li>
						);
					})}
				</ul>
			)}
		</li>
	);
}

/**
 * Contextual sidebar of /meet/teams: expandable teams with channels,
 * Discover, pending invitations and permission-aware team/channel menus.
 */
export function MeetTeamsSidebar() {
	const router = useRouter();
	const utils = api.useUtils();
	const pathname = meetPathname(router.asPath);
	const activeTeamId =
		typeof router.query.teamId === "string" ? router.query.teamId : null;
	const activeChannelId =
		typeof router.query.channelId === "string"
			? router.query.channelId
			: null;

	const [newTeamOpen, setNewTeamOpen] = React.useState(false);
	const [channelTeamId, setChannelTeamId] = React.useState<string | null>(null);
	const [deleteTarget, setDeleteTarget] = React.useState<TeamItem | null>(null);
	const [showSearch, setShowSearch] = React.useState(false);
	const [query, setQuery] = React.useState("");
	const [expandedTeams, setExpandedTeams] = React.useState<Set<string>>(
		() => new Set(),
	);

	React.useEffect(() => {
		if (!activeTeamId) return;
		setExpandedTeams((previous) => {
			if (previous.has(activeTeamId)) return previous;
			const next = new Set(previous);
			next.add(activeTeamId);
			return next;
		});
	}, [activeTeamId]);

	const toggleTeam = (teamId: string) => {
		setExpandedTeams((previous) => {
			const next = new Set(previous);
			if (next.has(teamId)) next.delete(teamId);
			else next.add(teamId);
			return next;
		});
	};

	const teamsQuery = api.team.list.useQuery(undefined, {
		refetchInterval: 6000,
		retry: false,
	});
	const discoverQuery = api.team.discover.useQuery(undefined, {
		refetchInterval: 15000,
		retry: false,
	});
	const invitationsQuery = api.team.myInvitations.useQuery(undefined, {
		refetchInterval: 10000,
		retry: false,
	});

	const leaveMutation = api.team.leave.useMutation({
		onSuccess: async () => {
			await Promise.all([
				utils.team.list.invalidate(),
				utils.team.discover.invalidate(),
			]);
			if (pathname.startsWith("/meet/teams/")) {
				void router.push("/meet/teams");
			}
			toast.success("You left the team.");
		},
		onError: (error) =>
			toast.error(error.message || "Could not leave the team."),
	});

	const deleteMutation = api.team.delete.useMutation({
		onSuccess: async () => {
			setDeleteTarget(null);
			await Promise.all([
				utils.team.list.invalidate(),
				utils.team.discover.invalidate(),
			]);
			if (pathname.startsWith("/meet/teams/")) {
				void router.push("/meet/teams");
			}
			toast.success("Team deleted.");
		},
		onError: (error) =>
			toast.error(error.message || "Could not delete the team."),
	});

	const acceptMutation = api.team.acceptInvitation.useMutation({
		onSuccess: async ({ teamId }) => {
			await Promise.all([
				utils.team.list.invalidate(),
				utils.team.discover.invalidate(),
				utils.team.myInvitations.invalidate(),
			]);
			toast.success("Invitation accepted.");
			void router.push(`/meet/teams/${teamId}`);
		},
		onError: (error) =>
			toast.error(error.message || "Could not accept the invitation."),
	});
	const declineMutation = api.team.declineInvitation.useMutation({
		onSuccess: async () => {
			await utils.team.myInvitations.invalidate();
			toast.success("Invitation declined.");
		},
		onError: (error) =>
			toast.error(error.message || "Could not decline the invitation."),
	});

	const copyChannelLink = async (teamId: string, channelId: string) => {
		try {
			await navigator.clipboard.writeText(
				`${window.location.origin}/meet/teams/${teamId}/channels/${channelId}`,
			);
			toast.success("Channel link copied.");
		} catch {
			toast.error("Could not copy the channel link.");
		}
	};

	const normalizedQuery = query.trim().toLowerCase();
	const teams = (teamsQuery.data ?? []).filter((team) =>
		normalizedQuery
			? `${team.name} ${team.description} ${team.channels
					.map((channel) => channel.name)
					.join(" ")}`
					.toLowerCase()
					.includes(normalizedQuery)
			: true,
	);
	const discoverTeams = (discoverQuery.data ?? []).filter((team) =>
		normalizedQuery
			? `${team.name} ${team.description}`.toLowerCase().includes(normalizedQuery)
			: true,
	);
	const invitations = invitationsQuery.data ?? [];

	const loading = teamsQuery.isLoading;
	const error = teamsQuery.isError
		? teamsQuery.error.message || "Could not load teams."
		: null;

	return (
		<>
			<Sidebar.Header className="h-12 justify-between gap-2 px-3">
				<Text
					variant="heading"
					as="h2"
					DANGEROUS_className="truncate text-base font-semibold"
				>
					Teams
				</Text>
				<div className="flex items-center gap-0.5">
					<Button
						variant={showSearch ? "secondary" : "ghost"}
						shape="square"
						size="sm"
						icon={MagnifyingGlassIcon}
						aria-label="Search teams"
						aria-pressed={showSearch}
						onClick={() => {
							setShowSearch((value) => !value);
							if (showSearch) setQuery("");
						}}
					/>
					<Button
						variant="ghost"
						shape="square"
						size="sm"
						icon={PlusIcon}
						aria-label="New team"
						onClick={() => setNewTeamOpen(true)}
					/>
					<DropdownMenu>
						<DropdownMenu.Trigger>
							<Button
								variant="ghost"
								shape="square"
								size="sm"
								icon={DotsThreeIcon}
								aria-label="Teams options"
							/>
						</DropdownMenu.Trigger>
						<DropdownMenu.Content align="end" className="w-48">
							<DropdownMenu.Item
								icon={PlusIcon}
								onClick={() => setNewTeamOpen(true)}
							>
								New team
							</DropdownMenu.Item>
							<DropdownMenu.Item
								onClick={() => {
									void teamsQuery.refetch();
									void discoverQuery.refetch();
								}}
							>
								Refresh teams
							</DropdownMenu.Item>
						</DropdownMenu.Content>
					</DropdownMenu>
				</div>
			</Sidebar.Header>

			<Sidebar.Content>
				{showSearch && (
					<div className="px-2 pt-2 pb-1">
						<Input
							size="sm"
							autoFocus
							aria-label="Search teams"
							placeholder="Search teams and channels"
							value={query}
							onChange={(event) => setQuery(event.target.value)}
							className="w-full"
						/>
					</div>
				)}

				{invitations.length > 0 && (
					<section
						aria-label="Pending team invitations"
						className="mx-2 mt-2 rounded-md border border-aether-line bg-aether-base p-2"
					>
						<Text size="xs" bold as="h3" DANGEROUS_className="mb-1">
							Pending invitations
						</Text>
						<ul className="flex flex-col gap-1.5">
							{invitations.map((invitation) => (
								<li key={invitation.id} className="flex flex-col gap-1">
									<span className="truncate text-xs text-aether-default">
										{invitation.teamName}
									</span>
									<span className="text-[11px] text-aether-subtle">
										{ROLE_LABEL[invitation.role] ?? invitation.role}
									</span>
									<div className="flex gap-1">
										<Button
											variant="primary"
											size="xs"
											className="w-auto"
											loading={
												acceptMutation.isPending &&
												acceptMutation.variables?.invitationId ===
													invitation.id
											}
											onClick={() =>
												acceptMutation.mutate({
													invitationId: invitation.id,
												})
											}
										>
											Accept
										</Button>
										<Button
											variant="ghost"
											size="xs"
											className="w-auto"
											onClick={() =>
												declineMutation.mutate({
													invitationId: invitation.id,
												})
											}
										>
											Decline
										</Button>
									</div>
								</li>
							))}
						</ul>
					</section>
				)}

				{loading && (
					<div
						className="flex flex-col gap-2 px-3 py-3"
						role="status"
						aria-live="polite"
					>
						<div className="flex items-center gap-2">
							<Loader size={14} />
							<Text variant="secondary" size="sm" as="span">
								Loading teams
							</Text>
						</div>
						<SkeletonLine
							className="h-4 w-full"
							minWidth={100}
							maxWidth={100}
							minDuration={1.5}
							maxDuration={1.5}
							minDelay={0}
							maxDelay={0}
						/>
						<SkeletonLine
							className="h-4 w-3/4"
							minWidth={75}
							maxWidth={75}
							minDuration={1.5}
							maxDuration={1.5}
							minDelay={0}
							maxDelay={0}
						/>
					</div>
				)}

				{!loading && error && (
					<div className="px-2 py-2">
						<Banner
							variant="error"
							size="sm"
							icon={<WarningCircleIcon className="size-4" />}
							description={error}
						/>
						<Button
							variant="secondary"
							size="sm"
							className="mt-2 w-auto"
							onClick={() => void teamsQuery.refetch()}
						>
							Retry
						</Button>
					</div>
				)}

				{!loading && !error && (
					<div className="flex flex-col gap-2 pt-2 pb-2">
						<SidebarGroup
							label="Your teams"
							emptyLabel={
								normalizedQuery
									? "No teams match your search."
									: "No teams yet. Create one to get started."
							}
						>
							{teams.map((team) => (
								<TeamRow
									key={team.id}
									team={team}
									activeTeamId={activeTeamId}
									activeChannelId={activeChannelId}
									expanded={expandedTeams.has(team.id)}
									onToggle={toggleTeam}
									onLeave={(teamId) => leaveMutation.mutate({ teamId })}
									onCreateChannel={(teamId) => setChannelTeamId(teamId)}
									onDelete={(target) => setDeleteTarget(target)}
									onCopyChannelLink={(teamId, channelId) =>
										void copyChannelLink(teamId, channelId)
									}
								/>
							))}
						</SidebarGroup>

						<SidebarGroup
							label="Discover"
							emptyLabel={
								discoverQuery.isError
									? "Discover is not available right now."
									: normalizedQuery
										? "No other teams match your search."
										: "No other teams to discover."
							}
						>
							{discoverTeams.map((team: DiscoverItem) => (
								<li
									key={team.id}
									className="flex items-start gap-2 rounded-md px-2 py-1.5"
								>
									<MeetTeamAvatar
										name={team.name}
										image={team.avatar}
										size="xs"
									/>
									<div className="min-w-0 flex-1">
										<p className="truncate text-[13px] font-medium text-aether-default">
											{team.name}
										</p>
										<p className="truncate text-[11px] text-aether-subtle">
											{team.memberCount} member
											{team.memberCount === 1 ? "" : "s"} · Invitation
											required
										</p>
									</div>
								</li>
							))}
						</SidebarGroup>
					</div>
				)}
			</Sidebar.Content>

			<MeetCreateTeamDialog
				open={newTeamOpen}
				onOpenChange={setNewTeamOpen}
			/>
			<MeetCreateChannelDialog
				open={Boolean(channelTeamId)}
				onOpenChange={(open) => {
					if (!open) setChannelTeamId(null);
				}}
				teamId={channelTeamId ?? ""}
			/>
			<MeetConfirmDialog
				open={Boolean(deleteTarget)}
				onOpenChange={(open) => {
					if (!open) setDeleteTarget(null);
				}}
				title="Delete team?"
				description={
					deleteTarget
						? `This permanently deletes ${deleteTarget.name}, its channels, posts and invitations.`
						: ""
				}
				confirmLabel="Delete team"
				loading={deleteMutation.isPending}
				destructive
				onConfirm={() => {
					if (!deleteTarget) return;
					deleteMutation.mutate({ teamId: deleteTarget.id });
				}}
			/>
		</>
	);
}
