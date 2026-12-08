"use client";

import { useEffect, useRef, useState, type SyntheticEvent } from "react";
import type { Picker, PickerOther } from "@/components/pulse/picker";
import { areaLabel, MAX_HEIGHT, onPad, posText, siteLayout, unitOfArea, type Pos } from "@/lib/layout";

/** An instrument already on the register, as the picker draws it: a grey dot at its pin or its automatic place. */
export type Placed = PickerOther & { site: string };

interface Props {
  open: boolean; site: string; area: string; type: string; tag: string;
  /** the instrument being moved; empty for a new one */
  self?: string | null;
  value: Pos | null;
  others: Placed[];
  onClose: () => void;
  onPick: (p: Pos) => void;
}

/** The site's plant model in a dialog, the chosen area in view: pin the sensor where it sits, then use that location. */
export function LocationDialog(p: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    if (p.open && !d.open) d.showModal();
    if (!p.open && d.open) d.close();
  }, [p.open]);
  const own = (e: SyntheticEvent) => { if (e.target === e.currentTarget) p.onClose(); };
  return (
    <dialog ref={ref} className="wide pk" onClose={own} onCancel={own}>
      {p.open && unitOfArea(p.site, p.area) && <Body {...p} />}
    </dialog>
  );
}

function Body({ site, area, type, tag, self, value, others, onClose, onPick }: Props) {
  const unit = unitOfArea(site, area)!, layout = siteLayout(site)!;
  const host = useRef<HTMLDivElement>(null), pk = useRef<Picker | null>(null);
  const [pos, setPos] = useState<Pos | null>(value);
  const [msg, setMsg] = useState("");
  const [gl, setGl] = useState<boolean | null>(null);
  const start = useRef({ type, tag, self, value, others });
  useEffect(() => {
    let gone = false;
    const s = start.current;
    import("@/components/pulse/picker").then((m) => {
      if (gone || !host.current) return;
      pk.current = m.mountPicker(host.current, {
        site, area, type: s.type, tag: s.tag, self: s.self, value: s.value, others: s.others.filter((o) => o.site === site),
        onChange: (q) => { setPos(q); setMsg(""); }, onRefuse: setMsg,
      });
      setGl(Boolean(pk.current));
    }).catch(() => setGl(false));
    return () => { gone = true; pk.current?.stop(); pk.current = null; };
  }, [site, area]);

  /* typed coordinates: for keyboards, screen readers and browsers without WebGL */
  const commit = (k: 0 | 1 | 2, raw: string) => {
    const n = Number(raw);
    if (raw.trim() === "" || !Number.isFinite(n)) return;
    const q = [...(pos ?? [unit.pad.x, 0.45, unit.pad.z])] as Pos;
    q[k] = Math.round(n * 100) / 100;
    if (!onPad(unit, q)) return setMsg(`That is past the edge of ${unit.label}: across ${(unit.pad.x - unit.pad.w / 2).toFixed(1)} to ${(unit.pad.x + unit.pad.w / 2).toFixed(1)} m, along ${(unit.pad.z - unit.pad.d / 2).toFixed(1)} to ${(unit.pad.z + unit.pad.d / 2).toFixed(1)} m, up to ${MAX_HEIGHT} m high.`);
    setMsg(""); setPos(q); pk.current?.set(q);
  };
  return (
    <div className="dlg">
      <h2>Where is {tag || "the sensor"}?</h2>
      <p className="sub">
        {layout.name}, {unit.label}, {areaLabel(area)}. Click where it sits on the ground or the equipment, then drag the pin to adjust it.
        Drag anywhere else to turn the view, scroll to zoom, right-drag to pan.
      </p>
      <div className="pk-stage" ref={host}>
        {gl === null && <div className="pk-note">Loading the plant model…</div>}
        {gl === false && <div className="pk-note">The 3D model needs WebGL, which this browser has turned off. Type the position in metres below.</div>}
      </div>
      <div className="pk-ctl">
        <label className="pk-h">
          <span className="lt">Height above the ground<em>{pos ? `${pos[1].toFixed(1)} m` : ""}</em></span>
          <input type="range" min={0} max={MAX_HEIGHT} step={0.1} value={pos ? pos[1] : 0} disabled={!pos} onChange={(e) => commit(1, e.target.value)} />
        </label>
        <Num label="Across (x)" value={pos?.[0]} onCommit={(t) => commit(0, t)} />
        <Num label="Along (z)" value={pos?.[2]} onCommit={(t) => commit(2, t)} />
      </div>
      <p className={msg ? "err" : "hint pk-read"} role="status">{msg || (pos ? `${posText(pos).replace(/^p/, "P")}, in metres from the site's origin.` : "Not pinned yet.")}</p>
      <div className="foot">
        <button type="button" className="btn" onClick={onClose}>Cancel</button>
        <button type="button" className="btn primary" disabled={!pos} onClick={() => pos && onPick(pos)}>Use this location</button>
      </div>
    </div>
  );
}

/** A metre value that the picker keeps up to date while it is not being typed in. */
function Num({ label, value, onCommit }: { label: string; value: number | undefined; onCommit: (text: string) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const shown = draft ?? (value === undefined ? "" : String(value));
  return (
    <label>
      <span className="lt">{label}<em>m</em></span>
      <input
        className="in" type="number" step={0.1} inputMode="decimal" value={shown}
        onFocus={() => setDraft(shown)} onChange={(e) => setDraft(e.target.value)}
        onBlur={() => { if (draft !== null) onCommit(draft); setDraft(null); }}
        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); e.currentTarget.blur(); } }}
      />
    </label>
  );
}

/** The location line in a form: where the pin is, and a button that opens the model. */
export function LocationLine({ pos, auto, disabled, onOpen, onClear }: { pos: Pos | null; auto: string; disabled: boolean; onOpen: () => void; onClear?: () => void }) {
  return (
    <div className="full pk-line">
      <span className="lt">Location on the plant</span>
      <div className="pk-row">
        <span className={pos ? "pk-at" : "pk-at none"}>{pos ? posText(pos).replace(/^p/, "P") : auto}</span>
        <button type="button" className="btn sm" disabled={disabled} onClick={onOpen}>{pos ? "Move on the plant" : "Pin on the plant"}</button>
        {pos && onClear && <button type="button" className="linkbtn" onClick={onClear}>Place automatically</button>}
      </div>
    </div>
  );
}
