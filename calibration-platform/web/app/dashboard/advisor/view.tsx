"use client";

import { useEffect, useRef } from "react";
import { ADVISOR_HTML } from "@/components/advisor/markup";
import { mountAdvisor, type AdvisorRow } from "@/components/advisor/advisor";
import { siteLabel } from "@/lib/calib";
import { askAdvisor } from "../actions";
import "@/components/advisor/advisor.css";

/** The briefing, the suggested dates by type and maker, and Ask, which goes to Claude through the API. */
export default function AdvisorView({ site, rows, audit }: { site: string; rows: AdvisorRow[]; audit: string | null }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = root.current!;
    el.innerHTML = ADVISOR_HTML;
    const stop = mountAdvisor(el, {
      rows,
      audit,
      siteName: siteLabel(site),
      ask: async (messages: { role: "user" | "assistant"; content: string }[]) => {
        const r = await askAdvisor(site, messages);
        if (!r.ok) throw new Error(r.error);
        return r.data.answer;
      },
    });
    return () => { stop(); el.innerHTML = ""; };
  }, [site, rows, audit]);
  return <div className="advisor-root" ref={root} />;
}
