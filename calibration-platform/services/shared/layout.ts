/**
 * The plant layout the 3D model draws (web/lib/layout.ts, one file for the page and the API): new instruments go only
 * to an existing site and one of its areas, and a pin only on that area's unit.
 */
import { CLASSES, INSTRUMENT_TYPES, onPad, siteLayout, unitOfArea, type Pos } from "../../web/lib/layout";
import { badRequest, isoDate, optionalString, requiredString } from "./http";

export { posText, siteLayout, unitOfArea, type Pos } from "../../web/lib/layout";

const TAG = /^[A-Za-z0-9][A-Za-z0-9 ._/()+-]{0,39}$/;

/** A pin on the plant model: [x, y, z] metres on the area's unit, rounded to the centimetre; null clears it. */
export function parseLocation(v: unknown, site: string, area: string | null): Pos | null {
  if (v === null) return null;
  if (!Array.isArray(v) || v.length !== 3 || !v.every((n) => typeof n === "number" && Number.isFinite(n))) {
    throw badRequest("location must be [x, y, z] in metres");
  }
  const unit = area ? unitOfArea(site, area) : undefined;
  if (!unit) throw badRequest("Choose an area of the plant before pinning the instrument");
  const p = v.map((n) => Math.round(n * 100) / 100) as Pos;
  if (!onPad(unit, p)) throw badRequest(`That spot is outside ${unit.label}: pin it on the unit's ground or equipment`);
  return p;
}

/** The area an edit moves an instrument to: one of the same unit's areas on the model. */
export function parseArea(v: unknown, site: string, unit: string): string {
  const area = requiredString(v, "area", 120);
  const u = unitOfArea(site, area);
  if (!u) throw badRequest(`${area} is not an area on the ${siteLayout(site)?.name ?? site} plant model`);
  if (u.name !== unit) throw badRequest(`${area} belongs to ${u.label}; an instrument stays in its own unit`);
  return area;
}

export interface NewInstrument {
  site: string; unit: string; area: string; tag: string; type: string; cls: string; intervalMonths: number;
  description: string | null; make: string | null; rangeText: string | null; units: string | null; serial: string | null;
  lastCalibrated: string | null; location: Pos;
}

/** Checks an Add instrument form: an existing site, one of its areas, a known type and class, and a pin on the model. */
export function parseNewInstrument(b: Record<string, unknown>, today: string): NewInstrument {
  const site = requiredString(b.site, "site", 40);
  const layout = siteLayout(site);
  if (!layout) throw badRequest(`${site} has no plant model yet, so it cannot take instruments`);
  const area = requiredString(b.area, "area", 120);
  const unit = unitOfArea(site, area);
  if (!unit) throw badRequest(`${area} is not an area on the ${layout.name} plant model`);
  const tag = requiredString(b.tag, "tag", 40);
  if (!TAG.test(tag)) throw badRequest("The tag takes letters, digits, spaces and - . _ / ( ) +, up to 40 characters");
  const type = requiredString(b.type, "type", 80);
  const known = INSTRUMENT_TYPES.find((t) => t.type === type);
  if (!known) throw badRequest(`type must be one of: ${INSTRUMENT_TYPES.map((t) => t.type).join(", ")}`);
  const cls = b.class === undefined || b.class === null || b.class === "" ? known.cls : String(b.class);
  if (!CLASSES.some((c) => c.code === cls)) throw badRequest(`class must be one of ${CLASSES.map((c) => c.code).join(", ")}`);
  const intervalMonths = Number(b.intervalMonths);
  if (!Number.isInteger(intervalMonths) || intervalMonths < 1 || intervalMonths > 60) throw badRequest("intervalMonths must be 1 to 60");
  const lastCalibrated = b.lastCalibrated === undefined || b.lastCalibrated === null || b.lastCalibrated === "" ? null : isoDate(b.lastCalibrated, "lastCalibrated");
  if (lastCalibrated && lastCalibrated > today) throw badRequest("The last calibration cannot be in the future");
  if (b.location === undefined || b.location === null) throw badRequest("Pin the instrument on the plant model first");
  return {
    site, unit: unit.name, area, tag, type, cls, intervalMonths, lastCalibrated,
    description: optionalString(b.description, "description", 300), make: optionalString(b.make, "make", 300),
    rangeText: optionalString(b.rangeText, "rangeText", 300), units: optionalString(b.units, "units", 40),
    serial: optionalString(b.serial, "serial", 300), location: parseLocation(b.location, site, area)!,
  };
}
