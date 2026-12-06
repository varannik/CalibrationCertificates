# A deploy failed

1. Open the failed stage in CodePipeline (or the `make deploy` output) and find the first failed resource in the
   CloudFormation events. CloudFormation has already rolled the stack back.
2. If the data stack failed on `MigrateOnDeploy`, see [failed-migration.md](failed-migration.md).
3. If the web stack failed with the ECS circuit breaker, read the task logs: `make logs` does not cover ECS; use
   CloudWatch Logs group `calib-<env>-web-Logs*`. A missing environment variable or a failing `/api/health` is the usual cause.
4. Fix forward with a commit to main. Do not edit resources in the console; the next deploy would undo it.
5. If the pipeline itself is down, `make release ENV=<env> CONFIRM=yes` deploys, snapshots, migrates and smoke-tests from a laptop.
