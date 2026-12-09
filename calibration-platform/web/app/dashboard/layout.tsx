import type { Metadata } from "next";
import { LogOut } from "lucide-react";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { displayName, initials, ROLE_LABEL, siteLabel, statusOf } from "@/lib/calib";
import { appEnv, dashboardContext, today as todayAt } from "@/lib/data";
import { Nav, PeopleLink, SiteSwitch } from "./chrome";
import { DashScene } from "./scene";
import "./dashboard.css";
import "./dash-app.css";

export const metadata: Metadata = { title: "Calibration dashboard · 44.01" };

/**
 * The signed-in shell: a glass sidebar with the four sections, the site switch and the person, beside the page.
 * The sidebar reads the session, so it streams in its own Suspense boundary while the page renders.
 */
export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <div className="dash app">
      <DashScene>
        <Suspense fallback={<SidebarFrame />}>
          <Sidebar />
        </Suspense>
        <main className="main">{children}</main>
      </DashScene>
    </div>
  );
}

function SidebarFrame({ children }: { children?: ReactNode }) {
  return (
    <aside className="side" aria-label="Sections">
      <Link className="mark" href="/dashboard" aria-label="44.01 Calibration, overview">44.01<span>Calibration</span></Link>
      {children ?? <Nav counts={{ overdue: 0, approvals: 0 }} />}
    </aside>
  );
}

// Holcim first: the plant with the register; any other site follows in name order
const SITE_ORDER = ["holcim", "fujairah"];
const bySiteOrder = (a: string, b: string) => (SITE_ORDER.indexOf(a) + 1 || 99) - (SITE_ORDER.indexOf(b) + 1 || 99) || a.localeCompare(b);

async function Sidebar() {
  const { me, chosen, instruments } = await dashboardContext();
  const today = await todayAt();
  const overdue = instruments.filter((i) => statusOf(i, today) === "exp").length;
  const approvals = instruments.filter((i) => i.pending).length + instruments.filter((i) => i.review).length;
  const who = displayName(me);
  // a super admin holds every role at every site: one label says it
  const roles = me.admin ? "Super admin" : me.roles.map((r) => ROLE_LABEL[r]).join(", ") || "No role yet";
  return (
    <SidebarFrame>
      {me.sites.length > 1 && <SiteSwitch sites={[...me.sites].sort(bySiteOrder).map((s) => ({ id: s, label: siteLabel(s) }))} value={chosen} />}
      <Nav counts={{ overdue, approvals }} />
      {me.admin && <PeopleLink env={appEnv()} />}
      <div className="me glass">
        <span className="av" aria-hidden="true">{initials(who)}</span>
        <span className="nm" title={`${roles}, ${me.sites.map(siteLabel).join(" and ") || "no site yet"}`}><b>{who}</b><span>{roles}</span></span>
        <form action="/api/auth/logout" method="post">
          <button className="ib" aria-label="Sign out" title="Sign out"><LogOut size={17} strokeWidth={1.75} aria-hidden="true" /></button>
        </form>
      </div>
    </SidebarFrame>
  );
}
