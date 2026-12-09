"use client";

import dynamic from "next/dynamic";
import type { AdvisorAudit, AdvisorRow } from "@/components/advisor/advisor";

/** The advisor draws its timeline from the browser's width, so it renders in the browser only. */
export const AdvisorLoader = dynamic<{ sites: string[]; rows: AdvisorRow[]; audits: AdvisorAudit[] }>(() => import("./view"), {
  ssr: false,
  loading: () => <p className="ld">Reading the register against the report…</p>,
});
