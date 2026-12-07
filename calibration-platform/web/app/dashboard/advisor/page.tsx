import { Suspense } from "react";
import { fmtDate, siteLabel, unitCode } from "@/lib/calib";
import { dashboardContext, today as todayAt } from "@/lib/data";
import type { AdvisorRow } from "@/components/advisor/advisor";
import { Tools } from "../chrome";
import { alertsFor, searchItems } from "../summary";
import { AdvisorLoader } from "./loader";

export default function Advisor() {
  return (
    <Suspense fallback={<Header site={null} />}>
      <Content />
    </Suspense>
  );
}

function Header({ site, children }: { site: string | null; children?: React.ReactNode }) {
  return (
    <header className="ph">
      <div>
        <h1>Calibration advisor</h1>
        <p>{site ? `The ${siteLabel(site)} register` : "The register"} read against the calibration-validity report: the date each instrument should be calibrated by maker and type, the options that move those dates, and Claude to answer questions.</p>
      </div>
      {children}
    </header>
  );
}

async function Content() {
  const { me, chosen, sites, instruments, records } = await dashboardContext();
  const today = await todayAt();
  // the advisor reads one register: the chosen site, or with all sites the first that has instruments
  const site = chosen !== "all" ? chosen : sites.find((s) => instruments.some((i) => i.site_id === s)) ?? sites[0];
  const rows: AdvisorRow[] = instruments.filter((i) => i.site_id === site).map((i) => [
    i.tag, unitCode(i.unit), i.area ?? "", i.type, i.description ?? "", i.make ?? "", i.range_text ?? "", i.units ?? "", i.serial ?? "", i.class,
    i.last_calibrated ?? "", i.due_on ?? "",
  ]);
  const audit = records.find((r) => r.id === site)?.audit?.on ?? null;
  return (
    <>
      <Header site={site}><Tools items={searchItems(instruments, today)} alerts={alertsFor(me, instruments, records, today)} today={fmtDate(today)} /></Header>
      <section className="view" aria-label="Calibration advisor">
        {rows.length ? <AdvisorLoader site={site} rows={rows} audit={audit} />
          : <p className="ld">{siteLabel(site)} has no instruments in the register yet, so there is nothing to advise on.</p>}
      </section>
    </>
  );
}
