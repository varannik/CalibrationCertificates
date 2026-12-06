import {
  BeginTransactionCommand,
  CommitTransactionCommand,
  ExecuteStatementCommand,
  RDSDataClient,
  RollbackTransactionCommand,
  type SqlParameter,
} from "@aws-sdk/client-rds-data";

/**
 * Aurora through the Data API: no connection pool, no VPC for the functions, IAM controls who may call it.
 * Values are always sent as parameters; casts are written in SQL, e.g. `cast(:id as uuid)`.
 */
export type Value = string | number | boolean | null | undefined | Date | object;
export type Params = Record<string, Value>;
export type Row = Record<string, unknown>;

const client = new RDSDataClient({});

function env(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`${name} is not set`);
  return v;
}

function toParameter(name: string, value: Value): SqlParameter {
  if (value === null || value === undefined) return { name, value: { isNull: true } };
  if (typeof value === "string") return { name, value: { stringValue: value } };
  if (typeof value === "boolean") return { name, value: { booleanValue: value } };
  if (typeof value === "number") return Number.isInteger(value) ? { name, value: { longValue: value } } : { name, value: { doubleValue: value } };
  if (value instanceof Date) return { name, value: { stringValue: value.toISOString() } };
  return { name, value: { stringValue: JSON.stringify(value) } }; // pair with cast(:x as jsonb)
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** dev and test pause at 0 ACU; the first call after a pause gets DatabaseResumingException for ~15 seconds. */
async function withResume<T>(fn: () => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await fn();
    } catch (err) {
      const name = (err as { name?: string }).name;
      if (name !== "DatabaseResumingException" || attempt >= 8) throw err;
      await sleep(Math.min(2000 * 2 ** attempt, 10000));
    }
  }
}

export interface Db {
  query<T extends Row = Row>(sql: string, params?: Params): Promise<T[]>;
  one<T extends Row = Row>(sql: string, params?: Params): Promise<T | undefined>;
  exec(sql: string, params?: Params): Promise<number>;
}

function connection(secretArn: string, transactionId?: string): Db {
  const resourceArn = env("DB_CLUSTER_ARN");
  const database = env("DB_NAME");
  const run = (sql: string, params: Params = {}, records = true) =>
    withResume(() =>
      client.send(
        new ExecuteStatementCommand({
          resourceArn,
          secretArn,
          database,
          transactionId,
          sql,
          parameters: Object.entries(params).map(([k, v]) => toParameter(k, v)),
          formatRecordsAs: records ? "JSON" : "NONE",
        }),
      ),
    );
  return {
    async query<T extends Row>(sql: string, params?: Params) {
      const res = await run(sql, params);
      return (res.formattedRecords ? JSON.parse(res.formattedRecords) : []) as T[];
    },
    async one<T extends Row>(sql: string, params?: Params) {
      const rows = await this.query<T>(sql, params);
      return rows[0];
    },
    async exec(sql: string, params?: Params) {
      const res = await run(sql, params, false);
      return res.numberOfRecordsUpdated ?? 0;
    },
  };
}

/** Run `fn` in one transaction. With `sites`, row-level security limits every statement to those sites. */
export async function transaction<T>(fn: (db: Db) => Promise<T>, opts: { sites?: string[]; secretArn?: string } = {}): Promise<T> {
  const secretArn = opts.secretArn ?? env("DB_SECRET_ARN");
  const resourceArn = env("DB_CLUSTER_ARN");
  const { transactionId } = await withResume(() =>
    client.send(new BeginTransactionCommand({ resourceArn, secretArn, database: env("DB_NAME") })),
  );
  const db = connection(secretArn, transactionId);
  try {
    if (opts.sites) await db.query("select set_config('app.sites', :sites, true)", { sites: opts.sites.join(",") });
    const result = await fn(db);
    await client.send(new CommitTransactionCommand({ resourceArn, secretArn, transactionId }));
    return result;
  } catch (err) {
    await client.send(new RollbackTransactionCommand({ resourceArn, secretArn, transactionId })).catch(() => undefined);
    throw err;
  }
}

/** Statements outside a transaction, e.g. for migrations that manage their own. */
export function direct(secretArn: string): Db {
  return connection(secretArn);
}
