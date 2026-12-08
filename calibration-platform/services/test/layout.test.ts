import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { LAYOUT } from "../../web/lib/layout";
import { parseCsv } from "../shared/csv";
import { parseArea, parseLocation, parseNewInstrument } from "../shared/layout";

const ROOT = path.join(__dirname, "..", "..");
const form = (over: Record<string, unknown> = {}) => ({
  site: "holcim", area: "Gas Washer", tag: "PT-GW-09", type: "Pressure Transmitter", intervalMonths: 12,
  lastCalibrated: "2026-11-02", location: [7.5, 2, -3.2], ...over,
});
const refused = (fn: () => unknown, msg: RegExp) => assert.throws(fn, (e: Error & { status?: number }) => e.status === 400 && msg.test(e.message));

describe("Adding instruments and pinning them on the plant model", () => {
  it("takes an instrument for an existing site and area, with its unit and class from the layout", () => {
    const n = parseNewInstrument(form(), "2026-12-08");
    assert.equal(n.unit, "Liquefaction");
    assert.equal(n.cls, "P");
    assert.deepEqual(n.location, [7.5, 2, -3.2]);
    assert.equal(parseNewInstrument(form({ type: "Pressure Safety Valve", class: "" }), "2026-12-08").cls, "S2");
    assert.equal(parseNewInstrument(form({ site: "fujairah", area: "Wellheads", location: [0, 1, -1.5] }), "2026-12-08").unit, "Injection");
  });

  it("refuses a site or area the model does not draw", () => {
    refused(() => parseNewInstrument(form({ site: "ruwais" }), "2026-12-08"), /no plant model/);
    refused(() => parseNewInstrument(form({ area: "Wellheads" }), "2026-12-08"), /not an area on the Holcim/);
    refused(() => parseNewInstrument(form({ area: "Somewhere" }), "2026-12-08"), /not an area/);
  });

  it("needs a pin on the area's own unit", () => {
    refused(() => parseNewInstrument(form({ location: undefined }), "2026-12-08"), /Pin the instrument/);
    refused(() => parseNewInstrument(form({ location: [-14, 2, 3] }), "2026-12-08"), /outside Liquefaction/); // on Carbon capture
    refused(() => parseNewInstrument(form({ location: [7.5, 25, -3] }), "2026-12-08"), /outside/); // above the tallest column
    refused(() => parseNewInstrument(form({ location: [7.5, "2", -3] }), "2026-12-08"), /\[x, y, z\]/);
  });

  it("checks the tag, type, class, interval and calibration date", () => {
    refused(() => parseNewInstrument(form({ tag: "<b>" }), "2026-12-08"), /tag takes/);
    refused(() => parseNewInstrument(form({ type: "Thermometer" }), "2026-12-08"), /type must be one of/);
    refused(() => parseNewInstrument(form({ class: "X" }), "2026-12-08"), /class must be/);
    refused(() => parseNewInstrument(form({ intervalMonths: 0 }), "2026-12-08"), /1 to 60/);
    refused(() => parseNewInstrument(form({ lastCalibrated: "2027-01-01" }), "2026-12-08"), /future/);
    assert.equal(parseNewInstrument(form({ lastCalibrated: "" }), "2026-12-08").lastCalibrated, null);
  });

  it("moves an instrument only between areas of its own unit, and rounds pins to the centimetre", () => {
    assert.equal(parseArea("CO2 Balloon", "holcim", "Liquefaction"), "CO2 Balloon");
    refused(() => parseArea("Co2 Stripper", "holcim", "Liquefaction"), /belongs to Carbon capture/);
    assert.deepEqual(parseLocation([7.123, 2.456, -3.001], "holcim", "Gas Washer"), [7.12, 2.46, -3]);
    assert.equal(parseLocation(null, "holcim", "Gas Washer"), null);
    refused(() => parseLocation([7, 2, -3], "holcim", null), /Choose an area/);
  });

  it("lists every area of the register, and the model draws every area it lists", () => {
    const holcim = LAYOUT.find((s) => s.id === "holcim")!;
    for (const r of parseCsv(readFileSync(path.join(ROOT, "db", "seed", "register.csv"), "utf8")).filter((r) => r.area)) {
      assert.ok(holcim.units.find((x) => x.name === r.unit)?.areas.some((x) => x.name === r.area), `${r.unit} / ${r.area} is not in web/lib/layout.ts`);
    }
    const plant = readFileSync(path.join(ROOT, "web", "components", "pulse", "plant.ts"), "utf8");
    for (const unit of LAYOUT.flatMap((s) => s.units)) {
      for (const area of unit.areas) assert.ok(plant.includes(`'${unit.code}|${area.name}':`), `plant.ts draws no ${unit.code}|${area.name}`);
    }
  });
});
