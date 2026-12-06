import { Duration, Stack, StackProps } from "aws-cdk-lib";
import * as bedrock from "aws-cdk-lib/aws-bedrock";
import * as iam from "aws-cdk-lib/aws-iam";
import { Construct } from "constructs";
import { prefix, type EnvConfig } from "../config";
import { AppFunction } from "../constructs/app-function";
import { nag } from "../nag";
import type { DataStack } from "./data-stack";

export interface AiStackProps extends StackProps {
  cfg: EnvConfig;
  data: DataStack;
}

/**
 * Audit planning with Claude on Amazon Bedrock in London, and the spoken briefing with Amazon Polly.
 * The model only explains and ranks dates that SQL has already computed; it never invents a date.
 */
export class AiStack extends Stack {
  readonly planner: AppFunction;
  readonly briefing: AppFunction;

  constructor(scope: Construct, id: string, props: AiStackProps) {
    super(scope, id, props);
    const { cfg, data } = props;
    const p = prefix(cfg);

    // Applied to the planner's narrative and the briefing script before they are stored or spoken
    const guardrail = new bedrock.CfnGuardrail(this, "Guardrail", {
      name: `${p}-briefing`,
      description: "Keeps audit plans and briefings on calibration topics and free of personal data",
      blockedInputMessaging: "This request is outside the calibration planner's scope.",
      blockedOutputsMessaging: "The briefing could not be generated for this request.",
      contentPolicyConfig: {
        filtersConfig: ["HATE", "INSULTS", "SEXUAL", "VIOLENCE", "MISCONDUCT"].map((type) => ({ type, inputStrength: "HIGH", outputStrength: "HIGH" })),
      },
      sensitiveInformationPolicyConfig: {
        piiEntitiesConfig: ["EMAIL", "PHONE", "NAME", "ADDRESS"].map((type) => ({ type, action: "ANONYMIZE" })),
      },
      topicPolicyConfig: {
        topicsConfig: [
          {
            name: "PersonalPerformance",
            type: "DENY",
            definition: "Judgements about an individual employee's performance, competence or discipline.",
            examples: ["Which technician is the slowest?", "Who should be disciplined for the overdue gauges?"],
          },
        ],
      },
    });
    const guardrailVersion = new bedrock.CfnGuardrailVersion(this, "GuardrailVersion", {
      guardrailIdentifier: guardrail.attrGuardrailId,
      description: "Pinned version used by the planner and briefing",
    });

    const aiEnv = {
      ...data.appEnv(),
      BEDROCK_REGION: this.region,
      BEDROCK_MODEL_ID: cfg.bedrock.modelId,
      BEDROCK_FALLBACK_MODEL_ID: cfg.bedrock.fallbackModelId ?? "",
      GUARDRAIL_ID: guardrail.attrGuardrailId,
      GUARDRAIL_VERSION: guardrailVersion.attrVersion,
    };

    this.planner = new AppFunction(this, "AuditPlanner", {
      cfg,
      shortName: "audit-planner",
      entry: "services/workers/audit-planner.ts",
      memorySize: 1024,
      timeout: Duration.minutes(5),
      environment: aiEnv,
    });

    this.briefing = new AppFunction(this, "Briefing", {
      cfg,
      shortName: "briefing",
      entry: "services/workers/briefing.ts",
      memorySize: 1024,
      timeout: Duration.minutes(2),
      environment: { ...aiEnv, OPS_BUCKET: data.ops.bucketName, POLLY_VOICE: cfg.bedrock.voiceId },
    });

    // In-region model by its bare ID; an EU inference profile only if one is configured as the fallback
    const modelArns = [`arn:${this.partition}:bedrock:${this.region}::foundation-model/${cfg.bedrock.modelId}`];
    const fallback = cfg.bedrock.fallbackModelId;
    if (fallback) {
      const base = fallback.replace(/^eu\./, "");
      modelArns.push(
        `arn:${this.partition}:bedrock:${this.region}:${this.account}:inference-profile/${fallback}`,
        `arn:${this.partition}:bedrock:eu-*::foundation-model/${base}`,
      );
    }
    for (const fn of [this.planner, this.briefing]) {
      data.grantApp(fn);
      fn.addToRolePolicy(new iam.PolicyStatement({ actions: ["bedrock:InvokeModel"], resources: modelArns }));
      fn.addToRolePolicy(new iam.PolicyStatement({ actions: ["bedrock:ApplyGuardrail"], resources: [guardrail.attrGuardrailArn] }));
      nag.lambdaBasicRole(fn);
      nag.grantWildcards(fn, "Bedrock foundation-model ARNs have no account; EU profile regions are a wildcard; X-Ray and KMS data-key actions come from CDK grants");
    }
    this.briefing.addToRolePolicy(new iam.PolicyStatement({ actions: ["polly:SynthesizeSpeech"], resources: ["*"] }));
    data.ops.grantReadWrite(this.briefing, "briefings/*");
  }
}
