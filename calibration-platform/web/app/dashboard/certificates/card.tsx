import { ApiError } from "@/lib/api";
import Link from "next/link";
import {
  areaName, can, fmtDate, fmtTime, personName, pl, posOf, siteLabel, statusOf, statusText, unitCode,
  type Certificate, type Change, type HistoryEvent, type InstrumentDetail, type Me,
} from "@/lib/calib";
import { posText } from "@/lib/layout";
import { getInstrument } from "@/lib/data";
import { ShowAll } from "../modal";
import { CertButtons, Decision, FieldButtons, ReviewButton, UploadButton } from "./card-actions";
import type { Placed } from "./location";

const KIND: Record<string, [string, string]> = {
  import: ["Imported", "#beb290"], created: ["Instrument added", "#8b9c44"], calibration: ["Calibrated", "#414f1b"], certificate: ["Certificate", "#576627"],
  scan: ["Malware scan", "#746f5e"], edit: ["Details edited", "#746f5e"], approval: ["Replacement approved", "#414f1b"],
  rejection: ["Replacement rejected", "#963e32"], review: ["Out-of-tolerance review closed", "#576627"],
};
const FIELD: Record<string, string> = {
  tag: "Tag", unit: "Unit", type: "Type", class: "Class", location: "On the plant", last_calibrated: "Calibrated", due_on: "Due", area: "Area", description: "Description", make: "Make", range_text: "Range", units: "Units",
  serial: "Serial", interval_months: "Interval (months)", current_certificate: "Current certificate", certificate: "Certificate",
  out_of_tolerance_review: "Out-of-tolerance review",
};
const RESULT: Record<string, string> = { pass: "Passed as found", adjusted: "Adjusted: as found out of tolerance", fail: "Failed: removed from service" };
const kb = (n: number) => (n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
const isDate = (v: unknown) => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);
const val = (v: unknown) => (v === null || v === undefined || v === "" ? "not set" : isDate(v) ? fmtDate(String(v)) : String(v));
const show = (field: string, v: unknown) => (field === "area" && v ? areaName(String(v)) : val(v));

function certState(c: Certificate) {
  if (c.status === "current") return ["Current", "p-ok"];
  if (c.status === "superseded") return ["Superseded", "p-none"];
  if (c.status === "rejected") return ["Rejected", "p-exp"];
  if (!c.arrived) return ["Upload not finished", "p-none"];
  if (c.scan_status === "pending") return ["Being scanned", "p-d30"];
  if (c.scan_status === "infected" || c.scan_status === "failed") return ["Failed the malware scan", "p-exp"];
  return ["Waiting for approval", "p-d30"];
}

/** One instrument: its facts, its certificate versions, any decision waiting, and every change in its history. */
export async function InstrumentCard({ id, me, today, placed }: { id: string; me: Me; today: string; placed: Placed[] }) {
  let d: InstrumentDetail;
  try {
    d = await getInstrument(id);
  } catch (e) {
    return <div className="empty">{e instanceof ApiError ? e.message : "This record could not be opened."}</div>;
  }
  const { instrument: i, certificates, history } = d;
  const s = statusOf(i, today);
  const current = certificates.find((c) => c.status === "current") ?? null;
  const pending = certificates.find((c) => c.status === "pending" && c.arrived) ?? null;
  const write = can.fieldWork(me, i.site_id);
  const events = history.filter((e) => !(e.kind === "certificate" && /upload started$/i.test(e.note ?? "")));
  const next = (certificates[0]?.version ?? 0) + 1;
  const pos = posOf(i);
  return (
    <>
      <div className="dh">
        <div><div className="tag">{i.tag}</div><p>{i.description || i.type}</p></div>
        <span className={`pill p-${s}`}>{statusText(i, today)}</span>
      </div>
      <dl className="facts">
        <dt>Location</dt><dd>{siteLabel(i.site_id)}, {i.unit}, {areaName(i.area)}</dd>
        <dt>On the plant</dt>
        <dd>
          {pos ? posText(pos).replace(/^p/, "P") : "Placed automatically round its area"}
          {" "}<Link className="lk" href={`/dashboard/visualise?focus=${encodeURIComponent(`${unitCode(i.unit)}|${i.area ?? ""}`)}`}>See it on the model</Link>
        </dd>
        <dt>Type</dt><dd>{i.type}, class {i.class}</dd>
        <dt>Make</dt><dd>{i.make || "not recorded"}</dd>
        <dt>Range</dt><dd>{[i.range_text, i.units].filter(Boolean).join(" ") || "not recorded"}</dd>
        <dt>Serial</dt><dd className="mono">{i.serial || "missing"}</dd>
        <dt>Interval</dt><dd>{pl(i.interval_months, "month")}</dd>
        <dt>Calibrated</dt><dd>{i.last_calibrated ? fmtDate(i.last_calibrated) : "not recorded"}</dd>
        <dt>Due</dt><dd>{i.due_on ? fmtDate(i.due_on) : "not set"}</dd>
        {current?.certificate_no && <><dt>Certificate no.</dt><dd className="mono">{current.certificate_no}</dd></>}
      </dl>

      {/* one row of actions: the calibration first, then the certificate, then the details */}
      {write && (
        <div className="cardacts">
          <FieldButtons
            instrument={{
              id: i.id, tag: i.tag, site: i.site_id, unit: i.unit, type: i.type, rowVersion: i.row_version, interval: i.interval_months, area: i.area ?? "", pos,
              description: i.description ?? "", make: i.make ?? "", rangeText: i.range_text ?? "", units: i.units ?? "", serial: i.serial ?? "",
            }}
            placed={placed.filter((p) => p.site === i.site_id)}
            canInterval={can.changeInterval(me, i.site_id)}
            hasCurrent={Boolean(current)}
            today={today}
          >
            {!pending && <UploadButton instrumentId={i.id} tag={i.tag} mode={current ? "replace" : "upload"} nextVersion={next} currentVersion={current?.version ?? null} />}
          </FieldButtons>
        </div>
      )}

      <div className="box">
        <h3>Certificate{certificates.length > 0 && <span className="hint">{pl(certificates.filter((c) => c.arrived).length, "version")}</span>}</h3>
        {current ? (
          <>
            <div className="cert">
              <div className={`doc${certificates.length > 1 ? " stack" : ""}`}>PDF</div>
              <div>
                <b>{current.certificate_no ? `Certificate ${current.certificate_no}` : `Version ${current.version}`}</b>
                <div className="meta">Version {current.version}, {kb(current.size_bytes)}, added {fmtTime(current.uploaded_at)} by {personName(me, current.uploaded_by, current.uploaded_by_name)}{current.laboratory ? `, ${current.laboratory}` : ""}</div>
                <div className="meta mono" title={`SHA-256 ${current.sha256}`}>SHA-256 {current.sha256.slice(0, 20)}…</div>
              </div>
            </div>
            <div className="btns">
              <CertButtons id={current.id} />
            </div>
          </>
        ) : (
          <>
            <p className="hint" style={{ margin: 0 }}>
              No certificate file is stored yet.{write ? "" : " Technicians and quality engineers upload certificate files."}
            </p>
          </>
        )}
        {pending && (
          <div className="appr">
            <div className="ah"><b>Version {pending.version} is waiting for approval</b><span className={`pill ${certState(pending)[1]}`}>{certState(pending)[0]}</span></div>
            <div className="meta">{kb(pending.size_bytes)}, sent {fmtTime(pending.uploaded_at)} by {personName(me, pending.uploaded_by, pending.uploaded_by_name)}</div>
            {pending.replace_reason && <div className="meta">Reason: {pending.replace_reason}</div>}
            <Decision
              certId={pending.id} version={pending.version} tag={i.tag}
              ready={["clean", "not_scanned"].includes(pending.scan_status)}
              allowed={can.decide(me, i.site_id, pending.uploaded_by)}
              mine={pending.uploaded_by === me.sub}
              isQuality={me.roles.includes("quality")}
              currentVersion={current?.version ?? null}
            />
          </div>
        )}
        {certificates.filter((c) => c.arrived && c.id !== current?.id && c.id !== pending?.id).length > 0 && (
          <details className="older">
            <summary>Earlier versions</summary>
            {certificates.filter((c) => c.arrived && c.id !== current?.id && c.id !== pending?.id).map((c) => (
              <div key={c.id} className="vrow">
                <b>Version {c.version}</b><span>{kb(c.size_bytes)}</span>{c.certificate_no && <span className="mono">{c.certificate_no}</span>}
                <span className={`pill ${certState(c)[1]}`}>{certState(c)[0]}</span>
                {c.reject_reason && <span>Rejected by {personName(me, c.rejected_by, c.rejected_by_name)}: {c.reject_reason}</span>}
                <span style={{ flexBasis: "100%", height: 0 }} />
                {["clean", "not_scanned"].includes(c.scan_status) && <CertButtons id={c.id} small />}
              </div>
            ))}
          </details>
        )}
      </div>

      {i.review && (
        <div className="box appr oot">
          <div className="ah"><b>Out-of-tolerance review</b><span className="pill p-exp">Open</span></div>
          <div className="meta">
            Recorded {fmtTime(i.review.recordedAt)} by {personName(me, i.review.recordedBy, i.review.recordedByName)}: {RESULT[i.review.result] ?? i.review.result}.
            {" "}Assess the effect on readings taken since {val(i.review.changes.find((c) => c.field === "last_calibrated")?.from)} (ISO 9001 7.1.5.2).
          </div>
          {can.review(me, i.site_id, i.review.recordedBy) ? <ReviewButton instrumentId={i.id} tag={i.tag} />
            : <p className="hint">{i.review.recordedBy === me.sub ? `You recorded this calibration, so ${me.roles.includes("quality") ? "another" : "a"} quality engineer reviews it.` : "A quality engineer reviews it."}</p>}
        </div>
      )}

      <div className="box">
        <h3>History<span className="hint">{pl(events.length, "entry", "entries")}</span></h3>
        <ol className="tl">
          {events.slice(0, 3).map((e) => <Event key={e.id} e={e} me={me} />)}
        </ol>
        {events.length > 3 && (
          <ShowAll label={`Show all ${events.length} entries`} title={`History of ${i.tag}`} sub="Every change to this instrument, newest first, with who made it and the old value.">
            <ol className="tl">{events.map((e) => <Event key={e.id} e={e} me={me} />)}</ol>
          </ShowAll>
        )}
      </div>
    </>
  );
}

function Event({ e, me }: { e: HistoryEvent; me: Me }) {
  const [title, colour] = KIND[e.kind] ?? [e.kind, "#746f5e"];
  const changes = (e.changes ?? []).filter((c: Change) => c.field in FIELD);
  return (
    <li className="ev" style={{ "--c": colour } as React.CSSProperties}>
      <div className="evh"><b>{title}{e.certificate_version ? `, version ${e.certificate_version}` : ""}</b><time dateTime={e.occurred_at}>{fmtTime(e.occurred_at)}</time></div>
      <div className="by">{e.kind === "import" ? "from the register export" : `by ${personName(me, e.actor, e.actor_name)}`}</div>
      {e.result && <div className="note">{RESULT[e.result] ?? e.result}</div>}
      {(e.result === "adjusted" || e.result === "fail") && <div className="warn">Assess the effect on earlier readings (ISO 9001 7.1.5.2).</div>}
      {e.note && <div className="note">{e.note}</div>}
      {changes.length > 0 && (
        <ul className="chg">
          {changes.map((c, n) => (
            <li key={n}><span className="f">{FIELD[c.field]}:</span> {c.from !== undefined && c.from !== null && c.from !== "" && <><s>{show(c.field, c.from)}</s> → </>}{show(c.field, c.to)}</li>
          ))}
        </ul>
      )}
    </li>
  );
}
