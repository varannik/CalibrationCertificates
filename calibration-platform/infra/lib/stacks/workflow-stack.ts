import { Duration, RemovalPolicy, Stack, StackProps } from "aws-cdk-lib";
import * as events from "aws-cdk-lib/aws-events";
import * as eventTargets from "aws-cdk-lib/aws-events-targets";
import * as iam from "aws-cdk-lib/aws-iam";
import * as logs from "aws-cdk-lib/aws-logs";
import * as scheduler from "aws-cdk-lib/aws-scheduler";
import * as sfn from "aws-cdk-lib/aws-stepfunctions";
import * as tasks from "aws-cdk-lib/aws-stepfunctions-tasks";
import { Construct } from "constructs";
import { prefix, type EnvConfig } from "../config";
import { AppFunction } from "../constructs/app-function";
import { nag } from "../nag";
import type { AiStack } from "./ai-stack";
import { CERT_PREFIX, type DataStack } from "./data-stack";

export interface WorkflowStackProps extends StackProps {
  cfg: EnvConfig;
  data: DataStack;
  ai: AiStack;
}

const TIMEZONE = "Asia/Dubai";

/** Reminders and the weekly plan on a schedule in Gulf time, and the reaction to malware scan results. */
export class WorkflowStack extends Stack {
  readonly dueCheck: AppFunction;
  readonly malwareResult: AppFunction;
  readonly weeklyPlan: sfn.StateMachine;

  constructor(scope: Construct, id: string, props: WorkflowStackProps) {
    super(scope, id, props);
    const { cfg, data, ai } = props;
    const p = prefix(cfg);

    const mailEnv = {
      SENDER_EMAIL: cfg.senderEmail ?? "",
      RECIPIENTS: cfg.reminderRecipients.join(","),
    };

    // ---------------- Daily due list ----------------
    this.dueCheck = new AppFunction(this, "DueCheck", {
      cfg,
      shortName: "due-check",
      entry: "services/workers/due-check.ts",
      timeout: Duration.minutes(2),
      environment: { ...data.appEnv(), ...mailEnv },
    });
    data.grantApp(this.dueCheck);
    if (cfg.senderEmail) {
      const [, domain] = cfg.senderEmail.split("@");
      this.dueCheck.addToRolePolicy(new iam.PolicyStatement({
        actions: ["ses:SendEmail"],
        resources: [`arn:${this.partition}:ses:${this.region}:${this.account}:identity/${domain}`, `arn:${this.partition}:ses:${this.region}:${this.account}:identity/${cfg.senderEmail}`],
      }));
    }

    // ---------------- Malware scan results promote or reject an uploaded certificate ----------------
    this.malwareResult = new AppFunction(this, "MalwareResult", {
      cfg,
      shortName: "malware-result",
      entry: "services/workers/malware-result.ts",
      environment: { ...data.appEnv(), VAULT_BUCKET: data.vault.bucketName },
    });
    data.grantApp(this.malwareResult);
    new events.Rule(this, "ScanResult", {
      description: "GuardDuty Malware Protection result for a certificate upload",
      eventPattern: {
        source: ["aws.guardduty"],
        detailType: ["GuardDuty Malware Protection Object Scan Result"],
        detail: { s3ObjectDetails: { bucketName: [data.vault.bucketName], objectKey: [{ prefix: CERT_PREFIX }] } },
      },
      targets: [new eventTargets.LambdaFunction(this.malwareResult, { retryAttempts: 4, maxEventAge: Duration.hours(6) })],
    });

    // ---------------- Weekly plan: for each site, plan the audit date, then record the spoken briefing ----------------
    const plan = new tasks.LambdaInvoke(this, "PlanAudit", {
      lambdaFunction: ai.planner,
      payload: sfn.TaskInput.fromObject({ site: sfn.JsonPath.stringAt("$.site") }),
      resultSelector: { "recommendationId.$": "$.Payload.recommendationId", "site.$": "$.Payload.site" },
      retryOnServiceExceptions: true,
    });
    plan.addRetry({ errors: ["ThrottlingException", "ServiceUnavailableException", "ModelNotReadyException"], interval: Duration.seconds(30), maxAttempts: 3, backoffRate: 2 });
    const brief = new tasks.LambdaInvoke(this, "RecordBriefing", {
      lambdaFunction: ai.briefing,
      payload: sfn.TaskInput.fromJsonPathAt("$"),
      outputPath: "$.Payload",
      retryOnServiceExceptions: true,
    });
    const perSite = new sfn.Map(this, "EachSite", { itemsPath: "$.sites", itemSelector: { "site.$": "$$.Map.Item.Value" }, maxConcurrency: 2 });
    perSite.itemProcessor(plan.next(brief));

    this.weeklyPlan = new sfn.StateMachine(this, "WeeklyPlan", {
      stateMachineName: `${p}-weekly-plan`,
      definitionBody: sfn.DefinitionBody.fromChainable(perSite),
      timeout: Duration.minutes(30),
      tracingEnabled: true,
      logs: {
        destination: new logs.LogGroup(this, "WeeklyPlanLogs", {
          retention: cfg.logRetentionDays as logs.RetentionDays,
          removalPolicy: cfg.prod ? RemovalPolicy.RETAIN : RemovalPolicy.DESTROY,
        }),
        level: sfn.LogLevel.ALL,
        includeExecutionData: false, // facts stay in the database, not in logs
      },
    });

    // ---------------- Schedules (EventBridge Scheduler, Gulf time) ----------------
    const schedulerRole = new iam.Role(this, "SchedulerRole", { assumedBy: new iam.ServicePrincipal("scheduler.amazonaws.com") });
    this.dueCheck.grantInvoke(schedulerRole);
    this.weeklyPlan.grantStartExecution(schedulerRole);

    new scheduler.CfnSchedule(this, "DailyDueCheck", {
      name: `${p}-daily-due-check`,
      description: "06:00 Gulf time: overdue and due-in-30-days lists per site",
      scheduleExpression: "cron(0 6 * * ? *)",
      scheduleExpressionTimezone: TIMEZONE,
      flexibleTimeWindow: { mode: "FLEXIBLE", maximumWindowInMinutes: 15 },
      target: {
        arn: this.dueCheck.functionArn,
        roleArn: schedulerRole.roleArn,
        retryPolicy: { maximumRetryAttempts: 3, maximumEventAgeInSeconds: 3600 },
      },
    });
    new scheduler.CfnSchedule(this, "WeeklyPlanSchedule", {
      name: `${p}-weekly-plan`,
      description: "Monday 07:00 Gulf time, the start of the UAE working week: audit date, plan and spoken briefing",
      scheduleExpression: "cron(0 7 ? * MON *)",
      scheduleExpressionTimezone: TIMEZONE,
      flexibleTimeWindow: { mode: "OFF" },
      target: {
        arn: this.weeklyPlan.stateMachineArn,
        roleArn: schedulerRole.roleArn,
        input: JSON.stringify({ sites: cfg.sites }),
        retryPolicy: { maximumRetryAttempts: 2, maximumEventAgeInSeconds: 3600 },
      },
    });

    for (const fn of [this.dueCheck, this.malwareResult]) {
      nag.lambdaBasicRole(fn);
      nag.grantWildcards(fn, "X-Ray and KMS data-key actions come from CDK grants; database access is scoped to one cluster");
    }
    nag.grantWildcards(this.weeklyPlan, "Step Functions invokes specific function versions (\":*\") and writes X-Ray traces");
    nag.grantWildcards(schedulerRole, "Invoke permission covers the function's versions and aliases");
  }
}
