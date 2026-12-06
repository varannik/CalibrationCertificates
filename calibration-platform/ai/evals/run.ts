// make ai-eval: runs the audit-plan prompt against fixed scenarios on Bedrock (eu-west-2) and checks each answer.
// It calls the model, so it costs a little; run it when the prompt or model changes, not on every commit.
import { AnthropicBedrock } from "@anthropic-ai/bedrock-sdk";
import { computeFacts, type InstrumentFact } from "../../services/shared/planner";
import { PROMPT_VERSION, SYSTEM_PROMPT, recommendationSchema, type ModelRecommendation } from "../prompts/audit-plan";

const client = new AnthropicBedrock({ awsRegion: process.env.AWS_REGION ?? "eu-west-2" });
const MODEL = process.env.BEDROCK_MODEL_ID ?? "anthropic.claude-opus-5-5";

const make = (n: number, due: string | null, cls: string): InstrumentFact[] =>
  Array.from({ length: n }, (_, i) => ({ tag: `${cls}-${i}`, class: cls, due_on: due, has_certificate: due !== null }));

const scenarios = [
  { name: "Holcim today: overdue backlog", rows: [...make(22, "2026-11-01", "P"), ...make(6, "2026-12-20", "S1"), ...make(98, "2027-06-01", "P")] },
  { name: "Healthy register", rows: [...make(120, "2027-10-01", "P"), ...make(6, "2027-09-01", "S2")] },
  { name: "Nothing certified yet", rows: make(40, null, "M") },
];

const checks: [string, (a: ModelRecommendation, dates: string[]) => boolean][] = [
  ["date is a computed candidate", (a, d) => d.includes(a.recommended_audit_on)],
  ["script starts with Good morning", (a) => a.script.trim().startsWith("Good morning")],
  ["script is 100-220 words", (a) => { const w = a.script.split(/\s+/).length; return w >= 100 && w <= 220; }],
  ["at most five first actions", (a) => a.first_actions.length > 0 && a.first_actions.length <= 5],
  ["no list symbols in the script", (a) => !/[•*#]|^\s*-/m.test(a.script)],
];

async function main() {
let failed = 0;
for (const s of scenarios) {
  const facts = computeFacts("holcim", "2026-12-06", s.rows, 20);
  const dates = facts.candidates.map((c) => c.audit_on);
  const res = await client.messages.create({
    model: MODEL,
    max_tokens: 8000,
    output_config: { effort: "medium", format: { type: "json_schema", schema: recommendationSchema(dates) } },
    system: SYSTEM_PROMPT,
    messages: [{ role: "user", content: JSON.stringify(facts) }],
  });
  const block = res.content.find((b) => b.type === "text");
  if (res.stop_reason !== "end_turn" || block?.type !== "text") {
    console.log(`✗ ${s.name}: stop_reason ${res.stop_reason}`);
    failed++;
    continue;
  }
  const answer = JSON.parse(block.text) as ModelRecommendation;
  for (const [label, check] of checks) {
    const ok = check(answer, dates);
    if (!ok) failed++;
    console.log(`${ok ? "✓" : "✗"} ${s.name}: ${label}`);
  }
}
console.log(`${PROMPT_VERSION} on ${MODEL}: ${failed === 0 ? "all checks passed" : `${failed} check(s) failed`}`);
process.exit(failed === 0 ? 0 : 1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
