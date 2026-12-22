import type { BackupSchedule } from "@aether-meet/server/services/backup";
import {
	createDeploymentBackup,
	updateDeploymentStatus,
} from "@aether-meet/server/services/deployment";
import { findDestinationById } from "@aether-meet/server/services/destination";
import { findEnvironmentById } from "@aether-meet/server/services/environment";
import type { Mariadb } from "@aether-meet/server/services/mariadb";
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

export const runMariadbBackup = async (
	mariadb: Mariadb,
	backup: BackupSchedule,
) => {
	const { environmentId, name, appName } = mariadb;
	const environment = await findEnvironmentById(environmentId);
	const project = await findProjectById(environment.projectId);
	const { prefix } = backup;
	const destination = await findDestinationById(backup.destinationId);
	const backupFileName = `${getBackupTimestamp()}.sql.gz`;
	const bucketDestination = `${appName}/${normalizeS3Path(prefix)}${backupFileName}`;
	const deployment = await createDeploymentBackup({
		backupId: backup.backupId,
		title: "MariaDB Backup",
		description: "MariaDB Backup",
	});
	try {
		const rcloneFlags = getS3Credentials(destination);
		const rcloneDestination = `:s3:${destination.bucket}/${bucketDestination}`;
		const backupCommand = getBackupCommand(
			backup,
			rcloneFlags,
			rcloneDestination,
			deployment.logPath,
		);
		if (mariadb.serverId) {
			await execAsyncRemote(mariadb.serverId, backupCommand);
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
		console.error(redactBackupError(error, destination));
		await sendNotificationEvent({
			organizationId: project.organizationId,
			event: "legacy.backup.database",
			title: "legacy.backup.database" + " (" + "error" + ")",
			message: "Legacy notification event",
			errorMessage: redactBackupError(error, destination),
		});
		await updateDeploymentStatus(deployment.deploymentId, "error");
		throw error;
	}
};
