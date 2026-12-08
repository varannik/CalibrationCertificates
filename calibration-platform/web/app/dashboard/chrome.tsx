"use client";

import { Bell, FileBadge, LayoutDashboard, Orbit, Search, Sparkles, Users, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { fmtLong } from "@/lib/calib";
import { chooseSite } from "./actions";

/** The four sections; the current one is marked for screen readers and the eye. */
const SECTIONS: { href: string; label: string; Icon: LucideIcon }[] = [
  { href: "/dashboard", label: "Overview", Icon: LayoutDashboard },
  { href: "/dashboard/visualise", label: "Visualise", Icon: Orbit },
  { href: "/dashboard/advisor", label: "Advisor", Icon: Sparkles },
  { href: "/dashboard/certificates", label: "Certificates", Icon: FileBadge },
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
            <s.Icon size={19} strokeWidth={1.75} aria-hidden="true" />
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

/** People, for the super admin only: sits above the person card, apart from the four sections. */
export function PeopleLink({ env }: { env: string }) {
  const on = usePathname().startsWith("/dashboard/people");
  return (
    <Link className="ppl-link" href="/dashboard/people" aria-current={on ? "page" : undefined} title={`People in ${env}: invite, change access, disable`}>
      <Users size={19} strokeWidth={1.75} aria-hidden="true" />
      <span className="lb">People</span>
      <span className={`envb env-${env}`}>{env.toUpperCase()}</span>
    </Link>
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
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Today as three raised keys, day, month and year, at the top right beside the bell. */
export function Calendar({ today }: { today: string }) {
  const [y, m, d] = today.split("-");
  const label = `Today, ${fmtLong(today)}`;
  return (
    <time className="cal3d" dateTime={today} aria-label={label} title={label}>
      <span className="key d">{d}</span>
      <span className="key m">{MONTHS[Number(m) - 1]}</span>
      <span className="key y">{y}</span>
    </time>
  );
}

/** `today` is the date in Dubai as YYYY-MM-DD. */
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
        <Search size={16} strokeWidth={1.75} aria-hidden="true" />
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
        <Bell size={18} strokeWidth={1.75} aria-hidden="true" />
        {alerts.length > 0 && <b>{alerts.length}</b>}
      </button>
      {open === "alerts" && (
        <div className="pop glass">
          {alerts.length ? alerts.map((a) => (
            <button key={a.key} type="button" onClick={() => { setOpen(null); router.push(a.href); }}><b>{a.title}</b><small>{a.sub}</small></button>
          )) : <div className="none">Nothing needs you right now.</div>}
        </div>
      )}
      <Calendar today={today} />
    </div>
  );
}
