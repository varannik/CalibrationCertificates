"use client";

import { Copy, Download, KeyRound, LogOut, Smartphone, Trash2, UserCheck, UserPlus, UserX } from "lucide-react";
import { useEffect, useMemo, useRef, useState, useTransition, type FormEvent, type ReactNode } from "react";
import {
  ROLE_LABEL, ROLE_WHAT, addDaysIso, ago, fmtDate, fmtTime, initials, siteLabel, todayIso,
  type AccessAction, type AccessEvent, type Change, type Person, type PersonStatus, type Role,
} from "@/lib/calib";
import {
  changeAccess, deletePerson, disablePerson, enablePerson, invitePerson, newPassword, resetAuthenticator, signOutPerson,
  type Delivery, type Handover, type PeopleResult,
} from "./actions";

const ROLES: Role[] = ["viewer", "technician", "quality", "manager"];
const STATUS: Record<PersonStatus, { text: string; cls: string }> = {
  active: { text: "Active", cls: "p-ok" },
  invited: { text: "Invited", cls: "p-d30" },
  expired: { text: "Invite expired", cls: "p-exp" },
  disabled: { text: "Disabled", cls: "p-none" },
  reset: { text: "Password reset", cls: "p-d30" },
  external: { text: "Entra ID", cls: "p-ok" },
};
const ACTION_TEXT: Record<AccessAction, string> = {
  invite: "Invited", change_access: "Access changed", new_password: "New temporary password", reset_authenticator: "Fresh account for a lost authenticator",
  sign_out: "Signed out everywhere", disable: "Disabled", enable: "Enabled", delete: "Deleted",
};
const ACTION_COLOUR: Partial<Record<AccessAction, string>> = { disable: "#a77618", delete: "#963e32", reset_authenticator: "#a77618" };
const FIELD: Record<string, string> = { role: "Role", sites: "Sites", delivery: "Password", sessions: "Sessions", account: "Account", authenticator: "Authenticator" };

const nameOf = (p: Person) => p.name || p.email.split("@")[0];
const sitesText = (s: "all" | string[]) => (s === "all" ? "All sites" : s.length ? s.map(siteLabel).join(", ") : "No site");
const sameSites = (a: "all" | string[], b: "all" | string[]) => (a === "all" || b === "all" ? a === b : [...a].sort().join() === [...b].sort().join());
const EMAIL = /^[^\s@"\\]+@[^\s@"\\]+\.[^\s@"\\]+$/;

/* ---------- small pieces ---------- */
type Problem = { text: string; relogin: boolean } | null;

/** Runs a Server Action; a refusal is kept for display, "log in again first" is told apart from other refusals. */
function useAct() {
  const [busy, start] = useTransition();
  const [err, setErr] = useState<Problem>(null);
  const act = <T,>(fn: () => Promise<PeopleResult<T>>, done: (data: T) => void) =>
    start(async () => {
      setErr(null);
      const r = await fn();
      if (r.ok) done(r.data);
      else setErr({ text: r.error, relogin: r.code === "recent_sign_in" });
    });
  return { busy, err, setErr, act };
}

function ProblemNote({ err }: { err: Problem }) {
  if (!err) return null;
  if (!err.relogin) return <div className="err" role="alert">{err.text}</div>;
  return (
    <div className="notice relog" role="alert">
      <p>{err.text}</p>
      <form action="/api/auth/logout" method="post"><button className="btn sm">Log out, then log in again</button></form>
    </div>
  );
}

function Modal({ open, onClose, title, sub, children }: { open: boolean; onClose: () => void; title: string; sub: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} onClose={onClose} onCancel={onClose}>
      {open && <div className="dlg"><h2>{title}</h2><p className="sub">{sub}</p>{children}</div>}
    </dialog>
  );
}

function RolePicker({ value, onChange, name }: { value: Role | null; onChange: (r: Role) => void; name: string }) {
  return (
    <fieldset className="roles">
      <legend>Role</legend>
      {ROLES.map((r) => (
        <label key={r} className={`rc${value === r ? " on" : ""}`}>
          <input type="radio" name={name} value={r} checked={value === r} onChange={() => onChange(r)} />
          <span><b>{ROLE_LABEL[r]}</b><small>{ROLE_WHAT[r]}</small></span>
        </label>
      ))}
    </fieldset>
  );
}

function SitePicker({ sites, value, onChange }: { sites: string[]; value: "all" | string[]; onChange: (v: "all" | string[]) => void }) {
  const all = value === "all";
  const list = all ? [] : value;
  return (
    <fieldset className="sitesf">
      <legend>Sites</legend>
      <label className="chk">
        <input type="checkbox" checked={all} onChange={(e) => onChange(e.target.checked ? "all" : [...sites])} />
        <span>All sites<em>including any added later</em></span>
      </label>
      {sites.map((s) => (
        <label key={s} className="chk">
          <input type="checkbox" disabled={all} checked={all || list.includes(s)} onChange={(e) => onChange(e.target.checked ? [...list, s].sort() : list.filter((x) => x !== s))} />
          <span>{siteLabel(s)}</span>
        </label>
      ))}
    </fieldset>
  );
}

function shown(field: string, v: unknown): string {
  if (v === null || v === undefined || v === "") return "none";
  if (field === "role") return ROLE_LABEL[v as Role] ?? String(v);
  if (field === "sites") return v === "all" ? "All sites" : String(v).split(", ").map(siteLabel).join(", ");
  if (field === "delivery") return v === "manual" ? "handed over by a super admin" : "sent by email";
  return String(v);
}

function Changes({ changes }: { changes: Change[] }) {
  if (!changes.length) return null;
  return (
    <ul className="chg">
      {changes.map((c, n) => (
        <li key={n}>
          <span className="f">{FIELD[c.field] ?? c.field}: </span>
          {c.from !== undefined && c.from !== null && <><s>{shown(c.field, c.from)}</s> → </>}
          {shown(c.field, c.to)}
        </li>
      ))}
    </ul>
  );
}

/** The temporary password, once, with where to log in. */
function HandoverBox({ email, password }: { email: string; password: string }) {
  const [copied, setCopied] = useState(false);
  const origin = window.location.origin;
  const copy = async () => {
    try { await navigator.clipboard.writeText(password); setCopied(true); } catch { setCopied(false); }
  };
  return (
    <div className="hand">
      <dl className="facts">
        <dt>Log in at</dt><dd className="mono">{origin}/sign-in</dd>
        <dt>Email</dt><dd>{email}</dd>
        <dt>Temporary password</dt>
        <dd className="pwrow"><code className="pw">{password}</code>
          <button type="button" className="btn sm" onClick={copy}><Copy aria-hidden="true" />{copied ? "Copied" : "Copy"}</button>
        </dd>
      </dl>
      <p className="hint">Shown only now. Give the password by a different route from the email, by phone or in person. It works for 7 days; at first log-in they choose their own password and scan a QR code with an authenticator app.</p>
    </div>
  );
}

/* ---------- CSV, built in the browser ---------- */
function downloadCsv(filename: string, rows: unknown[][]) {
  const cell = (v: unknown) => {
    let s = v === null || v === undefined ? "" : String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; // a spreadsheet must not read a cell as a formula
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const blob = new Blob([`\ufeff${rows.map((r) => r.map(cell).join(",")).join("\r\n")}\r\n`], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/* ---------- the page ---------- */
export function PeopleView({ people, sites, events, emailFrom, env, today }: {
  people: Person[]; sites: string[]; events: AccessEvent[]; emailFrom: string; env: string; today: string;
}) {
  const [tab, setTab] = useState<"people" | "activity">("people");
  // by email, which stays the same when a lost authenticator gives someone a fresh account (and a new id)
  const [selected, setSelected] = useState<string | null>(people[0]?.email ?? null);
  const [inviting, setInviting] = useState(false);
  const [toast, setToast] = useState("");
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 7000);
    return () => clearTimeout(t);
  }, [toast]);
  const person = people.find((p) => p.email === selected) ?? null;
  const count = (s: PersonStatus) => people.filter((p) => p.status === s).length;
  const panel = useRef<HTMLElement>(null);
  // below 1100px the panel sits under the list: bring it into view when a person is picked
  const pick = (email: string) => {
    setSelected(email);
    if (window.matchMedia("(max-width: 1100px)").matches) requestAnimationFrame(() => panel.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  const exportCsv = () => {
    if (tab === "people") {
      downloadCsv(`people-${env}-${today}.csv`, [
        ["email", "name", "role", "sites", "status", "super_admin", "last_seen", "added"],
        ...people.map((p) => [p.email, p.name, p.role, p.sites === "all" ? "all" : p.sites.join(" "), p.status, p.admin ? "yes" : "", p.lastSeen, p.createdAt]),
      ]);
    } else {
      downloadCsv(`people-activity-${env}-${today}.csv`, [
        ["when", "person", "change", "details", "by"],
        ...events.map((e) => [e.occurred_at, e.target_email, ACTION_TEXT[e.action], e.changes.map((c) => `${FIELD[c.field] ?? c.field}: ${c.from != null ? `${shown(c.field, c.from)} -> ` : ""}${shown(c.field, c.to)}`).join("; "), e.actor_name ?? e.actor]),
      ]);
    }
  };

  return (
    <section className="view reg ppl" aria-label="People">
      <div className="top">
        <div className="seg" role="group" aria-label="Show">
          <button type="button" aria-pressed={tab === "people"} onClick={() => setTab("people")}>People</button>
          <button type="button" aria-pressed={tab === "activity"} onClick={() => setTab("activity")}>Activity</button>
        </div>
        <div className="acts">
          <button type="button" className="btn" onClick={exportCsv}><Download aria-hidden="true" />Export CSV</button>
          <button type="button" className="btn primary" onClick={() => setInviting(true)}><UserPlus aria-hidden="true" />Invite a person</button>
        </div>
      </div>
      <div className="kpis">
        {([
          ["People", people.length, null],
          ["Active", count("active") + count("external"), "#8b9c44"],
          ["Waiting for first log-in", count("invited"), "#a77618"],
          ["Invite expired", count("expired"), "#963e32"],
          ["Disabled", count("disabled"), "#989077"],
        ] as const).map(([k, v, c]) => (
          <div key={k} className="kpi"><div className="k">{c && <i className="sw" style={{ "--c": c } as React.CSSProperties} />}{k}</div><div className="v">{v}</div></div>
        ))}
      </div>

      {tab === "people" ? (
        <div className="grid">
          <PersonList people={people} selected={selected} onSelect={pick} today={today} />
          <aside ref={panel} className="panel detail" aria-live="polite" aria-label="Person">
            {person
              ? <PersonPanel key={person.email} person={person} sites={sites} events={events.filter((e) => e.target_email === person.email)} emailFrom={emailFrom} onToast={setToast} onGone={() => setSelected(null)} />
              : <div className="empty">{people.length ? "Pick a person to see and change their access." : "No one is on the platform yet. Invite the first person."}</div>}
          </aside>
        </div>
      ) : <ActivityLog events={events} />}

      <InviteDialog open={inviting} onClose={() => setInviting(false)} sites={sites} emailFrom={emailFrom}
        onDone={(p, msg) => { setSelected(p.email); setTab("people"); if (msg) setToast(msg); }} />
      {toast && <div className="toast" role="status">{toast}</div>}
    </section>
  );
}

function PersonList({ people, selected, onSelect, today }: { people: Person[]; selected: string | null; onSelect: (email: string) => void; today: string }) {
  const [q, setQ] = useState("");
  const [show, setShow] = useState<"all" | "active" | "waiting" | "disabled">("all");
  const [role, setRole] = useState<"all" | Role | "none">("all");
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return people
      .filter((p) => show === "all" || (show === "active" ? p.status === "active" || p.status === "external" : show === "waiting" ? p.status === "invited" || p.status === "expired" : p.status === "disabled"))
      // a super admin holds every role, so every role's filter shows them
      .filter((p) => role === "all" || (role === "none" ? !p.role && !p.admin : p.admin || p.role === role))
      .filter((p) => !s || [p.email, p.name ?? ""].some((v) => v.toLowerCase().includes(s)));
  }, [people, q, show, role]);
  return (
    <section className="panel list" aria-label="Everyone">
      <div className="filters">
        <label className="search">
          <svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="4.5" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="m10.5 10.5 3 3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
          <input type="search" placeholder="Search name or email" aria-label="Search people" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <select className="in" aria-label="Role" style={{ width: "auto" }} value={role} onChange={(e) => setRole(e.target.value as typeof role)}>
          <option value="all">All roles</option>
          {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
          <option value="none">No access</option>
        </select>
        <div className="seg" role="group" aria-label="Status">
          {([["all", "All"], ["active", "Active"], ["waiting", "Waiting"], ["disabled", "Disabled"]] as const).map(([v, l]) => (
            <button key={v} type="button" aria-pressed={show === v} onClick={() => setShow(v)}>{l}</button>
          ))}
        </div>
      </div>
      <div className="thead" aria-hidden="true"><span>Person</span><span>Access</span><span>Status</span><span>Last seen</span></div>
      <div className="rows">
        {!people.length ? <div className="empty">No one yet.</div>
          : !list.length ? <div className="empty">No one matches these filters.</div>
          : list.map((p) => (
            <button key={p.id} type="button" className={`row${p.email === selected ? " on" : ""}`} aria-pressed={p.email === selected} onClick={() => onSelect(p.email)}>
              <span className="t">
                <span className="pn">
                  <span className="av" aria-hidden="true">{initials(nameOf(p))}</span>
                  <span className="pt"><b>{nameOf(p)}{p.you && <em className="chip">you</em>}{p.admin && <em className="chip sa">Super admin</em>}</b><small>{p.email}</small></span>
                </span>
              </span>
              {p.admin
                ? <span className="a">Every role<small>All sites, as super admin</small></span>
                : <span className="a">{p.role ? ROLE_LABEL[p.role] : <span className="gap">No access</span>}<small>{p.role ? sitesText(p.sites) : "No role or site"}</small></span>}
              <span className="c"><span className={`pill ${STATUS[p.status].cls}`}>{STATUS[p.status].text}</span></span>
              <span className="d">{p.lastSeen ? ago(p.lastSeen, today) : "Never"}</span>
            </button>
          ))}
      </div>
    </section>
  );
}

function statusLine(p: Person): string {
  switch (p.status) {
    case "active": return "Can log in.";
    case "invited": {
      const until = p.changedAt ? addDaysIso(todayIso(Date.parse(p.changedAt)), 7) : null;
      return `Hasn't logged in yet.${until ? ` The temporary password works until ${fmtDate(until)}.` : ""}`;
    }
    case "expired": return "Never logged in, and the temporary password has expired. Give them a new one below.";
    case "disabled": return "Can't log in. Their role and sites are kept, so Enable gives the same access back.";
    case "reset": return "Must choose a new password with a code sent to their email.";
    case "external": return "Logs in with Entra ID.";
  }
}

function PersonPanel({ person: p, sites, events, emailFrom, onToast, onGone }: {
  person: Person; sites: string[]; events: AccessEvent[]; emailFrom: string; onToast: (t: string) => void; onGone: () => void;
}) {
  return (
    <>
      <div className="dh">
        <div className="pn big">
          <span className="av" aria-hidden="true">{initials(nameOf(p))}</span>
          <div className="pt">
            <b className="nm">{nameOf(p)}</b>
            <p>{p.email}</p>
            {(p.you || p.admin) && <p className="chips">{p.you && <em className="chip">you</em>}{p.admin && <em className="chip sa">Super admin</em>}</p>}
          </div>
        </div>
        <span className={`pill ${STATUS[p.status].cls}`}>{STATUS[p.status].text}</span>
      </div>
      <dl className="facts">
        <dt>Status</dt><dd>{statusLine(p)}</dd>
        <dt>Authenticator</dt>
        <dd>{p.external ? "Managed in Entra ID" : p.status === "invited" || p.status === "expired" ? "Set up at first log-in" : "A code from their app at every log-in"}</dd>
        <dt>Last seen</dt><dd>{p.lastSeen ? fmtTime(p.lastSeen) : "Never"}</dd>
        <dt>Added</dt><dd>{p.createdAt ? fmtTime(p.createdAt) : "Not known"}</dd>
      </dl>
      <AccessEditor person={p} sites={sites} onToast={onToast} />
      <AccountBox person={p} emailFrom={emailFrom} onToast={onToast} onGone={onGone} />
      <div className="box">
        <h3>History</h3>
        <PersonHistory events={events} />
      </div>
    </>
  );
}

function AccessEditor({ person: p, sites, onToast }: { person: Person; sites: string[]; onToast: (t: string) => void }) {
  const [role, setRole] = useState<Role | null>(p.role);
  const [chosen, setChosen] = useState<"all" | string[]>(p.sites);
  const [end, setEnd] = useState(false);
  const { busy, err, setErr, act } = useAct();
  if (p.external) {
    return <div className="box"><h3>Access</h3><p className="hint">{p.role ? `${ROLE_LABEL[p.role]} at ${sitesText(p.sites)}.` : "No role or site."} Entra ID sets this person&apos;s access: change their app roles there.</p></div>;
  }
  const dirty = role !== p.role || !sameSites(chosen, p.sites);
  const save = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!role) return setErr({ text: "Choose a role.", relogin: false });
    if (chosen !== "all" && !chosen.length) return setErr({ text: "Choose at least one site, or All sites.", relogin: false });
    act(() => changeAccess(p.id, { role, sites: chosen, signOut: end }), () => {
      onToast(p.you ? "Saved. Your new access shows after your next log-in."
        : end ? `Saved, and ${nameOf(p)} is signed out: the new access applies when they log in again.`
        : `Saved. ${nameOf(p)} gets the new access at their next log-in, or within an hour.`);
      setEnd(false);
    });
  };
  return (
    <form className="box" onSubmit={save} noValidate>
      <h3>Access</h3>
      <RolePicker value={role} onChange={setRole} name={`role-${p.id}`} />
      <SitePicker sites={sites} value={chosen} onChange={setChosen} />
      {p.admin && (
        <p className="hint">
          {p.you ? "You are a super admin, so you hold" : `${nameOf(p)} is a super admin, so they hold`} every role at every site. The role and
          sites here apply only if <code>make admin-remove</code> takes {p.you ? "you" : "them"} off.
        </p>
      )}
      {!p.you && p.enabled && p.status !== "invited" && p.status !== "expired" && (
          <label className="chk">
            <input type="checkbox" checked={end} onChange={(e) => setEnd(e.target.checked)} />
            <span>Sign them out so it applies now<em>otherwise at their next log-in, within an hour</em></span>
          </label>
        )}
      <ProblemNote err={err} />
      <div className="btns">
        <button type="submit" className="btn primary sm" disabled={busy || (!dirty && !end)}>{busy ? "Saving…" : "Save access"}</button>
        {dirty && <button type="button" className="btn sm" disabled={busy} onClick={() => { setRole(p.role); setChosen(p.sites); setErr(null); }}>Undo</button>}
      </div>
    </form>
  );
}

type Dialog = null | "password" | "authenticator" | "signout" | "disable" | "delete";
type Confirmable = "signout" | "disable";

function AccountBox({ person: p, emailFrom, onToast, onGone }: { person: Person; emailFrom: string; onToast: (t: string) => void; onGone: () => void }) {
  const [open, setOpen] = useState<Dialog>(null);
  const [delivery, setDelivery] = useState<Delivery>("email");
  const [handover, setHandover] = useState<Handover | null>(null);
  const [confirm, setConfirm] = useState("");
  const { busy, err, setErr, act } = useAct();
  const who = `${nameOf(p)} (${p.email})`;
  const show = (d: Dialog) => { setErr(null); setHandover(null); setConfirm(""); setDelivery("email"); setOpen(d); };
  const close = () => { setOpen(null); setHandover(null); };

  if (p.you || p.admin) {
    return (
      <div className="box">
        <h3>Account</h3>
        {p.you
          ? <p className="hint">Your own password, authenticator, sessions and account can&apos;t be changed here, so you can&apos;t lock yourself out. Super admins, up to three, are added with <code>make admin ENV=… EMAIL=…</code> and taken off with <code>make admin-remove</code> in a terminal.</p>
          : <p className="hint">{nameOf(p)} is a super admin. Their password, authenticator, sessions and account can&apos;t be changed here, so super admins can&apos;t lock each other out. <code>make admin-remove ENV=… EMAIL=…</code> in a terminal takes them off; then they&apos;re managed here like anyone else.</p>}
      </div>
    );
  }

  const waiting = p.status === "invited" || p.status === "expired";
  const done = (text: string) => { close(); onToast(text); };
  const confirmText: Record<Confirmable, { title: string; body: string; label: string; danger?: boolean; run: () => void }> = {
    signout: {
      title: "Sign out everywhere",
      body: "Their sessions end on every device, so they log in again with password and code. A page they already have open keeps working for up to an hour.",
      label: "Sign out",
      run: () => act(() => signOutPerson(p.id), () => done(`${nameOf(p)} is signed out everywhere.`)),
    },
    disable: {
      title: "Disable the account",
      body: "They can't log in, and their sessions end; a page they already have open keeps working for up to an hour. Their role and sites are kept, so Enable gives the same access back. Their name stays in the history.",
      label: "Disable",
      danger: true,
      run: () => act(() => disablePerson(p.id), () => done(`${nameOf(p)} is disabled.`)),
    },
  };

  return (
    <div className="box">
      <h3>Account</h3>
      <div className="btns">
        {p.enabled && !p.external && <button type="button" className="btn sm" onClick={() => show("password")}><KeyRound aria-hidden="true" />New temporary password</button>}
        {p.enabled && !waiting && !p.external && <button type="button" className="btn sm" onClick={() => show("authenticator")}><Smartphone aria-hidden="true" />Lost authenticator</button>}
        {p.enabled && !waiting && <button type="button" className="btn sm" onClick={() => show("signout")}><LogOut aria-hidden="true" />Sign out everywhere</button>}
        {p.enabled
          ? <button type="button" className="btn sm danger" onClick={() => show("disable")}><UserX aria-hidden="true" />Disable</button>
          : <>
              <button type="button" className="btn sm" disabled={busy} onClick={() => act(() => enablePerson(p.id), () => onToast(`${nameOf(p)} can log in again, with the same role and sites.`))}><UserCheck aria-hidden="true" />{busy && !open ? "Enabling…" : "Enable"}</button>
              <button type="button" className="btn sm danger" onClick={() => show("delete")}><Trash2 aria-hidden="true" />Delete</button>
            </>}
      </div>
      {!p.enabled && <p className="hint">Delete is offered once an account is disabled.</p>}
      {!open && <ProblemNote err={err} />}

      <Modal open={open === "password"} onClose={close} title={handover ? "Hand these over" : "A new temporary password"} sub={who}>
        {handover?.password ? (
          <>
            <HandoverBox email={p.email} password={handover.password} />
            <div className="foot"><button type="button" className="btn primary" onClick={close}>Done</button></div>
          </>
        ) : (
          <>
            <p className="body">{waiting
              ? "A new temporary password, valid 7 days from now. The old one stops working."
              : "They choose their own password when they log in with it. Their authenticator stays as it is, and their sessions end now."}</p>
            <fieldset className="dlv">
              <legend>How they get it</legend>
              <label className="chk"><input type="radio" name="delivery" checked={delivery === "email"} onChange={() => setDelivery("email")} /><span>Email it<em>the welcome email from {emailFrom}, with a log-in link</em></span></label>
              <label className="chk"><input type="radio" name="delivery" checked={delivery === "manual"} onChange={() => setDelivery("manual")} /><span>Show it to me<em>to hand over by phone or in person</em></span></label>
            </fieldset>
            <ProblemNote err={err} />
            <div className="foot">
              <button type="button" className="btn" onClick={close} disabled={busy}>Cancel</button>
              <button type="button" className="btn primary" disabled={busy} onClick={() => act(() => newPassword(p.id, delivery), (d) => {
                if (d.password) setHandover(d);
                else done(`A new temporary password is on its way to ${p.email}, from ${d.emailFrom}. Ask them to check spam.`);
              })}>{busy ? "Working…" : "Set a new password"}</button>
            </div>
          </>
        )}
      </Modal>

      <Modal open={open === "authenticator"} onClose={close} title={handover ? "Hand these over" : "A lost authenticator"} sub={who}>
        {handover?.password ? (
          <>
            {handover.note && <p className="notice">{handover.note}</p>}
            <HandoverBox email={p.email} password={handover.password} />
            <div className="foot"><button type="button" className="btn primary" onClick={close}>Done</button></div>
          </>
        ) : (
          <>
            <p className="body">For a lost or replaced phone. Cognito can&apos;t clear an authenticator on its own, so {nameOf(p)} gets a fresh account with the same email, role and sites, and a new temporary password. At first log-in they choose a password and scan a new QR code. Their sessions end now, and their name stays in the history.</p>
            <fieldset className="dlv">
              <legend>How they get the new password</legend>
              <label className="chk"><input type="radio" name="lost-delivery" checked={delivery === "email"} onChange={() => setDelivery("email")} /><span>Email it<em>the welcome email from {emailFrom}, with a log-in link</em></span></label>
              <label className="chk"><input type="radio" name="lost-delivery" checked={delivery === "manual"} onChange={() => setDelivery("manual")} /><span>Show it to me<em>to hand over by phone or in person</em></span></label>
            </fieldset>
            <ProblemNote err={err} />
            <div className="foot">
              <button type="button" className="btn" onClick={close} disabled={busy}>Cancel</button>
              <button type="button" className="btn primary" disabled={busy} onClick={() => act(() => resetAuthenticator(p.id, delivery), (d) => {
                if (d.password) setHandover(d);
                else done(`${nameOf(p)} has a fresh account; the welcome email is on its way from ${d.emailFrom}. They scan a new QR code at first log-in.`);
              })}>{busy ? "Working…" : "Give them a fresh account"}</button>
            </div>
          </>
        )}
      </Modal>

      {(["signout", "disable"] as const).map((k) => (
        <Modal key={k} open={open === k} onClose={close} title={confirmText[k].title} sub={who}>
          <p className="body">{confirmText[k].body}</p>
          <ProblemNote err={err} />
          <div className="foot">
            <button type="button" className="btn" onClick={close} disabled={busy}>Cancel</button>
            <button type="button" className={`btn primary${confirmText[k].danger ? " danger" : ""}`} disabled={busy} onClick={confirmText[k].run}>{busy ? "Working…" : confirmText[k].label}</button>
          </div>
        </Modal>
      ))}

      <Modal open={open === "delete"} onClose={close} title="Delete the account for good" sub={who}>
        <form onSubmit={(e) => {
          e.preventDefault();
          act(() => deletePerson(p.id, confirm), () => { close(); onGone(); onToast(`${p.email} is deleted. Their name stays in the history.`); });
        }} noValidate>
          <p className="body">The account is deleted from this environment and can&apos;t be brought back: inviting the same email later makes a new account. Their name stays in the history.</p>
          <div className="fgrid">
            <label className="full"><span className="lt">Type their email to confirm</span>
              <input className="in" value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder={p.email} autoComplete="off" spellCheck={false} />
            </label>
          </div>
          <ProblemNote err={err} />
          <div className="foot">
            <button type="button" className="btn" onClick={close} disabled={busy}>Cancel</button>
            <button type="submit" className="btn primary danger" disabled={busy || confirm.trim().toLowerCase() !== p.email.toLowerCase()}>{busy ? "Deleting…" : "Delete for good"}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

function PersonHistory({ events }: { events: AccessEvent[] }) {
  if (!events.length) return <p className="hint">No changes on this page yet. Changes made in a terminal with make user aren&apos;t recorded here.</p>;
  return (
    <ul className="tl">
      {events.map((e) => (
        <li key={e.id} className="ev" style={{ "--c": ACTION_COLOUR[e.action] ?? "#8b9c44" } as React.CSSProperties}>
          <div className="evh"><b>{ACTION_TEXT[e.action]}</b><time dateTime={e.occurred_at}>{fmtTime(e.occurred_at)}</time></div>
          <div className="by">by {e.actor_name ?? "a super admin"}</div>
          <Changes changes={e.changes} />
        </li>
      ))}
    </ul>
  );
}

function ActivityLog({ events }: { events: AccessEvent[] }) {
  const [q, setQ] = useState("");
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return events.filter((e) => !s || e.target_email.includes(s) || (e.actor_name ?? "").toLowerCase().includes(s));
  }, [events, q]);
  return (
    <section className="panel list act-log" aria-label="Activity">
      <div className="filters">
        <label className="search">
          <svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="4.5" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="m10.5 10.5 3 3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
          <input type="search" placeholder="Search by email or name" aria-label="Search the activity" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <span className="hint">Newest first. Entries can&apos;t be changed or removed, by anyone. Changes made in a terminal aren&apos;t recorded here.</span>
      </div>
      {!events.length ? <div className="empty">No changes yet. Invites and access changes made on this page appear here.</div>
        : !list.length ? <div className="empty">Nothing matches.</div>
        : (
          <div className="scroll">
            <table>
              <thead><tr><th>When</th><th>Person</th><th>Change</th><th>By</th></tr></thead>
              <tbody>
                {list.map((e) => (
                  <tr key={e.id}>
                    <td><time dateTime={e.occurred_at}>{fmtTime(e.occurred_at)}</time></td>
                    <td>{e.target_email}</td>
                    <td><b>{ACTION_TEXT[e.action]}</b><Changes changes={e.changes} /></td>
                    <td>{e.actor_name ?? "Super admin"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
    </section>
  );
}

function InviteDialog({ open, onClose, sites, emailFrom, onDone }: {
  open: boolean; onClose: () => void; sites: string[]; emailFrom: string; onDone: (p: Person, message: string) => void;
}) {
  const [role, setRole] = useState<Role | null>(null);
  const [chosen, setChosen] = useState<"all" | string[]>([]);
  const [delivery, setDelivery] = useState<Delivery>("email");
  const [result, setResult] = useState<Handover | null>(null);
  const { busy, err, setErr, act } = useAct();
  const close = () => { setRole(null); setChosen([]); setDelivery("email"); setResult(null); setErr(null); onClose(); };
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email") ?? "").trim();
    const name = String(f.get("name") ?? "").trim();
    if (!EMAIL.test(email)) return setErr({ text: "Enter their email address.", relogin: false });
    if (!role) return setErr({ text: "Choose a role.", relogin: false });
    if (chosen !== "all" && !chosen.length) return setErr({ text: "Choose at least one site, or All sites.", relogin: false });
    act(() => invitePerson({ email, name, role, sites: chosen, delivery }), (d) => {
      if (d.password) { setResult(d); onDone(d.person, ""); }
      else { onDone(d.person, `${d.person.email} is invited. The welcome email is on its way from ${d.emailFrom}; ask them to check spam.`); close(); }
    });
  };
  return (
    <Modal open={open} onClose={close} title={result ? "Hand these over" : "Invite a person"}
      sub={result ? `${result.person.email} is invited.` : "They get a temporary password, valid 7 days. At first log-in they choose their own password and set up an authenticator app."}>
      {result?.password ? (
        <>
          <HandoverBox email={result.person.email} password={result.password} />
          <div className="foot"><button type="button" className="btn primary" onClick={close}>Done</button></div>
        </>
      ) : (
        <form onSubmit={submit} noValidate>
          <div className="fgrid">
            <label><span className="lt">Email</span><input className="in" name="email" type="email" autoComplete="off" spellCheck={false} required /></label>
            <label><span className="lt">Name<em>optional</em></span><input className="in" name="name" autoComplete="off" maxLength={120} /></label>
          </div>
          <RolePicker value={role} onChange={setRole} name="invite-role" />
          <SitePicker sites={sites} value={chosen} onChange={setChosen} />
          <fieldset className="dlv">
            <legend>Temporary password</legend>
            <label className="chk"><input type="radio" name="invite-delivery" checked={delivery === "email"} onChange={() => setDelivery("email")} /><span>Email it<em>the welcome email from {emailFrom}, with a log-in link</em></span></label>
            <label className="chk"><input type="radio" name="invite-delivery" checked={delivery === "manual"} onChange={() => setDelivery("manual")} /><span>Show it to me<em>to hand over by phone or in person</em></span></label>
          </fieldset>
          <ProblemNote err={err} />
          <div className="foot">
            <button type="button" className="btn" onClick={close} disabled={busy}>Cancel</button>
            <button type="submit" className="btn primary" disabled={busy}>{busy ? "Inviting…" : "Invite"}</button>
          </div>
        </form>
      )}
    </Modal>
  );
}
