import type { APIGatewayProxyStructuredResultV2 } from "aws-lambda";

export class HttpError extends Error {
  /** `code` lets the web app react to a refusal, such as recent_sign_in, without reading the message. */
  constructor(readonly status: number, message: string, readonly code?: string) {
    super(message);
  }
}

export const badRequest = (msg: string) => new HttpError(400, msg);
export const notFound = (what = "Not found") => new HttpError(404, what);
export const conflict = (msg: string) => new HttpError(409, msg);

export function json(status: number, body: unknown): APIGatewayProxyStructuredResultV2 {
  return {
    statusCode: status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
    body: JSON.stringify(body),
  };
}

export function text(status: number, body: string, contentType: string, filename?: string): APIGatewayProxyStructuredResultV2 {
  return {
    statusCode: status,
    headers: {
      "content-type": contentType,
      "cache-control": "no-store",
      ...(filename ? { "content-disposition": `attachment; filename="${filename}"` } : {}),
    },
    body,
  };
}

export function parseBody<T>(raw: string | undefined, isBase64?: boolean): T {
  if (!raw) throw badRequest("A JSON body is required");
  try {
    return JSON.parse(isBase64 ? Buffer.from(raw, "base64").toString("utf8") : raw) as T;
  } catch {
    throw badRequest("The body is not valid JSON");
  }
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;
export function isoDate(v: unknown, field: string): string {
  if (typeof v !== "string" || !DATE.test(v) || Number.isNaN(Date.parse(v))) throw badRequest(`${field} must be a date like 2027-03-14`);
  return v;
}

export function requiredString(v: unknown, field: string, max = 500): string {
  if (typeof v !== "string" || !v.trim()) throw badRequest(`${field} is required`);
  if (v.length > max) throw badRequest(`${field} is longer than ${max} characters`);
  return v.trim();
}

export function optionalString(v: unknown, field: string, max = 500): string | null {
  if (v === undefined || v === null || v === "") return null;
  return requiredString(v, field, max);
}
