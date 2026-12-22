import fs from "node:fs";
import Docker from "dockerode";

/**
 * Docker client for the legacy hosting/orchestration modules only.
 *
 * Aether Meet's ordinary responsibilities (authentication, organisations,
 * messaging, meetings, notifications, object storage) never touch this module.
 * Client creation is lazy so importing server configuration never probes a
 * Docker socket and never requires `dockerode` at runtime until a legacy
 * container operation is actually invoked.
 */

export const AETHER_MEET_DOCKER_API_VERSION =
	process.env.AETHER_MEET_DOCKER_API_VERSION;
export const AETHER_MEET_DOCKER_HOST = process.env.AETHER_MEET_DOCKER_HOST;
export const AETHER_MEET_DOCKER_PORT = process.env.AETHER_MEET_DOCKER_PORT
	? Number(process.env.AETHER_MEET_DOCKER_PORT)
	: undefined;

type DockerSocketCandidate = {
	label: string;
	path: string;
};

const getDockerConfig = (): Docker => {
	const versionOption = AETHER_MEET_DOCKER_API_VERSION
		? { version: AETHER_MEET_DOCKER_API_VERSION }
		: {};

	if (AETHER_MEET_DOCKER_HOST) {
		console.info(
			`Using remote Docker host: ${AETHER_MEET_DOCKER_HOST}${AETHER_MEET_DOCKER_PORT ? `:${AETHER_MEET_DOCKER_PORT}` : ""}`,
		);
		return new Docker({
			host: AETHER_MEET_DOCKER_HOST,
			...(AETHER_MEET_DOCKER_PORT && { port: AETHER_MEET_DOCKER_PORT }),
			...versionOption,
		});
	}

	const dockerSocketCandidates: DockerSocketCandidate[] = [];

	if (process.env.DOCKER_HOST) {
		dockerSocketCandidates.push({
			label: "DOCKER_HOST environment variable",
			path: process.env.DOCKER_HOST.replace("unix://", ""),
		});
	}

	if (process.env.HOME) {
		dockerSocketCandidates.push({
			label: "Rancher Desktop socket",
			path: `${process.env.HOME}/.rd/docker.sock`,
		});
	}

	dockerSocketCandidates.push({
		label: "Standard Docker socket",
		path: "/var/run/docker.sock",
	});

	for (const candidate of dockerSocketCandidates) {
		try {
			if (candidate.path && fs.existsSync(candidate.path)) {
				console.info(
					`Using Docker socket (${candidate.label}): ${candidate.path}`,
				);
				return new Docker({
					socketPath: candidate.path,
					...versionOption,
				});
			}
		} catch (e) {
			console.info(
				`Docker socket initialization failed for ${candidate.label} (${candidate.path}): ${e instanceof Error ? e.message : "Unknown error"}`,
			);
		}
	}

	console.info(
		"Using default Docker configuration. You can set the DOCKER_HOST environment variable to specify a custom Docker socket path.",
	);
	return new Docker({ ...versionOption });
};

const globalForDocker = globalThis as unknown as {
	dockerClient?: Docker;
};

export const getDocker = (): Docker => {
	if (!globalForDocker.dockerClient) {
		globalForDocker.dockerClient = getDockerConfig();
	}
	return globalForDocker.dockerClient;
};

/**
 * Lazy proxy preserving the `docker` export contract for legacy consumers
 * without constructing a Docker client at import time.
 */
export const docker: Docker = new Proxy({} as Docker, {
	get(_target, property, receiver) {
		return Reflect.get(getDocker(), property, receiver);
	},
});
