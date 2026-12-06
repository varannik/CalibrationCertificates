import { Duration, RemovalPolicy, Stack, StackProps } from "aws-cdk-lib";
import * as ec2 from "aws-cdk-lib/aws-ec2";
import * as ecrAssets from "aws-cdk-lib/aws-ecr-assets";
import * as ecs from "aws-cdk-lib/aws-ecs";
import * as elbv2 from "aws-cdk-lib/aws-elasticloadbalancingv2";
import * as logs from "aws-cdk-lib/aws-logs";
import { Construct } from "constructs";
import { ROOT, prefix, type EnvConfig } from "../config";
import { nag } from "../nag";
import type { ApiStack } from "./api-stack";
import type { IdentityStack } from "./identity-stack";
import type { NetworkStack } from "./network-stack";

export interface WebStackProps extends StackProps {
  cfg: EnvConfig;
  network: NetworkStack;
  identity: IdentityStack;
  api: ApiStack;
}

const PORT = 3000;

/** The Next.js 16.5 app as a standalone Node.js server on Fargate (Graviton), behind the internal ALB. */
export class WebStack extends Stack {
  readonly service: ecs.FargateService;

  constructor(scope: Construct, id: string, props: WebStackProps) {
    super(scope, id, props);
    const { cfg, network, identity, api } = props;
    const p = prefix(cfg);

    const cluster = new ecs.Cluster(this, "Cluster", {
      clusterName: `${p}-web`,
      vpc: network.vpc,
      containerInsightsV2: ecs.ContainerInsights.ENHANCED,
    });

    const image = ecs.ContainerImage.fromAsset(ROOT, {
      file: "web/Dockerfile",
      platform: ecrAssets.Platform.LINUX_ARM64,
      // the build context is the repository root (for the npm workspace lock file); .dockerignore keeps it small
    });

    const task = new ecs.FargateTaskDefinition(this, "Task", {
      cpu: cfg.web.cpu,
      memoryLimitMiB: cfg.web.memoryMiB,
      runtimePlatform: { cpuArchitecture: ecs.CpuArchitecture.ARM64, operatingSystemFamily: ecs.OperatingSystemFamily.LINUX },
    });
    task.addContainer("web", {
      image,
      portMappings: [{ containerPort: PORT }],
      readonlyRootFilesystem: false, // Next.js writes its image and fetch caches under .next/cache
      logging: ecs.LogDrivers.awsLogs({
        streamPrefix: "web",
        logGroup: new logs.LogGroup(this, "Logs", {
          retention: cfg.logRetentionDays as logs.RetentionDays,
          // kept even when a failed first deploy rolls the stack back, so the container output can still be read
          removalPolicy: RemovalPolicy.RETAIN,
        }),
      }),
      environment: {
        NODE_ENV: "production",
        PORT: String(PORT),
        APP_ENV: cfg.name,
        AMPLIFY_APP_ORIGIN: network.appUrl,
        API_URL: api.apiUrl,
        USER_POOL_ID: identity.userPool.userPoolId,
        USER_POOL_CLIENT_ID: identity.webClient.userPoolClientId,
        AUTH_DOMAIN: identity.authDomain,
      },
      healthCheck: {
        command: ["CMD-SHELL", `node -e "fetch('http://127.0.0.1:${PORT}/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"`],
        interval: Duration.seconds(30),
        timeout: Duration.seconds(5),
        startPeriod: Duration.seconds(30),
      },
    });

    const serviceSecurityGroup = new ec2.SecurityGroup(this, "ServiceSecurityGroup", {
      vpc: network.vpc,
      description: "Next.js tasks: inbound only from the internal ALB",
      allowAllOutbound: true, // Cognito, the API and AWS endpoints over the NAT gateway
    });
    serviceSecurityGroup.addIngressRule(network.albSecurityGroup, ec2.Port.tcp(PORT), "ALB to Next.js");

    this.service = new ecs.FargateService(this, "Service", {
      serviceName: `${p}-web`,
      cluster,
      taskDefinition: task,
      desiredCount: cfg.web.minTasks,
      minHealthyPercent: 100,
      maxHealthyPercent: 200,
      securityGroups: [serviceSecurityGroup],
      vpcSubnets: { subnetType: ec2.SubnetType.PRIVATE_WITH_EGRESS },
      assignPublicIp: false,
      circuitBreaker: { enable: true, rollback: true },
      enableExecuteCommand: false,
    });
    const scaling = this.service.autoScaleTaskCount({ minCapacity: cfg.web.minTasks, maxCapacity: cfg.web.maxTasks });
    scaling.scaleOnCpuUtilization("Cpu", { targetUtilizationPercent: 60 });

    const targetGroup = new elbv2.ApplicationTargetGroup(this, "Targets", {
      vpc: network.vpc,
      port: PORT,
      protocol: elbv2.ApplicationProtocol.HTTP,
      targetType: elbv2.TargetType.IP,
      targets: [this.service],
      deregistrationDelay: Duration.seconds(30),
      healthCheck: { path: "/api/health", healthyHttpCodes: "200", interval: Duration.seconds(15) },
    });
    new elbv2.ApplicationListenerRule(this, "Forward", {
      listener: network.listener,
      priority: 10,
      conditions: [elbv2.ListenerCondition.pathPatterns(["/*"])],
      action: elbv2.ListenerAction.forward([targetGroup]),
    });

    nag.resource(task, [
      { id: "AwsSolutions-ECS2", reason: "Environment variables hold only public identifiers and URLs; there are no secrets in the web tier" },
    ]);
    nag.resource(task.obtainExecutionRole(), [
      { id: "AwsSolutions-IAM5[Resource::*]", reason: "ecr:GetAuthorizationToken has no resource-level permissions; image pulls are scoped to the asset repository" },
    ]);
  }
}
