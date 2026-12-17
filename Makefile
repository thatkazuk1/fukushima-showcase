# Local tasks for fukushima-showcase.
# Run `make` to list the targets.

PORT     ?= 4321
DISPATCH ?= .dispatch/run
TIER     ?= medium

# The privacy rules in CONTRIBUTING.md. The scan fails when a source file has a match.
PRIVACY_PATTERN := localStorage|sessionStorage|document\.cookie|indexedDB|fonts\.googleapis|fonts\.gstatic|<script[^>]*src="https?:|navigator\.sendBeacon|XMLHttpRequest|new WebSocket|[^a-zA-Z.]fetch\(

.DEFAULT_GOAL := help
.PHONY: help install dev dev-stop build preview check privacy verify clean \
        dispatch-lint dispatch-status dispatch-run dispatch-clean

help: ## List the targets
	@grep -hE '^[a-z-]+:.*## ' $(MAKEFILE_LIST) | awk -F ':.*## ' '{printf "  %-17s %s\n", $$1, $$2}'
	@echo
	@echo "Variables: PORT=$(PORT)  TIER=$(TIER)  DISPATCH=$(DISPATCH)"

# Site

install: ## Install the packages
	npm install

dev: ## Start the dev server in this terminal (PORT=4321)
	npx astro dev --port $(PORT) --host 127.0.0.1

dev-stop: ## Stop the process that listens on PORT
	@if fuser $(PORT)/tcp >/dev/null 2>&1; then fuser -k $(PORT)/tcp >/dev/null 2>&1; echo "Stopped the process on port $(PORT)."; else echo "Nothing listens on port $(PORT)."; fi

build: ## Build the static site into dist/
	npx astro build

preview: build ## Build, then serve dist/ (PORT=4321)
	npx astro preview --port $(PORT) --host 127.0.0.1

check: ## Check the types (needs Node 20.19 or newer)
	npm run check

privacy: ## Scan src/ and public/ for storage, trackers and CDN calls
	@if grep -rnE '$(PRIVACY_PATTERN)' src public --include=*.astro --include=*.ts --include=*.mdx --include=*.css --include=*.html; then \
		echo "Privacy scan: found the matches above. See the privacy rules in CONTRIBUTING.md."; exit 1; \
	else echo "Privacy scan: no match."; fi

verify: build privacy ## Build the site and run the privacy scan

clean: ## Delete dist/ and .astro/
	rm -rf dist .astro

# Orchestrator (needs the private .dispatch/ folder)

dispatch-lint: ## Lint .dispatch/policy.yaml
	@test -x $(DISPATCH) || { echo "No $(DISPATCH). The .dispatch/ folder is private."; exit 1; }
	$(DISPATCH) policy lint --repo .

dispatch-status: ## Show the state of the dispatch tasks
	@test -x $(DISPATCH) || { echo "No $(DISPATCH). The .dispatch/ folder is private."; exit 1; }
	$(DISPATCH) status

dispatch-run: ## Run a task: PROMPT=<file> FILES=<a,b> [TIER=medium] [CONFIRM=1]
	@test -x $(DISPATCH) || { echo "No $(DISPATCH). The .dispatch/ folder is private."; exit 1; }
	@test -n "$(PROMPT)" -a -n "$(FILES)" || { echo "Usage: make dispatch-run PROMPT=<file> FILES=<a,b> [TIER=medium] [CONFIRM=1]"; exit 1; }
	$(DISPATCH) run --prompt "$$(cat $(PROMPT))" --files $(FILES) --tier $(TIER) $(if $(CONFIRM),--confirm) --planner claude --repo .

dispatch-clean: ## Remove the worktree and branch of a task: TASK=<id>
	@test -x $(DISPATCH) || { echo "No $(DISPATCH). The .dispatch/ folder is private."; exit 1; }
	@test -n "$(TASK)" || { echo "Usage: make dispatch-clean TASK=<id>"; exit 1; }
	$(DISPATCH) clean $(TASK) --repo .
