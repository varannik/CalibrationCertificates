import { Duration, Stack, StackProps } from "aws-cdk-lib";
import * as budgets from "aws-cdk-lib/aws-budgets";
import * as cloudwatch from "aws-cdk-lib/aws-cloudwatch";
import * as actions from "aws-cdk-lib/aws-cloudwatch-actions";
import * as iam from "aws-cdk-lib/aws-iam";
import * as kms from "aws-cdk-lib/aws-kms";
import * as lambda from "aws-cdk-lib/aws-lambda";
import * as sns from "aws-cdk-lib/aws-sns";
import * as subscriptions from "aws-cdk-lib/aws-sns-subscriptions";
import { Construct } from "constructs";
import { prefix, type EnvConfig } from "../config";
import type { AiStack } from "./ai-stack";
import type { ApiStack } from "./api-stack";
import type { DataStack } from "./data-stack";
import type { NetworkStack } from "./network-stack";
import type { WebStack } from "./web-stack";
import type { WorkflowStack } from "./workflow-stack";

export interface ObservabilityStackProps extends StackProps {
  cfg: EnvConfig;
  network: NetworkStack;
  data: DataStack;
  api: ApiStack;
  ai: AiStack;
  workflow: WorkflowStack;
  web: WebStack;
}

/** One dashboard, alarms to one encrypted topic, and a monthly budget. */
export class ObservabilityStack extends Stack {
  constructor(scope: Construct, id: string, props: ObservabilityStackProps) {
    super(scope, id, props);
    const { cfg, network, data, api, ai, workflow, web } = props;
    const p = prefix(cfg);

    const topicKey = new kms.Key(this, "AlarmTopicKey", { enableKeyRotation: true, description: `${p} alarm topic` });
    topicKey.grantEncryptDecrypt(new iam.ServicePrincipal("cloudwatch.amazonaws.com")); // alarms publish to the encrypted topic
    const topic = new sns.Topic(this, "Alarms", { topicName: `${p}-alarms`, masterKey: topicKey, enforceSSL: true });
    if (cfg.alarmEmail) topic.addSubscription(new subscriptions.EmailSubscription(cfg.alarmEmail));
    const notify = new actions.SnsAction(topic);

    const alarm = (name: string, metric: cloudwatch.IMetric, threshold: number, description: string, periods = 1) => {
      const a = new cloudwatch.Alarm(this, name, {
        alarmName: `${p}-${name}`,
        alarmDescription: description,
        metric,
        threshold,
        evaluationPeriods: periods,
        comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
        treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING,
      });
      a.addAlarmAction(notify);
      return a;
    };

    const functions: [string, lambda.IFunction][] = [
      ["api", api.router],
      ["audit-planner", ai.planner],
      ["briefing", ai.briefing],
      ["due-check", workflow.dueCheck],
      ["malware-result", workflow.malwareResult],
    ];

    const apiMetric = (metricName: string, statistic: string) =>
      new cloudwatch.Metric({
        namespace: "AWS/ApiGateway",
        metricName,
        dimensionsMap: { ApiId: api.api.apiId, Stage: "$default" },
        statistic,
        period: Duration.minutes(5),
      });
    const api5xx = apiMetric("5xx", "Sum");
    const apiLatency = apiMetric("Latency", "p95");
    const alb5xx = new cloudwatch.Metric({
      namespace: "AWS/ApplicationELB",
      metricName: "HTTPCode_Target_5XX_Count",
      dimensionsMap: { LoadBalancer: network.loadBalancer.loadBalancerFullName },
      statistic: "Sum",
      period: Duration.minutes(5),
    });
    const dbCapacity = new cloudwatch.Metric({
      namespace: "AWS/RDS",
      metricName: "ServerlessDatabaseCapacity",
      dimensionsMap: { DBClusterIdentifier: data.cluster.clusterIdentifier },
      statistic: "Maximum",
      period: Duration.minutes(5),
    });

    alarm("api-5xx", api5xx, 5, "API returned server errors");
    alarm("api-latency-p95", apiLatency, 3000, "API p95 latency above 3 s for 15 minutes", 3);
    alarm("web-5xx", alb5xx, 5, "Next.js returned server errors");
    alarm("db-capacity", dbCapacity, cfg.db.maxAcu * 0.9, "Aurora is close to its maximum capacity", 3);
    alarm("weekly-plan-failed", workflow.weeklyPlan.metricFailed({ period: Duration.hours(1) }), 1, "The weekly audit plan or briefing failed");
    for (const [name, fn] of functions) alarm(`${name}-errors`, fn.metricErrors({ period: Duration.minutes(5) }), 1, `${name} function errors`);

    const dashboard = new cloudwatch.Dashboard(this, "Dashboard", { dashboardName: `${p}-overview` });
    dashboard.addWidgets(
      new cloudwatch.GraphWidget({ title: "API 5xx and p95 latency", left: [api5xx], right: [apiLatency], width: 12 }),
      new cloudwatch.GraphWidget({ title: "Web 5xx (ALB targets)", left: [alb5xx], width: 6 }),
      new cloudwatch.GraphWidget({ title: "Aurora capacity (ACU)", left: [dbCapacity], width: 6 }),
      new cloudwatch.GraphWidget({
        title: "Function errors",
        left: functions.map(([, fn]) => fn.metricErrors({ period: Duration.minutes(5) })),
        width: 12,
      }),
      new cloudwatch.GraphWidget({ title: "Web CPU and memory", left: [web.service.metricCpuUtilization(), web.service.metricMemoryUtilization()], width: 12 }),
    );

    if (cfg.alarmEmail) {
      const tagFilter = "user:environment$" + cfg.name;
      new budgets.CfnBudget(this, "Budget", {
        budget: {
          budgetName: `${p}-monthly`,
          budgetType: "COST",
          timeUnit: "MONTHLY",
          budgetLimit: { amount: cfg.monthlyBudgetUsd, unit: "USD" },
          costFilters: { TagKeyValue: [tagFilter] },
        },
        notificationsWithSubscribers: [80, 100].map((threshold) => ({
          notification: { comparisonOperator: "GREATER_THAN", notificationType: "FORECASTED", threshold, thresholdType: "PERCENTAGE" },
          subscribers: [{ subscriptionType: "EMAIL", address: cfg.alarmEmail! }],
        })),
      });
    }
  }
}
