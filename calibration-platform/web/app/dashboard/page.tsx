import { Suspense } from "react";
import { api } from "@/lib/api";

// Behind sign-in (proxy.ts). The register view for now; the dashboard design comes next.
const SITES = [
  { id: "holcim", name: "Holcim" },
  { id: "fujairah", name: "Fujairah" },
];

interface Instrument {
  id: string;
  unit: string;
  area: string | null;
  tag: string;
  type: string;
  class: string;
  due_on: string | null;
  current_certificate_id: string | null;
}

function status(due: string | null, today: string) {
  if (!due || due < today) return { label: "Overdue", cls: "over" };
  const days = (Date.parse(due) - Date.parse(today)) / 86_400_000;
  return days <= 30 ? { label: `Due in ${Math.ceil(days)} d`, cls: "soon" } : { label: "In calibration", cls: "ok" };
}

async function Register({ searchParams }: { searchParams: Promise<{ site?: string }> }) {
  const { site: requested } = await searchParams;
  const site = SITES.some((s) => s.id === requested) ? requested! : "holcim";
  const { instruments } = await api<{ instruments: Instrument[] }>(`/v1/instruments?site=${site}`);
  const today = new Date(Date.now() + 4 * 3600_000).toISOString().slice(0, 10); // Gulf time
  const counts = { overdue: 0, soon: 0, ok: 0 };
  for (const i of instruments) counts[status(i.due_on, today).cls as keyof typeof counts]++;
  const noCert = instruments.filter((i) => !i.current_certificate_id).length;

  return (
    <>
      <nav aria-label="Sites">
        {SITES.map((s) => (
          <a key={s.id} href={`/dashboard?site=${s.id}`} aria-current={s.id === site ? "page" : undefined}>{s.name}</a>
        ))}
      </nav>
      <section className="tiles" aria-label="Summary">
        <div className="tile"><b>{instruments.length}</b><span>Instruments</span></div>
        <div className="tile"><b>{counts.overdue}</b><span>Overdue</span></div>
        <div className="tile"><b>{counts.soon}</b><span>Due in 30 days</span></div>
        <div className="tile"><b>{noCert}</b><span>Without a current certificate</span></div>
      </section>
      {instruments.length === 0 ? (
        <p className="muted">No instruments registered for this site yet. Load them with <code>make seed SITE={site}</code>.</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Tag</th><th>Type</th><th>Unit</th><th>Area</th><th>Class</th><th>Due</th><th>Status</th></tr>
            </thead>
            <tbody>
              {instruments.map((i) => {
                const s = status(i.due_on, today);
                return (
                  <tr key={i.id}>
                    <td className="mono">{i.tag}</td>
                    <td>{i.type}</td>
                    <td>{i.unit}</td>
                    <td>{i.area ?? "–"}</td>
                    <td className="mono">{i.class}</td>
                    <td className="mono">{i.due_on ?? "–"}</td>
                    <td><span className={`badge ${s.cls}`}>{s.label}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

export default function Dashboard({ searchParams }: { searchParams: Promise<{ site?: string }> }) {
  return (
    <main>
      <header>
        <h1>Calibration register</h1>
        <form action="/api/auth/logout" method="post"><button className="signout">Sign out</button></form>
      </header>
      <Suspense fallback={<p className="muted">Loading the register…</p>}>
        <Register searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
