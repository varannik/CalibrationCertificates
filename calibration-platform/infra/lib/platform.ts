import { CfnOutput, Environment, Tags, Validations } from "aws-cdk-lib";
import { AwsSolutionsChecks } from "cdk-nag";
import { Construct } from "constructs";
import { prefix, type EnvConfig } from "./config";
import {
  AiStack, ApiStack, DataStack, EdgeStack, IdentityStack, NetworkStack, ObservabilityStack, SecurityStack, WebStack, WorkflowStack,
} from "./stacks";

export interface Platform {
  apiUrl: CfnOutput;
  webUrl: CfnOutput;
}

/**
 * The ten stacks of one environment. Used by bin/app.ts (laptop deploys into an App) and by CalibrationStage
 * (pipeline deploys into a Stage). Stack names are explicit, so both paths update the same CloudFormation stacks.
 */
export function buildPlatform(scope: Construct, cfg: EnvConfig): Platform {
  const p = prefix(cfg);
  const env: Environment = { account: cfg.account, region: cfg.region }; // eu-west-2, London
  const named = (id: string) => ({ stackName: `${p}-${id}`, terminationProtection: cfg.prod });

  // CloudFront's web ACL and certificates must live in us-east-1
  const edge = new EdgeStack(scope, "edge", { ...named("edge"), env: { account: cfg.account, region: "us-east-1" }, crossRegionReferences: true, cfg });
  const security = new SecurityStack(scope, "security", { ...named("security"), env, cfg });
  const network = new NetworkStack(scope, "network", {
    ...named("network"), env, crossRegionReferences: true, cfg,
    webAclArn: edge.webAclArn,
    appCertificate: edge.appCertificate,
  });
  const identity = new IdentityStack(scope, "identity", {
    ...named("identity"), env, crossRegionReferences: true, cfg,
    appUrl: network.appUrl,
    authCertificate: edge.authCertificate,
  });
  const data = new DataStack(scope, "data", { ...named("data"), env, cfg, vpc: network.vpc, keys: security.keys, appUrl: network.appUrl });
  const api = new ApiStack(scope, "api", { ...named("api"), env, cfg, identity, data });
  const ai = new AiStack(scope, "ai", { ...named("ai"), env, cfg, data });
  const workflow = new WorkflowStack(scope, "workflow", { ...named("workflow"), env, cfg, data, ai });
  const web = new WebStack(scope, "web", { ...named("web"), env, cfg, network, identity, api }); // Next.js 16.5 on Fargate
  new ObservabilityStack(scope, "observability", { ...named("observability"), env, cfg, network, data, api, ai, workflow, web });

  Tags.of(scope).add("project", "calibration");
  Tags.of(scope).add("environment", cfg.name);
  // cdk-nag 3 runs as a CDK policy-validation plugin: any unacknowledged finding stops the synth
  Validations.of(scope).addPlugins(new AwsSolutionsChecks(scope, { verbose: true }));

  return { apiUrl: api.apiUrlOutput, webUrl: network.appUrlOutput };
}
