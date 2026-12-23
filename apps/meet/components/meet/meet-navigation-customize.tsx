import {
	Button,
	Dialog,
	Text,
	cn,
} from "@aether-meet/react";
import {
	ArrowCounterClockwiseIcon,
	ArrowDownIcon,
	ArrowUpIcon,
	EyeIcon,
	EyeSlashIcon,
	PushPinIcon,
} from "@phosphor-icons/react";
import * as React from "react";
import { toast } from "sonner";
import { api } from "@/utils/api";
import {
	DEFAULT_PRIMARY_APP_IDS,
	MEET_APPS,
	resolveAppNavigation,
	type MeetAppDefinition,
} from "./meet-app-registry";

function sortByUserOrder(
	apps: readonly MeetAppDefinition[],
	order: readonly string[],
): MeetAppDefinition[] {
	const index = new Map(order.map((id, position) => [id, position]));
	return [...apps].sort((a, b) => {
		const aIndex = index.get(a.id);
		const bIndex = index.get(b.id);
		if (aIndex !== undefined && bIndex !== undefined) return aIndex - bIndex;
		if (aIndex !== undefined) return -1;
		if (bIndex !== undefined) return 1;
		return a.order - b.order;
	});
}

/**
 * Personal navigation customization: reorder, pin, hide and restore default
 * apps. Organization-forced apps cannot be hidden; the server enforces the
 * same rule again when preferences are saved.
 */
export function MeetNavigationCustomizeDialog({
	open,
	onOpenChange,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	const utils = api.useUtils();
	const navQuery = api.navigation.get.useQuery(undefined, {
		enabled: open,
		retry: false,
	});
	const mutation = api.navigation.setPreferences.useMutation({
		onSuccess: async () => {
			toast.success("Navigation updated.");
			await utils.navigation.get.invalidate();
			onOpenChange(false);
		},
		onError: (error) => {
			toast.error(error.message || "Could not save navigation.");
		},
	});

	const [order, setOrder] = React.useState<string[]>([]);
	const [pinned, setPinned] = React.useState<string[]>([]);
	const [hidden, setHidden] = React.useState<string[]>([]);

	React.useEffect(() => {
		if (!open || !navQuery.data) return;
		const prefs = navQuery.data.preferences;
		const resolved = resolveAppNavigation(prefs, navQuery.data.policies);
		const hasSavedPreferences =
			prefs.order.length > 0 ||
			prefs.pinned.length > 0 ||
			prefs.hidden.length > 0;
		const base = sortByUserOrder(
			resolved.allowed,
			hasSavedPreferences
				? prefs.order
				: MEET_APPS.map((app) => app.id),
		);
		setOrder(base.map((app) => app.id));
		setPinned(
			resolved.primary
				.filter((entry) => entry.app.id !== "settings")
				.map((entry) => entry.app.id),
		);
		setHidden(prefs.hidden);
	}, [open, navQuery.data]);

	const policies = navQuery.data?.policies ?? [];
	const resolved = React.useMemo(
		() => resolveAppNavigation({ order, pinned, hidden }, policies),
		[order, pinned, hidden, policies],
	);

	const visibleApps = sortByUserOrder(
		resolved.allowed.filter(
			(app) => resolved.forced.has(app.id) || !hidden.includes(app.id),
		),
		order,
	);
	const hiddenApps = resolved.allowed.filter(
		(app) => hidden.includes(app.id) && !resolved.forced.has(app.id),
	);

	const move = (appId: string, direction: -1 | 1) => {
		setOrder((current) => {
			const ids = visibleApps.map((app) => app.id);
			const index = ids.indexOf(appId);
			const target = index + direction;
			if (index < 0 || target < 0 || target >= ids.length) return current;
			const next = [...ids];
			const [item] = next.splice(index, 1);
			if (!item) return current;
			next.splice(target, 0, item);
			return next;
		});
	};

	const togglePin = (appId: string) => {
		setPinned((current) =>
			current.includes(appId)
				? current.filter((id) => id !== appId)
				: [...current, appId],
		);
	};

	const hideApp = (appId: string) => {
		if (resolved.forced.has(appId)) return;
		setPinned((current) => current.filter((id) => id !== appId));
		setHidden((current) =>
			current.includes(appId) ? current : [...current, appId],
		);
	};

	const showApp = (appId: string) => {
		setHidden((current) => current.filter((id) => id !== appId));
		setOrder((current) =>
			current.includes(appId) ? current : [...current, appId],
		);
	};

	const restoreDefaults = () => {
		setOrder(MEET_APPS.map((app) => app.id));
		setPinned([...DEFAULT_PRIMARY_APP_IDS]);
		setHidden([]);
	};

	const save = () => {
		if (mutation.isPending) return;
		mutation.mutate({ order, pinned, hidden });
	};

	return (
		<Dialog.Root open={open} onOpenChange={onOpenChange}>
			<Dialog className="w-full max-w-lg p-5">
				<div className="flex flex-col gap-4">
					<div className="flex items-start justify-between gap-2">
						<div>
							<Dialog.Title className="text-base font-semibold text-aether-default">
								Customize navigation
							</Dialog.Title>
							<p className="mt-0.5 text-xs text-aether-subtle">
								Reorder apps, pin them to the rail or hide them. Unpinned apps
								stay available in the More menu. Apps required by your
								organization stay visible.
							</p>
						</div>
						<Dialog.Close
							render={(props) => (
								<Button {...props} variant="ghost" size="xs">
									Close
								</Button>
							)}
						/>
					</div>

					{navQuery.isLoading && (
						<p className="py-6 text-center text-sm text-aether-subtle">
							Loading navigation...
						</p>
					)}

					{navQuery.isError && (
						<div className="flex flex-col gap-2 rounded-md border border-aether-line p-3">
							<p className="text-sm text-aether-subtle">
								Could not load navigation settings.
							</p>
							<Button
								variant="secondary"
								size="xs"
								className="w-auto self-start"
								onClick={() => void navQuery.refetch()}
							>
								Retry
							</Button>
						</div>
					)}

					{!navQuery.isLoading && !navQuery.isError && (
						<>
							<section className="flex flex-col gap-1" aria-label="Visible apps">
								<Text
									size="xs"
									bold
									as="h3"
									DANGEROUS_className="text-aether-subtle uppercase tracking-wide"
								>
									Applications
								</Text>
								<ul className="flex max-h-72 flex-col gap-1 overflow-y-auto pr-1">
									{visibleApps.map((app, index) => {
										const isPinned = pinned.includes(app.id);
										const isForced = resolved.forced.has(app.id);
										const Icon = app.icon;
										return (
											<li
												key={app.id}
												className="flex items-center gap-1.5 rounded-md border border-aether-hairline px-2 py-1.5"
											>
												<Icon
													className="size-4 shrink-0 text-aether-subtle"
													aria-hidden="true"
												/>
												<span className="min-w-0 flex-1 truncate text-sm text-aether-default">
													{app.name}
													{isForced && (
														<span className="ml-1.5 rounded bg-aether-tint px-1.5 py-0.5 text-[10px] font-medium text-aether-subtle">
															Required
														</span>
													)}
												</span>
												<Button
													type="button"
													variant="ghost"
													shape="square"
													size="xs"
													icon={ArrowUpIcon}
													aria-label={`Move ${app.name} up`}
													disabled={index === 0}
													onClick={() => move(app.id, -1)}
												/>
												<Button
													type="button"
													variant="ghost"
													shape="square"
													size="xs"
													icon={ArrowDownIcon}
													aria-label={`Move ${app.name} down`}
													disabled={index === visibleApps.length - 1}
													onClick={() => move(app.id, 1)}
												/>
												<Button
													type="button"
													variant={isPinned ? "secondary" : "ghost"}
													shape="square"
													size="xs"
													icon={PushPinIcon}
													aria-label={
														isPinned ? `Unpin ${app.name}` : `Pin ${app.name}`
													}
													aria-pressed={isPinned}
													onClick={() => togglePin(app.id)}
												/>
												<Button
													type="button"
													variant="ghost"
													shape="square"
													size="xs"
													icon={EyeSlashIcon}
													aria-label={`Hide ${app.name}`}
													disabled={isForced}
													title={
														isForced
															? "Required by your organization"
															: `Hide ${app.name}`
													}
													onClick={() => hideApp(app.id)}
												/>
											</li>
										);
									})}
								</ul>
							</section>

							{hiddenApps.length > 0 && (
								<section className="flex flex-col gap-1" aria-label="Hidden apps">
									<Text
										size="xs"
										bold
										as="h3"
										DANGEROUS_className="text-aether-subtle uppercase tracking-wide"
									>
										Hidden apps
									</Text>
									<ul className="flex max-h-40 flex-col gap-1 overflow-y-auto pr-1">
										{hiddenApps.map((app) => {
											const Icon = app.icon;
											return (
												<li
													key={app.id}
													className="flex items-center gap-1.5 rounded-md border border-dashed border-aether-line px-2 py-1.5"
												>
													<Icon
														className="size-4 shrink-0 text-aether-subtle"
														aria-hidden="true"
													/>
													<span className="min-w-0 flex-1 truncate text-sm text-aether-subtle">
														{app.name}
													</span>
													<Button
														type="button"
														variant="ghost"
														size="xs"
														icon={EyeIcon}
														className="w-auto"
														onClick={() => showApp(app.id)}
													>
														Show
													</Button>
												</li>
											);
										})}
									</ul>
								</section>
							)}

							<div className="flex flex-wrap items-center justify-between gap-2 border-t border-aether-hairline pt-3">
								<Button
									type="button"
									variant="ghost"
									size="xs"
									icon={ArrowCounterClockwiseIcon}
									className="w-auto"
									onClick={restoreDefaults}
								>
									Restore defaults
								</Button>
								<div className="flex items-center gap-1.5">
									<Button
										type="button"
										variant="ghost"
										size="sm"
										className={cn("w-auto")}
										onClick={() => onOpenChange(false)}
									>
										Cancel
									</Button>
									<Button
										type="button"
										variant="primary"
										size="sm"
										className="w-auto"
										loading={mutation.isPending}
										onClick={save}
									>
										Save navigation
									</Button>
								</div>
							</div>
						</>
					)}
				</div>
			</Dialog>
		</Dialog.Root>
	);
}
