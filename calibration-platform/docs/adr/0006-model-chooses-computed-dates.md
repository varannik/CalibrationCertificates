# 0006 The model explains computed dates; it does not invent them

**Status:** accepted, 2026-12-06

**Decision.** SQL and `computeFacts` work out candidate audit dates, each with the calibration workload, campaign weeks
and readiness. Claude receives these facts and must answer in a JSON schema whose date field only allows those
candidates. Stored numbers always come from the computed candidate. If the model declines or the answer does not
validate, the computed plan is stored alone. The briefing script passes through a Bedrock guardrail before Polly speaks it.

**Why.** An audit date has consequences; it must be reproducible from the register, with the model adding judgement and
plain language.
