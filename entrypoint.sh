#!/usr/bin/env bash
#
# Aether Meet container entrypoint.
#
# Roles (AETHER_MEET_ROLE or first argument):
#   api          wait for PostgreSQL, optionally migrate, start dist/server.mjs (port 4000)
#   client       start the Next.js frontend (port 3000), which proxies /api/* to the API
#   migrate      one-shot migration job, then exit
#   healthcheck  probe the container role (used by Docker HEALTHCHECK)
#
# Escape hatches:
#   AETHER_MEET_MODE=development         run the Next.js / API development servers
#   AETHER_MEET_SKIP_DB_WAIT=1           skip wait-for-postgres
#   AETHER_MEET_RUN_MIGRATIONS=1         apply migrations before starting the API
#   AETHER_MEET_SKIP_MIGRATIONS=1        skip migrations even if requested
#   AETHER_MEET_COMMAND="<cmd>"          run an arbitrary command
#   <entrypoint> shell                   open a shell
set -euo pipefail

ROLE="${1:-${AETHER_MEET_ROLE:-api}}"
case "$ROLE" in
api | client | migrate | healthcheck | shell) ;;
*) ROLE="api" ;;
esac

MODE="${AETHER_MEET_MODE:-${NODE_ENV:-production}}"
case "$MODE" in
dev | development) MODE="development" ;;
prod | production) MODE="production" ;;
*) MODE="production" ;;
esac

log() { printf '[aether-meet] %s\n' "$*"; }

# --- Healthcheck ------------------------------------------------------------
if [ "$ROLE" = "healthcheck" ]; then
	probe_role="${AETHER_MEET_ROLE:-api}"
	case "$probe_role" in
	client)
		exec node -e "const net=require('node:net');const s=net.connect(Number(process.argv[1]),'127.0.0.1');s.on('connect',()=>{s.destroy();process.exit(0)});s.on('error',()=>process.exit(1))" "${PORT:-3000}"
		;;
	*)
		probe="http://127.0.0.1:${PORT:-4000}/api/health"
		exec node -e "fetch(process.argv[1]).then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))" "$probe"
		;;
	esac
fi

# --- Escape hatches --------------------------------------------------------
if [ "$ROLE" = "shell" ] || [ "${1:-}" = "shell" ]; then
	exec bash
fi
if [ -n "${AETHER_MEET_COMMAND:-}" ]; then
	log "running custom command: ${AETHER_MEET_COMMAND}"
	exec bash -lc "${AETHER_MEET_COMMAND}"
fi

# --- Development image -----------------------------------------------------
if [ "$MODE" = "development" ]; then
	[ -f "./apps/meet/package.json" ] && cd apps/meet
	if [ "$ROLE" = "client" ]; then
		exec pnpm exec next dev -p "${PORT:-3000}" -H "${HOST:-0.0.0.0}"
	fi
	if [ "${AETHER_MEET_SKIP_DB_WAIT:-0}" != "1" ]; then
		pnpm exec tsx -r dotenv/config wait-for-postgres.ts
	fi
	if [ "$ROLE" = "migrate" ]; then
		exec pnpm exec tsx -r dotenv/config migration.ts
	fi
	if [ "${AETHER_MEET_RUN_MIGRATIONS:-0}" = "1" ] && [ "${AETHER_MEET_SKIP_MIGRATIONS:-0}" != "1" ]; then
		pnpm exec tsx -r dotenv/config migration.ts
	fi
	exec pnpm run dev:api
fi

# --- Client role -----------------------------------------------------------
if [ "$ROLE" = "client" ]; then
	log "role: client (port ${PORT:-3000})"
	exec ./node_modules/.bin/next start -p "${PORT:-3000}" -H "${HOST:-0.0.0.0}"
fi

# --- API / migrate roles ---------------------------------------------------
if [ "$ROLE" = "migrate" ] || [ "${AETHER_MEET_RUN_MIGRATIONS:-0}" = "1" ]; then
	RUN_MIGRATIONS="1"
else
	RUN_MIGRATIONS="0"
fi

if [ "${AETHER_MEET_SKIP_DB_WAIT:-0}" != "1" ]; then
	log "waiting for the database to accept connections..."
	node -r dotenv/config dist/wait-for-postgres.mjs
fi

if [ "$RUN_MIGRATIONS" = "1" ] && [ "${AETHER_MEET_SKIP_MIGRATIONS:-0}" != "1" ]; then
	log "applying database migrations..."
	node -r dotenv/config dist/migration.mjs
fi

if [ "$ROLE" = "migrate" ]; then
	log "migrations applied, exiting"
	exit 0
fi

log "role: api (port ${PORT:-4000})"
exec node -r dotenv/config dist/server.mjs
