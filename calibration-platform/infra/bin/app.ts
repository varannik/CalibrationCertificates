#!/usr/bin/env node
// Direct deploys from a laptop: make deploy ENV=dev   (one stack and what it needs: make deploy ENV=dev STACKS=identity)
import { App, Stage } from "aws-cdk-lib";
import { CalibrationStage } from "../lib/calibration-stage";
import { PIPELINE_ID, loadConfig } from "../lib/config";

const app = new App();
const cfg = loadConfig(app.node.tryGetContext("env") ?? "dev"); // infra/config/dev.json, test.json, prod.json
// The same construct path as in the pipeline (calib-pipeline/<env>/<stack>), so both produce identical templates
new CalibrationStage(new Stage(app, PIPELINE_ID), cfg.name, { env: { account: cfg.account, region: cfg.region }, cfg });
app.synth();
