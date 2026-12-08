# 0001 London region, with the model processed in-region

**Status:** accepted, 2026-12-06

**Decision.** Everything runs in eu-west-2. The audit planner calls Claude Opus 5.5 on Amazon Bedrock by its bare
model ID `anthropic.claude-opus-5-5`, which Bedrock processes in London. Sonnet 5.5 and Haiku 5.5 are reachable from
London only through EU cross-region inference profiles, so they are not used by default. An EU profile can be set as
`bedrock.fallbackModelId`, used only when the primary model declines, once processing in other EU regions is approved.

**Why.** Certificates, the register and prompts stay in one jurisdiction; there is one region to operate.

**Consequences.** CloudFront's WAF and certificates still live in us-east-1 (the edge stack) because CloudFront requires it.

**Amendment, 2026-12-08 (dev only).** The AWS account is not yet entitled to Claude Opus 5.5 on Bedrock: Bedrock
answers "not available for this account". Until it is, dev calls Claude Haiku 4.5 through the EU inference profile
`eu.anthropic.claude-haiku-4-5-20251001-v1:0`. Prompts from dev are therefore processed in EU regions (Frankfurt,
Stockholm, Milan, Spain, Ireland, London or Paris), not only in London. The product owner approved this for dev only.
Haiku 4.5 takes no `effort`, so dev leaves `bedrock.effort` out. Test and prod keep Opus 5.5 by its bare ID;
`loadConfig` refuses a prod model ID that is not bare. Switch dev back to `anthropic.claude-opus-5-5` with
`"effort": "medium"` once access is granted (runbook: ask-unavailable).
