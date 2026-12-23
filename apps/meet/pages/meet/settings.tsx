import { ShieldCheckIcon } from "@phosphor-icons/react";
import { useTheme } from "next-themes";
import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import * as React from "react";
import { getMeetLayout } from "@/components/meet/meet-layout";
import { MeetPaneHeader } from "@/components/meet/meet-workspace";
import { useMeetAdminAccess } from "@/components/meet/meet-admin-access";
import { usePersonalPreferences } from "@/components/meet/meet-personal-preferences";
import {
	findPersonalSettingsItem,
	resolvePersonalSettingsSection,
	type PersonalSettingsSectionId,
} from "@/components/meet/meet-settings-navigation";
import { requireMeetSession } from "@/components/meet/meet-require-session";
import {
	NotificationsSettingsSection,
	ProfileSettingsSection,
	SessionsSettingsSection,
} from "@/components/meet/meet-settings-account-sections";
import {
	AccessibilitySettingsSection,
	AppearanceSettingsSection,
	CallsSettingsSection,
	ChatSettingsSection,
	CopilotSettingsSection,
	DevicesSettingsSection,
	GeneralSettingsSection,
	PrivacySettingsSection,
} from "@/components/meet/meet-settings-preference-sections";
import type { NextPageWithLayout } from "@/pages/_app";

function renderSection(section: PersonalSettingsSectionId) {
	switch (section) {
		case "general":
			return <GeneralSettingsSection />;
		case "profile":
			return <ProfileSettingsSection />;
		case "appearance":
			return <AppearanceSettingsSection />;
		case "notifications":
			return <NotificationsSettingsSection />;
		case "privacy":
			return <PrivacySettingsSection />;
		case "devices":
			return <DevicesSettingsSection />;
		case "sessions":
			return <SessionsSettingsSection />;
		case "chat":
			return <ChatSettingsSection />;
		case "calls":
			return <CallsSettingsSection />;
		case "copilot":
			return <CopilotSettingsSection />;
		case "accessibility":
			return <AccessibilitySettingsSection />;
	}
}

const SettingsPage: NextPageWithLayout = () => {
	const router = useRouter();
	const active = resolvePersonalSettingsSection(router.query.section);
	const item = findPersonalSettingsItem(active);
	const { canAdmin } = useMeetAdminAccess();
	const { preferences } = usePersonalPreferences();
	const { setTheme } = useTheme();

	// Theme is stored in personal preferences and applied immediately.
	React.useEffect(() => {
		if (!preferences) return;
		setTheme(preferences.appearance.theme);
	}, [preferences?.appearance.theme, setTheme]);

	// Reduced motion is stored in personal preferences and applied to the document.
	React.useEffect(() => {
		if (!preferences) return;
		const root = document.documentElement;
		if (preferences.accessibility.reduceMotion) {
			root.dataset.meetReduceMotion = "true";
		} else {
			delete root.dataset.meetReduceMotion;
		}
	}, [preferences?.accessibility.reduceMotion]);

	return (
		<>
			<Head>
				<title>{`${item.title} · Settings | Aether Meet`}</title>
			</Head>
			<div className="flex h-full min-h-0 flex-1 flex-col bg-aether-base">
				<MeetPaneHeader title="Settings" subtitle={item.title}>
					{canAdmin && (
						<Link
							href="/meet/settings/admin"
							className="inline-flex h-8 items-center gap-1.5 rounded-md border border-aether-line bg-aether-base px-2.5 text-xs font-medium text-aether-default outline-none hover:bg-aether-tint focus-visible:ring-2 focus-visible:ring-aether-brand"
						>
							<ShieldCheckIcon className="size-4" aria-hidden="true" />
							<span className="hidden sm:inline">Admin center</span>
						</Link>
					)}
				</MeetPaneHeader>

				<div className="min-h-0 flex-1 overflow-y-auto">
					<div className="mx-auto w-full max-w-3xl px-4 py-5 sm:px-8">
						{renderSection(active)}
					</div>
				</div>
			</div>
		</>
	);
};

SettingsPage.getLayout = getMeetLayout;

export default SettingsPage;
export const getServerSideProps = requireMeetSession;
