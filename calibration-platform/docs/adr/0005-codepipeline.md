# 0005 AWS CodePipeline with CDK Pipelines

**Status:** accepted, 2026-12-06

**Decision.** Delivery uses CodePipeline built with CDK Pipelines. GitHub stays the code host through a CodeConnections
connection. Each push to main runs `make install lint test`, synthesizes all environments, updates the pipeline itself,
publishes assets and deploys dev, then test after an approval, then prod after quality and cloud-lead sign-offs. Each
stage ends with `scripts/smoke.sh`. A CodeBuild project runs `make ci` on pull requests and reports the result on GitHub,
authenticating with the same connection.

**Why.** Deploy credentials never leave AWS; the same Makefile runs on a laptop and in CodeBuild.

**Consequences.** Builds run on Graviton CodeBuild images so the ARM64 web image builds natively.
