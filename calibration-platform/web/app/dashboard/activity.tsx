"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { ago, fmtDate, initials, personName, pl, siteLabel, type Activity, type ActivityEvent, type Me } from "@/lib/calib";
import { siteActivity } from "./actions";
import { Modal } from "./modal";
import "./certificates/register.css";   // the dialog's look, shared with the register

type Feed = ({ site: string } & Activity)[];
type Item = { at: string; key: string; event?: ActivityEvent & { site: string }; imported?: { site: string; instruments: number; at: string } };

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

/** Newest first across the sites; each register's import closes its list. */
function items(feed: Feed): Item[] {
  const events = feed.flatMap((a) => a.events.map((e) => ({ ...e, site: a.site })))
    .filter((e) => !(e.kind === "certificate" && /started/.test(e.note ?? "")))
    .sort((a, b) => b.occurred_at.localeCompare(a.occurred_at))
    .map((e, n): Item => ({ at: e.occurred_at, key: `e${n}`, event: e }));
  const imports = feed.filter((a) => a.imported).map((a): Item => ({ at: a.imported!.at, key: `i-${a.site}`, imported: { site: a.site, ...a.imported! } }));
  return [...events, ...imports];
}

function Row({ item, me, today }: { item: Item; me: Me; today: string }) {
  if (item.imported) {
    return (
      <li>
        <span className="av" aria-hidden="true" style={{ background: "var(--sand)", color: "var(--earth)" }}>44</span>
        <span>The {siteLabel(item.imported.site)} register was imported, {pl(item.imported.instruments, "instrument")}<time>{fmtDate(item.imported.at.slice(0, 10))}</time></span>
      </li>
    );
  }
  const e = item.event!, who = personName(me, e.actor, e.actor_name);
  return (
    <li>
      <span className="av" aria-hidden="true">{initials(who === "you" ? (me.name ?? me.email ?? "you") : who)}</span>
      <span>
        <b>{who === "you" ? "You" : who.charAt(0).toUpperCase() + who.slice(1)}</b> {verb(e)}{" "}
        {e.scope === "site" ? `for ${siteLabel(e.site)}` : <Link className="tag lnk" href={`/dashboard/certificates?i=${e.instrument_id}`}>{e.tag}</Link>}
        <time dateTime={e.occurred_at}>{ago(e.occurred_at, today)}</time>
      </span>
    </li>
  );
}

const SHOWN = 3;

/** The latest three changes; Show all opens every change in a dialog, loaded when it opens. */
export function RecentActivity({ me, feed, sites, today }: { me: Me; feed: Feed; sites: string[]; today: string }) {
  const [open, setOpen] = useState(false);
  const [all, setAll] = useState<Item[] | null>(null);
  const [err, setErr] = useState("");
  const [busy, start] = useTransition();
  const list = items(feed);
  if (!list.length) return <p className="empty">No activity for this site yet.</p>;
  const show = () => {
    setOpen(true);
    if (all) return;
    setErr("");
    start(async () => { const r = await siteActivity(sites); if (r.ok) setAll(items(r.data)); else setErr(r.error); });
  };
  return (
    <>
      <ol className="act">{list.slice(0, SHOWN).map((x) => <Row key={x.key} item={x} me={me} today={today} />)}</ol>
      {list.length > SHOWN && <button type="button" className="more" onClick={show}>Show all activity</button>}
      <div className="reg">
        <Modal open={open} onClose={() => setOpen(false)} title="All activity"
          sub={`Every change to ${sites.length > 1 ? "these registers" : `the ${siteLabel(sites[0])} register`}, newest first, with who made it. Each instrument's own history is on its record.`}>
          <div className="scrollist">
            {busy || (!all && !err) ? <p className="hint">Loading the history…</p>
              : err ? <p className="err" role="alert">{err}</p>
              : <ol className="act">{all!.map((x) => <Row key={x.key} item={x} me={me} today={today} />)}</ol>}
          </div>
          <div className="foot"><button type="button" className="btn" onClick={() => setOpen(false)}>Close</button></div>
        </Modal>
      </div>
    </>
  );
}
