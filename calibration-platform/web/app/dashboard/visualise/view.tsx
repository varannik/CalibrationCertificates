"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { PULSE_HTML } from "@/components/pulse/markup";
import { mountPulse, type PulseRow } from "@/components/pulse/pulse";
import "@/components/pulse/pulse.css";

/** The rings and the plant model; the module builds them inside this element and stops when the page is left. */
export default function PulseView({ rows, sites, audit, focus }: { rows: PulseRow[]; sites: string[]; audit: string | null; focus: string | null }) {
  const root = useRef<HTMLDivElement>(null);
  const router = useRouter();
  useEffect(() => {
    const el = root.current!;
    el.innerHTML = PULSE_HTML;
    const stop = mountPulse(el, { rows, sites, audit, focus, open: (id: string) => router.push(`/dashboard/certificates?i=${id}`) });
    return () => { stop(); el.innerHTML = ""; };
  }, [rows, sites, audit, focus, router]);
  return <div className="pulse-root" ref={root} />;
}
