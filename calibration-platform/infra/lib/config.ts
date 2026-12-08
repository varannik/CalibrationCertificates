import { readFileSync } from "node:fs";
import path from "node:path";

/** Repository root: Lambda entries, SQL migrations and the web Dockerfile are resolved from here. */
export const ROOT = path.resolve(__dirname, "../..");

export const HOME_REGION = "eu-west-2"; // London: data, compute and Bedrock processing stay in the UK

export type EnvName = "dev" | "test" | "prod";

export interface DomainConfig {
  /** Public hosted zone in this account, for example "calibration.example.com". */
  zoneName: string;
  hostedZoneId: string;
  /** Host name of the web app, for example "app.calibration.example.com". */
  appHost: string;
  /** Host name of the Cognito sign-in pages, for example "auth.calibration.example.com". */
  authHost: string;
}

export interface EnvConfig {
  name: EnvName;
  account: string;
  region: string;
  prod: boolean;
  /** Optional. Without it the app is served on the CloudFront domain and sign-in on a Cognito prefix domain. */
  domain?: DomainConfig;
  /** Optional. Entra ID federation metadata URL. Without it, users are created in Cognito and put in groups. */
  entraMetadataUrl?: string;
  /** Optional. Receives alarms and the budget warning. */
  alarmEmail?: string;
  /**
   * Optional. The company address that sends reminders, briefings and, once senderReady is true, the welcome emails.
   * A deploy with it set creates the SES identity, and SES emails a verification link to the address.
   */
  senderEmail?: string;
  /**
   * Set to true after the senderEmail verification link is clicked (and SES production access is granted). Cognito then
   * sends welcome and password emails from senderEmail through SES, without the built-in sender's 50-a-day limit.
   * While false or absent, they come from no-reply@verificationemail.com.
   */
  senderReady?: boolean;
  /** People who receive the daily due-list and weekly briefing e-mails. */
  reminderRecipients: string[];
  sites: string[];
  natGateways: number;
  web: { minTasks: number; maxTasks: number; cpu: number; memoryMiB: number };
  db: { minAcu: number; maxAcu: number; readers: number };
  /** Object Lock retention for certificate files: governance mode outside prod, compliance mode in prod. */
  vaultRetentionDays: number;
  logRetentionDays: number;
  monthlyBudgetUsd: number;
  bedrock: {
    /**
     * A bare ID ("anthropic.claude-opus-5-5") is processed in eu-west-2. An "eu." inference profile is processed in
     * EU regions; dev uses one until the account is entitled to Opus 5.5 (ADR 0001). Prod must use a bare ID.
     */
    modelId: string;
    /** Effort for the weekly planner. Leave it out for a model that does not take it, such as Haiku 4.5. */
    effort?: "low" | "medium" | "high";
    /** Optional EU cross-region inference profile, used only when the primary model declines. Needs approval for EU processing. */
    fallbackModelId?: string;
    /** Amazon Polly voice for the spoken briefing (generative engine). */
    voiceId: string;
  };
  /**
   * Account-wide services. Off by default because the account is shared with other workloads;
   * switch them on in accounts that belong to this platform alone.
   */
  accountLevel: {
    cloudTrail: boolean;
    securityHub: boolean;
    accessAnalyzer: boolean;
    bedrockInvocationLogging: boolean;
  };
  /** GuardDuty Malware Protection for S3 on the certificate vault (a per-bucket plan, not account-wide). */
  malwareScan: boolean;
}

export interface PipelineConfig {
  account: string;
  region: string;
  /** GitHub repository as "owner/name". */
  repo: string;
  /** Where this project sits in the repository: "." at the root, or a folder such as "calibration-platform". */
  projectDir: string;
  branch: string;
  /** CodeConnections connection to GitHub, already authorised in the console. */
  connectionArn: string;
  /** Run `make ci` on pull requests with a CodeBuild webhook. */
  pullRequestChecks: boolean;
}

const ACCOUNT = /^\d{12}$/;

/**
 * Construct id of the pipeline stack. Laptop deploys nest their stage under a construct with the same id, so both
 * paths give every resource the same construct path (calib-pipeline/<env>/<stack>/...). CDK derives some names from
 * that path (the scaling policy, the DB secret's logical id, rotation functions), and they must not change between
 * a laptop deploy and a pipeline deploy.
 */
export const PIPELINE_ID = "calib-pipeline";

function read<T>(file: string): T {
  return JSON.parse(readFileSync(path.join(ROOT, "infra", "config", file), "utf8")) as T;
}

export function loadConfig(name: string): EnvConfig {
  if (!["dev", "test", "prod"].includes(name)) throw new Error(`Unknown environment "${name}"; use dev, test or prod`);
  const cfg = read<EnvConfig>(`${name}.json`);
  if (cfg.name !== name) throw new Error(`${name}.json declares name "${cfg.name}"`);
  if (!ACCOUNT.test(cfg.account)) throw new Error(`${name}.json: account must be 12 digits`);
  if (cfg.region !== HOME_REGION) throw new Error(`${name}.json: region must be ${HOME_REGION}`);
  if (cfg.prod !== (name === "prod")) throw new Error(`${name}.json: prod flag does not match the environment`);
  if (cfg.prod && cfg.vaultRetentionDays < 365) throw new Error("prod.json: keep certificates for at least 365 days");
  if (cfg.prod && !cfg.bedrock.modelId.startsWith("anthropic.")) {
    throw new Error("prod.json: bedrock.modelId must be a bare model ID, processed in London (ADR 0001)");
  }
  if (cfg.sites.length === 0) throw new Error(`${name}.json: list at least one site`);
  if (cfg.senderReady && !cfg.senderEmail) throw new Error(`${name}.json: senderReady needs senderEmail`);
  return cfg;
}

export function loadPipelineConfig(): PipelineConfig & { envs: Record<EnvName, EnvConfig> } {
  const p = read<PipelineConfig>("pipeline.json");
  if (!ACCOUNT.test(p.account)) throw new Error("pipeline.json: account must be 12 digits");
  if (!/^[\w.-]+\/[\w.-]+$/.test(p.repo)) throw new Error('pipeline.json: repo must be "owner/name"');
  if (!/^(\.|[\w-][\w.-]*(\/[\w-][\w.-]*)*)$/.test(p.projectDir ?? "")) {
    throw new Error('pipeline.json: projectDir must be "." or a relative folder such as "calibration-platform"');
  }
  if (!/^arn:aws:(codeconnections|codestar-connections):[a-z0-9-]+:\d{12}:connection\/[0-9a-f-]{36}$/.test(p.connectionArn)) {
    throw new Error("pipeline.json: connectionArn must be a CodeConnections connection ARN (console: Developer Tools > Connections)");
  }
  return { ...p, envs: { dev: loadConfig("dev"), test: loadConfig("test"), prod: loadConfig("prod") } };
}

/** Resource name prefix, e.g. "calib-dev". */
export const prefix = (cfg: EnvConfig) => `calib-${cfg.name}`;
