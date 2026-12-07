import type { Db } from "./db";
import { addDays, daysBetween } from "./sites";

export interface InstrumentFact {
  tag: string;
  class: string;
  due_on: string | null;
  has_certificate: boolean;
}

export interface Candidate {
  audit_on: string;
  window: { start: string; end: string };
  must_calibrate: number;
  campaign: { start: string; end: string; weeks: number };
  feasible: boolean;
  readiness_without_action_pct: number;
  readiness_with_plan_pct: number;
}

export interface Facts {
  site: string;
  today: string;
  crew_capacity_per_week: number;
  totals: { instruments: number; overdue: number; due_30_days: number; due_90_days: number; without_certificate: number };
  by_class: Record<string, { instruments: number; overdue: number }>;
  candidates: Candidate[];
  computed_choice: string | null;
}

const pct = (n: number, d: number) => (d === 0 ? 0 : Math.round((100 * n) / d));

/**
 * The plan toward an audit date: its workload, campaign and readiness. Pure, so it is unit-tested.
 * With `auditOn` (the date a quality engineer entered) there is one candidate, that date; with `auditOn` null there is
 * nothing to plan. Without the argument it offers Mondays between 4 and 26 weeks ahead, as before audit dates were entered.
 */
export function computeFacts(site: string, today: string, rows: InstrumentFact[], capacity: number, auditOn?: string | null): Facts {
  const total = rows.length;
  const dueWithin = (days: number) => rows.filter((r) => r.due_on !== null && r.due_on >= today && r.due_on <= addDays(today, days)).length;
  const overdue = rows.filter((r) => r.due_on === null || r.due_on < today).length;

  const by_class: Facts["by_class"] = {};
  for (const r of rows) {
    const c = (by_class[r.class] ??= { instruments: 0, overdue: 0 });
    c.instruments++;
    if (r.due_on === null || r.due_on < today) c.overdue++;
  }

  // First Monday at least 28 days out (UTC day 1 = Monday)
  let first = addDays(today, 28);
  while (new Date(`${first}T00:00:00Z`).getUTCDay() !== 1) first = addDays(first, 1);

  const totals = () => ({
    instruments: total,
    overdue,
    due_30_days: dueWithin(30),
    due_90_days: dueWithin(90),
    without_certificate: rows.filter((r) => !r.has_certificate).length,
  });

  const candidateFor = (d: string): Candidate => {
    const buffer = addDays(d, 30); // nothing may expire within 30 days after the audit either
    const must = rows.filter((r) => r.due_on === null || r.due_on < buffer).length;
    const leadWeeks = Math.floor(daysBetween(today, d) / 7);
    const weeks = Math.max(1, Math.ceil(must / capacity));
    const available = Math.max(0, leadWeeks - 1); // keep the last week before the audit free
    const feasible = must === 0 || weeks <= available;
    const end = addDays(d, -8);
    const start = feasible ? addDays(end, -(weeks * 7) + 1) : today;
    const done = feasible ? must : Math.min(must, capacity * available);
    const readyWithout = rows.filter((r) => r.due_on !== null && r.due_on >= buffer && r.has_certificate).length;
    return {
      audit_on: d,
      window: { start: addDays(d, -7), end: addDays(d, 4) },
      must_calibrate: must,
      campaign: { start: start < today ? today : start, end, weeks },
      feasible,
      readiness_without_action_pct: pct(readyWithout, total),
      readiness_with_plan_pct: pct(total - must + done, total),
    };
  };

  if (auditOn !== undefined) {
    const entered = auditOn && auditOn > today ? [candidateFor(auditOn)] : [];
    return { site, today, crew_capacity_per_week: capacity, totals: totals(), by_class, candidates: entered, computed_choice: entered[0]?.audit_on ?? null };
  }

  const all: Candidate[] = [];
  for (let d = first; daysBetween(today, d) <= 182; d = addDays(d, 7)) all.push(candidateFor(d));

  const feasible = all.filter((c) => c.feasible);
  const candidates = (feasible.length ? feasible : [...all].sort((a, b) => b.readiness_with_plan_pct - a.readiness_with_plan_pct)).slice(0, 8);
  candidates.sort((a, b) => a.audit_on.localeCompare(b.audit_on));
  const best = [...candidates].sort((a, b) => b.readiness_with_plan_pct - a.readiness_with_plan_pct || a.audit_on.localeCompare(b.audit_on))[0];

  return {
    site,
    today,
    crew_capacity_per_week: capacity,
    totals: totals(),
    by_class,
    candidates,
    computed_choice: best?.audit_on ?? null,
  };
}

/** The audit date a quality engineer entered for the site, or null. */
export async function loadAuditDate(db: Db, site: string): Promise<string | null> {
  const row = await db.one<{ audit_on: string | null }>("select to_char(audit_on, 'YYYY-MM-DD') as audit_on from site where id = :site", { site });
  return row?.audit_on ?? null;
}

export async function loadInstrumentFacts(db: Db, site: string): Promise<InstrumentFact[]> {
  return db.query<InstrumentFact & Record<string, unknown>>(
    `select i.tag, i.class, to_char(i.due_on, 'YYYY-MM-DD') as due_on,
            exists (select 1 from certificate_version c where c.instrument_id = i.id and c.status = 'current') as has_certificate
       from instrument i where i.site_id = :site`,
    { site },
  );
}

/** Stores the plan. Dates and numbers always come from the computed candidate, never from model text. */
export async function saveRecommendation(
  db: Db,
  facts: Facts,
  model: { recommended_audit_on: string; why: string; first_actions: string[]; risks: string[]; script: string } | null,
  meta: { modelId: string | null; promptVersion: string },
): Promise<string | null> {
  const chosenDate = model && facts.candidates.some((c) => c.audit_on === model.recommended_audit_on) ? model.recommended_audit_on : facts.computed_choice;
  const chosen = facts.candidates.find((c) => c.audit_on === chosenDate);
  if (!chosen) return null; // no instruments: nothing to plan

  const narrative = model && chosenDate === model.recommended_audit_on
    ? {
        why: model.why,
        first_actions: model.first_actions.slice(0, 5),
        risks: model.risks.slice(0, 4),
        script: model.script,
      }
    : null;

  const row = await db.one<{ id: string }>(
    `insert into audit_recommendation (site_id, audit_on, window_start, window_end, campaign_start, campaign_end,
                                       readiness_without_pct, readiness_with_pct, facts, narrative, model_id, prompt_version)
     values (:site, cast(:audit as date), cast(:ws as date), cast(:we as date), cast(:cs as date), cast(:ce as date),
             :rwo, :rw, cast(:facts as jsonb), cast(:narrative as jsonb), :model, :prompt)
     returning id`,
    {
      site: facts.site,
      audit: chosen.audit_on,
      ws: chosen.window.start,
      we: chosen.window.end,
      cs: chosen.campaign.start,
      ce: chosen.campaign.end,
      rwo: chosen.readiness_without_action_pct,
      rw: chosen.readiness_with_plan_pct,
      facts,
      narrative,
      model: narrative ? meta.modelId : null,
      prompt: meta.promptVersion,
    },
  );
  return row?.id ?? null;
}
