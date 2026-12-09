"use client";

import { useEffect, useRef } from "react";
import { ADVISOR_HTML } from "@/components/advisor/markup";
import { mountAdvisor, type AdvisorAudit, type AdvisorRow } from "@/components/advisor/advisor";
import { siteLabel } from "@/lib/calib";
import { askAdvisor } from "../actions";
import "@/components/advisor/advisor.css";

/**
 * The briefing, the suggested dates by type and maker, and Ask, which goes to Claude through the API. With more than
 * one site the registers are read together: each instrument keeps its site and is planned against its own site's audit.
 */
export default function AdvisorView({ sites, rows, audits }: { sites: string[]; rows: AdvisorRow[]; audits: AdvisorAudit[] }) {
  const root = useRef<HTMLDivElement>(null);
  const key = sites.join(",");
  useEffect(() => {
    const el = root.current!;
    el.innerHTML = ADVISOR_HTML;
    const list = key.split(",");
    const stop = mountAdvisor(el, {
      rows,
      audits,
      siteName: list.map(siteLabel).join(" and "),
      ask: async (messages: { role: "user" | "assistant"; content: string }[]) => {
        const r = await askAdvisor(list, messages);
        if (!r.ok) throw new Error(r.error);
        return r.data.answer;
      },
    });
    return () => { stop(); el.innerHTML = ""; };
  }, [key, rows, audits]);
  return <div className="advisor-root" ref={root} />;
}
