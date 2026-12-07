"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type MouseEvent } from "react";
import Rings from "@/components/rings";

/** The public front door: the rings, one line on what this is, and the way in. */
export default function Landing() {
  const router = useRouter();
  const [hover, setHover] = useState(false);
  const [launch, setLaunch] = useState(false);

  // a plain click flies into the rings before the sign-in page opens; new-tab clicks behave as normal links
  const enter = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (launch) return;
    setLaunch(true);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.setTimeout(() => router.push("/sign-in"), reduce ? 0 : 700);
  };
  const lineUp = { onPointerEnter: () => setHover(true), onPointerLeave: () => setHover(false), onFocus: () => setHover(true), onBlur: () => setHover(false) };

  return (
    <main className="scene landing">
      <Rings mode="hero" align={hover} launch={launch} />
      <header className="topbar">
        <Link href="/" className="mark" aria-label="44.01 Calibration, home">44.01<span>Calibration</span></Link>
        <Link href="/sign-in" className="btn-glass" onClick={enter} {...lineUp}>Log in</Link>
      </header>
      <section className="hero" aria-labelledby="heroTitle">
        <h1 id="heroTitle">Every instrument,<br />in calibration.</h1>
        <p>The register, certificate vault and audit planner for the Holcim capture and liquefaction plant and the Fujairah injection site.</p>
        <div className="cta">
          <Link href="/sign-in" className="btn-light" onClick={enter} {...lineUp}>
            Log in
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M4 9h10M10 5l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </Link>
        </div>
      </section>
      <div className={launch ? "veil on" : "veil"} aria-hidden="true" />
    </main>
  );
}
