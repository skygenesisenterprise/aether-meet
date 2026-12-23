import {
	Badge,
	Button,
	Input,
	Switch,
} from "@aether-meet/react";
import { ShieldCheckIcon, TrashIcon, UploadSimpleIcon } from "@phosphor-icons/react";
import * as React from "react";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import { api, type RouterOutputs } from "@/utils/api";
import { MeetAvatar } from "./meet-avatar";
import {
	SettingsCard,
	SettingsList,
	SettingsNotice,
	SettingsQueryState,
	SettingsRow,
	SettingsSection,
} from "./meet-settings-ui";
import { useMeetAccount } from "./meet-account-provider";

type ActivityPreferences = RouterOutputs["activity"]["preferences"];

function formatDateTime(value: Date | string): string {
	const date = typeof value === "string" ? new Date(value) : value;
	if (Number.isNaN(date.getTime())) return "Unknown";
	return new Intl.DateTimeFormat(undefined, {
		dateStyle: "medium",
		timeStyle: "short",
	}).format(date);
}

function describeUserAgent(userAgent: string | null): string {
	const ua = userAgent ?? "";
	if (!ua) return "Unknown device";
	const browser = /Edg\//.test(ua)
		? "Microsoft Edge"
		: /Firefox\//.test(ua)
			? "Firefox"
			: /Chrome\//.test(ua)
				? "Chrome"
				: /Safari\//.test(ua)
					? "Safari"
					: "Browser";
	const os = /Windows/.test(ua)
		? "Windows"
		: /Android/.test(ua)
			? "Android"
			: /iPhone|iPad/.test(ua)
				? "iOS"
				: /Macintosh|Mac OS X/.test(ua)
					? "macOS"
					: /Linux/.test(ua)
						? "Linux"
						: "Unknown OS";
	return `${browser} on ${os}`;
}

const PROFILE_PHOTO_SIZE = 256;
const PROFILE_PHOTO_MAX_DATA_URL = 500_000;

function readFileAsDataUrl(file: File): Promise<string> {
	return new Promise((resolve, reject) => {
		const reader = new FileReader();
		reader.onload = () => resolve(String(reader.result));
		reader.onerror = () => reject(new Error("Could not read the file."));
		reader.readAsDataURL(file);
	});
}

function loadImage(src: string): Promise<HTMLImageElement> {
	return new Promise((resolve, reject) => {
		const image = new Image();
		image.onload = () => resolve(image);
		image.onerror = () => reject(new Error("Could not decode the image."));
		image.src = src;
	});
}

/** Crops the image to a centered square and resizes it to 256 x 256 px. */
async function createProfilePhotoDataUrl(file: File): Promise<string> {
	const source = await readFileAsDataUrl(file);
	const image = await loadImage(source);
	const side = Math.min(image.width, image.height);
	if (side <= 0) return source;
	const canvas = document.createElement("canvas");
	canvas.width = PROFILE_PHOTO_SIZE;
	canvas.height = PROFILE_PHOTO_SIZE;
	const context = canvas.getContext("2d");
	if (!context) return source;
	context.imageSmoothingQuality = "high";
	context.fillStyle = "#ffffff";
	context.fillRect(0, 0, PROFILE_PHOTO_SIZE, PROFILE_PHOTO_SIZE);
	context.drawImage(
		image,
		(image.width - side) / 2,
		(image.height - side) / 2,
		side,
		side,
		0,
		0,
		PROFILE_PHOTO_SIZE,
		PROFILE_PHOTO_SIZE,
	);
	return canvas.toDataURL("image/jpeg", 0.85);
}

/** Profile: identity from Aether Identity, editable display name and password. */
export function ProfileSettingsSection() {
	const utils = api.useUtils();
	const { user: sessionUser } = useMeetAccount();
	const session = authClient.useSession();
	const sessionRefetch = session.refetch;
	const fileInputRef = React.useRef<HTMLInputElement>(null);
	const userQuery = api.user.get.useQuery(undefined, { retry: false });

	const [firstName, setFirstName] = React.useState("");
	const [lastName, setLastName] = React.useState("");
	const [currentPassword, setCurrentPassword] = React.useState("");
	const [newPassword, setNewPassword] = React.useState("");
	const [confirmPassword, setConfirmPassword] = React.useState("");
	const [passwordError, setPasswordError] = React.useState<string | null>(
		null,
	);

	const profile = userQuery.data?.user ?? null;

	React.useEffect(() => {
		if (!profile) return;
		setFirstName(profile.firstName ?? "");
		setLastName(profile.lastName ?? "");
	}, [profile]);

	const updateProfile = api.user.update.useMutation({
		onSuccess: async () => {
			toast.success("Profile updated.");
			await utils.user.get.invalidate();
		},
		onError: (error) => {
			toast.error(error.message || "Could not update the profile.");
		},
	});

	const updatePassword = api.user.update.useMutation({
		onSuccess: async () => {
			toast.success(
				"Password updated. Your other sessions have been signed out.",
			);
			setCurrentPassword("");
			setNewPassword("");
			setConfirmPassword("");
			setPasswordError(null);
			await utils.user.listSessions.invalidate();
		},
		onError: (error) => {
			toast.error(error.message || "Could not update the password.");
		},
	});

	const updatePhoto = api.user.update.useMutation({
		onSuccess: async () => {
			toast.success("Profile photo updated.");
			await Promise.all([utils.user.get.invalidate(), sessionRefetch()]);
		},
		onError: (error) => {
			toast.error(error.message || "Could not update the profile photo.");
		},
	});

	const handlePhotoSelected = async (
		event: React.ChangeEvent<HTMLInputElement>,
	) => {
		const file = event.target.files?.[0];
		event.target.value = "";
		if (!file) return;
		if (!file.type.startsWith("image/")) {
			toast.error("Choose an image file.");
			return;
		}
		if (file.size > 10 * 1024 * 1024) {
			toast.error("Choose an image smaller than 10 MB.");
			return;
		}
		try {
			const dataUrl = await createProfilePhotoDataUrl(file);
			if (dataUrl.length > PROFILE_PHOTO_MAX_DATA_URL) {
				toast.error("This image is too large. Choose a smaller image.");
				return;
			}
			updatePhoto.mutate({ image: dataUrl });
		} catch {
			toast.error("Could not read this image.");
		}
	};

	const removePhoto = () => {
		updatePhoto.mutate({ image: null });
	};

	const profileDirty =
		Boolean(profile) &&
		((firstName.trim() || "") !== (profile?.firstName ?? "") ||
			(lastName.trim() || "") !== (profile?.lastName ?? ""));

	const submitPassword = (event: React.FormEvent) => {
		event.preventDefault();
		if (currentPassword.length === 0) {
			setPasswordError("Enter your current password.");
			return;
		}
		if (newPassword.length < 8) {
			setPasswordError("The new password must contain at least 8 characters.");
			return;
		}
		if (newPassword !== confirmPassword) {
			setPasswordError("The new passwords do not match.");
			return;
		}
		setPasswordError(null);
		updatePassword.mutate({ currentPassword, password: newPassword });
	};

	const displayName =
		[profile?.firstName, profile?.lastName].filter(Boolean).join(" ").trim() ||
		sessionUser?.name ||
		sessionUser?.email ||
		"Aether Meet account";

	return (
		<SettingsSection
			title="Profile"
			description="Your identity comes from Aether Identity. You can edit your display name, profile photo and password here."
		>
			<SettingsCard title="Account identity">
				<SettingsQueryState
					isLoading={userQuery.isLoading}
					isError={userQuery.isError}
					onRetry={() => void userQuery.refetch()}
					loadingLabel="Loading profile"
					errorLabel="Could not load your profile."
				/>
				{profile && (
					<div className="flex flex-col gap-4">
						<div className="flex items-center gap-3">
							<MeetAvatar
								name={displayName}
								image={profile.image ?? sessionUser?.image ?? null}
								size="lg"
							/>
							<div className="min-w-0 flex-1">
								<p className="truncate text-sm font-semibold text-aether-default">
									{displayName}
								</p>
								<p className="truncate text-xs text-aether-subtle">
									{profile.email}
								</p>
							</div>
							<Badge variant="outline">Aether Identity</Badge>
						</div>

						<div className="grid gap-3 sm:grid-cols-2">
							<div className="flex flex-col gap-1.5">
								<label
									htmlFor="settings-first-name"
									className="text-xs font-medium text-aether-default"
								>
									First name
								</label>
								<Input
									id="settings-first-name"
									aria-label="First name"
									size="sm"
									value={firstName}
									onChange={(event) => setFirstName(event.target.value)}
									className="w-full"
								/>
							</div>
							<div className="flex flex-col gap-1.5">
								<label
									htmlFor="settings-last-name"
									className="text-xs font-medium text-aether-default"
								>
									Last name
								</label>
								<Input
									id="settings-last-name"
									aria-label="Last name"
									size="sm"
									value={lastName}
									onChange={(event) => setLastName(event.target.value)}
									className="w-full"
								/>
							</div>
						</div>

						<div className="flex flex-col gap-1.5">
							<label
								htmlFor="settings-email"
								className="text-xs font-medium text-aether-default"
							>
								Primary email
							</label>
							<Input
								id="settings-email"
								aria-label="Primary email"
								size="sm"
								value={profile.email}
								disabled
								className="w-full"
							/>
							<p className="text-[11px] text-aether-subtle">
								Your primary email is managed by Aether Identity and cannot be
								changed here.
							</p>
						</div>

						<div className="flex flex-col gap-1.5">
							<span className="text-xs font-medium text-aether-default">
								User ID
							</span>
							<code className="truncate rounded-md border border-aether-hairline bg-aether-recessed px-2.5 py-1.5 font-mono text-[11px] text-aether-subtle">
								{profile.id}
							</code>
						</div>

						<Button
							type="button"
							variant="primary"
							size="sm"
							className="w-auto self-start"
							loading={updateProfile.isPending}
							disabled={!profileDirty || updateProfile.isPending}
							onClick={() =>
								updateProfile.mutate({
									firstName: firstName.trim(),
									lastName: lastName.trim(),
								})
							}
						>
							Save profile
						</Button>
					</div>
				)}
			</SettingsCard>

			<SettingsCard
				title="Profile photo"
				description="Shown across Aether Meet and stored with your Aether Identity profile."
			>
				{profile && (
					<div className="flex flex-wrap items-center gap-4">
						<MeetAvatar
							name={displayName}
							image={profile.image ?? sessionUser?.image ?? null}
							size="lg"
							className="[&>span:first-child]:size-16! [&>span:first-child]:text-lg! [&>span:first-child]:ring-1 [&>span:first-child]:ring-aether-line"
						/>
						<div className="flex min-w-0 flex-1 flex-col gap-1.5">
							<input
								ref={fileInputRef}
								type="file"
								accept="image/png,image/jpeg,image/webp,image/gif"
								className="sr-only"
								tabIndex={-1}
								aria-hidden="true"
								onChange={(event) => void handlePhotoSelected(event)}
							/>
							<div className="flex flex-wrap items-center gap-2">
								<Button
									type="button"
									variant="secondary"
									size="sm"
									icon={UploadSimpleIcon}
									className="w-auto"
									loading={updatePhoto.isPending}
									disabled={updatePhoto.isPending}
									onClick={() => fileInputRef.current?.click()}
								>
									Upload photo
								</Button>
								{profile.image && (
									<Button
										type="button"
										variant="ghost"
										size="sm"
										icon={TrashIcon}
										className="w-auto"
										disabled={updatePhoto.isPending}
										onClick={removePhoto}
									>
										Remove photo
									</Button>
								)}
							</div>
							<p className="text-[11px] leading-4 text-aether-subtle">
								JPG, PNG, WebP or GIF. The image is cropped to a square and
								resized to 256 × 256 px.
							</p>
						</div>
					</div>
				)}
			</SettingsCard>

			<SettingsCard
				title="Account security"
				description="Authentication is handled by Aether Identity."
			>
				{profile ? (
					<div className="flex flex-col gap-4">
						<SettingsList>
							<SettingsRow
								title="Two-factor authentication"
								description="Second sign-in step for your account."
							>
								{profile.twoFactorEnabled ? (
									<Badge variant="success">Enabled</Badge>
								) : (
									<Badge variant="outline">Not enabled</Badge>
								)}
							</SettingsRow>
							<SettingsRow
								title="Sign-in name"
								description="The email address used for sign-in."
							>
								<span className="max-w-56 truncate text-xs text-aether-subtle">
									{profile.email}
								</span>
							</SettingsRow>
						</SettingsList>

						<form
							className="flex flex-col gap-3 border-t border-aether-hairline pt-4"
							onSubmit={submitPassword}
						>
							<div>
								<h4 className="text-[13px] font-semibold text-aether-default">
									Change password
								</h4>
								<p className="mt-0.5 text-xs text-aether-subtle">
									Changing your password signs out your other sessions.
								</p>
							</div>
							<div className="grid gap-3 sm:grid-cols-3">
								<div className="flex flex-col gap-1.5">
									<label
										htmlFor="settings-current-password"
										className="text-xs font-medium text-aether-default"
									>
										Current password
									</label>
									<Input
										id="settings-current-password"
										aria-label="Current password"
										type="password"
										size="sm"
										autoComplete="current-password"
										value={currentPassword}
										onChange={(event) => setCurrentPassword(event.target.value)}
										className="w-full"
									/>
								</div>
								<div className="flex flex-col gap-1.5">
									<label
										htmlFor="settings-new-password"
										className="text-xs font-medium text-aether-default"
									>
										New password
									</label>
									<Input
										id="settings-new-password"
										aria-label="New password"
										type="password"
										size="sm"
										autoComplete="new-password"
										value={newPassword}
										onChange={(event) => setNewPassword(event.target.value)}
										className="w-full"
									/>
								</div>
								<div className="flex flex-col gap-1.5">
									<label
										htmlFor="settings-confirm-password"
										className="text-xs font-medium text-aether-default"
									>
										Confirm password
									</label>
									<Input
										id="settings-confirm-password"
										aria-label="Confirm password"
										type="password"
										size="sm"
										autoComplete="new-password"
										value={confirmPassword}
										onChange={(event) => setConfirmPassword(event.target.value)}
										className="w-full"
									/>
								</div>
							</div>
							{passwordError && (
								<p className="text-xs text-aether-danger" role="alert">
									{passwordError}
								</p>
							)}
							<Button
								type="submit"
								variant="secondary"
								size="sm"
								icon={ShieldCheckIcon}
								className="w-auto self-start"
								loading={updatePassword.isPending}
								disabled={updatePassword.isPending}
							>
								Update password
							</Button>
						</form>
					</div>
				) : null}
			</SettingsCard>
		</SettingsSection>
	);
}

/** Notifications: per-category in-app switches backed by activity.preferences. */
export function NotificationsSettingsSection() {
	const utils = api.useUtils();
	const preferencesQuery = api.activity.preferences.useQuery(undefined, {
		retry: false,
	});
	const updatePreferences = api.activity.updatePreferences.useMutation();

	const categories = preferencesQuery.data?.categories ?? [];
	const channels = preferencesQuery.data?.channels ?? [];
	const soundEnabled =
		categories.length > 0 && categories.every((category) => category.soundEnabled);

	const applyPreferences = React.useCallback(
		async (
			updates: Array<{
				category: ActivityPreferences["categories"][number]["category"];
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

	return (
		<SettingsSection
			title="Notifications"
			description="Choose how Aether Meet alerts you. Delivery channels that are not connected are reported as such."
		>
			<SettingsQueryState
				isLoading={preferencesQuery.isLoading}
				isError={preferencesQuery.isError}
				onRetry={() => void preferencesQuery.refetch()}
				loadingLabel="Loading notification preferences"
				errorLabel="Could not load notification preferences."
			/>
			{preferencesQuery.data && (
				<>
					<SettingsCard title="General">
						<SettingsList>
							<SettingsRow
								title="Notification sound"
								description="Play a sound for in-app activity across categories."
							>
								<Switch
									size="sm"
									aria-label="Notification sound"
									checked={soundEnabled}
									disabled={updatePreferences.isPending || categories.length === 0}
									onCheckedChange={(enabled) =>
										void applyPreferences(
											categories.map((category) => ({
												category: category.category,
												soundEnabled: enabled,
											})),
										)
									}
								/>
							</SettingsRow>
						</SettingsList>
					</SettingsCard>

					<SettingsCard
						title="Activity"
						description="In-app notifications per activity category."
					>
						<SettingsList>
							{categories.map((category) => (
								<SettingsRow
									key={category.category}
									title={category.label}
									description="In-app activity feed"
								>
									<Switch
										size="sm"
										aria-label={`In-app notifications for ${category.label}`}
										checked={category.inAppEnabled}
										disabled={updatePreferences.isPending}
										onCheckedChange={(checked) =>
											void applyPreferences([
												{
													category: category.category,
													inAppEnabled: checked,
												},
											])
										}
									/>
								</SettingsRow>
							))}
						</SettingsList>
					</SettingsCard>

					{channels.length > 0 && (
						<SettingsCard title="Delivery channels">
							<SettingsList>
								{channels.map((channel) => (
									<SettingsRow
										key={channel.id}
										title={`${channel.label} notifications`}
										description={
											channel.available
												? "Connected to your account."
												: "This delivery channel is not connected yet."
										}
									>
										{channel.available ? (
											<Badge variant="success">Active</Badge>
										) : (
											<Badge variant="outline">Not connected</Badge>
										)}
									</SettingsRow>
								))}
							</SettingsList>
						</SettingsCard>
					)}
				</>
			)}
		</SettingsSection>
	);
}

/** Sessions: real account sessions from user.listSessions with revoke. */
export function SessionsSettingsSection() {
	const utils = api.useUtils();
	const sessionsQuery = api.user.listSessions.useQuery(undefined, {
		retry: false,
	});
	const revokeSession = api.user.revokeSession.useMutation({
		onSuccess: async () => {
			toast.success("Session revoked.");
			await utils.user.listSessions.invalidate();
		},
		onError: (error) => {
			toast.error(error.message || "Could not revoke the session.");
		},
	});

	return (
		<SettingsSection
			title="Sessions"
			description="Devices signed in to your account. Revoking a session signs that device out."
		>
			<SettingsCard>
				<SettingsQueryState
					isLoading={sessionsQuery.isLoading}
					isError={sessionsQuery.isError}
					onRetry={() => void sessionsQuery.refetch()}
					loadingLabel="Loading sessions"
					errorLabel="Could not load sessions."
				/>
				{sessionsQuery.data && sessionsQuery.data.length === 0 && (
					<SettingsNotice>No active session was returned.</SettingsNotice>
				)}
				{sessionsQuery.data && sessionsQuery.data.length > 0 && (
					<SettingsList>
						{sessionsQuery.data.map((session) => (
							<SettingsRow
								key={session.id}
								title={
									<span className="flex flex-wrap items-center gap-2">
										{describeUserAgent(session.userAgent)}
										{session.isCurrent && (
											<Badge variant="outline">Current</Badge>
										)}
									</span>
								}
								description={
									<span className="flex flex-col gap-0.5">
										<span>
											{session.ipAddress || "Unknown IP"} · Signed in{" "}
											{formatDateTime(session.createdAt)}
										</span>
										<span className="truncate text-[11px]">
											{session.userAgent || "Unknown device"}
										</span>
									</span>
								}
							>
								{!session.isCurrent && (
									<Button
										variant="secondary"
										size="xs"
										className="w-auto"
										loading={revokeSession.isPending}
										onClick={() =>
											revokeSession.mutate({ sessionId: session.id })
										}
									>
										Revoke
									</Button>
								)}
							</SettingsRow>
						))}
					</SettingsList>
				)}
			</SettingsCard>
		</SettingsSection>
	);
}
