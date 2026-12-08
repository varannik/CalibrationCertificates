"use client";

import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { CLASSES, INSTRUMENT_TYPES, siteLayout, type Pos } from "@/lib/layout";
import { addInstrument } from "../actions";
import { Foot, Modal, Toast } from "./card-actions";
import { LocationDialog, LocationLine, type Placed } from "./location";

/* the interval a class usually gets, as on the Visualise page (calibration-validity report) */
const MONTHS: Record<string, number> = { S1: 4, A: 1, Q: 6, M: 12, S2: 12, P: 12, I: 12 };

/**
 * Add an instrument to a site that has a plant model: choose the site and one of its areas, pin the sensor on the
 * model (the picker opens as soon as the area is chosen), then its details.
 */
export function AddInstrument({ sites, placed, today }: { sites: string[]; placed: Placed[]; today: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [site, setSite] = useState(sites.length === 1 ? sites[0] : "");
  const [area, setArea] = useState("");
  const [loc, setLoc] = useState<Pos | null>(null);
  const [picking, setPicking] = useState(false);
  const [tag, setTag] = useState("");
  const [type, setType] = useState("");
  const [cls, setCls] = useState("");
  const [months, setMonths] = useState(12);
  const [touched, setTouched] = useState({ cls: false, months: false });
  const [busy, start] = useTransition();
  const [err, setErr] = useState("");
  const [done, setDone] = useState("");
  const layout = siteLayout(site);

  const begin = () => {
    setSite(sites.length === 1 ? sites[0] : ""); setArea(""); setLoc(null); setTag(""); setType(""); setCls(""); setMonths(12);
    setTouched({ cls: false, months: false }); setErr(""); setDone(""); setOpen(true);
  };
  const chooseClass = (c: string, byHand: boolean) => {
    setCls(c);
    if (byHand) setTouched((t) => ({ ...t, cls: true }));
    if (!touched.months && MONTHS[c]) setMonths(MONTHS[c]);
  };
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const text = (k: string) => String(f.get(k) ?? "").trim();
    const last = text("lastCalibrated");
    const missing = !site ? "Choose the site." : !area ? "Choose the area." : !loc ? "Pin the instrument on the plant." : !tag.trim() ? "Give the tag." : !type ? "Choose the type." : "";
    if (missing) return setErr(missing);
    if (last && last > today) return setErr("The last calibration cannot be in the future.");
    setErr("");
    start(async () => {
      const r = await addInstrument({
        site, area, location: loc!, tag: tag.trim(), type, class: cls, intervalMonths: months, lastCalibrated: last,
        description: text("description"), make: text("make"), rangeText: text("rangeText"), units: text("units"), serial: text("serial"),
      });
      if (!r.ok) return setErr(r.error);
      setOpen(false);
      setDone(`${r.data.tag} is on the register${last ? "" : ". With no calibration recorded it shows No date until you record one"}.`);
      router.push(`/dashboard/certificates?i=${r.data.id}`);
    });
  };

  return (
    <>
      <button type="button" className="btn primary" onClick={begin}>
        <Plus size={16} strokeWidth={1.75} aria-hidden="true" />Add instrument
      </button>
      <Toast text={done} />
      <Modal open={open} onClose={() => setOpen(false)} wide title="Add an instrument"
        sub="Instruments go on a site's plant model: choose the site and the area, then pin the sensor where it sits. Sites and areas come from the model; a new one is added by the platform's administrators.">
        <form onSubmit={submit} noValidate>
          <div className="fgrid">
            <label>
              <span className="lt">Site</span>
              <select className="in" value={site} onChange={(e) => { setSite(e.target.value); setArea(""); setLoc(null); }} required>
                {sites.length > 1 && <option value="" disabled>Choose a site</option>}
                {sites.map((s) => <option key={s} value={s}>{siteLayout(s)!.name}, {siteLayout(s)!.what}</option>)}
              </select>
            </label>
            <label>
              <span className="lt">Area</span>
              <select className="in" value={area} disabled={!layout} required
                onChange={(e) => { setArea(e.target.value); setLoc(null); if (e.target.value) setPicking(true); }}>
                <option value="" disabled>{layout ? "Choose an area" : "Choose the site first"}</option>
                {layout?.units.map((u) => (
                  <optgroup key={u.code} label={u.label}>
                    {u.areas.map((x) => <option key={x.name} value={x.name}>{x.label}</option>)}
                  </optgroup>
                ))}
              </select>
            </label>
            <LocationLine pos={loc} auto={area ? "Not pinned yet" : "Choose the area, then pin the sensor on the model"} disabled={!area} onOpen={() => setPicking(true)} />
            <label>
              <span className="lt">Tag<em>as on the plant, unique on the site</em></span>
              <input className="in mono" name="tag" value={tag} onChange={(e) => setTag(e.target.value)} maxLength={40} required autoComplete="off" />
            </label>
            <label>
              <span className="lt">Type</span>
              <select className="in" value={type} required onChange={(e) => { setType(e.target.value); if (!touched.cls) chooseClass(INSTRUMENT_TYPES.find((t) => t.type === e.target.value)?.cls ?? "", false); }}>
                <option value="" disabled>Choose a type</option>
                {INSTRUMENT_TYPES.map((t) => <option key={t.type}>{t.type}</option>)}
              </select>
            </label>
            <label>
              <span className="lt">Class<em>sets the usual interval</em></span>
              <select className="in" value={cls} onChange={(e) => chooseClass(e.target.value, true)}>
                <option value="">{type ? "As the type" : "Choose the type first"}</option>
                {CLASSES.map((c) => <option key={c.code} value={c.code}>{c.label}</option>)}
              </select>
            </label>
            <label>
              <span className="lt">Interval (months)</span>
              <input className="in" type="number" min={1} max={60} value={months}
                onChange={(e) => { setMonths(Number(e.target.value)); setTouched((t) => ({ ...t, months: true })); }} />
            </label>
            <label className="full"><span className="lt">Description<em>what it measures</em></span><input className="in" name="description" /></label>
            <label><span className="lt">Make</span><input className="in" name="make" /></label>
            <label><span className="lt">Range</span><input className="in" name="rangeText" placeholder="0 to 40" /></label>
            <label><span className="lt">Units</span><input className="in" name="units" placeholder="bar(g)" /></label>
            <label><span className="lt">Serial</span><input className="in" name="serial" /></label>
            <label><span className="lt">Last calibrated<em>optional; without it the register shows No date until a calibration is recorded</em></span><input className="in" type="date" name="lastCalibrated" max={today} /></label>
          </div>
          {err && <div className="err" role="alert">{err}</div>}
          <Foot busy={busy} submit="Add to the register" onCancel={() => setOpen(false)} />
        </form>
      </Modal>
      <LocationDialog
        open={open && picking && Boolean(area)} site={site} area={area} type={type || "Pressure Transmitter"} tag={tag.trim()}
        value={loc} others={placed} onClose={() => setPicking(false)} onPick={(p) => { setLoc(p); setPicking(false); }}
      />
    </>
  );
}
