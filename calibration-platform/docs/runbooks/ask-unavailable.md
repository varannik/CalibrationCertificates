# Ask says it is not switched on, or the weekly plan is missing

Ask and the weekly audit planner call the model in `bedrock.modelId`. In test and prod that is Claude Opus 5.5 on
Amazon Bedrock in eu-west-2 by its bare model ID, which Bedrock processes in London (ADR 0001). Dev uses Claude
Haiku 4.5 through the EU profile until the account is entitled to Opus 5.5. When Bedrock refuses, the API log shows
`Bedrock did not answer Ask`. The planner log shows the same Bedrock error, and Lambda retries it twice.

1. **"anthropic.claude-opus-5-5 is not available for this account … contact AWS Sales"** (403): the AWS account is
   not entitled to the model. IAM is not the cause. Opus 5.5 is sold through AWS Marketplace and has its own
   access criteria. An account administrator checks it in the Bedrock console under Model access (or the model
   catalog) in eu-west-2, completes the one-time Anthropic use-case form if asked, and accepts the Marketplace
   offer. If the console says the model is not offered to the account, contact the AWS account team. To test from
   a shell, run:
   `aws bedrock-runtime invoke-model --region eu-west-2 --model-id anthropic.claude-opus-5-5 --cli-binary-format raw-in-base64-out --body '{"anthropic_version":"bedrock-2023-05-31","max_tokens":20,"messages":[{"role":"user","content":"Reply with OK"}]}' out.json`
2. **"is not authorized to perform: bedrock:InvokeModel"**: the Lambda role lost its grant. Redeploy the api and ai
   stacks. `infra/lib/bedrock.ts` grants the foundation model in eu-west-2 for a bare ID. For an `eu.` profile it
   grants the profile, plus the model in the EU regions the profile routes to.
3. **"The advisor is busy just now"** (429 or 5xx from Bedrock): throttling or a Bedrock incident. Check the
   Bedrock service quotas for the model in eu-west-2 and the AWS Health dashboard.
4. **"This model does not support the effort parameter"** (400, planner only): `bedrock.effort` is set for a model
   that does not take it. Leave it out for Haiku 4.5.
5. Once Opus 5.5 answers the test in step 1, set dev back: in `infra/config/dev.json`, put
   `"modelId": "anthropic.claude-opus-5-5", "effort": "medium"` under `bedrock`.
6. Outside dev, do not switch to an `eu.` or `global.` inference profile, or to the `bedrock-mantle` endpoint, to
   work around any of these. Those process prompts outside London and need the approval ADR 0001 describes. On
   `bedrock-mantle`, Opus 5.5 is not offered in London at all. `loadConfig` refuses a prod model ID that is not bare.
