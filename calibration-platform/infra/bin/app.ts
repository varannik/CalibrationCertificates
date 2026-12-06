#!/usr/bin/env node
// Direct deploys from a laptop or CI: npx cdk --context env=dev deploy --all   (or: make deploy ENV=dev)
import { App } from "aws-cdk-lib";
import { loadConfig } from "../lib/config";
import { buildPlatform } from "../lib/platform";

const app = new App();
const cfg = loadConfig(app.node.tryGetContext("env") ?? "dev"); // infra/config/dev.json, test.json, prod.json
buildPlatform(app, cfg);
app.synth();
