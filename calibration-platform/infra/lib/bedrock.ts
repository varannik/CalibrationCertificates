import type { Stack } from "aws-cdk-lib";

/**
 * What bedrock:InvokeModel must allow for a configured model ID (ADR 0001):
 * - A bare ID ("anthropic.claude-opus-5-5") is the foundation model in this region. Bedrock processes it here.
 * - A geographic or global inference profile ("eu.anthropic.claude-haiku-4-5-20251001-v1:0") is the profile in this
 *   region, plus the model in every region the profile may route to.
 */
export function invokeArns(stack: Stack, modelId: string): string[] {
  const p = stack.partition;
  const profile = /^(eu|us|apac|jp|au|global)\.(anthropic\..+)$/.exec(modelId);
  if (!profile) return [`arn:${p}:bedrock:${stack.region}::foundation-model/${modelId}`];
  const [, geo, base] = profile;
  const regions = geo === "eu" || geo === "us" ? `${geo}-*` : "*";
  return [
    `arn:${p}:bedrock:${stack.region}:${stack.account}:inference-profile/${modelId}`,
    `arn:${p}:bedrock:${regions}::foundation-model/${base}`,
  ];
}
