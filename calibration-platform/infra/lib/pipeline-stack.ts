import { Stack, StackProps } from "aws-cdk-lib";
import * as codebuild from "aws-cdk-lib/aws-codebuild";
import * as iam from "aws-cdk-lib/aws-iam";
import { CodePipeline, CodePipelineSource, ManualApprovalStep, ShellStep } from "aws-cdk-lib/pipelines";
import { Construct } from "constructs";
import path from "node:path";
import { CalibrationStage } from "./calibration-stage";
import type { EnvConfig, EnvName, PipelineConfig } from "./config";
import { nag } from "./nag";

export interface PipelineStackProps extends StackProps {
  cfg: PipelineConfig & { envs: Record<EnvName, EnvConfig> };
}

/** Graviton build image: the web container is built for ARM64 natively, with no emulation. */
const BUILD_IMAGE = codebuild.LinuxArmBuildImage.AMAZON_LINUX_2023_STANDARD_3_0;
const NODE = "n 24"; // Node.js 24 on the CodeBuild image

/**
 * AWS CodePipeline built with CDK Pipelines. A push to main runs `make install lint test` and synthesizes the
 * three environments; dev deploys straight away, test after one approval, prod after two sign-offs.
 * The pipeline updates itself first whenever this file changes.
 */
export class PipelineStack extends Stack {
  constructor(scope: Construct, id: string, props: PipelineStackProps) {
    super(scope, id, props);
    const { cfg } = props;
    const [owner, repoName] = cfg.repo.split("/");
    // The project can sit in a folder of the repository (projectDir). Builds start at the repository root, so every
    // command runs through make -C, which also does not depend on CodeBuild keeping a `cd` between commands.
    const dir = cfg.projectDir;
    const make = (targets: string) => `make -C ${dir} ${targets}`;

    // GitHub stays the code host; CodeConnections brings each push in, with no keys or tokens stored here
    const source = CodePipelineSource.connection(cfg.repo, cfg.branch, { connectionArn: cfg.connectionArn });

    const accounts = new Set([cfg.account, ...Object.values(cfg.envs).map((e) => e.account)]);
    const pipeline = new CodePipeline(this, "Pipeline", {
      pipelineName: "calibration-platform",
      crossAccountKeys: accounts.size > 1, // a KMS key for artifacts only once environments live in other accounts
      codeBuildDefaults: { buildEnvironment: { buildImage: BUILD_IMAGE, computeType: codebuild.ComputeType.MEDIUM } },
      synth: new ShellStep("Synth", {
        input: source,
        installCommands: [NODE],
        commands: [make("install lint test"), make("synth-pipeline")],
        primaryOutputDirectory: path.posix.join(dir, "cdk.out"),
      }),
    });

    const stage = (name: EnvName) =>
      new CalibrationStage(this, name, { env: { account: cfg.envs[name].account, region: cfg.envs[name].region }, cfg: cfg.envs[name] });
    const smoke = (s: CalibrationStage) =>
      new ShellStep(`Smoke-${s.stageName}`, {
        input: source,
        installCommands: [NODE],
        envFromCfnOutputs: { API_URL: s.apiUrl, WEB_URL: s.webUrl },
        commands: [`./${path.posix.join(dir, "scripts/smoke.sh")}`], // web health, API health, a 401 without a token
      });

    const dev = stage("dev");
    pipeline.addStage(dev, { post: [smoke(dev)] });

    const test = stage("test");
    pipeline.addStage(test, { pre: [new ManualApprovalStep("PromoteToTest")], post: [smoke(test)] });

    const prod = stage("prod");
    const qualitySignOff = new ManualApprovalStep("QualitySignOff", { comment: "UAT passed in test" });
    const cloudLeadSignOff = new ManualApprovalStep("CloudLeadSignOff", { comment: "Change reviewed" });
    cloudLeadSignOff.addStepDependency(qualitySignOff); // quality first, then the cloud lead
    pipeline.addStage(prod, { pre: [qualitySignOff, cloudLeadSignOff], post: [smoke(prod)] });

    pipeline.buildPipeline();

    // CodePipeline adds a support stack in us-east-1 for the edge stage's artifacts (a replication bucket)
    for (const child of this.node.root.node.children) {
      if (child instanceof Stack && child.node.id.startsWith("cross-region-stack-")) {
        nag.stack(child, [
          { id: "AwsSolutions-S1", reason: "CodePipeline's cross-region replication bucket holds short-lived build artifacts only" },
        ]);
      }
    }

    // Pull requests: `make ci`, with the result reported on the pull request. The project authenticates with the same
    // CodeConnections connection (Source.Auth), so no account-wide GitHub credential is imported or replaced.
    if (cfg.pullRequestChecks) {
      const pr = new codebuild.Project(this, "PullRequestChecks", {
        projectName: "calibration-platform-pr",
        description: "make ci on every pull request to main",
        source: codebuild.Source.gitHub({
          owner,
          repo: repoName,
          reportBuildStatus: true,
          webhook: true,
          webhookFilters: [
            codebuild.FilterGroup.inEventOf(
              codebuild.EventAction.PULL_REQUEST_CREATED,
              codebuild.EventAction.PULL_REQUEST_UPDATED,
              codebuild.EventAction.PULL_REQUEST_REOPENED,
            ).andBaseBranchIs(cfg.branch),
          ],
        }),
        environment: { buildImage: BUILD_IMAGE, computeType: codebuild.ComputeType.MEDIUM },
        buildSpec: codebuild.BuildSpec.fromObject({
          version: "0.2",
          phases: { install: { commands: [NODE] }, build: { commands: [make("ci")] } },
          cache: { paths: ["/root/.npm/**/*"] },
        }),
        cache: codebuild.Cache.local(codebuild.LocalCacheMode.CUSTOM),
      });
      const project = pr.node.defaultChild as codebuild.CfnProject;
      project.addPropertyOverride("Source.Auth", { Type: "CODECONNECTIONS", Resource: cfg.connectionArn });
      // When CodeBuild creates the project it checks that the project's role may use the connection, so that permission
      // is a policy of its own that the project waits for. (The role's default policy can't be waited for: it names
      // the project's log group, so CloudFormation creates it after the project.)
      if (!pr.role) throw new Error("PullRequestChecks: expected a project role");
      const connectionPolicy = new iam.Policy(this, "PullRequestChecksConnection", {
        roles: [pr.role],
        statements: [new iam.PolicyStatement({
          actions: [
            "codeconnections:GetConnection", "codeconnections:GetConnectionToken", "codeconnections:UseConnection",
            "codestar-connections:GetConnection", "codestar-connections:GetConnectionToken", "codestar-connections:UseConnection",
          ],
          resources: [cfg.connectionArn],
        })],
      });
      project.addResourceDependency(connectionPolicy.node.defaultChild as iam.CfnPolicy);
      nag.resource(pr, [
        { id: "AwsSolutions-CB4", reason: "Build outputs are not kept; the project only reports pass or fail on the pull request" },
        { id: "AwsSolutions-IAM5", reason: "CDK grants CodeBuild its own log group and report-group wildcards" },
      ]);
    }

    nag.stack(this, [
      { id: "AwsSolutions-IAM5", reason: "CDK Pipelines generates role policies for its artifact bucket, CDK bootstrap roles and build logs" },
      { id: "AwsSolutions-S1", reason: "The pipeline artifact bucket is created by CDK Pipelines; artifacts are short-lived build outputs" },
      { id: "AwsSolutions-CB4", reason: "CDK Pipelines build projects use the artifact bucket's encryption" },
      { id: "AwsSolutions-KMS5", reason: "Created by CDK Pipelines for cross-account artifacts" },
    ]);
  }
}
