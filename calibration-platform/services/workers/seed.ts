import { GetObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { logEvent } from "../shared/certificates";
import { parseCsv } from "../shared/csv";
import { transaction, type Db } from "../shared/db";
import { logger } from "../shared/logger";
import { allSites } from "../shared/sites";

const s3 = new S3Client({});

/** Columns of db/seed/register.csv, in database terms. */
const FIELDS = ["unit", "area", "type", "description", "make", "range_text", "units", "serial", "class", "interval_months", "last_calibrated", "due_on"] as const;
type Field = (typeof FIELDS)[number];
type Instrument = Record<Field, string | number | null> & { tag: string };

const CLASSES = new Set(["S1", "S2", "M", "Q", "A", "P", "I"]);
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export function toInstrument(row: Record<string, string>, line: number): Instrument {
  const blank = (v: string | undefined) => (v === undefined || v === "" || v === "--" ? null : v);
  const tag = blank(row.tag);
  if (!tag) throw new Error(`Line ${line}: tag is required`);
  const interval = Number(row.interval_months);
  if (!Number.isInteger(interval) || interval < 1 || interval > 60) throw new Error(`Line ${line} (${tag}): interval_months must be 1 to 60`);
  const cls = blank(row.class) ?? "P";
  if (!CLASSES.has(cls)) throw new Error(`Line ${line} (${tag}): unknown class ${cls}`);
  for (const f of ["last_calibrated", "due_on"] as const) {
    const v = blank(row[f]);
    if (v && !DATE.test(v)) throw new Error(`Line ${line} (${tag}): ${f} must be YYYY-MM-DD`);
  }
  if (!blank(row.unit) || !blank(row.type)) throw new Error(`Line ${line} (${tag}): unit and type are required`);
  return {
    tag,
    unit: blank(row.unit),
    area: blank(row.area),
    type: blank(row.type),
    description: blank(row.description),
    make: blank(row.make),
    range_text: blank(row.range),
    units: blank(row.units),
    serial: blank(row.serial),
    class: cls,
    interval_months: interval,
    last_calibrated: blank(row.last_calibrated),
    due_on: blank(row.due_on),
  };
}

async function upsert(db: Db, site: string, item: Instrument, actor: string): Promise<"created" | "updated" | "unchanged"> {
  const existing = await db.one<Record<string, unknown>>(
    `select id, unit, area, type, description, make, range_text, units, serial, class, interval_months,
            to_char(last_calibrated, 'YYYY-MM-DD') as last_calibrated, to_char(due_on, 'YYYY-MM-DD') as due_on
       from instrument where site_id = :site and tag = :tag`,
    { site, tag: item.tag },
  );
  const values = { site, ...item };
  if (!existing) {
    const row = await db.one<{ id: string }>(
      `insert into instrument (site_id, tag, unit, area, type, description, make, range_text, units, serial, class, interval_months, last_calibrated, due_on)
       values (:site, :tag, :unit, :area, :type, :description, :make, :range_text, :units, :serial, :class, :interval_months,
               cast(:last_calibrated as date), cast(:due_on as date))
       returning id`,
      values,
    );
    await logEvent(db, { instrumentId: row!.id, kind: "import", actor, note: "Created from the register import" });
    return "created";
  }
  const changes = FIELDS.filter((f) => String(existing[f] ?? "") !== String(item[f] ?? "")).map((f) => ({ field: f, from: existing[f] ?? null, to: item[f] }));
  if (changes.length === 0) return "unchanged";
  await db.exec(
    `update instrument set unit = :unit, area = :area, type = :type, description = :description, make = :make,
            range_text = :range_text, units = :units, serial = :serial, class = :class, interval_months = :interval_months,
            last_calibrated = cast(:last_calibrated as date), due_on = cast(:due_on as date),
            row_version = row_version + 1, updated_at = now()
      where site_id = :site and tag = :tag`,
    values,
  );
  await logEvent(db, { instrumentId: String(existing.id), kind: "import", actor, changes });
  return "updated";
}

/** Loads a register CSV from the operations bucket: an upsert on (site, tag), with every change written to history. */
export const handler = async (event: { key: string; site: string }) => {
  if (!allSites().includes(event.site)) throw new Error(`Unknown site ${event.site}`);
  if (!event.key?.startsWith("seed/")) throw new Error("key must be under seed/");

  const obj = await s3.send(new GetObjectCommand({ Bucket: process.env.OPS_BUCKET, Key: event.key }));
  const rows = parseCsv(await obj.Body!.transformToString("utf8"));
  const items = rows.map((r, i) => toInstrument(r, i + 2));
  const actor = `seed:${event.key}`;

  const counts = await transaction(
    async (db) => {
      const result = { created: 0, updated: 0, unchanged: 0 };
      for (const item of items) result[await upsert(db, event.site, item, actor)]++;
      return result;
    },
    { secretArn: process.env.DB_ADMIN_SECRET_ARN },
  );
  logger.info("Seed loaded", { site: event.site, key: event.key, ...counts });
  return { ok: true, site: event.site, rows: items.length, ...counts };
};
