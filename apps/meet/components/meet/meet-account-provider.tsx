import * as React from "react";
import { useRouter } from "next/router";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import { readActiveOrganizationId } from "@/lib/onboarding-activation";
import { api } from "@/utils/api";
import type { PresenceStatus } from "./meet-presence";

export interface MeetAccountUser {
	id: string;
	name: string;
	email: string;
	image: string | null;
}

export interface MeetOrganizationOption {
	id: string;
	name: string;
	slug: string | null;
	logo: string | null;
}

export type WorkLocation = "office" | "remote";

export interface MeetPresencePatch {
	status?: PresenceStatus;
	message?: string;
	expiresAt?: string | null;
	workLocation?: WorkLocation | null;
	showMessageWithPresence?: boolean;
}

interface MeetAccountContextValue {
	user: MeetAccountUser | null;
	isLoading: boolean;
	activeOrganizationId: string | null;
	organizations: MeetOrganizationOption[];
	organizationsLoading: boolean;
	organizationsError: boolean;
	refreshOrganizations: () => Promise<unknown>;
	switchOrganization: (organizationId: string) => Promise<void>;
	switchingOrganization: string | null;
	presence: PresenceStatus;
	presenceMessage: string;
	presenceExpiresAt: string | null;
	workLocation: WorkLocation | null;
	showMessageWithPresence: boolean;
	setPresence: (presence: PresenceStatus) => void;
	updatePresence: (patch: MeetPresencePatch) => void;
	notificationsPausedUntil: string | null;
	setNotificationsPausedUntil: (until: string | null) => void;
	signOut: () => Promise<void>;
	signingOut: boolean;
}

const MeetAccountContext =
	React.createContext<MeetAccountContextValue | null>(null);

export function useMeetAccount(): MeetAccountContextValue {
	const context = React.useContext(MeetAccountContext);
	if (!context) {
		throw new Error(
			"useMeetAccount must be used inside MeetAccountProvider",
		);
	}
	return context;
}

/**
 * Owns the session, organization list, presence, notification pause and
 * account actions of the application shell. All identity data comes from the
 * existing Better Auth / Aether Identity session and the existing
 * organization API; nothing is guessed from the email domain.
 *
 * Presence, status message, work location and notification pause are stored
 * in the account's personal preferences and read from this provider by every
 * Meet surface (header, conversations, teams).
 */
export function MeetAccountProvider({
	children,
}: {
	children: React.ReactNode;
}) {
	const router = useRouter();
	const utils = api.useUtils();
	const session = authClient.useSession();
	const sessionRefetch = session.refetch;
	const sessionUser = session.data?.user;
	const activeOrganizationId = readActiveOrganizationId(
		session.data?.session,
	);

	const user: MeetAccountUser | null = React.useMemo(() => {
		if (!sessionUser) return null;
		return {
			id: sessionUser.id,
			name: sessionUser.name?.trim() || sessionUser.email,
			email: sessionUser.email,
			image: sessionUser.image ?? null,
		};
	}, [sessionUser]);

	// The organization list is a real, protected endpoint: it returns only the
	// organizations the signed-in account is a member of.
	const organizationsQuery = api.organization.all.useQuery(undefined, {
		enabled: Boolean(user),
		retry: false,
	});

	const organizations = React.useMemo<MeetOrganizationOption[]>(
		() =>
			(organizationsQuery.data ?? []).map((organization) => ({
				id: organization.id,
				name: organization.name,
				slug: organization.slug ?? null,
				logo: organization.logo ?? null,
			})),
		[organizationsQuery.data],
	);

	const [switchingOrganization, setSwitchingOrganization] = React.useState<
		string | null
	>(null);
	const [signingOut, setSigningOut] = React.useState(false);
	const [presence, setPresenceState] =
		React.useState<PresenceStatus>("available");
	const [presenceMessage, setPresenceMessage] = React.useState("");
	const [presenceExpiresAt, setPresenceExpiresAt] = React.useState<
		string | null
	>(null);
	const [workLocation, setWorkLocation] = React.useState<WorkLocation | null>(
		null,
	);
	const [showMessageWithPresence, setShowMessageWithPresence] =
		React.useState(true);
	const [notificationsPausedUntil, setNotificationsPausedUntilState] =
		React.useState<string | null>(null);

	// Presence and notification pause live in the account's personal
	// preferences so they are shared across devices and organizations.
	const preferencesQuery = api.personalSettings.get.useQuery(undefined, {
		enabled: Boolean(user),
		retry: false,
	});
	const updatePreferences = api.personalSettings.update.useMutation({
		onSuccess: (data) => {
			utils.personalSettings.get.setData(undefined, data);
		},
	});
	const storedPresence = preferencesQuery.data?.presence;
	const storedPauseUntil = preferencesQuery.data?.notifications.pausedUntil;

	React.useEffect(() => {
		if (!storedPresence) return;
		setPresenceState(storedPresence.status);
		setPresenceMessage(storedPresence.message ?? "");
		setPresenceExpiresAt(storedPresence.expiresAt ?? null);
		setWorkLocation(storedPresence.workLocation ?? null);
		setShowMessageWithPresence(storedPresence.showMessageWithPresence ?? true);
	}, [
		storedPresence?.status,
		storedPresence?.message,
		storedPresence?.expiresAt,
		storedPresence?.workLocation,
		storedPresence?.showMessageWithPresence,
	]);

	React.useEffect(() => {
		if (storedPauseUntil !== undefined) {
			setNotificationsPausedUntilState(storedPauseUntil ?? null);
		}
	}, [storedPauseUntil]);

	const applyPresence = React.useCallback(
		(next: {
			status: PresenceStatus;
			message: string;
			expiresAt: string | null;
			workLocation: WorkLocation | null;
			showMessageWithPresence: boolean;
		}) => {
			const snapshot = {
				status: presence,
				message: presenceMessage,
				expiresAt: presenceExpiresAt,
				workLocation,
				showMessageWithPresence,
			};
			setPresenceState(next.status);
			setPresenceMessage(next.message);
			setPresenceExpiresAt(next.expiresAt);
			setWorkLocation(next.workLocation);
			setShowMessageWithPresence(next.showMessageWithPresence);
			updatePreferences.mutate(
				{
					presence: {
						status: next.status,
						message: next.message,
						expiresAt: next.expiresAt,
						workLocation: next.workLocation,
						showMessageWithPresence: next.showMessageWithPresence,
					},
				},
				{
					onError: (error) => {
						setPresenceState(snapshot.status);
						setPresenceMessage(snapshot.message);
						setPresenceExpiresAt(snapshot.expiresAt);
						setWorkLocation(snapshot.workLocation);
						setShowMessageWithPresence(snapshot.showMessageWithPresence);
						toast.error(
							error.message || "Could not update your presence.",
						);
						void utils.personalSettings.get.invalidate();
					},
				},
			);
		},
		[
			presence,
			presenceMessage,
			presenceExpiresAt,
			workLocation,
			showMessageWithPresence,
			updatePreferences,
			utils.personalSettings.get,
		],
	);

	const updatePresence = React.useCallback(
		(patch: MeetPresencePatch) => {
			applyPresence({
				status: patch.status ?? presence,
				message:
					patch.message !== undefined
						? patch.message.trim().slice(0, 280)
						: presenceMessage,
				expiresAt:
					patch.expiresAt !== undefined ? patch.expiresAt : presenceExpiresAt,
				workLocation:
					patch.workLocation !== undefined
						? patch.workLocation
						: workLocation,
				showMessageWithPresence:
					patch.showMessageWithPresence !== undefined
						? patch.showMessageWithPresence
						: showMessageWithPresence,
			});
		},
		[
			applyPresence,
			presence,
			presenceMessage,
			presenceExpiresAt,
			workLocation,
			showMessageWithPresence,
		],
	);

	const setPresence = React.useCallback(
		(status: PresenceStatus) => {
			updatePresence({ status, expiresAt: null });
		},
		[updatePresence],
	);

	const setNotificationsPausedUntil = React.useCallback(
		(until: string | null) => {
			const snapshot = notificationsPausedUntil;
			setNotificationsPausedUntilState(until);
			updatePreferences.mutate(
				{ notifications: { pausedUntil: until } },
				{
					onError: (error) => {
						setNotificationsPausedUntilState(snapshot);
						toast.error(
							error.message || "Could not update notification pause.",
						);
						void utils.personalSettings.get.invalidate();
					},
				},
			);
		},
		[notificationsPausedUntil, updatePreferences, utils.personalSettings.get],
	);

	// Automatic reset when the status message duration expires.
	React.useEffect(() => {
		if (!presenceExpiresAt) return;
		const expiresAtMs = new Date(presenceExpiresAt).getTime();
		if (Number.isNaN(expiresAtMs)) return;
		const remaining = expiresAtMs - Date.now();
		if (remaining <= 0) {
			applyPresence({
				status: "available",
				message: "",
				expiresAt: null,
				workLocation,
				showMessageWithPresence,
			});
			return;
		}
		const timer = window.setTimeout(() => {
			applyPresence({
				status: "available",
				message: "",
				expiresAt: null,
				workLocation,
				showMessageWithPresence,
			});
		}, remaining);
		return () => window.clearTimeout(timer);
	}, [presenceExpiresAt, applyPresence, workLocation, showMessageWithPresence]);

	// Automatic resume when the notification pause expires.
	React.useEffect(() => {
		if (!notificationsPausedUntil) return;
		const untilMs = new Date(notificationsPausedUntil).getTime();
		if (Number.isNaN(untilMs)) return;
		const remaining = untilMs - Date.now();
		if (remaining <= 0) {
			setNotificationsPausedUntil(null);
			return;
		}
		const timer = window.setTimeout(() => {
			setNotificationsPausedUntil(null);
		}, remaining);
		return () => window.clearTimeout(timer);
	}, [notificationsPausedUntil, setNotificationsPausedUntil]);

	const switchOrganization = React.useCallback(
		async (organizationId: string) => {
			setSwitchingOrganization(organizationId);
			try {
				const { error } = await authClient.organization.setActive({
					organizationId,
				});
				if (error) {
					toast.error(error.message ?? "Could not switch organization.");
					return;
				}
				await sessionRefetch();
				// Drop cached data that belongs to the previous organization context.
				await utils.invalidate();
				toast.success("Organization switched");
			} catch {
				toast.error("Could not switch organization.");
			} finally {
				setSwitchingOrganization(null);
			}
		},
		[sessionRefetch, utils],
	);

	const signOut = React.useCallback(async () => {
		setSigningOut(true);
		try {
			await authClient.signOut();
			window.location.assign("/login");
		} catch {
			toast.error("Could not sign out. Try again.");
			setSigningOut(false);
		}
	}, []);

	// The server guard already protects every /meet page. This client check
	// covers a session that expires while the shell is mounted.
	React.useEffect(() => {
		if (!session.isPending && !session.data?.user) {
			void router.replace("/login");
		}
	}, [router, session.data?.user, session.isPending]);

	const refreshOrganizations = React.useCallback(
		() => organizationsQuery.refetch(),
		[organizationsQuery],
	);

	const value = React.useMemo<MeetAccountContextValue>(
		() => ({
			user,
			isLoading: session.isPending,
			activeOrganizationId,
			organizations,
			organizationsLoading: organizationsQuery.isLoading,
			organizationsError: organizationsQuery.isError,
			refreshOrganizations,
			switchOrganization,
			switchingOrganization,
			presence,
			presenceMessage,
			presenceExpiresAt,
			workLocation,
			showMessageWithPresence,
			setPresence,
			updatePresence,
			notificationsPausedUntil,
			setNotificationsPausedUntil,
			signOut,
			signingOut,
		}),
		[
			user,
			session.isPending,
			activeOrganizationId,
			organizations,
			organizationsQuery.isLoading,
			organizationsQuery.isError,
			refreshOrganizations,
			switchOrganization,
			switchingOrganization,
			presence,
			presenceMessage,
			presenceExpiresAt,
			workLocation,
			showMessageWithPresence,
			setPresence,
			updatePresence,
			notificationsPausedUntil,
			setNotificationsPausedUntil,
			signOut,
			signingOut,
		],
	);

	return (
		<MeetAccountContext.Provider value={value}>
			{children}
		</MeetAccountContext.Provider>
	);
}
