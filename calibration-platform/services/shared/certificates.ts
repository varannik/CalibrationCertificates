import type { Db } from "./db";

export interface CertificateRow extends Record<string, unknown> {
  id: string;
  instrument_id: string;
  site_id: string;
  tag: string;
  version: number;
  status: "pending" | "current" | "superseded" | "rejected";
  scan_status: "pending" | "clean" | "infected" | "not_scanned" | "failed";
  s3_key: string;
  s3_version_id: string | null;
  uploaded_by: string;
}

export async function getCertificate(db: Db, id: string): Promise<CertificateRow | undefined> {
  return db.one<CertificateRow>(
    `select cv.id, cv.instrument_id, i.site_id, i.tag, cv.version, cv.status, cv.scan_status, cv.s3_key, cv.s3_version_id, cv.uploaded_by
       from certificate_version cv join instrument i on i.id = cv.instrument_id
      where cv.id = cast(:id as uuid)`,
    { id },
  );
}

/** Appends to the history and returns the new event's id. */
export async function logEvent(
  db: Db,
  e: { instrumentId: string; kind: string; actor: string; changes?: object[]; certificateId?: string | null; result?: string | null; note?: string | null },
): Promise<number> {
  const row = await db.one<{ id: number }>(
    `insert into calibration_event (instrument_id, kind, actor, changes, certificate_id, result, note)
     values (cast(:instrument as uuid), :kind, :actor, cast(:changes as jsonb), cast(:cert as uuid), :result, :note)
     returning id`,
    { instrument: e.instrumentId, kind: e.kind, actor: e.actor, changes: e.changes ?? [], cert: e.certificateId ?? null, result: e.result ?? null, note: e.note ?? null },
  );
  return Number(row!.id);
}

/**
 * After a clean scan (or upload, when scanning is off): the first certificate of an instrument becomes current at once;
 * a replacement waits for a quality engineer who did not upload it.
 */
export async function promoteAfterScan(db: Db, cert: CertificateRow, actor: string): Promise<"current" | "awaiting-approval"> {
  const current = await db.one(
    "select id from certificate_version where instrument_id = cast(:i as uuid) and status = 'current'",
    { i: cert.instrument_id },
  );
  if (current) {
    await logEvent(db, { instrumentId: cert.instrument_id, kind: "certificate", actor, certificateId: cert.id, note: `Version ${cert.version} uploaded; replacement awaits approval` });
    return "awaiting-approval";
  }
  await db.exec("update certificate_version set status = 'current' where id = cast(:id as uuid)", { id: cert.id });
  await logEvent(db, { instrumentId: cert.instrument_id, kind: "certificate", actor, certificateId: cert.id, note: `Version ${cert.version} is the current certificate` });
  return "current";
}

/** Approve a replacement: the old version is kept as superseded, never deleted. */
export async function approveReplacement(db: Db, cert: CertificateRow, approver: string): Promise<void> {
  await db.exec(
    "update certificate_version set status = 'superseded' where instrument_id = cast(:i as uuid) and status = 'current'",
    { i: cert.instrument_id },
  );
  await db.exec(
    "update certificate_version set status = 'current', approved_by = :by, approved_at = now() where id = cast(:id as uuid)",
    { id: cert.id, by: approver },
  );
  await logEvent(db, {
    instrumentId: cert.instrument_id,
    kind: "approval",
    actor: approver,
    certificateId: cert.id,
    changes: [{ field: "current_certificate", to: `v${cert.version}` }],
  });
}
