// @ts-nocheck
// Ported from the Calibration Advisor prototype (artifact FegsEMLx8aozB28Qe6QG9k) by scripts in the dashboard work;
// imperative three.js code kept close to the original so the two stay comparable.

export type AdvisorRow = [tag: string, unit: string, area: string, type: string, desc: string, make: string, range: string, units: string, serial: string, cls: string, cal: string, due: string, site: string];
/** A site's audit day as entered on the Overview; each instrument is planned against its own site's. */
export interface AdvisorAudit { site: string; name: string; on: string | null }
export interface AdvisorOptions { rows: AdvisorRow[]; audits: AdvisorAudit[]; siteName?: string; ask: ((messages: { role: "user" | "assistant"; content: string }[]) => Promise<string>) | null }

/** Fills root with the briefing, the suggested dates, the groups and the chat; returns a cleanup. */
export function mountAdvisor(SEC, OPTS) {
  const ROWS_IN = OPTS.rows;

const $ = s => SEC.querySelector(s);
const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const DAY = 864e5;
const T = new Date(); T.setHours(0, 0, 0, 0);
const P = s => new Date(s + 'T00:00:00');
const addD = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const addM = (d, m) => { const t = new Date(d.getFullYear(), d.getMonth() + m, 1); t.setDate(Math.min(d.getDate(), new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate())); return t; };
const work = d => d.getDay() === 6 ? addD(d, 2) : d.getDay() === 0 ? addD(d, 1) : d;   // UAE weekend: Saturday and Sunday
// an instrument added on the register without a calibration has no dates: they read "not recorded"
const fmt = d => d && !isNaN(d) ? d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : 'not recorded';
const fmtS = d => d && !isNaN(d) ? d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : 'not recorded';
const pl = (n, w, ws) => `${n} ${n === 1 ? w : ws || w + 's'}`;
// audit days by site, entered on the Overview; a site has none until someone sets it
let AUDITS = {};
const MULTI = OPTS.audits.length > 1;   // several sites' registers read together: rows and audits name their site
const SITE_NAME = Object.fromEntries(OPTS.audits.map(a => [a.site, a.name]));
const auditOf = r => AUDITS[r.site] || null;
const auditList = () => OPTS.audits.filter(a => AUDITS[a.site]).map(a => ({ ...a, d: AUDITS[a.site] })).sort((x, y) => x.d - y.d);
const noAudit = () => OPTS.audits.filter(a => !AUDITS[a.site]).map(a => a.name);
const auditWord = a => MULTI ? `${a.name} audit` : 'audit';
const CR15 = P('2027-04-01');
const ROWS = OPTS.rows.map(([tag, unit, area, type, desc, make, range, units, serial, cls, cal, due, site]) => ({ tag, unit, area, type, desc, make, range, units, serial, cls, cal, due, site }));
const UNIT = { C: 'Carbon Capture', L: 'Liquefaction', F: 'CO₂ injection' };
const CLS = { S1: 'Gas detection', S2: 'Pressure relief', M: 'CO₂ accounting', Q: 'Product quality', A: 'Analyser', P: 'Process', I: 'Indication only' };

/* sources named in the report and notes */
const SRC = {
  iso17025: ['ISO/IEC 17025:2017', 'https://law.resource.org/pub/us/cfr/ibr/inc/iec/iec.17025.2017.pdf'],
  g24: ['ILAC-G24:2022 / OIML D 10', 'https://www.oiml.org/en/files/pdf_d/d010-e22.pdf'],
  nist: ['NIST GMP 11', 'https://www.nist.gov/document/gmp-11-calibration-intervals-20190506pdf'],
  casrai: ['CASRAI interval guide', 'https://casrai.org/guides/calibration-interval'],
  etr01: ['ENAS ETR 01 Rev 3', 'https://www.moiat.gov.ae/-/media/site/moiat/microsite/enas/publications/technical-requirements/etr-01-on-metrological-traceability-rev-3.ashx'],
  cr15: ['Cabinet Resolution 15/2026 (Arabic)', 'https://dmpmedia.dm.gov.ae/uploads/2026/07/قرار-مجلس-الوزراء-رقم-15-لسنة-2026-في-شأن-النظام-الإماراتي-لمتطلبات-السلامة-في-منشآت-الغازات-الصناعية.pdf'],
  rki: ['RKI manual 71-0145RK', 'https://www.site.jjstech.com/pdf/RKI-Instruments-pdf/71-0145RK.pdf'],
  sd1: ['Riken Keiki SD-1 manual', 'https://manuals.online/riken-keiki/gas-detector/sd-1gh/user-manual/13ulu'],
  t023: ['BG RCI T 023', 'https://res.jedermann.de/data/downloads/T023e_Gesamtdokument.pdf'],
  niosh: ['NIOSH carbon dioxide', 'https://www.cdc.gov/niosh/npg/npgd0103.html'],
  api510: ['API 510/576 summary', 'https://open-exam-prep.com/study-guides/api-510/pressure-relieving-devices-api-576/prd-intervals-records-rupture-disks'],
  aiga: ['AIGA 046/08', 'https://asiaiga.org/uploaded_docs/AIGA%20046_08%20Periodic%20inspection%20os%20static%20cryogenic%20vessels.pdf'],
  sigtto: ['SIGTTO 2026, CO₂ relief', 'https://www.sigtto.org/media/4453/sigtto-carbon-dioxide-pressure-relief-system_23-7-26.pdf'],
  isometric: ['Isometric In-situ Mineralization', 'https://registry.isometric.com/module/in-situ-mineralization'],
  puro: ['Puro Geologically Stored Carbon', 'https://7518557.fs1.hubspotusercontent-na1.net/hubfs/7518557/Geologically_Stored_Carbon_2024_6.pdf'],
  ehwp: ['E+H WP01040L', 'https://www.us.endress.com/_storage/asset/2439142/storage/master/file/47932896/download/WP01040L24EN0116-Process%20Instrumentation%20Calibration%20in%20the%20Life%20Sciences%20Industries.pdf'],
  ehsd: ['E+H Heartbeat SD01642D', 'https://bdih-download.endress.com/file/005056A5E3831EED839CD57D0142EBF1/SD01642DEN_0622-00.pdf'],
  ieaghg: ['IEAGHG TR 2025-07', 'https://publications.ieaghg.org/technicalreports/2025-07%20CO2%20Flow%20Metering%20Technologies.pdf'],
  panametrics: ['Panametrics HygroPro XP', 'https://irp.cdn-website.com/bd9e5636/files/uploaded/HygroPro-XP-Datasheet-English-1.pdf'],
  pentair: ['Pentair Haffmans OGM', 'https://xflow.pentair.com/content/ift/foodandbeverage/en/products/haffmans-in-line-optical-o2-meter-ogm.html'],
  yokogawa: ['Yokogawa pH practice', 'https://yokogawa.com/us/library/resources/faqs/ph-calibration-best-practice-thursdaytip-8'],
  mt: ['Mettler-Toledo pH', 'https://www.mt.com/my/en/home/library/know-how/process-analytics/calibration-of-in-line-ph-sensor.html'],
  emerson: ['Emerson interval note', 'https://www.emerson.com/documents/automation/technical-note-how-to-calculate-pressure-transmitter-calibration-intervals-en-7432098.pdf'],
  pmp51: ['Cerabar PMP51 datasheet', 'https://invertwell.com/content/20230704/pdf/PMP51-AA12IA1HGBGRJA1.pdf'],
  wika: ['WIKA calibration service', 'https://www.wika.com/en-us/calibration_service_for_pressure_measuring_instruments.WIKA'],
  wikagauge: ['WIKA gauge calibration', 'https://blog.wika.com/us/knowhow/pressure-gauge-calibration/'],
  ashcroft: ['Ashcroft gauge interval', 'https://blog.ashcroft.com/pressure-gauge-calibration-interval'],
  beamex: ['Beamex optimal parameters', 'https://blog.beamex.com/optimal-calibration-parameters-for-process-instrumentation'],
  sierra: ['Sierra in-situ paper', 'https://www.sierrainstruments.com/userfiles/file/wp-sierra-in-situ.pdf'],
  sage: ['Sage thermal mass', 'https://sagemetering.com/applications/gas-type/thermal-mass-flow-meter-calibrations/'],
  e8800: ['Emerson 8800D verification', 'https://d1-live.emerson.com/documents/automation/technical-note-calibration-verification-practices-vortex-flowmeters-hart-protocol-model-8800d-rosemount-en-87720.pdf'],
  report: ['Calibration certificate validity report', null],
};
const srcLinks = keys => keys.map(k => SRC[k][1] ? `<a href="${esc(SRC[k][1])}" target="_blank" rel="noopener">${esc(SRC[k][0])}</a>` : `<em>${esc(SRC[k][0])}</em>`).join(' ');

/* one rule per type and maker; first match wins. start = interval now, step = after two clean as-found results, ceil = the furthest it should go */
const RULES = [
  { id: 'co2', label: 'CO₂ gas detectors', makes: 'Riken Keiki SD-1RI(EX)', cls: 'S1', start: 4, step: 6, ceil: 6, lead: 7, seq: true, tick: 1, m: r => r.type === 'Detector' && /riken/i.test(r.make),
    checks: 'Monthly response test with calibration gas, a daily look at the background reading, and a yearly test of alarms, beacons and ventilation.',
    basis: [['Maker', 'Calibrate every 6 months, with a monthly response test.', ['rki', 'sd1']], ['Code', 'Functional check at most every 4 months; restart with two checks 4 weeks apart, then every 2 months.', ['t023']], ['Safety', 'The register range of 0–1,000 ppm sits below the 5,000 ppm exposure limit: confirm it.', ['niosh']]] },
  { id: 'o2', label: 'Oxygen deficiency monitors', makes: 'Respo', cls: 'S1', start: 4, step: 6, ceil: 6, lead: 7, seq: true, tick: 1, m: r => r.type === 'Detector' && /respo/i.test(r.make),
    checks: 'Monthly visual and response test; yearly alarm system check.',
    basis: [['Code', 'BG RCI T 023 covers oxygen monitors directly: functional check at most every 4 months.', ['t023']], ['Maker', 'No Respo interval was found, so the code sets the date.', ['report']], ['Safety', 'An oxygen monitor cannot stand in for CO₂ detection: 4% CO₂ only lowers oxygen to about 20.1%.', ['niosh']]] },
  { id: 'ph', label: 'pH analysers', makes: 'Forbes Marshall Aquatrans, Rosemount', cls: 'A', start: 1, step: 1, ceil: 1, lead: 7, tick: 0, m: r => r.type === 'pH Analyzer' || (r.type === 'Detector' && /rosemount/i.test(r.make)),
    checks: 'Two-point buffer calibration every month with slope and offset logged, weekly if the sensor fouls; a yearly mA loop check with a traceable calibrator.',
    basis: [['Practice', 'Monthly two-point buffer calibration; weekly where regulated.', ['yokogawa']], ['Practice', 'Alkaline buffers absorb CO₂ from the air; a slope under about 92% means the sensor is near the end of its life.', ['mt']]] },
  { id: 'do', label: 'Dissolved oxygen meter', makes: 'Pentair Haffmans OGM', cls: 'Q', start: 6, step: 12, ceil: 12, lead: 30, tick: 0, m: r => r.type === 'Detector' && /haffmans|pentair/i.test(r.make),
    checks: 'Air or zero check to the maker\'s manual.',
    basis: [['Maker', 'No interval published; the maker says there is no need for frequent calibration.', ['pentair']], ['Policy', 'Start at 6-monthly verification until the plant has its own history.', ['report']]] },
  { id: 'dew', label: 'Dew point sensor', makes: 'Panametrics VeriDri', cls: 'Q', start: 6, step: 12, ceil: 12, lead: 30, tick: 0, m: r => r.type === 'Humidity Sensor' && /panametrics/i.test(r.make),
    checks: 'Field validation against a portable reference or the dryer outlet condition.',
    basis: [['Maker', 'Recalibrate every 6 to 12 months depending on application, typically yearly.', ['panametrics']], ['Policy', 'Moisture control before liquefaction protects product quality, so start at 6 months.', ['report']]] },
  { id: 'hum', label: 'Humidity sensor', makes: 'Honeywell HSH-EM2M-P', cls: 'Q', start: 12, step: 12, ceil: 12, lead: 30, tick: 0, m: r => r.type === 'Humidity Sensor',
    checks: 'Compare with the dew point sensor downstream.',
    basis: [['Maker', 'No Honeywell interval was found.', ['report']], ['Policy', 'Product-quality class: 12 months.', ['report']]] },
  { id: 'cor', label: 'Coriolis CO₂ accounting meters', makes: 'Endress+Hauser Promass 300', cls: 'M', start: 12, step: 12, ceil: 12, lead: 14, tick: 1, m: r => /promass/i.test(r.make),
    checks: 'Heartbeat verification monthly and after upsets, a zero check at stable no-flow, and a reconciliation of capture, tanker and receiving figures each period.',
    basis: [['Registry', 'Isometric: per manufacturer, but never longer than annual.', ['isometric']], ['Registry', 'Puro: calibration error within 5%; uncertainty reviewed every year.', ['puro']], ['Maker', 'Heartbeat stretches wet calibration to 2.5 years elsewhere, but no CO₂ registry accepts it as a substitute.', ['ehwp', 'ieaghg']]],
    note: 'No accredited lab calibrates with CO₂ under CCUS conditions; plan an accredited water calibration with a stated transfer uncertainty, which may mean a lab abroad.' },
  { id: 'psv', label: 'Pressure safety valves', makes: 'Seetru Bristol 7, Vanaz, Anderson Greenwood Crosby, Tubefit', cls: 'S2', start: 12, step: 24, ceil: 60, lead: 30, tick: 0, m: r => r.type === 'Pressure Safety Valve',
    checks: 'Look for ice in vents and discharge lines, check seals are intact, and leak-check with a portable CO₂ detector.',
    basis: [['Code', 'API 510: up to 5 years in typical service and 10 in clean service, only after a clean pop-test history.', ['api510']], ['Code', 'CO₂ storage-tank relief valves: bench test every 5 years, vents checked for ice.', ['aiga']], ['Practice', 'Dry ice can plug a CO₂ relief path; inspect more often while the impurities are unknown.', ['sigtto']], ['Maker', 'No interval found for Seetru, Crosby or Vanaz valves.', ['report']]],
    note: 'Record the as-found pop pressure before anyone touches the valve; without it no extension can be justified.' },
  { id: 'sierra', label: 'Sierra multivariable meters', makes: 'Sierra: 4 devices, each with flow, pressure and temperature tags', cls: 'P', start: 12, step: 24, ceil: 24, lead: 21, tick: 0, m: r => /sierra/i.test(r.make),
    checks: 'Compare with neighbouring pressure and temperature readings.',
    basis: [['Practice', 'Annual factory return is "recommended by most manufacturers"; Sierra publishes no interval.', ['sierra', 'sage']], ['Register', 'Each device carries three tags under one serial: link one certificate to all three.', ['report']]] },
  { id: 'flow', label: 'Other flow meters', makes: 'Messtechnik, IFM', cls: 'P', start: 12, step: 24, ceil: 24, lead: 21, tick: 0, m: r => r.type === 'Flow Transmitter',
    checks: 'Electronics and sensor verification first; wet calibration only if those fail.',
    basis: [['Maker', 'Vortex practice: a verification hierarchy, with wet calibration as the last resort.', ['e8800']], ['Maker', 'No Messtechnik or IFM interval was found.', ['report']]] },
  { id: 'wika', label: 'WIKA pressure transmitters', makes: 'WIKA', cls: 'P', start: 12, step: 24, ceil: 24, lead: 21, tick: 0, m: r => r.type === 'Pressure Transmitter' && /wika/i.test(r.make),
    checks: 'Compare with redundant tags or DCS readings.',
    basis: [['Maker', 'WIKA\'s calibration service lists 1 year for pressure instruments.', ['wika']], ['Policy', 'Review the 17 as one population against 95% in tolerance at the end of the interval.', ['report', 'nist']]] },
  { id: 'eh', label: 'E+H Cerabar and Deltabar', makes: 'Cerabar M PMP51, Deltabar PMD50', cls: 'P', start: 12, step: 24, ceil: 36, lead: 21, tick: 0, m: r => /endress/i.test(r.make) && /Pressure/.test(r.type),
    checks: 'Compare with redundant tags or DCS readings.',
    basis: [['Maker', 'Drift of 0.1% of URL a year: about 3 years at full span, about 9 months at 4:1 turndown (worked example).', ['pmp51', 'emerson']], ['Register', 'Record each tag\'s URL and calibrated span; "Deltabar PMD50" is not a current model name, so confirm it.', ['report']]] },
  { id: 'rpt', label: 'Rosemount pressure transmitters', makes: 'Rosemount', cls: 'P', start: 12, step: 24, ceil: 48, lead: 21, tick: 0, m: r => r.type === 'Pressure Transmitter' && /rosemount/i.test(r.make),
    checks: 'Compare suction and discharge readings across the fan.',
    basis: [['Maker', 'Stability-derived intervals of 20 to 104 months depending on model and duty.', ['emerson']]] },
  { id: 'dan', label: 'Danfoss refrigeration transmitters', makes: 'Danfoss MBS 3000, AKS 3000', cls: 'P', start: 12, step: 24, ceil: 24, lead: 30, tick: 0, m: r => r.type === 'Pressure Transmitter' && /danfoss/i.test(r.make),
    checks: 'Functional check against a test gauge.',
    basis: [['Practice', 'Low-cost OEM transmitters: functional check or replace on failure (inferred; no Danfoss source).', ['report']], ['Policy', 'Move to class I if they are not used for protection.', ['report']]] },
  { id: 'tt', label: 'Temperature transmitters', makes: 'Honeywell 22, Radix 10, Duggal 3, Gauges Bourdon 2', cls: 'P', start: 12, step: 24, ceil: 24, lead: 21, tick: 0, m: r => r.type === 'Temperature Transmitter',
    checks: 'Compare with neighbouring temperatures in the same stream.',
    basis: [['Practice', '18 to 24 months is optimal for ±0.5% RTD transmitters with steady drift.', ['beamex']], ['Maker', 'No Honeywell, Radix or Duggal interval was found.', ['report']], ['Policy', 'Review the 22 Honeywell units as one population.', ['report']]] },
  { id: 'lt', label: 'Level transmitters', makes: 'Gauges Bourdon India', cls: 'P', start: 12, step: 24, ceil: 24, lead: 21, tick: 0, m: r => r.type === 'Level Transmitter',
    checks: 'Compare with sight glasses or a dip where fitted.',
    basis: [['Policy', 'Process class: 12 months, 24 after a clean history.', ['report']]] },
  { id: 'pg', label: 'Pressure gauges', makes: 'General Gauges 11, LA 1', cls: 'I', start: 12, step: 24, ceil: 24, lead: 30, tick: 0, m: r => r.type === 'Pressure Gauge',
    checks: 'None needed for indication only.',
    basis: [['Practice', '12 months is typically suggested; low-cost gauges are replaced rather than recalibrated.', ['ashcroft', 'wikagauge']], ['Policy', 'Any gauge used to confirm isolation or depressurisation stays at 12 months.', ['report']]] },
  /* instruments added on the register page with a make the report did not cover: the class's cautious default until
     the maker's figure is on file */
  { id: 'odet', label: 'Other gas detectors', makes: 'makes the report does not cover', cls: 'S1', start: 4, step: 6, ceil: 6, lead: 7, seq: true, tick: 1, m: r => r.type === 'Detector',
    checks: 'Monthly response test with calibration gas and a yearly test of alarms and beacons.',
    basis: [['Code', 'BG RCI T 023 applies whatever the make: functional check at most every 4 months; restart with two checks 4 weeks apart.', ['t023']], ['Maker', 'No interval on file for this make yet; add the maker\'s figure to the advisor when it is known.', ['report']]] },
  { id: 'opt', label: 'Other pressure transmitters', makes: 'makes the report does not cover', cls: 'P', start: 12, step: 24, ceil: 24, lead: 21, tick: 0, m: r => /Pressure Transmitter/.test(r.type),
    checks: 'Compare with redundant tags or DCS readings.',
    basis: [['Policy', 'Process class: 12 months, 24 after a clean history, until the maker\'s stability figure is on file.', ['report']], ['Maker', 'Smart transmitters often justify longer intervals from their stability specification.', ['emerson']]] },
  { id: 'oth', label: 'Other instruments', makes: 'types and makes the report does not cover', cls: 'P', start: 12, step: 24, ceil: 24, lead: 21, tick: 0, m: () => true,
    checks: 'Compare with neighbouring readings.',
    basis: [['Policy', 'No rule for this type and make yet: the process class\'s 12 months until there is a history.', ['report']]] },
];
const ruleOf = r => RULES.find(R => R.m(r));
ROWS.forEach(r => { r.R = ruleOf(r); });   // the last rule takes anything, so every instrument has one

/* register checks: shared and missing serials, the detector range */
const bySerial = {};
ROWS.forEach(r => { if (r.serial) (bySerial[r.serial] = bySerial[r.serial] || []).push(r); });
ROWS.forEach(r => {
  r.flags = [];
  if (!r.serial) r.flags.push('No serial in the register');
  const same = r.serial ? bySerial[r.serial].filter(x => x !== r) : [];
  if (same.length && same.every(x => x.type === r.type)) r.flags.push(`Same serial as ${same.map(x => x.tag).join(', ')}: one entry is wrong`);
  else if (same.length) r.flags.push(`One device with ${same.map(x => x.tag).join(', ')}: one certificate for all`);
  if (r.R && r.R.id === 'co2' && /ppm/i.test(r.units)) r.flags.push('Range below the 5,000 ppm limit: confirm');
  if (r.R && r.R.id === 'ph') r.flags.push('Find the monthly calibration logs');
});
/* the December cluster: Carbon Capture instruments due within 45 days either side of today */
const CL = ROWS.filter(r => r.unit === 'C' && Math.abs(P(r.due) - T) <= 45 * DAY);
const CLP = CL.filter(r => ['P', 'I'].includes(r.R.cls)).sort((a, b) => a.area.localeCompare(b.area) || a.tag.localeCompare(b.tag));
const WAVE = new Map(CLP.map((r, i) => [r.tag, 1 + Math.floor(i * 3 / CLP.length)]));
const WAVEM = [8, 10, 12];

const OPT = { checks: true, stagger: false, audit: false, extend: false };
const NOTE = {
  checks: 'Shows the monthly response tests on gas detectors and Heartbeat checks on the Coriolis meters; they shrink the window a failed calibration puts in doubt.',
  stagger: 'Calibrates the cluster now, then brings a third of the next campaign forward to 8 months and a third to 10. Shortening an interval never needs justifying.',
  get audit() {
    const list = auditList(), none = noAudit();
    if (!list.length) return 'Needs the audit date.';
    if (!MULTI) return `Pulls any calibration that would fall in the six weeks after the ${fmt(list[0].d)} audit to two weeks before it.`;
    return `Pulls any calibration that would fall in the six weeks after its site's audit to two weeks before it: ${list.map(a => `${a.name} ${fmt(a.d)}`).join(', ')}.${none.length ? ` ${none.join(' and ')} has no audit date, so its instruments stay as they are.` : ''}`;
  },
  extend: 'Shows the next cycle as if the next two as-found results come back within half the tolerance: the staircase rule allows one step up, never past the ceiling.',
};

let PL = [];
function plan() {
  const T1 = addM(new Date(T.getFullYear(), T.getMonth(), 1), 14);
  PL = ROWS.map(r => {
    const R = r.R, cal = r.cal ? P(r.cal) : null, reg = r.due ? P(r.due) : null, pol = cal ? addM(cal, R.start) : null;
    let state, by;
    /* never calibrated, or past the register date: within the week */
    if (!cal || !reg || reg < T) { state = 'now'; by = work(addD(T, 7)); } else if (pol < T) { state = 'now'; by = work(addD(T, R.lead)); } else { by = work(pol); state = by <= addD(T, 30) ? 'soon' : 'later'; }
    let pulled = false;
    const A = auditOf(r);
    if (OPT.audit && A && by > A && by <= addD(A, 45)) { by = work(addD(A, -14)); pulled = true; if (state === 'later' && by <= addD(T, 30)) state = 'soon'; }
    const wave = OPT.stagger && WAVE.has(r.tag) ? WAVE.get(r.tag) : 0;
    let nm = OPT.extend ? R.step : R.start;
    if (wave) nm = Math.min(nm, WAVEM[wave - 1]);
    const series = [];
    if (R.seq) {   // T 023 restart: two checks four weeks apart, then every 2 months for six months, then the settled interval
      let d = addD(by, 28); series.push(d); d = addD(by, 56); series.push(d);
      while ((d = addM(d, d - by < 182 * DAY ? 2 : (OPT.extend ? R.step : R.start))) < T1) series.push(d);
    } else { let d = by; while ((d = addM(d, d === by ? nm : (OPT.extend ? R.step : R.start))) < T1) series.push(d); }
    const then = R.seq ? work(addD(by, 28)) : work(addM(by, nm));
    return { r, R, cal, reg, pol, state, by, then, pulled, wave, series, T1 };
  });
}

/* ---------- figures and briefing ---------- */
function brief() {
  const regOver = ROWS.filter(r => P(r.due) < T).length, reg30 = ROWS.filter(r => P(r.due) >= T && P(r.due) <= addD(T, 30)).length;
  const polOver = PL.filter(p => p.state === 'now').length, fix = ROWS.filter(r => r.flags.some(f => /serial|Range/.test(f) && !/One device/.test(f))).length;
  $('#figs').innerHTML = [[regOver, 'past the register date', 'over'], [reg30, 'due in the next 30 days', ''], [polOver, 'past the evidence-based interval', 'over'], [fix, 'register entries to fix', '']]
    .map(([n, l, c]) => `<div><b class="${c}">${n}</b><span>${esc(l)}</span></div>`).join('');
  const s1 = PL.filter(p => p.R.cls === 'S1'), s1Past = s1.filter(p => p.pol < T).length;
  $('#headline').textContent = `${pl(regOver, 'instrument is', 'instruments are')} past the register's own due date${s1Past ? `, and ${s1Past === s1.length ? 'all ' : ''}${pl(s1Past, 'gas detector is', 'gas detectors are')} past the maker's interval` : ''}. The blanket 12-month rule is too long for safety and pH, and about right as a ceiling for the CO₂ meters.`;
  const minBy = list => list.reduce((m, p) => (!m || p.by < m ? p.by : m), null);
  const chipFor = (list, word) => { if (!list.length) return ''; const d = minBy(list), st = list.some(p => p.state === 'now') ? 'now' : list.some(p => p.state === 'soon') ? 'soon' : 'later'; return `<span class="chip ${st}">${esc(word)} ${esc(fmtS(d))}</span>`; };
  const acts = [];
  if (CL.length) {
    const ds = CL.map(r => P(r.due)), lo = new Date(Math.min(...ds)), hi = new Date(Math.max(...ds)), past = CL.filter(r => P(r.due) < T).length, cp = PL.filter(p => CL.includes(p.r));
    acts.push(`<li><span><b>December cluster.</b> ${pl(CL.length, 'Carbon Capture instrument falls', 'Carbon Capture instruments fall')} due between ${esc(fmtS(lo))} and ${esc(fmtS(hi))}${past ? `; ${past} ${past === 1 ? 'is' : 'are'} already past it` : ''}. Turn on "Stagger" to spread the next campaign.</span>${chipFor(cp, 'By')}</li>`);
  }
  const co2 = PL.filter(p => p.R.id === 'co2'), o2 = PL.filter(p => p.R.id === 'o2');
  if (s1.length) acts.push(`<li><span><b>Gas detectors.</b> The CO₂ detectors were last calibrated ${esc([...new Set(co2.map(p => fmtS(p.cal)))].join(', '))} and the O₂ monitors ${esc([...new Set(o2.map(p => fmtS(p.cal)))].join(', '))}. Riken Keiki says 6 months; BG RCI T 023 allows 4. Calibrate, then check again after 4 and 8 weeks.</span>${chipFor(s1, 'By')}</li>`);
  const ph = PL.filter(p => p.R.id === 'ph');
  if (ph.length) acts.push(`<li><span><b>pH analysers.</b> The monthly two-point buffer calibrations are the record that counts, not the yearly certificate. Find the logs for ${esc(ph.map(p => p.r.tag).join(' and '))}.</span>${chipFor(ph, 'By')}</li>`);
  const cor = PL.filter(p => p.R.id === 'cor');
  if (cor.length) acts.push(`<li><span><b>CO₂ accounting meters.</b> ${esc(cor.map(p => `${p.r.tag} ${fmtS(p.by)}`).join(', '))}. Isometric allows no more than 12 months; start monthly Heartbeat checks now so a failure puts weeks, not a year, in doubt.</span>${chipFor(cor, 'Next')}</li>`);
  const miss = ROWS.filter(r => !r.serial).length, dup = ROWS.filter(r => r.flags.some(f => /Same serial/.test(f))).map(r => r.tag);
  acts.push(`<li><span><b>Register.</b> ${pl(miss, 'record has', 'records have')} no serial number${dup.length ? `; ${esc(dup.join(' and '))} share a serial, so one entry is wrong` : ''}${co2.length ? '; confirm the 0–1,000 ppm range on the CO₂ detectors' : ''}.</span><span class="chip">Before the next certificate</span></li>`);
  $('#acts').innerHTML = acts.join('');
  $('#deadlines').innerHTML = `<span><b>${esc(fmt(CR15))}</b> about when Cabinet Resolution 15/2026 must be met, if its reported 1 Apr 2026 start holds</span>${auditList().length ? auditList().map(a => `<span><b>${esc(fmt(a.d))}</b> ${esc(auditWord(a))}</span>`).join('') + (MULTI && noAudit().length ? `<span>No ${esc(noAudit().join(' or '))} audit date yet</span>` : '') : '<span>No audit date set yet; a quality engineer or manager enters it on the Overview</span>'}`;
}

/* ---------- the timeline ---------- */
const chart = $('#chart'), tip = $('#tip');
let HITS = {};
const used = () => RULES.filter(R => PL.some(p => p.R === R));   // a site's register covers only some of the rules
function draw() {
  const W = chart.clientWidth; if (!W) return;
  const USED = used();
  const narrow = W < 640, LW = narrow ? 0 : 236, rowH = narrow ? 54 : 34;
  const t0 = new Date(T.getFullYear(), T.getMonth(), 1), t1 = PL[0].T1, x0 = LW + 14, x1 = W - 14;
  const X = d => x0 + (d - t0) / (t1 - t0) * (x1 - x0);
  // the date labels above the rows. Today sits on the top line; CR 15 beside it when close, else on the second.
  // Each audit goes on the second line, or on a line of its own below when it would meet another label, so the
  // labels never overlap and never cross Today's line; a dashed line is crossed only when there is no other room
  const tight = X(CR15) - X(T) < 160;
  const AUD = auditList().filter(a => a.d >= t0 && a.d < t1), first = AUD[0]?.d;
  const crAnchor = tight || (first && first < CR15) ? 'start' : 'end', crY = tight ? 15 : 33;
  const wid = t => t.length * 6.6 + 4, span = (x, t, anchor) => anchor === 'end' ? [x - 5 - wid(t), x - 5] : [x + 5, x + 5 + wid(t)];
  const taken = { 15: [span(X(T), 'Today', 'start')] };
  (taken[crY] ||= []).push(span(X(CR15), narrow ? 'CR 15' : 'CR 15/2026 deadline', crAnchor));
  const dashed = [[X(CR15), crY + 4]];   // x and where each dashed line starts
  const AL = AUD.map(a => {
    const x = X(a.d), text = narrow ? (MULTI ? a.name : 'Audit') : MULTI ? `${a.name} audit` : 'Audit';
    const pref = a.d < CR15 ? ['end', 'start'] : ['start', 'end'], rows = AUD.length + 1;
    const fits = (anchor, ty, strict) => {
      const [l, r] = span(x, text, anchor);
      return l >= 0 && r <= W && !(X(T) > l && X(T) < r) && !(taken[ty] || []).some(([tl, tr]) => l < tr && r > tl)
        && !(strict && dashed.some(([lx, from]) => from < ty && lx > l && lx < r));
    };
    let place = null;
    for (const strict of [true, false]) {
      for (let i = 0; i < rows && !place; i++) { const ty = 33 + 18 * i, an = pref.find(an => fits(an, ty, strict)); if (an) place = { ty, anchor: an }; }
      if (place) break;
    }
    place ||= { ty: 33, anchor: pref[0] };   // no room anywhere: its usual place
    (taken[place.ty] ||= []).push(span(x, text, place.anchor));
    dashed.push([x, place.ty + 4]);
    return { d: a.d, text, ...place };
  });
  const top = Math.max(50, ...AL.map(l => l.ty + 17)), H = top + USED.length * rowH + 30;
  chart.style.height = H + 'px';
  const parts = [], months = Math.round((t1 - t0) / (30.44 * DAY)), every = (x1 - x0) / months < 44 ? 2 : 1;
  for (let i = 0; i <= months; i++) {
    const d = new Date(t0.getFullYear(), t0.getMonth() + i, 1), x = X(d);
    parts.push(`<line x1="${x}" y1="${top - 4}" x2="${x}" y2="${H - 24}" stroke="var(--line)"/>`);
    if (i < months && i % every === 0) parts.push(`<text x="${x + 4}" y="${H - 8}" class="mut">${esc(d.toLocaleDateString('en-GB', { month: 'short' }))}${d.getMonth() === 0 || i === 0 ? ' ' + d.getFullYear() : ''}</text>`);
  }
  const mark = (d, label, short, anchor, col, dash, ty) => { const x = X(d); parts.push(`<line x1="${x}" y1="${ty + 4}" x2="${x}" y2="${H - 24}" stroke="${col}" stroke-width="1.5"${dash ? ' stroke-dasharray="4 4"' : ''}/><text x="${anchor === 'end' ? x - 5 : x + 5}" y="${ty}" text-anchor="${anchor}" class="gl">${esc(narrow ? short : label)}</text>`); };
  mark(T, 'Today', 'Today', 'start', 'var(--head)', false, 15);
  mark(CR15, 'CR 15/2026 deadline', 'CR 15', crAnchor, 'var(--mute)', true, crY);
  AL.forEach(l => mark(l.d, l.text, l.text, l.anchor, 'var(--acc)', true, l.ty));
  HITS = {};
  USED.forEach((R, gi) => {
    const yT = top + gi * rowH, y = narrow ? yT + rowH - 17 : yT + rowH / 2, ps = PL.filter(p => p.R === R);
    if (gi % 2) parts.push(`<rect x="0" y="${yT}" width="${W}" height="${rowH}" fill="var(--soft)" opacity=".45"/>`);
    const lab = `${R.label} (${ps.length})`;
    parts.push(narrow ? `<text x="4" y="${yT + 16}" class="gl hit" data-g="${R.id}">${esc(lab)}</text>` : `<text x="4" y="${y + 4.5}" class="gl hit" data-g="${R.id}">${esc(R.label)}</text><text x="${LW}" y="${y + 4.5}" text-anchor="end" class="mut">${ps.length}</text>`);
    parts.push(`<line x1="${x0}" y1="${y}" x2="${x1}" y2="${y}" stroke="var(--line)" stroke-width="1.5"/>`);
    if (OPT.checks && R.tick) { const first = ps.reduce((m, p) => (!m || p.by < m ? p.by : m), null); const busyD = ps.flatMap(p => [p.by, ...p.series]); for (let d = addM(first, 1); d < t1; d = addM(d, 1)) if (!busyD.some(b => Math.abs(b - d) < 8 * DAY)) parts.push(`<line x1="${X(d)}" y1="${y - 6}" x2="${X(d)}" y2="${y + 6}" stroke="var(--mute)" stroke-width="2"/>`); }
    const reg = {}; ps.forEach(p => { if (p.reg >= t0 && p.reg < t1) (reg[+p.reg] = reg[+p.reg] || []).push(p); });
    Object.keys(reg).forEach(k => { const x = X(new Date(+k)); parts.push(`<path d="M${x} ${y - 5} ${x + 5} ${y} ${x} ${y + 5} ${x - 5} ${y}Z" fill="var(--grey)" opacity=".85"/>`); });
    const fol = {}; ps.forEach(p => p.series.forEach(d => { (fol[+d] = fol[+d] || []).push(p); }));
    Object.keys(fol).forEach(k => { const n = fol[k].length, r = Math.min(9, 3 + Math.sqrt(n) * 1.5), id = `${R.id}|f|${k}`; HITS[id] = { R, d: new Date(+k), list: fol[k], kind: 'then' }; parts.push(`<circle cx="${X(new Date(+k))}" cy="${y}" r="${r}" fill="var(--card)" stroke="var(--mute)" stroke-width="1.6" class="hit" data-h="${esc(id)}"/>`); });
    const by = {}; ps.forEach(p => { (by[+p.by] = by[+p.by] || []).push(p); });
    Object.keys(by).forEach(k => { const L = by[k], n = L.length, r = Math.min(12, 4 + Math.sqrt(n) * 1.9), st = L.some(p => p.state === 'now') ? 'over' : L.some(p => p.state === 'soon') ? 'due' : 'ok', id = `${R.id}|b|${k}`; HITS[id] = { R, d: new Date(+k), list: L, kind: 'by' }; parts.push(`<circle cx="${X(new Date(+k))}" cy="${y}" r="${r}" fill="var(--${st})" stroke="var(--card)" stroke-width="1.5" class="hit" data-h="${esc(id)}"/>`); });
  });
  const svg = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">${parts.join('')}</svg>`;
  const old = chart.querySelector('svg'); if (old) old.remove();
  chart.insertAdjacentHTML('afterbegin', svg);
}
chart.addEventListener('pointermove', e => {
  const el = e.target.closest('[data-h]'); if (!el || e.pointerType === 'touch') { tip.hidden = true; return; }
  const h = HITS[el.dataset.h]; if (!h) { tip.hidden = true; return; }
  const tags = h.list.map(p => p.r.tag), more = tags.length > 8 ? ` and ${tags.length - 8} more` : '';
  tip.innerHTML = `<b>${esc(h.R.label)}</b><br>${h.kind === 'by' ? 'Calibrate by' : 'Then'} ${esc(fmt(h.d))}: ${esc(pl(h.list.length, 'instrument'))}<br><span class="mono">${esc(tags.slice(0, 8).join(', ') + more)}</span>`;
  tip.hidden = false;
  const b = chart.getBoundingClientRect(), x = Math.min(e.clientX - b.left + 14, b.width - tip.offsetWidth - 6), y = e.clientY - b.top + 14;
  tip.style.transform = `translate(${Math.max(6, x)}px,${y + tip.offsetHeight > b.height ? e.clientY - b.top - tip.offsetHeight - 10 : y}px)`;
});
chart.addEventListener('pointerleave', () => { tip.hidden = true; });
chart.addEventListener('click', e => { const el = e.target.closest('[data-h],[data-g]'); if (!el) return; const id = el.dataset.g || el.dataset.h.split('|')[0], d = SEC.querySelector('#g-' + id); if (d) { d.open = true; d.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); } });
const ro = new ResizeObserver(() => draw()); ro.observe(chart);

/* ---------- groups ---------- */
const months = n => n === 1 ? 'monthly' : `${n} months`;
function groups() {
  const open = new Set([...SEC.querySelectorAll('.grp[open]')].map(d => d.id));
  $('#groups').innerHTML = used().map(R => {
    const ps = PL.filter(p => p.R === R).sort((a, b) => a.by - b.by || a.r.tag.localeCompare(b.r.tag));
    const lo = ps[0].by, hi = ps[ps.length - 1].by, now = ps.filter(p => p.state === 'now').length;
    const st = now ? 'now' : ps.some(p => p.state === 'soon') ? 'soon' : 'later';
    const rows = ps.map(p => `<tr><td data-l="Tag" class="mono">${esc(p.r.tag)}</td><td data-l="Where">${esc((MULTI ? SITE_NAME[p.r.site] + ', ' : '') + (p.r.area || UNIT[p.r.unit]))}</td><td data-l="Last calibrated" class="d">${esc(fmt(p.cal))}</td><td data-l="Register date" class="d">${esc(fmt(p.reg))}</td><td data-l="Calibrate by" class="d"><span class="chip ${p.state}">${esc(fmt(p.by))}</span>${p.pulled ? `<span class="flag">Pulled before the ${esc(MULTI ? SITE_NAME[p.r.site] + ' ' : '')}audit</span>` : ''}</td><td data-l="Then" class="d">${esc(fmt(p.then))}${p.wave ? `<span class="flag">Wave ${p.wave}</span>` : ''}</td><td data-l="Check">${p.r.flags.map(f => `<span class="flag">${esc(f)}</span>`).join('') || '<span style="color:var(--mute)">None</span>'}</td></tr>`).join('');
    return `<details class="grp" id="g-${R.id}"${open.has('g-' + R.id) ? ' open' : ''}><summary><span class="gn"><b>${esc(R.label)}</b><span>${esc(R.makes)}, ${esc(pl(ps.length, 'instrument'))}</span></span><span class="gc"><span class="cls">${esc(R.cls)}</span>${esc(CLS[R.cls])}</span><span class="gi"><s>12</s> → <b>${esc(R.cls === 'A' ? 'monthly' : months(R.start))}</b><small>${R.ceil > R.start ? `up to ${esc(months(R.ceil))} with a clean history` : 'no extension'}</small></span><span class="gd"><span class="chip ${st}">${esc(lo === hi ? fmt(lo) : `${fmtS(lo)} – ${fmt(hi)}`)}</span><small>${now ? `${now} past the interval` : 'within the interval'}</small></span></summary>
      <div class="gbody"><ul class="basis">${R.basis.map(([k, t, s]) => `<li><em>${esc(k)}</em><span>${esc(t)} ${srcLinks(s)}</span></li>`).join('')}</ul>
      <p class="gnote"><b>Between calibrations:</b> ${esc(R.checks)}</p>${R.note ? `<p class="gnote"><b>Note:</b> ${esc(R.note)}</p>` : ''}
      <div class="scroll"><table class="stack"><thead><tr><th>Tag</th><th>Where</th><th>Last calibrated</th><th>Register date</th><th>Calibrate by</th><th>Then</th><th>Check</th></tr></thead><tbody>${rows}</tbody></table></div></div></details>`;
  }).join('');
}

/* ---------- static guidance ---------- */
const WEIGH = [
  ['Certificates never expire; intervals do', 'A certificate records one day. The owner sets and justifies the interval, and must review it with as-found data.', ['iso17025', 'g24']],
  ['Accredited on the calibration date', 'Accept a certificate only if the lab was ENAS-accredited for that parameter and range on the day, with as-found values and uncertainty on it.', ['etr01', 'cr15']],
  ['As-found values before adjustment', 'Put it in every purchase order. Without as-found numbers no interval can ever be extended, and a failure can\'t be dated.', ['iso17025', 'casrai']],
  ['A failure reaches back', 'A failed as-found puts everything since the last good check in doubt: gas alarm history, PSVs within ±10% of set, MRV tonnes, shipped CO₂ quality.', ['iso17025', 'g24']],
  ['Heartbeat is a check, not a calibration', 'Use it monthly between calibrations. It replaces the yearly calibration only if Isometric and the verifier agree in writing first.', ['ehsd', 'ieaghg', 'isometric']],
  ['Who can calibrate the Coriolis meters', 'No lab calibrates with CO₂ under CCUS conditions. A water calibration with transfer uncertainty works, but a lab abroad may clash with CR 15/2026\'s wording.', ['ieaghg', 'cr15']],
  ['Turndown sets the transmitter interval', 'A PMP51 at full span can go about 3 years; the same unit at 4:1 turndown about 9 months. Record each tag\'s URL and span.', ['pmp51', 'emerson']],
  ['Open questions to settle in writing', 'Whether CR 15/2026 covers CO₂ captured for injection and accepts foreign ILAC certificates; and the Fujairah injection meters, which the register doesn\'t list yet.', ['cr15', 'puro']],
];
$('#weigh').innerHTML = WEIGH.map(([h, t, s]) => `<div><h3>${esc(h)}</h3><p>${esc(t)} ${srcLinks(s)}</p></div>`).join('');
$('#srcs').innerHTML = Object.values(SRC).filter(s => s[1]).map(([n, u]) => `<li><a href="${esc(u)}" target="_blank" rel="noopener">${esc(n)}</a></li>`).join('') + '<li>Calibration certificate validity report and its five research notes (project docs)</li>';
$('#foot').textContent = `Dates are worked out today, ${fmt(T)}, from the ${OPTS.siteName || 'site'} register${MULTI ? 's' : ''} (${pl(ROWS.length, 'instrument')}). Suggested intervals are the report's synthesis, not quotations; where a maker publishes nothing, the page says so. ${MULTI ? 'Each site\'s audit date is the one' : 'The audit date is the one'} a quality engineer or manager entered on the Overview.`;

/* ---------- options ---------- */
SEC.querySelectorAll('.opt').forEach(b => b.addEventListener('click', () => {
  const k = b.dataset.o; OPT[k] = !OPT[k]; b.setAttribute('aria-pressed', String(OPT[k]));
  $('#optNote').textContent = OPT[k] ? NOTE[k] : '';
  update();
}));
function update() { plan(); brief(); draw(); groups(); }
update();
$('#optNote').textContent = NOTE.checks;
function syncAudit() {
  const b = $('.opt[data-o="audit"]'); if (!b) return;
  const list = auditList();
  b.querySelector('.audl').textContent = !list.length ? 'Ready for the audit (no date set)'
    : list.length === 1 ? `Ready for the ${MULTI ? list[0].name + ' ' : ''}${fmtS(list[0].d)} audit` : 'Ready for the audits';
  b.disabled = !list.length;
  if (!list.length && OPT.audit) { OPT.audit = false; b.setAttribute('aria-pressed', 'false'); $('#optNote').textContent = ''; }
}
syncAudit();
AUDITS = Object.fromEntries(OPTS.audits.map(a => [a.site, a.on ? P(a.on) : null])); syncAudit(); update();


/* ---------- Claude: briefing and questions ---------- */
const KB = `- Certificates have no built-in validity. ISO/IEC 17025 7.8.4.3 forbids a lab recommending an interval unless agreed with the customer. ILAC-G24:2022 and ISO 9001 7.1.5.2 put the interval on the owner, justified by risk and revised with as-found data. [ISO/IEC 17025; ILAC-G24]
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
function context() {
  const on = Object.keys(OPT).filter(k => OPT[k]).map(k => ({ checks: 'intermediate checks shown', stagger: 'December cluster staggered into waves of 8, 10 and 12 months', audit: 'calibrations pulled before the audit on ' + (auditList().map(a => fmt(a.d)).join(', ') || 'no date set'), extend: 'next cycle shown after two clean as-found results' }[k]));
  const groupsTxt = RULES.map(R => { const ps = PL.filter(p => p.R === R); return `${R.label} | ${R.makes} | class ${R.cls} | ${ps.length} instruments | interval now ${R.cls === 'A' ? 'monthly field calibration' : R.start + ' months'}, next step ${R.step}, ceiling ${R.ceil} | ${ps.filter(p => p.state === 'now').length} past the interval`; }).join('\n');
  const regTxt = PL.map(p => `${p.r.tag} | ${p.r.type} | ${p.r.make} | ${p.R.cls} | ${UNIT[p.r.unit]}${p.r.area ? ', ' + p.r.area : ''} | ${p.r.range} ${p.r.units} | last ${fmt(p.cal)} | register due ${fmt(p.reg)} | calibrate by ${fmt(p.by)} | then ${fmt(p.then)}${p.r.flags.length ? ' | ' + p.r.flags.join('; ') : ''}`).join('\n');
  return `You advise the quality and maintenance leads of the Holcim CO2 capture and liquefaction plant in the UAE (a 44.01 project) on calibration planning. Today is ${fmt(T)}.
Answer only from the evidence, plan and register below. Put the source in brackets after each claim, for example [Isometric] or [Validity report]. If the evidence does not cover something, say so plainly rather than guessing. Give dates as day month year. Keep answers under 220 words, in plain sentences or short lists starting with "- ". No headings, no bold, no tables.
Options applied to the plan: ${on.join('; ') || 'none'}.

EVIDENCE
${KB}

PLAN BY GROUP (label | makes | class | count | intervals | past the interval)
${groupsTxt}

REGISTER (tag | type | make | class | where | range | last calibrated | register due | calibrate by | then | flags)
${regTxt}`;
}
function render(el, text) {
  el.textContent = '';
  let ul = null;
  text.replace(/\*\*/g, '').replace(/^#+\s*/gm, '').split('\n').forEach(line => {
    const t = line.trim();
    if (!t) { ul = null; return; }
    if (/^[-•*]\s+/.test(t)) { if (!ul) { ul = document.createElement('ul'); el.append(ul); } const li = document.createElement('li'); li.textContent = t.replace(/^[-•*]\s+/, ''); ul.append(li); }
    else { ul = null; const p = document.createElement('p'); p.textContent = t; el.append(p); }
  });
}
let SAMPLE = null, aiState = 'pending', busy = false, ctrl = null;
const SUGG = ['When should the two Riken Keiki CO₂ detectors be calibrated, and what goes in between?', 'Can we stretch the PSVs past 12 months?', 'What does Isometric require for the Promass meters?', 'How should we spread the December cluster?', 'Which certificates count as valid under CR 15/2026?'];
const chat = [];
function aiUI() {
  const off = aiState === 'off';
  $('#aiOff').hidden = !off; $('#ask').hidden = off; $('#sugg').hidden = off; $('#log').hidden = off && !chat.length;
  $('#briefBtn').disabled = off || busy || aiState === 'pending';
  $('#send').disabled = busy || aiState !== 'ready';
  $('#briefState').textContent = off ? 'Needs the advisor service, which is not reachable here.' : '';
  $('#sugg').innerHTML = chat.length ? '' : SUGG.map(s => `<button type="button">${esc(s)}</button>`).join('');
}
$('#sugg').addEventListener('click', e => { const b = e.target.closest('button'); if (b && !busy && aiState === 'ready') ask(b.textContent); });
function bubble(cls, text) { const d = document.createElement('div'); d.className = 'msg ' + cls; if (cls === 'me') d.textContent = text; else render(d, text); $('#log').append(d); $('#log').scrollTop = $('#log').scrollHeight; return d; }
function failText(e) { return e && e.message ? e.message : 'The advisor could not answer just now. Try again.'; }
async function ask(q) {
  q = q.trim(); if (!q || busy || !SAMPLE) return;
  busy = true; chat.push({ role: 'user', content: q }); bubble('me', q); aiUI();
  const out = bubble('bot', 'Reading the report…');
  const msgs = chat.slice(-20);
  ctrl = new AbortController();
  try {
    const res = await SAMPLE(msgs, { onText: ({ text }) => { render(out, text); $('#log').scrollTop = $('#log').scrollHeight; }, signal: ctrl.signal, modelTier: 'default', cache: false });
    render(out, res.text); chat.push({ role: 'assistant', content: res.text });
  } catch (e) {
    out.classList.add('err'); render(out, (e && e.text ? e.text + '\n\n' : '') + failText(e)); chat.pop();
    if (e && e.code === 'not_granted') aiState = 'off';
  }
  busy = false; aiUI();
}
$('#ask').addEventListener('submit', e => { e.preventDefault(); const v = $('#q').value; $('#q').value = ''; ask(v); });
$('#q').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('#ask').requestSubmit(); } });
$('#briefBtn').addEventListener('click', async () => {
  if (busy || !SAMPLE) return;
  busy = true; aiUI();
  const out = $('#briefOut'); out.hidden = false; out.textContent = 'Writing…';
  try {
    const res = await SAMPLE('Write a briefing of about 180 words for the plant\'s quality and maintenance leads: where calibration stands today, the three most urgent actions with their dates, and one risk to watch. Plain sentences; a short "- " list for the actions is fine. Name sources in brackets.', { onText: ({ text }) => render(out, text), modelTier: 'default' });
    render(out, res.text);
  } catch (e) { render(out, failText(e)); if (e && e.code === 'not_granted') aiState = 'off'; }
  busy = false; aiUI();
});
aiUI();
SAMPLE = OPTS.ask ? async (input) => ({ text: await OPTS.ask(typeof input === 'string' ? [{ role: 'user', content: input }] : input) }) : null;
aiState = SAMPLE ? 'ready' : 'off'; aiUI();

  return () => { SEC.innerHTML = ''; };
}
