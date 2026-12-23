import { Badge, cn } from "@aether-meet/react";
import { LockKeyIcon } from "@phosphor-icons/react";
import * as React from "react";

/** Section wrapper with a Teams-style heading and description. */
export function SettingsSection({
	title,
	description,
	children,
}: {
	title: string;
	description?: string;
	children: React.ReactNode;
}) {
	return (
		<section aria-label={title} className="flex flex-col gap-4">
			<header>
				<h2 className="text-base font-semibold text-aether-default">
					{title}
				</h2>
				{description && (
					<p className="mt-1 max-w-2xl text-xs leading-5 text-aether-subtle">
						{description}
					</p>
				)}
			</header>
			{children}
		</section>
	);
}

/** Bordered card used for each group of settings. */
export function SettingsCard({
	title,
	description,
	actions,
	children,
	className,
}: {
	title?: string;
	description?: string;
	actions?: React.ReactNode;
	children: React.ReactNode;
	className?: string;
}) {
	return (
		<section
			className={cn(
				"flex min-w-0 flex-col rounded-lg border border-aether-line bg-aether-base",
				className,
			)}
		>
			{(title || description || actions) && (
				<div className="flex flex-wrap items-start justify-between gap-2 border-b border-aether-hairline px-4 py-3">
					<div className="min-w-0">
						{title && (
							<h3 className="text-sm font-semibold text-aether-default">
								{title}
							</h3>
						)}
						{description && (
							<p className="mt-0.5 text-xs leading-5 text-aether-subtle">
								{description}
							</p>
						)}
					</div>
					{actions && (
						<div className="flex shrink-0 items-center gap-2">{actions}</div>
					)}
				</div>
			)}
			<div className="min-w-0 p-4">{children}</div>
		</section>
	);
}

/** Label + description on the left, control aligned right. */
export function SettingsRow({
	title,
	description,
	children,
	disabled = false,
	htmlFor,
}: {
	title: React.ReactNode;
	description?: React.ReactNode;
	children?: React.ReactNode;
	disabled?: boolean;
	htmlFor?: string;
}) {
	return (
		<div
			className={cn(
				"flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0",
				disabled && "opacity-60",
			)}
		>
			<div className="min-w-0 flex-1">
				{htmlFor ? (
					<label
						htmlFor={htmlFor}
						className="block text-[13px] font-medium text-aether-default"
					>
						{title}
					</label>
				) : (
					<span className="block text-[13px] font-medium text-aether-default">
						{title}
					</span>
				)}
				{description && (
					<p className="mt-0.5 text-xs leading-5 text-aether-subtle">
						{description}
					</p>
				)}
			</div>
			{children && <div className="shrink-0">{children}</div>}
		</div>
	);
}

/** Card body that stacks SettingsRow items with discreet separators. */
export function SettingsList({ children }: { children: React.ReactNode }) {
	return <div className="flex flex-col divide-y divide-aether-hairline">{children}</div>;
}

/** Marks a setting that an organization policy controls. */
export function OrganizationPolicyBadge({
	label = "Organization policy",
}: {
	label?: string;
}) {
	return (
		<Badge variant="outline" className="gap-1">
			<LockKeyIcon className="size-3" aria-hidden="true" />
			{label}
		</Badge>
	);
}

/** Compact inline notice for honest states. */
export function SettingsNotice({
	children,
	tone = "neutral",
}: {
	children: React.ReactNode;
	tone?: "neutral" | "info";
}) {
	return (
		<p
			className={cn(
				"rounded-md border px-3 py-2 text-xs leading-5",
				tone === "info"
					? "border-aether-hairline bg-aether-tint text-aether-default"
					: "border-aether-hairline bg-aether-recessed text-aether-subtle",
			)}
		>
			{children}
		</p>
	);
}

/** Loading / error states shared by the data-backed sections. */
export function SettingsQueryState({
	isLoading,
	isError,
	onRetry,
	loadingLabel = "Loading",
	errorLabel = "Could not load this section.",
}: {
	isLoading: boolean;
	isError: boolean;
	onRetry?: () => void;
	loadingLabel?: string;
	errorLabel?: string;
}) {
	if (isLoading) {
		return (
			<div
				className="flex items-center gap-2 py-4 text-xs text-aether-subtle"
				role="status"
				aria-live="polite"
			>
				<span className="size-3.5 animate-spin rounded-full border-2 border-aether-line border-t-aether-brand" />
				{loadingLabel}
			</div>
		);
	}
	if (isError) {
		return (
			<div className="flex flex-col items-start gap-2 py-2">
				<p className="text-xs text-aether-subtle">{errorLabel}</p>
				{onRetry && (
					<button
						type="button"
						onClick={onRetry}
						className="inline-flex h-7 items-center rounded-md border border-aether-line bg-aether-base px-2.5 text-xs font-medium text-aether-default outline-none hover:bg-aether-tint focus-visible:ring-2 focus-visible:ring-aether-brand"
					>
						Retry
					</button>
				)}
			</div>
		);
	}
	return null;
}
