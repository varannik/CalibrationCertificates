import { Suspense } from "react";
import { unitCode } from "@/lib/calib";
import { dashboardContext, today as todayAt } from "@/lib/data";
import type { PulseRow } from "@/components/pulse/pulse";
import { Tools } from "../chrome";
import { alertsFor, searchItems } from "../summary";
import { PulseLoader } from "./loader";

type Search = Promise<{ focus?: string }>;

export default function Visualise({ searchParams }: { searchParams: Search }) {
  return (
    <Suspense fallback={<Header />}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}

function Header({ children }: { children?: React.ReactNode }) {
  return (
    <header className="ph">
      <div>
        <h1>Calibration pulse</h1>
        <p>One ring per site beside a 3D model of the plant. Click a slice or a piece of equipment to open its areas, then an area to fly to its sensors. Drag the date, or pick a day under Status on, to see what would lapse by then if nothing more is calibrated.</p>
      </div>
      {children}
    </header>
  );
}

async function Content({ searchParams }: { searchParams: Search }) {
  const { focus } = await searchParams;
  const { me, chosen, instruments, records } = await dashboardContext();
  const today = await todayAt();
  const rows: PulseRow[] = instruments.map((i, n) => ({
    id: i.id, no: n + 1, unit: unitCode(i.unit), area: i.area ?? "", tag: i.tag, type: i.type, desc: i.description ?? "",
    make: i.make ?? "", range: i.range_text ?? "", units: i.units ?? "", cal: i.last_calibrated ?? "", due: i.due_on ?? "", sn: Boolean(i.serial),
  }));
  // the rings and the plant model show Holcim's audit day on the date slider
  const audit = records.find((r) => r.id === "holcim")?.audit?.on ?? null;
  const start = focus && /^[CLF]\|[\w .()-]*$/.test(focus) ? focus : chosen === "holcim" ? "holcim" : chosen === "fujairah" ? "fuj" : null;
  return (
    <>
      <Header><Tools items={searchItems(instruments, today)} alerts={alertsFor(me, instruments, records, today)} today={today} /></Header>
      <section className="view" aria-label="Calibration pulse">
        <PulseLoader rows={rows} audit={audit} focus={start} />
      </section>
    </>
  );
}
