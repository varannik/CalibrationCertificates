"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { areaName, fmtDate, type Status } from "@/lib/calib";

export interface ListRow {
  id: string; tag: string; type: string; area: string | null; unit: string; site: string; serial: string; description: string; make: string;
  due: string | null; status: Status; cert: number | null; waiting: boolean;
}

const SEG = [["all", "All"], ["exp", "Overdue"], ["d30", "Due in 30 days"], ["nocert", "No certificate"], ["waiting", "Waiting"]] as const;
const ICON = {
  file: <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 1.5h5l3 3v10H4z" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" /><path d="M9 1.5v3h3" fill="none" stroke="currentColor" strokeWidth="1.4" /></svg>,
  none: <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 1.5h5l3 3v10H4z" fill="none" stroke="currentColor" strokeWidth="1.4" strokeDasharray="2 2" /></svg>,
};
const STATUS_TEXT = (r: ListRow, today: number) => {
  if (!r.due) return "No date";
  const d = Math.round((Date.parse(`${r.due}T00:00:00Z`) - today) / 86_400_000);
  return d < 0 ? `Overdue ${-d} d` : d === 0 ? "Due today" : d <= 30 ? `Due in ${d} d` : "In date";
};

/** The register list: filtering and search happen in the browser; each row opens its card through the URL. */
export function RegisterList({ rows, selected, initialFilter, initialQuery, today: todayIsoDate }: { rows: ListRow[]; selected: string | null; initialFilter: string; initialQuery: string; today: string }) {
  const [filter, setFilter] = useState(initialFilter);
  const [q, setQ] = useState(initialQuery);
  const [unit, setUnit] = useState("all");
  const units = useMemo(() => [...new Set(rows.map((r) => r.unit))].sort(), [rows]);
  const today = useMemo(() => Date.parse(`${todayIsoDate}T00:00:00Z`), [todayIsoDate]);
  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return rows
      .filter((r) => unit === "all" || r.unit === unit)
      .filter((r) => filter === "all" || (filter === "nocert" ? !r.cert : filter === "waiting" ? r.waiting : r.status === filter))
      .filter((r) => !s || [r.tag, r.description, r.serial, r.area ?? "", r.type, r.make].some((v) => v.toLowerCase().includes(s)))
      .sort((a, b) => (a.due ?? "9999").localeCompare(b.due ?? "9999") || a.tag.localeCompare(b.tag));
  }, [rows, unit, filter, q]);
  const href = (id: string) => `/dashboard/certificates?i=${id}${filter !== "all" ? `&f=${filter}` : ""}${q ? `&q=${encodeURIComponent(q)}` : ""}`;
  return (
    <section className="panel list" aria-label="Register">
      <div className="filters">
        <label className="search">
          <svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="4.5" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="m10.5 10.5 3 3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
          <input type="search" placeholder="Search tag, serial or area" aria-label="Search the register" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        {units.length > 1 && (
          <select className="in" aria-label="Unit" style={{ width: "auto" }} value={unit} onChange={(e) => setUnit(e.target.value)}>
            <option value="all">All units</option>
            {units.map((u) => <option key={u} value={u}>{u}</option>)}
          </select>
        )}
        <div className="seg" role="group" aria-label="Show">
          {SEG.map(([v, l]) => <button key={v} type="button" aria-pressed={filter === v} onClick={() => setFilter(v)}>{l}</button>)}
        </div>
      </div>
      <div className="thead" aria-hidden="true"><span>Instrument</span><span>Area</span><span>Due</span><span>Certificate</span></div>
      <div className="rows">
        {!rows.length ? <div className="empty">No instruments in this register yet.</div>
          : !shown.length ? <div className="empty">Nothing matches these filters.</div>
          : shown.map((r) => (
            <Link key={r.id} href={href(r.id)} scroll={false} className={`row${r.id === selected ? " on" : ""}`} aria-current={r.id === selected ? "true" : undefined}>
              <span className="t"><span className="tag">{r.tag}</span><small>{r.type}</small></span>
              <span className="a">{areaName(r.area)}<small>{r.unit}</small></span>
              <span className="d"><span className="due">{r.due ? fmtDate(r.due) : "not set"}</span><span className={`pill p-${r.status}`}>{STATUS_TEXT(r, today)}</span></span>
              <span className="c cs">{r.cert ? <>{ICON.file}On file, v{r.cert}</> : <>{ICON.none}No file</>}{r.waiting && <span className="pill p-d30 wt">Waiting</span>}</span>
            </Link>
          ))}
      </div>
    </section>
  );
}
