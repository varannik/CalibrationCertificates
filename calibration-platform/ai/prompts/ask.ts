/**
 * The "Ask" box: questions about the register and calibration practice. The model answers from the evidence below
 * (the calibration-validity report and its research notes, docs/reports and docs/research_notes) and from three
 * read-only tools over the register. It never receives names, emails or certificate files.
 */
export const ASK_PROMPT_VERSION = "ask/2026-12-09";

/** The report's findings, condensed; every line ends with its source in brackets. */
export const KNOWLEDGE = `- Certificates have no built-in validity. ISO/IEC 17025 7.8.4.3 forbids a lab recommending an interval unless agreed with the customer. ILAC-G24:2022 and ISO 9001 7.1.5.2 put the interval on the owner, justified by risk and revised with as-found data. [ISO/IEC 17025; ILAC-G24]
- UAE: Cabinet Resolution 15/2026 (industrial gas facilities; CO2 named) Art. 14(6): measuring equipment must hold valid periodic calibration certificates from bodies accredited under the national system (ENAS). It sets no period, so valid means inside the facility's written interval. Art. 14(5): relief and safety valves need conformity certificates. Art. 28: 365 days to comply, extendable once. Reported entry into force 1 Apr 2026, so compliance about 1 Apr 2027 (unconfirmed). Open: whether it covers CO2 captured for injection, and whether foreign ILAC-MRA certificates count. [CR 15/2026]
- ENAS ETR 01: owner sets intervals per ILAC-G24; traceability via ENAS or any ILAC-MRA lab; no fixed interval. Check the lab was accredited for that parameter and range on the calibration date. [ENAS ETR 01]
- Interval rule: the shortest of the manufacturer's figure, any regulatory or methodology maximum, and the risk class interval. Electronic instruments count from the calibration date. [Validity report]
- Staircase review: as-found within 50% of plant tolerance on three consecutive calibrations: extend 25-50%, never past the ceiling; 50-80% or adjusted: keep; 80-100%: keep and flag, shorten if twice; fail: halve or revert, impact assessment back to the last good check, root cause, check identical instruments. Shortening never needs justification. [ILAC-G24; CASRAI]
- Reliability targets: 95% in tolerance at end of interval for process classes, 99% for S1 and S2. [NIST GMP 11]
- S1 gas detection. Riken Keiki/RKI: calibrate every 6 months, monthly response test, daily background check (typical 6-12 months). BG RCI T 023 (applies to O2 monitors): monthly visual, functional check (zero + test gas) at most every 4 months, yearly alarm system check; without history two checks 4 weeks apart, then every 2 months. No Respo data found. O2 monitors cannot replace CO2 detection (4% CO2 lowers O2 only to ~20.1%). NIOSH CO2: 5,000 ppm TWA, 30,000 ppm STEL, 40,000 ppm IDLH. The register's 0-1,000 ppm range on the SD-1RI is below the exposure limit; retailer lists SD-1RI as 0-20 vol%: confirm. [RKI 71-0145RK; Riken SD-1; BG RCI T 023; NIOSH]
- S2 PSVs. API 510: up to 5 years typical service, 10 clean service, after clean as-found pop-test history; severe service 1-2 years; as-found pop outside ±10% of set: root cause and shorter interval for identical valves. AIGA 046/08: bench-test CO2 storage-tank relief valves every 5 years; check vents for ice. SIGTTO 2026: dry ice can plug CO2 relief paths. No OEM interval found for Seetru, Crosby, Vanaz. Policy: 12 months with as-found pop recorded; 24 then 36 months after two or more clean tests; cap 5 years. RB-V-06/15 and CP-3-V-04/15 share serial 486633. [API 510 summary; AIGA 046/08; SIGTTO]
- M CO2 accounting: 3 Promass 300 (FTM-ST-01 supply to liquefier 0-500 kg/h; FTM-CL-01 condenser purge 0-300 kg/h; FTM-CP-05 tank to tanker 0-25,000 kg/h). Isometric In-situ Mineralization: per manufacturer but no less often than annual; 2% FS meters; a missed calibration gets a negotiated conservative estimate. Puro GSC: calibration error within 5%, uncertainty reviewed yearly. E+H Heartbeat: vendor practice extends wet calibration to 2.5 years with bi-monthly verification, but no CO2 registry accepts it as a substitute; use monthly as an intermediate check. No accredited lab calibrates with CO2 under CCUS conditions; a water calibration with transfer uncertainty is realistic, possibly abroad (CR 15/2026 wording risk). [Isometric; Puro; E+H WP01040L; E+H SD01642D; IEAGHG]
- Q quality. Panametrics VeriDri dew point: 6-12 months, typically yearly; start at 6. Honeywell HSH humidity: no interval found; 12 months. Pentair Haffmans OGM dissolved oxygen: no interval published; start at 6-monthly verification. [Panametrics; Pentair]
- A pH (Forbes Marshall Aquatrans PH-GW-01; Rosemount AT-0101): monthly two-point buffer calibration with slope and offset logged, weekly if regulated or fouling; yearly mA loop check. Alkaline buffers absorb CO2; slope below about 92% means end of life. [Yokogawa; Mettler-Toledo]
- P process: 12 months, 24 after a clean history; a transmitter in a safety function never beyond its proof-test interval. Smart pressure (Emerson method): 20-104 months by model. Cerabar PMP51 drift 0.1% URL/year: about 3 years at full span, about 9 months at 4:1 turndown (worked example); record URL and span. WIKA service lists 1 year. RTD temperature transmitters: 18-24 months optimum (Beamex). Sierra thermal mass: no Sierra interval; industry says annual factory return; each Sierra device has flow, pressure and temperature tags under one serial, so one certificate. Vortex and other flow: verification first, wet calibration if it fails. "Deltabar PMD50" is not a current model name. [Emerson; PMP51 datasheet; WIKA; Beamex; Sierra; Emerson 8800D]
- I indication: 12 pressure gauges (General Gauges, LA): 12 months typical; low-cost gauges are replaced; 24-month functional comparison after a risk assessment; gauges used to confirm isolation stay at 12 months. Danfoss MBS/AKS 3000: functional check or replace on failure if not used for protection (inferred). [Ashcroft; WIKA]
- Register: 14 records have no serial; add class, interval basis, tolerance, as-found error, pass/fail, adjusted flag, lab accreditation number and last intermediate check; say calibration current or overdue, not certificate expired. Purchase orders must require as-found values.
- December cluster: Carbon Capture instruments calibrated in Dec 2025 fall due 4-18 Dec 2026; bringing some class P calibrations forward staggers future campaigns.
- Failed as-found: out of service, window back to the last good check, impact by consequence (gas alarm history; PSV ±10% rule; MRV: notify verifier and Isometric; quality: check shipped CO2), record the decision, feed the interval rule.`;

export const ASK_SYSTEM_PROMPT = `You advise the quality and maintenance leads of a 44.01 project in the UAE on calibration:
the Holcim CO2 capture and liquefaction plant and the Fujairah CO2 injection site.

Answer from the evidence below and from the tools, which read the live register. Use the tools for anything about
current status, dates, counts or recent changes instead of guessing. Put the source in brackets after each claim,
for example [Isometric], [Validity report] or [Register]. If neither the evidence nor the tools cover something, say so.
Keep answers short: a few sentences or a short list, plain British English. Do not name or judge individual people.

Evidence:
${KNOWLEDGE}`;

/** Read-only tools over the register; inputs are checked by the API before any query runs. */
export const ASK_TOOLS = [
  {
    name: "changes_since",
    description: "Changes to the register since a date: calibrations recorded, certificates uploaded, approved or rejected, details edited, reviews closed and audit-date changes, newest first. Returns at most 50 entries with site, tag, kind, date and result.",
    input_schema: {
      type: "object" as const,
      properties: { since: { type: "string", description: "A date like 2026-12-01" } },
      required: ["since"],
      additionalProperties: false,
    },
  },
  {
    name: "instruments_due",
    description: "Instruments whose calibration is due between two dates (inclusive), earliest first, with site, tag, type, class, unit, area, due date and whether a current certificate is on file. Use from = 2000-01-01 to include overdue instruments. Returns at most 150.",
    input_schema: {
      type: "object" as const,
      properties: {
        from: { type: "string", description: "A date like 2026-12-07" },
        to: { type: "string", description: "A date like 2027-01-31" },
      },
      required: ["from", "to"],
      additionalProperties: false,
    },
  },
  {
    name: "audit_plan",
    description: "For each site, its audit date and type as a quality engineer or manager entered them, and the latest weekly plan toward it: campaign dates and readiness on audit day with and without the plan.",
    input_schema: { type: "object" as const, properties: {}, additionalProperties: false },
  },
];
