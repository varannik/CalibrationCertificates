"use server";

import { refresh } from "next/cache";
import { cookies } from "next/headers";
import { api, ApiError } from "@/lib/api";
import type { Activity } from "@/lib/calib";
import { getMe, SITE_COOKIE } from "@/lib/data";

/**
 * Server Actions: the browser's only way to change anything. Each forwards to the API with the person's own token,
 * where Verified Permissions decides; nothing here grants access. After a change, refresh() re-renders the dashboard.
 */
export type Result<T = undefined> = { ok: true; data: T } | { ok: false; error: string };

async function run<T>(fn: () => Promise<T>, after = true): Promise<Result<T>> {
  try {
    const data = await fn();
    if (after) refresh();
    return { ok: true, data };
  } catch (err) {
    if (err instanceof ApiError) return { ok: false, error: err.message };
    console.error(err);
    return { ok: false, error: "That did not go through. Check your connection and try again." };
  }
}

const post = <T>(path: string, body: unknown, method = "POST") => api<T>(path, { method, body: JSON.stringify(body) });
const ID = /^[0-9a-f-]{36}$/i;
const SITE = /^[a-z0-9-]{1,40}$/;
const checkId = (id: string) => { if (!ID.test(id)) throw new ApiError(400, "Unknown record."); return id; };
const checkSite = (site: string) => { if (!SITE.test(site)) throw new ApiError(400, "Unknown site."); return site; };

/** Choose which site the dashboard shows: one of the person's sites, or all of them. */
export async function chooseSite(site: string): Promise<Result> {
  return run(async () => {
    const me = await getMe();
    if (site !== "all" && !me.sites.includes(site)) throw new ApiError(403, "You do not have access to that site.");
    (await cookies()).set(SITE_COOKIE, site, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 365, secure: process.env.NODE_ENV === "production" });
    return undefined;
  }, false);
}

export async function setAuditDate(site: string, auditOn: string, kind: string) {
  return run(() => post(`/v1/sites/${checkSite(site)}/audit`, { auditOn, kind }, "PUT"));
}

export async function recordCalibration(instrumentId: string, v: { calibratedOn: string; result: string; note: string }) {
  return run(() => post<{ due_on: string; reviewOpen: boolean }>(`/v1/instruments/${checkId(instrumentId)}/calibrations`, { ...v, note: v.note || undefined }));
}

/** Every change to the sites' registers, newest first, for the overview's Show all activity. */
export async function siteActivity(sites: string[]) {
  return run(() => Promise.all(sites.map(checkSite).map((site) =>
    api<Activity>(`/v1/sites/${site}/activity?limit=500`).then((a) => ({ site, ...a })))), false);
}

export async function editDetails(instrumentId: string, v: Record<string, string | number | number[] | null>) {
  return run(() => post(`/v1/instruments/${checkId(instrumentId)}`, v, "PATCH"));
}

export interface NewInstrumentForm {
  site: string; area: string; location: [number, number, number]; tag: string; type: string; class: string; intervalMonths: number;
  description: string; make: string; rangeText: string; units: string; serial: string; lastCalibrated: string;
}

/** Adds an instrument to an existing site, in one of its areas on the plant model and pinned where it sits. */
export async function addInstrument(v: NewInstrumentForm) {
  return run(() => post<{ id: string; tag: string }>("/v1/instruments", { ...v, site: checkSite(v.site) }));
}

export interface UploadTicket { certificateId: string; upload: { method: "PUT"; url: string; headers: Record<string, string> } }

/** Step 1 of an upload: a pending version and a five-minute link the browser PUTs the PDF to, checked against its SHA-256. */
export async function startUpload(instrumentId: string, v: { sha256: string; sizeBytes: number; certificateNo: string; laboratory: string; calibratedOn: string; replaceReason: string }) {
  return run(() => post<UploadTicket>(`/v1/instruments/${checkId(instrumentId)}/certificates`, {
    sha256: v.sha256, sizeBytes: v.sizeBytes, certificateNo: v.certificateNo || undefined, laboratory: v.laboratory || undefined,
    calibratedOn: v.calibratedOn || undefined, replaceReason: v.replaceReason || undefined,
  }), false);
}

/** Step 2: the file has arrived; the API records its S3 version and makes it current or sends it for approval. */
export async function finishUpload(certificateId: string) {
  return run(() => post<{ status: string }>(`/v1/certificates/${checkId(certificateId)}/uploaded`, {}));
}

export async function approveCertificate(certificateId: string) {
  return run(() => post(`/v1/certificates/${checkId(certificateId)}/approve`, {}));
}

export async function rejectCertificate(certificateId: string, reason: string) {
  return run(() => post(`/v1/certificates/${checkId(certificateId)}/reject`, { reason }));
}

export async function closeReview(instrumentId: string, effect: string, note: string) {
  return run(() => post(`/v1/instruments/${checkId(instrumentId)}/review`, { effect, note }));
}

/** A five-minute link to one certificate version, to view in the browser or to download. */
export async function certificateLink(certificateId: string, inline: boolean) {
  return run(() => api<{ url: string }>(`/v1/certificates/${checkId(certificateId)}/download${inline ? "?inline=1" : ""}`), false);
}

/** Ask the advisor: the API calls Claude in London with read-only tools over the site's register. */
/** Ask about one site's register, or several together (the advisor with All sites chosen). */
export async function askAdvisor(sites: string[], messages: { role: "user" | "assistant"; content: string }[]) {
  const turns = messages.slice(-20).map((m) => ({ role: m.role, content: String(m.content).slice(0, 3900) }));
  const list = sites.slice(0, 10).map(checkSite);
  return run(() => list.length === 1
    ? post<{ answer: string }>(`/v1/sites/${list[0]}/ask`, { messages: turns })
    : post<{ answer: string }>("/v1/ask", { sites: list, messages: turns }), false);
}
