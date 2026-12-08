import { App, Stack } from "aws-cdk-lib";
import { Match, Template } from "aws-cdk-lib/assertions";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { ROOT, loadConfig, type EnvConfig } from "../lib/config";
import { buildPlatform } from "../lib/platform";
import { PEOPLE_ACTIONS } from "../lib/stacks/api-stack";

/** Synthesizes one environment with the project's feature flags; Lambda bundling is skipped to keep tests fast. */
function synth(env: "dev" | "prod", change: Partial<EnvConfig> = {}) {
  const { context } = JSON.parse(readFileSync(path.join(ROOT, "cdk.json"), "utf8"));
  const app = new App({ context: { ...context, "aws:cdk:bundling-stacks": [] } });
  buildPlatform(app, { ...loadConfig(env), ...change });
  app.synth(); // cdk-nag runs here as a validation plugin: an unacknowledged finding throws
  const stack = (id: string) => Template.fromStack(app.node.findChild(id) as Stack);
  return { stack };
}

/** The Resource of every bedrock:InvokeModel statement in a stack's IAM policies. */
function invokeResources(t: Template): unknown[] {
  type Policy = { Properties: { PolicyDocument: { Statement: { Action: unknown; Resource: unknown }[] } } };
  return Object.values(t.findResources("AWS::IAM::Policy"))
    .flatMap((p) => (p as Policy).Properties.PolicyDocument.Statement)
    .filter((s) => s.Action === "bedrock:InvokeModel")
    .map((s) => s.Resource);
}

describe("dev environment", () => {
  const { stack } = synth("dev");

  it("passes cdk-nag (AwsSolutions) with every exception acknowledged", () => {
    // reaching this point means app.synth() did not throw
    assert.ok(true);
  });

  it("keeps certificates versioned, locked and private", () => {
    stack("data").hasResourceProperties("AWS::S3::Bucket", {
      ObjectLockEnabled: true,
      VersioningConfiguration: { Status: "Enabled" },
      ObjectLockConfiguration: { ObjectLockEnabled: "Enabled", Rule: { DefaultRetention: { Mode: "GOVERNANCE", Days: 30 } } },
      PublicAccessBlockConfiguration: { BlockPublicAcls: true, BlockPublicPolicy: true, IgnorePublicAcls: true, RestrictPublicBuckets: true },
    });
  });

  it("scans certificate uploads for malware", () => {
    stack("data").hasResourceProperties("AWS::GuardDuty::MalwareProtectionPlan", {
      ProtectedResource: { S3Bucket: { ObjectPrefixes: ["certificates/"] } },
    });
  });

  it("runs Aurora Serverless v2 with the Data API, encrypted, in isolated subnets", () => {
    stack("data").hasResourceProperties("AWS::RDS::DBCluster", {
      Engine: "aurora-postgresql",
      EnableHttpEndpoint: true,
      StorageEncrypted: true,
      ServerlessV2ScalingConfiguration: { MinCapacity: 0, MaxCapacity: 4 },
    });
  });

  it("protects every API route with the Cognito JWT authorizer except /health", () => {
    const api = stack("api");
    api.hasResourceProperties("AWS::ApiGatewayV2::Authorizer", { AuthorizerType: "JWT" });
    api.hasResourceProperties("AWS::ApiGatewayV2::Route", { RouteKey: "ANY /v1/{proxy+}", AuthorizationType: "JWT" });
    api.hasResourceProperties("AWS::ApiGatewayV2::Route", { RouteKey: "GET /health", AuthorizationType: "NONE" });
  });

  it("validates Cedar policies strictly in Verified Permissions", () => {
    const api = stack("api");
    api.hasResourceProperties("AWS::VerifiedPermissions::PolicyStore", { ValidationSettings: { Mode: "STRICT" } });
    assert.equal(Object.keys(api.findResources("AWS::VerifiedPermissions::Policy")).length, 14);
  });

  it("lets the API manage people only in its own user pool, and has a super admin group", () => {
    type Policy = { Properties: { PolicyDocument: { Statement: { Action: string | string[]; Resource: unknown }[] } } };
    const statements = Object.values(stack("api").findResources("AWS::IAM::Policy"))
      .flatMap((p) => (p as Policy).Properties.PolicyDocument.Statement)
      .filter((s) => [s.Action].flat().some((a) => a.startsWith("cognito-idp:")));
    assert.equal(statements.length, 1);
    assert.deepEqual([statements[0].Action].flat().sort(), PEOPLE_ACTIONS.map((a) => `cognito-idp:${a}`).sort());
    assert.doesNotMatch(JSON.stringify(statements[0].Resource), /\*/);
    stack("identity").hasResourceProperties("AWS::Cognito::UserPoolGroup", { GroupName: "calib.admin" });
    stack("api").hasResourceProperties("AWS::Lambda::Function", {
      Environment: { Variables: Match.objectLike({ USER_POOL_ID: Match.anyValue(), INVITE_SENDER: "" }) },
    });
  });

  it("keeps Cognito's own email sender until an SES sender is ready", () => {
    const pool = Object.values(stack("identity").findResources("AWS::Cognito::UserPool"))[0] as { Properties: { EmailConfiguration?: { EmailSendingAccount?: string } } };
    assert.notEqual(pool.Properties.EmailConfiguration?.EmailSendingAccount, "DEVELOPER");
    stack("identity").resourceCountIs("AWS::SES::EmailIdentity", 0);
  });

  it("lets the API call only Haiku 4.5 through the EU profile, for Ask, until Opus 5.5 is granted", () => {
    const resources = invokeResources(stack("api"));
    assert.equal(resources.length, 1);
    const arns = JSON.stringify(resources[0]);
    assert.match(arns, /inference-profile\/eu\.anthropic\.claude-haiku-4-5-20251001-v1:0/);
    assert.match(arns, /bedrock:eu-\*::foundation-model\/anthropic\.claude-haiku-4-5-20251001-v1:0/);
    assert.doesNotMatch(arns, /opus/);
  });

  it("does not send an effort to a model that rejects it", () => {
    stack("ai").hasResourceProperties("AWS::Lambda::Function", {
      Environment: { Variables: Match.objectLike({ BEDROCK_MODEL_ID: "eu.anthropic.claude-haiku-4-5-20251001-v1:0", BEDROCK_EFFORT: "" }) },
    });
  });

  it("uses the Cognito Plus plan with MFA, token customisation and the welcome email", () => {
    stack("identity").hasResourceProperties("AWS::Cognito::UserPool", {
      UserPoolTier: "PLUS",
      MfaConfiguration: "ON",
      LambdaConfig: { PreTokenGenerationConfig: { LambdaVersion: "V2_0" }, CustomMessage: Match.anyValue() },
    });
  });

  it("serves the web app only through CloudFront with WAF and a VPC origin", () => {
    stack("network").hasResourceProperties("AWS::CloudFront::Distribution", {
      DistributionConfig: Match.objectLike({ WebACLId: Match.anyValue(), Origins: [Match.objectLike({ VpcOriginConfig: Match.anyValue() })] }),
    });
    stack("network").hasResourceProperties("AWS::ElasticLoadBalancingV2::LoadBalancer", { Scheme: "internal" });
  });

  it("forwards the viewer's host so Next.js accepts Server Actions behind CloudFront", () => {
    const net = stack("network");
    net.hasResourceProperties("AWS::CloudFront::Function", { FunctionCode: Match.stringLikeRegexp("x-forwarded-host") });
    net.hasResourceProperties("AWS::CloudFront::Distribution", {
      DistributionConfig: Match.objectLike({
        DefaultCacheBehavior: Match.objectLike({ FunctionAssociations: [Match.objectLike({ EventType: "viewer-request" })] }),
      }),
    });
  });

  it("calls Bedrock from eu-west-2", () => {
    stack("ai").hasResourceProperties("AWS::Lambda::Function", {
      Environment: { Variables: Match.objectLike({ BEDROCK_REGION: "eu-west-2" }) },
    });
  });

  it("schedules reminders and the weekly plan in Gulf time", () => {
    stack("workflow").hasResourceProperties("AWS::Scheduler::Schedule", { ScheduleExpressionTimezone: "Asia/Dubai", ScheduleExpression: "cron(0 6 * * ? *)" });
    stack("workflow").hasResourceProperties("AWS::Scheduler::Schedule", { ScheduleExpressionTimezone: "Asia/Dubai", ScheduleExpression: "cron(0 7 ? * MON *)" });
  });

  it("lets the app's own sign-in screens use password sign-in, with 15 minutes per step", () => {
    stack("identity").hasResourceProperties("AWS::Cognito::UserPoolClient", {
      ExplicitAuthFlows: Match.arrayWith(["ALLOW_USER_PASSWORD_AUTH", "ALLOW_USER_SRP_AUTH", "ALLOW_REFRESH_TOKEN_AUTH"]),
      AuthSessionValidity: 15,
    });
  });

  it("lets make web sign in from localhost in dev", () => {
    stack("identity").hasResourceProperties("AWS::Cognito::UserPoolClient", {
      CallbackURLs: Match.arrayWith(["http://localhost:3000/api/auth/sign-in-callback"]),
      LogoutURLs: Match.arrayWith(["http://localhost:3000/api/auth/sign-out-callback"]),
    });
  });

  it("tells the seed function which sites exist", () => {
    stack("data").hasResourceProperties("AWS::Lambda::Function", {
      Environment: { Variables: Match.objectLike({ OPS_BUCKET: Match.anyValue(), SITES: "holcim,fujairah" }) },
    });
  });
});

describe("prod environment", () => {
  const { stack } = synth("prod");

  it("locks certificates in compliance mode for the configured retention", () => {
    stack("data").hasResourceProperties("AWS::S3::Bucket", {
      ObjectLockConfiguration: { ObjectLockEnabled: "Enabled", Rule: { DefaultRetention: { Mode: "COMPLIANCE", Days: 3650 } } },
    });
  });

  it("protects the database from deletion and keeps a reader", () => {
    const data = stack("data");
    data.hasResourceProperties("AWS::RDS::DBCluster", { DeletionProtection: true });
    data.resourceCountIs("AWS::RDS::DBInstance", 2);
  });

  it("copies backups to a logically air-gapped vault", () => {
    stack("data").resourceCountIs("AWS::Backup::LogicallyAirGappedBackupVault", 1);
  });

  it("returns from sign-in only to the app's own address, never localhost", () => {
    const clients = stack("identity").findResources("AWS::Cognito::UserPoolClient");
    assert.ok(Object.keys(clients).length > 0);
    assert.ok(!JSON.stringify(clients).includes("localhost"));
  });

  it("calls only Opus 5.5 by its bare ID, processed in London", () => {
    for (const name of ["api", "ai"] as const) {
      const arns = JSON.stringify(invokeResources(stack(name)));
      assert.match(arns, /bedrock:eu-west-2::foundation-model\/anthropic\.claude-opus-5-5/);
      assert.doesNotMatch(arns, /inference-profile|eu-\*/);
    }
    stack("ai").hasResourceProperties("AWS::Lambda::Function", {
      Environment: { Variables: Match.objectLike({ BEDROCK_MODEL_ID: "anthropic.claude-opus-5-5", BEDROCK_EFFORT: "medium" }) },
    });
  });
});

describe("company email sender", () => {
  const sender = "calibration@example.com";

  it("creates the SES identity first and keeps Cognito's sender until it is marked ready", () => {
    const identity = synth("dev", { senderEmail: sender }).stack("identity");
    identity.hasResourceProperties("AWS::SES::EmailIdentity", { EmailIdentity: sender });
    const pool = Object.values(identity.findResources("AWS::Cognito::UserPool"))[0] as { Properties: { EmailConfiguration?: unknown } };
    assert.equal(pool.Properties.EmailConfiguration, undefined);
  });

  it("sends Cognito's emails through SES from the company address once ready", () => {
    const { stack } = synth("dev", { senderEmail: sender, senderReady: true });
    stack("identity").hasResourceProperties("AWS::Cognito::UserPool", {
      EmailConfiguration: Match.objectLike({ EmailSendingAccount: "DEVELOPER", From: Match.stringLikeRegexp(sender) }),
    });
    stack("api").hasResourceProperties("AWS::Lambda::Function", { Environment: { Variables: Match.objectLike({ INVITE_SENDER: sender }) } });
  });
});
