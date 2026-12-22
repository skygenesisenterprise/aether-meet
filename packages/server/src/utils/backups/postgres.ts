import type { BackupSchedule } from "@aether-meet/server/services/backup";
import {
	createDeploymentBackup,
	updateDeploymentStatus,
} from "@aether-meet/server/services/deployment";
import { findDestinationById } from "@aether-meet/server/services/destination";
import { findEnvironmentById } from "@aether-meet/server/services/environment";
import type { Postgres } from "@aether-meet/server/services/postgres";
import { findProjectById } from "@aether-meet/server/services/project";
import {execAsync} from "../process/execAsync";
import {execAsyncRemote} from "../process/remote";
import { redactBackupError } from "./redact";
import {
	getBackupCommand,
	getBackupTimestamp,
	getS3Credentials,
	normalizeS3Path,
} from "./utils";

import { sendNotificationEvent } from "@aether-meet/server/utils/notifications/dispatch";

export const runPostgresBackup = async (
	postgres: Postgres,
	backup: BackupSchedule,
) => {
	const { name, environmentId, appName } = postgres;
	const environment = await findEnvironmentById(environmentId);
	const project = await findProjectById(environment.projectId);

	const deployment = await createDeploymentBackup({
		backupId: backup.backupId,
		title: "Initializing Backup",
		description: "Initializing Backup",
	});
	const { prefix } = backup;
	const destination = await findDestinationById(backup.destinationId);
	const backupFileName = `${getBackupTimestamp()}.sql.gz`;
	const bucketDestination = `${appName}/${normalizeS3Path(prefix)}${backupFileName}`;
	try {
		const rcloneFlags = getS3Credentials(destination);
		const rcloneDestination = `:s3:${destination.bucket}/${bucketDestination}`;
		const backupCommand = getBackupCommand(
			backup,
			rcloneFlags,
			rcloneDestination,
			deployment.logPath,
		);
		if (postgres.serverId) {
			await execAsyncRemote(postgres.serverId, backupCommand);
		} else {
			await execAsync(backupCommand, {
				shell: "/bin/bash",
			});
		}

		await sendNotificationEvent({
			organizationId: project.organizationId,
			event: "legacy.backup.database",
			title: "legacy.backup.database" + " (" + "success" + ")",
			message: "Legacy notification event",
		});

		await updateDeploymentStatus(deployment.deploymentId, "done");
	} catch (error) {
		await sendNotificationEvent({
			organizationId: project.organizationId,
			event: "legacy.backup.database",
			title: "legacy.backup.database" + " (" + "error" + ")",
			message: "Legacy notification event",
			errorMessage: redactBackupError(error, destination),
		});

		await updateDeploymentStatus(deployment.deploymentId, "error");

		throw error;
	} finally {
	}
};
