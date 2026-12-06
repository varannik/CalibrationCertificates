import { CfnOutput, Stage, StageProps } from "aws-cdk-lib";
import { Construct } from "constructs";
import type { EnvConfig } from "./config";
import { buildPlatform } from "./platform";

export interface CalibrationStageProps extends StageProps {
  cfg: EnvConfig;
}

/** One environment (dev, test or prod) as a pipeline stage: the same ten stacks as a laptop deploy. */
export class CalibrationStage extends Stage {
  readonly apiUrl: CfnOutput;
  readonly webUrl: CfnOutput;

  constructor(scope: Construct, id: string, props: CalibrationStageProps) {
    super(scope, id, props);
    const platform = buildPlatform(this, props.cfg);
    this.apiUrl = platform.apiUrl;
    this.webUrl = platform.webUrl;
  }
}
