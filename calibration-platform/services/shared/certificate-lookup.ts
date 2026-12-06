import type { CertificateRow } from "./certificates";
import type { Db } from "./db";

export async function getCertificateByKey(db: Db, key: string): Promise<CertificateRow | undefined> {
  return db.one<CertificateRow>(
    `select cv.id, cv.instrument_id, i.site_id, i.tag, cv.version, cv.status, cv.scan_status, cv.s3_key, cv.s3_version_id, cv.uploaded_by
       from certificate_version cv join instrument i on i.id = cv.instrument_id
      where cv.s3_key = :key`,
    { key },
  );
}
