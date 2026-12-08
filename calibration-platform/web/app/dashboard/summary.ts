import {
  addDaysIso, areaName, can, daysToDue, fmtDate, fmtShort, pl, siteLabel, statusOf, statusText,
  type Instrument, type Me, type SiteRecord,
} from "@/lib/calib";
import type { Alert, SearchItem } from "./chrome";

/** Figures shared by the pages: computed on the server from the instruments the API returned. */

export function counts(list: Instrument[], today: string) {
  const c = { exp: 0, d30: 0, ok: 0, none: 0 };
  for (const i of list) c[statusOf(i, today)]++;
  return c;
}

export interface Waiting { instrument: Instrument; kind: "replacement" | "review"; by: string; byName: string | null; at: string; version?: number }

/** Replacements and out-of-tolerance reviews that wait for a quality engineer, oldest first. */
export function waitingList(list: Instrument[]): Waiting[] {
  const out: Waiting[] = [];
  for (const i of list) {
    if (i.pending) out.push({ instrument: i, kind: "replacement", by: i.pending.uploadedBy, byName: i.pending.uploadedByName, at: i.pending.uploadedAt, version: i.pending.version });
    if (i.review) out.push({ instrument: i, kind: "review", by: i.review.recordedBy, byName: i.review.recordedByName, at: i.review.recordedAt });
  }
  return out.sort((a, b) => a.at.localeCompare(b.at));
}
export const mayDecide = (me: Me, w: Waiting) =>
  w.kind === "replacement" ? can.decide(me, w.instrument.site_id, w.by) : can.review(me, w.instrument.site_id, w.by);

export function searchItems(list: Instrument[], today: string): SearchItem[] {
  return list.map((i) => ({ id: i.id, tag: i.tag, type: i.type, area: areaName(i.area), serial: i.serial ?? "", status: statusOf(i, today), statusText: statusText(i, today) }));
}

export function alertsFor(me: Me, list: Instrument[], records: SiteRecord[], today: string): Alert[] {
  const out: Alert[] = [];
  const c = counts(list, today);
  if (c.exp) out.push({ key: "exp", title: `${pl(c.exp, "instrument")} overdue`, sub: "Open the register filtered to overdue instruments", href: "/dashboard/certificates?f=exp" });
  const waiting = waitingList(list);
  if (waiting.length) {
    const mine = waiting.filter((w) => mayDecide(me, w));
    out.push({
      key: "appr",
      title: `${pl(waiting.length, "item")} waiting for approval`,
      sub: mine.length ? `You can decide ${mine.length} of them` : "A quality engineer who did not upload or record them decides",
      href: `/dashboard/certificates?i=${(mine[0] ?? waiting[0]).instrument.id}`,
    });
  }
  for (const r of records) {
    if (!r.audit) {
      out.push({ key: `aud-${r.id}`, title: `No audit date set for ${siteLabel(r.id)}`, sub: can.setAuditDate(me, r.id) ? "Enter it on the Overview" : "A quality engineer or manager at the site enters it", href: "/dashboard#audit" });
    } else {
      const n = daysToDue({ due_on: r.audit.on }, today) ?? 0;
      if (n >= 0 && n <= 120) out.push({ key: `aud-${r.id}`, title: `${siteLabel(r.id)} audit in ${pl(n, "day")}`, sub: `${fmtDate(r.audit.on)}, ${r.audit.kind}`, href: "/dashboard#audit" });
    }
  }
  return out;
}

/** What has to happen before an audit date: the plan the Audit day card shows. */
export function auditPlan(list: Instrument[], auditOn: string, today: string) {
  const lapse = list.filter((i) => i.due_on && i.due_on < auditOn);
  const campaign = lapse.filter((i) => (daysToDue(i, today) ?? 0) > 30);
  const start = addDaysIso(auditOn, -42), end = addDaysIso(auditOn, -14), soonest = addDaysIso(today, 31);
  const from = start < soonest ? soonest : start;
  return {
    toGo: daysToDue({ due_on: auditOn }, today) ?? 0,
    inDate: list.length - lapse.length,
    total: list.length,
    campaign: campaign.length,
    span: end <= soonest ? "Now" : `${fmtShort(from)}–${fmtShort(end)}`,
    when: end <= soonest ? "now" : `from ${fmtShort(from)} to ${fmtShort(end)}`,
    files: list.filter((i) => i.current_certificate_id).length,
  };
}
