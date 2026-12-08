"use client";

import { useEffect, useRef, useState, type ReactNode, type SyntheticEvent } from "react";

/* ---------- a modal dialog on the native <dialog> element ---------- */
export function Modal({ open, onClose, title, sub, wide, children }: { open: boolean; onClose: () => void; title: string; sub: string; wide?: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  // React passes close and cancel up from a dialog opened inside this one: act only on this dialog's own
  const own = (e: SyntheticEvent) => { if (e.target === e.currentTarget) onClose(); };
  return (
    <dialog ref={ref} className={wide ? "wide" : undefined} onClose={own} onCancel={own}>
      {open && <div className="dlg"><h2>{title}</h2><p className="sub">{sub}</p>{children}</div>}
    </dialog>
  );
}

export function Foot({ busy, submit, onCancel, disabled }: { busy: boolean; submit: string; onCancel: () => void; disabled?: boolean }) {
  return (
    <div className="foot">
      <button type="button" className="btn" onClick={onCancel} disabled={busy}>Cancel</button>
      <button type="submit" className="btn primary" disabled={busy || disabled}>{busy ? "Saving…" : submit}</button>
    </div>
  );
}

export function Toast({ text }: { text: string }) {
  return text ? <p className="done" role="status">{text}</p> : null;
}

/** A short list's Show all button: the whole list in a dialog, scrolling there instead of on the page. */
export function ShowAll({ label, title, sub, children }: { label: string; title: string; sub: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="more" onClick={() => setOpen(true)}>{label}</button>
      <Modal open={open} onClose={() => setOpen(false)} title={title} sub={sub}>
        <div className="scrollist">{children}</div>
        <div className="foot"><button type="button" className="btn" onClick={() => setOpen(false)}>Close</button></div>
      </Modal>
    </>
  );
}
