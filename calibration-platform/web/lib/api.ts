import { fetchAuthSession } from "aws-amplify/auth/server";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { amplify } from "./amplify";

/** Local development with sample data and no AWS (make web-demo). The production build drops this branch. */
export const FIXTURES = process.env.NODE_ENV === "development" && process.env.CALIB_FIXTURES === "1";

/** The signed-in person's access token, or null when there is no valid session. */
export async function accessToken(): Promise<string | null> {
  if (FIXTURES) return "fixtures";
  await io(); // request time only: Amplify reads the clock to check the token, which a prerender must not do
  const { runWithAmplifyServerContext } = amplify();
  return runWithAmplifyServerContext({
    nextServerContext: { cookies },
    operation: async (ctx) => {
      try {
        const session = await fetchAuthSession(ctx);
        return session.tokens?.accessToken?.toString() ?? null;
      } catch {
        return null;
      }
    },
  });
}

/** An API refusal with the message the API gave, ready to show to the person. */
export class ApiError extends Error {
  /** `code` names a refusal the page reacts to, such as recent_sign_in (log in again first). */
  constructor(readonly status: number, message: string, readonly code?: string) {
    super(message);
    this.name = "ApiError";
  }
}

async function send(path: string, init: RequestInit): Promise<Response> {
  // written out in full so the production build sees a constant false and leaves the sample data out
  if (process.env.NODE_ENV === "development" && process.env.CALIB_FIXTURES === "1") {
    const { fixtureApi } = await import("./fixtures");
    return fixtureApi(path, init);
  }
  const token = await accessToken();
  if (!token) throw new ApiError(401, "Your session has ended. Sign in again.");
  const base = process.env.API_URL!.replace(/\/$/, "");
  return fetch(`${base}${path}`, {
    ...init,
    headers: { ...init.headers, authorization: `Bearer ${token}`, "content-type": "application/json" },
    cache: "no-store",
  });
}

async function fail(res: Response, path: string): Promise<never> {
  let message = `The request failed (${res.status}).`;
  let code: string | undefined;
  try {
    const body = (await res.json()) as { message?: string; code?: string };
    if (body?.message) message = body.message;
    if (typeof body?.code === "string") code = body.code;
  } catch { /* not JSON */ }
  if (res.status === 403 && message.startsWith("Not allowed")) message = "Your role does not allow this.";
  // the route belongs in the server log, not in what the person reads
  if (res.status >= 500) console.error("API call failed", { status: res.status, path, message });
  throw new ApiError(res.status, message, code);
}

/** Calls the calibration API from the server with the person's token (the Next.js app is the backend for the browser). */
export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await send(path, init);
  if (!res.ok) await fail(res, path);
  return (await res.json()) as T;
}

/** The same call for a text response such as the CSV export. */
export async function apiText(path: string): Promise<{ body: string; type: string; disposition: string | null }> {
  const res = await send(path, {});
  if (!res.ok) await fail(res, path);
  return { body: await res.text(), type: res.headers.get("content-type") ?? "text/plain", disposition: res.headers.get("content-disposition") };
}
