import { Suspense } from "react";
import { siteLabel, unitCode } from "@/lib/calib";
import { dashboardContext, today as todayAt } from "@/lib/data";
import type { AdvisorRow } from "@/components/advisor/advisor";
import { Tools } from "../chrome";
import { alertsFor, searchItems } from "../summary";
import { AdvisorLoader } from "./loader";

export default function Advisor() {
  return (
    <Suspense fallback={<Header sites={null} />}>
      <Content />
    </Suspense>
  );
}

function Header({ sites, children }: { sites: string[] | null; children?: React.ReactNode }) {
  const which = sites?.length ? `The ${sites.map(siteLabel).join(" and ")} register${sites.length > 1 ? "s" : ""}` : "The register";
  return (
    <header className="ph">
      <div>
        <h1>Calibration advisor</h1>
        <p>{which} read against the calibration-validity report: the date each instrument should be calibrated by maker and type, the options that move those dates, and Claude to answer questions.</p>
      </div>
      {children}
    </header>
  );
}

async function Content() {
  const { me, chosen, sites, instruments, records } = await dashboardContext();
  const today = await todayAt();
  // the chosen site's register, or with All every site's together (those with no instruments add nothing)
  const shown = chosen !== "all" ? [chosen] : sites.filter((s) => instruments.some((i) => i.site_id === s));
  const rows: AdvisorRow[] = instruments.filter((i) => shown.includes(i.site_id)).map((i) => [
    i.tag, unitCode(i.unit), i.area ?? "", i.type, i.description ?? "", i.make ?? "", i.range_text ?? "", i.units ?? "", i.serial ?? "", i.class,
    i.last_calibrated ?? "", i.due_on ?? "", i.site_id,
  ]);
  // each site has its own audit date
  const audits = shown.map((s) => ({ site: s, name: siteLabel(s), on: records.find((r) => r.id === s)?.audit?.on ?? null }));
  const named = shown.length ? shown : chosen === "all" ? sites : [chosen];
  return (
    <>
      <Header sites={named}><Tools items={searchItems(instruments, today)} alerts={alertsFor(me, instruments, records, today)} today={today} /></Header>
      <section className="view" aria-label="Calibration advisor">
        {rows.length ? <AdvisorLoader sites={shown} rows={rows} audits={audits} />
          : <p className="ld">{named.map(siteLabel).join(" and ")} {named.length > 1 ? "have" : "has"} no instruments in the register yet, so there is nothing to advise on.</p>}
      </section>
    </>
  );
}
