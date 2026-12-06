import { Stack, Validations } from "aws-cdk-lib";
import { IConstruct } from "constructs";

/** A cdk-nag rule acknowledged with a reason. Granular IDs look like "AwsSolutions-IAM5[Action::s3:*]". */
export interface Ack {
  id: string;
  reason: string;
}

const LAMBDA_BASIC = "Policy::arn:<AWS::Partition>:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole";

/**
 * Every cdk-nag acknowledgement in the project goes through these helpers (cdk-nag 3 uses CDK's
 * Validations.of(...).acknowledge), so each one carries a reason and `grep -rn "nag\." infra/lib` lists them all.
 */
export const nag = {
  /** The basic execution role managed policy that CDK attaches to Lambda roles. */
  lambdaBasicRole(scope: IConstruct) {
    Validations.of(scope).acknowledge({
      id: `AwsSolutions-IAM4[${LAMBDA_BASIC}]`,
      reason: "AWSLambdaBasicExecutionRole only allows writing to the function's own log group",
    });
  },

  /** Wildcards that CDK grant methods generate (object keys under one prefix, KMS data-key actions, X-Ray). */
  grantWildcards(scope: IConstruct, reason: string) {
    Validations.of(scope).acknowledge({ id: "AwsSolutions-IAM5", reason });
  },

  /** Resources that the CDK framework creates (custom resource providers, cross-region references, triggers). */
  cdkInternals(stack: Stack) {
    const reason = "Created by the CDK framework (custom resource provider, trigger or cross-region reference); not application code";
    Validations.of(stack).acknowledge({ id: `AwsSolutions-IAM4[${LAMBDA_BASIC}]`, reason });
  },

  resource(scope: IConstruct, acks: Ack[]) {
    for (const a of acks) Validations.of(scope).acknowledge(a);
  },

  stack(stack: Stack, acks: Ack[]) {
    for (const a of acks) Validations.of(stack).acknowledge(a);
  },
};
