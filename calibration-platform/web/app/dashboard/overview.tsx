"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { addDaysIso, AUDIT_KINDS, fmtDate, fmtShort, pl, type Audit } from "@/lib/calib";
import { chooseSite, setAuditDate } from "./actions";

export interface Bucket { key: string; label: string; year: string; name: string; exp: number; d30: number; ok: number; units: Record<string, number> }

/** Instruments falling due, overdue first then month by month, with each site's audit day marked. */
export function DueChart({ buckets, marks, empty }: { buckets: Bucket[]; marks: Record<number, string>; empty: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 240 });
  const [tip, setTip] = useState<{ i: number; x: number } | null>(null);
  const router = useRouter();
  useEffect(() => {
    const el = box.current!;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const tot = (b: Bucket) => b.exp + b.d30 + b.ok;
  const max = Math.max(1, ...buckets.map(tot)), H = size.h - 52, narrow = size.w > 0 && size.w < 470;
  const show = (i: number, el: HTMLElement) => setTip({ i, x: el.offsetLeft + el.offsetWidth / 2 });
  const b = tip ? buckets[tip.i] : null;
  return (
    <>
      <div className="due" ref={box} role="img" aria-label="Instruments falling due by month" onPointerLeave={() => setTip(null)}>
        {empty && <p className="empty" style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", margin: 0 }}>No due dates until this site’s register is loaded.</p>}
        {buckets.map((bk, i) => {
          const t = tot(bk);
          const segs = ([["ok", "#8b9c44"], ["d30", "#a77618"], ["exp", "#963e32"]] as const).filter(([k]) => bk[k]).map(([k, c]) => [c, Math.max(3, (bk[k] / max) * H)] as const);
          const barH = segs.reduce((s, x) => s + x[1] + 2, 0);
          const clickable = (i === 0 && bk.exp > 0) || bk.d30 > 0;
          return (
            <button
              key={bk.key} type="button" className={`col${marks[i] ? " aud" : ""}`} data-a={marks[i]} aria-label={`${bk.name}: ${t} due`}
              style={{ cursor: clickable ? "pointer" : "default" }}
              onPointerEnter={(e) => show(i, e.currentTarget)} onFocus={(e) => show(i, e.currentTarget)} onBlur={() => setTip(null)}
              onClick={() => { if (i === 0 && bk.exp) router.push("/dashboard/certificates?f=exp"); else if (bk.d30) router.push("/dashboard/certificates?f=d30"); }}
            >
              {marks[i] && <span className="aline" style={{ height: Math.max(0, size.h - 22 - barH - (t ? 26 : 4)) }} />}
              <span className="n">{t || ""}</span>
              <span className="stk">{segs.map(([c, h], n) => <i key={n} style={{ "--c": c, height: `${h.toFixed(1)}px` } as React.CSSProperties} />)}</span>
            </button>
          );
        })}
        {b && tip && (
          <div className="ctip glass" style={{ left: Math.max(0, Math.min(size.w - 240, tip.x - 120)), top: -8 }}>
            <b>{b.name}</b>
            {tot(b) ? <>{pl(tot(b), "instrument")}: {Object.entries(b.units).sort((x, y) => y[1] - x[1]).map(([u, n]) => `${n} ${u}`).join(", ")}</> : "Nothing falls due"}
            {b.d30 > 0 && b.key !== "over" && <><br />{b.d30 === tot(b) ? "All" : b.d30} within 30 days</>}
            {(b.key === "over" && b.exp > 0) || b.d30 > 0 ? <><br />Open them in the register</> : null}
          </div>
        )}
      </div>
      <div className="mon" aria-hidden="true">
        {buckets.map((bk, i) => (
          <span key={bk.key}>{i === 0 ? (narrow ? "Late" : "Over") : narrow ? bk.label.slice(0, 1) : bk.label}<b>{i === 0 ? (narrow ? "" : "due") : narrow && i === 1 ? "" : bk.year}</b></span>
        ))}
      </div>
    </>
  );
}

interface Plan { toGo: number; inDate: number; total: number; campaign: number; span: string; files: number }

/** Audit day: entered by a quality engineer or manager; the card then plans what has to be calibrated before it. */
export function AuditCard(p: {
  site: string; siteName: string; audit: Audit | null; setByName: string | null; canSet: boolean; today: string;
  plan: Plan | null; now: { exp: number; d30: number }; briefing: string | null; others: { id: string; name: string; on: string | null }[];
}) {
  const [editing, setEditing] = useState(false);
  const [date, setDate] = useState(p.audit?.on ?? "");
  const [kind, setKind] = useState(p.audit?.kind ?? AUDIT_KINDS[0]);
  const [error, setError] = useState("");
  const [saving, start] = useTransition();
  const router = useRouter();
  useEffect(() => { setEditing(false); setDate(p.audit?.on ?? ""); setKind(p.audit?.kind ?? AUDIT_KINDS[0]); setError(""); }, [p.site, p.audit?.on, p.audit?.kind]);

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!date) return setError("Enter the audit date.");
    if (date <= p.today) return setError("The audit date must be after today.");
    setError("");
    start(async () => {
      const r = await setAuditDate(p.site, date, kind);
      if (!r.ok) setError(r.error);
      else setEditing(false);
    });
  };
  const switchSite = (id: string) => start(async () => { await chooseSite(id); router.refresh(); });
  const showForm = !p.audit || editing;
  const a = p.audit, plan = p.plan;
  return (
    <article className="glass cd rec" id="audit" aria-labelledby="oRecH">
      <h2 id="oRecH">Audit day</h2>
      <p className="sub">{p.siteName}{a ? `, ${a.kind}` : ""}</p>
      {showForm ? (
        <>
          {!a && <p className="win" style={{ marginTop: 12 }}>No audit date is set yet. Once it is, this card plans the calibrations that would lapse before it, and Visualise and the Advisor mark the day.</p>}
          {p.canSet ? (
            <form className="audf" noValidate onSubmit={save}>
              <label><span>Audit date</span><input type="date" min={addDaysIso(p.today, 1)} value={date} onChange={(e) => setDate(e.target.value)} /></label>
              <label><span>Which audit</span><select value={kind} onChange={(e) => setKind(e.target.value)}>{AUDIT_KINDS.map((k) => <option key={k}>{k}</option>)}</select></label>
              {error && <p className="err" role="alert">{error}</p>}
              <div className="btns">
                <button type="submit" className="bt pr" disabled={saving}>{saving ? "Saving…" : "Save audit date"}</button>
                {a && <button type="button" className="bt" onClick={() => setEditing(false)}>Cancel</button>}
              </div>
            </form>
          ) : <p className="hint">A quality engineer or manager at {p.siteName} enters the audit date.</p>}
        </>
      ) : a && plan && (
        <>
          <span className="big">{fmtShort(a.on)}<span style={{ color: "var(--shale)" }}> {a.on.slice(0, 4)}</span></span>
          <p className="win">
            {plan.toGo < 0 ? `${pl(-plan.toGo, "day")} ago` : plan.toGo === 0 ? "Today" : `In ${pl(plan.toGo, "day")}`}
            {plan.total ? `. Without more calibrations, ${plan.inDate} of ${plan.total} instruments would be in date on the day.` : "."}
          </p>
          {plan.total ? (
            <ol className="steps">
              {(p.now.exp > 0 || p.now.d30 > 0) && <li><b>Now</b><span>Calibrate the {pl(p.now.exp, "overdue instrument")} and the {p.now.d30} due within 30 days</span></li>}
              {plan.campaign > 0 && <li><b>{plan.span}</b><span>Calibrate the {pl(plan.campaign, "instrument")} that would lapse before audit day, one area at a time; finishing two weeks early leaves time to redo a failure</span></li>}
              <li><b>{fmtShort(a.on)}</b><span>Audit, with {plan.files} of {plan.total} certificate files on record so far</span></li>
            </ol>
          ) : <p className="hint">No instruments in this site’s register yet, so there is nothing to plan.</p>}
          <div className="rst"><span>Set by {p.setByName}, {fmtDate(a.setAt.slice(0, 10))}{a.previousOn ? `; was ${fmtDate(a.previousOn)}` : ""}</span></div>
          <div className="btns">
            {p.canSet && <button type="button" className="bt" onClick={() => setEditing(true)}>Change the date</button>}
            <Link className="bt" href="/dashboard/advisor">Compare options</Link>
          </div>
          {!p.canSet && <p className="hint">A quality engineer or manager changes the audit date.</p>}
        </>
      )}
      {p.briefing && <details><summary>Read this week’s briefing</summary><p>{p.briefing}</p></details>}
      {p.others.map((o) => (
        <p key={o.id} className="hint">{o.name}: {o.on ? `audit on ${fmtDate(o.on)}` : "no audit date set"}. <button type="button" className="lnk" onClick={() => switchSite(o.id)}>Open {o.name}</button></p>
      ))}
    </article>
  );
}
