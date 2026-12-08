import { CfnOutput, Duration, RemovalPolicy, Stack, StackProps } from "aws-cdk-lib";
import * as apigwv2 from "aws-cdk-lib/aws-apigatewayv2";
import { HttpUserPoolAuthorizer } from "aws-cdk-lib/aws-apigatewayv2-authorizers";
import { HttpLambdaIntegration } from "aws-cdk-lib/aws-apigatewayv2-integrations";
import * as iam from "aws-cdk-lib/aws-iam";
import * as logs from "aws-cdk-lib/aws-logs";
import * as avp from "aws-cdk-lib/aws-verifiedpermissions";
import { Construct } from "constructs";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { invokeArns } from "../bedrock";
import { ROOT, prefix, type EnvConfig } from "../config";
import { AppFunction } from "../constructs/app-function";
import { publishValue } from "../constructs/published-value";
import { nag } from "../nag";
import { CERT_PREFIX, type DataStack } from "./data-stack";
import type { IdentityStack } from "./identity-stack";

/** What the People page asks of Cognito; nothing else, and only on this environment's pool. */
export const PEOPLE_ACTIONS = [
  "ListUsers", "ListUsersInGroup", "AdminGetUser", "AdminListGroupsForUser", "AdminCreateUser", "AdminAddUserToGroup",
  "AdminRemoveUserFromGroup", "AdminSetUserPassword", "AdminUserGlobalSignOut", "AdminDisableUser",
  "AdminEnableUser", "AdminDeleteUser",
];

export interface ApiStackProps extends StackProps {
  cfg: EnvConfig;
  identity: IdentityStack;
  data: DataStack;
}

/**
 * HTTP API with a Cognito JWT authorizer in front of one router function. Every request is also checked against the
 * Cedar policies in Verified Permissions, and every query runs as app_rw with the caller's sites (row-level security).
 */
export class ApiStack extends Stack {
  readonly api: apigwv2.HttpApi;
  readonly router: AppFunction;
  readonly apiUrl: string;
  readonly apiUrlOutput: CfnOutput;
  readonly policyStoreId: string;

  constructor(scope: Construct, id: string, props: ApiStackProps) {
    super(scope, id, props);
    const { cfg, identity, data } = props;
    const p = prefix(cfg);

    // ---------------- Verified Permissions: schema and policies come from authz/ ----------------
    const store = new avp.CfnPolicyStore(this, "PolicyStore", {
      description: `${p} calibration permissions`,
      validationSettings: { mode: "STRICT" }, // a policy that does not match the schema fails the deploy
      schema: { cedarJson: readFileSync(path.join(ROOT, "authz", "schema.json"), "utf8") },
      deletionProtection: { mode: cfg.prod ? "ENABLED" : "DISABLED" },
    });
    const policyDir = path.join(ROOT, "authz", "policies");
    for (const file of readdirSync(policyDir).filter((f) => f.endsWith(".cedar")).sort()) {
      new avp.CfnPolicy(this, `Policy-${path.basename(file, ".cedar")}`, {
        policyStoreId: store.attrPolicyStoreId,
        definition: { static: { statement: readFileSync(path.join(policyDir, file), "utf8"), description: file } },
      });
    }
    this.policyStoreId = store.attrPolicyStoreId;

    // ---------------- Router ----------------
    this.router = new AppFunction(this, "Router", {
      cfg,
      shortName: "api",
      entry: "services/api/router.ts",
      memorySize: 1024,
      timeout: Duration.seconds(29), // the HTTP API waits 30 s; Ask may make a few model and register calls
      environment: {
        ...data.appEnv(),
        POLICY_STORE_ID: store.attrPolicyStoreId,
        BEDROCK_REGION: this.region,
        BEDROCK_MODEL_ID: cfg.bedrock.modelId,
        VAULT_BUCKET: data.vault.bucketName,
        OPS_BUCKET: data.ops.bucketName,
        CERT_PREFIX,
        MALWARE_SCAN: cfg.malwareScan ? "on" : "off",
        USER_POOL_ID: identity.userPool.userPoolId, // the People page
        INVITE_SENDER: cfg.senderReady && cfg.senderEmail ? cfg.senderEmail : "",
      },
    });
    data.grantApp(this.router);
    this.router.addToRolePolicy(new iam.PolicyStatement({
      actions: ["verifiedpermissions:IsAuthorized"],
      resources: [store.attrArn],
    }));
    // Presigned uploads and downloads are signed with these permissions; nothing can delete or overwrite a version
    data.vault.grantPut(this.router, `${CERT_PREFIX}*`);
    data.vault.grantRead(this.router, `${CERT_PREFIX}*`);
    data.ops.grantRead(this.router, "briefings/*");
    // Ask: only the configured model (ADR 0001); the tools read the register through the router's own grants
    this.router.addToRolePolicy(new iam.PolicyStatement({
      actions: ["bedrock:InvokeModel"],
      resources: invokeArns(this, cfg.bedrock.modelId),
    }));
    // The People page: the super admin's changes to accounts in this pool, each also checked by Cedar (policies 12 and 13)
    this.router.addToRolePolicy(new iam.PolicyStatement({
      actions: PEOPLE_ACTIONS.map((a) => `cognito-idp:${a}`),
      resources: [identity.userPool.userPoolArn],
    }));
    nag.lambdaBasicRole(this.router);
    nag.grantWildcards(this.router, "Object-key wildcards are limited to the certificate and briefing prefixes; an inference profile's regions are a wildcard; KMS data-key actions and X-Ray come from CDK grants");

    // ---------------- HTTP API ----------------
    this.api = new apigwv2.HttpApi(this, "Api", {
      apiName: `${p}-api`,
      description: "Calibration register, certificates, history and audit planning",
      createDefaultStage: false,
      disableExecuteApiEndpoint: false,
    });
    const accessLogs = new logs.LogGroup(this, "AccessLogs", {
      retention: cfg.logRetentionDays as logs.RetentionDays,
      removalPolicy: cfg.prod ? RemovalPolicy.RETAIN : RemovalPolicy.DESTROY,
    });
    const stage = new apigwv2.HttpStage(this, "Stage", {
      httpApi: this.api,
      stageName: "$default",
      autoDeploy: true,
      throttle: { rateLimit: 50, burstLimit: 100 },
      accessLogSettings: { destination: new apigwv2.LogGroupLogDestination(accessLogs) },
    });

    const authorizer = new HttpUserPoolAuthorizer("Cognito", identity.userPool, {
      userPoolClients: [identity.webClient],
      identitySource: ["$request.header.Authorization"],
    });
    const integration = new HttpLambdaIntegration("Router", this.router);

    this.api.addRoutes({ path: "/v1/{proxy+}", methods: [apigwv2.HttpMethod.ANY], integration, authorizer });
    const [health] = this.api.addRoutes({ path: "/health", methods: [apigwv2.HttpMethod.GET], integration });
    nag.resource(health, [{ id: "AwsSolutions-APIG4", reason: "Health check for the smoke test and load balancer; returns no data" }]);

    this.apiUrl = stage.url; // ends with "/"
    publishValue(this, "ApiUrlParam", cfg, "api/url", stage.url);
    this.apiUrlOutput = new CfnOutput(this, "ApiUrl", { value: stage.url });
  }
}
