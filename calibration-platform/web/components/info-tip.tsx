"use client";

import { useId, useRef } from "react";

/** An (i) button that opens a short explanation beside it; a click outside, Escape or a scroll closes it. */
export function InfoTip({ label, align = "start", children }: { label: string; align?: "start" | "end"; children: React.ReactNode }) {
  const id = useId();
  const btn = useRef<HTMLButtonElement>(null);
  const pop = useRef<HTMLDivElement>(null);

  // runs before the popover opens: pin it under the button, on the side it should line up with
  const place = () => {
    const b = btn.current?.getBoundingClientRect(), p = pop.current;
    if (!b || !p) return;
    p.style.top = `${Math.round(b.bottom + 8)}px`;
    if (align === "end") { p.style.left = "auto"; p.style.right = `${Math.max(8, Math.round(document.documentElement.clientWidth - b.right))}px`; }
    else { p.style.right = "auto"; p.style.left = `${Math.max(8, Math.round(b.left))}px`; }
  };
  const onToggle = (e: React.ToggleEvent<HTMLDivElement>) => {
    if (e.newState !== "open") return;
    const close = () => { if (pop.current?.matches(":popover-open")) pop.current.hidePopover(); };
    addEventListener("scroll", close, { once: true, passive: true });
  };

  return (
    <>
      <button ref={btn} type="button" className="info" popoverTarget={id} aria-label={label} title={label} onClick={place}>
        <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8" /><path d="M10 9v5" /><circle cx="10" cy="6.2" r=".6" /></svg>
      </button>
      <div ref={pop} id={id} popover="auto" className="infopop" role="note" onToggle={onToggle}>{children}</div>
    </>
  );
}
