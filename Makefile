default: help

# Fail fast when the shell's Node is not the one in .nvmrc (e.g. a terminal opened
# before nvm switched): npm would only warn and tests may fail in odd ways.
NODE_FREE_TARGETS := default help clean
ifneq ($(filter-out $(NODE_FREE_TARGETS),$(MAKECMDGOALS)),)
REQUIRED_NODE := $(shell cat .nvmrc)
CURRENT_NODE := $(shell node -p 'process.versions.node.split(".")[0]' 2>/dev/null)
ifneq ($(CURRENT_NODE),$(REQUIRED_NODE))
$(error Node $(REQUIRED_NODE) required, current: $(or $(CURRENT_NODE),none). Run `nvm use` in this folder)
endif
endif

help: ## Display available commands
	@grep -hE '^[a-zA-Z0-9_-]+:.*?## ' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-20s\033[0m %s\n", $$1, $$2}'

install: ## Install all dependencies
	npm install

start: ## Start the dev server (http://localhost:2525)
	npm run dev

start-lan: ## Start the dev server reachable from a phone on the same network
	npm run dev -- --host

build: ## Build the web app for production (dist/)
	npm run build

preview: build ## Preview the production build locally
	npm run preview

lint: ## Run ESLint
	npm run lint

knip: ## Find unused files, exports and dependencies
	npm run knip

format: ## Format code with Prettier
	npm run format

format-check: ## Check formatting with Prettier
	npm run format:check

typecheck: ## Run the TypeScript type checker
	npm run typecheck

test: ## Run unit and component tests
	npm run test

test-watch: ## Run tests in watch mode
	npm run test:watch

test-e2e: ## Run e2e tests (Playwright, phone and desktop, one worker)
	npx playwright install chromium
	npm run test:e2e

icons: ## Draw the PNG icons again from public/favicon.svg
	node scripts/icons.js

fix: format lint ## Format and lint all code

check: build lint knip format-check test ## Run all checks (build with its type check, lint, knip, format, unit and component tests)
	@echo "All checks passed!"

clean: ## Remove build and test outputs
	rm -rf dist coverage playwright-report test-results

.PHONY: default help install start start-lan build preview lint knip format format-check typecheck test test-watch test-e2e icons fix check clean
