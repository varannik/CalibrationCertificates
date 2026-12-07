"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { chooseSite } from "./actions";

/** The four sections; the current one is marked for screen readers and the eye. */
const SECTIONS = [
  { href: "/dashboard", label: "Overview", icon: <><rect x="3" y="3" width="6" height="6" rx="1.5" /><rect x="11" y="3" width="6" height="6" rx="1.5" /><rect x="3" y="11" width="6" height="6" rx="1.5" /><rect x="11" y="11" width="6" height="6" rx="1.5" /></> },
  { href: "/dashboard/visualise", label: "Visualise", icon: <><ellipse cx="10" cy="10" rx="7.6" ry="3.3" transform="rotate(-32 10 10)" /><ellipse cx="10" cy="10" rx="7.6" ry="3.3" transform="rotate(32 10 10)" /><circle cx="10" cy="10" r="1.5" /></> },
  { href: "/dashboard/advisor", label: "Advisor", icon: <><rect x="3" y="4.5" width="14" height="12.5" rx="2" /><path d="M3 8.5h14M7 2.5v4M13 2.5v4" /><path d="m7.4 12.6 1.8 1.8 3.5-3.6" /></> },
  { href: "/dashboard/certificates", label: "Certificates", icon: <><path d="M5 2.5h7l3 3v12H5z" /><path d="M12 2.5v3h3" /><circle cx="10" cy="11" r="2.3" /><path d="m8.7 12.9-.7 3 2-1 2 1-.7-3" /></> },
];

export function Nav({ counts }: { counts: { overdue: number; approvals: number } }) {
  const path = usePathname();
  return (
    <nav className="nav" aria-label="Sections">
      {SECTIONS.map((s) => {
        const on = s.href === "/dashboard" ? path === "/dashboard" : path.startsWith(s.href);
        const ct = s.label === "Overview" ? counts.overdue : s.label === "Certificates" ? counts.approvals : 0;
        const tint = s.label === "Overview" ? { "--f": "var(--jasper-tint)", "--i": "var(--jasper)" } : { "--f": "var(--ochre-tint)", "--i": "var(--ochre-ink)" };
        return (
          <Link key={s.href} href={s.href} aria-current={on ? "page" : undefined}>
            <svg viewBox="0 0 20 20" aria-hidden="true">{s.icon}</svg>
            {s.label}
            {ct > 0 && (
              <span className="ct" style={tint as React.CSSProperties} aria-label={s.label === "Overview" ? `${ct} overdue` : `${ct} waiting for approval`}>{ct}</span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}

/** All sites or one of them; the choice is kept in a cookie so every section shows the same site. */
export function SiteSwitch({ sites, value }: { sites: { id: string; label: string }[]; value: string }) {
  const [pending, start] = useTransition();
  const [shown, setShown] = useState(value);
  const router = useRouter();
  useEffect(() => setShown(value), [value]);
  const pick = (id: string) => {
    if (id === shown) return;
    setShown(id);
    start(async () => { await chooseSite(id); router.refresh(); });
  };
  return (
    <div className="prev" aria-busy={pending}>
      <div>
        <span className="lt" id="siteL">Site</span>
        <div className="seg" role="group" aria-labelledby="siteL">
          {[{ id: "all", label: "All" }, ...sites].map((s) => (
            <button key={s.id} type="button" aria-pressed={shown === s.id} onClick={() => pick(s.id)}>{s.label}</button>
          ))}
        </div>
      </div>
    </div>
  );
}

export interface SearchItem { id: string; tag: string; type: string; area: string; serial: string; status: string; statusText: string }
export interface Alert { key: string; title: string; sub: string; href: string }

/** Find an instrument by tag, serial, type or area, and the alerts bell. */
export function Tools({ items, alerts, today }: { items: SearchItem[]; alerts: Alert[]; today: string }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [hi, setHi] = useState(0);
  const [open, setOpen] = useState<"find" | "alerts" | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const hits = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return [];
    return items
      .filter((i) => [i.tag, i.type, i.area, i.serial].some((v) => v.toLowerCase().includes(s)))
      .sort((a, b) => Number(!a.tag.toLowerCase().startsWith(s)) - Number(!b.tag.toLowerCase().startsWith(s)) || a.tag.localeCompare(b.tag))
      .slice(0, 8);
  }, [q, items]);
  useEffect(() => {
    const close = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(null); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(null); };
    document.addEventListener("click", close);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("click", close); document.removeEventListener("keydown", esc); };
  }, []);
  const go = (id: string) => { setOpen(null); setQ(""); router.push(`/dashboard/certificates?i=${id}`); };
  return (
    <div className="tools" ref={box}>
      <div className="find">
        <svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="4.6" /><path d="m10.5 10.5 3.2 3.2" /></svg>
        <input
          type="search" placeholder="Find an instrument" autoComplete="off" value={q}
          aria-label="Find an instrument by tag, serial, type or area" aria-expanded={open === "find" && !!q}
          onChange={(e) => { setQ(e.target.value); setHi(0); setOpen("find"); }}
          onFocus={() => setOpen("find")}
          onKeyDown={(e) => {
            if (!hits.length) return;
            if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); setHi((h) => (h + (e.key === "ArrowDown" ? 1 : hits.length - 1)) % hits.length); }
            if (e.key === "Enter") { e.preventDefault(); go(hits[hi].id); }
          }}
        />
        {open === "find" && q.trim() && (
          <div className="pop glass" role="listbox">
            {hits.length ? hits.map((h, i) => (
              <button key={h.id} type="button" role="option" aria-selected={i === hi} className={i === hi ? "on" : ""} onClick={() => go(h.id)}>
                <b className="tag">{h.tag}</b><span className={`pl p-${h.status}`}>{h.statusText}</span><small>{h.type}, {h.area}</small>
              </button>
            )) : <div className="none">No instrument matches “{q.trim()}”.</div>}
          </div>
        )}
      </div>
      <button type="button" className="ib" aria-label={alerts.length ? `Alerts, ${alerts.length}` : "Alerts"} aria-expanded={open === "alerts"} onClick={(e) => { e.stopPropagation(); setOpen(open === "alerts" ? null : "alerts"); }}>
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 3a4.6 4.6 0 0 0-4.6 4.6v3L4 13.6h12l-1.4-3v-3A4.6 4.6 0 0 0 10 3z" /><path d="M8.2 16.2a2 2 0 0 0 3.6 0" /></svg>
        {alerts.length > 0 && <b>{alerts.length}</b>}
      </button>
      {open === "alerts" && (
        <div className="pop glass">
          {alerts.length ? alerts.map((a) => (
            <button key={a.key} type="button" onClick={() => { setOpen(null); router.push(a.href); }}><b>{a.title}</b><small>{a.sub}</small></button>
          )) : <div className="none">Nothing needs you right now.</div>}
        </div>
      )}
      <span className="today">{today}</span>
    </div>
  );
}
