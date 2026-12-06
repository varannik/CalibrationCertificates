import * as cedar from "@cedar-policy/cedar-wasm/nodejs";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";

export const DIR = __dirname;
export const schema = JSON.parse(readFileSync(path.join(DIR, "schema.json"), "utf8"));

/** One policy per file, keyed by file name: the same split the API stack uses for Verified Permissions. */
export function policies(): Record<string, string> {
  const dir = path.join(DIR, "policies");
  return Object.fromEntries(
    readdirSync(dir)
      .filter((f) => f.endsWith(".cedar"))
      .sort()
      .map((f) => [f, readFileSync(path.join(dir, f), "utf8")]),
  );
}

export { cedar };
