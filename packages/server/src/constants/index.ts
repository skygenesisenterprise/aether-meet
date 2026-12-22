import path from "node:path";

/**
 * General server configuration.
 *
 * This module deliberately has no dependency on Dockerode, SSH, Traefik or any
 * infrastructure administration client: ordinary Aether Meet responsibilities
 * must be able to boot in a standalone, private, enterprise or cloud
 * deployment without a container daemon. Legacy orchestration helpers own their
 * own clients (e.g. `utils/docker/client.ts`).
 */

export const IS_CLOUD = process.env.IS_CLOUD === "true";

/**
 * Legacy flavour hint. Kept for compatibility during the migration to the
 * capability model (issue #75 §12); it is never the sole basis for unlocking a
 * protected product.
 */
export const AETHER_MEET_FLAVOR = process.env.AETHER_MEET_FLAVOR;

/**
 * Product the instance was launched as (`self`, `cloud` or `console`).
 *
 * This is the launcher's explicit declaration and takes precedence over the
 * legacy `AETHER_MEET_FLAVOR` / `IS_CLOUD` hints. It is *not* an authorization: a
 * protected product still fails closed without a signed entitlement. It answers
 * "which surface was started", which is what the console/cloud UI needs even
 * when a persisted instance identity was minted for another product.
 */
export const AETHER_MEET_PRODUCT = process.env.AETHER_MEET_PRODUCT;

/**
 * Public key Aether Meet signs cloud/console entitlements with. Only the public half
 * ships here; the signing key is kept offline. Empty by default so a protected
 * product fails closed until a real key is configured.
 */
export const AETHER_MEET_ENTITLEMENT_PUBLIC_KEY =
	process.env.AETHER_MEET_ENTITLEMENT_PUBLIC_KEY ?? "";

/** Optional path to the entitlement public key, for file-based deployments. */
export const AETHER_MEET_ENTITLEMENT_PUBLIC_KEY_FILE =
	process.env.AETHER_MEET_ENTITLEMENT_PUBLIC_KEY_FILE;

/**
 * Development-only escape hatch for protected products (cloud/console).
 *
 * Local development must be able to boot a protected product without a real
 * Aether Meet-signed entitlement, which is only minted by Aether Meet's authority. It is
 * never a security downgrade: the check is ignored whenever NODE_ENV=production,
 * so a leaked environment variable can never unlock a protected product on a
 * real host. Opt in explicitly with AETHER_MEET_ALLOW_UNLICENSED_DEV=1.
 */
export const allowUnlicensedDevInstance = (): boolean =>
	process.env.NODE_ENV !== "production" &&
	["1", "true", "yes"].includes(
		(process.env.AETHER_MEET_ALLOW_UNLICENSED_DEV ?? "").toLowerCase(),
	);

/**
 * Legacy maintenance schedule constant, retained while the existing scheduled
 * jobs are migrated out of the server package.
 */
export const CLEANUP_CRON_JOB = "50 23 * * *";

// Body size limits for the OpenAPI catch-all route (pages/api/[...trpc].ts).
const parseByteSize = (envVar: string, fallback: number): number => {
	const raw = process.env[envVar];
	if (!raw) return fallback;
	const parsed = Number(raw);
	if (!Number.isInteger(parsed) || parsed <= 0) {
		console.warn(`Invalid ${envVar}="${raw}", using default ${fallback}`);
		return fallback;
	}
	return parsed;
};

export const OPENAPI_MAX_JSON_BODY_SIZE = parseByteSize(
	"OPENAPI_MAX_JSON_BODY_SIZE",
	10 * 1024 * 1024, // 10mb
);

export const OPENAPI_MAX_UPLOAD_SIZE = parseByteSize(
	"OPENAPI_MAX_UPLOAD_SIZE",
	1024 * 1024 * 1024, // 1gb
);

/**
 * Filesystem layout for the instance configuration tree. Only paths relevant
 * to Aether Meet's own configuration, certificates, identity and logs should
 * be used by new code; the remaining keys are retained for compatibility with
 * legacy modules still being migrated out of the server package.
 */
export const paths = (isServer = false) => {
	const BASE_PATH = isServer
		? "/etc/aether-meet"
		: process.env.AETHER_MEET_CONFIG_PATH ||
			(process.env.NODE_ENV === "production"
				? "/etc/aether-meet"
				: path.join(process.cwd(), ".docker"));
	const MAIN_TRAEFIK_PATH = `${BASE_PATH}/traefik`;
	const DYNAMIC_TRAEFIK_PATH = `${MAIN_TRAEFIK_PATH}/dynamic`;

	return {
		BASE_PATH,
		MAIN_TRAEFIK_PATH,
		DYNAMIC_TRAEFIK_PATH,
		LOGS_PATH: `${BASE_PATH}/logs`,
		APPLICATIONS_PATH: `${BASE_PATH}/applications`,
		COMPOSE_PATH: `${BASE_PATH}/compose`,
		SSH_PATH: `${BASE_PATH}/ssh`,
		CERTIFICATES_PATH: `${DYNAMIC_TRAEFIK_PATH}/certificates`,
		MONITORING_PATH: `${BASE_PATH}/monitoring`,
		IDENTITY_PATH: `${BASE_PATH}/identity`,
		ONION_PATH: `${BASE_PATH}/onion`,
		REGISTRY_PATH: `${BASE_PATH}/registry`,
		SCHEDULES_PATH: `${BASE_PATH}/schedules`,
		VOLUME_BACKUPS_PATH: `${BASE_PATH}/volume-backups`,
		VOLUME_BACKUP_LOCK_PATH: `${BASE_PATH}/volume-backup-lock`,
		PATCH_REPOS_PATH: `${BASE_PATH}/patch-repos`,
	};
};
