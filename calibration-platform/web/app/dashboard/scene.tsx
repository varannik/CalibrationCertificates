"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type ReactNode } from "react";

// three.js loads after the page, in the browser only
const Rings = dynamic(() => import("@/components/rings"), { ssr: false });

/**
 * The landing page's rings, in the same colours, behind the dashboard. While a page's data loads they tumble in the
 * middle of the page; when it arrives they line up, as they do on the landing page, glide to the top right and stop.
 * The dashboard layout keeps this mounted, so moving between sections leaves them parked.
 *
 * Loading is read from the page itself: a loading state the server streamed is never hydrated, so it cannot report
 * itself, but its `.ldr` element is there until the content replaces it.
 */
export function DashScene({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(false);
  const anchor = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const root = anchor.current?.closest(".dash");
    if (!root) return;
    const mounted = performance.now();
    let timer: ReturnType<typeof setTimeout> | null = null;
    const check = () => {
      const on = !!root.querySelector(".ldr");
      if (timer) { clearTimeout(timer); timer = null; }
      // on arrival the rings start in the middle at once; later, only a load that takes a moment brings them back
      if (on && performance.now() - mounted > 1000) timer = setTimeout(() => setLoading(!!root.querySelector(".ldr")), 250);
      else setLoading(on);
    };
    check();
    // look again only when a loading label comes or goes, not on every change the sections make
    const touches = (nodes: NodeList) => Array.from(nodes).some((n) => n instanceof Element && (n.matches(".ldr") || !!n.querySelector(".ldr")));
    const mo = new MutationObserver((records) => { if (records.some((r) => touches(r.addedNodes) || touches(r.removedNodes))) check(); });
    mo.observe(root, { childList: true, subtree: true });
    return () => { mo.disconnect(); if (timer) clearTimeout(timer); };
  }, []);
  return (
    <>
      <span ref={anchor} hidden />
      <Rings place={loading ? "load" : "park"} align={!loading} />
      {children}
    </>
  );
}

/** A page's loading state: the label under the rings, which come to the middle of the page while it shows. */
export function RingsLoading({ label }: { label: string }) {
  return <div className="ldr" role="status"><span>{label}</span></div>;
}
