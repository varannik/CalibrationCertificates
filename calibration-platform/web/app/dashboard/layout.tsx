import type { Metadata } from "next";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { displayName, initials, ROLE_LABEL, siteLabel, statusOf } from "@/lib/calib";
import { dashboardContext, today as todayAt } from "@/lib/data";
import { Nav, SiteSwitch } from "./chrome";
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
      <Suspense fallback={<SidebarFrame />}>
        <Sidebar />
      </Suspense>
      <main className="main">{children}</main>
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

async function Sidebar() {
  const { me, chosen, instruments } = await dashboardContext();
  const today = await todayAt();
  const overdue = instruments.filter((i) => statusOf(i, today) === "exp").length;
  const approvals = instruments.filter((i) => i.pending).length + instruments.filter((i) => i.review).length;
  const who = displayName(me);
  const roles = me.roles.map((r) => ROLE_LABEL[r]).join(", ") || "No role yet";
  return (
    <SidebarFrame>
      <Nav counts={{ overdue, approvals }} />
      {me.sites.length > 1 && <SiteSwitch sites={me.sites.map((s) => ({ id: s, label: siteLabel(s) }))} value={chosen} />}
      <div className="me glass">
        <span className="av" aria-hidden="true">{initials(who)}</span>
        <span className="nm"><b>{who}</b><span>{roles}, {me.sites.map(siteLabel).join(" and ") || "no site yet"}</span></span>
        <form action="/api/auth/logout" method="post">
          <button className="ib" aria-label="Sign out">
            <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M8 4H4.5v12H8M12 6.5 15.5 10 12 13.5M15.5 10H8" /></svg>
          </button>
        </form>
      </div>
    </SidebarFrame>
  );
}
