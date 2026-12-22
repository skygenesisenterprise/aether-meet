# Aether Meet server foundation

This package is the communication/collaboration backend foundation. It preserves
the generic technical base (PostgreSQL + Drizzle, Better Auth sessions/accounts/
organizations/members/invitations/custom roles/API keys/SSO/OAuth 2.0/OIDC/LDAP/
SAML/SCIM/MFA/WebAuthn, tRPC-compatible RBAC, optional Redis, TTL cache, rate
limiting, Pino logging with secret redaction, generic notifications, S3-compatible
object storage, Prometheus/Grafana observability, audit logging, migrations) while
decoupling it from the inherited hosting/deployment platform.

## Decoupled generic primitives

| Module | Purpose |
| --- | --- |
| `src/constants/index.ts` | Deployment/entitlement flags and config paths; no `dockerode` import |
| `src/utils/cache/ttl.ts` | Generic in-memory TTL cache (shared by Redis cache and legacy disk-usage cache) |
| `src/utils/docker/client.ts` | Lazy `dockerode` loader isolating legacy orchestration |
| `src/utils/process/execAsync.ts` | Generic local child-process helpers |
| `src/utils/process/remote.ts` | Isolated SSH remote command/file execution |
| `src/lib/auth-secret.ts` | App secret with fail-closed production check |
| `src/lib/auth.ts` | Better Auth instance without HubSpot/ngrok/IP-lookup coupling |
| `src/lib/access-control.ts` | Generic organization/foundation statements and static roles |
| `src/services/permission.ts` | Membership-scoped RBAC with custom-role sanitization |
| `src/utils/notifications/dispatch.ts` | Channel-agnostic, event-driven notification distribution |
| `src/services/object-storage.ts` | S3-compatible provider/bucket management without remote CLI execution |
| `src/services/observability/types.ts` | Generic org/service metric labels and health/availability kinds |

## Decisions requiring human input (commercial / license)

1. **Entitlements & product tiers.** `AETHER_MEET_PRODUCT`,
   `AETHER_MEET_ENTITLEMENT_PUBLIC_KEY`, `AETHER_MEET_FLAVOR` and `IS_CLOUD`
   are retained as configuration only. Decide which commercial tiers
   (standalone / private / enterprise / cloud / Sky Genesis installation) are
   offered, who signs entitlements, and whether any capability is gated.
2. **Aether Identity rollout.** `user.issuer` and `user.subject` are prepared as
   nullable columns with a unique `(issuer, subject)` index. Decide the issuer
   value(s), whether existing local accounts must be backfilled, and whether
   Better Auth remains the long-term session authority or is delegated to
   Aether Identity.
3. **Billing / telemetry retirement.** Stripe customer/subscription columns,
   `serversQuantity`, hosting offer flags, and HubSpot tracking were removed
   from `packages/server`. Confirm commercial terms for removing billing and
   marketing attribution from this package (legacy external Stripe webhook code
   in `apps/meet` still imports three presentational email templates).
4. **License/attribution boundaries.** Preserve all existing licenses and
   attributions; confirm which proprietary modules (`services/proprietary/*`)
   remain in the open-source distribution versus a commercial edition.
5. **Destructive schema cleanup.** Dropping retired hosting columns/tables is
   deliberately deferred to an explicit, human-approved migration.

## Required database migration (non-destructive first)

- Add `user.issuer text`, `user.subject text`, index `user_issuer_idx`,
  unique index `user_issuer_subject_idx` (nullable, safe to add online).
- Add `notification.enabled boolean NOT NULL DEFAULT true` and
  `notification.events jsonb NOT NULL DEFAULT '[]'::jsonb`.
- Do **not** automatically drop legacy columns; plan a separate reviewed
  migration for `user` (`isRegistered`, `expirationDate`, `createdAt2`,
  `enablePaidFeatures`, `stripeCustomerId`, `stripeSubscriptionId`,
  `serversQuantity`, `sendInvoiceNotifications`, `isEnterpriseCloud`,
  `bookmarkedTemplates`, `onboardingCompletedAt`), `member` (hosting
  `can*` / `accessed*` columns), and `notification` (the eight legacy event
  booleans) after the legacy dashboard is retired.

## Residual coupling / next phase

All remaining hosting service clusters in `packages/server/src/services`,
`src/utils/backups`, `src/utils/builders`, `src/utils/traefik`, `src/db/schema`
and `src/index.ts` are still imported by the legacy `apps/meet` dashboard.
Removing them requires removing or rewriting that dashboard in a coordinated
phase; doing so now would break compilation of ~100 external hosting files.
