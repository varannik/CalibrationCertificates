import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import {
  addDaysIso, ago, areaName, can, fmtDate, fmtLong, fmtMonth, fmtMonthLong, fmtShort, initials, personName, pl, siteLabel,
  SITE_WHAT, statusOf, statusText, unitCode, type ActivityEvent, type Instrument, type Me, type SiteRecord,
} from "@/lib/calib";
import { dashboardContext, getActivity, getBriefing, today as todayAt } from "@/lib/data";
import { Tools } from "./chrome";
import { RingsLoading } from "./scene";
import { AuditCard, DueChart, type Bucket } from "./overview";
import { alertsFor, auditPlan, counts, mayDecide, searchItems, waitingList } from "./summary";

export default function Overview() {
  return (
    <Suspense fallback={<Loading />}>
      <OverviewContent />
    </Suspense>
  );
}

/** While the register loads, the rings tumble in the middle of the page; when it arrives they line up and park. */
function Loading() {
  return <RingsLoading label="Loading the register…" />;
}

function finding(list: Instrument[], c: ReturnType<typeof counts>, sites: string[]) {
  if (!list.length) return sites.length === 1 ? `${siteLabel(sites[0])} has no instruments in the register yet` : "No instruments in the register yet";
  if (!c.exp && !c.d30) return `All ${list.length} instruments are in date`;
  return `${pl(c.exp, "instrument is", "instruments are")} overdue and ${c.d30} more fall due within 30 days`;
}

async function OverviewContent() {
  const { me, chosen, sites, instruments, records } = await dashboardContext();
  // a super admin with no site of their own has no register to show: People is their page
  if (me.admin && !me.sites.length) redirect("/dashboard/people");
  const today = await todayAt();
  const c = counts(instruments, today);
  const waiting = waitingList(instruments);
  const [activity, briefings] = await Promise.all([
    Promise.all(sites.map((s) => getActivity(s).then((a) => ({ site: s, ...a })))),
    Promise.all(sites.map((s) => getBriefing(s).catch(() => null))),
  ]);
  const where = chosen === "all"
    ? sites.map((s) => `the ${siteLabel(s)} ${SITE_WHAT[s] ?? "site"}`).join(" and ")
    : `the ${siteLabel(chosen)} ${SITE_WHAT[chosen] ?? "site"}`;

  // the Audit day card: the chosen site, or with all sites the first that has instruments
  const cardSite = chosen !== "all" ? chosen : sites.find((s) => instruments.some((i) => i.site_id === s)) ?? sites[0];
  const cardRecord = records.find((r) => r.id === cardSite) ?? null;
  const cardList = instruments.filter((i) => i.site_id === cardSite);
  const briefing = briefings[sites.indexOf(cardSite)];
  const otherRecords = chosen === "all" ? records.filter((r) => r.id !== cardSite) : [];

  return (
    <>
      <header className="ph">
        <div>
          <h1>{finding(instruments, c, sites)}</h1>
          <p>{where.charAt(0).toUpperCase() + where.slice(1)}.</p>
        </div>
        <Tools items={searchItems(instruments, today)} alerts={alertsFor(me, instruments, records, today)} today={today} />
      </header>
      <section className="view ov" aria-label="Overview">
        <Kpis list={instruments} c={c} waiting={waiting} sites={sites} today={today} />
        <div className="og">
          <DueCard list={instruments} records={records} chosen={chosen} today={today} />
          <AuditCard
            site={cardSite}
            siteName={siteLabel(cardSite)}
            audit={cardRecord?.audit ?? null}
            setByName={cardRecord?.audit ? personName(me, cardRecord.audit.setBy, cardRecord.audit.setByName) : null}
            canSet={can.setAuditDate(me, cardSite)}
            today={today}
            plan={cardRecord?.audit ? auditPlan(cardList, cardRecord.audit.on, today) : null}
            now={counts(cardList, today)}
            briefing={cardList.length ? briefingText(cardSite, cardList, cardRecord, briefing, today) : null}
            others={otherRecords.map((r) => ({ id: r.id, name: siteLabel(r.id), on: r.audit?.on ?? null }))}
          />
        </div>
        <div className="og2">
          <article className="glass cd" aria-labelledby="oAreaH">
            <h2 id="oAreaH">Where the work is</h2>
            <p className="sub">Areas with the most overdue and soon-due instruments. Open one to fly to it in the plant model.</p>
            <Areas list={instruments} today={today} />
          </article>
          <article className="glass cd" aria-labelledby="oAttnH">
            <h2 id="oAttnH">Needs attention</h2>
            <p className="sub">Most overdue first, then the soonest due. Open one for its record and certificate.</p>
            <Attention list={instruments} today={today} />
          </article>
          <article className="glass cd" aria-labelledby="oApprH">
            <h2 id="oApprH">Waiting for approval</h2>
            <p className="sub">Certificate replacements and out-of-tolerance reviews. Nobody approves their own upload or reviews their own calibration.</p>
            <WaitingList me={me} waiting={waiting} today={today} />
          </article>
          <article className="glass cd" aria-labelledby="oActH">
            <h2 id="oActH">Recent activity</h2>
            <p className="sub">Every change is appended to the history with who made it and when.</p>
            <ActivityList me={me} activity={activity} today={today} />
          </article>
        </div>
      </section>
    </>
  );
}

function Kpis({ list, c, waiting, sites, today }: { list: Instrument[]; c: ReturnType<typeof counts>; waiting: ReturnType<typeof waitingList>; sites: string[]; today: string }) {
  const oldest = list.filter((i) => statusOf(i, today) === "exp").map((i) => i.due_on!).sort()[0];
  const files = list.filter((i) => i.current_certificate_id).length;
  const bySite = sites.map((s) => `${list.filter((i) => i.site_id === s).length || "none yet at"} ${siteLabel(s)}`).join(", ");
  const rep = waiting.filter((w) => w.kind === "replacement").length;
  const tiles: [string, string, React.ReactNode, number, string][] = [
    ["all", "/dashboard/certificates", "Instruments", list.length, sites.length > 1 ? bySite : `${siteLabel(sites[0])}`],
    ["exp", "/dashboard/certificates?f=exp", <><i className="sw" style={{ "--c": "#963e32" } as React.CSSProperties} />Overdue</>, c.exp, oldest ? `oldest fell due ${fmtShort(oldest)}` : "none"],
    ["d30", "/dashboard/certificates?f=d30", <><i className="sw" style={{ "--c": "#a77618" } as React.CSSProperties} />Due within 30 days</>, c.d30, `by ${fmtShort(addDaysIso(today, 30))}`],
    ["files", "/dashboard/certificates?f=nocert", "Certificates on file", files, `of ${pl(list.length, "instrument")}`],
    ["appr", waiting[0] ? `/dashboard/certificates?i=${waiting[0].instrument.id}` : "/dashboard/certificates", "Waiting for approval", waiting.length,
      waiting.length ? `${pl(rep, "replacement")}, ${pl(waiting.length - rep, "review")}` : "nothing waiting"],
  ];
  return (
    <div className="kp">
      {tiles.map(([k, href, label, v, sub]) => (
        <Link key={k} href={href} className="glass kt"><span className="k">{label}</span><span className="v">{v}</span><small>{sub}</small></Link>
      ))}
    </div>
  );
}

function DueCard({ list, records, chosen, today }: { list: Instrument[]; records: SiteRecord[]; chosen: string; today: string }) {
  const t = new Date(`${today}T00:00:00Z`);
  const monthStart = (k: number) => new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + k, 1)).toISOString().slice(0, 10);
  const buckets: Bucket[] = [{ key: "over", label: "Over", year: "due", name: "Overdue", exp: 0, d30: 0, ok: 0, units: {} }];
  for (let k = 0; k < 12; k++) {
    const m = monthStart(k), mm = Number(m.slice(5, 7));
    buckets.push({ key: m, label: fmtMonth(m), year: mm === 1 || k === 0 ? m.slice(0, 4) : "", name: fmtMonthLong(m), exp: 0, d30: 0, ok: 0, units: {} });
  }
  for (const i of list) {
    if (!i.due_on) continue;
    let b: Bucket | undefined;
    if (i.due_on < today) b = buckets[0];
    else {
      const k = (Number(i.due_on.slice(0, 4)) - t.getUTCFullYear()) * 12 + Number(i.due_on.slice(5, 7)) - 1 - t.getUTCMonth();
      if (k < 12) b = buckets[k + 1];
    }
    if (!b) continue;
    const s = statusOf(i, today);
    if (s !== "none") b[s]++;
    b.units[i.unit] = (b.units[i.unit] ?? 0) + 1;
  }
  const marks: Record<number, string> = {};
  for (const r of records) {
    if (!r.audit) continue;
    const k = (Number(r.audit.on.slice(0, 4)) - t.getUTCFullYear()) * 12 + Number(r.audit.on.slice(5, 7)) - 1 - t.getUTCMonth();
    if (k >= 0 && k < 12) marks[k + 1] = [marks[k + 1], `${chosen === "all" ? `${siteLabel(r.id)} audit` : "Audit"} ${fmtShort(r.audit.on)}`].filter(Boolean).join(", ");
  }
  const tot = (b: Bucket) => b.exp + b.d30 + b.ok;
  const months = buckets.slice(1), total = months.reduce((s, b) => s + tot(b), 0);
  const top = months.reduce((m, b) => (tot(b) > tot(m) ? b : m), months[0]);
  const topUnit = Object.entries(top.units).sort((a, b) => b[1] - a[1])[0];
  const sub = !list.length ? "No due dates to show for this site yet."
    : `${top.name.split(" ")[0]} carries ${tot(top)} of the ${total} calibrations due in the next 12 months${topUnit && tot(top) ? `, ${topUnit[1] === tot(top) ? "all" : topUnit[1]} of them in ${topUnit[0]}` : ""}${buckets[0].exp ? `, on top of ${buckets[0].exp} already overdue` : ""}.`;
  return (
    <article className="glass cd chc" aria-labelledby="oChartH">
      <h2 id="oChartH">Calibrations falling due</h2>
      <p className="sub">{sub}</p>
      <DueChart buckets={buckets} marks={marks} empty={!list.length} />
      <div className="lg" aria-hidden="true">
        <span><i className="sw" style={{ "--c": "#963e32" } as React.CSSProperties} />Overdue</span>
        <span><i className="sw" style={{ "--c": "#a77618" } as React.CSSProperties} />Due within 30 days</span>
        <span><i className="sw" style={{ "--c": "#8b9c44" } as React.CSSProperties} />Later</span>
        <span><svg width="14" height="14"><path d="M7 1v12" stroke="#576627" strokeWidth="1.5" strokeDasharray="3 2" /></svg>Audit day</span>
      </div>
    </article>
  );
}

function Areas({ list, today }: { list: Instrument[]; today: string }) {
  const by = new Map<string, { key: string; i: Instrument; exp: number; d30: number; ok: number; none: number }>();
  for (const i of list) {
    const key = `${unitCode(i.unit)}|${i.area ?? ""}`;
    const a = by.get(`${i.site_id}/${key}`) ?? { key, i, exp: 0, d30: 0, ok: 0, none: 0 };
    a[statusOf(i, today)]++;
    by.set(`${i.site_id}/${key}`, a);
  }
  const top = [...by.values()].filter((a) => a.exp + a.d30).sort((a, b) => b.exp - a.exp || b.d30 - a.d30).slice(0, 6);
  if (!top.length) return <p className="empty">{list.length ? "No area has overdue or soon-due instruments." : "No areas to show for this site yet."}</p>;
  const max = Math.max(...top.map((a) => a.exp + a.d30 + a.ok));
  return (
    <div className="rows">
      {top.map((a) => {
        const total = a.exp + a.d30 + a.ok;
        return (
          <Link key={`${a.i.site_id}/${a.key}`} className="ar" href={`/dashboard/visualise?focus=${encodeURIComponent(a.key)}`}>
            <span className="an">{areaName(a.i.area)}<small>{a.i.unit}</small></span>
            <span className="ab" style={{ width: `${((total / max) * 100).toFixed(1)}%` }}>
              {([["exp", "#963e32"], ["d30", "#a77618"], ["ok", "#b2be8b"]] as const).filter(([k]) => a[k]).map(([k, col]) => (
                <i key={k} style={{ "--c": col, flex: a[k] } as React.CSSProperties} />
              ))}
            </span>
            <span className="av2">{a.exp ? <><b>{a.exp}</b> overdue</> : <><b>{a.d30}</b> due soon</>}</span>
          </Link>
        );
      })}
    </div>
  );
}

function Attention({ list, today }: { list: Instrument[]; today: string }) {
  const top = list.filter((i) => i.due_on && i.due_on <= addDaysIso(today, 30)).sort((a, b) => a.due_on!.localeCompare(b.due_on!) || a.tag.localeCompare(b.tag)).slice(0, 6);
  if (!top.length) return <p className="empty">{list.length ? "Nothing is overdue or due within 30 days." : "No instruments for this site yet."}</p>;
  return (
    <div className="rows">
      {top.map((i) => (
        <Link key={i.id} className="rw" href={`/dashboard/certificates?i=${i.id}`}>
          <span className="t"><span className="tag">{i.tag}</span><small>{i.type}, {areaName(i.area)}</small></span>
          <span className="r"><span className={`pl p-${statusOf(i, today)}`}>{statusText(i, today)}</span>due {fmtShort(i.due_on)}</span>
        </Link>
      ))}
    </div>
  );
}

function WaitingList({ me, waiting, today }: { me: Me; waiting: ReturnType<typeof waitingList>; today: string }) {
  if (!waiting.length) return <p className="empty">Nothing is waiting for approval.</p>;
  return (
    <div className="rows">
      {waiting.map((w) => {
        const who = personName(me, w.by, w.byName);
        const what = w.kind === "replacement"
          ? `Replacement to version ${w.version}, sent by ${who} ${ago(w.at, today)}`
          : `Out-of-tolerance review: ${w.instrument.review?.result === "fail" ? "failed" : "adjusted"}, recorded by ${who} ${ago(w.at, today)}`;
        const tag = mayDecide(me, w) ? ["p-ok", w.kind === "replacement" ? "You can approve" : "You can review"]
          : w.by === me.sub ? ["p-none", "Yours: someone else decides"] : ["p-none", "Quality engineer"];
        return (
          <Link key={`${w.kind}-${w.instrument.id}`} className="rw" href={`/dashboard/certificates?i=${w.instrument.id}`}>
            <span className="t"><span className="tag">{w.instrument.tag}</span><small>{what}</small></span>
            <span className="r"><span className={`pl ${tag[0]}`}>{tag[1]}</span></span>
          </Link>
        );
      })}
    </div>
  );
}

const VERB: Record<string, string> = {
  edit: "edited", approval: "approved the new certificate for", rejection: "rejected the replacement for", review: "closed the out-of-tolerance review for", scan: "scanned the certificate for", created: "added",
};
function verb(e: ActivityEvent) {
  if (e.scope === "site") {
    const ch = e.changes.find((c) => c.field === "audit_on");
    return ch?.from ? `moved the audit from ${fmtDate(String(ch.from))} to ${fmtDate(String(ch.to))}` : `set the audit date to ${fmtDate(String(ch?.to ?? ""))}`;
  }
  if (e.kind === "calibration") return `recorded a calibration (${e.result === "pass" ? "passed" : e.result}) on`;
  if (e.kind === "certificate") return /awaits approval|Replacement/.test(e.note ?? "") ? "sent a replacement certificate for" : "uploaded the certificate for";
  return VERB[e.kind] ?? "changed";
}

function ActivityList({ me, activity, today }: { me: Me; activity: ({ site: string } & { events: ActivityEvent[]; imported: { instruments: number; at: string } | null })[]; today: string }) {
  const events = activity.flatMap((a) => a.events.map((e) => ({ ...e, site: a.site })))
    .filter((e) => !(e.kind === "certificate" && /started/.test(e.note ?? "")))
    .sort((a, b) => b.occurred_at.localeCompare(a.occurred_at)).slice(0, 6);
  const imports = activity.filter((a) => a.imported);
  if (!events.length && !imports.length) return <p className="empty">No activity for this site yet.</p>;
  return (
    <ol className="act">
      {events.map((e, n) => {
        const who = personName(me, e.actor, e.actor_name);
        return (
          <li key={n}>
            <span className="av" aria-hidden="true">{initials(who === "you" ? (me.name ?? me.email ?? "you") : who)}</span>
            <span>
              <b>{who === "you" ? "You" : who.charAt(0).toUpperCase() + who.slice(1)}</b> {verb(e)}{" "}
              {e.scope === "site" ? `for ${siteLabel(e.site)}` : <Link className="tag lnk" href={`/dashboard/certificates?i=${e.instrument_id}`}>{e.tag}</Link>}
              <time dateTime={e.occurred_at}>{ago(e.occurred_at, today)}</time>
            </span>
          </li>
        );
      })}
      {imports.map((a) => (
        <li key={`import-${a.site}`}>
          <span className="av" aria-hidden="true" style={{ background: "var(--sand)", color: "var(--earth)" }}>44</span>
          <span>The {siteLabel(a.site)} register was imported, {pl(a.imported!.instruments, "instrument")}<time>{fmtDate(a.imported!.at.slice(0, 10))}</time></span>
        </li>
      ))}
    </ol>
  );
}

/** The weekly briefing: the planner's, once it has planned toward the entered audit date; otherwise written from the figures. */
function briefingText(site: string, list: Instrument[], record: SiteRecord | null, stored: { script: string; created_at: string } | null, today: string) {
  const audit = record?.audit ?? null;
  if (stored && audit && stored.created_at > audit.setAt) return stored.script;
  const c = counts(list, today);
  const over = list.filter((i) => statusOf(i, today) === "exp");
  const tally = <K extends string>(f: (i: Instrument) => K) => Object.entries(over.reduce<Record<string, number>>((m, i) => ((m[f(i)] = (m[f(i)] ?? 0) + 1), m), {})).sort((a, b) => b[1] - a[1]);
  const types = tally((i) => i.type.toLowerCase()).slice(0, 2).map((x) => x[0]);
  const last = (s: string) => s.split(" ").pop(), head = (s: string) => s.split(" ").slice(0, -1).join(" ");
  const typeText = types.length === 2 && last(types[0]) === last(types[1]) ? `${head(types[0])} and ${head(types[1])} ${last(types[0])}s` : types.map((t) => `${t}s`).join(" and ");
  const unit = tally((i) => i.unit.toLowerCase())[0]?.[0], day = tally((i) => i.due_on!)[0]?.[0];
  const files = list.filter((i) => i.current_certificate_id).length;
  const plan = audit ? auditPlan(list, audit.on, today) : null;
  return `Good morning. This is the calibration briefing for ${siteLabel(site)}. ` +
    (c.exp ? `${pl(c.exp, "instrument is", "instruments are")} overdue, mostly ${typeText} in ${unit} that fell due on ${fmtShort(day)}, and ${c.d30} more fall due within thirty days. ` : `Nothing is overdue, and ${c.d30} instruments fall due within thirty days. `) +
    (files ? `${files} of ${list.length} certificate files are stored so far, so uploading the rest is the first job. ` : "No certificate files are stored yet, so uploading the existing certificates is the first job. ") +
    (audit && plan
      ? `The ${audit.kind} audit is on ${fmtLong(audit.on)}. ${plan.campaign ? `${pl(plan.campaign, "more instrument falls", "more instruments fall")} due before then; calibrating ${plan.campaign === 1 ? "it" : "them"} ${plan.when}, one area at a time, keeps every instrument in date on the day.` : "Nothing else falls due before then."}`
      : "No audit date is set yet, so there is no campaign to plan; a quality engineer or manager can enter it on the dashboard.");
}
