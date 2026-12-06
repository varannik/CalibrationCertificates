import { Duration, RemovalPolicy } from "aws-cdk-lib";
import * as lambda from "aws-cdk-lib/aws-lambda";
import * as nodejs from "aws-cdk-lib/aws-lambda-nodejs";
import * as logs from "aws-cdk-lib/aws-logs";
import * as ssm from "aws-cdk-lib/aws-ssm";
import { Construct } from "constructs";
import path from "node:path";
import { ROOT, type EnvConfig } from "../config";
import { nag } from "../nag";

/**
 * Node.js 24 everywhere: Lambda, the web container (node:24-slim), CodeBuild (`n 24`) and .nvmrc.
 * Lambda also offers Node.js 26; move all four together when the team schedules it.
 */
export const NODE_RUNTIME = lambda.Runtime.NODEJS_24_X;

export interface AppFunctionProps extends Omit<nodejs.NodejsFunctionProps, "entry" | "runtime" | "architecture" | "logGroup"> {
  cfg: EnvConfig;
  /** Handler file relative to the repository root, e.g. "services/api/router.ts". */
  entry: string;
  /** Short name used in /calib/<env>/fn/<name> so `make logs F=<name>` can find it. */
  shortName: string;
  /** Extra files copied next to the bundle, relative to the repository root, e.g. "db/migrations". */
  copy?: { from: string; to: string }[];
}

/**
 * A Lambda function with the defaults every handler here shares: Node.js 24 on Graviton, the AWS SDK bundled at a
 * pinned version, JSON logs with a retention period, X-Ray tracing, and its name published in SSM for the Makefile.
 */
export class AppFunction extends nodejs.NodejsFunction {
  constructor(scope: Construct, id: string, props: AppFunctionProps) {
    const { cfg, entry, shortName, copy, environment, bundling, ...rest } = props;
    const logGroup = new logs.LogGroup(scope, `${id}Logs`, {
      retention: cfg.logRetentionDays as logs.RetentionDays,
      removalPolicy: cfg.prod ? RemovalPolicy.RETAIN : RemovalPolicy.DESTROY,
    });
    super(scope, id, {
      entry: path.join(ROOT, entry),
      projectRoot: ROOT,
      depsLockFilePath: path.join(ROOT, "package-lock.json"),
      runtime: NODE_RUNTIME,
      architecture: lambda.Architecture.ARM_64,
      memorySize: 512,
      timeout: Duration.seconds(30),
      tracing: lambda.Tracing.ACTIVE,
      loggingFormat: lambda.LoggingFormat.JSON,
      applicationLogLevelV2: lambda.ApplicationLogLevel.INFO,
      systemLogLevelV2: lambda.SystemLogLevel.WARN,
      logGroup,
      environment: {
        NODE_OPTIONS: "--enable-source-maps",
        APP_ENV: cfg.name,
        POWERTOOLS_SERVICE_NAME: `calib-${shortName}`,
        ...environment,
      },
      bundling: {
        minify: true,
        sourceMap: true,
        target: "node24",
        externalModules: [], // bundle the AWS SDK too, so every function runs the version in package-lock.json
        commandHooks: copy?.length
          ? {
              beforeBundling: () => [],
              beforeInstall: () => [],
              afterBundling: (inputDir: string, outputDir: string) =>
                copy.map(({ from, to }) => `cp -R "${path.join(inputDir, from)}" "${path.join(outputDir, to)}"`),
            }
          : undefined,
        ...bundling,
      },
      ...rest,
    });
    nag.resource(this, [
      { id: "AwsSolutions-L1", reason: "Pinned to Node.js 24 LTS to match the web container and build image; see NODE_RUNTIME" },
    ]);
    new ssm.StringParameter(this, "Name", {
      parameterName: `/calib/${cfg.name}/fn/${shortName}`,
      stringValue: this.functionName,
      description: `Function behind make logs F=${shortName}`,
    });
  }
}
