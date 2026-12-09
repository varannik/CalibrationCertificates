import { AnthropicBedrock } from "@anthropic-ai/bedrock-sdk";
import { ASK_SYSTEM_PROMPT, ASK_TOOLS } from "../../ai/prompts/ask";
import type { Db } from "./db";
import { badRequest, HttpError } from "./http";
import { logger } from "./logger";

// Bedrock runtime in London: the configured model (ADR 0001). Claude Opus 5.5 by its bare ID is processed in-region;
// dev uses Haiku 4.5 through the EU profile until the account is entitled to Opus 5.5
const client = new AnthropicBedrock({ awsRegion: process.env.BEDROCK_REGION ?? "eu-west-2" });
const MODEL = process.env.BEDROCK_MODEL_ID ?? "anthropic.claude-opus-5-5";
const MAX_ROUNDS = 4; // tool calls per question; each reads the register once

type Create = Parameters<typeof client.messages.create>[0];
type Messages = Create["messages"];

export interface Turn {
  role: "user" | "assistant";
  content: string;
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const date = (v: unknown) => (typeof v === "string" && DATE.test(v) && !Number.isNaN(Date.parse(v)) ? v : null);

/** Checks the conversation the browser sent: alternating turns, ending on the person's question, within limits. */
export function readTurns(raw: unknown): Turn[] {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > 20) throw badRequest("messages must be 1 to 20 turns");
  const turns = raw.map((t) => {
    const role = (t as Turn)?.role, content = (t as Turn)?.content;
    if ((role !== "user" && role !== "assistant") || typeof content !== "string" || !content.trim() || content.length > 4000) {
      throw badRequest("each message needs a role (user or assistant) and 1 to 4000 characters of text");
    }
    return { role, content: content.trim() };
  });
  if (turns[turns.length - 1].role !== "user") throw badRequest("the last message must be the question");
  return turns;
}

/** Checks the sites a question is about: one to ten site ids, each once. Access to each is checked by the route. */
export function readSites(raw: unknown): string[] {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > 10 || !raw.every((s) => typeof s === "string" && /^[a-z0-9-]{1,40}$/.test(s))) {
    throw badRequest("sites must be 1 to 10 site ids");
  }
  return [...new Set(raw as string[])];
}

/**
 * The tools read only operational data: tags, dates, counts and areas. No names or emails reach the model.
 * They read every site the question is about, and each row names its site.
 */
async function runTool(d: Db, sites: string[], name: string, input: Record<string, unknown>): Promise<unknown> {
  const inSites = "= any(string_to_array(:sites, ','))", list = sites.join(",");
  if (name === "changes_since") {
    const since = date(input.since);
    if (!since) return { error: "since must be a date like 2026-12-01" };
    return d.query(
      `select * from (
         select i.site_id as site, i.tag, e.kind, to_char(e.occurred_at, 'YYYY-MM-DD') as day, e.result, e.changes
           from calibration_event e join instrument i on i.id = e.instrument_id
          where i.site_id ${inSites} and e.kind <> 'import' and e.occurred_at >= cast(:since as date)
         union all
         select s.site_id, null::text, s.kind, to_char(s.occurred_at, 'YYYY-MM-DD'), null::text, s.changes
           from site_event s where s.site_id ${inSites} and s.occurred_at >= cast(:since as date)
       ) c order by c.day desc limit 50`,
      { sites: list, since },
    );
  }
  if (name === "instruments_due") {
    const from = date(input.from), to = date(input.to);
    if (!from || !to) return { error: "from and to must be dates like 2026-12-07" };
    return d.query(
      `select i.site_id as site, i.tag, i.type, i.class, i.unit, i.area, to_char(i.due_on, 'YYYY-MM-DD') as due_on,
              exists (select 1 from certificate_version c where c.instrument_id = i.id and c.status = 'current') as certificate_on_file
         from instrument i
        where i.site_id ${inSites} and i.due_on between cast(:from as date) and cast(:to as date)
        order by i.due_on, i.tag limit 150`,
      { sites: list, from, to },
    );
  }
  if (name === "audit_plan") {
    // each site has its own audit date and weekly plan
    const out = [];
    for (const site of sites) {
      const audit = await d.one(
        "select to_char(audit_on, 'YYYY-MM-DD') as audit_on, audit_kind from site where id = :site",
        { site },
      );
      const plan = await d.one(
        `select to_char(audit_on, 'YYYY-MM-DD') as audit_on, to_char(campaign_start, 'YYYY-MM-DD') as campaign_start,
                to_char(campaign_end, 'YYYY-MM-DD') as campaign_end, readiness_without_pct, readiness_with_pct,
                to_char(generated_at, 'YYYY-MM-DD') as generated_on
           from audit_recommendation where site_id = :site order by generated_at desc limit 1`,
        { site },
      );
      out.push({ site, audit: audit?.audit_on ? audit : "No audit date has been entered yet", latest_plan: plan ?? "No weekly plan yet" });
    }
    return out;
  }
  return { error: `Unknown tool ${name}` };
}

/**
 * Turns a Bedrock failure into a message the person can act on. A refusal of the model itself (the account is
 * not entitled to it, or IAM does not allow it) is an outage of Ask, not a bug; throttling and Bedrock's own
 * errors are worth retrying. Anything else stays an unhandled 500.
 */
export function modelFailure(err: unknown): HttpError | null {
  const B = AnthropicBedrock;
  if (err instanceof B.PermissionDeniedError || err instanceof B.AuthenticationError || err instanceof B.NotFoundError) {
    return new HttpError(503, "Ask is not switched on yet: the AI model has not been enabled for this platform's AWS account. Tell your administrator.");
  }
  if (err instanceof B.RateLimitError || err instanceof B.APIConnectionError || (err instanceof B.APIError && (err.status ?? 0) >= 500)) {
    return new HttpError(503, "The advisor is busy just now. Try again in a minute.");
  }
  return null;
}

/** Runs a read in its own short transaction, so no transaction stays open while the model thinks. */
export type Read = <T>(fn: (d: Db) => Promise<T>) => Promise<T>;

/** One question about one or more sites, answered with up to MAX_ROUNDS tool calls. Returns the answer text. */
export async function ask(read: Read, sites: string[], today: string, turns: Turn[]): Promise<{ answer: string; model: string }> {
  const messages: Messages = turns.map((t) => ({ role: t.role, content: t.content }));
  const scope = sites.length === 1 ? `The site is ${sites[0]}.` : `The question covers the sites ${sites.join(" and ")} together; every tool row names its site.`;
  const system = `${ASK_SYSTEM_PROMPT}\n\nToday is ${today}. ${scope}`;
  for (let round = 0; ; round++) {
    let res;
    try {
      res = await client.messages.create({
        model: MODEL,
        max_tokens: 4000,
        system,
        tools: ASK_TOOLS,
        tool_choice: round >= MAX_ROUNDS ? { type: "none" } : { type: "auto" },
        messages,
      });
    } catch (err) {
      const failure = modelFailure(err);
      if (!failure) throw err;
      logger.error("Bedrock did not answer Ask", { model: MODEL, error: err as Error });
      throw failure;
    }
    if (res.stop_reason !== "tool_use") {
      const answer = res.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("\n").trim();
      if (res.stop_reason === "refusal" || !answer) {
        logger.warn("Ask returned no answer", { stopReason: res.stop_reason });
        return { answer: "The advisor could not answer that. Try asking about the register or calibration practice.", model: res.model };
      }
      return { answer, model: res.model };
    }
    messages.push({ role: "assistant", content: res.content });
    const results = [];
    for (const block of res.content) {
      if (block.type !== "tool_use") continue;
      const input = block.input && typeof block.input === "object" ? (block.input as Record<string, unknown>) : {};
      let content: string, isError = false;
      try {
        content = JSON.stringify(await read((d) => runTool(d, sites, block.name, input)));
      } catch (err) {
        logger.warn("Ask tool failed", { tool: block.name, error: err as Error });
        content = "The register could not be read just now.";
        isError = true;
      }
      results.push({ type: "tool_result" as const, tool_use_id: block.id, content, is_error: isError });
    }
    messages.push({ role: "user", content: results });
  }
}
