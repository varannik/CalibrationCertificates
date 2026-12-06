import { CfnOutput } from "aws-cdk-lib";
import * as ssm from "aws-cdk-lib/aws-ssm";
import { Construct } from "constructs";
import type { EnvConfig } from "../config";

/**
 * A deployed value that make targets and scripts look up by name (scripts/param.sh): the SSM parameter
 * /calib/<env>/<name>, plus a stack output holding the same value whose description is that parameter name.
 * The output serves people who can read CloudFormation but have no ssm:GetParameter on /calib/*.
 *
 * `id` is the parameter's construct id. Keep it unchanged for a parameter that is already deployed: a new id makes
 * CloudFormation create a second parameter with the same name before deleting the first, and the deploy fails.
 */
export function publishValue(scope: Construct, id: string, cfg: EnvConfig, name: string, value: string, description?: string) {
  const parameterName = `/calib/${cfg.name}/${name}`;
  new CfnOutput(scope, `${id}Output`, { value, description: parameterName });
  return new ssm.StringParameter(scope, id, { parameterName, stringValue: value, description });
}
