"use client";

import dynamic from "next/dynamic";
import type { PulseRow } from "@/components/pulse/pulse";

/** three.js runs only in the browser, so the view is left out of the server render. */
export const PulseLoader = dynamic<{ rows: PulseRow[]; sites: string[]; audit: string | null; focus: string | null }>(() => import("./view"), {
  ssr: false,
  loading: () => <p className="ld">Loading the 3D view…</p>,
});
