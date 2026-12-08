# 0006 The model explains computed dates; it does not invent them

**Status:** accepted, 2026-12-06

**Decision.** SQL and `computeFacts` work out candidate audit dates, each with the calibration workload, campaign weeks
and readiness. Claude receives these facts and must answer in a JSON schema whose date field only allows those
candidates. Stored numbers always come from the computed candidate. If the model declines or the answer does not
validate, the computed plan is stored alone. The briefing script passes through a Bedrock guardrail before Polly speaks it.

**Why.** An audit date has consequences; it must be reproducible from the register, with the model adding judgement and
plain language.

**Amended 2026-12-07: a quality engineer enters the audit date.** Audit dates are set by the audit body and the site,
not by the planner, so the dashboard now records each site's audit date and type as a quality engineer enters them
(`PUT /v1/sites/{site}/audit`, Cedar action `SetAuditDate`, every change kept in `site_event`). The weekly planner plans
toward that date: `computeFacts` evaluates it as the only candidate, the model explains the campaign and writes the
briefing, and the schema still lets it name only that date. Until a date is entered there is nothing to plan, and no
recommendation or briefing is stored that week.

**Amended 2026-12-08: managers enter it too.** A site manager often agrees the audit date with the audit body, so
`SetAuditDate` now permits the manager role as well as quality engineers, each at their own sites only. Technicians
and viewers still cannot set it.
