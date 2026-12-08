"use server";

import { refresh } from "next/cache";
import { api, ApiError } from "@/lib/api";
import type { Person, Role } from "@/lib/calib";

/**
 * The People page's Server Actions. Each forwards to the API with the super admin's own token; the API checks the
 * Cedar policies (12 and 13) and Cognito does the work. Nothing here decides who may do what.
 */
export type PeopleResult<T = undefined> = { ok: true; data: T } | { ok: false; error: string; code?: string };

async function run<T>(fn: () => Promise<T>): Promise<PeopleResult<T>> {
  try {
    const data = await fn();
    refresh();
    return { ok: true, data };
  } catch (err) {
    if (err instanceof ApiError) return { ok: false, error: err.message, ...(err.code ? { code: err.code } : {}) };
    console.error(err);
    return { ok: false, error: "That did not go through. Check your connection and try again." };
  }
}

const ID = /^[\w.@+-]{1,128}$/;
const checkId = (id: string) => { if (!ID.test(id)) throw new ApiError(400, "Unknown person."); return encodeURIComponent(id); };
const send = <T>(path: string, body: unknown, method = "POST") => api<T>(path, { method, body: JSON.stringify(body) });

export interface Access { role: Role; sites: "all" | string[] }
export type Delivery = "email" | "manual";
export interface Handover { person: Person; password?: string; emailFrom: string; note?: string }

export async function invitePerson(v: Access & { email: string; name: string; delivery: Delivery }) {
  return run(() => send<Handover>("/v1/people", { email: v.email, name: v.name || undefined, role: v.role, sites: v.sites, delivery: v.delivery }));
}

export async function changeAccess(id: string, v: Access & { signOut: boolean }) {
  return run(() => send<{ person: Person }>(`/v1/people/${checkId(id)}/access`, v, "PUT"));
}

export async function newPassword(id: string, delivery: Delivery) {
  return run(() => send<Handover>(`/v1/people/${checkId(id)}/password`, { delivery }));
}

/** A lost authenticator: a fresh account with the same email, role and sites (Cognito can't clear one in place). */
export async function resetAuthenticator(id: string, delivery: Delivery) {
  return run(() => send<Handover>(`/v1/people/${checkId(id)}/authenticator`, { delivery }));
}

export async function signOutPerson(id: string) {
  return run(() => send<{ person: Person }>(`/v1/people/${checkId(id)}/sign-out`, {}));
}

export async function disablePerson(id: string) {
  return run(() => send<{ person: Person }>(`/v1/people/${checkId(id)}/disable`, {}));
}

export async function enablePerson(id: string) {
  return run(() => send<{ person: Person }>(`/v1/people/${checkId(id)}/enable`, {}));
}

export async function deletePerson(id: string, confirm: string) {
  return run(() => send<{ deleted: true }>(`/v1/people/${checkId(id)}/delete`, { confirm }));
}
