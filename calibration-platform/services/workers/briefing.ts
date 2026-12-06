import { ApplyGuardrailCommand, BedrockRuntimeClient } from "@aws-sdk/client-bedrock-runtime";
import { PollyClient, SynthesizeSpeechCommand, type VoiceId } from "@aws-sdk/client-polly";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { transaction } from "../shared/db";
import { logger } from "../shared/logger";
import { todayInDubai } from "../shared/sites";

const bedrock = new BedrockRuntimeClient({ region: process.env.BEDROCK_REGION });
const polly = new PollyClient({});
const s3 = new S3Client({});

interface Recommendation extends Record<string, unknown> {
  audit_on: string;
  readiness_without_pct: number;
  readiness_with_pct: number;
  campaign_start: string;
  campaign_end: string;
  narrative: string | { script?: string } | null;
}

const spokenDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/** Used when the model gave no script: a plain, factual briefing from the computed plan. */
function fallbackScript(site: string, r: Recommendation): string {
  return [
    `Good morning. This is the calibration briefing for ${site}.`,
    `The recommended audit date is ${spokenDate(r.audit_on)}.`,
    `Without action, ${r.readiness_without_pct} percent of instruments would be in calibration on that day; with the plan, ${r.readiness_with_pct} percent.`,
    `The calibration campaign runs from ${spokenDate(r.campaign_start)} to ${spokenDate(r.campaign_end)}.`,
    "The full plan and the list of instruments are in the calibration register.",
  ].join(" ");
}

/** Guardrail on the text before it is stored or spoken: personal data is masked, off-topic content blocked. */
async function guard(text: string): Promise<string> {
  const out = await bedrock.send(
    new ApplyGuardrailCommand({
      guardrailIdentifier: process.env.GUARDRAIL_ID,
      guardrailVersion: process.env.GUARDRAIL_VERSION,
      source: "OUTPUT",
      content: [{ text: { text } }],
    }),
  );
  if (out.action === "GUARDRAIL_INTERVENED") {
    logger.warn("Guardrail intervened on the briefing");
    return out.outputs?.map((o) => o.text ?? "").join(" ").trim() || "";
  }
  return text;
}

export const handler = async (event: { site: string; recommendationId: string | null }) => {
  const { site, recommendationId } = event;
  if (!recommendationId) return { site, skipped: "no recommendation" };

  const rec = await transaction(
    (db) =>
      db.one<Recommendation>(
        `select to_char(audit_on, 'YYYY-MM-DD') as audit_on, readiness_without_pct, readiness_with_pct,
                to_char(campaign_start, 'YYYY-MM-DD') as campaign_start, to_char(campaign_end, 'YYYY-MM-DD') as campaign_end, narrative
           from audit_recommendation where id = cast(:id as uuid)`,
        { id: recommendationId },
      ),
    { sites: [site] },
  );
  if (!rec) throw new Error(`Recommendation ${recommendationId} not found`);

  const narrative = typeof rec.narrative === "string" ? (JSON.parse(rec.narrative) as { script?: string }) : rec.narrative;
  const script = (await guard(narrative?.script || fallbackScript(site, rec))) || fallbackScript(site, rec);

  const speech = await polly.send(
    new SynthesizeSpeechCommand({
      Engine: "generative",
      VoiceId: (process.env.POLLY_VOICE ?? "Amy") as VoiceId,
      LanguageCode: "en-GB",
      OutputFormat: "mp3",
      Text: script.slice(0, 2900),
    }),
  );
  const audio = await speech.AudioStream!.transformToByteArray();

  const date = todayInDubai();
  const base = `briefings/${site}/${date}-${recommendationId}`;
  await s3.send(new PutObjectCommand({ Bucket: process.env.OPS_BUCKET, Key: `${base}.mp3`, Body: audio, ContentType: "audio/mpeg" }));
  await s3.send(new PutObjectCommand({ Bucket: process.env.OPS_BUCKET, Key: `${base}.txt`, Body: script, ContentType: "text/plain; charset=utf-8" }));

  await transaction(
    (db) =>
      db.exec(
        `insert into briefing (site_id, recommendation_id, script, audio_key, voice)
         values (:site, cast(:rec as uuid), :script, :key, :voice)`,
        { site, rec: recommendationId, script, key: `${base}.mp3`, voice: process.env.POLLY_VOICE ?? "Amy" },
      ),
    { sites: [site] },
  );
  logger.info("Briefing recorded", { site, recommendationId, characters: script.length });
  return { site, recommendationId, audioKey: `${base}.mp3` };
};
