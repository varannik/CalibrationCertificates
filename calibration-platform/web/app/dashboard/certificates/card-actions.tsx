"use client";

import { useEffect, useRef, useState, useTransition, type FormEvent, type ReactNode, type SyntheticEvent } from "react";
import { fmtDate } from "@/lib/calib";
import { posText, unitNamed, type Pos } from "@/lib/layout";
import {
  approveCertificate, certificateLink, closeReview, editDetails, finishUpload, recordCalibration, rejectCertificate, startUpload,
} from "../actions";
import { LocationDialog, LocationLine, type Placed } from "./location";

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

/* ---------- certificate files: SHA-256 in the browser, PUT straight to the vault on a five-minute link ---------- */
async function sha256Hex(file: File) {
  const hash = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function checkPdf(file: File | null): string | null {
  if (!file) return "Choose the certificate PDF.";
  if (file.type !== "application/pdf" && !/\.pdf$/i.test(file.name)) return "Certificates are stored as PDF files.";
  if (file.size > 25 * 1024 * 1024) return "That file is over 25 MB. Save a smaller PDF and try again.";
  return null;
}

async function uploadPdf(instrumentId: string, file: File, meta: { certificateNo: string; laboratory: string; calibratedOn: string; replaceReason: string }): Promise<string> {
  const ticket = await startUpload(instrumentId, { ...meta, sha256: await sha256Hex(file), sizeBytes: file.size });
  if (!ticket.ok) throw new Error(ticket.error);
  const put = await fetch(ticket.data.upload.url, { method: "PUT", headers: ticket.data.upload.headers, body: file }).catch(() => null);
  if (!put || !put.ok) throw new Error("The file did not reach the certificate vault. Try again.");
  const done = await finishUpload(ticket.data.certificateId);
  if (!done.ok) throw new Error(done.error);
  return done.data.status === "current" ? "The certificate is on file as the current version."
    : done.data.status === "scanning" ? "The file is being scanned for malware; it appears here once it is clean."
    : "Sent for approval; the current version stays until a quality engineer approves it.";
}

/** View opens a five-minute inline link in a new tab; Download saves the file. */
export function CertButtons({ id, small }: { id: string; small?: boolean }) {
  const [err, setErr] = useState("");
  const open = async (inline: boolean) => {
    setErr("");
    const tab = inline ? window.open("about:blank", "_blank") : null;
    const r = await certificateLink(id, inline);
    if (!r.ok) { tab?.close(); setErr(r.error); return; }
    if (tab) tab.location.href = r.data.url;
    else window.location.href = r.data.url;
  };
  return (
    <>
      <button type="button" className={small ? "linkbtn" : "btn sm"} onClick={() => open(true)}>View</button>
      <button type="button" className={small ? "linkbtn" : "btn sm"} onClick={() => open(false)}>Download</button>
      {err && <span className="err">{err}</span>}
    </>
  );
}

const REASONS = ["Laboratory reissued a corrected certificate", "Wrong file was uploaded", "Clearer scan of the same certificate", "Other"];

export function UploadButton({ instrumentId, tag, mode, nextVersion, currentVersion }: { instrumentId: string; tag: string; mode: "upload" | "replace"; nextVersion: number; currentVersion: number | null }) {
  const [open, setOpen] = useState(false);
  const [busy, start] = useTransition();
  const [err, setErr] = useState("");
  const [done, setDone] = useState("");
  const rep = mode === "replace";
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const file = f.get("file") as File | null;
    const bad = checkPdf(file && file.size ? file : null);
    if (bad) return setErr(bad);
    const reason = f.get("reason") === "Other" ? String(f.get("reason2") ?? "").trim() : String(f.get("reason") ?? "");
    if (rep && !reason) return setErr("Give the reason for replacing the certificate.");
    setErr("");
    start(async () => {
      try {
        setDone(await uploadPdf(instrumentId, file!, { certificateNo: String(f.get("no") ?? "").trim(), laboratory: String(f.get("lab") ?? "").trim(), calibratedOn: String(f.get("on") ?? ""), replaceReason: rep ? reason : "" }));
        setOpen(false);
      } catch (x) { setErr((x as Error).message); }
    });
  };
  return (
    <>
      <button type="button" className={rep ? "btn sm" : "btn primary sm"} onClick={() => { setDone(""); setOpen(true); }}>{rep ? "Replace with a new version" : "Upload the certificate"}</button>
      <Toast text={done} />
      <Modal open={open} onClose={() => setOpen(false)} title={rep ? "Replace the certificate" : "Upload the certificate"}
        sub={rep ? `${tag}: the new file becomes version ${nextVersion} once a quality engineer who did not upload it approves it. Until then version ${currentVersion} stays current.` : `${tag}: this PDF becomes version ${nextVersion}.`}>
        <form onSubmit={submit} noValidate>
          <div className="fgrid">
            <label className="full"><span className="lt">Certificate PDF<em>up to 25 MB; its SHA-256 fingerprint is checked when it lands</em></span><input className="in" type="file" name="file" accept="application/pdf,.pdf" required /></label>
            {rep && <label className="full"><span className="lt">Reason for replacing</span><select className="in" name="reason" defaultValue=""><option value="" disabled>Choose a reason</option>{REASONS.map((r) => <option key={r}>{r}</option>)}</select></label>}
            {rep && <label className="full"><span className="lt">Details<em>needed for Other</em></span><input className="in" name="reason2" /></label>}
            <label><span className="lt">Certificate no.<em>as printed</em></span><input className="in" name="no" /></label>
            <label><span className="lt">Laboratory</span><input className="in" name="lab" /></label>
            <label><span className="lt">Calibrated on<em>from the certificate</em></span><input className="in" type="date" name="on" /></label>
          </div>
          {err && <div className="err" role="alert">{err}</div>}
          <Foot busy={busy} submit={rep ? "Send for approval" : "Upload"} onCancel={() => setOpen(false)} />
        </form>
      </Modal>
    </>
  );
}

/** Approve or reject a replacement: shown only to a quality engineer who did not upload it (the API checks again). */
export function Decision(p: { certId: string; version: number; tag: string; ready: boolean; allowed: boolean; mine: boolean; isQuality: boolean; currentVersion: number | null }) {
  const [open, setOpen] = useState(false);
  const [busy, start] = useTransition();
  const [err, setErr] = useState("");
  if (!p.ready) return <p className="hint">The file is being checked; it can be approved once the malware scan is clean.</p>;
  if (!p.allowed) {
    return <p className="hint">{p.mine ? `You sent this version, so ${p.isQuality ? "another" : "a"} quality engineer approves it.` : "A quality engineer who did not upload it approves it."} Version {p.currentVersion ?? "1"} stays current until then.</p>;
  }
  const approve = () => start(async () => { const r = await approveCertificate(p.certId); if (!r.ok) setErr(r.error); });
  const reject = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const reason = String(new FormData(e.currentTarget).get("reason") ?? "").trim();
    if (!reason) return setErr("Give the reason, so the uploader knows what to fix.");
    start(async () => { const r = await rejectCertificate(p.certId, reason); if (!r.ok) setErr(r.error); else setOpen(false); });
  };
  return (
    <>
      <div className="btns">
        <button type="button" className="btn primary sm" onClick={approve} disabled={busy}>{busy ? "Saving…" : "Approve"}</button>
        <button type="button" className="btn sm" onClick={() => { setErr(""); setOpen(true); }} disabled={busy}>Reject</button>
      </div>
      {err && !open && <div className="err" role="alert">{err}</div>}
      <Modal open={open} onClose={() => setOpen(false)} title="Reject the replacement" sub={`${p.tag}: version ${p.version} stays in the history as rejected; version ${p.currentVersion ?? 1} stays current.`}>
        <form onSubmit={reject} noValidate>
          <div className="fgrid"><label className="full"><span className="lt">Reason</span><textarea className="in" name="reason" required /></label></div>
          {err && <div className="err" role="alert">{err}</div>}
          <Foot busy={busy} submit={`Reject version ${p.version}`} onCancel={() => setOpen(false)} />
        </form>
      </Modal>
    </>
  );
}

const EFFECTS = [["none", "No effect: errors stayed inside the process tolerance"], ["corrected", "Readings corrected for the period"], ["reassessed", "Product or CO₂ quantities reassessed"]];

export function ReviewButton({ instrumentId, tag }: { instrumentId: string; tag: string }) {
  const [open, setOpen] = useState(false);
  const [busy, start] = useTransition();
  const [err, setErr] = useState("");
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const note = String(f.get("note") ?? "").trim();
    if (!note) return setErr("Say what was checked.");
    start(async () => { const r = await closeReview(instrumentId, String(f.get("effect")), note); if (!r.ok) setErr(r.error); else setOpen(false); });
  };
  return (
    <>
      <div className="btns"><button type="button" className="btn primary sm" onClick={() => { setErr(""); setOpen(true); }}>Record the review</button></div>
      <Modal open={open} onClose={() => setOpen(false)} title="Out-of-tolerance review" sub={`${tag}: record what the as-found error meant for the readings taken since the previous calibration.`}>
        <form onSubmit={submit} noValidate>
          <div className="fgrid">
            <label className="full"><span className="lt">Effect on earlier readings</span><select className="in" name="effect" defaultValue="none">{EFFECTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
            <label className="full"><span className="lt">Note<em>what was checked</em></span><textarea className="in" name="note" required /></label>
          </div>
          {err && <div className="err" role="alert">{err}</div>}
          <Foot busy={busy} submit="Close the review" onCancel={() => setOpen(false)} />
        </form>
      </Modal>
    </>
  );
}

interface FieldInstrument {
  id: string; tag: string; site: string; unit: string; type: string; rowVersion: number; interval: number; area: string; pos: Pos | null;
  description: string; make: string; rangeText: string; units: string; serial: string;
}

/** Record a calibration (optionally with its certificate) and edit the instrument's details, its place on the plant included. */
export function FieldButtons({ instrument: i, canInterval, hasCurrent, today, placed }: { instrument: FieldInstrument; canInterval: boolean; hasCurrent: boolean; today: string; placed: Placed[] }) {
  const [open, setOpen] = useState<"cal" | "edit" | null>(null);
  const [busy, start] = useTransition();
  const [err, setErr] = useState("");
  const [done, setDone] = useState("");
  const [area, setArea] = useState(i.area);
  const [loc, setLoc] = useState<Pos | null>(i.pos);
  const [picking, setPicking] = useState(false);
  const close = () => setOpen(null);
  const areas = unitNamed(i.site, i.unit)?.areas ?? [];
  const startEdit = () => { setErr(""); setDone(""); setArea(i.area); setLoc(i.pos); setPicking(false); setOpen("edit"); };

  const calibrate = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const on = String(f.get("on") ?? ""), result = String(f.get("result") ?? "pass"), note = String(f.get("note") ?? "").trim();
    const file = f.get("file") as File | null;
    if (!on || on > today) return setErr("The calibration date cannot be in the future.");
    if (file && file.size) { const bad = checkPdf(file); if (bad) return setErr(bad); }
    setErr("");
    start(async () => {
      const r = await recordCalibration(i.id, { calibratedOn: on, result, note });
      if (!r.ok) return setErr(r.error);
      let msg = `${i.tag} calibrated; next due ${fmtDate(r.data.due_on)}.${r.data.reviewOpen ? " An out-of-tolerance review is open for a quality engineer." : ""}`;
      if (file && file.size) {
        try {
          msg += " " + await uploadPdf(i.id, file, { certificateNo: String(f.get("no") ?? "").trim(), laboratory: String(f.get("lab") ?? "").trim(), calibratedOn: on, replaceReason: hasCurrent ? `New calibration on ${on}` : "" });
        } catch (x) { msg += ` The certificate did not upload: ${(x as Error).message}`; }
      }
      setDone(msg);
      close();
    });
  };

  const edit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const v: Record<string, string | number | number[] | null> = { rowVersion: i.rowVersion };
    for (const k of ["description", "make", "rangeText", "units", "serial"]) v[k] = String(f.get(k) ?? "").trim() || null;
    if (area !== i.area) v.area = area;
    // a new area without a new pin: the API places it round the new area's equipment
    if (posText(loc) !== posText(i.pos) && (loc || area === i.area)) v.location = loc;
    if (canInterval) v.intervalMonths = Number(f.get("interval"));
    start(async () => { const r = await editDetails(i.id, v); if (!r.ok) setErr(r.error); else { setDone("Details saved; each change is kept in the history."); close(); } });
  };

  return (
    <>
      <button type="button" className="btn primary sm" onClick={() => { setErr(""); setDone(""); setOpen("cal"); }}>Record calibration</button>
      <button type="button" className="btn sm" onClick={startEdit}>Edit details</button>
      <Toast text={done} />
      <Modal open={open === "cal"} onClose={close} title="Record calibration" sub={`${i.tag}: the due date moves to ${i.interval} months after the calibration date. An adjusted or failed result opens an out-of-tolerance review.`}>
        <form onSubmit={calibrate} noValidate>
          <div className="fgrid">
            <label><span className="lt">Calibrated on</span><input className="in" type="date" name="on" defaultValue={today} max={today} required /></label>
            <label><span className="lt">Result</span><select className="in" name="result" defaultValue="pass"><option value="pass">Passed as found</option><option value="adjusted">Adjusted: as found out of tolerance</option><option value="fail">Failed: removed from service</option></select></label>
            <label className="full"><span className="lt">Note<em>optional</em></span><textarea className="in" name="note" /></label>
            <label className="full"><span className="lt">Certificate PDF<em>optional; {hasCurrent ? "it replaces the current version once approved" : "it becomes the current version"}</em></span><input className="in" type="file" name="file" accept="application/pdf,.pdf" /></label>
            <label><span className="lt">Certificate no.</span><input className="in" name="no" /></label>
            <label><span className="lt">Laboratory</span><input className="in" name="lab" /></label>
          </div>
          {err && <div className="err" role="alert">{err}</div>}
          <Foot busy={busy} submit="Save calibration" onCancel={close} />
        </form>
      </Modal>
      <Modal open={open === "edit"} onClose={close} title="Edit details" sub={`${i.tag}: each change is kept in the history with its old value.`}>
        <form onSubmit={edit} noValidate>
          <div className="fgrid">
            <label className="full"><span className="lt">Description</span><input className="in" name="description" defaultValue={i.description} /></label>
            <label>
              <span className="lt">Area<em>{i.unit}</em></span>
              <select className="in" value={area} onChange={(e) => { const v = e.target.value; setArea(v); setLoc(v === i.area ? i.pos : null); if (v && v !== i.area) setPicking(true); }}>
                {(!i.area || !areas.some((a) => a.name === i.area)) && <option value={i.area}>{i.area || "Area not assigned"}</option>}
                {areas.map((a) => <option key={a.name} value={a.name}>{a.label}</option>)}
              </select>
            </label>
            <LocationLine
              pos={loc} disabled={!area} onOpen={() => setPicking(true)} onClear={() => setLoc(null)}
              auto={!area ? "Choose an area to pin it on the plant" : area !== i.area ? "Placed automatically round the new area until you pin it" : "Placed automatically round its area"}
            />
            <label><span className="lt">Make</span><input className="in" name="make" defaultValue={i.make} /></label>
            <label><span className="lt">Range</span><input className="in" name="rangeText" defaultValue={i.rangeText} /></label>
            <label><span className="lt">Units</span><input className="in" name="units" defaultValue={i.units} /></label>
            <label><span className="lt">Serial</span><input className="in" name="serial" defaultValue={i.serial} /></label>
            <label><span className="lt">Interval (months){!canInterval && <em>a quality engineer changes it</em>}</span><input className="in" type="number" name="interval" min={1} max={60} defaultValue={i.interval} disabled={!canInterval} /></label>
          </div>
          {err && <div className="err" role="alert">{err}</div>}
          <Foot busy={busy} submit="Save changes" onCancel={close} />
        </form>
      </Modal>
      <LocationDialog
        open={open === "edit" && picking && Boolean(area)} site={i.site} area={area} type={i.type} tag={i.tag} self={i.id}
        value={loc} others={placed} onClose={() => setPicking(false)} onPick={(p) => { setLoc(p); setPicking(false); }}
      />
    </>
  );
}
