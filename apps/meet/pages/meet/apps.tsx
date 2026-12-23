import {
	Badge,
	Banner,
	Button,
	DropdownMenu,
	Loader,
	Text,
	cn,
} from "@aether-meet/react";
import {
	ArrowRightIcon,
	DotsThreeIcon,
	SlidersHorizontalIcon,
	WarningCircleIcon,
} from "@phosphor-icons/react";
import Head from "next/head";
import Link from "next/link";
import * as React from "react";
import { toast } from "sonner";
import {
	MEET_APP_CATEGORIES,
	MEET_APPS,
	resolveAppNavigation,
	type MeetAppDefinition,
} from "@/components/meet/meet-app-registry";
import { getMeetLayout } from "@/components/meet/meet-layout";
import { MeetNavigationCustomizeDialog } from "@/components/meet/meet-navigation-customize";
import { requireMeetSession } from "@/components/meet/meet-require-session";
import type { NextPageWithLayout } from "@/pages/_app";
import { api } from "@/utils/api";

function AppCard({
	app,
	disabledByOrg,
	forced,
	hiddenByUser,
	canManage,
	onSetPolicy,
	pending,
}: {
	app: MeetAppDefinition;
	disabledByOrg: boolean;
	forced: boolean;
	hiddenByUser: boolean;
	canManage: boolean;
	onSetPolicy: (input: {
		appId: string;
		enabled?: boolean;
		forced?: boolean;
	}) => void;
	pending: boolean;
}) {
	const Icon = app.icon;
	const enabled = !disabledByOrg;

	return (
		<li className="flex flex-col gap-2 rounded-lg border border-aether-line bg-aether-base p-4">
			<div className="flex items-start gap-3">
				<span className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg bg-aether-brand-subtle text-aether-brand">
					<Icon className="size-5" aria-hidden="true" />
				</span>
				<div className="min-w-0 flex-1">
					<div className="flex flex-wrap items-center gap-1.5">
						<Text
							size="sm"
							bold
							as="h3"
							DANGEROUS_className="truncate text-sm font-semibold text-aether-default"
						>
							{app.name}
						</Text>
						{forced ? (
							<Badge>Required</Badge>
						) : disabledByOrg ? (
							<Badge>Disabled</Badge>
						) : hiddenByUser ? (
							<Badge>Hidden by you</Badge>
						) : (
							<Badge>Available</Badge>
						)}
					</div>
					<p className="mt-0.5 text-xs leading-5 text-aether-subtle">
						{app.description}
					</p>
				</div>
				{canManage && (
					<DropdownMenu>
						<DropdownMenu.Trigger>
							<Button
								variant="ghost"
								shape="square"
								size="xs"
								icon={DotsThreeIcon}
								aria-label={`Organization policy for ${app.name}`}
							/>
						</DropdownMenu.Trigger>
						<DropdownMenu.Content align="end" className="w-56">
							{forced ? (
								<DropdownMenu.Item
									disabled={pending}
									onClick={() => onSetPolicy({ appId: app.id, forced: false })}
								>
									Stop requiring
								</DropdownMenu.Item>
							) : (
								<DropdownMenu.Item
									disabled={pending || !enabled}
									onClick={() => onSetPolicy({ appId: app.id, forced: true })}
								>
									Require for organization
								</DropdownMenu.Item>
							)}
							{enabled ? (
								<DropdownMenu.Item
									variant="danger"
									disabled={pending || forced}
									onClick={() =>
										onSetPolicy({ appId: app.id, enabled: false, forced: false })
									}
								>
									Disable for organization
								</DropdownMenu.Item>
							) : (
								<DropdownMenu.Item
									disabled={pending}
									onClick={() => onSetPolicy({ appId: app.id, enabled: true })}
								>
									Enable for organization
								</DropdownMenu.Item>
							)}
						</DropdownMenu.Content>
					</DropdownMenu>
				)}
			</div>

			<div className="flex flex-wrap items-center justify-between gap-2 border-t border-aether-hairline pt-2">
				<span className="text-[11px] text-aether-subtle">
					{app.requiredPermissions.length > 0
						? `Requires: ${app.requiredPermissions.join(", ")}`
						: "No extra permissions required"}
				</span>
				{enabled ? (
					<Link
						href={app.href}
						className="inline-flex items-center gap-1 rounded text-xs font-medium text-aether-brand outline-none hover:underline focus-visible:ring-2 focus-visible:ring-aether-brand"
					>
						Open
						<ArrowRightIcon className="size-3.5" aria-hidden="true" />
					</Link>
				) : (
					<span className="text-[11px] text-aether-subtle">
						Unavailable in this workspace
					</span>
				)}
			</div>
		</li>
	);
}

const AppsPage: NextPageWithLayout = () => {
	const utils = api.useUtils();
	const [customizeOpen, setCustomizeOpen] = React.useState(false);

	const navQuery = api.navigation.get.useQuery(undefined, {
		refetchInterval: 20000,
		retry: false,
	});
	const policyMutation = api.navigation.setOrgPolicy.useMutation({
		onSuccess: async () => {
			toast.success("Organization app policy updated.");
			await utils.navigation.get.invalidate();
		},
		onError: (error) => {
			toast.error(error.message || "Could not update the app policy.");
		},
	});

	const preferences = navQuery.data?.preferences ?? {
		order: [],
		pinned: [],
		hidden: [],
	};
	const policies = navQuery.data?.policies ?? [];
	const resolved = resolveAppNavigation(preferences, policies);
	const canManage = Boolean(navQuery.data?.canManage);
	const hasOrganization = Boolean(navQuery.data?.organizationId);

	return (
		<>
			<Head>
				<title>Apps | Aether Meet</title>
			</Head>
			<div className="flex h-full min-h-0 flex-1 flex-col bg-aether-base">
				<header className="flex h-12 shrink-0 items-center gap-2 border-b border-aether-line bg-aether-base px-3 sm:px-4">
					<Text
						variant="heading"
						as="h1"
						DANGEROUS_className="min-w-0 flex-1 truncate text-sm font-semibold"
					>
						Apps
					</Text>
					<Button
						variant="secondary"
						size="sm"
						icon={SlidersHorizontalIcon}
						className="w-auto"
						onClick={() => setCustomizeOpen(true)}
					>
						Customize navigation
					</Button>
				</header>

				<div className="min-h-0 flex-1 overflow-y-auto px-3 py-4 sm:px-6">
					<div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
						<div className="flex flex-col gap-1">
							<Text
								size="sm"
								as="p"
								DANGEROUS_className="text-sm leading-6 text-aether-subtle"
							>
								Discover the Aether Meet modules available to your account.
								Open an app from here, or customize the order, pins and hidden
								apps in your navigation.
							</Text>
						</div>

						{navQuery.isLoading && (
							<div
								className="flex items-center justify-center gap-2 py-10"
								role="status"
								aria-live="polite"
							>
								<Loader size={16} />
								<Text variant="secondary" size="sm" as="span">
									Loading applications
								</Text>
							</div>
						)}

						{!navQuery.isLoading && navQuery.isError && (
							<div className="mx-auto max-w-md py-8">
								<Banner
									variant="error"
									size="sm"
									icon={<WarningCircleIcon className="size-4" />}
									description="Could not load the application catalog."
								/>
								<Button
									variant="secondary"
									size="sm"
									className="mt-2 w-auto"
									onClick={() => void navQuery.refetch()}
								>
									Retry
								</Button>
							</div>
						)}

						{!navQuery.isLoading && !navQuery.isError && (
							<>
								{!hasOrganization && (
									<p className="rounded-md border border-aether-hairline bg-aether-recessed px-3 py-2 text-xs text-aether-subtle">
										You are in a personal workspace. Organization app policies
										apply after you switch to an organization.
									</p>
								)}

								{MEET_APP_CATEGORIES.map((category) => {
									const apps = MEET_APPS.filter(
										(app) => app.category === category.id,
									);
									if (apps.length === 0) return null;
									return (
										<section
											key={category.id}
											aria-labelledby={`apps-${category.id}`}
											className="flex flex-col gap-2"
										>
											<Text
												variant="heading"
												as="h2"
												id={`apps-${category.id}`}
												DANGEROUS_className="text-sm font-semibold text-aether-default"
											>
												{category.label}
											</Text>
											<ul
												className={cn(
													"grid gap-3",
													"sm:grid-cols-2 lg:grid-cols-3",
												)}
											>
												{apps.map((app) => (
													<AppCard
														key={app.id}
														app={app}
														disabledByOrg={resolved.disabledByOrg.has(app.id)}
														forced={resolved.forced.has(app.id)}
														hiddenByUser={resolved.hiddenByUser.has(app.id)}
														canManage={canManage && hasOrganization}
														pending={policyMutation.isPending}
														onSetPolicy={(input) =>
															policyMutation.mutate(input)
														}
													/>
												))}
											</ul>
										</section>
									);
								})}

								<p className="text-[11px] leading-5 text-aether-subtle">
									Additional Aether Office integrations will appear here when
									they become available to your organization.
								</p>
							</>
						)}
					</div>
				</div>
			</div>

			<MeetNavigationCustomizeDialog
				open={customizeOpen}
				onOpenChange={setCustomizeOpen}
			/>
		</>
	);
};

AppsPage.getLayout = getMeetLayout;

export default AppsPage;
export const getServerSideProps = requireMeetSession;
