<div align="center">

<h1>Aether Meet</h1>

<p><strong>The open-source, self-hostable platform for team communication and collaboration.</strong></p>

<p>Meetings, calls, conversations, contacts, teams, files and calendar in one workspace — backed by a complete identity, organization and permissions API.</p>

<p>
  <a href="https://meet.skygenesisenterprise.com">Applications</a> ·
  <a href="https://learn.skygenesisenterprise.com">Documentation</a> ·
  <a href="https://status.skygenesisenterprise.com.com">Status</a> ·
  <a href="https://discord.gg/GUkDugVh34">Discord</a> ·
  <a href="https://github.com/skygenesisenterprise/aether-meet/issues">Issues</a>
</p>

<p>
  <a href="LICENSE"><img alt="License: Apache 2.0" src="https://img.shields.io/badge/license-Apache--2.0-4c9aff"></a>
  <a href="https://nodejs.org"><img alt="Node.js 24" src="https://img.shields.io/badge/Node.js-24-339933?logo=nodedotjs&logoColor=white"></a>
  <a href="https://pnpm.io"><img alt="pnpm 12" src="https://img.shields.io/badge/pnpm-12-F69220?logo=pnpm&logoColor=white"></a>
  <a href="https://www.typescriptlang.org"><img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white"></a>
  <a href="https://nextjs.org"><img alt="Next.js 16" src="https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white"></a>
  <a href="https://discord.gg/GUkDugVh34"><img alt="Discord" src="https://img.shields.io/badge/Discord-join-5865F2?logo=discord&logoColor=white"></a>
</p>

</div>

---

Aether Meet is an open-source, self-hostable communication and collaboration
platform maintained by [Sky Genesis Enterprise](https://skygenesisenterprise.com).
It gives teams one workspace for meetings, calls, conversations, contacts,
teams and channels, files, calendar, activity and search, together with the
identity, organization and administration features a real company needs.

Run it on your own infrastructure with Docker Compose, keep your data in your
PostgreSQL, Redis and S3-compatible storage, and connect it to the identity
providers you already use. The web dashboard and the API share one image and one
codebase, so a deployment stays small and consistent.

## ✨ Highlights

- **One image, role-based runtime.** The `client` and `api` roles use the same
  `aether-meet` image. `AETHER_MEET_ROLE` selects the role at startup:
  `client`, `api`, `migrate` or `healthcheck`.
- **Your infrastructure, your data.** Aether Meet runs on your PostgreSQL, your
  Redis and your S3-compatible object storage. No third-party service is
  required unless you enable it.
- **Complete authentication.** Email/password, sessions, TOTP two-factor,
  WebAuthn security keys and backup codes, OAuth 2.0 / OpenID Connect, LDAP /
  Active Directory, SAML, SCIM provisioning and API keys through Better Auth.
- **Organizations and RBAC.** Every resource belongs to an organization.
  Static roles (`owner`, `admin`, `member`) and organization-scoped custom
  roles are enforced by a central permission layer.
- **Aether Identity ready.** `user.issuer` and `user.subject` store an external
  identity binding without replacing the local user, session or permissions.
- **Generic notifications.** Events are delivered to configurable channels:
  Slack, Telegram, Discord, SMTP email, Resend, Gotify, Ntfy, Mattermost,
  Pushover, Lark, Microsoft Teams or a custom webhook.
- **S3-compatible object storage.** S3, Cloudflare R2, Scaleway, Wasabi,
  DigitalOcean, Backblaze, OVH, Linode, Storj, IDrive, MinIO, RustFS, Ceph,
  SeaweedFS, Garage, generic S3-compatible endpoints and Aether Meet's internal
  provider.
- **Secure by default.** Sessions are signed with a mandatory secret in
  production, secrets are encrypted at rest, logs redact token and secret-shaped
  values, and strict HTTP security headers are enabled.
- **Self-hosted and cloud editions.** `self` and `cloud` are runtime editions
  selected with the Makefile. They share the same image, services and schema.
- **Clean migration baseline.** `apps/meet/drizzle` contains one minimal SQL
  schema for the API: 32 tables and 3 enum types, with no inherited PaaS or
  hosting tables.
- **Open source and extensible.** Apache-2.0, a single pnpm workspace, typed
  tRPC/OpenAPI API and a reusable React design system.

## 📦 What's inside

| Product | What it does | Where |
| --- | --- | --- |
| **Application** | Next.js dashboard, Node API server (tRPC/OpenAPI, Better Auth, migrations), authentication and onboarding pages | [`apps/meet`](apps/meet) |
| **Server foundation** | Domain services, Drizzle schema, auth, organizations, RBAC, notifications, object storage, SSO/SCIM, audit and settings | [`packages/server`](packages/server) |
| **API bridge** | tRPC ↔ OpenAPI adapter | [`packages/trpc-openapi`](packages/trpc-openapi) |
| **Design system** | Accessible React components and Tailwind CSS v4 theme (`@aether-meet/react`) | [`packages/react`](packages/react) |
| **Status product** | Independent status page engine: state computation, persistence, API and notification outbox | [`packages/status`](packages/status) |
| **Database** | Minimal Drizzle SQL baseline and migration metadata | [`apps/meet/drizzle`](apps/meet/drizzle) |

## 🧱 Project support structure

Aether Meet is organized as **support layers**. Each layer has one job and
depends only on the layer beneath it.

```mermaid
flowchart TB
  subgraph Interfaces["Interfaces"]
    APP["Dashboard & API<br/>apps/meet"]
    DS["Design system<br/>packages/react"]
  end

  subgraph Domain["Platform domain"]
    SERVER["packages/server"]
    TRPC["packages/trpc-openapi"]
    STATUS["packages/status"]
  end

  subgraph Runtime["Runtime support"]
    PG[("PostgreSQL")]
    REDIS[("Redis")]
    S3["S3-compatible storage"]
    IDP["OAuth · LDAP · SAML · SCIM"]
    SMTP["SMTP / notification channels"]
  end

  APP --> SERVER
  APP --> TRPC
  APP --> DS
  APP --> PG
  APP --> REDIS
  SERVER --> PG
  SERVER --> S3
  SERVER --> IDP
  SERVER --> SMTP
  STATUS --> PG
```

| Layer | Location | Owns | Depends on |
| --- | --- | --- | --- |
| **Interfaces** | `apps/meet`, `packages/react` | Next.js pages, HTTP/tRPC/OpenAPI routes, auth UI, design system | Platform domain, React |
| **Platform domain** | `packages/server`, `packages/trpc-openapi`, `packages/status` | Persistence, auth support, RBAC, notifications, object storage, status state, API contracts | Runtime libraries only |
| **Runtime** | Docker Compose | PostgreSQL, Redis, volumes and the four service groups | Docker Engine |
| **Tooling** | `scripts/`, `Makefile`, `.github/` | Development helpers, Docker operations, CI and publishing | Repository tools |

### Repository map

```text
aether-meet/
├── apps/
│   └── meet/                     # @aether-meet/app — dashboard, API, migrations
│       ├── pages/                # Next.js pages and API routes
│       ├── server/               # tRPC routers, context and audit helpers
│       ├── components/           # App components (auth, SSO, shared, UI)
│       ├── lib/                  # Auth client, API keys, WebAuthn, helpers
│       ├── drizzle/              # Minimal SQL baseline and Drizzle metadata
│       └── __test__/             # Application tests
├── packages/
│   ├── server/                   # @aether-meet/server — domain and persistence
│   │   └── src/db/schema/        # Drizzle schema source of truth
│   ├── react/                    # @aether-meet/react — component library
│   ├── status/                   # @aether-meet/status — status engine
│   └── trpc-openapi/             # @aether-meet/trpc-openapi — OpenAPI bridge
├── scripts/                      # Repository tooling
├── .github/                      # CI workflows, templates and support files
├── Dockerfile                    # dev / builder / platform targets
├── entrypoint.sh                 # Runtime role selection: api | client | migrate
├── docker-compose.yml            # Stack: postgres, redis, client, api
├── Makefile                      # Thin wrapper over pnpm and Docker
├── .env.example                  # Platform environment template
├── pnpm-workspace.yaml           # Workspace configuration
└── pnpm-lock.yaml                # Single root lockfile
```

### Dependency rules

1. Applications consume domain packages; domain packages never import
   applications.
2. Packages do not import `apps/meet`. Shared behaviour belongs in
   `packages/server` or another package.
3. The Drizzle schema source of truth lives in
   `packages/server/src/db/schema/`. The application owns only the migration
   files in `apps/meet/drizzle`.
4. `packages/status` is independent from the main stack and can be used on its
   own.
5. Only the `api` role applies migrations. The `client` role serves the
   dashboard and proxies `/api/*` to the API.
6. Secrets stay in `.env` files or a deployment secret store. They are never
   committed, and structured logs redact token and secret-shaped values.

### Data ownership

| Store | Owner | Contents |
| --- | --- | --- |
| PostgreSQL | `packages/server` schema / `apps/meet` | Users, accounts, sessions, organizations, members, invitations, roles, API keys, MFA/WebAuthn, SSO/SCIM, notifications, audit logs, object-storage providers/buckets and instance settings |
| Redis | `apps/meet` | Cache, rate limiting and coordination |
| S3-compatible storage | Configured provider | Files and attachments stored in organization buckets; provider and bucket metadata live in PostgreSQL |
| `aether-meet-config` volume | `api` / `client` roles | Runtime configuration and state written by the application |
| Status persistence | `packages/status` | Status components, incidents, maintenance windows and notification outbox |

## 🖥️ Platform

| Path | Package | Role |
| --- | --- | --- |
| `apps/meet` | `@aether-meet/app` | Next.js dashboard, Node API server (tRPC/OpenAPI, Better Auth, WebSockets, migrations) |
| `packages/server` | `@aether-meet/server` | Domain logic, Drizzle schema, authentication support, organizations, RBAC, notifications, object storage, SSO/SCIM, audit, observability and settings |
| `packages/trpc-openapi` | `@aether-meet/trpc-openapi` | tRPC ↔ OpenAPI adapter used by the API and Swagger page |
| `packages/react` | `@aether-meet/react` | Accessible React component library and precompiled Tailwind CSS v4 stylesheet |
| `packages/status` | `@aether-meet/status` | Independent status page engine and notification outbox |

`apps/meet` is the composition root: it consumes `@aether-meet/server`,
`@aether-meet/trpc-openapi` and `@aether-meet/react`, and it is the only
application that applies database migrations.

### API surface

- **Health**: `GET /api/health` returns `{ "ok": true }`.
- **Auth**: `/api/auth/*` is handled by Better Auth (sessions, password,
  OAuth/OIDC, SAML, SCIM, MFA, WebAuthn, API keys).
- **tRPC**: `/api/trpc/*` serves the typed API.
- **OpenAPI**: `/api/*` exposes the generated OpenAPI endpoints; `/swagger`
  renders the API documentation in the dashboard.
- **WebSockets**: exposed by the API role on port 4000.

The tRPC router exposes: `organization`, `onboarding`, `user`, `notification`,
`objectStorage`, `sso`, `scim`, `whitelabeling`, `customRole`, `auditLog` and
`settings`.

### Database schema

`apps/meet/drizzle` contains one clean baseline migration:

- `0000_minimal_schema.sql` — creates the 32 tables and 3 enum types
  (`notificationType`, `ObjectStorageProviderType`, `ObjectStorageCategory`)
  used by the Aether Meet API.
- `meta/0000_snapshot.json` and `meta/_journal.json` — Drizzle migration
  metadata.

Tables cover users and accounts, sessions, organizations, members, roles,
invitations, API keys, two-factor and security keys, SSO/SCIM providers,
notifications and channels, audit logs, object storage and instance settings.
The former PaaS/deployment/billing/hosting schema is not part of the baseline.

> **Upgrade note:** this baseline replaces the former migration history. A
> database created with the old history must be recreated from the baseline or
> marked as migrated before deploying this revision. Keep the previous image
> and a database backup for rollback.

The Docker stack runs exactly four service groups: `postgres`, `redis`,
`client` and `api`. The client and API build the same image. PostgreSQL and
Redis are never published; only the dashboard and API ports are exposed.

## 🧰 Technology

| Area | Stack |
| --- | --- |
| Application | TypeScript, Next.js 16, React 19, tRPC 11, OpenAPI, Better Auth, Drizzle ORM, Zod |
| Runtime | Node.js 24, PostgreSQL 16, Redis 7, Pino |
| Authentication | Better Auth, OAuth 2.0 / OIDC, LDAP / Active Directory, SAML, SCIM, TOTP, WebAuthn |
| Design system | React 19, Tailwind CSS 4, Base UI |
| Storage | S3-compatible object storage |
| Deployment | Docker, Docker Compose, four service groups, one role-based image |
| Quality | Biome, Vitest, TypeScript |

## ⚡ Quick start

### Prerequisites

- **Node.js 24.4+** (`.nvmrc` pins `24.4.0`) and **pnpm 12**
  (`packageManager` pins `12.23.0`)
- **Docker Engine** with the Compose plugin for containers
- **PostgreSQL** and **Redis** only for local development without Compose
  (Compose provides both)

### Run the platform from source

```bash
git clone https://github.com/skygenesisenterprise/aether-meet.git
cd aether-meet
cp .env.example .env
```

Set `POSTGRES_PASSWORD`, `REDIS_PASSWORD` and `BETTER_AUTH_SECRET` in `.env`.
Generate each secret with `openssl rand -hex 32`. Then run:

```bash
make docker-up self
make docker-logs
```

`make docker-up self` builds the image and starts the `prod` profile. The direct
Compose equivalent is `docker compose --profile prod up -d --build`. The Compose
services need a profile, so a plain `docker compose up` starts nothing.

| Service | URL |
| --- | --- |
| Dashboard | [http://localhost:3000](http://localhost:3000) |
| API and WebSockets | [http://localhost:4000](http://localhost:4000) |
| API health | [http://localhost:4000/api/health](http://localhost:4000/api/health) |
| Development domains | `http://dash.aether-meet.localhost` and `http://api.aether-meet.localhost` |
| OpenAPI / Swagger | `http://localhost:3000/swagger` |

PostgreSQL and Redis stay internal. Keep `.env` private, and do not expose the
dashboard publicly before authentication and HTTPS are configured. For
production installation, updates and networking, follow the
[installation documentation](https://docs.aether-meet.com).

Useful operations:

```bash
make docker-ps
make docker-logs SERVICE=api
make docker-down
make migrate
make backup
make restore FILE=backups/aether-meet-<date>.sql
make doctor
```

`make docker-down` preserves the named data volumes and the internal network.
Do not remove them if your Aether Meet database must survive a restart.

### Run the frontend and API in development

```bash
pnpm install --frozen-lockfile
```

Fill `.env` (or `apps/meet/.env`) with a local PostgreSQL URL and a session
secret, then apply the schema once:

```bash
pnpm --filter @aether-meet/app run migration:run
```

| Command | What it runs |
| --- | --- |
| `pnpm dev` | Dashboard (Next.js) in development on port 3000 |
| `pnpm server:dev` | `@aether-meet/server` package development build |
| `pnpm server:build` | `@aether-meet/server` package production build |
| `pnpm build` / `pnpm build:app` | Recursive workspace build / main application build |
| `pnpm test` | Application test suite |
| `pnpm typecheck` | Recursive TypeScript type-check |
| `pnpm lint` | Recursive Biome checks |
| `pnpm generate:openapi` | Regenerate the OpenAPI specification |
| `pnpm changeset` | Add a changeset for a user-facing change |

The application needs PostgreSQL and a filled-in `.env`. Use the Compose stack
above for a ready-to-run local database; see `.env.example`, `apps/meet/.env.example`
and [`packages/server/FOUNDATION.md`](packages/server/FOUNDATION.md) for the
backend architecture.

### Containerized development stack

```bash
make docker-dev self
```

`make docker-dev [self|cloud]` runs the four services with the `dev` build
target: the API runs `pnpm dev:api` (`tsx watch`) and the client runs
`next dev`, with host sources bind-mounted into the containers. Only a
lockfile change requires rebuilding the dev image.

### Migrations and Drizzle

```bash
pnpm --filter @aether-meet/app run migration:generate   # generate a new migration
pnpm --filter @aether-meet/app run migration:run        # apply migrations
pnpm --filter @aether-meet/app run db:studio            # open Drizzle Studio
```

Schema changes start in `packages/server/src/db/schema/` and produce a new
versioned SQL migration in `apps/meet/drizzle`. Do not edit `0000_minimal_schema.sql`
after it has been applied to a shared database; create a new migration instead.
Fresh databases start from the baseline and include all 32 tables and 3 enum
types.

### Checks

```bash
pnpm lint
pnpm typecheck
pnpm test
```

> **Project status:** the API, authentication, organizations, RBAC,
> notifications, object storage and administrative backend are implemented. The
> `/meet/*` Next.js pages currently exist as empty placeholders and must be
> implemented before using the meeting UI.

## 🚀 Deployment

### Images

| Product | Image |
| --- | --- |
| Platform (`self` / `cloud`) | `ghcr.io/skygenesisenterprise/aether-meet` |
| Status engine | Published from `@aether-meet/status` independently |

The root Dockerfile supports `dev`, `builder`, `status` and `platform` targets;
`platform` is the default. One image serves every runtime role, selected with
`AETHER_MEET_ROLE=client`, `api`, `migrate` or `healthcheck`. The `self` and
`cloud` editions share that image and differ only by environment and build
args — never by service topology.

**Docker Validate** builds and smoke-tests AMD64 on relevant pull requests and
`master`. **Docker Publish** builds and promotes the `aether-meet` image for
the supported architectures. See
[`.github/workflows/docker-publish.yml`](.github/workflows/docker-publish.yml)
and [`.github/workflows/docker-validate.yml`](.github/workflows/docker-validate.yml).

### Configuration

| Scope | Template | Required values |
| --- | --- | --- |
| Platform | `.env.example` | `POSTGRES_PASSWORD`, `REDIS_PASSWORD`, `BETTER_AUTH_SECRET`; optional OAuth, LDAP/SAML and SMTP settings |
| Application (host dev) | `apps/meet/.env.example` | `DATABASE_URL`, `BETTER_AUTH_SECRET`; optional Redis, OAuth and SMTP |

Typical variables:

| Variable | Purpose |
| --- | --- |
| `AETHER_MEET_IMAGE` | Platform image name (`ghcr.io/skygenesisenterprise/aether-meet`) |
| `AETHER_MEET_VERSION` | Published image tag consumed by Compose (`latest` by default) |
| `AETHER_MEET_PORT` / `AETHER_MEET_API_PORT` | Published dashboard / API ports (3000 / 4000) |
| `AETHER_MEET_DASH_PORT` | Published dashboard port alias (80 by default) |
| `AETHER_MEET_FLAVOR` / `AETHER_MEET_PRODUCT` | Edition flags (`selfhosted`/`self` or `cloud`); set them with `make docker-up self|cloud`, not by hand |
| `AETHER_MEET_MODE` / `AETHER_MEET_BUILD_TARGET` | Runtime mode (`production`/`development`) and Docker target (`platform`/`dev`) |
| `AETHER_MEET_ROLE` | Container role: `api`, `client`, `migrate`, `status` or `healthcheck` |
| `AETHER_MEET_RUN_MIGRATIONS` | `1` by default on the API role; set `0` when another process owns migrations |
| `IS_CLOUD` | Runtime cloud flag derived from the selected edition |
| `NEXT_PUBLIC_API_URL` | Browser-facing API origin used for WebSockets; baked into the bundle at build time |
| `BETTER_AUTH_URL` / `BETTER_AUTH_TRUSTED_ORIGINS` | Authentication origin and allowed origins |
| `BETTER_AUTH_SECRET` / `BETTER_AUTH_SECRET_FILE` | Session signing secret, or path to a secret file |
| `DATABASE_URL` | PostgreSQL connection URL (built from `POSTGRES_*` in Compose) |
| `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_DB` | PostgreSQL credentials and database name |
| `REDIS_PASSWORD` / `REDIS_URL` | Redis authentication and connection URL |
| `AETHER_MEET_ENFORCE_SSO` | Force SSO-only sign-in |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`, `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` | Optional OAuth sign-in providers (also `OAUTH_*` variables in Compose) |
| `SMTP_SERVER`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`, `SMTP_FROM_ADDRESS` | Verification and invitation emails |
| `AETHER_MEET_FLAVOR`, `AETHER_MEET_PRODUCT`, `IS_CLOUD` | Edition flags for display and runtime behaviour |
| `USER_ADMIN_ID` | First administrator user id for Aether Identity |

Secrets belong only in `.env` files or the deployment secret store. They are
never committed, and logs redact token and secret-shaped values. A missing,
short or well-known `BETTER_AUTH_SECRET` stops the API in production.

### TLS and networking

- Aether Meet does not embed a reverse proxy or certificate manager. Terminate
  TLS and route domains with your own load balancer or reverse proxy.
- Publish only the dashboard and API ports. PostgreSQL and Redis are reachable
  only on the internal Compose network.
- WebSockets connect directly to the published API origin
  (`NEXT_PUBLIC_API_URL`). `/api/*` HTTP calls are proxied through the
  dashboard origin so session cookies stay first-party.
- The bundled DNS settings in Compose are development conveniences; in
  production use the domain names and DNS resolver of your infrastructure.

### Upgrading and rollback

Back up PostgreSQL and the `aether-meet-config` volume before upgrading:

```bash
make backup
```

Start the new image and let the `api` role run migrations. For the migration
baseline reset described above, existing databases created with the former
history must be recreated or marked as migrated before the new baseline is
applied. If an upgrade must be rolled back, restore the database backup and
configuration volume together; rolling back only the image does not undo schema
changes.

## 📈 Operations

- **Health checks** — role-aware probes through `entrypoint.sh healthcheck` on
  both application containers. The client checks its TCP port; the API checks
  `/api/health`.
- **Structured logs** — `make docker-logs` or `make docker-logs SERVICE=api`.
- **Migrations** — applied once by the `api` role at startup; disable with
  `AETHER_MEET_RUN_MIGRATIONS=0` when another process owns them, or run
  `make migrate`.
- **Backups** — `make backup` dumps PostgreSQL into `./backups`; restore with
  `make restore FILE=...`. Back up object storage separately.
- **Updates** — `make update` pulls the latest revision, rebuilds and restarts
  the selected product. Use `make doctor` to check the installation.
- **Editions** — `make docker-up self` (default) or `make docker-up cloud`.
  Both use the same image.
- **Development stack** — `make docker-dev [self|cloud]` runs the containerized
  dev servers with hot reload.
- **Maintenance** — `make clean` removes local build artifacts; `make docker-config`
  validates and prints the resolved Compose configuration.

```bash
make help
make doctor
make docker-ps
make docker-restart
```

## 📚 Documentation and support

| Resource | Link |
| --- | --- |
| Product documentation | [docs.aether-meet.com](https://docs.aether-meet.com) |
| Website | [aether-meet.com](https://aether-meet.com) |
| Hosted platform | [app.aether-meet.com](https://app.aether-meet.com) |
| Server foundation | [`packages/server/FOUNDATION.md`](packages/server/FOUNDATION.md) |
| React design system | [`packages/react/README.md`](packages/react/README.md) |
| tRPC OpenAPI adapter | [`packages/trpc-openapi/README.md`](packages/trpc-openapi/README.md) |
| Status engine | [`packages/status`](packages/status) |
| Community | [Discord](https://discord.gg/GUkDugVh34) |
| Bugs and requests | [GitHub Issues](https://github.com/skygenesisenterprise/aether-meet/issues) |
| Commercial support | [Sky Genesis Enterprise](https://skygenesisenterprise.com) |

### Common questions

| Question | Answer |
| --- | --- |
| Is Aether Meet free? | Yes. The core platform is Apache-2.0 and the self-hosted edition is free to run. Some separately published components may carry their own license. |
| Do I have to host it myself? | No. Run it with Docker Compose on your own infrastructure, or use Aether Meet Cloud for a managed experience. |
| What do I need? | Docker Engine with the Compose plugin for the stack; Node.js 24.4+ and pnpm 12 for development, plus PostgreSQL for host-side development. |
| Where is the documentation? | [docs.aether-meet.com](https://docs.aether-meet.com); deployment and feature guides are linked throughout this README. |
| How do I get help? | Ask on [Discord](https://discord.gg/GUkDugVh34) or open a [GitHub issue](https://github.com/skygenesisenterprise/aether-meet/issues). Never report a vulnerability in a public issue. |

### Common checks

| Symptom | First place to look |
| --- | --- |
| `docker compose up` starts nothing | Services require a profile; use `make docker-up self` or `--profile prod`. |
| The stack fails on a bind error | A host port is busy — check `AETHER_MEET_PORT`, `AETHER_MEET_API_PORT`, `AETHER_MEET_DASH_PORT` and port 80. |
| The API refuses to start | Missing `POSTGRES_PASSWORD`, `REDIS_PASSWORD` or a weak `BETTER_AUTH_SECRET` in `.env`. |
| The dashboard loads but WebSockets fail | `NEXT_PUBLIC_API_URL` is baked into the browser bundle; rebuild after changing it. |
| Database migrations fail on an old database | The migration history was reset to the minimal baseline; recreate or mark the database as migrated. |
| A package change is not visible in Docker dev | Rebuild after changing `pnpm-lock.yaml`; source files are bind-mounted and hot-reloaded. |

## 🤝 Contributing

Contributions are welcome. Read the [Code of Conduct](CODE_OF_CONDUCT.md) and the
[contribution guide](.github/CONTRIBUTING.md), keep pull request titles in
Conventional Commits format, and add a changeset for user-facing changes.

```bash
pnpm lint
pnpm typecheck
pnpm test
```

Please never paste credentials, tokens or customer data into an issue or pull
request.

## 🔒 Security

Do not report vulnerabilities in public issues. Follow the private reporting
instructions in [`SECURITY.md`](SECURITY.md). Security reports can be sent to
**security@skygenesisenterprise.com**.

## 📄 License

The repository is licensed under the [Apache License 2.0](LICENSE). Some
packages or included components may carry their own license; check the relevant
package's license before redistributing it. See [`NOTICE.md`](NOTICE.md) for
project origin and attribution notices.

---

<div align="center">
Maintained by <a href="https://skygenesisenterprise.com">Sky Genesis Enterprise</a>.
</div>
