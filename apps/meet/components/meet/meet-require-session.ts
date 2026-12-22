import { validateRequest } from "@aether-meet/server/lib/auth";
import type {
	GetServerSidePropsContext,
	GetServerSidePropsResult,
} from "next";

/**
 * Server-only guard for /meet pages: an anonymous visitor is sent to the
 * existing sign-in page. Organization creation is deliberately not forced
 * here; the shell displays an explicit "No workspace" state instead.
 *
 * Kept apart from the client layout module so Next.js strips the server
 * imports (database, bcrypt) from the browser bundle.
 */
export async function requireMeetSession(
	context: GetServerSidePropsContext,
): Promise<GetServerSidePropsResult<Record<string, never>>> {
	let hasUser = false;
	try {
		const { user } = await validateRequest(context.req);
		hasUser = Boolean(user);
	} catch {
		hasUser = false;
	}

	if (!hasUser) {
		return {
			redirect: {
				permanent: false,
				destination: "/login",
			},
		};
	}

	return { props: {} };
}
