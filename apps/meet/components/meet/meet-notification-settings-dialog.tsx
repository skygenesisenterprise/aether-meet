import { Badge, Button, cn, Loader, Switch, Text } from "@aether-meet/react";
import {
	BellIcon,
	BuildingsIcon,
	GearSixIcon,
	GridFourIcon,
	XIcon,
} from "@phosphor-icons/react";
import * as React from "react";
import { toast } from "sonner";
import { api, type RouterOutputs } from "@/utils/api";
import { useMeetAccount } from "./meet-account-provider";
import { hasConnectedActivityEvents } from "./meet-activity-utils";

type Preferences = RouterOutputs["activity"]["preferences"];
type CategoryPreference = Preferences["categories"][number];

const SECTIONS = [
	{ id: "general", label: "General", icon: GearSixIcon },
	{ id: "activity", label: "Activity", icon: BellIcon },
	{ id: "applications", label: "Applications", icon: GridFourIcon },
	{ id: "organisation", label: "Organisation", icon: BuildingsIcon },
] as const;

type SettingsSection = (typeof SECTIONS)[number]["id"];

interface MeetNotificationSettingsDialogProps {
	open: boolean;
	onClose: () => void;
}

/**
 * Teams-style notification settings dialog with General, Activity,
 * Applications and Organisation sections. Controls are backed by
 * `activity.preferences` / `updatePreferences`; unconnected channels and
 * organisation policies are reported honestly instead of simulated.
 */
export function MeetNotificationSettingsDialog({
	open,
	onClose,
}: MeetNotificationSettingsDialogProps) {
	const dialogRef = React.useRef<HTMLDialogElement>(null);
	const utils = api.useUtils();
	const { activeOrganizationId, organizations } = useMeetAccount();
	const activeOrganization =
		organizations.find(
			(organization) => organization.id === activeOrganizationId,
		) ?? null;

	const [section, setSection] = React.useState<SettingsSection>("general");
	const preferencesQuery = api.activity.preferences.useQuery(undefined, {
		enabled: open,
		retry: false,
	});
	const filtersQuery = api.activity.filters.useQuery(undefined, {
		enabled: open,
		staleTime: 300_000,
		retry: false,
	});
	const updatePreferences = api.activity.updatePreferences.useMutation();

	const categories = preferencesQuery.data?.categories ?? [];
	const channels = preferencesQuery.data?.channels ?? [];
	const availableFilters = filtersQuery.data?.map((filter) => filter.id) ?? [];
	const soundEnabled =
		categories.length > 0 &&
		categories.every((category) => category.soundEnabled);

	React.useEffect(() => {
		const dialog = dialogRef.current;
		if (!dialog) return;
		dialog.setAttribute("closedby", "any");
		if (open && !dialog.open) dialog.showModal();
		if (!open && dialog.open) dialog.close();
	}, [open]);

	// Progressive enhancement for browsers without `closedby` light dismiss.
	React.useEffect(() => {
		const dialog = dialogRef.current;
		if (!dialog || "closedBy" in HTMLDialogElement.prototype) return;
		let pressedOutside = false;
		const isOutside = (event: PointerEvent) => {
			const rect = dialog.getBoundingClientRect();
			return (
				event.clientX < rect.left ||
				event.clientX > rect.right ||
				event.clientY < rect.top ||
				event.clientY > rect.bottom
			);
		};
		const onPointerDown = (event: PointerEvent) => {
			pressedOutside = isOutside(event);
		};
		const onPointerUp = (event: PointerEvent) => {
			if (pressedOutside && isOutside(event)) dialog.close();
			pressedOutside = false;
		};
		dialog.addEventListener("pointerdown", onPointerDown);
		dialog.addEventListener("pointerup", onPointerUp);
		return () => {
			dialog.removeEventListener("pointerdown", onPointerDown);
			dialog.removeEventListener("pointerup", onPointerUp);
		};
	}, []);

	const applyPreferences = React.useCallback(
		async (
			updates: Array<{
				category: CategoryPreference["category"];
				inAppEnabled?: boolean;
				soundEnabled?: boolean;
			}>,
		) => {
			const snapshot = utils.activity.preferences.getData();
			if (snapshot) {
				utils.activity.preferences.setData(undefined, {
					...snapshot,
					categories: snapshot.categories.map((category) => {
						const update = updates.find(
							(item) => item.category === category.category,
						);
						return update ? { ...category, ...update } : category;
					}),
				});
			}
			try {
				await updatePreferences.mutateAsync({ categories: updates });
				await utils.activity.preferences.invalidate();
			} catch (error) {
				if (snapshot) utils.activity.preferences.setData(undefined, snapshot);
				toast.error(
					error instanceof Error && error.message
						? error.message
						: "Could not update notification settings.",
				);
			}
		},
		[updatePreferences, utils.activity.preferences],
	);

	const toggleCategoryInApp = (category: CategoryPreference) => {
		if (updatePreferences.isPending) return;
		void applyPreferences([
			{ category: category.category, inAppEnabled: !category.inAppEnabled },
		]);
	};

	const toggleSound = (enabled: boolean) => {
		if (updatePreferences.isPending || categories.length === 0) return;
		void applyPreferences(
			categories.map((category) => ({
				category: category.category,
				soundEnabled: enabled,
			})),
		);
	};

	const unavailableChannels = channels.filter(
		(channel) => channel.id !== "in_app" && !channel.available,
	);

	return (
		<dialog
			ref={dialogRef}
			aria-labelledby="notification-settings-title"
			onClose={onClose}
			className="m-auto max-h-[min(86vh,620px)] w-[min(94vw,660px)] overflow-hidden rounded-xl border border-aether-line bg-aether-base p-0 text-aether-default shadow-aether-overlay backdrop:bg-aether-canvas/70"
		>
			<div className="flex h-full max-h-[min(86vh,620px)] flex-col">
				<header className="flex h-12 shrink-0 items-center gap-2 border-b border-aether-line px-4">
					<BellIcon className="size-4 text-aether-subtle" aria-hidden="true" />
					<h1
						id="notification-settings-title"
						className="min-w-0 flex-1 truncate text-sm font-semibold"
					>
						Notification settings
					</h1>
					<Button
						variant="ghost"
						shape="square"
						size="sm"
						icon={XIcon}
						aria-label="Close notification settings"
						onClick={onClose}
					/>
				</header>

				<div className="flex min-h-0 flex-1 flex-col sm:flex-row">
					<nav
						aria-label="Notification settings sections"
						className="flex shrink-0 gap-1 overflow-x-auto border-b border-aether-hairline bg-aether-recessed/50 p-2 sm:w-44 sm:flex-col sm:overflow-visible sm:border-r sm:border-b-0"
					>
						{SECTIONS.map(({ id, label, icon: Icon }) => (
							<button
								key={id}
								type="button"
								aria-current={section === id ? "true" : undefined}
								onClick={() => setSection(id)}
								className={cn(
									"inline-flex h-8 shrink-0 items-center gap-2 rounded-md px-2.5 text-[13px] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-aether-brand",
									section === id
										? "bg-aether-base font-medium text-aether-default shadow-aether-xs"
										: "text-aether-subtle hover:bg-aether-base/70 hover:text-aether-default",
								)}
							>
								<Icon className="size-4 shrink-0" aria-hidden="true" />
								<span className="truncate">{label}</span>
							</button>
						))}
					</nav>

					<div className="min-h-0 flex-1 overflow-y-auto p-4">
						{preferencesQuery.isLoading && (
							<div
								className="flex items-center gap-2 py-4"
								role="status"
								aria-live="polite"
							>
								<Loader size={14} />
								<Text variant="secondary" size="sm" as="span">
									Loading notification settings
								</Text>
							</div>
						)}

						{preferencesQuery.isError && !preferencesQuery.data && (
							<div className="flex flex-col items-start gap-2 py-4">
								<Text variant="error" size="sm" as="p">
									Could not load notification settings.
								</Text>
								<Button
									variant="secondary"
									size="sm"
									className="w-auto"
									onClick={() => void preferencesQuery.refetch()}
								>
									Retry
								</Button>
							</div>
						)}

						{preferencesQuery.data && section === "general" && (
							<section
								aria-label="General notification settings"
								className="flex flex-col gap-4"
							>
								<div>
									<h2 className="text-sm font-semibold">General</h2>
									<p className="mt-0.5 text-xs text-aether-subtle">
										Choose how Aether Meet alerts you about new activity.
									</p>
								</div>
								<div className="flex items-center justify-between gap-3 rounded-lg border border-aether-hairline px-3 py-2.5">
									<div className="min-w-0">
										<p className="text-[13px] font-medium">
											Notification sound
										</p>
										<p className="text-xs text-aether-subtle">
											Play a sound for in-app activity across categories.
										</p>
									</div>
									<Switch
										size="sm"
										checked={soundEnabled}
										disabled={updatePreferences.isPending}
										aria-label="Notification sound"
										onCheckedChange={toggleSound}
									/>
								</div>
								<div className="flex flex-col gap-2">
									<h3 className="text-xs font-semibold text-aether-subtle">
										Delivery channels
									</h3>
									<div className="flex items-center justify-between gap-3 rounded-lg border border-aether-hairline px-3 py-2">
										<span className="text-[13px]">In-app activity feed</span>
										<Badge variant="success">Active</Badge>
									</div>
									{unavailableChannels.map((channel) => (
										<div
											key={channel.id}
											className="flex items-center justify-between gap-3 rounded-lg border border-aether-hairline px-3 py-2"
										>
											<span className="text-[13px] text-aether-subtle">
												{channel.label} notifications
											</span>
											<Badge variant="outline">Not connected</Badge>
										</div>
									))}
								</div>
							</section>
						)}

						{preferencesQuery.data && section === "activity" && (
							<section
								aria-label="Activity notification settings"
								className="flex flex-col gap-4"
							>
								<div>
									<h2 className="text-sm font-semibold">Activity</h2>
									<p className="mt-0.5 text-xs text-aether-subtle">
										Toggle in-app notifications per activity category. Changes
										apply to new activity; the unread badge reflects unread
										items.
									</p>
								</div>
								<div className="divide-y divide-aether-hairline rounded-lg border border-aether-hairline">
									{categories.map((category) => (
										<div
											key={category.category}
											className="flex items-center justify-between gap-3 px-3 py-2.5"
										>
											<div className="min-w-0">
												<p className="text-[13px] font-medium">
													{category.label}
												</p>
												<p className="text-xs text-aether-subtle">
													In-app notifications
												</p>
											</div>
											<Switch
												size="sm"
												checked={category.inAppEnabled}
												disabled={updatePreferences.isPending}
												aria-label={`In-app notifications for ${category.label}`}
												onCheckedChange={() => toggleCategoryInApp(category)}
											/>
										</div>
									))}
								</div>
							</section>
						)}

						{preferencesQuery.data && section === "applications" && (
							<section
								aria-label="Application notification settings"
								className="flex flex-col gap-4"
							>
								<div>
									<h2 className="text-sm font-semibold">Applications</h2>
									<p className="mt-0.5 text-xs text-aether-subtle">
										Event delivery per application source. Only connected
										sources publish activity to your feed.
									</p>
								</div>
								<div className="divide-y divide-aether-hairline rounded-lg border border-aether-hairline">
									{categories.map((category) => {
										const connected = hasConnectedActivityEvents(
											category.category,
											availableFilters,
										);
										return (
											<div
												key={category.category}
												className="flex items-center justify-between gap-3 px-3 py-2.5"
											>
												<div className="min-w-0">
													<p className="text-[13px] font-medium">
														{category.label}
													</p>
													<p className="text-xs text-aether-subtle">
														{connected
															? category.inAppEnabled
																? "In-app activity enabled"
																: "In-app activity paused"
															: "No activity events connected yet"}
													</p>
												</div>
												{connected ? (
													<Switch
														size="sm"
														checked={category.inAppEnabled}
														disabled={updatePreferences.isPending}
														aria-label={`${category.label} application notifications`}
														onCheckedChange={() =>
															toggleCategoryInApp(category)
														}
													/>
												) : (
													<Badge variant="outline">Not connected</Badge>
												)}
											</div>
										);
									})}
								</div>
							</section>
						)}

						{section === "organisation" && (
							<section
								aria-label="Organisation notification settings"
								className="flex flex-col gap-4"
							>
								<div>
									<h2 className="text-sm font-semibold">Organisation</h2>
									<p className="mt-0.5 text-xs text-aether-subtle">
										Workspace scope and administrator policies.
									</p>
								</div>
								<div className="flex flex-col gap-2 rounded-lg border border-aether-hairline px-3 py-2.5">
									<div className="flex items-center justify-between gap-3">
										<span className="text-[13px] font-medium">
											Active organisation
										</span>
										<span className="truncate text-xs text-aether-subtle">
											{activeOrganization?.name ?? "Personal workspace"}
										</span>
									</div>
									<p className="text-xs text-aether-subtle">
										Notification preferences are stored per account within the
										active organisation. Organisation-wide notification policies
										are not configurable yet — contact your administrator.
									</p>
								</div>
							</section>
						)}
					</div>
				</div>
			</div>
		</dialog>
	);
}
