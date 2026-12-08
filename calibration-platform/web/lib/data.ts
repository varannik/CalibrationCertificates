import { io } from "next/cache";
import { cookies } from "next/headers";
import { cache } from "react";
import { api } from "./api";
import { todayIso, type AccessEvent, type Activity, type Briefing, type Instrument, type InstrumentDetail, type Me, type People, type SiteRecord } from "./calib";

/**
 * Server-side reads for the dashboard. Each runs once per request (React cache), so the sidebar and the page share
 * one API call. Everything here reads the session cookie, so callers render inside <Suspense>.
 */
export const SITE_COOKIE = "calib.site";

/** Today in Gulf time, read at request time (Cache Components keeps clock reads out of the prerendered shell). */
export async function today(): Promise<string> {
  await io();
  return todayIso();
}

export const getMe = cache(() => api<Me>("/v1/me"));
export const getInstruments = cache(async (site: string) =>
  (await api<{ instruments: Instrument[] }>(`/v1/instruments?site=${encodeURIComponent(site)}`)).instruments);
export const getInstrument = cache((id: string) => api<InstrumentDetail>(`/v1/instruments/${encodeURIComponent(id)}`));
export const getSite = cache((site: string) => api<SiteRecord>(`/v1/sites/${encodeURIComponent(site)}`));
export const getActivity = cache((site: string) => api<Activity>(`/v1/sites/${encodeURIComponent(site)}/activity?limit=12`));
export const getBriefing = cache(async (site: string) =>
  (await api<{ briefing: Briefing | null }>(`/v1/sites/${encodeURIComponent(site)}/recommendation`)).briefing);

/** The People page: everyone in this environment's user pool, and the latest access changes. Super admin only. */
export const getPeople = cache(() => api<People>("/v1/people"));
export const getAccessLog = cache(async () => (await api<{ events: AccessEvent[] }>("/v1/people/activity?limit=500")).events);

/** dev, test or prod: the People page says which environment's people it shows. `make web` runs against dev. */
export const appEnv = () => (["dev", "test", "prod"].includes(process.env.APP_ENV ?? "") ? process.env.APP_ENV! : "dev") as "dev" | "test" | "prod";

/** The site chosen in the sidebar: one of the person's sites, or "all" (the default when they have several). */
export async function chosenSite(me: Me): Promise<string> {
  const v = (await cookies()).get(SITE_COOKIE)?.value;
  if (v && (v === "all" || me.sites.includes(v))) return v;
  return me.sites.length === 1 ? me.sites[0] : "all";
}

export const sitesIn = (chosen: string, me: Me) => (chosen === "all" ? me.sites : [chosen]);

export async function instrumentsIn(sites: string[]): Promise<Instrument[]> {
  return (await Promise.all(sites.map((s) => getInstruments(s)))).flat();
}

/** What every dashboard page starts from: who, which sites, their instruments and audit dates. */
export async function dashboardContext() {
  const me = await getMe();
  const chosen = await chosenSite(me);
  const sites = sitesIn(chosen, me);
  const [instruments, records] = await Promise.all([instrumentsIn(sites), Promise.all(sites.map((s) => getSite(s)))]);
  return { me, chosen, sites, instruments, records };
}
