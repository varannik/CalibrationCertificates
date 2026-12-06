import { CreateDBClusterSnapshotCommand, DescribeDBClusterSnapshotsCommand, RDSClient } from "@aws-sdk/client-rds";
import { GetSecretValueCommand, SecretsManagerClient } from "@aws-sdk/client-secrets-manager";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { direct, transaction } from "../shared/db";
import { logger } from "../shared/logger";

const rds = new RDSClient({});
const secrets = new SecretsManagerClient({});
const DIR = path.join(__dirname, "migrations"); // db/migrations, copied next to the bundle at synth time
const FILE = /^V(\d{3,})__[a-z0-9_]+\.sql$/;

interface Migration {
  version: string;
  file: string;
  checksum: string;
  statements: string[];
}

/** Files are applied in order, each in one transaction. Statements are separated by a line "-- statement-break". */
export function loadMigrations(dir = DIR): Migration[] {
  return readdirSync(dir)
    .filter((f) => FILE.test(f))
    .sort()
    .map((file) => {
      const sql = readFileSync(path.join(dir, file), "utf8");
      return {
        version: file.split("__")[0],
        file,
        checksum: createHash("sha256").update(sql).digest("hex"),
        statements: sql.split(/^--\s*statement-break\s*$/m).map((s) => s.trim()).filter((s) => s && !/^(--[^\n]*\n?)+$/.test(s)),
      };
    });
}

const env = (n: string) => {
  const v = process.env[n];
  if (!v) throw new Error(`${n} is not set`);
  return v;
};

/** The application login: created once, then its password follows the rotated secret. */
async function ensureAppRole(adminSecret: string) {
  const { SecretString } = await secrets.send(new GetSecretValueCommand({ SecretId: env("DB_APP_SECRET_ARN") }));
  const { username, password } = JSON.parse(SecretString ?? "{}") as { username: string; password: string };
  if (username !== "app_rw" || !password) throw new Error("App secret must hold username app_rw and a password");
  await transaction(
    async (db) => {
      await db.query("select set_config('calib.app_pw', :pw, true)", { pw: password });
      await db.exec(`do $$ begin
        if not exists (select from pg_roles where rolname = 'app_rw') then
          execute format('create role app_rw login password %L', current_setting('calib.app_pw'));
        else
          execute format('alter role app_rw password %L', current_setting('calib.app_pw'));
        end if;
      end $$`);
    },
    { secretArn: adminSecret },
  );
}

async function snapshot(): Promise<string> {
  const cluster = env("DB_CLUSTER_ID");
  const id = `${cluster}-pre-migrate-${new Date().toISOString().replace(/[^0-9]/g, "").slice(0, 12)}`;
  await rds.send(new CreateDBClusterSnapshotCommand({ DBClusterIdentifier: cluster, DBClusterSnapshotIdentifier: id }));
  for (let i = 0; i < 70; i++) {
    const out = await rds.send(new DescribeDBClusterSnapshotsCommand({ DBClusterSnapshotIdentifier: id }));
    if (out.DBClusterSnapshots?.[0]?.Status === "available") return id;
    await new Promise((r) => setTimeout(r, 10_000));
  }
  throw new Error(`Snapshot ${id} did not become available in time`);
}

export const handler = async (event: { action?: "up" | "status" } = {}) => {
  const action = event.action ?? "up"; // the CDK trigger invokes without an action
  const adminSecret = env("DB_ADMIN_SECRET_ARN");
  const admin = direct(adminSecret);

  await admin.exec(`create table if not exists schema_migrations (
    version text primary key, file text not null, checksum char(64) not null, applied_at timestamptz not null default now())`);
  await ensureAppRole(adminSecret);

  const migrations = loadMigrations();
  const applied = new Map(
    (await admin.query<{ version: string; checksum: string }>("select version, checksum from schema_migrations")).map((r) => [r.version, r.checksum]),
  );
  for (const m of migrations) {
    const seen = applied.get(m.version);
    if (seen && seen !== m.checksum) throw new Error(`${m.file} changed after it was applied; add a new migration instead`);
  }
  const pending = migrations.filter((m) => !applied.has(m.version));
  if (action === "status") return { ok: true, applied: [...applied.keys()].sort(), pending: pending.map((m) => m.file) };
  if (pending.length === 0) return { ok: true, applied: [], pending: [] };

  let snapshotId: string | undefined;
  if (process.env.SNAPSHOT_BEFORE_MIGRATE === "true" && applied.size > 0) snapshotId = await snapshot();

  for (const m of pending) {
    await transaction(
      async (db) => {
        for (const sql of m.statements) await db.exec(sql);
        await db.exec("insert into schema_migrations (version, file, checksum) values (:v, :f, :c)", { v: m.version, f: m.file, c: m.checksum });
      },
      { secretArn: adminSecret },
    );
    logger.info("Migration applied", { file: m.file });
  }
  return { ok: true, applied: pending.map((m) => m.file), pending: [], snapshotId };
};
