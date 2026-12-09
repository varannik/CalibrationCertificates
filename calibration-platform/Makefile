# Calibration platform: one entry point for laptops and CI.
# make <target> ENV=dev|test|prod [PROFILE=aws-profile] [CONFIRM=yes]
# Strict mode lives in SHELL itself: macOS ships GNU Make 3.81, which ignores .SHELLFLAGS (added in 3.82).
SHELL         := /bin/bash -eu -o pipefail
.DEFAULT_GOAL := help

ENV     ?= dev
REGION  ?= eu-west-2
PROFILE ?=
STACKS  ?=
SEED    ?= db/seed/register.csv
SITE    ?= holcim
AWS     := aws --region $(REGION) $(if $(PROFILE),--profile $(PROFILE))
CDK     := npx cdk --context env=$(ENV) $(if $(PROFILE),--profile $(PROFILE))
# stacks sit at calib-pipeline/<env>/<id>, as in the pipeline; STACKS takes ids (STACKS="identity web"), empty = all ten
SELECT  = $(if $(STACKS),$(foreach s,$(STACKS),'calib-pipeline/$(ENV)/$(s)'),'calib-pipeline/$(ENV)/*')
# a deployed value by name, looked up when the recipe runs; assign it (x=$$($(PARAM) name)) so a failed lookup stops the target
PARAM   := ENV=$(ENV) REGION=$(REGION) PROFILE=$(PROFILE) scripts/param.sh

.PHONY: help guard-prod install lint test build synth ci synth-pipeline pipeline region-check bootstrap diff deploy \
        db-test db-snapshot db-migrate db-status seed user user-remove user-enable users admin admin-remove web web-demo ai-eval smoke release logs destroy

help: ## List the targets
	@grep -E '^[a-z-]+:.*## ' $(MAKEFILE_LIST) | awk -F':.*## ' '{printf "  %-15s %s\n", $$1, $$2}'

guard-prod:
	@if [[ "$(ENV)" == "prod" && "$(CONFIRM)" != "yes" ]]; then echo "prod needs CONFIRM=yes"; exit 1; fi

# ---------- build and check ----------
install: ## Install workspace dependencies from the lock file
	npm ci

lint: ## Type-check every workspace and validate the Cedar policies against the schema
	npm run lint
	npm run validate -w authz

test: ## CDK assertions, handler unit tests and Cedar allow/deny cases
	npm test --workspaces --if-present

build: ## Build the Next.js 16.5 app locally (deploys build it inside the container image)
	npm run build -w web

synth: ## Synthesize every stack for ENV; esbuild bundles the Lambdas, cdk-nag errors fail the synth
	$(CDK) synth --quiet

ci: install lint test synth ## What every pull request runs

synth-pipeline: ## Synthesize the pipeline with its dev, test and prod stages
	npx cdk synth --app "npx tsx infra/bin/pipeline.ts" --quiet

pipeline: ## Create the pipeline once; after that it updates itself from main
	$(CDK) deploy --app "npx tsx infra/bin/pipeline.ts" calib-pipeline --require-approval broadening

# ---------- environments ----------
region-check: ## Confirm the services this design uses exist in REGION
	@$(AWS) ssm get-parameters-by-path --path /aws/service/global-infrastructure/regions/$(REGION)/services \
	  --query 'Parameters[].Value' --output text | tr '\t' '\n' | sort > .region-services
	@for s in rds cognito-idp verifiedpermissions guardduty bedrock polly ecs stepfunctions scheduler ses kms; do \
	  grep -qx "$$s" .region-services && echo "ok       $$s" || echo "missing  $$s"; \
	done

bootstrap: ## One-time CDK bootstrap in the home region and us-east-1
	acct=$$($(AWS) sts get-caller-identity --query Account --output text); \
	$(CDK) bootstrap aws://$$acct/$(REGION) aws://$$acct/us-east-1

diff: ## Show what a deploy would change
	$(CDK) diff $(SELECT)

deploy: guard-prod ## Deploy the stacks: all ten, or STACKS=identity (with what it depends on)
	$(CDK) deploy $(SELECT) --require-approval $(if $(CI),never,broadening) --outputs-file cdk-outputs.$(ENV).json

# ---------- database ----------
db-test: ## Apply the migrations to a disposable PostgreSQL in Docker; check history and row security
	db/tests/run.sh

db-snapshot: ## Manual cluster snapshot; the migrate function also takes one before prod migrations
	id=$$($(PARAM) db/cluster-id); \
	$(AWS) rds create-db-cluster-snapshot --db-cluster-identifier $$id \
	  --db-cluster-snapshot-identifier $$id-pre-$$(date +%Y%m%d%H%M) >/dev/null; \
	$(AWS) rds wait db-cluster-snapshot-available --db-cluster-identifier $$id

db-migrate: ## Apply pending SQL files from db/migrations (every deploy also runs them through a CDK trigger)
	fn=$$($(PARAM) fn/migrate); \
	$(AWS) lambda invoke --function-name "$$fn" --cli-binary-format raw-in-base64-out \
	  --payload '{"action":"up"}' .out.json >/dev/null && jq -e '.ok' .out.json

db-status: ## List applied and pending migrations
	fn=$$($(PARAM) fn/migrate); \
	$(AWS) lambda invoke --function-name "$$fn" --cli-binary-format raw-in-base64-out \
	  --payload '{"action":"status"}' .out.json >/dev/null && jq . .out.json

seed: guard-prod ## Load the register CSV for SITE: an upsert on site and tag, logged in history
	bucket=$$($(PARAM) ops-bucket); fn=$$($(PARAM) fn/seed); \
	$(AWS) s3 cp $(SEED) "s3://$$bucket/seed/$(notdir $(SEED))" --sse aws:kms; \
	$(AWS) lambda invoke --function-name "$$fn" --cli-binary-format raw-in-base64-out \
	  --payload '{"key":"seed/$(notdir $(SEED))","site":"$(SITE)"}' .out.json >/dev/null && jq -e '.ok' .out.json

# ---------- people: Cognito users, while Entra ID is not connected ----------
user: guard-prod ## Add a person or change their access: EMAIL=you@company.com ROLE=manager SITE=holcim (or all, or holcim,fujairah); INVITE=manual prints the password instead of emailing it
	@if [[ -z "$(EMAIL)" || -z "$(ROLE)" ]]; then \
	  echo "usage: make user ENV=$(ENV) EMAIL=you@company.com ROLE=viewer|technician|quality|manager SITE=holcim|fujairah|all [INVITE=manual]"; exit 1; fi
	@ENV=$(ENV) REGION=$(REGION) PROFILE=$(PROFILE) INVITE=$(INVITE) scripts/users.sh set "$(EMAIL)" "$(ROLE)" "$(SITE)"

user-remove: guard-prod ## Stop a person signing in: EMAIL=you@company.com ends their sessions and disables the account; DELETE=yes deletes it for good
	@if [[ -z "$(EMAIL)" ]]; then echo "usage: make user-remove ENV=$(ENV) EMAIL=you@company.com [DELETE=yes]"; exit 1; fi
	@ENV=$(ENV) REGION=$(REGION) PROFILE=$(PROFILE) DELETE=$(DELETE) scripts/users.sh remove "$(EMAIL)"

user-enable: guard-prod ## Let a disabled person sign in again, with the role and sites they had: EMAIL=you@company.com
	@if [[ -z "$(EMAIL)" ]]; then echo "usage: make user-enable ENV=$(ENV) EMAIL=you@company.com"; exit 1; fi
	@ENV=$(ENV) REGION=$(REGION) PROFILE=$(PROFILE) scripts/users.sh enable "$(EMAIL)"

admin: guard-prod ## Add a super admin (up to 3), who manages people in the app and has every role at every site: EMAIL=you@company.com. No EMAIL: show who they are
	@ENV=$(ENV) REGION=$(REGION) PROFILE=$(PROFILE) scripts/users.sh admin "$(EMAIL)"

admin-remove: guard-prod ## Stop someone being a super admin and sign them out; their own role and sites apply again: EMAIL=you@company.com
	@if [[ -z "$(EMAIL)" ]]; then echo "usage: make admin-remove ENV=$(ENV) EMAIL=you@company.com"; exit 1; fi
	@ENV=$(ENV) REGION=$(REGION) PROFILE=$(PROFILE) scripts/users.sh admin-remove "$(EMAIL)"

users: ## List the people in the user pool with their status, role and sites
	@ENV=$(ENV) REGION=$(REGION) PROFILE=$(PROFILE) scripts/users.sh list

# ---------- local web app ----------
web: ## Run the web app on http://localhost:3000 with dev sign-in and the dev API; edits reload live
	@if [[ "$(ENV)" != "dev" ]]; then echo "make web runs against dev only: only dev's Cognito client accepts localhost"; exit 1; fi
	pool=$$($(PARAM) auth/user-pool-id); client=$$($(PARAM) auth/web-client-id); \
	domain=$$($(PARAM) auth/domain); api=$$($(PARAM) api/url); \
	USER_POOL_ID=$$pool USER_POOL_CLIENT_ID=$$client AUTH_DOMAIN=$$domain API_URL=$$api \
	AMPLIFY_APP_ORIGIN=http://localhost:3000 APP_ENV=$(ENV) npm run dev -w web -- --port 3000

web-demo: ## Run the dashboard on http://localhost:3000 with sample data and no AWS; /api/dev/role?r=technician switches role
	CALIB_FIXTURES=1 npm run dev -w web -- --port 3000

# ---------- AI, checks and operations ----------
ai-eval: ## Run the planner prompt against fixed cases (calls Bedrock in REGION)
	AWS_REGION=$(REGION) $(if $(PROFILE),AWS_PROFILE=$(PROFILE)) npm run eval -w ai

smoke: ## After a deploy: web health, API health, and a 401 without a token
	ENV=$(ENV) REGION=$(REGION) PROFILE=$(PROFILE) scripts/smoke.sh

release: guard-prod deploy db-snapshot db-migrate smoke ## Manual promotion from a laptop if the pipeline is down

logs: ## Tail a function's logs: make logs F=api
	fn=$$($(PARAM) fn/$(F)); \
	group=$$($(AWS) lambda get-function-configuration --function-name "$$fn" --query LoggingConfig.LogGroup --output text); \
	$(AWS) logs tail "$$group" --follow --since 15m

destroy: ## Remove a dev or test environment; the vault and snapshots are kept
	@if [[ "$(ENV)" == "prod" ]]; then echo "prod is never destroyed from make"; exit 1; fi
	$(CDK) destroy $(SELECT) --force
