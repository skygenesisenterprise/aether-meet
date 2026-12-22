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
	setPresence: (presence: PresenceStatus) => void;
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
 * Owns the session, organization list, presence preference and account
 * actions of the application shell. All identity data comes from the existing
 * Better Auth session and the existing organization API; nothing is guessed
 * from the email domain.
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
			})),
		[organizationsQuery.data],
	);

	const [switchingOrganization, setSwitchingOrganization] = React.useState<
		string | null
	>(null);
	const [signingOut, setSigningOut] = React.useState(false);
	const [presence, setPresence] = React.useState<PresenceStatus>("available");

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
			setPresence,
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
