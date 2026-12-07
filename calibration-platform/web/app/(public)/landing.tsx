"use client";

import Link from "next/link";
import { useLineUp } from "./scene";

/** The front page's words and the way in; the rings behind them belong to the shared scene and stay as sign-in opens. */
export default function Landing() {
  const lineUp = useLineUp();
  return (
    <section className="hero enter" aria-labelledby="heroTitle">
      <h1 id="heroTitle">Every instrument,<br />in calibration.</h1>
      <p>The register, certificate vault and audit planner for the Holcim capture and liquefaction plant and the Fujairah injection site.</p>
      <div className="cta">
        <Link href="/sign-in" className="btn-light" {...lineUp}>
          Log in
          <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M4 9h10M10 5l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </Link>
      </div>
    </section>
  );
}
