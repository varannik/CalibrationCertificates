/**
 * The plant layout the 3D model draws: each site, its units and their areas, and the instrument types the model shows.
 * Instruments are added to, and moved between, these areas only. A new site or area needs its model first
 * (components/pulse/plant.ts draws one piece of equipment per area), so adding one is a change here and in the model,
 * made by the platform's administrators, not on a page. The API checks against this same file
 * (services/shared/layout.ts imports it), so a page and the API never disagree.
 *
 * Positions are metres in the site's own frame: x and z along the ground from the site's origin, y up from the ground.
 */

export type UnitCode = "C" | "L" | "F";
export type Pos = [x: number, y: number, z: number];
export interface Area { name: string; label: string } // name as the register stores it; label as the plant team says it
export interface Pad { x: number; z: number; w: number; d: number } // the unit's ground, site frame
export interface Unit { code: UnitCode; name: string; label: string; pad: Pad; areas: Area[] }
export interface SiteLayout { id: string; name: string; what: string; origin: number; units: Unit[] }

/** Fujairah sits this far along x from Holcim in the model's one scene. */
export const FUJAIRAH_X = 66;
/** The highest point a sensor can be pinned, in metres above the ground: above the tallest column. */
export const MAX_HEIGHT = 20;

const a = (name: string, label = name): Area => ({ name, label });

export const LAYOUT: SiteLayout[] = [
  {
    id: "holcim", name: "Holcim", what: "CO₂ capture and liquefaction", origin: 0,
    units: [
      {
        code: "C", name: "Carbon Capture", label: "Carbon capture", pad: { x: -14, z: 3.5, w: 27, d: 26 },
        areas: [
          a("Flue Gas Pre-Treatment", "Flue gas pre-treatment"), a("Treated Flue Gas", "Treated flue gas"),
          a("CO2 Absorber Section-1", "Absorber section 1"), a("CO2 Absorber Section-2", "Absorber section 2"),
          a("Wash Water Section", "Wash water"), a("Co2 Stripper", "CO₂ stripper"), a("Co2 Stripper Overheads", "Stripper overheads"),
          a("Active Carbon Filter", "Active carbon filter"), a("Lean Amine Tank", "Lean amine tank"),
          a("Container - 1", "Container 1"), a("Container - 2", "Container 2"),
        ],
      },
      {
        code: "L", name: "Liquefaction", label: "Liquefaction", pad: { x: 15.5, z: 0, w: 23, d: 19 },
        areas: [
          a("Gas Washer", "Gas washer"), a("CO2 Balloon", "CO₂ balloon"), a("CO2 Compressor", "CO₂ compressor"), a("ACF Dryer", "ACF dryer"),
          a("CO2 Condenser", "CO₂ condenser"), a("CO2 Reboiler", "CO₂ reboiler"), a("Evaporator"), a("Storage Tank", "Storage tank"),
        ],
      },
    ],
  },
  {
    id: "fujairah", name: "Fujairah", what: "CO₂ injection", origin: FUJAIRAH_X,
    units: [
      {
        code: "F", name: "Injection", label: "CO₂ injection", pad: { x: 0, z: 5, w: 28, d: 22 },
        areas: [a("Wellheads"), a("CO2 Storage", "CO₂ storage"), a("Water Tank", "Water tank"), a("Pump Skid", "Pump skid"), a("Control Room", "Control room")],
      },
    ],
  },
];

/** Instrument types the model draws, with the audit class a new one usually gets. */
export const INSTRUMENT_TYPES: { type: string; cls: string }[] = [
  { type: "Temperature Transmitter", cls: "P" }, { type: "Pressure Transmitter", cls: "P" },
  { type: "Differential Pressure Transmitter", cls: "P" }, { type: "Flow Transmitter", cls: "P" },
  { type: "Level Transmitter", cls: "P" }, { type: "Pressure Gauge", cls: "I" }, { type: "Pressure Safety Valve", cls: "S2" },
  { type: "Detector", cls: "S1" }, { type: "Humidity Sensor", cls: "Q" }, { type: "pH Analyzer", cls: "A" },
];

/** Audit risk classes (db/seed/README.md). */
export const CLASSES: { code: string; label: string }[] = [
  { code: "S1", label: "S1, gas detection" }, { code: "S2", label: "S2, pressure relief" }, { code: "M", label: "M, CO₂ accounting (Coriolis)" },
  { code: "Q", label: "Q, product quality" }, { code: "A", label: "A, analysers" }, { code: "P", label: "P, process instruments" },
  { code: "I", label: "I, indication only (gauges)" },
];

export const siteLayout = (site: string) => LAYOUT.find((s) => s.id === site);
export const unitNamed = (site: string, unit: string) => siteLayout(site)?.units.find((u) => u.name === unit);
export const unitByCode = (code: string) => LAYOUT.flatMap((s) => s.units.map((u) => ({ site: s, unit: u }))).find((x) => x.unit.code === code);
/** The unit an area belongs to on a site; area names are unique within a site. */
export const unitOfArea = (site: string, area: string) => siteLayout(site)?.units.find((u) => u.areas.some((x) => x.name === area));
export const areaLabel = (area: string | null | undefined) =>
  !area ? "Area not assigned" : LAYOUT.flatMap((s) => s.units.flatMap((u) => u.areas)).find((x) => x.name === area)?.label ?? area;

/** Whether a point lies on the unit's ground (half a metre of margin) and no higher than MAX_HEIGHT. */
export function onPad(unit: Unit, p: Pos): boolean {
  const [x, y, z] = p, { pad } = unit;
  return Math.abs(x - pad.x) <= pad.w / 2 + 0.5 && Math.abs(z - pad.z) <= pad.d / 2 + 0.5 && y >= 0 && y <= MAX_HEIGHT;
}

/** A position as people read it in the history: metres across, along and up. */
export const posText = (p: Pos | null) => (p ? `pinned at ${p[0].toFixed(1)}, ${p[2].toFixed(1)} m, ${p[1].toFixed(1)} m up` : "placed automatically");
