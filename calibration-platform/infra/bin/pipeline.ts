#!/usr/bin/env node
// The delivery pipeline: npx cdk --app "npx tsx infra/bin/pipeline.ts" deploy calib-pipeline   (or: make pipeline)
import { App, Validations } from "aws-cdk-lib";
import { AwsSolutionsChecks } from "cdk-nag";
import { PIPELINE_ID, loadPipelineConfig } from "../lib/config";
import { PipelineStack } from "../lib/pipeline-stack";

const app = new App();
const cfg = loadPipelineConfig();
new PipelineStack(app, PIPELINE_ID, { env: { account: cfg.account, region: cfg.region }, cfg });
Validations.of(app).addPlugins(new AwsSolutionsChecks(app, { verbose: true })); // the stages register their own
app.synth();
