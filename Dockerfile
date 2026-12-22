# syntax=docker/dockerfile:1
#
# Aether Meet — canonical Dockerfile.
#
# Built from the repository root (single pnpm workspace):
#   docker build -t aether-meet .
#   docker build --target dev -t aether-meet-dev .
#
# Stages
#   base      Node + pnpm toolchain
#   dev       dependencies and sources for local development
#   builder   installs, builds the Next.js app and backend bundles
#   platform  production image (default target): client and API in one image
#
# One image serves both roles, selected at runtime by AETHER_MEET_ROLE:
#   client   `next start`                    (port 3000)
#   api      `node dist/server.mjs`          (port 4000)
#   migrate  one-shot migrations, then exit

FROM node:24.4.0-slim AS base
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
ENV npm_config_nodedir=/usr/local
ARG PNPM_VERSION=12.23.0
RUN npm install -g pnpm@${PNPM_VERSION} \
    && apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates \
    && rm -rf /var/lib/apt/lists/*

FROM base AS dev
COPY . /usr/src/app
WORKDIR /usr/src/app
RUN apt-get update \
    && apt-get install -y python3 make g++ git pkg-config \
    && rm -rf /var/lib/apt/lists/*
RUN --mount=type=cache,id=pnpm,target=/pnpm/store pnpm install --frozen-lockfile
ENV NODE_ENV=development
ENV NEXT_TELEMETRY_DISABLED=1
COPY --chmod=0755 entrypoint.sh /usr/local/bin/entrypoint.sh
ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]

FROM base AS builder
COPY . /usr/src/app
WORKDIR /usr/src/app
RUN apt-get update \
    && apt-get install -y python3 make g++ git pkg-config \
    && rm -rf /var/lib/apt/lists/*
RUN --mount=type=cache,id=pnpm,target=/pnpm/store pnpm install --frozen-lockfile
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ARG NEXT_PUBLIC_API_URL=http://localhost:4000
ENV NEXT_PUBLIC_API_URL=${NEXT_PUBLIC_API_URL}
RUN pnpm --filter=@aether-meet/app run build
RUN pnpm --filter=@aether-meet/app --prod deploy --legacy /prod/meet

FROM base AS platform
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=4000

RUN apt-get update \
    && apt-get install -y --no-install-recommends tini \
    && rm -rf /var/lib/apt/lists/*

# Backend artifacts
COPY --from=builder /prod/meet/package.json ./package.json
COPY --from=builder /prod/meet/node_modules ./node_modules
COPY --from=builder /prod/meet/drizzle ./drizzle
COPY --from=builder /usr/src/app/apps/meet/dist ./dist

# Frontend artifacts
COPY --from=builder /prod/meet/next.config.mjs ./next.config.mjs
COPY --from=builder /prod/meet/public ./public
COPY --from=builder /usr/src/app/apps/meet/.next ./.next

RUN groupadd --system --gid 1001 aether \
    && useradd --system --uid 1001 --gid aether --home-dir /app aether \
    && chown -R aether:aether /app

ARG AETHER_MEET_VERSION=dev
ARG AETHER_MEET_FLAVOR=selfhosted
ARG AETHER_MEET_PRODUCT=self
ENV AETHER_MEET_FLAVOR=${AETHER_MEET_FLAVOR}
ENV AETHER_MEET_PRODUCT=${AETHER_MEET_PRODUCT}
LABEL org.opencontainers.image.title="aether-meet" \
      org.opencontainers.image.description="Aether Meet client and API" \
      org.opencontainers.image.source="https://github.com/skygenesisenterprise/aether-meet" \
      org.opencontainers.image.version="${AETHER_MEET_VERSION}" \
      org.opencontainers.image.licenses="Apache-2.0"

EXPOSE 3000 4000

HEALTHCHECK --interval=30s --timeout=10s --start-period=90s --retries=5 \
  CMD ["/usr/local/bin/entrypoint.sh", "healthcheck"]

COPY --chmod=0755 entrypoint.sh /usr/local/bin/entrypoint.sh
ENV AETHER_MEET_ROLE=api

USER aether
ENTRYPOINT ["/usr/bin/tini", "--", "/usr/local/bin/entrypoint.sh"]
