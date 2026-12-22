-- Aether Meet: remove the inherited PaaS / Notploy schema.
-- Adds Aether Identity bindings and generic notification fields,
-- then drops hosting, deployment, billing and marketing columns/tables.
-- This migration is destructive for the listed legacy objects only.--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "issuer" text;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "subject" text;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "user_issuer_idx" ON "user" USING btree ("issuer");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "user_issuer_subject_idx" ON "user" USING btree ("issuer","subject");--> statement-breakpoint
ALTER TABLE "user" DROP COLUMN IF EXISTS "createdAt";--> statement-breakpoint
ALTER TABLE "user" DROP COLUMN IF EXISTS "isRegistered";--> statement-breakpoint
ALTER TABLE "user" DROP COLUMN IF EXISTS "expirationDate";--> statement-breakpoint
ALTER TABLE "user" DROP COLUMN IF EXISTS "enablePaidFeatures";--> statement-breakpoint
ALTER TABLE "user" DROP COLUMN IF EXISTS "stripeCustomerId";--> statement-breakpoint
ALTER TABLE "user" DROP COLUMN IF EXISTS "stripeSubscriptionId";--> statement-breakpoint
ALTER TABLE "user" DROP COLUMN IF EXISTS "serversQuantity";--> statement-breakpoint
ALTER TABLE "user" DROP COLUMN IF EXISTS "sendInvoiceNotifications";--> statement-breakpoint
ALTER TABLE "user" DROP COLUMN IF EXISTS "isEnterpriseCloud";--> statement-breakpoint
ALTER TABLE "user" DROP COLUMN IF EXISTS "bookmarkedTemplates";--> statement-breakpoint
ALTER TABLE "user" DROP COLUMN IF EXISTS "enableLogRotation";--> statement-breakpoint
ALTER TABLE "user" DROP COLUMN IF EXISTS "onboardingCompletedAt";--> statement-breakpoint
ALTER TABLE "notification" ADD COLUMN IF NOT EXISTS "enabled" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "notification" ADD COLUMN IF NOT EXISTS "events" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "notification" DROP COLUMN IF EXISTS "aether-meetBackup";--> statement-breakpoint
ALTER TABLE "notification" DROP COLUMN IF EXISTS "aether-meetRestart";--> statement-breakpoint
ALTER TABLE "notification" DROP COLUMN IF EXISTS "appBuildError";--> statement-breakpoint
ALTER TABLE "notification" DROP COLUMN IF EXISTS "appDeploy";--> statement-breakpoint
ALTER TABLE "notification" DROP COLUMN IF EXISTS "databaseBackup";--> statement-breakpoint
ALTER TABLE "notification" DROP COLUMN IF EXISTS "dockerCleanup";--> statement-breakpoint
ALTER TABLE "notification" DROP COLUMN IF EXISTS "serverThreshold";--> statement-breakpoint
ALTER TABLE "notification" DROP COLUMN IF EXISTS "volumeBackup";--> statement-breakpoint
ALTER TABLE "webServerSettings" DROP COLUMN IF EXISTS "serverIp";--> statement-breakpoint
ALTER TABLE "webServerSettings" DROP COLUMN IF EXISTS "certificateType";--> statement-breakpoint
ALTER TABLE "webServerSettings" DROP COLUMN IF EXISTS "tlsPlan";--> statement-breakpoint
ALTER TABLE "webServerSettings" DROP COLUMN IF EXISTS "https";--> statement-breakpoint
ALTER TABLE "webServerSettings" DROP COLUMN IF EXISTS "host";--> statement-breakpoint
ALTER TABLE "webServerSettings" DROP COLUMN IF EXISTS "customCertResolver";--> statement-breakpoint
ALTER TABLE "webServerSettings" DROP COLUMN IF EXISTS "letsEncryptEmail";--> statement-breakpoint
ALTER TABLE "webServerSettings" DROP COLUMN IF EXISTS "sshPrivateKey";--> statement-breakpoint
ALTER TABLE "webServerSettings" DROP COLUMN IF EXISTS "enableDockerCleanup";--> statement-breakpoint
ALTER TABLE "webServerSettings" DROP COLUMN IF EXISTS "logCleanupCron";--> statement-breakpoint
ALTER TABLE "webServerSettings" DROP COLUMN IF EXISTS "metricsConfig";--> statement-breakpoint
ALTER TABLE "webServerSettings" DROP COLUMN IF EXISTS "remoteServersOnly";--> statement-breakpoint
ALTER TABLE "webServerSettings" DROP COLUMN IF EXISTS "buildsConcurrency";--> statement-breakpoint
ALTER TABLE "webServerSettings" DROP COLUMN IF EXISTS "cleanupCacheApplications";--> statement-breakpoint
ALTER TABLE "webServerSettings" DROP COLUMN IF EXISTS "cleanupCacheOnPreviews";--> statement-breakpoint
ALTER TABLE "webServerSettings" DROP COLUMN IF EXISTS "cleanupCacheOnCompose";--> statement-breakpoint
ALTER TABLE "member" DROP COLUMN IF EXISTS "accesedProjects";--> statement-breakpoint
ALTER TABLE "member" DROP COLUMN IF EXISTS "accesedServices";--> statement-breakpoint
ALTER TABLE "member" DROP COLUMN IF EXISTS "accessedEnvironments";--> statement-breakpoint
ALTER TABLE "member" DROP COLUMN IF EXISTS "accessedGitProviders";--> statement-breakpoint
ALTER TABLE "member" DROP COLUMN IF EXISTS "accessedServers";--> statement-breakpoint
ALTER TABLE "member" DROP COLUMN IF EXISTS "canAccessToAPI";--> statement-breakpoint
ALTER TABLE "member" DROP COLUMN IF EXISTS "canAccessToDocker";--> statement-breakpoint
ALTER TABLE "member" DROP COLUMN IF EXISTS "canAccessToGitProviders";--> statement-breakpoint
ALTER TABLE "member" DROP COLUMN IF EXISTS "canAccessToSSHKeys";--> statement-breakpoint
ALTER TABLE "member" DROP COLUMN IF EXISTS "canAccessToTraefikFiles";--> statement-breakpoint
ALTER TABLE "member" DROP COLUMN IF EXISTS "canCreateEnvironments";--> statement-breakpoint
ALTER TABLE "member" DROP COLUMN IF EXISTS "canCreateProjects";--> statement-breakpoint
ALTER TABLE "member" DROP COLUMN IF EXISTS "canCreateServices";--> statement-breakpoint
ALTER TABLE "member" DROP COLUMN IF EXISTS "canDeleteEnvironments";--> statement-breakpoint
ALTER TABLE "member" DROP COLUMN IF EXISTS "canDeleteProjects";--> statement-breakpoint
ALTER TABLE "member" DROP COLUMN IF EXISTS "canDeleteServices";--> statement-breakpoint
DROP TABLE IF EXISTS "admin" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "ai" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "application" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "auth" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "backup" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "bitbucket" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "certificate" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "cicd_deployment" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "cloud_domain" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "communityContributions" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "communityEvents" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "communityReleases" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "communityRepositories" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "communitySources" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "compose" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "deployment" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "destination" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "dns_provider" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "dns_record" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "dns_zone" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "domain" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "environment" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "forward_auth_settings" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "git_provider" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "gitea" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "github" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "github_webhook_delivery" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "gitlab" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "libsql" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "mariadb" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "mongo" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "mount" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "mysql" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "network" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "network_peer" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "network_provider" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "onionService" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "operational_event" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "patch" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "port" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "postgres" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "preview_deployments" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "project" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "project_tag" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "redirect" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "redis" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "registry" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "rollback" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "schedule" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "security" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "server" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "session_temp" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "ssh-key" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "tag" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "trafficAudienceAggregates" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "trafficAudienceEvents" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "trafficAudienceSessions" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "trafficHttpAggregates" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "trafficHttpRoutes" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "trafficSources" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "user_temp" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "vault_provider" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "vault_secret" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "volume_backup" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "webProperties" CASCADE;--> statement-breakpoint
DROP TYPE IF EXISTS "DnsProviderType" CASCADE;--> statement-breakpoint
DROP TYPE IF EXISTS "NetworkProviderType" CASCADE;--> statement-breakpoint
DROP TYPE IF EXISTS "RegistryAuthMethod" CASCADE;--> statement-breakpoint
DROP TYPE IF EXISTS "RegistryCredentialSource" CASCADE;--> statement-breakpoint
DROP TYPE IF EXISTS "RegistryProviderType" CASCADE;--> statement-breakpoint
DROP TYPE IF EXISTS "VaultProviderType" CASCADE;--> statement-breakpoint
DROP TYPE IF EXISTS "backupType" CASCADE;--> statement-breakpoint
DROP TYPE IF EXISTS "cicdProvider" CASCADE;--> statement-breakpoint
DROP TYPE IF EXISTS "cloudDomainStatus" CASCADE;--> statement-breakpoint
DROP TYPE IF EXISTS "communityContributionKind" CASCADE;--> statement-breakpoint
DROP TYPE IF EXISTS "communityEventType" CASCADE;--> statement-breakpoint
DROP TYPE IF EXISTS "communitySourceStatus" CASCADE;--> statement-breakpoint
DROP TYPE IF EXISTS "composeType" CASCADE;--> statement-breakpoint
DROP TYPE IF EXISTS "dnsRecordType" CASCADE;--> statement-breakpoint
DROP TYPE IF EXISTS "domainType" CASCADE;--> statement-breakpoint
DROP TYPE IF EXISTS "gitProviderType" CASCADE;--> statement-breakpoint
DROP TYPE IF EXISTS "networkDriver" CASCADE;--> statement-breakpoint
DROP TYPE IF EXISTS "onionServiceStatus" CASCADE;--> statement-breakpoint
DROP TYPE IF EXISTS "operationalEventCategory" CASCADE;--> statement-breakpoint
DROP TYPE IF EXISTS "operationalEventSeverity" CASCADE;--> statement-breakpoint
DROP TYPE IF EXISTS "patchType" CASCADE;--> statement-breakpoint
DROP TYPE IF EXISTS "publishModeType" CASCADE;--> statement-breakpoint
DROP TYPE IF EXISTS "scheduleType" CASCADE;--> statement-breakpoint
DROP TYPE IF EXISTS "serverStatus" CASCADE;--> statement-breakpoint
DROP TYPE IF EXISTS "serverType" CASCADE;--> statement-breakpoint
DROP TYPE IF EXISTS "shellType" CASCADE;--> statement-breakpoint
DROP TYPE IF EXISTS "sourceTypeCompose" CASCADE;--> statement-breakpoint
DROP TYPE IF EXISTS "sqldNode" CASCADE;--> statement-breakpoint
DROP TYPE IF EXISTS "trafficDeviceType" CASCADE;--> statement-breakpoint
DROP TYPE IF EXISTS "trafficSourceStatus" CASCADE;--> statement-breakpoint
DROP TYPE IF EXISTS "trafficSourceType" CASCADE;--> statement-breakpoint
DROP TYPE IF EXISTS "trafficStatusClass" CASCADE;--> statement-breakpoint
DROP TYPE IF EXISTS "triggerType" CASCADE;--> statement-breakpoint
DROP TYPE IF EXISTS "RegistryType" CASCADE;--> statement-breakpoint
DROP TYPE IF EXISTS "applicationStatus" CASCADE;--> statement-breakpoint
DROP TYPE IF EXISTS "buildType" CASCADE;--> statement-breakpoint
DROP TYPE IF EXISTS "certificateType" CASCADE;--> statement-breakpoint
DROP TYPE IF EXISTS "databaseType" CASCADE;--> statement-breakpoint
DROP TYPE IF EXISTS "deploymentStatus" CASCADE;--> statement-breakpoint
DROP TYPE IF EXISTS "mountType" CASCADE;--> statement-breakpoint
DROP TYPE IF EXISTS "protocolType" CASCADE;--> statement-breakpoint
DROP TYPE IF EXISTS "serviceType" CASCADE;--> statement-breakpoint
DROP TYPE IF EXISTS "sourceType" CASCADE;
