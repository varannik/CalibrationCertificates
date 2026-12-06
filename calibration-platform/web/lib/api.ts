import { fetchAuthSession } from "aws-amplify/auth/server";
import { cookies } from "next/headers";
import { amplify } from "./amplify";

/** The signed-in person's access token, or null when there is no valid session. */
export async function accessToken(): Promise<string | null> {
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

/** Calls the calibration API from the server with the person's token (the Next.js app is the backend for the browser). */
export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = await accessToken();
  if (!token) throw new Error("Not signed in");
  const base = process.env.API_URL!.replace(/\/$/, "");
  const res = await fetch(`${base}${path}`, {
    ...init,
    headers: { ...init.headers, authorization: `Bearer ${token}`, "content-type": "application/json" },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`API ${res.status} on ${path}`);
  return (await res.json()) as T;
}
