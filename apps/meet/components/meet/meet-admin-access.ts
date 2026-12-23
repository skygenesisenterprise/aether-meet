import { api } from "@/utils/api";
import { useMeetAccount } from "./meet-account-provider";

/**
 * Real, server-backed access check to the Admin center for the active
 * organization. The server still enforces every administrative procedure.
 */
export function useMeetAdminAccess() {
	const { activeOrganizationId } = useMeetAccount();
	const enabled = Boolean(activeOrganizationId);
	const userQuery = api.user.get.useQuery(undefined, {
		enabled,
		retry: false,
	});
	const permissionsQuery = api.user.getPermissions.useQuery(undefined, {
		enabled,
		retry: false,
	});

	const role = userQuery.data?.role ?? null;
	const permissions = permissionsQuery.data;
	const canAdmin =
		enabled &&
		(role === "owner" ||
			role === "admin" ||
			Boolean(
				permissions?.member?.read ||
					permissions?.member?.update ||
					permissions?.auditLog?.read ||
					permissions?.api?.read,
			));

	return {
		activeOrganizationId,
		canAdmin,
		isLoading: enabled && (userQuery.isLoading || permissionsQuery.isLoading),
	};
}
