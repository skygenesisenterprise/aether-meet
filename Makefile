# Aether Meet — developer and operator interface.
#
# Thin wrapper over pnpm, docker and docker compose.
#
# Editions: self (default) and cloud. Select the edition for one invocation:
#   make docker-up self
#   make docker-up -- --cloud
#   make docker-dev self
#   make docker-dev cloud
#
# Modes: prod (`docker-up`) and dev (`docker-dev`), both on the same four
# services: postgres, redis, client and api.

SHELL := /bin/bash
.DEFAULT_GOAL := help

AETHER_MEET_VERSION ?= latest
AETHER_MEET_REGISTRY ?= ghcr.io/skygenesisenterprise
PRODUCT_STATE := .make-product

# --- Edition selection ------------------------------------------------------
GOAL_PRODUCT := $(firstword $(filter self cloud,$(patsubst --%,%,$(MAKECMDGOALS))))

ifneq ($(GOAL_PRODUCT),)
SELECTED_PRODUCT := $(GOAL_PRODUCT)
else ifneq ($(wildcard $(PRODUCT_STATE)),)
SELECTED_PRODUCT := $(shell cat $(PRODUCT_STATE))
else
SELECTED_PRODUCT := self
endif

ifeq ($(SELECTED_PRODUCT),self)
override AETHER_MEET_FLAVOR := selfhosted
PRODUCT_WORD := self
override IS_CLOUD := false
else
override AETHER_MEET_FLAVOR := cloud
PRODUCT_WORD := cloud
override IS_CLOUD := true
endif
override AETHER_MEET_PRODUCT := $(PRODUCT_WORD)

AETHER_MEET_IMAGE ?= $(AETHER_MEET_REGISTRY)/aether-meet

PNPM ?= pnpm
COMPOSE ?= docker compose

COMPOSE_ENV = AETHER_MEET_FLAVOR=$(AETHER_MEET_FLAVOR) AETHER_MEET_PRODUCT=$(AETHER_MEET_PRODUCT) IS_CLOUD=$(IS_CLOUD) AETHER_MEET_IMAGE=$(AETHER_MEET_IMAGE) AETHER_MEET_VERSION=$(AETHER_MEET_VERSION)
COMPOSE_UP_PROFILES := --profile prod
COMPOSE_DEV_PROFILES := --profile dev
COMPOSE_DEV_ENV = AETHER_MEET_VERSION=dev AETHER_MEET_BUILD_TARGET=dev AETHER_MEET_MODE=development NODE_ENV=development AETHER_MEET_RUN_MIGRATIONS=1

.PHONY: help deps dev build test typecheck lint clean \
        docker-build docker-up docker-dev docker-down docker-restart \
        docker-logs docker-ps docker-config migrate \
        self cloud --self --cloud

# No-op goals that only carry the edition flag.
self cloud --self --cloud:
	@:

# ---------------------------------------------------------------------------
# Help
# ---------------------------------------------------------------------------
help: ## Show available targets
	@echo "Aether Meet — available commands:"
	@echo ""
	@grep -hE '^[a-zA-Z_-]+:.*?## ' $(MAKEFILE_LIST) \
		| awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-18s\033[0m %s\n", $$1, $$2}'
	@echo ""
	@echo "Edition: $(PRODUCT_WORD) (flavor=$(AETHER_MEET_FLAVOR), IS_CLOUD=$(IS_CLOUD))"
	@echo "Examples:"
	@echo "  make docker-up self       build a fresh image and start self-hosted"
	@echo "  make docker-up cloud      same image, cloud mode"
	@echo "  make docker-up            start with the edition built last"
	@echo "  make docker-dev self      development stack, self-hosted"
	@echo "  make docker-dev cloud     development stack, cloud mode"

# ---------------------------------------------------------------------------
# Local development (host toolchain)
# ---------------------------------------------------------------------------
deps: ## Install workspace dependencies
	$(PNPM) install --frozen-lockfile

dev: ## Run the app on the host in development mode
	$(PNPM) dev

build: ## Build the workspace
	$(PNPM) build

test: ## Run the app tests
	$(PNPM) test

typecheck: ## Typecheck workspace packages
	$(PNPM) typecheck

lint: ## Lint workspace packages
	$(PNPM) lint

clean: ## Remove local build artifacts and saved edition
	rm -rf apps/*/.next apps/*/dist packages/*/dist packages/react/packages/*/dist
	find . -name '*.tsbuildinfo' -not -path './node_modules/*' -delete
	rm -f $(PRODUCT_STATE)

# ---------------------------------------------------------------------------
# Docker (root Dockerfile + docker-compose.yml)
# ---------------------------------------------------------------------------
docker-build: ## Build the production image (add: self | cloud)
	@echo "==> building edition=$(PRODUCT_WORD) flavor=$(AETHER_MEET_FLAVOR) image=$(AETHER_MEET_IMAGE):$(AETHER_MEET_VERSION)"
	$(COMPOSE_ENV) $(COMPOSE) $(COMPOSE_UP_PROFILES) build api
	@printf '%s\n' '$(PRODUCT_WORD)' > $(PRODUCT_STATE)

docker-up: ## Start the production stack (add: self | cloud to rebuild first)
	@echo "==> starting edition=$(PRODUCT_WORD) flavor=$(AETHER_MEET_FLAVOR) image=$(AETHER_MEET_IMAGE):$(AETHER_MEET_VERSION)"
	$(COMPOSE_ENV) $(COMPOSE) $(COMPOSE_UP_PROFILES) up -d

ifneq ($(GOAL_PRODUCT),)
docker-up: docker-build
endif

docker-dev: ## Start the development stack (add: self | cloud)
	@echo "==> starting dev stack edition=$(PRODUCT_WORD) flavor=$(AETHER_MEET_FLAVOR)"
	$(COMPOSE_ENV) $(COMPOSE_DEV_ENV) $(COMPOSE) $(COMPOSE_DEV_PROFILES) up --build

docker-down: ## Stop the stack (volumes are preserved)
	$(COMPOSE_ENV) $(COMPOSE) --profile prod --profile dev down --remove-orphans --timeout 15

docker-restart: ## Restart the stack
	$(COMPOSE_ENV) $(COMPOSE) --profile prod --profile dev restart

docker-logs: ## Follow stack logs
	$(COMPOSE_ENV) $(COMPOSE) --profile prod --profile dev logs -f

docker-ps: ## Show stack status
	$(COMPOSE_ENV) $(COMPOSE) --profile prod --profile dev ps -a

docker-config: ## Validate the resolved Compose configuration
	$(COMPOSE_ENV) $(COMPOSE) --profile prod --profile dev config

migrate: ## Apply database migrations in the stack
	$(COMPOSE_ENV) $(COMPOSE) $(COMPOSE_UP_PROFILES) run --rm api migrate
