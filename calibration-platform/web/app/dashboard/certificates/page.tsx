import { Suspense } from "react";
import { fmtDate, pl, siteLabel, statusOf } from "@/lib/calib";
import { dashboardContext, getMe, today as todayAt } from "@/lib/data";
import { Tools } from "../chrome";
import { alertsFor, counts, searchItems, waitingList } from "../summary";
import { InstrumentCard } from "./card";
import { RegisterList, type ListRow } from "./list";
import "./register.css";
import "./reg-app.css";

type Search = Promise<{ i?: string; f?: string; q?: string }>;

export default function Certificates({ searchParams }: { searchParams: Search }) {
  return (
    <Suspense fallback={<header className="ph"><div><h1>Certificate register</h1><p>Loading the register…</p></div></header>}>
      <Register searchParams={searchParams} />
    </Suspense>
  );
}

const FILTERS = new Set(["all", "exp", "d30", "nocert", "waiting"]);

async function Register({ searchParams }: { searchParams: Search }) {
  const sp = await searchParams;
  const { me, sites, instruments, records } = await dashboardContext();
  const today = await todayAt();
  const c = counts(instruments, today);
  const waiting = waitingList(instruments);
  const files = instruments.filter((i) => i.current_certificate_id).length;
  const filter = sp.f && FILTERS.has(sp.f) ? sp.f : "all";
  // the instrument card: the one asked for, or the most urgent
  const first = [...instruments].sort((a, b) => (a.due_on ?? "9999").localeCompare(b.due_on ?? "9999"))[0];
  const selected = sp.i && instruments.some((i) => i.id === sp.i) ? sp.i : first?.id ?? null;
  const rows: ListRow[] = instruments.map((i) => ({
    id: i.id, tag: i.tag, type: i.type, area: i.area, unit: i.unit, site: i.site_id, serial: i.serial ?? "", description: i.description ?? "", make: i.make ?? "",
    due: i.due_on, status: statusOf(i, today), cert: i.current_certificate_version, waiting: Boolean(i.pending || i.review),
  }));
  return (
    <>
      <header className="ph">
        <div>
          <h1>Certificate register</h1>
          <p>One record per instrument, an append-only history of every change, and certificates kept as versions. A replacement waits for a quality engineer who did not upload it.</p>
        </div>
        <Tools items={searchItems(instruments, today)} alerts={alertsFor(me, instruments, records, today)} today={fmtDate(today)} />
      </header>
      <section className="view reg" aria-label="Certificate register">
        <div className="top">
          <div className="acts">
            {sites.map((s) => (
              <a key={s} className="btn" href={`/api/export?site=${s}`} download>
                <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2v8m0 0 3-3m-3 3L5 7M3 12v2h10v-2" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
                {sites.length > 1 ? `Export ${siteLabel(s)} CSV` : "Export CSV"}
              </a>
            ))}
          </div>
        </div>
        <div className="kpis">
          {([
            ["Instruments", instruments.length, ""],
            [<><i className="sw" style={{ "--c": "#963e32" } as React.CSSProperties} />Overdue</>, c.exp, ""],
            [<><i className="sw" style={{ "--c": "#a77618" } as React.CSSProperties} />Due within 30 days</>, c.d30, ""],
            ["Certificates on file", files, `of ${instruments.length}`],
            ["Waiting for approval", waiting.length, waiting.length ? pl(waiting.length, "item") : ""],
          ] as const).map(([k, v, s], n) => (
            <div key={n} className="kpi"><div className="k">{k}</div><div className="v">{v}{s && <small>{s}</small>}</div></div>
          ))}
        </div>
        <div className="grid">
          <RegisterList rows={rows} selected={selected} initialFilter={filter} initialQuery={sp.q ?? ""} today={today} />
          <aside className="panel detail" aria-live="polite">
            {selected ? (
              <Suspense key={selected} fallback={<div className="empty">Opening the record…</div>}>
                <Card id={selected} />
              </Suspense>
            ) : <div className="empty">{instruments.length ? "Pick an instrument to see its certificate and history." : "No instruments in this register yet."}</div>}
          </aside>
        </div>
      </section>
    </>
  );
}

async function Card({ id }: { id: string }) {
  const me = await getMe();
  return <InstrumentCard id={id} me={me} today={await todayAt()} />;
}
