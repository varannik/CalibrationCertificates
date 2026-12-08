import { AnthropicBedrock } from "@anthropic-ai/bedrock-sdk";
import { PROMPT_VERSION, SYSTEM_PROMPT, recommendationSchema, type ModelRecommendation } from "../../ai/prompts/audit-plan";
import { transaction } from "../shared/db";
import { logger } from "../shared/logger";
import { computeFacts, loadAuditDate, loadInstrumentFacts, saveRecommendation, type Facts } from "../shared/planner";
import { allSites, todayInDubai } from "../shared/sites";

// Bedrock runtime in London: the configured model (ADR 0001). Claude Opus 5.5 by its bare ID is processed in-region
const client = new AnthropicBedrock({ awsRegion: process.env.BEDROCK_REGION ?? "eu-west-2" });
const MODEL = process.env.BEDROCK_MODEL_ID ?? "anthropic.claude-opus-5-5";
const FALLBACK = process.env.BEDROCK_FALLBACK_MODEL_ID || undefined; // e.g. "eu.anthropic.claude-sonnet-5-5", only if EU processing is approved
// Unset for a model that rejects the parameter (Haiku 4.5 on dev)
const EFFORT = (process.env.BEDROCK_EFFORT || undefined) as "low" | "medium" | "high" | undefined;
const CAPACITY = Number(process.env.CREW_CAPACITY_PER_WEEK ?? 20);

function plan(model: string, facts: Facts) {
  return client.messages.create({
    model,
    max_tokens: 8000,
    output_config: {
      ...(EFFORT ? { effort: EFFORT } : {}),
      format: { type: "json_schema", schema: recommendationSchema(facts.candidates.map((c) => c.audit_on)) },
    },
    system: SYSTEM_PROMPT,
    messages: [{ role: "user", content: JSON.stringify(facts) }],
  });
}

/** Asks the model to choose and explain; returns null (computed plan only) if it declines or the answer is unusable. */
async function explain(facts: Facts): Promise<{ answer: ModelRecommendation | null; modelId: string | null }> {
  if (facts.candidates.length === 0) return { answer: null, modelId: null };
  let res = await plan(MODEL, facts);
  if (res.stop_reason === "refusal" && FALLBACK) {
    logger.warn("Primary model declined; trying the fallback", { model: MODEL });
    res = await plan(FALLBACK, facts);
  }
  if (res.stop_reason !== "end_turn") {
    logger.warn("No usable answer from the model", { stopReason: res.stop_reason });
    return { answer: null, modelId: res.model };
  }
  const block = res.content.find((b) => b.type === "text");
  try {
    return { answer: block?.type === "text" ? (JSON.parse(block.text) as ModelRecommendation) : null, modelId: res.model };
  } catch {
    logger.warn("Model answer was not valid JSON");
    return { answer: null, modelId: res.model };
  }
}

export const handler = async (event: { site: string }) => {
  const site = event.site;
  if (!allSites().includes(site)) throw new Error(`Unknown site ${site}`);

  const today = todayInDubai();
  const { rows, auditOn } = await transaction(
    async (db) => ({ rows: await loadInstrumentFacts(db, site), auditOn: await loadAuditDate(db, site) }),
    { sites: [site] },
  );
  // Plans toward the audit date a quality engineer entered; with none, there is nothing to plan this week
  const facts = computeFacts(site, today, rows, CAPACITY, auditOn); // every date and number comes from here
  const { answer, modelId } = await explain(facts);

  const recommendationId = await transaction(
    (db) => saveRecommendation(db, facts, answer, { modelId, promptVersion: PROMPT_VERSION }),
    { sites: [site] },
  );
  logger.info("Audit plan saved", { site, recommendationId, computedChoice: facts.computed_choice, modelAnswered: Boolean(answer) });
  return { site, recommendationId };
};
