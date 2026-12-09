# Calibration platform

Calibration register, certificate vault and audit planning for the Holcim capture and liquefaction plant and the
Fujairah injection site. It runs on AWS in **eu-west-2 (London)** and is deployed with the AWS CDK. One Makefile drives
laptops and the pipeline.

| Layer | What runs |
|---|---|
| Web | Next.js 16.5 (App Router, standalone server) on ECS Fargate (Graviton), behind an internal ALB, reached only through CloudFront with WAF and a VPC origin |
| Sign-in | The app's own sign-in screens with a required authenticator-app code (TOTP), run server-side against a Cognito user pool (Plus plan) that can federate Entra ID with SAML; tokens stay in HttpOnly cookies (ADR 0007); a pre-token Lambda puts `app_roles` and `app_sites` into the token |
| API | API Gateway HTTP API with a Cognito JWT authorizer, one router Lambda (Node.js 24), Cedar policies in Verified Permissions |
| Data | Aurora PostgreSQL 17 Serverless v2 through the Data API; append-only history; row-level security per site |
| Certificates | S3 vault with versioning and Object Lock (compliance mode in prod), malware scanning with GuardDuty, presigned upload and download |
| Workflows | EventBridge Scheduler in Gulf time: daily due list, weekly audit plan (Step Functions) |
| AI | Claude Opus 5.5 on Amazon Bedrock in London (`anthropic.claude-opus-5-5`), Bedrock Guardrails, Amazon Polly generative voice |
| Delivery | AWS CodePipeline built with CDK Pipelines; dev → approval → test → two sign-offs → prod; CodeBuild checks pull requests |

## Layout

```
Makefile                 every command, for laptops and CodeBuild (make help)
cdk.json                 CDK app entry and feature flags
infra/                   CDK app (TypeScript)
  bin/app.ts             direct deploys: one environment, ten stacks
  bin/pipeline.ts        the CodePipeline stack
  config/                dev.json, test.json, prod.json, pipeline.json
  lib/platform.ts        the ten stacks of one environment (used by app.ts and the pipeline stage)
  lib/pipeline-stack.ts  CodePipeline, approvals, smoke tests, pull-request checks
  lib/stacks/            edge, security, network, identity, data, api, ai, workflow, web, observability
  lib/constructs/        SecureBucket and AppFunction: the shared defaults
  lib/nag.ts             every cdk-nag acknowledgement, each with a reason
  test/                  CDK assertions; synth fails on any unacknowledged cdk-nag finding
services/
  api/router.ts          the HTTP API: register, calibrations, certificates, approvals, plans, export
  workers/               migrate, seed, pre-token, due-check, audit-planner, briefing, malware-result
  shared/                Data API client, Verified Permissions check, planner, CSV, dates
  test/                  unit tests
db/
  migrations/            V001__core.sql, V002__history_and_row_security.sql, V003__sites.sql
  seed/register.csv      the 126 Holcim instruments
  tests/                 migrations + append-only + row security on a disposable PostgreSQL (Docker)
authz/                   Cedar schema, one policy per file, validation and allow/deny tests
ai/
  prompts/audit-plan.ts  system prompt, output schema, prompt version
  evals/                 make ai-eval: fixed scenarios against Bedrock
web/                     Next.js 16.5 app: front page (/), sign-in (/sign-in, /api/auth/flow), register (/dashboard), proxy.ts
scripts/smoke.sh         post-deploy checks
scripts/param.sh         a deployed value by name (/calib/<env>/...): SSM, or the matching stack output
docs/adr, docs/runbooks  decisions and what to do when something breaks
```

## Prerequisites

- Node.js 24 (`nvm use`; the repo has `.nvmrc`), npm 10, Docker, AWS CLI v2, `jq`.
- AWS credentials for account 625239230739. Pass `PROFILE=<name>` to make, or leave it empty to use the default chain.

## Commands

```bash
make install                     # npm ci for all workspaces
make lint test                   # type-check, Cedar validation, all unit and CDK tests
make db-test                     # migrations and database rules on a throwaway PostgreSQL (Docker)
make synth ENV=dev               # synthesize; cdk-nag must pass
make diff ENV=dev
make deploy ENV=dev              # all ten stacks; prod needs CONFIRM=yes
make seed ENV=dev SITE=holcim    # load db/seed/register.csv
make user ENV=dev EMAIL=a@b.com ROLE=manager SITE=holcim   # add a person, or change their role and sites
make users ENV=dev               # everyone in the user pool, with role and sites
make user-remove ENV=dev EMAIL=a@b.com   # end their sessions and disable the account (DELETE=yes deletes it); make user-enable undoes a disable
make admin ENV=dev EMAIL=a@b.com # add a super admin (up to 3): People page, every role at every site; no EMAIL shows who they are
make admin-remove ENV=dev EMAIL=a@b.com  # stop them being a super admin and sign them out; their own role and sites apply again
make web ENV=dev                 # the web app on http://localhost:3000, signing in through dev Cognito, data from the dev API
make web-demo                    # the dashboard on http://localhost:3000 with sample data and no AWS; /api/dev/role?r=technician switches role (r=admin: a super admin)
make smoke ENV=dev
make logs ENV=dev F=api          # api, migrate, seed, pre-token, due-check, audit-planner, briefing, malware-result
make pipeline                    # create the pipeline once; it then updates itself from main
```

`cdk.context.json` records the availability zones looked up for the account; commit it so pipeline synths need no lookups.

Migrations run automatically on every deploy (a CDK trigger on the data stack); `make db-migrate` and `make db-status`
run them by hand. Prod takes a cluster snapshot before applying any migration.

Technicians and quality engineers add single instruments on the Certificates page (**Add instrument**). They choose
an existing site, one of its areas, and pin the sensor on the 3D plant. **Edit details** moves an instrument to
another area of its unit or moves its pin. `make seed` stays the way to load many instruments at once. It never
writes pins, so a reload keeps them; an unpinned instrument is placed round its area's equipment.

Sites and areas come from [web/lib/layout.ts](web/lib/layout.ts), and each area has a piece of equipment in
[web/components/pulse/plant.ts](web/components/pulse/plant.ts). The API checks against the same file. A new site or
area is therefore a code change in both files, and `npm test -w services` fails if an area has no equipment.

## First deployment

1. **Bootstrap** both regions once: `make bootstrap PROFILE=...` (eu-west-2 and us-east-1; CloudFront's WAF and
   certificates must be in us-east-1).
2. **Bedrock**: confirm Claude Opus 5.5 is enabled for the account in eu-west-2.
3. **Deploy dev**: `make deploy ENV=dev`, then `make seed ENV=dev SITE=holcim` and `make smoke ENV=dev`.
4. **People**: each environment has up to three super admins, set only from a terminal. Add yourself with `make user`
   (below), then run `make admin ENV=dev EMAIL=you@company.com`; `make admin` with no EMAIL lists them, and
   `make admin-remove` takes one off and signs them out. A super admin holds every role at every site, so they can do
   anything any user can; the four-eyes rules still apply to them as a person (no approving their own upload). Their own
   role and sites are kept and apply again if they stop being a super admin. After your next log-in, **People** appears above your name in the menu, with a
   DEV, TEST or PROD badge. There you invite people (welcome email, or a password shown once to hand over), set each
   person's role and sites, your own included, give a new temporary password, sign someone out everywhere, and disable,
   enable or delete accounts. Every change is kept in an append-only log (Activity). Disable, delete and a lost
   authenticator ask for a log-in within the last 15 minutes, and super admins can't lock themselves or each other out:
   no password, sign-out, disable or delete on a super admin's account (take them off with `make admin-remove` first). A lost or replaced phone gives the person a fresh account with the same email,
   role and sites: Cognito can't clear an authenticator in a pool that requires MFA. A new account counts as a different
   person for the four-eyes rule, so it waits until their uploads awaiting approval and open reviews are decided (delete
   waits for the same). The terminal commands stay as the backup. Without Entra metadata in the config, add each person with
   `make user ENV=dev EMAIL=name@company.com ROLE=manager SITE=holcim`. ROLE is viewer, technician, quality or
   manager. SITE is holcim, fujairah, all, or a list such as `holcim,fujairah`. A welcome email
   (services/shared/invite-email.ts, from no-reply@verificationemail.com) brings a temporary password, valid 7 days, and a
   log-in link; add `INVITE=manual` to send no email and print the password
   for you to hand over instead (run it again before first sign-in for a fresh one). At first sign-in the person sets a
   password and scans a QR code with an authenticator app. Run the same command to change someone's access; `make users` lists everyone.
   `make user-remove ENV=dev EMAIL=name@company.com` ends the person's sessions and disables the account, keeping its
   role and sites (`make user-enable` lets them back in); add `DELETE=yes` to delete the account for good. Either way,
   a page they already have open works for at most 60 more minutes, and their name stays in the history. With Entra, give
   the group names (`calib.role.manager`, `calib.site.holcim`) as app role values instead.
5. **Pipeline**: `infra/config/pipeline.json` names the repository (`varannik/CalibrationCertificates`), the folder
   this project sits in (`projectDir`), and the CodeConnections connection (`CalibrationCertificates`, eu-west-2). The
   GitHub app behind the connection must have access to the repository. Push to `main`, then run `make pipeline` once;
   after that the pipeline updates itself from `main`. Its dev stage updates the same `calib-dev-*` stacks.

### Settings in `infra/config/<env>.json`

| Setting | Default | Notes |
|---|---|---|
| `domain` | absent | `{ zoneName, hostedZoneId, appHost, authHost }`. Without it the app uses the CloudFront domain and a Cognito prefix domain. |
| `entraMetadataUrl` | absent | Entra ID SAML federation metadata URL. Without it, users are created in Cognito. |
| `alarmEmail`, `senderEmail`, `reminderRecipients` | empty | Alarms and budget mail; the company sender and who receives the due list. A deploy with `senderEmail` creates its SES identity, and SES emails a verification link to it. |
| `senderReady` | absent | Set to `true` once the `senderEmail` link is clicked and SES production access is granted for eu-west-2. Cognito then sends welcome and password emails from `senderEmail` through SES, without the built-in sender's 50-a-day limit. Until then they come from no-reply@verificationemail.com. |
| `bedrock.fallbackModelId` | absent | e.g. `eu.anthropic.claude-sonnet-5-5`. Only if processing in other EU regions is approved. |
| `accountLevel.*` | all false | CloudTrail, Security Hub, Access Analyzer, Bedrock invocation logging. Off because the account is shared; turn on in a dedicated account. |
| `natGateways` | dev 1, test 1, prod 2 | Each NAT gateway uses an Elastic IP; the account had 3 of 5 in use at the access check. |

## Before the first deploy: access and quotas

The access check on 2026-12-06 found the deploying user can create these resources through CloudFormation, but:

- It cannot assume the CDK bootstrap roles (`cdk-hnb659fds-*`). Ask for `sts:AssumeRole` on them, or deploy with a
  role that can.
- It cannot read `/calib/*` SSM parameters. `make logs`, `make seed`, `make db-*` and `make smoke` look names up with
  `scripts/param.sh`, which then reads the stack output carrying the same value (CloudFormation read is enough).
- Elastic IPs: dev, test and prod together need 4 more; with 3 of 5 used, request a quota increase or set
  `natGateways` to 0 in test until it is needed.
- VPCs: three more are needed; 2 of 5 were in use.

## Decisions to revisit

- **Node.js 24** everywhere (Lambda, container, CodeBuild). Lambda now also offers Node.js 26; cdk-nag rule L1 is
  acknowledged in `AppFunction` until the team moves all four together.
- **One account** for dev, test and prod today. The pipeline turns on cross-account artifact keys automatically once
  the accounts in the config differ.
- **Static assets** are served by the container and cached at CloudFront (`/_next/static/*`, one year), not copied to S3.
