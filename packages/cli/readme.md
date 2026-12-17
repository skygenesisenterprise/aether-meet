# Aether Meet CLI

[![License: MIT](https://img.shields.io/github/license/skygenesisenterprise/aether-meet?label=license)](LICENSE.md)
[![Node.js 20.19+](https://img.shields.io/badge/Node.js-20.19%2B-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org)
[![pnpm 10](https://img.shields.io/badge/pnpm-10-F69220?logo=pnpm&logoColor=white)](https://pnpm.io)
[![TypeScript](https://img.shields.io/badge/TypeScript-7.0-3178C6?logo=typescript&logoColor=white)](https://typescriptlang.org)
[![npm](https://img.shields.io/npm/v/@aether-meet/cli?label=%40aether-meet%2Fcli)](https://www.npmjs.com/package/@aether-meet/cli)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](https://github.com/skygenesisenterprise/aether-meet/blob/master/.github/CONTRIBUTING.md)
[![Discord](https://img.shields.io/badge/Discord-join-5865F2?logo=discord&logoColor=white)](https://discord.gg/GUkDugVh34)

> Manage a Aether Meet instance from the terminal, a script or a CI pipeline.

**Aether Meet CLI** (`@aether-meet/cli`) is the official command-line interface for Aether Meet. It has two clearly separated roles:

- **Application management** — connect to a local, self-hosted or remote Aether Meet instance with named profiles, **717 generated API commands across 63 command groups**, and developer workflows such as `doctor`, `server info`, profile management and a validated optional project manifest.
- **Cloud platform administration** — inspect, diagnose, update and recover the Aether Meet Cloud instance itself from its host over SSH, through `aether-meet cloud`. Installation stays with the official `install.sh --cloud`; these commands then own the lifecycle. They never call the Aether Meet API, so they keep working while the platform, its web UI or its API is being updated.

The CLI is designed for automation first: machine-readable JSON stays on stdout, diagnostics go to stderr, exit codes are stable, requests have explicit timeouts, and credentials are never printed by default.

**Perfect for:** developers deploying from a terminal, platform teams scripting Aether Meet operations, CI/CD pipelines, and anyone who wants repeatable access to the Aether Meet API without hand-written HTTP calls.

## Contents

- [Aether Meet CLI](#aether-meet-cli)
  - [Contents](#contents)
  - [Why use the Aether Meet CLI](#why-use-the-aether-meet-cli)
  - [What you can do](#what-you-can-do)
    - [Connect](#connect)
    - [Operate](#operate)
    - [Automate](#automate)
    - [Diagnose](#diagnose)
  - [Installation](#installation)
    - [Requirements](#requirements)
    - [Global install](#global-install)
    - [Run without installing](#run-without-installing)
  - [Quick start](#quick-start)
  - [Authentication and profiles](#authentication-and-profiles)
    - [Create an API key](#create-an-api-key)
    - [Authenticate](#authenticate)
    - [Named profiles](#named-profiles)
    - [Profile commands](#profile-commands)
    - [Environment variables](#environment-variables)
    - [Configuration precedence](#configuration-precedence)
    - [Configuration location](#configuration-location)
    - [Using `.env`](#using-env)
  - [Commands](#commands)
    - [Global options](#global-options)
    - [Generated API commands](#generated-api-commands)
    - [Option types](#option-types)
    - [Auth commands](#auth-commands)
    - [Doctor](#doctor)
    - [Server info](#server-info)
    - [Cloud administration](#cloud-administration)
      - [Cloud prerequisites and supported deployments](#cloud-prerequisites-and-supported-deployments)
      - [Cloud status, version and doctor](#cloud-status-version-and-doctor)
      - [Checking and simulating an update](#checking-and-simulating-an-update)
      - [Applying an update](#applying-an-update)
      - [Backups, migrations and rollback limits](#backups-migrations-and-rollback-limits)
      - [Recovering from a failed update](#recovering-from-a-failed-update)
      - [Cloud automation and JSON](#cloud-automation-and-json)
    - [Examples](#examples)
  - [JSON output and exit codes](#json-output-and-exit-codes)
    - [JSON mode](#json-mode)
    - [Error shape](#error-shape)
    - [Exit codes](#exit-codes)
    - [Non-interactive behavior](#non-interactive-behavior)
    - [Timeouts and interruption](#timeouts-and-interruption)
  - [Project manifest](#project-manifest)
    - [Manifest schema](#manifest-schema)
    - [Environment-specific values](#environment-specific-values)
    - [Manifest rules](#manifest-rules)
  - [CI/CD](#cicd)
    - [GitHub Actions](#github-actions)
    - [Generic shell](#generic-shell)
  - [Generated command reference](#generated-command-reference)
  - [Roadmap and boundaries](#roadmap-and-boundaries)
  - [Development](#development)
    - [Setup](#setup)
    - [Package scripts](#package-scripts)
    - [Package layout](#package-layout)
    - [Updating generated commands](#updating-generated-commands)
    - [Tests](#tests)
  - [FAQ](#faq)
    - [Is the CLI free?](#is-the-cli-free)
    - [Does it work with self-hosted instances?](#does-it-work-with-self-hosted-instances)
    - [Where are my credentials stored?](#where-are-my-credentials-stored)
    - [Why did a command return exit code 4?](#why-did-a-command-return-exit-code-4)
    - [How do I update Aether Meet Cloud?](#how-do-i-update-aether-meet-cloud)
    - [Why is aether-meet cloud rollback refused?](#why-is-aether-meet-cloud-rollback-refused)
    - [How do I report a bug?](#how-do-i-report-a-bug)
  - [Related resources](#related-resources)
    - [Official](#official)
    - [Community](#community)
    - [Commercial](#commercial)
  - [Contributing](#contributing)
  - [Security](#security)
  - [License](#license)
  - [Note](#note)

## Why use the Aether Meet CLI

🎯 **Instance-aware** — connect to `localhost`, a self-hosted panel or a remote Aether Meet instance. Named profiles keep staging and production credentials separate.

🤖 **Automation-safe** — `--json` writes one valid JSON document to stdout with no banners or spinners. Human diagnostics go to stderr. Exit codes distinguish usage, auth, API and timeout failures.

🔐 **Secure by default** — credentials live in a user-only configuration file (mode `0600` where supported), profile inspection is redacted, and error output never includes API keys or request headers.

⏱️ **Predictable HTTP behavior** — every request has a configurable timeout (`--timeout` or `AETHER_MEET_TIMEOUT`), and network, HTTP, tRPC and validation errors are normalized.

🧩 **API coverage without hand-written HTTP** — 717 commands are generated from the maintained Aether Meet OpenAPI specification. Arrays, objects, enums, nullable fields and required options are understood by the CLI.

🛠️ **Platform lifecycle included** — `aether-meet cloud` detects the Cloud installation on its host, verifies published artifacts, takes a verified database backup, applies a controlled Swarm update, and records every step in a durable journal. It does not depend on the API it is updating.

🩺 **Diagnosable** — `aether-meet doctor` checks configuration, permissions, manifest validity, connectivity, authentication and timeouts before your pipeline fails halfway through a deployment.

📄 **Project-friendly** — an optional `aether-meet.yaml` supplies non-secret project, environment and application identifiers. Raw secrets are rejected by design.

## What you can do

### Connect

- Authenticate against a Aether Meet instance with an API key.
- Store multiple named profiles such as `local`, `staging` and `production`.
- Select a profile per command or through `AETHER_MEET_PROFILE`.
- Verify credentials without changing the selected profile.
- Use environment variables for CI jobs that never write credentials to disk.

### Administer the Cloud platform

- Detect the Cloud installation, its deployment mode, version, image and instance identity.
- Check the state of the `aether-meet`, `aether-meet-postgres` and `aether-meet-traefik` components.
- Resolve the published Cloud release and verify the image digest and cosign signature.
- Simulate an update without touching data, services or configuration.
- Apply an update with a mandatory database backup, deterministic steps and post-deployment health checks.
- Inspect the operation journal, diagnose a failure and assess an image rollback.
- Run diagnostics that never expose secrets and never require the web UI or API.

These commands are deliberately separate from the application commands below: `aether-meet cloud update` manages the platform that hosts Aether Meet, while `aether-meet application deploy` manages a customer application through the API.

### Operate

- Inspect projects, applications, environments, servers, deployments, databases and backups.
- Create, update, start, stop, redeploy and delete resources through generated commands.
- Read application and deployment logs, trigger backups and manage domains, certificates and redirects.
- Work with Docker Compose projects, clusters, registries and SSH keys.

### Automate

- Emit machine-readable JSON for `jq`, scripts and pipeline steps.
- Fail with stable exit codes instead of parsing human messages.
- Supply project and environment identifiers through flags, environment variables or `aether-meet.yaml`.
- Avoid interactive prompts automatically when stdin is not a TTY or `CI=true`.

### Diagnose

- Run `aether-meet doctor` before a deployment to validate the full connection path.
- Inspect the resolved profile, URL, credential source and config location with `aether-meet auth status`.
- Show server identity, latency, API specification version and clock information with `aether-meet server info`.
- Get actionable hints for `401`, `403`, `404` and `5xx` responses, including API compatibility guidance.

## Installation

### Requirements

- **Node.js 20.19 or later.** The repository itself develops against Node.js 24.
- Network access to your Aether Meet instance.
- An API key created from your Aether Meet dashboard.

### Global install

```bash
npm install -g @aether-meet/cli
aether-meet --version
```

Or with pnpm:

```bash
pnpm add -g @aether-meet/cli
```

### Run without installing

```bash
npx @aether-meet/cli@latest --help
```

The package exposes the `aether-meet` binary (`dist/index.js`).

## Quick start

```bash
# 1. Authenticate and store a profile. This validates the key by default.
aether-meet auth --url https://panel.aethermeet.com --token "$AETHER_MEET_API_KEY"

# 2. Check configuration, connectivity and authentication.
aether-meet doctor

# 3. List projects as JSON.
aether-meet project all --json

# 4. Create an application.
aether-meet application create \
  --name "my-app" \
  --environmentId env_123 \
  --sourceType github

# 5. Start a deployment.
aether-meet application deploy --applicationId app_123

# 6. Inspect the deployment history.
aether-meet deployment all --applicationId app_123 --json
```

`application deploy` starts the deployment through the Aether Meet API. If your pipeline needs to wait for completion, poll the supported deployment endpoints (for example `deployment all`) rather than assuming a fixed delay.

## Authentication and profiles

### Create an API key

Create an API key in your Aether Meet dashboard and keep it private. The CLI never creates or guesses an authentication flow that the server does not expose.

To rotate a key, create a new key in the dashboard, authenticate again (or update the relevant profile), verify with `aether-meet doctor`, and only then revoke the old key.

### Authenticate

```bash
aether-meet auth --url https://panel.aethermeet.com --token "$AETHER_MEET_API_KEY"
```

`auth` validates the credentials against `user.get` before saving them. Use `--no-verify` only when you intentionally want to store a key that cannot be checked yet (for example, during a network outage).

```bash
aether-meet auth --url http://localhost:3000 --token dev-key --no-verify
```

Interactive prompts are used only when stdin and stdout are TTYs and the environment is not marked as CI. Use `--no-input` to guarantee that a missing value fails instead of prompting:

```bash
aether-meet auth --no-input --json
```

### Named profiles

A profile is a named pair of server URL and API key. The first profile defaults to `default`; you can create as many as you need.

```bash
aether-meet profile add local --url http://localhost:3000 --token local-key
aether-meet profile add staging --url https://staging.aethermeet.com --token "$STAGING_KEY"
aether-meet profile add production --url https://panel.aethermeet.com --token "$PRODUCTION_KEY"

aether-meet profile use staging
aether-meet profile list
aether-meet profile show production
```

Use a profile for one command without changing the current selection:

```bash
aether-meet project all --profile production
aether-meet --profile production project all
```

Inspect or remove profiles without printing secrets:

```bash
aether-meet auth status
aether-meet auth status --verify --json
aether-meet profile list --json
aether-meet profile remove staging
aether-meet auth logout --profile staging
```

`profile list`, `profile show` and `auth status` always redact tokens. They can be used in logs and issue reports, but review the output before sharing it.

### Environment variables

Environment variables are the preferred authentication mechanism for CI and ephemeral shells.

| Variable | Purpose |
| --- | --- |
| `AETHER_MEET_URL` | Server URL, for example `https://panel.aethermeet.com` |
| `AETHER_MEET_API_KEY` | API key used for requests |
| `AETHER_MEET_AUTH_TOKEN` | Legacy fallback for `AETHER_MEET_API_KEY` |
| `AETHER_MEET_PROFILE` | Profile selected when `--profile` is absent |
| `AETHER_MEET_CONFIG_DIR` | Override the user configuration directory (tests, sandboxes) |
| `AETHER_MEET_TIMEOUT` | Request timeout in milliseconds (1000–600000) |
| `AETHER_MEET_NO_DOTENV` | Set to `1` to disable `.env` loading |
| `AETHER_MEET_NO_INPUT` | Set to `1` to disable interactive prompts |
| `AETHER_MEET_ENVIRONMENT` | Select an environment from `aether-meet.yaml` |
| `AETHER_MEET_PROJECT_ID` | Project identifier fallback |
| `AETHER_MEET_ENVIRONMENT_ID` | Environment identifier fallback |
| `AETHER_MEET_APPLICATION_ID` | Application identifier fallback |
| `AETHER_MEET_SERVER_ID` | Server identifier fallback |
| `AETHER_MEET_CLOUD_STATE_DIR` | Cloud journal, lock and backup directory (default `/etc/aether-meet/cli`) |
| `AETHER_MEET_CONFIG_PATH` | Installation directory used to derive the Cloud state directory (default `/etc/aether-meet`) |
| `AETHER_MEET_OPERATOR` | Operator name recorded in Cloud operation journals |
| `AETHER_MEET_REGISTRY_TOKEN` | Token for a private Cloud image mirror (GHCR uses `GITHUB_TOKEN` when set) |
| `GITHUB_TOKEN` | Raises the GitHub Releases API rate limit and authenticates GHCR pulls |
| `NO_COLOR` / `FORCE_COLOR` | Standard color controls (also `--no-ansi`) |
| `CI` | Set to `true` to disable prompts |

### Configuration precedence

The CLI resolves each value independently. Higher rows win:

| Setting | Precedence |
| --- | --- |
| Profile name | `--profile` → `AETHER_MEET_PROFILE` → `aether-meet.yaml` `profile` → current profile → `default` |
| Server URL | `--aether-meet-url` → `AETHER_MEET_URL` → selected profile |
| API key | `--aether-meet-token` → `AETHER_MEET_API_KEY` → `AETHER_MEET_AUTH_TOKEN` → selected profile |
| Request timeout | `--timeout` → `AETHER_MEET_TIMEOUT` → `aether-meet.yaml` `timeoutMs` → `30000` |
| Project/environment/application/server IDs | command flag → `AETHER_MEET_*_ID` → `aether-meet.yaml` |
| `.env` values | fill variables that are not already set in the shell environment |

Global URL and token flags are available for unusual cases, but they are visible to other processes on many systems. Prefer environment variables in CI:

```bash
aether-meet --aether-meet-url https://panel.aethermeet.com --aether-meet-token "$KEY" project all
```

### Configuration location

The CLI stores user configuration outside the package directory, so global installs and read-only package locations work correctly:

| Platform | Default location |
| --- | --- |
| Linux | `$XDG_CONFIG_HOME/aether-meet/config.json` or `~/.config/aether-meet/config.json` |
| macOS | `~/Library/Application Support/aether-meet/config.json` |
| Windows | `%APPDATA%\aether-meet\config.json` |

Set `AETHER_MEET_CONFIG_DIR` to override the directory. The CLI creates the directory with mode `0700` and the config file with mode `0600` where the filesystem supports POSIX permissions. Credentials are stored as plain JSON in that file, not in an OS keychain, so protect the file like any other developer credential.

Cloud maintenance state is separate: journals, the maintenance lock and database backups live in `/etc/aether-meet/cli` on the Cloud host by default. Override that with `--state-dir` or `AETHER_MEET_CLOUD_STATE_DIR` (for tests or a non-standard installation). Cloud commands never read or write the API profile file, and do not require credentials.

If you used CLI `1.0.0`, its package-local `config.json` is still read for compatibility. Run `aether-meet auth` to write credentials to the new user-level location.

### Using `.env`

The CLI loads `.env` from the current working directory when `AETHER_MEET_NO_DOTENV` is not set. Existing shell variables always win.

```env
AETHER_MEET_URL="https://panel.aethermeet.com"
AETHER_MEET_API_KEY="YOUR_API_KEY"
```

The `.env` file is optional. Do not commit it; the package `.gitignore` and the repository `.gitignore` already exclude `.env` files.

## Commands

### Global options

| Option | Purpose |
| --- | --- |
| `--profile <name>` | Select a configuration profile |
| `--aether-meet-url <url>` | Override the server URL (prefer `AETHER_MEET_URL`) |
| `--aether-meet-token <key>` | Override the API key (prefer `AETHER_MEET_API_KEY`) |
| `--timeout <ms>` | Request timeout, 1000–600000 ms |
| `--json` | Write one machine-readable JSON document to stdout |
| `--no-ansi` | Disable ANSI colors |
| `-h, --help` | Show help |
| `-V, --version` | Show the CLI version |

Global options work before or after the command. Generated commands also expose `--json` and `--profile`, so either form is valid:

```bash
aether-meet --json project all
aether-meet project all --json
aether-meet project all --profile production
```

### Generated API commands

The general form is:

```bash
aether-meet <group> <action> [options]
```

```bash
aether-meet project all
aether-meet project one --projectId project_123
aether-meet application create --name "my-app" --environmentId env_123
aether-meet application deploy --applicationId app_123
aether-meet application read-logs --applicationId app_123 --tail 100
aether-meet postgres create --name "my-db" --environmentId env_123
aether-meet postgres stop --postgresId pg_123
aether-meet deployment all --applicationId app_123
```

Command and option names mirror the API properties. Required options are marked `[required]` in help:

```bash
aether-meet application create --help
aether-meet --help
aether-meet application --help
```

Generated commands are intentionally a thin, predictable mapping over the API. They do not emulate features that the API does not expose.

### Option types

The generator understands the schema types in `openapi.json`:

- **Strings**: `--name <value>`.
- **Numbers**: parsed and validated; `--previewPort 3000` sends a number.
- **Booleans**: `--flag` means `true`, `--no-flag` means `false`. An optional explicit value is accepted: `--previewHttps false`.
- **Enums**: validated before the request; help lists the allowed values.
- **Arrays**: pass JSON, for example `--networkIds '["network_1","network_2"]'`.
- **Objects**: pass JSON, for example `--metricsConfig '{"server":{"port":3001}}'`.
- **Nullable fields**: pass the literal string `null` to send JSON `null`.
- **Required fields**: rejected locally with exit code `2` before a request is sent.

Examples:

```bash
aether-meet admin setup-monitoring \
  --metricsConfig '{"server":{"refreshRate":5,"port":3001}}'

aether-meet application update \
  --applicationId app_123 \
  --networkIds '["network_1","network_2"]' \
  --previewHttps false \
  --previewPort 3000

aether-meet application create \
  --name "my-app" \
  --environmentId env_123 \
  --sourceType github \
  --description null
```

### Auth commands

| Command | Purpose |
| --- | --- |
| `aether-meet auth -u <url> -t <key>` | Validate and save credentials |
| `aether-meet auth status` | Show the resolved profile, URL, source and redacted token |
| `aether-meet auth status --verify` | Also validate the resolved credentials |
| `aether-meet auth logout` | Remove the current profile |
| `aether-meet profile add <name> -u <url> -t <key>` | Create or update a named profile |
| `aether-meet profile list` | List profiles with redacted tokens |
| `aether-meet profile show [name]` | Show one profile with a redacted token |
| `aether-meet profile use <name>` | Select the default profile |
| `aether-meet profile remove <name>` | Remove a profile |

### Doctor

`aether-meet doctor` checks:

- Node.js version against the CLI requirement.
- Presence and permissions of the configuration file.
- Timeout configuration.
- Profile and credential resolution.
- `aether-meet.yaml` validity, when present.
- Connectivity and authentication against `user.get`.
- Legacy configuration migration notices.

```bash
aether-meet doctor
aether-meet doctor --json
aether-meet doctor --offline
aether-meet doctor --profile production --json
```

Exit code is `0` when no check fails, `2` for configuration or manifest failures, `3` for authentication failures, `4` for connectivity/API failures and `5` for timeouts. Warnings do not fail the command.

### Server info

```bash
aether-meet server info
aether-meet server info --json
```

This reports the resolved profile and URL, request latency, the CLI's expected API specification version and command count, the authenticated user and the server clock (when available). It never prints the API key.

### Cloud administration

`aether-meet cloud` administers the installation that hosts Aether Meet Cloud itself. It is intentionally **not** part of the generated API surface and does not use `AETHER_MEET_URL` or an API key: it talks to the host's Docker daemon, reads the installation state under `/etc/aether-meet`, and resolves published artifacts from GitHub Releases and the container registry. An operator can therefore keep diagnosing, updating and recovering a Cloud instance over SSH while its web UI or API is down, broken or being replaced.

Application, project, environment, deployment and database commands are unchanged. They continue to operate through the Aether Meet API and are never redirected to platform maintenance.

> **Installation itself is delegated to the official installer.** The CLI does not download or execute a remote script with elevated privileges. Install Cloud with the published `install.sh --cloud` flow, then use `aether-meet cloud` for its lifecycle. The CLI validates the resulting installation before changing anything.

#### Cloud prerequisites and supported deployments

| Requirement | Detail |
| --- | --- |
| Host | The Cloud server itself (or a reachable Docker Swarm manager) |
| Node.js | 20.19 or later for the CLI |
| Docker | Docker CLI and a reachable daemon; Docker Swarm must be active and this node must be a manager |
| Installation | Aether Meet Cloud created by `install.sh --cloud`, with the `aether-meet` and `aether-meet-postgres` Swarm services and the `aether-meet-traefik` container |
| Privileges | A normal account with Docker socket access is enough. `sudo -n` is used only when the daemon is not directly reachable, and every privileged action is explained. Root is not required by default |
| Network | HTTPS access to `api.github.com` and `ghcr.io` for `--check`, `--dry-run`, `doctor` (unless `--offline`) and updates |
| Signature tool | `cosign` for keyless signature verification. Without it, an update is refused unless `--allow-unsigned-artifact` explicitly accepts digest-only verification |
| State directory | `/etc/aether-meet/cli` by default (journals, lock and backups). Override with `--state-dir` or `AETHER_MEET_CLOUD_STATE_DIR` |
| Backup tooling | `pg_dump`/`pg_restore` inside the official PostgreSQL container; a running `aether-meet-postgres` container is mandatory for updates |

Supported deployment modes:

| Mode | Status | Behavior |
| --- | --- | --- |
| Docker Swarm (`install.sh --cloud`) | **Supported** | Full `status`, `version`, `doctor`, `update`, `logs`, `recover` and image rollback |
| Docker Compose (repository stack) | **Detected, read-only** | `status`, `version` and `doctor` report it. `update` refuses and points to the documented `docker compose pull && docker compose up -d` procedure. Compose lifecycle belongs to Compose |
| Kubernetes / other orchestrators | **Unsupported** | Commands fail explicitly; the CLI never simulates a successful operation |
| Aether Meet Self or Console | **Refused** | Cloud maintenance never mutates another product. Self and Console keep their existing workflows |

The detected product comes from `/etc/aether-meet/identity/identity.json`, then from `AETHER_MEET_PRODUCT`/`AETHER_MEET_FLAVOR`/`IS_CLOUD`, then from the image repository name.

#### Cloud status, version and doctor

```bash
# Local, read-only state: product, deployment, versions, services, identity, disk, lock.
aether-meet cloud status
aether-meet cloud status --json

# Also resolve the newest published release (network).
aether-meet cloud status --check --json

# Installed vs published version only.
aether-meet cloud version
aether-meet cloud version --check --json

# Full diagnostics. Never modifies the installation and never prints secrets.
aether-meet cloud doctor
aether-meet cloud doctor --offline --json
```

Example JSON fields from `aether-meet cloud status --json`:

```json
{
  "detected": true,
  "product": "cloud",
  "deployment": "swarm",
  "configDir": "/etc/aether-meet",
  "installedVersion": "1.1.5",
  "releaseTag": "v1.1.5",
  "image": "ghcr.io/skygenesisenterprise/aether-meet:v1.1.5",
  "services": [{ "name": "aether-meet", "healthy": true }],
  "identity": { "present": true, "product": "cloud" },
  "lock": { "active": false, "stale": false },
  "updateAvailable": true
}
```

`cloud doctor` checks Docker and Swarm access, the detected product and deployment, the installed version, `/etc/aether-meet` and identity key permissions, the three services, the health endpoint, the release source, the registry digest, disk space, backup capability, the maintenance lock and the last operation. Exit code is `0` when no check fails and `1` when a critical check fails; warnings do not fail the command. `--offline` skips release, registry and health checks, which is useful during an outage.

#### Checking and simulating an update

```bash
aether-meet cloud update --check
aether-meet cloud update --check --json
aether-meet cloud update --dry-run
aether-meet cloud update --dry-run --json --to 1.2.0
```

`--check` resolves, without changing anything:

- the installed version (`RELEASE_TAG` or the image tag);
- the newest published platform release (`vX.Y.Z`) and its source URL;
- version compatibility and whether a newer release exists;
- the target image digest, platform and compressed size from the registry;
- compatibility blockers and warnings.

`--dry-run` adds the local preflight: Docker/Swarm manager state, PostgreSQL backup capability, free disk space for the image and the dump, the maintenance lock, the service readiness and, when the target image is already present locally, the pending migration count. It does **not** pull the image, create a backup, write to the installation, or acquire the lock.

Both modes report what they **cannot** verify. A dry run is a point-in-time assessment, not a guarantee of success. When the artifact is not present locally, the migration journal cannot be read without downloading it, and the plan says so explicitly.

#### Applying an update

```bash
aether-meet cloud update                    # interactive confirmation
aether-meet cloud update --yes              # explicit non-interactive confirmation
aether-meet cloud update --yes --json       # one JSON document on stdout
aether-meet cloud update --yes --to 1.2.0   # a specific published release
```

`aether-meet cloud update` executes a fixed, journaled order:

1. Verify the installation identity, product, deployment, source and target versions, and compatibility.
2. Verify technical prerequisites: Docker, Swarm manager role, `aether-meet` service, PostgreSQL container.
3. Acquire the maintenance lock, refusing a concurrent operation.
4. Check free disk space, then create and verify a PostgreSQL custom-format backup under the state directory. **No backup means no update.**
5. Resolve the release manifest to an immutable digest and pull `image@sha256:…`.
6. Verify the pulled image carries that digest, then verify its cosign keyless signature against the Aether Meet `docker-publish.yml` workflow identity.
7. Inspect the new image's migration journal and the applied migration count when available.
8. Update every Aether Meet role (`aether-meet-api` and `aether-meet`) to the same pinned image and set `RELEASE_TAG` to the target tag. PostgreSQL and Traefik are never restarted by this step.
9. Wait for Swarm convergence (bounded timeout, rollback/paused detected immediately).
10. Probe `/api/trpc/settings.health` and verify the running image digest and release tag.
11. Record the final migration count and mark the journal succeeded. Any failure is reported as a failure; success is never declared for a partial rollout.

Migrations are **not** a second, parallel mechanism: the new container's existing entrypoint runs the Drizzle migrator, exactly as on a normal boot. The CLI verifies backup readiness and migration state around that step and never invokes a migration blindly. The artifact is signed at its digest by `.github/workflows/docker-publish.yml`; the tag alone is never trusted.

Useful flags:

| Flag | Meaning |
| --- | --- |
| `--check` / `--dry-run` | Read-only assessment; mutually exclusive |
| `--to <version>` | Target a **published** platform release; arbitrary tags are refused |
| `--image <reference>` | Mirror repository; the digest is still resolved and verified |
| `--yes` | Skip the interactive confirmation (required in CI) |
| `--allow-major` | Allow a cross-major update (blocked by default) |
| `--allow-unsigned-artifact` | Accept digest-only verification when cosign is unavailable. Logged in the journal; the service is not changed before verification |
| `--min-free-gb <n>` | Extra free-space requirement in GiB |
| `--wait-timeout <seconds>` | Swarm convergence timeout (default 300) |
| `--health-timeout <seconds>` | Post-update health timeout (default 90) |
| `--force-unlock` | Clear a **stale** maintenance lock after inspection |
| `--state-dir <path>` | Alternate journal/backup directory |

Compatibility rules: this CLI manages platform releases at or above `1.0.0`, requires a newer version than the installed one, and blocks a cross-major update unless `--allow-major` is passed. If the installed version cannot be determined, the update is blocked rather than guessed. CLI and platform versions are released independently; both self-hosted and Cloud installations resolve the same bare `vX.Y.Z` release line.

#### Backups, migrations and rollback limits

- Each update creates `<state-dir>/backups/aether-meet-<timestamp>.dump` (PostgreSQL custom format, mode `0600`) and verifies its header before touching the service. The CLI never deletes old backups automatically.
- The backup is a recovery artifact, not a licence to roll back blindly. Restoring it is destructive and is **never** performed by `doctor`, `recover`, `status` or `rollback --plan`.
- An image rollback is possible only when the journal records a previous image and the update applied **zero** migrations. If migrations were applied, or their counts are unknown, the CLI refuses: running older code against a newer schema is not a rollback.
- A complete restore is a documented manual procedure: stop the application, restore the verified dump with `pg_restore`, start the previous image, then re-run the health checks. The `recover` and `rollback --plan` outputs print the exact command with the recorded backup path.

#### Recovering from a failed update

```bash
aether-meet cloud logs                                  # newest operation journal
aether-meet cloud logs --operation op-20261024120000-1234
aether-meet cloud logs --json
aether-meet cloud recover                               # read-only assessment + manual steps
aether-meet cloud rollback --plan                       # image rollback feasibility, read-only
aether-meet cloud rollback --confirm 1.1.5              # explicitly confirmed image rollback
```

A failed update:

- leaves the journal in `failed` state with the failing step and redacted error;
- releases the lock;
- prints the journal id, the previous image, the backup path and the commands to inspect Swarm tasks and application logs;
- does **not** roll back automatically, because the new version may already have migrated the database.

An interrupted update (Ctrl-C/SIGINT) is journaled as `interrupted` before the process exits with code `130`. To continue, inspect the journal and re-run the same update: the operation is idempotent (fresh backup, digest and signature verification again, same target) and does not replay a migration blindly. The CLI never guesses which steps to skip.

#### Cloud automation and JSON

`--json` keeps exactly one JSON document on stdout; progress and diagnostics go to stderr. `cloud update --json` returns the operation outcome, including `operationId`, `journalPath`, `backupPath` and, on failure, `recovery`. Cloud commands do not need an API profile, so they can run before `aether-meet auth` and during an API outage.

```bash
#!/usr/bin/env bash
set -euo pipefail

aether-meet cloud doctor --json > doctor.json
aether-meet cloud update --check --json | jq -e '.updateAvailable == true'
aether-meet cloud update --yes --json > update.json
jq -e '.status == "succeeded"' update.json
```

Cloud-specific exit codes use the same contract as the rest of the CLI:

| Code | Cloud meaning |
| --- | --- |
| `0` | Success, already up to date, or diagnostics with no failure |
| `1` | Update failed at runtime (convergence, health check, migration outcome) or a critical doctor check failed |
| `2` | Blocked precondition, invalid usage, concurrent lock, insufficient disk, missing backup capability or refused rollback |
| `4` | Release index, registry, artifact verification or download failure |
| `5` | A Docker or HTTP operation timed out |
| `130` | Interrupted; the journal records the interruption and the lock is released |

### Examples

```bash
# Switch between environments without mixing credentials.
aether-meet profile use staging
aether-meet project all --json

# Deploy to production explicitly.
aether-meet application deploy --profile production --applicationId app_123

# List databases.
aether-meet postgres all --json
aether-meet redis all --json

# Inspect logs.
aether-meet application read-logs --applicationId app_123 --tail 200
aether-meet deployment read-logs --deploymentId dep_123

# Trigger a backup manually.
aether-meet backup manual-backup-postgres --backupId backup_123

# Use a project manifest for identifiers.
aether-meet application deploy --json
```

## JSON output and exit codes

### JSON mode

`--json` guarantees:

- exactly one JSON document on **stdout**;
- no spinners, banners, colors or success text on stdout;
- diagnostics, progress messages and warnings on **stderr**;
- a JSON error document on stdout when the command fails, plus the stable exit code.

The JSON representation of a successful command is the API payload, unwrapped:

```json
[
  {
    "id": "project_1",
    "name": "Demo"
  }
]
```

Parse it directly:

```bash
aether-meet project all --json | jq -r '.[].name'
```

### Error shape

```json
{
  "error": {
    "code": 3,
    "type": "auth",
    "message": "UNAUTHORIZED (HTTP 401)",
    "hint": "Check your API key with 'aether-meet auth status' or AETHER_MEET_API_KEY."
  }
}
```

`type` is one of `general`, `usage`, `auth`, `api`, `timeout` or `interrupted`. Hints are optional. Server messages are redacted against the active credentials before printing.

### Exit codes

| Code | Meaning |
| --- | --- |
| `0` | Success |
| `1` | Unexpected/general failure |
| `2` | Invalid usage, configuration, manifest or input validation |
| `3` | Authentication or authorization failure (`401`/`403`) |
| `4` | API, network or server failure (`404`, `429`, `5xx`, DNS, connection refused) |
| `5` | Request timeout |
| `130` | Interrupted (Ctrl-C / SIGINT) |

Pipelines should branch on these codes rather than matching human-readable text.

### Non-interactive behavior

The CLI never prompts when:

- stdin or stdout is not a TTY;
- `CI=true`;
- `AETHER_MEET_NO_INPUT=1`;
- `--no-input` is passed to `auth` or `profile add`.

If a required value is missing in a non-interactive context, the command fails with exit code `2` and an actionable message. This is intentional: a pipeline must not hang waiting for input.

### Timeouts and interruption

The default timeout is `30000 ms`. Configure it per command or globally:

```bash
aether-meet project all --timeout 60000
AETHER_MEET_TIMEOUT=60000 aether-meet project all
```

The accepted range is `1000`–`600000` ms. Timeouts return exit code `5`. Ctrl-C terminates the process with exit code `130`.

## Project manifest

An optional `aether-meet.yaml` (or `aether-meet.yml`) in the working directory supplies non-secret identifiers. It is never required for a command to work.

### Manifest schema

```yaml
version: 1

# Optional profile name used when --profile and AETHER_MEET_PROFILE are absent.
profile: production

# Default identifiers for commands that accept them.
projectId: project_123
environmentId: env_123
applicationId: app_123
serverId: server_123

# Optional request timeout fallback.
timeoutMs: 30000

# Optional environment overlay.
environment: production
environments:
  production:
    environmentId: env_prod
    applicationId: app_prod
    serverId: server_prod
  staging:
    environmentId: env_staging
    applicationId: app_staging
```

The selected environment overlays the defaults. Select it with `environment` in the file or `AETHER_MEET_ENVIRONMENT`:

```bash
AETHER_MEET_ENVIRONMENT=staging aether-meet application deploy --json
```

### Manifest rules

- `version` must be `1`.
- Unknown keys are rejected with the file path and a clear message.
- Secret-looking keys (`token`, `apiKey`, `secret`, `password`, `authorization`, `credential`, and similar) are rejected at any depth.
- `environments` may only contain `environmentId`, `applicationId` and `serverId`.
- `environment` must reference a defined environment.
- Identifiers are resolved per field: command flag → `AETHER_MEET_*_ID` → selected manifest/environment value.
- A malformed manifest does not silently change behavior; commands that need its values fail with exit code `2`, and `aether-meet doctor` reports the problem.

Manifests are meant for identifiers and non-secret settings only. Use profiles, `AETHER_MEET_API_KEY` or your CI secret store for credentials.

## CI/CD

### GitHub Actions

```yaml
name: Deploy with Aether Meet

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    env:
      AETHER_MEET_URL: ${{ secrets.AETHER_MEET_URL }}
      AETHER_MEET_API_KEY: ${{ secrets.AETHER_MEET_API_KEY }}
      AETHER_MEET_APPLICATION_ID: ${{ vars.AETHER_MEET_APPLICATION_ID }}
      AETHER_MEET_NO_INPUT: "1"
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 24
      - run: npm install -g @aether-meet/cli@latest
      - run: aether-meet doctor --json
      - run: aether-meet application deploy --json > deployment.json
      - run: aether-meet deployment all --applicationId "$AETHER_MEET_APPLICATION_ID" --json > deployments.json
      - uses: actions/upload-artifact@v4
        with:
          name: aether-meet-output
          path: ./*.json
```

`aether-meet doctor --json` fails the job with a meaningful exit code before the deployment step when configuration, authentication or connectivity is broken. Store API keys as secrets; do not put them in `aether-meet.yaml` or the repository.

### Generic shell

```bash
#!/usr/bin/env bash
set -euo pipefail

export AETHER_MEET_URL="${AETHER_MEET_URL:?missing AETHER_MEET_URL}"
export AETHER_MEET_API_KEY="${AETHER_MEET_API_KEY:?missing AETHER_MEET_API_KEY}"
export AETHER_MEET_APPLICATION_ID="${AETHER_MEET_APPLICATION_ID:?missing AETHER_MEET_APPLICATION_ID}"
export AETHER_MEET_NO_INPUT=1

aether-meet doctor --json
aether-meet application deploy --json > deployment.json

# `set -e` propagates the CLI's stable exit code.
```

Use `--json` for machine-readable output and send human diagnostics to stderr. Avoid `--aether-meet-token` in shared runners: process arguments may be visible to other users.

## Generated command reference

The checked-in specification currently generates **717 commands in 63 API groups**. Counts reflect `openapi.json` at the time of writing; use `aether-meet <group> --help` for the authoritative surface of your installed version.

The `cloud` group (`aether-meet cloud …`) is hand-written platform administration, not generated from the API specification, so it is not included in these counts. `doctor`, `server info`, `auth` and `profile` are likewise hand-written.

| Group | Commands | Group | Commands |
| --- | ---: | --- | ---: |
| `settings` | 57 | `notification` | 41 |
| `application` | 32 | `compose` | 31 |
| `user` | 25 | `server` | 21 |
| `docker` | 20 | `registry` | 17 |
| `mariadb` | 16 | `mongo` | 16 |
| `mysql` | 16 | `postgres` | 16 |
| `redis` | 16 | `sso` | 16 |
| `dns-provider` | 15 | `object-storage` | 15 |
| `stripe` | 15 | `ai` | 14 |
| `community` | 14 | `libsql` | 14 |
| `vault-provider` | 13 | `backup` | 12 |
| `patch` | 12 | `status` | 12 |
| `deployment` | 11 | `domain` | 11 |
| `organization` | 11 | `project` | 11 |
| `traffic` | 11 | `forward-auth` | 10 |
| `network` | 10 | `network-provider` | 9 |
| `onion` | 9 | `certificates` | 8 |
| `docker-volume` | 8 | `gitea` | 8 |
| `tag` | 8 | `bitbucket` | 7 |
| `destination` | 7 | `environment` | 7 |
| `gitlab` | 7 | `ssh-key` | 7 |
| `custom-role` | 6 | `github` | 6 |
| `mounts` | 6 | `schedule` | 6 |
| `volume-backups` | 6 | `swarm` | 5 |
| `cluster` | 4 | `git-provider` | 4 |
| `port` | 4 | `preview-deployment` | 4 |
| `redirects` | 4 | `security` | 4 |
| `whitelabeling` | 4 | `docker-disk-usage` | 3 |
| `docker-image` | 3 | `overview` | 3 |
| `scim` | 3 | `operational-event` | 2 |
| `rollback` | 2 | `admin` | 1 |
| `audit-log` | 1 | | |

## Roadmap and boundaries

The CLI is intentionally honest about what it can promise:

- **Application commands** map to an endpoint in the maintained Aether Meet OpenAPI specification. If an endpoint is absent from the specification, the CLI does not invent it.
- **Cloud commands** operate locally on the host: they detect the installation, read the audit journal, talk to Docker, GitHub Releases and the registry. They never require the Aether Meet API, so they remain usable during an outage or while the platform is being updated.
- Cloud installation itself stays with `install.sh --cloud`. The CLI does not download and execute a remote script with elevated privileges; it validates and manages the resulting installation.
- Cloud updates support the official Docker Swarm deployment. Compose stacks are detected read-only, and Kubernetes or other orchestrators fail explicitly rather than reporting a simulated success.
- An automatic Cloud rollback is deliberately not implemented. An image rollback is only offered when the recorded update applied no database migration; otherwise the CLI refuses and prints the manual restore procedure. Restoring data is never automatic.
- Cross-major Cloud updates and updates without a verifiable artifact signature are blocked by default and require explicit, journaled flags.
- Different Aether Meet versions may expose different endpoint sets. A `404` includes a compatibility hint; `aether-meet doctor` and `aether-meet server info` help identify the connection.
- `application deploy` starts a deployment. A dedicated `--wait` helper and log-follow mode are not part of this release; use the generated deployment and log endpoints to poll or inspect status where your server supports it.
- The TypeScript SDK is a separate deliverable (`@aether-meet/sdk`). The CLI does not expose its internals as a programming interface.
- Generated output is checked in and verified with `pnpm generate:check`; hand-written behavior belongs in `src/commands` and `src/cloud`, not in the generated file.

## Development

### Setup

The CLI is part of the Aether Meet pnpm monorepo. Install dependencies from the repository root:

```bash
pnpm install --frozen-lockfile
```

The CLI supports Node.js 20.19+; the repository development environment uses Node.js 24.4+ and pnpm 10.22+.

### Package scripts

Run scripts with a filter from the root or from `packages/cli`:

```bash
pnpm --filter=@aether-meet/cli run build
pnpm --filter=@aether-meet/cli run dev -- project all
pnpm --filter=@aether-meet/cli run generate
pnpm --filter=@aether-meet/cli run generate:check
pnpm --filter=@aether-meet/cli run typecheck
pnpm --filter=@aether-meet/cli run test
pnpm --filter=@aether-meet/cli run lint:ci
```

| Script | Purpose |
| --- | --- |
| `build` | Generate commands and compile TypeScript to `dist/` |
| `generate` | Regenerate `src/generated/commands.ts` and `meta.ts` |
| `generate:check` | Fail if generated files are stale |
| `dev` | Run the CLI from source with `tsx` |
| `typecheck` | Type-check without emitting |
| `test` | Build, then run the Vitest suite |
| `test:watch` | Run Vitest in watch mode |
| `lint` | Apply Biome formatting and safe fixes |
| `lint:ci` | Check formatting and lint without writing |

`test` runs `build` first because the end-to-end tests execute the published entry point at `dist/index.js`.

### Package layout

```text
packages/cli/
├── src/
│   ├── index.ts                  # entry point, global options, exit handling
│   ├── commands/
│   │   ├── auth.ts               # auth and auth status/logout
│   │   ├── profile.ts            # profile add/list/show/use/remove
│   │   ├── doctor.ts             # API diagnostics
│   │   ├── server-info.ts        # server info (hand-written)
│   │   └── run.ts                # shared generated-command runner
│   ├── cloud/
│   │   ├── commands.ts           # aether-meet cloud status/version/doctor/update/logs/recover/rollback
│   │   ├── docker.ts             # injection-safe Docker CLI runner and privilege detection
│   │   ├── environment.ts        # read-only Swarm/Compose installation discovery
│   │   ├── release.ts            # shared platform release resolution and version compatibility
│   │   ├── registry.ts           # OCI manifest/digest resolution
│   │   ├── journal.ts            # operation journal, maintenance lock, state directory
│   │   ├── preflight.ts          # disk, backups, migration counts, convergence and health probes
│   │   ├── update.ts             # update planning, execution and rollback assessment
│   │   └── doctor.ts             # Cloud status and diagnostics
│   ├── generated/
│   │   ├── commands.ts           # generated API commands (do not edit)
│   │   └── meta.ts               # spec version/hash and counts (do not edit)
│   ├── config.ts                 # profiles, precedence, config location
│   ├── credentials.ts            # prompts and verified profile saving
│   ├── errors.ts                 # exit codes, normalization, redaction
│   ├── http.ts                   # shared Axios client and timeouts
│   ├── interrupt.ts              # synchronous SIGINT hook for maintenance journals
│   ├── output.ts                 # JSON/human stdout and stderr contract
│   ├── project-config.ts         # aether-meet.yaml parser and validation
│   └── version.ts                # package version / User-Agent
├── scripts/
│   ├── generate.ts               # generation CLI (write/check)
│   └── generator.ts              # deterministic OpenAPI → commands renderer
├── tests/                        # unit and end-to-end tests
├── openapi.json                  # maintained Aether Meet API specification
├── bin/run.js                    # development launcher
├── package.json
└── tsconfig.json
```

### Updating generated commands

Never edit `src/generated/commands.ts` or `src/generated/meta.ts` by hand.

1. Replace `openapi.json` with the latest maintained specification.
2. Run `pnpm --filter=@aether-meet/cli run generate`.
3. Review the generated diff and run `pnpm --filter=@aether-meet/cli run generate:check`.
4. Run `pnpm --filter=@aether-meet/cli run test`.
5. Update this README if the command count or groups changed.

The generator is deterministic: it sorts groups and endpoints, emits stable metadata, handles local `$ref`, `allOf`, arrays, objects, enums, nullable values and required options, and fails clearly on unsupported constructs or reserved option names.

### Tests

The suite covers:

- config locations and profile precedence;
- restrictive file permissions;
- URL normalization and timeout validation;
- secret redaction and error normalization;
- YAML parsing, manifest validation and environment overlays;
- deterministic generation and stale-output detection;
- generated command types and reserved-name failures;
- end-to-end CLI runs against a local mock API, including JSON stdout, exit codes `2`–`5`, profile isolation, schema coercion, `doctor`, `server info` and `aether-meet.yaml`;
- Cloud installation detection (Swarm Cloud, Self and Compose), installed-version parsing and the exclusion of non-Cloud products;
- Cloud release resolution, up-to-date detection, cross-major refusal, digest pinning and signature requirements;
- update success and failure paths: download, digest mismatch, insufficient disk, invalid backup, migration/convergence failure, failed restart, negative health check, interrupted journal and concurrent lock;
- journal-backed rollback refusal after migrations and secret redaction in errors and journals.

The Cloud tests inject a fake command runner and fetch implementation: they never require a real Docker daemon, registry, GitHub access or Cloud installation.

Run everything before opening a pull request:

```bash
pnpm --filter=@aether-meet/cli run generate:check
pnpm --filter=@aether-meet/cli run typecheck
pnpm --filter=@aether-meet/cli run test
pnpm --filter=@aether-meet/cli run lint:ci
```

Add a changeset with `pnpm changeset` for user-facing changes. Do not bump the package version manually.

## FAQ

### Is the CLI free?

Yes. `@aether-meet/cli` is open source and licensed under the MIT License. The root Aether Meet platform is licensed separately under Apache 2.0.

### Does it work with self-hosted instances?

Yes. Point `--url`, `AETHER_MEET_URL` or a profile at your instance. Local HTTP instances such as `http://localhost:3000` are supported. `aether-meet doctor` checks the full path before you run a deployment.

### Where are my credentials stored?

In a user-level `config.json` under the OS-appropriate configuration directory, with mode `0600` where supported. They are not written to the package directory and are not printed by `profile` or `auth status` output. The file is plain JSON, not an OS keychain; protect it accordingly. In CI, prefer `AETHER_MEET_*` environment variables from your secret store.

### Why did a command return exit code 4?

Exit code `4` means the request reached the API layer but failed: DNS/connection errors, `404`, `429`, `5xx`, or another server-side failure. The human message on stderr includes a hint. Run `aether-meet doctor` to distinguish configuration, authentication and connectivity problems. Exit code `3` specifically means authentication/authorization failed. For `aether-meet cloud`, exit code `4` means the release index, registry, artifact verification or download failed; the service was not changed.

### How do I update Aether Meet Cloud?

Run `aether-meet cloud update --dry-run` on the Cloud host first, then `aether-meet cloud update`. The CLI checks the installation, takes a verified PostgreSQL backup, resolves the target release to an immutable digest, verifies its cosign signature, updates only the `aether-meet` Swarm service and probes the health endpoint. It does not need the API or the web UI. See [Cloud administration](#cloud-administration).

### Why is `aether-meet cloud rollback` refused?

An image rollback is only safe when the update did not apply any database migration. When migrations were applied, or their counts are unknown, the CLI refuses to run older code against a newer schema. `aether-meet cloud rollback --plan` explains the exact reason and prints the manual database restore procedure. Restoring a dump is destructive and always requires an operator.

### How do I report a bug?

Open a [GitHub issue](https://github.com/skygenesisenterprise/aether-meet/issues) with the CLI version (`aether-meet --version`), the command you ran, the exit code and redacted `aether-meet doctor --json` output. Never include API keys or full config files.

## Related resources

### Official

- Product documentation: [docs.aethermeet.com](https://docs.aethermeet.com)
- Website: [aethermeet.com](https://aethermeet.com)
- Hosted platform: [app.aethermeet.com](https://app.aethermeet.com)
- npm package: [@aether-meet/cli](https://www.npmjs.com/package/@aether-meet/cli)
- TypeScript SDK: [`packages/sdk`](https://github.com/skygenesisenterprise/aether-meet/tree/master/packages/sdk)
- API specification: [`packages/cli/openapi.json`](openapi.json)
- Contribution guide: [`CONTRIBUTING.md`](CONTRIBUTING.md)

### Community

- Questions and discussions: [Aether Meet Discord](https://discord.gg/GUkDugVh34)
- Bugs and feature requests: [GitHub Issues](https://github.com/skygenesisenterprise/aether-meet/issues)
- Repository contribution guide: [`.github/CONTRIBUTING.md`](https://github.com/skygenesisenterprise/aether-meet/blob/master/.github/CONTRIBUTING.md)

### Commercial

- Commercial edition and premium support: [Sky Genesis Enterprise](https://skygenesisenterprise.com)

## Contributing

Contributions and suggestions are welcome. Read the [Code of Conduct](https://github.com/skygenesisenterprise/aether-meet/blob/master/CODE_OF_CONDUCT.md) before participating, then follow the [package contribution guide](CONTRIBUTING.md).

- Keep pull request titles in [Conventional Commits](https://www.conventionalcommits.org) format (`fix: …`, `feat: …`, `docs: …`).
- Add a changeset with `pnpm changeset` for user-facing changes.
- Never edit generated files manually; fix the generator or the OpenAPI specification.
- Add tests for new command behavior, especially anything that affects output, exit codes or credentials.
- Run `generate:check`, `typecheck`, `test` and `lint:ci` before opening a pull request.

## Security

Do not report security vulnerabilities in public issues. Follow the private reporting instructions in [SECURITY.md](https://github.com/skygenesisenterprise/aether-meet/blob/master/SECURITY.md).

- Never paste API keys, config files or request headers into an issue.
- Prefer environment variables over command-line token flags in shared environments.
- Treat `aether-meet.yaml` as a non-secret file; the CLI rejects secret-looking keys.
- Secret redaction in errors is a last line of defence, not a substitute for keeping credentials out of logs.
- Rotate keys immediately if you suspect exposure.

## License

`@aether-meet/cli` is licensed under the [MIT License](LICENSE.md). The root Aether Meet project is licensed under the [Apache 2.0 License](https://github.com/skygenesisenterprise/aether-meet/blob/master/LICENSE). Some separately published packages or included components may have their own license terms; check the relevant package's license file before redistributing it.

## Note

Aether Meet is an open-source project maintained by [Sky Genesis Enterprise](https://skygenesisenterprise.com). Links to external services are provided for convenience and do not imply endorsement. Check each service's own terms before relying on it in production.
