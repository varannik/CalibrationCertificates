import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { parseCsv } from "../shared/csv";
import { loadMigrations } from "../workers/migrate";
import { toInstrument } from "../workers/seed";

const ROOT = path.resolve(__dirname, "../..");

describe("db/seed/register.csv", () => {
  const rows = parseCsv(readFileSync(path.join(ROOT, "db/seed/register.csv"), "utf8"));

  it("has the 126 Holcim instruments, each valid for the loader", () => {
    assert.equal(rows.length, 126);
    const items = rows.map((r, i) => toInstrument(r, i + 2));
    assert.equal(new Set(items.map((i) => i.tag)).size, 126, "tags are unique");
  });

  it("rejects a row without an interval", () => {
    assert.throws(() => toInstrument({ ...rows[0], interval_months: "" }, 2), /interval_months/);
  });
});

describe("db/migrations", () => {
  const migrations = loadMigrations(path.join(ROOT, "db/migrations"));

  it("are numbered in order with no gaps", () => {
    assert.deepEqual(migrations.map((m) => m.version), migrations.map((_, i) => `V${String(i + 1).padStart(3, "0")}`));
  });

  it("split into non-empty statements", () => {
    for (const m of migrations) {
      assert.ok(m.statements.length > 0, m.file);
      for (const s of m.statements) assert.ok(/\S/.test(s.replace(/--[^\n]*/g, "")), `${m.file} has an empty statement`);
    }
  });
});
