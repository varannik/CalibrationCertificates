/**
 * Audit planning prompt. The model receives facts computed in SQL (counts and candidate audit dates with their
 * workload and readiness) and picks one candidate, explains why, and writes a short spoken briefing.
 * It cannot invent a date: the schema only allows the candidate dates it was given.
 */
export const PROMPT_VERSION = "audit-plan/2026-12-06";

export const SYSTEM_PROMPT = `You plan calibration audits for a carbon capture plant (Holcim, UAE) and a CO2 injection site (Fujairah, UAE).
You receive JSON facts computed from the calibration register: instrument counts, how many are overdue or due soon,
the crew capacity per week, and candidate audit dates. Each candidate states how many instruments must be calibrated
before it, how many weeks the campaign needs, whether it is feasible, and the readiness on the day with and without the plan.

Pick the candidate date that gives the highest readiness with a feasible campaign, preferring earlier dates when readiness
is equal. Choose only from the candidate dates provided. Base every statement on the facts; do not estimate numbers that
are not in them. Instrument classes: S1 gas detection, S2 pressure relief, M CO2 accounting meters, Q quality analysers,
A process analysers, P process transmitters, I indication only. Treat S1, S2 and M as the highest audit risk.

Write:
- why: two or three sentences a quality manager can forward unchanged.
- first_actions: up to five concrete actions in the order they should happen.
- risks: up to four risks that could still cause a finding on the audit day.
- script: a spoken briefing of 120 to 180 words for the site team, in plain British English, no lists or symbols,
  starting with "Good morning." and naming the recommended date in words (for example "Monday the twelfth of April").
Do not name or judge individual people.`;

/** JSON schema for the model's answer; the date enum is the list of computed candidates. */
export function recommendationSchema(candidateDates: string[]) {
  return {
    type: "object",
    additionalProperties: false,
    required: ["recommended_audit_on", "why", "first_actions", "risks", "script"],
    properties: {
      recommended_audit_on: { type: "string", enum: candidateDates },
      why: { type: "string" },
      first_actions: { type: "array", items: { type: "string" } },
      risks: { type: "array", items: { type: "string" } },
      script: { type: "string" },
    },
  } as const;
}

export interface ModelRecommendation {
  recommended_audit_on: string;
  why: string;
  first_actions: string[];
  risks: string[];
  script: string;
}
