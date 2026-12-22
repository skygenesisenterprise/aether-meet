import { Banner, Button, Loader, Text } from "@aether-meet/react";
import { WarningCircleIcon } from "@phosphor-icons/react";
import Link from "next/link";
import * as React from "react";
import { api } from "@/utils/api";
import { MeetTeamAvatar } from "./meet-team-avatar";
import { MeetPaneHeader } from "./meet-workspace";

/** Original teams illustration using library color tokens for both themes. */
function MeetTeamsEmptyIllustration({ className }: { className?: string }) {
	return (
		<svg
			viewBox="0 0 320 220"
			fill="none"
			xmlns="http://www.w3.org/2000/svg"
			aria-hidden="true"
			className={className}
		>
			<ellipse
				cx="160"
				cy="112"
				rx="132"
				ry="88"
				style={{ fill: "var(--color-aether-brand-subtle)" }}
				opacity="0.75"
			/>
			<rect
				x="48"
				y="44"
				width="224"
				height="132"
				rx="14"
				style={{
					fill: "var(--color-aether-elevated)",
					stroke: "var(--color-aether-line)",
				}}
				strokeWidth="1.5"
			/>
			<rect
				x="68"
				y="64"
				width="40"
				height="40"
				rx="10"
				style={{ fill: "var(--color-aether-brand)" }}
			/>
			<circle
				cx="88"
				cy="79"
				r="5.5"
				style={{ fill: "var(--color-aether-white)" }}
			/>
			<path
				d="M78 95c2-4.8 5.7-7 10-7s8 2.2 10 7"
				style={{ stroke: "var(--color-aether-white)" }}
				strokeWidth="3"
				strokeLinecap="round"
			/>
			<rect
				x="120"
				y="67"
				width="76"
				height="9"
				rx="4.5"
				style={{ fill: "var(--color-aether-line)" }}
			/>
			<rect
				x="120"
				y="83"
				width="116"
				height="7"
				rx="3.5"
				style={{ fill: "var(--color-aether-line)" }}
				opacity="0.7"
			/>
			<rect
				x="68"
				y="120"
				width="184"
				height="1"
				style={{ fill: "var(--color-aether-hairline)" }}
			/>
			<rect
				x="68"
				y="134"
				width="24"
				height="24"
				rx="7"
				style={{ fill: "var(--color-aether-brand-subtle)" }}
			/>
			<path
				d="M76 140l4 5 4-5M76 146h8"
				style={{ stroke: "var(--color-aether-brand)" }}
				strokeWidth="2"
				strokeLinecap="round"
				strokeLinejoin="round"
			/>
			<rect
				x="102"
				y="139"
				width="92"
				height="7"
				rx="3.5"
				style={{ fill: "var(--color-aether-line)" }}
			/>
			<rect
				x="102"
				y="152"
				width="58"
				height="6"
				rx="3"
				style={{ fill: "var(--color-aether-line)" }}
				opacity="0.65"
			/>
			<circle
				cx="256"
				cy="146"
				r="16"
				style={{
					fill: "var(--color-aether-brand)",
					stroke: "var(--color-aether-base)",
				}}
				strokeWidth="2.5"
			/>
			<path
				d="M256 141v10M251 146h10"
				style={{ stroke: "var(--color-aether-white)" }}
				strokeWidth="2.5"
				strokeLinecap="round"
			/>
			<circle
				cx="40"
				cy="184"
				r="12"
				style={{
					fill: "var(--color-aether-elevated)",
					stroke: "var(--color-aether-line)",
				}}
				strokeWidth="1.5"
			/>
			<circle
				cx="40"
				cy="180"
				r="3.5"
				style={{ fill: "var(--text-color-aether-subtle)" }}
			/>
			<path
				d="M34 191c1.2-3 3.4-4.5 6-4.5s4.8 1.5 6 4.5"
				style={{ stroke: "var(--text-color-aether-subtle)" }}
				strokeWidth="2"
				strokeLinecap="round"
			/>
			<circle
				cx="282"
				cy="188"
				r="12"
				style={{
					fill: "var(--color-aether-elevated)",
					stroke: "var(--color-aether-line)",
				}}
				strokeWidth="1.5"
			/>
			<circle
				cx="282"
				cy="184"
				r="3.5"
				style={{ fill: "var(--text-color-aether-subtle)" }}
			/>
			<path
				d="M276 195c1.2-3 3.4-4.5 6-4.5s4.8 1.5 6 4.5"
				style={{ stroke: "var(--text-color-aether-subtle)" }}
				strokeWidth="2"
				strokeLinecap="round"
			/>
		</svg>
	);
}

const ROLE_LABEL: Record<string, string> = {
	owner: "Owner",
	"co-owner": "Co-owner",
	member: "Member",
	guest: "Guest",
};

/** Main /meet/teams workspace: Your teams, Discover and empty states. */
export function MeetTeamsWorkspace() {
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
	const teams = teamsQuery.data ?? [];
	const discoverTeams = discoverQuery.data ?? [];
	const invitations = invitationsQuery.data ?? [];

	return (
		<div className="flex h-full min-h-0 flex-1 flex-col bg-aether-base">
			<MeetPaneHeader title="Teams" />

			<div className="min-h-0 flex-1 overflow-y-auto">
				{teamsQuery.isLoading && (
					<div
						className="flex items-center justify-center gap-2 py-12"
						role="status"
						aria-live="polite"
					>
						<Loader size={16} />
						<Text variant="secondary" size="sm" as="span">
							Loading teams
						</Text>
					</div>
				)}

				{!teamsQuery.isLoading && teamsQuery.isError && (
					<div className="mx-auto max-w-md px-4 py-8">
						<Banner
							variant="error"
							size="sm"
							icon={<WarningCircleIcon className="size-4" />}
							description={teamsQuery.error.message || "Could not load teams."}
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

				{!teamsQuery.isLoading && !teamsQuery.isError && teams.length === 0 && (
					<div className="flex min-h-full items-center justify-center px-6 py-10">
						<div className="flex w-full max-w-lg flex-col items-center text-center">
							<MeetTeamsEmptyIllustration className="mb-6 h-auto w-full max-w-[280px]" />
							<Text
								variant="heading"
								as="h2"
								DANGEROUS_className="text-balance text-2xl leading-8 font-semibold text-aether-default sm:text-[28px] sm:leading-9"
							>
								Great things start with a team.
							</Text>
							<Text
								variant="secondary"
								size="base"
								as="p"
								DANGEROUS_className="mt-2 max-w-md text-balance text-sm leading-6 text-aether-subtle sm:text-base"
							>
								Bring people and channels together to collaborate in one place.
							</Text>
						</div>
					</div>
				)}

				{!teamsQuery.isLoading && !teamsQuery.isError && teams.length > 0 && (
					<div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-5 sm:px-6">
						{invitations.length > 0 && (
							<section aria-labelledby="team-invitations-heading">
								<Text
									variant="heading"
									as="h2"
									id="team-invitations-heading"
									DANGEROUS_className="mb-2 text-base font-semibold"
								>
									Pending invitations
								</Text>
								<ul className="flex flex-col divide-y divide-aether-hairline rounded-lg border border-aether-line bg-aether-base">
									{invitations.map((invitation) => (
										<li
											key={invitation.id}
											className="flex flex-wrap items-center gap-2 px-3 py-2.5"
										>
											<MeetTeamAvatar
												name={invitation.teamName}
												size="sm"
											/>
											<div className="min-w-0 flex-1">
												<p className="truncate text-sm font-medium text-aether-default">
													{invitation.teamName}
												</p>
												<p className="text-xs text-aether-subtle">
													{ROLE_LABEL[invitation.role] ?? invitation.role}
												</p>
											</div>
											<span className="text-xs text-aether-subtle">
												Accept it from the Teams sidebar.
											</span>
										</li>
									))}
								</ul>
							</section>
						)}

						<section aria-labelledby="your-teams-heading">
							<Text
								variant="heading"
								as="h2"
								id="your-teams-heading"
								DANGEROUS_className="mb-2 text-base font-semibold"
							>
								Your teams
							</Text>
							<ul className="flex flex-col divide-y divide-aether-hairline rounded-lg border border-aether-line bg-aether-base">
								{teams.map((team) => (
									<li key={team.id}>
										<Link
											href={`/meet/teams/${team.id}`}
											className="flex items-center gap-3 px-3 py-3 outline-none transition-colors hover:bg-aether-tint/60 focus-visible:ring-2 focus-visible:ring-aether-brand"
										>
											<MeetTeamAvatar
												name={team.name}
												image={team.avatar}
												size="base"
											/>
											<div className="min-w-0 flex-1">
												<p className="truncate text-sm font-semibold text-aether-default">
													{team.name}
												</p>
												<p className="truncate text-xs text-aether-subtle">
													{team.description || "No description yet."}
												</p>
												<p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-aether-subtle">
													<span>{team.memberCount} members</span>
													<span aria-hidden="true">·</span>
													<span>
														{team.channels.length} channel
														{team.channels.length === 1 ? "" : "s"}
													</span>
													<span aria-hidden="true">·</span>
													<span>{ROLE_LABEL[team.role] ?? team.role}</span>
												</p>
											</div>
											{team.unreadCount > 0 && (
												<span
													className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-aether-brand px-1.5 text-[11px] font-semibold text-aether-white tabular-nums"
													aria-label={`${team.unreadCount} unread posts`}
												>
													{team.unreadCount > 99 ? "99+" : team.unreadCount}
												</span>
											)}
										</Link>
									</li>
								))}
							</ul>
						</section>

						<section aria-labelledby="discover-teams-heading">
							<Text
								variant="heading"
								as="h2"
								id="discover-teams-heading"
								DANGEROUS_className="mb-2 text-base font-semibold"
							>
								Discover
							</Text>
							{discoverQuery.isLoading && (
								<div className="flex items-center gap-2 py-3" role="status">
									<Loader size={14} />
									<Text variant="secondary" size="sm" as="span">
										Loading Discover
									</Text>
								</div>
							)}
							{!discoverQuery.isLoading && discoverTeams.length === 0 && (
								<p className="rounded-lg border border-aether-hairline bg-aether-recessed/40 px-3 py-3 text-xs text-aether-subtle">
									No other teams are listed in Discover for this organization.
									Private teams stay hidden.
								</p>
							)}
							{discoverTeams.length > 0 && (
								<ul className="flex flex-col divide-y divide-aether-hairline rounded-lg border border-aether-line bg-aether-base">
									{discoverTeams.map((team) => (
										<li
											key={team.id}
											className="flex items-center gap-3 px-3 py-3"
										>
											<MeetTeamAvatar
												name={team.name}
												image={team.avatar}
												size="base"
											/>
											<div className="min-w-0 flex-1">
												<p className="truncate text-sm font-semibold text-aether-default">
													{team.name}
												</p>
												<p className="truncate text-xs text-aether-subtle">
													{team.description || "No description yet."}
												</p>
												<p className="mt-0.5 text-[11px] text-aether-subtle">
													{team.memberCount} members · Invitation required
												</p>
											</div>
										</li>
									))}
								</ul>
							)}
						</section>
					</div>
				)}
			</div>

		</div>
	);
}
