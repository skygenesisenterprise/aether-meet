import {
	Badge,
	Button,
	Radio,
	Select,
	Switch,
} from "@aether-meet/react";
import { SlidersHorizontalIcon } from "@phosphor-icons/react";
import { useTheme } from "next-themes";
import * as React from "react";
import { api } from "@/utils/api";
import { useMeetAccount } from "./meet-account-provider";
import { MEET_APPS } from "./meet-app-registry";
import { MeetNavigationCustomizeDialog } from "./meet-navigation-customize";
import {
	usePersonalPreferences,
	type PersonalPreferences,
} from "./meet-personal-preferences";
import {
	OrganizationPolicyBadge,
	SettingsCard,
	SettingsList,
	SettingsNotice,
	SettingsQueryState,
	SettingsRow,
	SettingsSection,
} from "./meet-settings-ui";

const LANGUAGE_ITEMS: Record<string, string> = {
	en: "English",
	fr: "Français",
	de: "Deutsch",
	es: "Español",
	pt: "Português",
};

const TIME_ZONES = [
	"UTC",
	"Europe/Paris",
	"Europe/London",
	"Europe/Berlin",
	"Europe/Madrid",
	"Europe/Rome",
	"America/New_York",
	"America/Chicago",
	"America/Denver",
	"America/Los_Angeles",
	"America/Sao_Paulo",
	"Asia/Dubai",
	"Asia/Tokyo",
	"Asia/Singapore",
	"Australia/Sydney",
] as const;

function appName(appId: string): string {
	return MEET_APPS.find((app) => app.id === appId)?.name ?? appId;
}

function GeneralSettingsSection() {
	const {
		preferences,
		isLoading,
		isError,
		refetch,
		updateSection,
	} = usePersonalPreferences();
	const { user, activeOrganizationId, organizations } = useMeetAccount();
	const navQuery = api.navigation.get.useQuery(undefined, { retry: false });
	const [customizeOpen, setCustomizeOpen] = React.useState(false);

	const activeOrganization =
		organizations.find((org) => org.id === activeOrganizationId) ?? null;
	const policies = (navQuery.data?.policies ?? []).filter(
		(policy) => policy.forced || !policy.enabled,
	);
	const timezoneItems = React.useMemo(() => {
		const current = preferences?.general.timezone;
		const zones = current && !TIME_ZONES.includes(current as never)
			? [current, ...TIME_ZONES]
			: [...TIME_ZONES];
		return Object.fromEntries(zones.map((zone) => [zone, zone]));
	}, [preferences?.general.timezone]);

	return (
		<SettingsSection
			title="General"
			description="Account-level Meet preferences. They follow your account across every organization you belong to."
		>
			<SettingsQueryState
				isLoading={isLoading}
				isError={isError}
				onRetry={() => void refetch()}
				loadingLabel="Loading personal preferences"
				errorLabel="Could not load your personal preferences."
			/>
			{preferences && (
				<>
					<SettingsCard title="Account context">
						<SettingsList>
							<SettingsRow
								title="Account"
								description={user?.email ?? "Signed-in Aether account"}
							>
								<span className="text-xs text-aether-subtle">
									{user?.name ?? "—"}
								</span>
							</SettingsRow>
							<SettingsRow
								title="Active organization"
								description="Organization settings and policies are managed in the Admin center."
							>
								<Badge variant="outline">
									{activeOrganization?.name ?? "No organization selected"}
								</Badge>
							</SettingsRow>
						</SettingsList>
					</SettingsCard>

					<SettingsCard title="Language and region">
						<SettingsList>
							<SettingsRow
								title="Language"
								description="Preferred language for Aether Meet."
							>
								<Select
									aria-label="Language"
									size="sm"
									className="w-44"
									value={preferences.general.language}
									items={LANGUAGE_ITEMS}
									onValueChange={(value) => {
										if (typeof value !== "string") return;
										updateSection("general", {
											language:
												value as PersonalPreferences["general"]["language"],
										});
									}}
								/>
							</SettingsRow>
							<SettingsRow
								title="Time zone"
								description="Used to display dates and times."
							>
								<Select
									aria-label="Time zone"
									size="sm"
									className="w-52"
									value={preferences.general.timezone}
									items={timezoneItems}
									onValueChange={(value) => {
										if (typeof value !== "string") return;
										updateSection("general", { timezone: value });
									}}
								/>
							</SettingsRow>
						</SettingsList>
					</SettingsCard>

					<SettingsCard
						title="Organization policies"
						description={
							activeOrganization
								? `Policies imposed by ${activeOrganization.name} apply to your account and cannot be changed here.`
								: "Organization policies apply only when an organization workspace is active."
						}
					>
						{navQuery.isLoading && (
							<p className="text-xs text-aether-subtle">
								Loading organization policies
							</p>
						)}
						{!navQuery.isLoading && policies.length === 0 && (
							<SettingsNotice>
								No organization policy currently overrides your personal
								settings in this workspace.
							</SettingsNotice>
						)}
						{policies.length > 0 && (
							<SettingsList>
								{policies.map((policy) => (
									<SettingsRow
										key={policy.appId}
										title={appName(policy.appId)}
										description={
											policy.forced
												? `Required by ${activeOrganization?.name ?? "your organization"}. The application stays visible and cannot be hidden.`
												: `Disabled by ${activeOrganization?.name ?? "your organization"}. The application is hidden for members.`
										}
									>
										<OrganizationPolicyBadge
											label={policy.forced ? "Required" : "Disabled"}
										/>
									</SettingsRow>
								))}
							</SettingsList>
						)}
					</SettingsCard>

					<SettingsCard
						title="Navigation"
						description="Reorder applications, pin the ones you use most, hide optional applications, or restore the default layout."
						actions={
							<Button
								type="button"
								variant="secondary"
								size="sm"
								icon={SlidersHorizontalIcon}
								className="w-auto shrink-0"
								onClick={() => setCustomizeOpen(true)}
							>
								Customize navigation
							</Button>
						}
					>
						<SettingsNotice>
							Personal navigation customization is stored with your account.
							Applications required by your organization stay visible.
						</SettingsNotice>
					</SettingsCard>
					<MeetNavigationCustomizeDialog
						open={customizeOpen}
						onOpenChange={setCustomizeOpen}
					/>
				</>
			)}
		</SettingsSection>
	);
}

function AppearanceSettingsSection() {
	const {
		preferences,
		isLoading,
		isError,
		refetch,
		updateSection,
	} = usePersonalPreferences();
	const { setTheme } = useTheme();

	return (
		<SettingsSection
			title="Appearance"
			description="Theme and visual preferences. Changes apply immediately and are stored with your account."
		>
			<SettingsQueryState
				isLoading={isLoading}
				isError={isError}
				onRetry={() => void refetch()}
			/>
			{preferences && (
				<SettingsCard title="Theme">
					<Radio.Group
						legend="Theme"
						appearance="card"
						value={preferences.appearance.theme}
						onValueChange={(value) => {
							const theme = value as PersonalPreferences["appearance"]["theme"];
							updateSection("appearance", { theme });
							setTheme(theme);
						}}
					>
						<Radio.Item
							label="System"
							value="system"
							description="Follow your device theme."
						/>
						<Radio.Item
							label="Light"
							value="light"
							description="Always use the light theme."
						/>
						<Radio.Item
							label="Dark"
							value="dark"
							description="Always use the dark theme."
						/>
					</Radio.Group>
				</SettingsCard>
			)}
		</SettingsSection>
	);
}

function PrivacySettingsSection() {
	const {
		preferences,
		isLoading,
		isError,
		refetch,
		updateSection,
		isSaving,
	} = usePersonalPreferences();

	return (
		<SettingsSection
			title="Privacy"
			description="Control what other people see about you in Aether Meet. These choices are stored with your account."
		>
			<SettingsQueryState
				isLoading={isLoading}
				isError={isError}
				onRetry={() => void refetch()}
			/>
			{preferences && (
				<SettingsCard>
					<SettingsList>
						<SettingsRow
							title="Show my presence"
							description="Let people see when you are available, busy or away."
						>
							<Switch
								size="sm"
								aria-label="Show my presence"
								checked={preferences.privacy.showPresence}
								disabled={isSaving}
								onCheckedChange={(checked) =>
									updateSection("privacy", { showPresence: checked })
								}
							/>
						</SettingsRow>
						<SettingsRow
							title="Read receipts"
							description="Show others that you have read their messages."
						>
							<Switch
								size="sm"
								aria-label="Read receipts"
								checked={preferences.privacy.readReceipts}
								disabled={isSaving}
								onCheckedChange={(checked) =>
									updateSection("privacy", { readReceipts: checked })
								}
							/>
						</SettingsRow>
						<SettingsRow
							title="Show my profile photo"
							description="Display your Aether Identity avatar to other people."
						>
							<Switch
								size="sm"
								aria-label="Show my profile photo"
								checked={preferences.privacy.showProfilePhoto}
								disabled={isSaving}
								onCheckedChange={(checked) =>
									updateSection("privacy", { showProfilePhoto: checked })
								}
							/>
						</SettingsRow>
						<SettingsRow
							title="Mention suggestions"
							description="Allow people to find you when they type @ in a conversation."
						>
							<Switch
								size="sm"
								aria-label="Mention suggestions"
								checked={preferences.privacy.allowMentionSuggestions}
								disabled={isSaving}
								onCheckedChange={(checked) =>
									updateSection("privacy", {
										allowMentionSuggestions: checked,
									})
								}
							/>
						</SettingsRow>
					</SettingsList>
				</SettingsCard>
			)}
		</SettingsSection>
	);
}

function DevicesSettingsSection() {
	const {
		preferences,
		isLoading,
		isError,
		refetch,
		updateSection,
		isSaving,
	} = usePersonalPreferences();
	const [deviceLabel, setDeviceLabel] = React.useState("");

	React.useEffect(() => {
		setDeviceLabel(navigator.userAgent || "Unknown browser");
	}, []);

	return (
		<SettingsSection
			title="Devices"
			description="Defaults for audio and video. Call controls are not connected yet; these preferences are stored now for when they are available."
		>
			<SettingsQueryState
				isLoading={isLoading}
				isError={isError}
				onRetry={() => void refetch()}
			/>
			{preferences && (
				<>
					<SettingsCard title="Calling defaults">
						<SettingsList>
							<SettingsRow
								title="Join with audio on"
								description="Turn your microphone on when a call starts."
							>
								<Switch
									size="sm"
									aria-label="Join with audio on"
									checked={preferences.devices.autoJoinAudio}
									disabled={isSaving}
									onCheckedChange={(checked) =>
										updateSection("devices", { autoJoinAudio: checked })
									}
								/>
							</SettingsRow>
							<SettingsRow
								title="Join with video on"
								description="Turn your camera on when a call starts."
							>
								<Switch
									size="sm"
									aria-label="Join with video on"
									checked={preferences.devices.autoJoinVideo}
									disabled={isSaving}
									onCheckedChange={(checked) =>
										updateSection("devices", { autoJoinVideo: checked })
									}
								/>
							</SettingsRow>
							<SettingsRow
								title="Noise suppression"
								description="Reduce background noise during calls."
							>
								<Switch
									size="sm"
									aria-label="Noise suppression"
									checked={preferences.devices.noiseSuppression}
									disabled={isSaving}
									onCheckedChange={(checked) =>
										updateSection("devices", { noiseSuppression: checked })
									}
								/>
							</SettingsRow>
							<SettingsRow
								title="Mirror my video"
								description="Mirror the preview of your own camera."
							>
								<Switch
									size="sm"
									aria-label="Mirror my video"
									checked={preferences.devices.mirrorVideo}
									disabled={isSaving}
									onCheckedChange={(checked) =>
										updateSection("devices", { mirrorVideo: checked })
									}
								/>
							</SettingsRow>
						</SettingsList>
					</SettingsCard>
					<SettingsCard
						title="This device"
						description="Device detection for audio hardware is not connected yet. Your signed-in sessions are listed under Sessions."
					>
						<p className="truncate text-xs text-aether-subtle">
							{deviceLabel || "Detecting current browser"}
						</p>
					</SettingsCard>
				</>
			)}
		</SettingsSection>
	);
}

function ChatSettingsSection() {
	const {
		preferences,
		isLoading,
		isError,
		refetch,
		updateSection,
		isSaving,
	} = usePersonalPreferences();

	return (
		<SettingsSection
			title="Chat and messaging"
			description="Personal messaging preferences stored with your account."
		>
			<SettingsQueryState
				isLoading={isLoading}
				isError={isError}
				onRetry={() => void refetch()}
			/>
			{preferences && (
				<SettingsCard>
					<SettingsList>
						<SettingsRow
							title="Press Enter to send"
							description="Send a message with Enter. Use Shift+Enter for a new line."
						>
							<Switch
								size="sm"
								aria-label="Press Enter to send"
								checked={preferences.chat.enterToSend}
								disabled={isSaving}
								onCheckedChange={(checked) =>
									updateSection("chat", { enterToSend: checked })
								}
							/>
						</SettingsRow>
						<SettingsRow
							title="Message previews"
							description="Show a short preview of new messages in the conversation list."
						>
							<Switch
								size="sm"
								aria-label="Message previews"
								checked={preferences.chat.messagePreviews}
								disabled={isSaving}
								onCheckedChange={(checked) =>
									updateSection("chat", { messagePreviews: checked })
								}
							/>
						</SettingsRow>
						<SettingsRow
							title="Mark as read when opened"
							description="Mark a conversation as read when you open it."
						>
							<Switch
								size="sm"
								aria-label="Mark as read when opened"
								checked={preferences.chat.markReadOnOpen}
								disabled={isSaving}
								onCheckedChange={(checked) =>
									updateSection("chat", { markReadOnOpen: checked })
								}
							/>
						</SettingsRow>
						<SettingsRow
							title="Message sounds"
							description="Play a sound when a new message arrives."
						>
							<Switch
								size="sm"
								aria-label="Message sounds"
								checked={preferences.chat.playSound}
								disabled={isSaving}
								onCheckedChange={(checked) =>
									updateSection("chat", { playSound: checked })
								}
							/>
						</SettingsRow>
					</SettingsList>
				</SettingsCard>
			)}
		</SettingsSection>
	);
}

function CallsSettingsSection() {
	const {
		preferences,
		isLoading,
		isError,
		refetch,
		updateSection,
		isSaving,
	} = usePersonalPreferences();

	return (
		<SettingsSection
			title="Calls and meetings"
			description="Defaults for joining calls and meetings. The meeting runtime is not connected yet; these preferences are stored with your account."
		>
			<SettingsQueryState
				isLoading={isLoading}
				isError={isError}
				onRetry={() => void refetch()}
			/>
			{preferences && (
				<SettingsCard>
					<SettingsList>
						<SettingsRow
							title="Mute my microphone when I join"
							description="Start every call muted."
						>
							<Switch
								size="sm"
								aria-label="Mute my microphone when I join"
								checked={preferences.calls.autoMuteMicrophone}
								disabled={isSaving}
								onCheckedChange={(checked) =>
									updateSection("calls", { autoMuteMicrophone: checked })
								}
							/>
						</SettingsRow>
						<SettingsRow
							title="Turn off my camera when I join"
							description="Start every call with video off."
						>
							<Switch
								size="sm"
								aria-label="Turn off my camera when I join"
								checked={preferences.calls.autoTurnOffCamera}
								disabled={isSaving}
								onCheckedChange={(checked) =>
									updateSection("calls", { autoTurnOffCamera: checked })
								}
							/>
						</SettingsRow>
						<SettingsRow
							title="Join with audio"
							description="Connect audio automatically when you join a meeting."
						>
							<Switch
								size="sm"
								aria-label="Join with audio"
								checked={preferences.calls.joinWithAudio}
								disabled={isSaving}
								onCheckedChange={(checked) =>
									updateSection("calls", { joinWithAudio: checked })
								}
							/>
						</SettingsRow>
						<SettingsRow
							title="Blur my background"
							description="Apply background blur by default in video calls."
						>
							<Switch
								size="sm"
								aria-label="Blur my background"
								checked={preferences.calls.backgroundBlur}
								disabled={isSaving}
								onCheckedChange={(checked) =>
									updateSection("calls", { backgroundBlur: checked })
								}
							/>
						</SettingsRow>
					</SettingsList>
				</SettingsCard>
			)}
		</SettingsSection>
	);
}

function CopilotSettingsSection() {
	const {
		preferences,
		isLoading,
		isError,
		refetch,
		updateSection,
		isSaving,
	} = usePersonalPreferences();

	return (
		<SettingsSection
			title="Copilot"
			description="Copilot preferences stored with your account. No AI provider is connected to this workspace yet."
		>
			<SettingsQueryState
				isLoading={isLoading}
				isError={isError}
				onRetry={() => void refetch()}
			/>
			{preferences && (
				<SettingsCard>
					<SettingsList>
						<SettingsRow
							title="Enable Copilot"
							description="Show Copilot entry points in Aether Meet."
						>
							<Switch
								size="sm"
								aria-label="Enable Copilot"
								checked={preferences.copilot.enabled}
								disabled={isSaving}
								onCheckedChange={(checked) =>
									updateSection("copilot", { enabled: checked })
								}
							/>
						</SettingsRow>
						<SettingsRow
							title="Use chat context"
							description="Allow Copilot to read the conversation you are viewing when available."
						>
							<Switch
								size="sm"
								aria-label="Use chat context"
								checked={preferences.copilot.includeChatContext}
								disabled={isSaving || !preferences.copilot.enabled}
								onCheckedChange={(checked) =>
									updateSection("copilot", { includeChatContext: checked })
								}
							/>
						</SettingsRow>
						<SettingsRow
							title="Use meeting context"
							description="Allow Copilot to use meeting content when meetings are connected."
						>
							<Switch
								size="sm"
								aria-label="Use meeting context"
								checked={preferences.copilot.includeMeetingContext}
								disabled={isSaving || !preferences.copilot.enabled}
								onCheckedChange={(checked) =>
									updateSection("copilot", {
										includeMeetingContext: checked,
									})
								}
							/>
						</SettingsRow>
						<SettingsRow
							title="Show suggestions"
							description="Display suggested prompts and actions."
						>
							<Switch
								size="sm"
								aria-label="Show suggestions"
								checked={preferences.copilot.showSuggestions}
								disabled={isSaving || !preferences.copilot.enabled}
								onCheckedChange={(checked) =>
									updateSection("copilot", { showSuggestions: checked })
								}
							/>
						</SettingsRow>
					</SettingsList>
				</SettingsCard>
			)}
		</SettingsSection>
	);
}

function AccessibilitySettingsSection() {
	const {
		preferences,
		isLoading,
		isError,
		refetch,
		updateSection,
		isSaving,
	} = usePersonalPreferences();

	return (
		<SettingsSection
			title="Accessibility"
			description="Visual and assistive preferences stored with your account."
		>
			<SettingsQueryState
				isLoading={isLoading}
				isError={isError}
				onRetry={() => void refetch()}
			/>
			{preferences && (
				<SettingsCard>
					<SettingsList>
						<SettingsRow
							title="Reduce motion"
							description="Turn off animations and transitions in Aether Meet."
						>
							<Switch
								size="sm"
								aria-label="Reduce motion"
								checked={preferences.accessibility.reduceMotion}
								disabled={isSaving}
								onCheckedChange={(checked) =>
									updateSection("accessibility", { reduceMotion: checked })
								}
							/>
						</SettingsRow>
						<SettingsRow
							title="Caption text size"
							description="Text size for live captions."
						>
							<Select
								aria-label="Caption text size"
								size="sm"
								className="w-36"
								value={preferences.accessibility.captionFontSize}
								items={{
									small: "Small",
									medium: "Medium",
									large: "Large",
								}}
								onValueChange={(value) => {
									if (typeof value !== "string") return;
									updateSection("accessibility", {
										captionFontSize:
											value as PersonalPreferences["accessibility"]["captionFontSize"],
									});
								}}
							/>
						</SettingsRow>
						<SettingsRow
							title="Screen reader announcements"
							description="Announce new activity and status changes to assistive technology."
						>
							<Switch
								size="sm"
								aria-label="Screen reader announcements"
								checked={preferences.accessibility.screenReaderAnnouncements}
								disabled={isSaving}
								onCheckedChange={(checked) =>
									updateSection("accessibility", {
										screenReaderAnnouncements: checked,
									})
								}
							/>
						</SettingsRow>
					</SettingsList>
				</SettingsCard>
			)}
		</SettingsSection>
	);
}

export {
	GeneralSettingsSection,
	AppearanceSettingsSection,
	PrivacySettingsSection,
	DevicesSettingsSection,
	ChatSettingsSection,
	CallsSettingsSection,
	CopilotSettingsSection,
	AccessibilitySettingsSection,
};
