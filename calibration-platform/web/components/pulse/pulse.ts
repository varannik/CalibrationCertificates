// @ts-nocheck
// Ported from the Calibration Pulse prototype (artifact 24QMzpMBtVCN2fWdUGwn4B) by scripts in the dashboard work;
// imperative three.js code kept close to the original so the two stay comparable.
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { createInstrumentModels } from "./models";

export interface PulseRow { id: string; no: number; unit: string; area: string; tag: string; type: string; desc: string; make: string; range: string; units: string; cal: string; due: string; sn: boolean }
/** sites: the sites this page shows (the account's own, or the one picked in the sidebar); the others are not drawn. */
export interface PulseOptions { rows: PulseRow[]; sites: string[]; audit: string | null; focus: string | null; open: (id: string) => void }

/** Builds the rings, the plant model and the panel inside root; returns a cleanup that stops them. */
export function mountPulse(SEC, OPTS) {
  const STOP = new AbortController();
  const InstrumentModels = createInstrumentModels();
  // three.js 0.187 manages colour and uses physical light units; the prototype ran on r128 without either
  THREE.ColorManagement.enabled = false;
  const RENDERERS = [];
  const linear = r => { r.outputColorSpace = THREE.LinearSRGBColorSpace; RENDERERS.push(r); return r; };
  const legacyLight = l => { l.intensity *= Math.PI; return l; };

const D = OPTS.rows;
const DAY = 864e5, TAU = Math.PI * 2;
const T0 = new Date(); T0.setHours(0, 0, 0, 0);
const $ = id => SEC.querySelector('#' + id);
const parse = s => new Date(s + 'T00:00:00');
const add = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const addM = (d, m) => new Date(d.getFullYear(), d.getMonth() + m, d.getDate());
const dd = (a, b) => Math.round((b - a) / DAY);
const fmt = d => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const fmtS = d => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pl = (n, w) => `${n} ${n === 1 ? w : w + 's'}`;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = matchMedia('(pointer: coarse)').matches;
let AUDIT = null;   // audit day: entered on the page and kept in its shared data; none until someone sets it

/* status and interval policy by instrument class (calibration-validity report) */
/* 44.01 colour system: Jasper and Ochre carry status only; Olivine is in date. css = marks on light grounds, deep = lines on the Earth scene, fill/ink = badges */
const ST = { exp: { css: '#963e32', deep: 0xb4685c, l: 'Overdue', fill: '#eed3cd', ink: '#963e32' }, d30: { css: '#a77618', deep: 0xeacd9c, l: 'Due within 30 days', fill: '#efddb5', ink: '#835a06' }, ok: { css: '#b2be8b', deep: 0x9ead69, l: 'In date', fill: '#dcdfce', ink: '#414f1b' } };
const SK = ['exp', 'd30', 'ok'];
const stOf = d => d < 0 ? 'exp' : d <= 30 ? 'd30' : 'ok';
const CL = { S1: { name: 'Gas detector', m: 4 }, A: { name: 'pH analyser', m: 1 }, Q: { name: 'Quality analyser', m: 6 }, M: { name: 'CO₂ accounting meter', m: 12 }, S2: { name: 'Pressure relief valve', m: 12 }, P: { name: 'Process instrument', m: 12 }, I: { name: 'Indication-only gauge', m: 12 } };
const cls = r => r.type === 'Pressure Safety Valve' ? 'S2'
  : (r.type === 'Detector' && (r.units === 'PPM' || r.units === '% vol')) ? 'S1'
  : /Promass/.test(r.make) ? 'M'
  : (r.type === 'pH Analyzer' || (r.type === 'Detector' && r.units === 'pH')) ? 'A'
  : (r.type === 'Humidity Sensor' || (r.type === 'Detector' && r.units === 'mg/l')) ? 'Q'
  : r.type === 'Pressure Gauge' ? 'I' : 'P';
const months = r => r.c === 'Q' && /Honeywell/.test(r.make) ? 12 : CL[r.c].m;
D.forEach(r => { r.c = cls(r); r.d0 = parse(r.due); r.k = r.unit + '|' + r.area; });

/* hierarchy: site, unit, area, instrument */
const AN = {
  'C|Flue Gas Pre-Treatment': 'Flue gas pre-treatment', 'C|Treated Flue Gas': 'Treated flue gas', 'C|CO2 Absorber Section-1': 'Absorber section 1', 'C|CO2 Absorber Section-2': 'Absorber section 2',
  'C|Wash Water Section': 'Wash water', 'C|Co2 Stripper': 'CO₂ stripper', 'C|Co2 Stripper Overheads': 'Stripper overheads', 'C|Active Carbon Filter': 'Active carbon filter',
  'C|Lean Amine Tank': 'Lean amine tank', 'C|Container - 1': 'Container 1', 'C|Container - 2': 'Container 2', 'C|': 'Area not assigned',
  'L|Gas Washer': 'Gas washer', 'L|CO2 Balloon': 'CO₂ balloon', 'L|CO2 Compressor': 'CO₂ compressor', 'L|ACF Dryer': 'ACF dryer',
  'L|CO2 Condenser': 'CO₂ condenser', 'L|CO2 Reboiler': 'CO₂ reboiler', 'L|Evaporator': 'Evaporator', 'L|Storage Tank': 'Storage tank'
};
const AS = { 'C|Flue Gas Pre-Treatment': 'Pre-treatment', 'C|Treated Flue Gas': 'Treated gas', 'C|CO2 Absorber Section-1': 'Absorber 1', 'C|CO2 Absorber Section-2': 'Absorber 2', 'C|Co2 Stripper': 'Stripper', 'C|Co2 Stripper Overheads': 'Overheads', 'C|Active Carbon Filter': 'Carbon filter', 'C|Lean Amine Tank': 'Lean amine', 'C|': 'No area', 'L|CO2 Balloon': 'Balloon', 'L|CO2 Compressor': 'Compressor', 'L|CO2 Condenser': 'Condenser', 'L|CO2 Reboiler': 'Reboiler' };
const AREAS = {};
D.forEach(r => (AREAS[r.k] = AREAS[r.k] || []).push(r));
const unitNode = (u, name) => {
  const keys = Object.keys(AN).filter(k => k.startsWith(u + '|') && AREAS[k]).concat(Object.keys(AREAS).filter(k => k.startsWith(u + '|') && !AN[k]));
  return { id: u, name, kind: 'unit', children: keys.map(k => ({ id: k, name: AN[k] || k.split('|')[1] || 'Area not assigned', short: AS[k], kind: 'area', children: AREAS[k].slice().sort((a, b) => a.tag.localeCompare(b.tag)).map(r => ({ id: 'i' + r.no, name: r.tag, kind: 'inst', r, children: [] })) })) };
};
// only the sites this page shows: a site outside the person's access gets no ring, no model and no label
const SHOWN = new Set((OPTS.sites ?? ['holcim', 'fujairah']).map(x => (x === 'fujairah' ? 'fuj' : x)));
const UNIT_SITE = { C: 'holcim', L: 'holcim', F: 'fuj' };
const shows = u => SHOWN.has(UNIT_SITE[u]);
const SITES = [
  { id: 'holcim', name: 'Holcim', what: 'CO₂ capture and liquefaction', kind: 'site', children: [unitNode('C', 'Carbon capture'), unitNode('L', 'Liquefaction')] },
  { id: 'fuj', name: 'Fujairah', what: 'CO₂ injection', kind: 'site', children: [{ id: 'F', name: 'CO₂ injection', kind: 'unit', children: [] }] }
].filter(x => SHOWN.has(x.id));
const ROOT = { id: 'root', name: SITES.length === 1 ? SITES[0].name : 'All sites', kind: 'root', children: SITES };
const PAIR = SITES.length > 1; // two rings side by side at the top level
const BY = {};
(function link(n, p) { n.parent = p; BY[n.id] = n; n.children.forEach(c => link(c, n)); })(ROOT, null);
const LV = new Map();
const leaves = n => { if (n.kind === 'inst') return [n.r]; if (!LV.has(n)) LV.set(n, n.children.flatMap(leaves)); return LV.get(n); };
const siteOf = n => { while (n && n.kind !== 'site') n = n.parent; return n; };
const depth = n => n.kind === 'root' ? 0 : n.kind === 'unit' ? 1 : 2;

/* state */
let focus = ROOT, sel = null, off = 0, hovNode = null, ringHov = null;
const VD = () => add(T0, off);
const dTo = r => dd(VD(), r.d0);
const cnt = list => { const c = { exp: 0, d30: 0, ok: 0 }; list.forEach(r => c[stOf(dTo(r))]++); return c; };
const dayTxt = d => d < 0 ? `overdue by ${pl(-d, 'day')}` : d === 0 ? 'due that day' : `due in ${pl(d, 'day')}`;
const amp = d => d < 0 ? 0.72 + 0.28 * Math.min(1, -d / 90) : d <= 30 ? 0.6 - 0.25 * d / 30 : d <= 90 ? 0.35 - 0.2 * (d - 30) / 60 : d <= 180 ? 0.15 - 0.09 * (d - 90) / 90 : 0.06;
const summary = n => { const L = leaves(n), c = cnt(L); if (!L.length) return 'Register not loaded yet'; if (c.exp) return `${c.exp} overdue of ${L.length}`; const nx = L.reduce((m, r) => Math.min(m, dTo(r)), 1e9); return `${L.length} in date, next due ${fmtS(add(VD(), nx))}`; };

/* ---------- 3D rings ---------- */
const stage = $('stage'), lay = $('lay'), tip = $('tip');
let GL = true;
if (GL) { try { const c = document.createElement('canvas'), gl = c.getContext('webgl2') || c.getContext('webgl'); GL = !!gl; gl?.getExtension('WEBGL_lose_context')?.loseContext(); } catch (e) { GL = false; } } // the test context is released at once: browsers cap live contexts
const WM = 0.4, DUE = 0.6, GREY = [0.455, 0.435, 0.369];
const rgb = h => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255];
/* status on the light grounds: olivine-600, ochre, jasper (the pale deep-ground tints would vanish) */
const LST = { exp: 0x963e32, d30: 0xa77618, ok: 0x6f7f35 };
const SC = { exp: rgb(LST.exp), d30: rgb(LST.d30), ok: rgb(LST.ok) };
const smooth = (e0, e1, x) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };

let R3 = null, scene = null, cam = null, world = null;
const circles = [];
function initGL() {
  R3 = linear(new THREE.WebGLRenderer({ canvas: $('cv'), antialias: true, alpha: true }));
  R3.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  R3.setClearColor(0x000000, 0);
  scene = new THREE.Scene();
  cam = new THREE.PerspectiveCamera(30, 1, 10, 20000);
  world = new THREE.Group();
  scene.add(world);
}
function newCircle(node) {
  const kids = node.children, n = leaves(node).length;
  const C = { node, n, empty: !n, group: new THREE.Group(), mats: [], pick: [], alpha: 0, tA: 1, sc: 1, tS: 1, R: 0, cx: 0, cy: 0, labels: [], hov: -1 };
  if (!n) C.slices = [{ node: kids[0] || node, a0: 0, a1: TAU, leaves: [] }];
  else {
    const w = kids.map(k => Math.max(leaves(k).length, n * 0.035)), W = w.reduce((s, x) => s + x, 0);
    let a = 0;
    C.slices = kids.map((k, i) => { const a0 = a; a += w[i] / W * TAU; return { node: k, a0, a1: a, leaves: leaves(k) }; });
  }
  const rot = -(C.slices[0].a1 - C.slices[0].a0) / 2;
  C.slices.forEach(s => { s.a0 += rot; s.a1 += rot; s.am = (s.a0 + s.a1) / 2; const L = s.leaves.length; s.la = s.leaves.map((r, j) => [s.a0 + (s.a1 - s.a0) * j / L, s.a0 + (s.a1 - s.a0) * (j + 1) / L]); });
  let sd = 9;
  const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647;
  C.lines = [];
  C.slices.forEach((s, si) => { const list = s.leaves.length ? s.leaves : C.empty ? [null] : []; list.forEach(r => C.lines.push({ r, si, a0: s.a0, a1: s.a1, n: list.length, k1: 4 + rnd() * 3, k2: 10 + rnd() * 6, k3: 24 + rnd() * 10, w1: 0.3 + rnd() * 0.4, w2: 0.5 + rnd() * 0.5, w3: 1.2 + rnd() * 0.8, p1: rnd() * TAU, p2: rnd() * TAU, p3: rnd() * TAU, z: (rnd() - 0.5) * 8, amp: 0, ampT: 0, c: [0, 0, 0] })); });
  C.cg = document.createElement('div'); C.cg.className = 'cg'; lay.appendChild(C.cg);
  world.add(C.group);
  targets(C);
  return C;
}
function targets(C) { C.lines.forEach(L => { L.ampT = L.r ? amp(dTo(L.r)) : 0.03; L.st = L.r ? stOf(dTo(L.r)) : 'ok'; }); C.order = C.lines.slice().sort((a, b) => a.ampT - b.ampT); assignVO(C); }
function assignVO(C) { if (!C.tk) return; let nv = 0; C.order.forEach(L => { L.vo = nv; nv += C.tk * 2 * (L.P - 1); }); }
function buildGeo(C) {
  C.group.children.slice().forEach(o => { C.group.remove(o); o.traverse(x => { if (x.geometry) x.geometry.dispose(); }); });
  C.mats.forEach(m => m.dispose());
  C.mats = []; C.pick = [];
  const R = C.R, g = C.group;
  const MT = (m, op) => { m.userData.op = op; m.transparent = true; m.depthWrite = false; m.depthTest = false; C.mats.push(m); return m; };
  const put = (o, ro, parent) => { o.renderOrder = ro; o.frustumCulled = false; (parent || g).add(o); return o; };
  const arcPts = (r, a0, a1, z) => { const n = Math.max(8, Math.ceil(Math.abs(a1 - a0) / TAU * 256)), p = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; p.push(new THREE.Vector3(r * Math.sin(a), r * Math.cos(a), z || 0)); } return p; };
  // a dashed ring drawn as short bands: WebGL draws lines one pixel wide, too faint for the due-date ring
  const dashRing = (r, w, dash, gap, color, op, ro) => {
    const n = Math.max(12, Math.round(TAU * r / (dash + gap))), step = TAU / n, on = step * dash / (dash + gap), pos = [];
    const at = (a, rr) => [rr * Math.sin(a), rr * Math.cos(a), 0];
    for (let k = 0; k < n; k++) for (let j = 0; j < 3; j++) {
      const a0 = k * step + on * j / 3, a1 = k * step + on * (j + 1) / 3;
      const A = at(a0, r - w / 2), B = at(a0, r + w / 2), Cc = at(a1, r - w / 2), D = at(a1, r + w / 2);
      pos.push(...A, ...B, ...Cc, ...Cc, ...B, ...D);
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    return put(new THREE.Mesh(geo, MT(new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }), op)), ro);
  };
  const line = (pts, color, op, dash, ro) => { const geo = new THREE.BufferGeometry().setFromPoints(pts); const l = new THREE.Line(geo, MT(dash ? new THREE.LineDashedMaterial({ color, dashSize: dash[0], gapSize: dash[1] }) : new THREE.LineBasicMaterial({ color }), op)); if (dash) l.computeLineDistances(); return put(l, ro || 2); };
  /* centre: disk, dot grid and rings */
  put(new THREE.Mesh(new THREE.CircleGeometry(0.6 * R, 96), MT(new THREE.MeshBasicMaterial({ color: 0xffffff }), 0.72)), 0);
  const dots = [], sp = Math.max(5, R * 0.05);
  for (let y = -0.56 * R, row = 0; y <= 0.56 * R; y += sp * 0.866, row++) for (let x = -0.56 * R + (row % 2 ? sp / 2 : 0); x <= 0.56 * R; x += sp) if (x * x + y * y < (0.54 * R) ** 2) dots.push(x, y, 0);
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.Float32BufferAttribute(dots, 3));
  put(new THREE.Points(dg, MT(new THREE.PointsMaterial({ color: 0xd4c6ab, size: 1.6, sizeAttenuation: false }), 0.9)), 1);
  line(arcPts(0.6 * R, 0, TAU), 0xbeb290, 0.95);
  line(arcPts(0.57 * R, 0, TAU), 0xd4c6ab, 0.8);
  /* slices */
  const multi = C.slices.length > 1;
  C.slices.forEach((s, i) => {
    const gap = multi ? Math.min(0.012, (s.a1 - s.a0) * 0.12) : 0;
    const geo = new THREE.RingGeometry(0.665 * R, 0.94 * R, Math.max(6, Math.ceil((s.a1 - s.a0) / TAU * 180)), 1, Math.PI / 2 - s.a1 + gap, s.a1 - s.a0 - 2 * gap);
    s.mat = MT(new THREE.MeshBasicMaterial({ color: 0xffffff }), C.empty ? 0.35 : 0.6);
    s.mesh = put(new THREE.Mesh(geo, s.mat), 1);
    s.mesh.userData.si = i; C.pick.push(s.mesh);
    if (C.empty) { line(arcPts(0.94 * R, s.a0, s.a1), 0x989077, 0.85, [5, 5]); line(arcPts(0.665 * R, s.a0, s.a1), 0x989077, 0.85, [5, 5]); }
    else { line(arcPts(0.94 * R, s.a0 + gap, s.a1 - gap), 0xbeb290, 0.9); line(arcPts(0.665 * R, s.a0 + gap, s.a1 - gap), 0xd4c6ab, 0.9); }
    if (multi) line([new THREE.Vector3(0.6 * R * Math.sin(s.a0), 0.6 * R * Math.cos(s.a0), 0), new THREE.Vector3(1.0 * R * Math.sin(s.a0), 1.0 * R * Math.cos(s.a0), 0)], 0xbeb290, 0.9);
  });
  /* inner ring: one tick per instrument in its status colour */
  C.stMat = {};
  SK.forEach(k => { C.stMat[k] = MT(new THREE.MeshBasicMaterial({ color: LST[k] }), 0.95); });
  C.ticks = [];
  C.slices.forEach(s => s.leaves.forEach((r, j) => {
    const [a0, a1] = s.la[j], gp = Math.min(0.006, (a1 - a0) * 0.18);
    const m = put(new THREE.Mesh(new THREE.RingGeometry(0.612 * R, 0.648 * R, Math.max(2, Math.ceil((a1 - a0) / TAU * 220)), 1, Math.PI / 2 - a1 + gp, a1 - a0 - 2 * gp), C.stMat.ok), 2);
    m.userData.r = r; C.ticks.push(m);
  }));
  /* HUD ticks, base ring, due ring, outer guide */
  const tk = [];
  for (let i = 0; i < 120; i++) { const a = i / 120 * TAU, l = i % 10 === 0 ? 0.05 : 0.022; tk.push(0.955 * R * Math.sin(a), 0.955 * R * Math.cos(a), 0, (0.955 + l) * R * Math.sin(a), (0.955 + l) * R * Math.cos(a), 0); }
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(tk, 3));
  put(new THREE.LineSegments(tg, MT(new THREE.LineBasicMaterial({ color: 0xbeb290 }), 0.9)), 2);
  line(arcPts(R, 0, TAU), 0x6f7f35, 0.9);
  dashRing(R + 2 + WM * R * DUE, 2.6, 7, 5, 0x2c3910, 0.92, 4); // the due-date ring: waves that cross it are overdue
  line(arcPts(R * 1.44, 0, TAU), 0xd4c6ab, 0.9, [2, 8]);
  /* waves: one line per instrument across its slice, plus a net between neighbouring lines */
  C.thick = C.n && C.n <= 30 ? 3 : 1; C.tk = Math.max(2, C.thick);
  let nv = 0, npt = 0;
  C.lines.forEach(L => { L.P = Math.max(14, Math.ceil((L.a1 - L.a0) / TAU * 320)); L.po = npt; nv += C.tk * 2 * (L.P - 1); npt += L.P; });
  assignVO(C);
  C.pts = new Float32Array(npt * 3);
  const lg = new THREE.BufferGeometry();
  lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nv * 3), 3));
  lg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(nv * 3), 3));
  C.wl = put(new THREE.LineSegments(lg, MT(new THREE.LineBasicMaterial({ vertexColors: true }), 0.82)), 3);
  C.pairs = [];
  let ns = 0;
  for (let i = 0; i + 1 < C.lines.length; i++) if (C.lines[i].si === C.lines[i + 1].si && C.lines[i].P > 8) { C.pairs.push(i); ns += Math.floor((C.lines[i].P - 4) / 8) + 1; }
  C.net = null;
  if (ns) {
    const ng = new THREE.BufferGeometry();
    ng.setAttribute('position', new THREE.BufferAttribute(new Float32Array(ns * 6), 3));
    ng.setAttribute('color', new THREE.BufferAttribute(new Float32Array(ns * 6), 3));
    C.net = put(new THREE.LineSegments(ng, MT(new THREE.LineBasicMaterial({ vertexColors: true }), 0.7)), 3);
  }
  recolor(C);
  buildLabels(C);
}
function recolor(C) { if (C.ticks) C.ticks.forEach(m => { m.material = C.stMat[stOf(dTo(m.userData.r))]; }); }
function waves(C, t, ka) {
  const R = C.R, Wm = WM * R, pts = C.pts, TK = C.tk;
  const pos = C.wl.geometry.attributes.position.array, col = C.wl.geometry.attributes.color.array;
  C.lines.forEach((L, li) => {
    L.amp += (L.ampT - L.amp) * ka;
    const a = L.amp, grey = !L.r, c = grey ? GREY : SC[L.st], s = C.slices[L.si];
    let b = grey ? 0.5 : L.st === 'ok' ? 0.7 : L.st === 'd30' ? 0.85 : 1;   // strength on the light ground: under 1 fades toward white, over 1 darkens
    if (!grey && a > 0.62 && !reduce) b *= 0.85 + 0.15 * Math.sin(t * 6 + li * 1.3);
    if (L.si === C.hov || s.node === hovNode || (sel && L.r === sel.r)) b = Math.min(1.3, b * 1.3);
    const tone = v => b <= 1 ? 1 - (1 - v) * b : v * (2 - b);
    const cr = tone(c[0]), cg = tone(c[1]), cb = tone(c[2]);
    L.c[0] = cr; L.c[1] = cg; L.c[2] = cb;
    const span = L.a1 - L.a0, P = L.P;
    for (let j = 0, q = L.po * 3; j < P; j++, q += 3) {
      const x = j / (P - 1), tl = span * x, th = L.a0 + tl;
      const env = smooth(0, 0.14, x) * smooth(0, 0.14, 1 - x);
      const n = 0.55 * Math.sin(L.k1 * tl + L.w1 * t + L.p1) + 0.3 * Math.sin(L.k2 * tl - L.w2 * t + L.p2) + 0.15 * (0.4 + a) * Math.sin(L.k3 * tl + L.w3 * t + L.p3);
      const u = 0.5 + 0.5 * n;
      pts[q] = R + 2 + env * (Wm * a * (0.55 + 0.45 * u) + 1.4 * u); pts[q + 1] = Math.sin(th); pts[q + 2] = Math.cos(th);
    }
    let k = L.vo * 3;
    for (let cc = 0; cc < TK; cc++) {
      const ro = (cc - (TK - 1) / 2) * (C.thick > 1 || L.st === 'exp' ? 1.1 : 0);
      for (let j = 0, q = L.po * 3; j < P - 1; j++, q += 3) {
        const r0 = pts[q] + ro, r1 = pts[q + 3] + ro;
        pos[k] = r0 * pts[q + 1]; pos[k + 1] = r0 * pts[q + 2]; pos[k + 2] = L.z;
        pos[k + 3] = r1 * pts[q + 4]; pos[k + 4] = r1 * pts[q + 5]; pos[k + 5] = L.z;
        col[k] = cr; col[k + 1] = cg; col[k + 2] = cb; col[k + 3] = cr; col[k + 4] = cg; col[k + 5] = cb;
        k += 6;
      }
    }
  });
  C.wl.geometry.attributes.position.needsUpdate = true; C.wl.geometry.attributes.color.needsUpdate = true;
  if (!C.net) return;
  const np = C.net.geometry.attributes.position.array, nc = C.net.geometry.attributes.color.array;
  let k = 0;
  C.pairs.forEach(i => {
    const A = C.lines[i], B = C.lines[i + 1];
    for (let j = 0; j + 3 < A.P; j += 8) {
      const qa = (A.po + j) * 3, qb = (B.po + j + 3) * 3;
      np[k] = pts[qa] * pts[qa + 1]; np[k + 1] = pts[qa] * pts[qa + 2]; np[k + 2] = A.z;
      np[k + 3] = pts[qb] * pts[qb + 1]; np[k + 4] = pts[qb] * pts[qb + 2]; np[k + 5] = B.z;
      nc[k] = 1 - (1 - A.c[0]) * 0.45; nc[k + 1] = 1 - (1 - A.c[1]) * 0.45; nc[k + 2] = 1 - (1 - A.c[2]) * 0.45; nc[k + 3] = 1 - (1 - B.c[0]) * 0.45; nc[k + 4] = 1 - (1 - B.c[1]) * 0.45; nc[k + 5] = 1 - (1 - B.c[2]) * 0.45;
      k += 6;
    }
  });
  C.net.geometry.attributes.position.needsUpdate = true; C.net.geometry.attributes.color.needsUpdate = true;
}

/* ---------- labels ---------- */
let labelsOut = true, useShort = false;
function buildLabels(C) {
  C.cg.innerHTML = ''; C.labels = [];
  const mk = (cls, x, y, ax, ay, pri) => { const el = document.createElement('div'); el.className = 'lb ' + cls; C.cg.appendChild(el); const l = { el, x, y, ax, ay, pri, w: 0, h: 0 }; C.labels.push(l); return l; };
  C.cl = mk('cl', 0, 0, 0.5, 0.5, 100);
  C.cl.el.style.fontSize = Math.max(12, Math.min(15, C.R * 0.075)) + 'px';
  C.slices.forEach(s => {
    const rr = 1.47 * C.R, sx = Math.sin(s.am), cy = Math.cos(s.am);
    s.lb = mk('sl', rr * sx, rr * cy, sx > 0.3 ? 0 : sx < -0.3 ? 1 : 0.5, cy > 0.3 ? 1 : cy < -0.3 ? 0 : 0.5, 0);
    s.lb.out = true;
  });
  labelText(C);
}
function labelText(C) {
  const node = C.node, L = leaves(node), c = cnt(L);
  C.cl.el.innerHTML = C.empty ? `<b>${esc(siteOf(node) ? siteOf(node).name : node.name)}</b><span>${esc(node.kind === 'site' ? node.what : node.name)}<br>register not loaded yet</span>`
    : `<b>${esc(node.name)}</b><em>${c.exp}</em><span>overdue of ${L.length}</span>`;
  C.cl.w = 0;
  C.slices.forEach(s => {
    const n = s.node;
    if (n.kind === 'inst') { const d = dTo(n.r); s.lb.el.innerHTML = `<b class="tag">${esc(n.r.tag)}</b><span>${d < 0 ? 'overdue ' + pl(-d, 'day') : 'due ' + fmtS(n.r.d0)}</span>`; s.lb.pri = 50 - Math.max(-40, Math.min(40, d / 10)); }
    else { const LL = leaves(n), cc = cnt(LL); s.lb.el.innerHTML = `<b>${esc(useShort && n.short ? n.short : n.name)}</b><span>${LL.length ? (cc.exp ? `${cc.exp} overdue of ${LL.length}` : cc.d30 ? `${cc.d30} due within 30 days` : `${LL.length} in date`) : 'no register yet'}</span>`; s.lb.pri = 10 + cc.exp * 2 + cc.d30; }
    s.lb.w = 0;
  });
}
const PV = GL ? new THREE.Vector3() : null;
function placeLabels() {
  const W = stage.clientWidth, H = stage.clientHeight, all = [];
  circles.forEach(C => {
    C.cg.style.opacity = C.alpha.toFixed(3);
    C.labels.forEach(l => {
      if (C.leaving && l !== C.cl) { l.el.style.visibility = 'hidden'; return; }
      if (l.el.parentNode && !l.w) { l.w = l.el.offsetWidth; l.h = l.el.offsetHeight; }
      PV.set(l.x, l.y, 0); C.group.localToWorld(PV); PV.project(cam);
      l.px = (PV.x + 1) / 2 * W - l.w * l.ax; l.py = (1 - PV.y) / 2 * H - l.h * l.ay;
      l.skip = !!l.out && !labelsOut;
      all.push(l);
    });
  });
  const kept = [];
  all.sort((a, b) => b.pri - a.pri).forEach(l => {
    const ok = !l.skip && l.px >= 4 && l.py >= 4 && l.px + l.w <= W - 4 && l.py + l.h <= H - 4 && !kept.some(k => l.px < k.px + k.w + 6 && l.px + l.w + 6 > k.px && l.py < k.py + k.h + 2 && l.py + l.h + 2 > k.py);
    if (ok) kept.push(l);
    l.el.style.transform = `translate(${Math.round(l.px)}px,${Math.round(l.py)}px)`;
    l.el.style.visibility = ok ? 'visible' : 'hidden';
  });
}

/* ---------- layout, navigation and the live loop ---------- */
function layout() {
  if (!GL) return;
  const W = stage.clientWidth, narrow = W < 480, top = focus.kind === 'root';
  const duo = getComputedStyle($('duo')).gridTemplateColumns.trim().split(/\s+/).length > 1;
  // wide screens: as tall as the window allows with the date controls and the colour key still in view
  const room = innerHeight - (stage.getBoundingClientRect().top + scrollY) - $('time').offsetHeight - $('legend').offsetHeight - 50;
  const H = !narrow ? Math.round(Math.max(380, Math.min(700, room))) : Math.round(top && PAIR ? W * 2.05 : W * 1.04);
  stage.style.height = H + 'px';
  R3.setSize(W, H, false);
  cam.aspect = W / H; cam.position.set(0, 0, (H / 2) / Math.tan(15 * Math.PI / 180)); cam.lookAt(0, 0, 0); cam.updateProjectionMatrix();
  labelsOut = !narrow || top;
  const short = W < 760;
  if (short !== useShort) { useShort = short; circles.forEach(C => { if (C.labels.length) labelText(C); }); }
  const live = circles.filter(C => !C.leaving);
  if (top && PAIR) {
    const side = W / H >= 0.85;
    const R = side ? Math.min((W / 4 - 14) / 1.42, (H / 2 - 66) / 1.47) : Math.min((W / 2 - 14) / 1.42, (H / 4 - 44) / 1.47);
    live.forEach((C, i) => { C.cx = side ? (i ? W / 4 : -W / 4) : 0; C.cy = side ? 0 : (i ? -H / 4 : H / 4); setR(C, R); });
  } else {
    const R = narrow ? Math.min((W / 2 - 12) / 1.42, (H / 2 - 12) / 1.42) : Math.min((W / 2 - (short ? 104 : 150)) / 1.47, (H / 2 - 66) / 1.47);
    live.forEach(C => { C.cx = 0; C.cy = 0; setR(C, R); });
  }
  $('hint').textContent = top ? `${coarse ? 'Tap' : 'Click'} a slice to open that unit.` : focus.kind === 'unit' ? `${coarse ? 'Tap' : 'Click'} a slice to open that area, or the centre to go back.` : `${coarse ? 'Tap' : 'Click'} a slice for that instrument, or the centre to go back.`;
  if (M3) modelLayout(duo ? H : Math.round(Math.max(320, Math.min(560, mstage.clientWidth * 0.86))));
}
function setR(C, R) { R = Math.max(40, Math.round(R)); if (C.R !== R) { C.R = R; buildGeo(C); } }
function go(node) {
  if (node === focus) return;
  const down = depth(node) > depth(focus);
  focus = node; sel = null; hovNode = null; tip.hidden = true;
  if (GL) {
    circles.forEach(C => { C.leaving = true; C.tA = 0; C.tS = down ? 1.45 : 0.6; });
    (node.kind === 'root' ? node.children : [node]).forEach(n => { const C = newCircle(n); C.sc = down ? 0.55 : 1.5; C.tS = 1; C.alpha = 0; C.tA = 1; circles.push(C); });
    layout();
  }
  crumbs(); panel(); modelFocus();
}
let tilt = { x: 0, y: 0, tx: 0, ty: 0 }, last = performance.now(), tt = 0, onScreen = true;
function loop(now) {
  if (STOP.signal.aborted) return;
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (document.hidden) return;
  tt += dt * (reduce ? 0.15 : 1);
  if (M3 && mOn) modelFrame(dt, tt);
  if (!onScreen) return;
  tilt.x += (tilt.tx - tilt.x) * Math.min(1, dt * 3); tilt.y += (tilt.ty - tilt.y) * Math.min(1, dt * 3);
  world.rotation.y = tilt.x * 0.22 + (reduce ? 0 : Math.sin(tt * 0.23) * 0.035);
  world.rotation.x = tilt.y * 0.18 + (reduce ? 0 : Math.cos(tt * 0.19) * 0.03);
  const kk = Math.min(1, dt * 6), ka = Math.min(1, dt * 2.2);
  for (let ci = circles.length - 1; ci >= 0; ci--) {
    const C = circles[ci];
    C.alpha += (C.tA - C.alpha) * kk; C.sc += (C.tS - C.sc) * kk;
    if (C.leaving && C.alpha < 0.02) { world.remove(C.group); C.group.traverse(x => { if (x.geometry) x.geometry.dispose(); }); C.mats.forEach(m => m.dispose()); C.cg.remove(); circles.splice(ci, 1); continue; }
    C.group.position.set(C.cx, C.cy, 0); C.group.scale.setScalar(C.sc);
    C.mats.forEach(m => { m.opacity = m.userData.op * C.alpha; });
    C.slices.forEach((s, i) => { if (s.mat) s.mat.color.setHex(s.node === sel ? 0xc7cead : (i === C.hov || s.node === hovNode) ? 0xdcdfce : 0xffffff); });
    if (C.wl) waves(C, tt, ka);
  }
  R3.render(scene, cam);
  placeLabels();
}

/* hit testing */
const RC = GL ? new THREE.Raycaster() : null, ND = GL ? new THREE.Vector2() : null, PL = GL ? new THREE.Plane() : null;
function hit(e) {
  const b = stage.getBoundingClientRect();
  ND.set((e.clientX - b.left) / b.width * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1);
  RC.setFromCamera(ND, cam);
  for (const C of circles) {
    if (C.leaving || !C.R) continue;
    const n = new THREE.Vector3(0, 0, 1).applyQuaternion(C.group.getWorldQuaternion(new THREE.Quaternion()));
    PL.setFromNormalAndCoplanarPoint(n, C.group.getWorldPosition(new THREE.Vector3()));
    const p = RC.ray.intersectPlane(PL, new THREE.Vector3()); if (!p) continue;
    C.group.worldToLocal(p);
    const r = Math.hypot(p.x, p.y) / C.R;
    if (r < 0.6) return { C, centre: true };
    if (r > 1.46) continue;
    const a = Math.atan2(p.x, p.y);
    const si = C.slices.findIndex(s => ((a - s.a0) % TAU + TAU) % TAU < s.a1 - s.a0);
    if (si >= 0) return { C, si };
  }
  return null;
}
function tipHTML(h) {
  if (h.centre) return h.C.node.kind === 'root' || depth(focus) === 0 ? `<b>${esc(h.C.node.name)}</b><br><span class="m">${esc(summary(h.C.node))}</span>` : `<span class="m">Back to ${esc(focus.parent.kind === 'site' ? 'all sites' : focus.parent.name)}</span>`;
  const n = h.C.slices[h.si].node;
  if (h.C.empty) return `<b>${esc(siteOf(n).name)}: ${esc(n.name)}</b><br><span class="m">Register not loaded yet</span>`;
  if (n.kind === 'inst') { const r = n.r, d = dTo(r); return `<b class="tag">${esc(r.tag)}</b> <span class="m">${esc(r.type)}</span><br>${esc(CL[r.c].name)}, every ${pl(months(r), 'month')}<br>Last calibrated ${fmt(parse(r.cal))}<br>Due ${fmt(r.d0)}: ${dayTxt(d)}` + (r.fl || []).map(f => `<span class="fl">${esc(f)}</span>`).join(''); }
  const L = leaves(n), c = cnt(L);
  return `<b>${esc(n.name)}</b><br>${pl(L.length, 'instrument')}: ${c.exp} overdue, ${c.d30} due within 30 days<br><span class="m">${coarse ? 'Tap' : 'Click'} to open</span>`;
}
function act(h) {
  if (!h) return;
  if (h.centre) { if (depth(focus) > 0) go(focus.parent.kind === 'site' ? ROOT : focus.parent); return; }
  const n = h.C.slices[h.si].node;
  if (h.C.empty || (!leaves(n).length)) return;
  if (n.kind === 'inst') { sel = sel === n ? null : n; panel(); modelFocus(); return; }
  go(n);
}
if (GL) {
  try {
    initGL();
    let down = null;
    stage.addEventListener('pointermove', e => {
      const b = stage.getBoundingClientRect();
      if (e.pointerType !== 'touch') { tilt.tx = ((e.clientX - b.left) / b.width - 0.5) * 2; tilt.ty = ((e.clientY - b.top) / b.height - 0.5) * 2; }
      if (e.pointerType === 'touch') return;
      const h = hit(e);
      circles.forEach(C => { C.hov = h && h.C === C && h.si != null ? h.si : -1; });
      ringHov = h && h.si != null && !h.C.empty ? h.C.slices[h.si].node : null;
      stage.style.cursor = h && (h.si != null ? !h.C.empty : depth(focus) > 0) ? 'pointer' : 'default';
      if (!h) { tip.hidden = true; return; }
      tip.innerHTML = tipHTML(h); tip.hidden = false;
      const tw = tip.offsetWidth, th = tip.offsetHeight;
      let x = e.clientX - b.left + 16, y = e.clientY - b.top + 16;
      if (x + tw > b.width - 8) x = e.clientX - b.left - tw - 16;
      if (y + th > b.height - 8) y = e.clientY - b.top - th - 16;
      tip.style.transform = `translate(${Math.max(8, x)}px,${Math.max(8, y)}px)`;
    });
    stage.addEventListener('pointerleave', () => { tilt.tx = 0; tilt.ty = 0; tip.hidden = true; ringHov = null; circles.forEach(C => { C.hov = -1; }); });
    stage.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
    stage.addEventListener('pointerup', e => { if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 8) { tip.hidden = true; act(hit(e)); } down = null; });
    const io = new IntersectionObserver(es => { onScreen = es[0].isIntersecting; });
    io.observe(stage);
    let lw = stage.clientWidth;
    const ro = new ResizeObserver(() => { if (STOP.signal.aborted) return; if (stage.clientWidth !== lw) { lw = stage.clientWidth; layout(); } });
    let lh = innerHeight; // the stage height follows the window's height too
    addEventListener('resize', () => { if (innerHeight === lh || stage.clientWidth < 480) return; lh = innerHeight; layout(); }, { signal: STOP.signal });
    ro.observe(stage);
    STOP.signal.addEventListener('abort', () => { ro.disconnect(); io.disconnect(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => circles.forEach(C => C.labels.forEach(l => { l.w = 0; })));
  } catch (e) { GL = false; }
}
if (!GL) ['stage', 'mstage'].forEach(id => $(id).insertAdjacentHTML('beforeend', '<div class="nogl">The rings and the 3D model need WebGL, which this browser has turned off. The list below has the same status.</div>'));

/* ---------- 3D site model: Holcim capture and liquefaction, Fujairah injection ---------- */
const mstage = $('mstage'), mlay = $('mlay'), mtip = $('mtip');
const FX = 66;
const GEO = {
  'C|Flue Gas Pre-Treatment': { shape: 'skid', x: -22.5, z: -4, w: 5, h: 3, d: 4 },
  'C|Treated Flue Gas': { shape: 'stack', x: -23.5, z: 4, r: 0.7, h: 12 },
  'C|CO2 Absorber Section-1': { shape: 'column', x: -16.5, z: -2, r: 1.6, h: 14, y0: 1, y1: 6.5, tx: -1.2 },
  'C|CO2 Absorber Section-2': { shape: 'none', x: -16.5, z: -2, r: 1.6, h: 14, y0: 8, y1: 11.5, tx: 1.2 },
  'C|Wash Water Section': { shape: 'hdrum', x: -16.5, z: 5.2, r: 0.8, len: 4.4, el: 1 },
  'C|Co2 Stripper': { shape: 'column', x: -9.5, z: -3, r: 1.2, h: 12 },
  'C|Co2 Stripper Overheads': { shape: 'vdrum', x: -9.5, z: 3.6, r: 0.8, h: 3.2 },
  'C|Active Carbon Filter': { shape: 'vdrum', x: -4, z: -5.5, r: 0.9, h: 4 },
  'C|Lean Amine Tank': { shape: 'tank', x: -4, z: 1.5, r: 1.8, h: 3.4 },
  'C|Container - 1': { shape: 'container', x: -20, z: 8, w: 6, h: 2.6, d: 2.4 },
  'C|Container - 2': { shape: 'container', x: -11.5, z: 8, w: 6, h: 2.6, d: 2.4 },
  'C|': { shape: 'tray', x: -14, z: 14.5, w: 13, d: 3.6 },
  'L|Gas Washer': { shape: 'column', x: 7.5, z: -5, r: 0.9, h: 8 },
  'L|CO2 Balloon': { shape: 'dome', x: 7.5, z: 4.5, r: 2.2 },
  'L|CO2 Compressor': { shape: 'compressor', x: 13.5, z: -5, w: 4.6, h: 2.4, d: 3 },
  'L|ACF Dryer': { shape: 'twin', x: 13.5, z: 2, r: 0.6, h: 4.5 },
  'L|CO2 Condenser': { shape: 'hdrum', x: 19.5, z: -5.5, r: 0.6, len: 4, el: 2 },
  'L|CO2 Reboiler': { shape: 'hdrum', x: 19.5, z: -1, r: 0.55, len: 3.4, el: 1.2 },
  'L|Evaporator': { shape: 'evap', x: 19.5, z: 4, w: 3, h: 2, d: 2 },
  'L|Storage Tank': { shape: 'bullet', x: 24.5, z: 1, r: 1.4, len: 9, el: 1.6 }
};
const PAD = { C: { x: -14, z: 3.5, w: 27, d: 26 }, L: { x: 15.5, z: 0, w: 23, d: 19 }, F: { x: FX, z: 5, w: 28, d: 22 } };
const reach = a => a.shape === 'hdrum' ? a.len / 2 + 1 : a.shape === 'bullet' ? a.len / 2 + 1 : a.shape === 'twin' ? 2.4 : a.shape === 'tray' ? Math.max(a.w, a.d) / 2 + 0.6 : a.r ? a.r + 1.3 : Math.max(a.w, a.d) / 2 + 1.2;
let M3 = null, mOn = true;
const PIN = {};
/* instruments: full type model within NEAR of the camera, status dot beyond; MS scales a 1.3-unit model to about a pin */
const INFO = {
  'Temperature Transmitter': { name: 'Temperature transmitter', short: 'Temperature', what: 'Process temperature, in °C.',
    cues: ['A long steel stem: the thermowell that sits in the pipe or vessel.', 'A round head on top: the transmitter that turns the sensor signal into 4–20 mA.', 'The face plate shows a thermometer and °C.'],
    method: 'Compared with a reference probe in a dry-block or bath at three to five points across the range.' },
  'Pressure Transmitter': { name: 'Pressure transmitter', short: 'Pressure', what: 'Pressure at one point in the process, gauge or absolute.',
    cues: ['A short threaded connection and hex nut: it screws straight onto the process.', 'An olive housing with a round display reading in bar.', 'One process port, so it measures one pressure.'],
    method: 'Pressure comparator or dead-weight tester at five points, rising and falling.' },
  'Flow Transmitter': { name: 'Flow transmitter', short: 'Flow', what: 'Flow through a line, by mass (kg/h) or volume (L/h).',
    cues: ['A pipe spool between two flanges: the meter sits in the line itself.', 'A sensor housing on the pipe with the transmitter above it.', 'Arrows run along the pipe in the direction of flow.'],
    method: 'On a flow rig against a master meter or by weighing; Coriolis meters can also be verified in place.',
    note: 'The three Promass Coriolis meters on CO₂ lines are class M: they count CO₂ for accounting.' },
  'Pressure Gauge': { name: 'Pressure gauge', short: 'Gauge', what: 'A local pressure reading on a dial, with no signal.',
    cues: ['A round dial with a needle over a bar scale.', 'No electronics: an indication-only instrument.', 'A stem from below screws it into the line.'],
    method: 'Against a reference gauge at five points; replaced rather than adjusted when out of tolerance.' },
  'Pressure Safety Valve': { name: 'Pressure safety valve', short: 'Safety valve', what: 'Opens to relieve pressure above its set point.',
    cues: ['An inlet flange underneath and an outlet flange to the side.', 'An open bonnet showing the spring that holds the disc shut; every few seconds it lifts and vents.', 'A plate with the set pressure in bar.'],
    method: 'Set-pressure (pop) test on a bench, then sealed and tagged with the set pressure.' },
  'Detector': { name: 'Gas detector', short: 'Gas detector', what: 'CO₂ or oxygen in the air, plus dissolved oxygen in liquid CO₂.',
    cues: ['A wall box with a display, its sensor head pointing down.', 'Grille rings on the sensor head, where the gas diffuses in.', 'Gas drifts up into the sensor.'],
    method: 'Zeroed with clean air or nitrogen, then spanned with certified test gas to the maker’s procedure.',
    note: 'The register also files a dissolved-oxygen meter (DO2T-RB-01) and a pH analyser (AT-0101) under Detector; the model shows the gas detectors that make up most of them.' },
  'Level Transmitter': { name: 'Level transmitter', short: 'Level', what: 'Liquid level in a vessel, in mm.',
    cues: ['A see-through vessel whose liquid level rises and falls.', 'A probe runs from the top flange down into the liquid.', 'Pulses travel down to the surface, with a scale in mm alongside.'],
    method: 'Against a known level, or by simulating one with a reference distance or applied pressure.' },
  'Humidity Sensor': { name: 'Humidity sensor', short: 'Humidity', what: 'Moisture in the dried CO₂, read as dew point in °C.',
    cues: ['A probe in a see-through sample cell, with gas in and out.', 'A sintered filter tip, and droplets forming on the cell wall.', 'Reads °C dew point rather than %RH.'],
    method: 'Against a reference hygrometer, using a dew-point generator.' },
  'pH Analyzer': { name: 'pH analyser', short: 'pH', what: 'Acidity of the water after the gas washer, 0 to 14 pH.',
    cues: ['A glass electrode with its bulb in a beaker of sample.', 'A cable to a transmitter box reading pH.', 'Small bubbles rise through the sample.'],
    method: 'Two- or three-point buffer calibration at pH 4, 7 and 10.' },
  'Differential Pressure Transmitter': { name: 'Differential pressure transmitter', short: 'Diff. pressure', what: 'The difference between two pressures, here on the CO₂ storage tank.',
    cues: ['Two process flanges marked H and L, each with its own impulse line.', 'The display reads Δp.', 'The same housing as a pressure transmitter, but with two ports.'],
    method: 'Pressure applied to the high side with the low side vented, at five points.' },
};
const MS = 0.75, NEAR = 40, MST = { exp: 'over', d30: 'due', ok: 'ok' };
const MM = (hex, o) => new THREE.MeshStandardMaterial(Object.assign({ color: hex, roughness: 0.68, metalness: 0.12 }, o || {}));
function initModel() {
  if (InstrumentModels) Object.assign(InstrumentModels.STATUS, { ok: LST.ok, due: LST.d30, over: LST.exp });
  const r = linear(new THREE.WebGLRenderer({ canvas: $('mcv'), antialias: true, alpha: true }));
  r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  r.setClearColor(0x000000, 0);
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
  const sc = new THREE.Scene();
  sc.add(legacyLight(new THREE.HemisphereLight(0xffffff, 0xbeb290, 0.95)));
  const sun = legacyLight(new THREE.DirectionalLight(0xfff6e8, 0.72));
  sun.position.set(-4, 70, 46); sun.target.position.set(26, 0, 3);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0005;
  Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 50, bottom: -50, near: 1, far: 220 });
  sc.add(sun, sun.target);
  const cam = new THREE.PerspectiveCamera(34, 1, 0.5, 900);
  const ctl = new OrbitControls(cam, $('mcv'));
  Object.assign(ctl, { enableDamping: true, dampingFactor: 0.09, enableZoom: false, enablePan: false, rotateSpeed: 0.6, minDistance: 4, maxDistance: 280, maxPolarAngle: 1.38 });
  if (coarse) ctl.enabled = false;
  $('mcv').style.touchAction = 'pan-y';
  M3 = { r, sc, cam, ctl, labels: [], pins: [], groups: {}, rings: {}, pick: [], fly: null, W: 0, H: 0, hovNode: null, hovSet: null, spin: 0, lastAct: performance.now(), over: false };
  ctl.addEventListener('start', () => { M3.fly = null; M3.lastAct = performance.now(); $('mreset').hidden = false; });
  ctl.addEventListener('end', () => { M3.lastAct = performance.now(); });
  buildSite();
  try { initInsp(); } catch (e) { IV.r = null; }
}
function buildSite() {
  const sc = M3.sc, V = (x, y, z) => new THREE.Vector3(x, y, z);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), new THREE.ShadowMaterial({ color: 0x0d1802, opacity: 0.14 }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = -0.2; shadow.receiveShadow = true; sc.add(shadow);
  const grid = new THREE.GridHelper(300, 150, 0xbeb290, 0xd4c6ab);
  grid.position.set(25, -0.19, 0); grid.material.transparent = true; grid.material.opacity = 0.5; sc.add(grid);
  const cyl = (a, b, h, s) => new THREE.CylinderGeometry(a, b, h, s || 28);
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const cap = rr => new THREE.SphereGeometry(rr, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2);
  let g = null, m = null;
  const group = key => { g = new THREE.Group(); g.userData.key = key; m = { S: MM(0xffffff, { metalness: 0.22, roughness: 0.5 }), D: MM(0x989077), B: MM(0x8d8465), Cn: MM(0x8b9c44), Cd: MM(0x6f7f35), W: MM(0xffffff, { roughness: 0.85, metalness: 0 }) }; g.userData.mats = Object.values(m); sc.add(g); M3.groups[key] = g; return g; };
  const add3 = (geo, mat, x, y, z, rx, ry, rz) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.set(rx || 0, ry || 0, rz || 0); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  const B = {
    column(a) { add3(cyl(a.r * 1.08, a.r * 1.12, 0.7), m.D, a.x, 0.35, a.z); add3(cyl(a.r, a.r, a.h), m.S, a.x, a.h / 2, a.z); add3(cap(a.r), m.S, a.x, a.h, a.z); for (let y = 3; y < a.h - 1; y += 3.5) add3(new THREE.TorusGeometry(a.r + 0.35, 0.05, 6, 40), m.D, a.x, y, a.z, Math.PI / 2); },
    stack(a) { add3(cyl(a.r * 0.8, a.r, a.h, 20), m.D, a.x, a.h / 2, a.z); [a.h - 1, a.h - 2.4].forEach(y => add3(cyl(a.r * 0.84, a.r * 0.86, 0.6, 20), m.B, a.x, y, a.z)); },
    vdrum(a) { const e = 0.8; [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(p => add3(cyl(0.07, 0.07, e, 6), m.D, a.x + p[0] * a.r * 0.6, e / 2, a.z + p[1] * a.r * 0.6)); add3(cyl(a.r, a.r, a.h), m.S, a.x, e + a.h / 2, a.z); add3(cap(a.r), m.S, a.x, e + a.h, a.z); add3(cap(a.r), m.S, a.x, e, a.z, Math.PI); },
    tank(a) { add3(cyl(a.r, a.r, a.h, 40), m.S, a.x, a.h / 2, a.z); add3(new THREE.ConeGeometry(a.r * 1.03, a.r * 0.35, 40), m.D, a.x, a.h + a.r * 0.175, a.z); },
    twin(a) { [-0.8, 0.8].forEach(dx => B.vdrum({ x: a.x + dx, z: a.z, r: a.r, h: a.h })); },
    hdrum(a) { add3(cyl(a.r, a.r, a.len), m.S, a.x, a.el, a.z, 0, 0, Math.PI / 2); const s = new THREE.SphereGeometry(a.r, 24, 12); [-1, 1].forEach(k => { add3(s, m.S, a.x + k * a.len / 2, a.el, a.z).scale.set(0.45, 1, 1); add3(box(0.3, a.el, a.r * 1.4), m.D, a.x + k * a.len * 0.3, a.el / 2, a.z); }); },
    bullet(a) { add3(cyl(a.r, a.r, a.len, 32), m.S, a.x, a.el, a.z, Math.PI / 2); const s = new THREE.SphereGeometry(a.r, 28, 14); [-1, 1].forEach(k => { add3(s, m.S, a.x, a.el, a.z + k * a.len / 2).scale.set(1, 1, 0.45); add3(box(a.r * 1.4, a.el, 0.4), m.D, a.x, a.el / 2, a.z + k * a.len * 0.32); }); },
    skid(a) { add3(box(a.w, 0.3, a.d), m.D, a.x, 0.15, a.z); add3(box(a.w * 0.5, a.h, a.d * 0.7), m.S, a.x - a.w * 0.2, a.h / 2 + 0.3, a.z); add3(cyl(0.55, 0.55, a.h * 0.9, 20), m.S, a.x + a.w * 0.28, a.h * 0.45 + 0.3, a.z - a.d * 0.2); add3(cyl(0.45, 0.45, a.w, 20), m.D, a.x, a.h * 0.8, a.z + a.d * 0.32, 0, 0, Math.PI / 2); },
    compressor(a) { add3(box(a.w, 0.35, a.d), m.D, a.x, 0.175, a.z); add3(cyl(0.75, 0.75, a.w * 0.45, 24), m.S, a.x - a.w * 0.2, 1.1, a.z - 0.3, 0, 0, Math.PI / 2); add3(box(a.w * 0.32, 1.3, 1.2), m.Cn, a.x + a.w * 0.26, 1, a.z - 0.3); add3(box(a.w * 0.8, 0.7, 0.8), m.S, a.x, a.h - 0.3, a.z + a.d * 0.3); },
    container(a) { add3(box(a.w, a.h, a.d), m.Cn, a.x, a.h / 2, a.z); for (let i = -2; i <= 2; i++) add3(box(0.06, a.h * 0.9, a.d + 0.04), m.Cd, a.x + i * a.w / 5.5, a.h / 2, a.z); add3(box(0.08, a.h * 0.95, a.d * 0.95), m.Cd, a.x + a.w / 2, a.h / 2, a.z); },
    evap(a) { add3(box(a.w, a.h, a.d), m.S, a.x, a.h / 2, a.z); for (let i = 0; i < 6; i++) add3(box(a.w * 0.92, 0.04, a.d + 0.1), m.D, a.x, 0.35 + i * (a.h - 0.5) / 5, a.z); },
    dome(a) { add3(cyl(a.r, a.r, 0.4, 40), m.D, a.x, 0.2, a.z); add3(new THREE.SphereGeometry(a.r, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), m.W, a.x, 0.4, a.z); },
    tray(a) { const w = a.w / 2, d = a.d / 2; const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([[-w, -d], [w, -d], [w, d], [-w, d], [-w, -d]].map(p => V(p[0], 0, p[1]))), new THREE.LineDashedMaterial({ color: 0x989077, dashSize: 0.5, gapSize: 0.35 })); l.computeLineDistances(); l.position.set(a.x, 0.03, a.z); g.add(l); const hitp = add3(new THREE.PlaneGeometry(a.w, a.d), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }), a.x, 0.04, a.z, -Math.PI / 2); hitp.castShadow = false; },
    wellhead(x, z) { add3(box(1.8, 0.25, 1.8), m.D, x, 0.12, z); add3(cyl(0.34, 0.34, 1.6, 18), m.S, x, 1.0, z); add3(cyl(0.17, 0.17, 1.7, 12), m.D, x, 1.45, z, 0, 0, Math.PI / 2); add3(cyl(0.26, 0.26, 0.6, 16), m.S, x, 2.05, z); add3(cyl(0.38, 0.38, 0.14, 16), m.D, x, 2.42, z); },
    none() {}
  };
  /* pads, one per unit */
  Object.entries(PAD).filter(([u]) => shows(u)).forEach(([u, p]) => {
    group('pad|' + u);
    const pad = add3(box(p.w, 0.2, p.d), MM(u === 'F' ? 0xe6ded4 : 0xd9d0c3, { roughness: 0.95, metalness: 0 }), p.x, -0.1, p.z);
    pad.castShadow = false; pad.userData.unit = u; g.userData.mats = [pad.material]; M3.pick.push(pad);
    const edge = new THREE.LineSegments(new THREE.EdgesGeometry(box(p.w, 0.2, p.d)), new THREE.LineBasicMaterial({ color: 0x6f7f35, transparent: true, opacity: 0 }));
    edge.position.set(p.x, -0.08, p.z); sc.add(edge); M3.rings['unit|' + u] = edge;
  });
  /* pipe rack across the capture unit */
  if (shows('C')) group('rack|C');
  if (shows('C')) for (let x = -13; x <= 8; x += 3.5) { add3(box(0.25, 4.6, 0.25), m.D, x, 2.3, -9.2); add3(box(0.25, 4.6, 0.25), m.D, x, 2.3, -7.8); add3(box(0.25, 0.25, 1.7), m.D, x, 4.6, -8.5); }
  if (shows('C')) [-8.9, -8.5, -8.1].forEach((z, i) => add3(cyl(0.13 + i * 0.03, 0.13 + i * 0.03, 22, 10), m.S, -2.5, 4.85, z, 0, 0, Math.PI / 2));
  /* equipment, one group per area */
  Object.entries(GEO).filter(([key]) => shows(key[0])).forEach(([key, a]) => {
    group(key); B[a.shape](a);
    g.children.forEach(o => { o.userData.area = key; if (o.isMesh) M3.pick.push(o); });
    const ring = new THREE.Mesh(new THREE.RingGeometry(reach(a), reach(a) + 0.22, 56), new THREE.MeshBasicMaterial({ color: 0x6f7f35, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.position.set(a.x, 0.06, a.z); sc.add(ring); M3.rings[key] = ring;
  });
  /* Fujairah injection site: wellheads, CO2 bullets, water tank, pump skid, control room */
  if (shows('F')) {
  group('site|F');
  [-8, 0, 8].forEach(dx => B.wellhead(FX + dx, -1.5));
  add3(cyl(0.2, 0.2, 18, 12), m.S, FX, 0.55, 1.2, 0, 0, Math.PI / 2);
  [-8, 0, 8].forEach(dx => add3(cyl(0.12, 0.12, 2.7, 10), m.S, FX + dx, 0.55, -0.15, Math.PI / 2));
  add3(cyl(0.2, 0.2, 9, 12), m.S, FX + 6, 0.55, 5.7, Math.PI / 2);
  B.bullet({ x: FX - 9, z: 8.5, r: 1.2, len: 7, el: 1.4 });
  B.bullet({ x: FX - 5.4, z: 8.5, r: 1.2, len: 7, el: 1.4 });
  B.tank({ x: FX + 6, z: 9, r: 2.2, h: 4.2 });
  B.skid({ x: FX + 6, z: 13.5, w: 4, h: 1.8, d: 2.6 });
  B.container({ x: FX - 7, z: 14, w: 6, h: 2.6, d: 2.4 });
  g.children.forEach(o => { o.userData.unit = 'F'; if (o.isMesh) M3.pick.push(o); });
  }
  /* CO2 transport between the sites, when both are shown */
  if (shows('C') && shows('F')) {
  const route = new THREE.Line(new THREE.BufferGeometry().setFromPoints(new THREE.CatmullRomCurve3([V(29.5, 0.05, 1), V(40, 0.05, -6), V(51, 0.05, 8), V(FX - 13.5, 0.05, 6)]).getPoints(60)), new THREE.LineDashedMaterial({ color: 0x989077, dashSize: 0.9, gapSize: 0.7 }));
  route.computeLineDistances(); sc.add(route);
  }
  /* instruments: one per register row, placed round its equipment, drawn as its type up close */
  const pinGeo = new THREE.SphereGeometry(0.32, 18, 14);
  const lbl3 = (html, p, cls, pri, when) => { const el = document.createElement('div'); el.className = 'ml ' + (cls || ''); el.innerHTML = html; mlay.appendChild(el); const l = { el, p, pri, when, w: 0, h: 0 }; M3.labels.push(l); return l; };
  Object.entries(GEO).forEach(([key, a]) => {
    const node = BY[key]; if (!node) return;
    const insts = node.children, pos = spots(a, insts.length);
    insts.forEach((n, i) => {
      const pm = new THREE.MeshBasicMaterial({ color: 0x9ead69, transparent: true, opacity: 1 });
      const pin = new THREE.LOD(); pin.position.copy(pos[i]); pin.userData.r = n.r; pin.userData.key = key; sc.add(pin);
      const far = new THREE.Mesh(pinGeo, pm);
      let near = null;
      if (InstrumentModels) { try { near = InstrumentModels.create(n.r.type); } catch (e) { near = null; } }
      if (near) {
        near.scale.setScalar(MS); near.position.y = -0.65 * MS;
        near.rotation.y = a.shape === 'tray' ? 0.4 : Math.atan2(pos[i].x - a.x, pos[i].z - a.z);   // face out from the equipment
        near.traverse(o => { o.castShadow = o.receiveShadow = false; });
        pin.addLevel(near, 0);
      }
      pin.addLevel(far, near ? NEAR : 0);
      const halo = new THREE.Mesh(pinGeo, new THREE.MeshBasicMaterial({ color: 0x963e32, transparent: true, opacity: 0.4, depthWrite: false })); halo.position.copy(pos[i]); halo.visible = false; sc.add(halo);
      Object.assign(pin.userData, { far, near, halo }); M3.pins.push(pin); PIN[n.r.no] = pin;
      lbl3(esc(n.r.tag), pos[i].clone().add(V(0, 1.0, 0)), 'tag', 20, () => focus === node).inst = n;
    });
    const top = pos.length ? Math.max(...pos.map(p => p.y)) : (a.h || 2);
    a.lp = a.shape === 'tray' ? V(a.x, 0.2, a.z + a.d / 2 + 1.4) : a.shape === 'dome' ? V(a.x, a.r + 1.4, a.z) : V(a.x + (a.tx || 0), top + 1.2, a.z);
    lbl3(esc(node.name), a.lp, 'area', 40, () => focus === node.parent || focus === node).area = node;
  });
  if (shows('C')) {
    lbl3('Holcim<span>capture and liquefaction</span>', V(0, 0, -12.5), 'site', 90, () => focus.kind === 'root');
    lbl3('Carbon capture', V(-14, 0, 17.6), 'unit', 80, () => focus.kind === 'root' || focus === BY.C);
    lbl3('Liquefaction', V(15.5, 0, 10.6), 'unit', 80, () => focus.kind === 'root' || focus === BY.L);
  }
  if (shows('F')) {
    lbl3('Fujairah<span>CO₂ injection</span>', V(FX - 4, 0, -7), 'site', 90, () => focus.kind === 'root');
    lbl3('Register not loaded yet', V(FX - 2, 0.2, 18), 'note', 70, () => focus.kind === 'root');
  }
  if (shows('C') && shows('F')) lbl3('Liquid CO₂ transport', V(43, 0, 1), 'note', 30, () => focus.kind === 'root');
  M3.selRing = makeBubble();
  M3.selRing.visible = false; sc.add(M3.selRing);
  M3.solid = []; Object.entries(M3.groups).forEach(([k, gr]) => { if (k.startsWith('pad|')) return; gr.traverse(o => { if (o.isMesh && o.material.opacity > 0) { o.userData.gkey = k; M3.solid.push(o); } }); });
}
function spots(a, n) {
  const out = [];
  const p = a.shape === 'stack' ? { m: 'r', r: a.r, y0: 2, y1: a.h - 1 } : a.shape === 'vdrum' ? { m: 'r', r: a.r, y0: 1, y1: a.h + 0.6 } : a.shape === 'tank' ? { m: 'r', r: a.r, y0: 0.6, y1: a.h - 0.3 } : a.shape === 'twin' ? { m: 'r', r: 1.5, y0: 1, y1: a.h } : (a.shape === 'column' || a.shape === 'none') ? { m: 'r', r: a.r, y0: a.y0 != null ? a.y0 : 1, y1: a.y1 != null ? a.y1 : a.h - 1 } : a.shape === 'dome' ? { m: 'd' } : a.shape === 'tray' ? { m: 'g' } : a.shape === 'hdrum' ? { m: 'b', hw: a.len / 2 + 0.3, hd: a.r, y0: a.el - a.r + 0.3, y1: a.el + a.r } : a.shape === 'bullet' ? { m: 'b', hw: a.r, hd: a.len / 2 + 0.4, y0: a.el - a.r + 0.4, y1: a.el + a.r } : { m: 'b', hw: a.w / 2, hd: a.d / 2, y0: 0.6, y1: a.h };
  for (let i = 0; i < n; i++) {
    const f = n > 1 ? i / (n - 1) : 0.5, t = i * 2.39996 + 0.6;
    if (p.m === 'r') out.push(new THREE.Vector3(a.x + Math.cos(t) * (p.r + 0.5), p.y0 + f * (p.y1 - p.y0), a.z + Math.sin(t) * (p.r + 0.5)));
    else if (p.m === 'd') { const y = 0.9 + f * a.r * 0.75, rr = Math.sqrt(Math.max(0, a.r * a.r - (y - 0.4) * (y - 0.4))) + 0.45; out.push(new THREE.Vector3(a.x + Math.cos(t) * rr, y, a.z + Math.sin(t) * rr)); }
    else if (p.m === 'g') out.push(new THREE.Vector3(a.x - 3 * 1.7 + (i % 7) * 1.7, 0.45, a.z - 0.8 + Math.floor(i / 7) * 1.6));
    else {
      const P = 4 * (p.hw + p.hd), o = 0.45; let s = ((i + 0.5) / n) * P, x, z;
      if (s < 2 * p.hw) { x = -p.hw + s; z = -p.hd - o; } else if ((s -= 2 * p.hw) < 2 * p.hd) { x = p.hw + o; z = -p.hd + s; } else if ((s -= 2 * p.hd) < 2 * p.hw) { x = p.hw - s; z = p.hd + o; } else { s -= 2 * p.hw; x = -p.hw - o; z = p.hd - s; }
      out.push(new THREE.Vector3(a.x + x, p.y0 + ((i * 0.618) % 1) * (p.y1 - p.y0), a.z + z));
    }
  }
  return out;
}
function recolorPins() { M3.pins.forEach(p => { const s = stOf(dTo(p.userData.r)); p.userData.st = s; p.userData.far.material.color.setHex(LST[s]); if (p.userData.near) p.userData.near.userData.setStatus(MST[s]); }); modelLooks(); }
/* a clear view of one instrument: look at its front from outside its equipment; if equipment is in the way, try other
   angles and heights, and fade whatever still blocks the best one */
const ORC = GL ? new THREE.Raycaster() : null;
function instView(node) {
  const p = PIN[node.r.no], a = GEO[p.userData.key] || {}, c = p.position.clone(), cam = M3.cam;
  const R = openRegion(), z = R ? Math.min(2.2, Math.max(1, 0.6 * Math.min(M3.W, M3.H) / Math.max(90, Math.min(R.w, R.h)))) : 1;   // the default frame leaves wide margins; keep the instrument large in the open part
  const vf = cam.fov * Math.PI / 180, hf = 2 * Math.atan(Math.tan(vf / 2) * cam.aspect), d = z * 2.6 / Math.tan(Math.min(vf, hf) / 2);
  const base = a.shape === 'tray' ? 0.4 : Math.atan2(c.x - a.x, c.z - a.z);
  const probes = [0, 0.36, -0.3].map(dy => c.clone().add(new THREE.Vector3(0, dy, 0)));
  const blockers = dir => { const hit = new Set(); ORC.far = d; probes.forEach(o => { ORC.set(o, dir); ORC.intersectObjects(M3.solid, false).forEach(h => hit.add(h.object.userData.gkey)); }); return hit; };
  let best = null;
  search: for (const el of [0.3, 0.55, 0.12, 0.85]) for (const da of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, Math.PI]) {
    const az = base + da, dir = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
    if (c.y + dir.y * d < 0.6) continue;
    const b = blockers(dir);
    if (!b.size) { best = { dir, fade: null }; break search; }
    if (!best) best = { dir, fade: b };
  }
  if (!best) { const dir = new THREE.Vector3(Math.sin(base) * 0.88, 0.48, Math.cos(base) * 0.88).normalize(); best = { dir, fade: blockers(dir) }; }
  return { c, p1: c.clone().addScaledVector(best.dir, d), fade: best.fade && best.fade.size ? best.fade : null };
}
/* inspector: the selected instrument's shape, turning, with its key details */
const IV = { r: null };
function initInsp() {
  const r = linear(new THREE.WebGLRenderer({ canvas: $('icv'), antialias: true, alpha: true }));
  r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); r.setClearColor(0x000000, 0);
  const sc = new THREE.Scene();
  sc.add(legacyLight(new THREE.HemisphereLight(0xffffff, 0xbeb290, 1.0)));
  const sun = legacyLight(new THREE.DirectionalLight(0xfff6e8, 0.8)); sun.position.set(3, 6, 5); const fill = legacyLight(new THREE.DirectionalLight(0xb2be8b, 0.25)); fill.position.set(-4, 2, -3); sc.add(sun, fill);
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.84, 0.05, 48), MM(0xd9d0c3, { roughness: 0.9, metalness: 0.05 })); pad.position.y = 0.025; sc.add(pad);
  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 50); cam.position.set(0.95, 1.2, 2.9); cam.lookAt(0, 0.66, 0);
  Object.assign(IV, { r, sc, cam, obj: null, type: null, w: 0, h: 0 });
}
function inspShow() {
  const box = $('insp');
  if (!sel || !M3) { box.hidden = true; box.classList.remove('min'); if (M3) M3.voT = { x: 0, y: 0 }; return; }
  const r = sel.r, d = dTo(r), s = stOf(d), info = INFO[r.type] || {};
  $('ihead').innerHTML = `<span class="tag">${esc(r.tag)}</span><span class="ist" style="--f:${ST[s].fill};--i:${ST[s].ink}">${ST[s].l}</span>`;
  $('ibody').innerHTML = `<b>${esc(info.name || r.type)}</b><p>${esc(info.what || r.desc || '')}</p><dl><dt>Due</dt><dd>${fmt(r.d0)}, ${dayTxt(d)}</dd><dt>Make</dt><dd>${esc(r.make || 'not recorded')}</dd><dt>Range</dt><dd>${esc([r.range, r.units].filter(Boolean).join(' ') || 'not recorded')}</dd><dt>Where</dt><dd>${esc(sel.parent.name)}</dd></dl><button type="button" class="imore" id="imore">Open its record</button>`;
  box.hidden = false;
  $('icv').hidden = !IV.r;
  if (IV.r) {
    if (IV.type !== r.type) {
      if (IV.obj) { IV.sc.remove(IV.obj); IV.obj.userData.dispose(); IV.obj = null; }
      try { IV.obj = InstrumentModels ? InstrumentModels.create(r.type) : null; } catch (e) { IV.obj = null; }
      if (IV.obj) { IV.obj.position.y = 0.05; IV.obj.rotation.y = -0.4; IV.sc.add(IV.obj); }
      IV.type = r.type;
    }
    if (IV.obj) IV.obj.userData.setStatus(MST[s]);
    const cv = $('icv'), w = cv.clientWidth, h = cv.clientHeight;
    if (w && h && (w !== IV.w || h !== IV.h)) { IV.r.setSize(w, h, false); IV.cam.aspect = w / h; IV.cam.updateProjectionMatrix(); IV.w = w; IV.h = h; }
    IV.r.render(IV.sc, IV.cam);
  }
  inspOffset();
}
/* keep the selected instrument in the open part of the view: beside the inspector or below it, whichever leaves more room */
function openRegion() {
  if (!M3 || !M3.W) return null;
  const box = $('insp');
  if (!sel || box.hidden) return null;
  const W = M3.W, H = M3.H, g = 12, x1 = box.offsetLeft + box.offsetWidth + g, y1 = box.offsetTop + box.offsetHeight + g;
  const right = { x: x1, y: 0, w: W - x1, h: H }, below = { x: 0, y: y1, w: W, h: H - y1 };
  return Math.min(right.w, right.h) >= Math.min(below.w, below.h) ? right : below;
}
function inspOffset() {
  if (!M3 || !M3.W) return;
  const box = $('insp');
  if (!sel || box.hidden) { box.classList.remove('min'); M3.voT = { x: 0, y: 0 }; applyVO(); return; }
  box.classList.remove('min');
  let R = openRegion();
  if (Math.min(R.w, R.h) < 190) { box.classList.add('min'); R = openRegion(); }   // small stage: drop the turning model and the blurb
  M3.voT = { x: R.x + R.w / 2 - M3.W / 2, y: R.y + R.h / 2 - M3.H / 2 };
  applyVO();
}
/* the view shift glides with the camera instead of jumping */
function applyVO(dt) {
  const vt = M3.voT || { x: 0, y: 0 }, vo = M3.vo || (M3.vo = { x: 0, y: 0, w: M3.W, h: M3.H });
  const k = dt == null || reduce ? (dt == null && vo.w === M3.W && vo.h === M3.H ? 0 : 1) : Math.min(1, dt * 5);
  if (dt == null && k === 0) return;   // a new target with the same stage size: let the frames glide to it
  vo.x += (vt.x - vo.x) * k; vo.y += (vt.y - vo.y) * k; vo.w = M3.W; vo.h = M3.H;
  if (Math.abs(vo.x) < 0.5 && Math.abs(vo.y) < 0.5 && !vt.x && !vt.y) { vo.x = vo.y = 0; M3.cam.clearViewOffset(); }
  else M3.cam.setViewOffset(M3.W, M3.H, -vo.x, -vo.y, M3.W, M3.H);
}
/* glass bubble: clear in the middle, thickening to an olivine rim with a fine olivine-700 edge, a bright highlight,
   a soft second reflection and a faint thin-film shimmer */
function makeBubble() {
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { tint: { value: new THREE.Color(0xb2be8b) }, edge: { value: new THREE.Color(0x576627) }, time: { value: 0 } },
    vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: [
      'uniform vec3 tint; uniform vec3 edge; uniform float time; varying vec3 vN; varying vec3 vV;',
      'void main(){',
      '  vec3 n = normalize(vN), v = normalize(vV);',
      '  float f = 1.0 - max(dot(n, v), 0.0);',
      '  float rim = pow(f, 2.2), line = smoothstep(0.8, 0.985, f);',
      '  float s1 = pow(max(dot(n, normalize(normalize(vec3(-0.5, 0.75, 0.45)) + v)), 0.0), 140.0);',
      '  float s2 = pow(max(dot(n, normalize(normalize(vec3(0.6, -0.4, 0.7)) + v)), 0.0), 36.0) * 0.3;',
      '  vec3 film = 0.5 + 0.5 * cos(6.28318 * (f * 1.6 + time * 0.04 + vec3(0.0, 0.33, 0.67)));',
      '  vec3 col = mix(mix(vec3(1.0), tint, 0.6 + 0.4 * rim), edge, line);',
      '  col = mix(col, film, 0.16 * rim) + vec3(s1 + s2);',
      '  gl_FragColor = vec4(col, clamp(0.05 + 0.4 * rim + 0.4 * line + 0.9 * s1 + s2, 0.0, 0.92));',
      '}'].join('\n')
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), mat);
  m.renderOrder = 10;
  return m;
}
function frameOf(node) {
  if (!node || node.kind === 'root') {
    const ps = Object.entries(PAD).filter(([u]) => shows(u)).map(([, p]) => p);
    if (PAIR || !ps.length) return { c: new THREE.Vector3(26, 2, 4), s: 96 };
    const x0 = Math.min(...ps.map(p => p.x - p.w / 2)), x1 = Math.max(...ps.map(p => p.x + p.w / 2));
    const z0 = Math.min(...ps.map(p => p.z - p.d / 2)), z1 = Math.max(...ps.map(p => p.z + p.d / 2));
    return { c: new THREE.Vector3((x0 + x1) / 2, 2, (z0 + z1) / 2), s: Math.max(x1 - x0, z1 - z0) * 1.15 };
  }
  if (node.kind === 'site') return frameOf(BY[node.children[0].id]);
  if (node.kind === 'unit') { const p = PAD[node.id]; return { c: new THREE.Vector3(p.x, 0, p.z), s: Math.max(p.w, p.d) * 1.2 }; }
  if (node.kind === 'area') {
    const a = GEO[node.id], ys = node.children.map(n => PIN[n.r.no].position.y), y0 = Math.min(...ys, 0.5), y1 = Math.max(...ys, 1.5);
    return { c: new THREE.Vector3(a.x, (y0 + y1) / 2, a.z), s: Math.max(reach(a) * 2 + 6, (y1 - y0) * 1.7 + 6) };
  }
  const pin = PIN[node.r.no];
  return { c: pin.position.clone(), s: 13 };
}
function flyTo(node, instant) {
  if (node && node.kind === 'inst' && PIN[node.r.no]) {
    const v = instView(node), cm = M3.cam, ct = M3.ctl; M3.fade = v.fade;
    if (instant) { cm.position.copy(v.p1); ct.target.copy(v.c); ct.update(); M3.fly = null; return; }
    M3.fly = { p0: cm.position.clone(), p1: v.p1, q0: ct.target.clone(), q1: v.c, t0: performance.now(), dur: reduce ? 1 : 1150 };
    return;
  }
  M3.fade = null;
  const f = frameOf(node), cam = M3.cam, ctl = M3.ctl;
  const cur = cam.position.clone().sub(ctl.target);
  let az = Math.atan2(cur.x, cur.z);
  if (!isFinite(az) || cur.lengthSq() < 1e-6 || instant) az = 0.42;
  if (!node || node.kind === 'root') az = 0.2;
  const el = !node || node.kind === 'root' ? 0.62 : node.kind === 'inst' ? 0.72 : node.kind === 'area' ? 0.74 : 0.7;
  const dir = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
  const vf = cam.fov * Math.PI / 180, hf = 2 * Math.atan(Math.tan(vf / 2) * cam.aspect);
  const d = (f.s / 2) / Math.tan(Math.min(vf, hf) / 2) * 1.04;
  const p1 = f.c.clone().add(dir.multiplyScalar(d));
  if (instant) { cam.position.copy(p1); ctl.target.copy(f.c); ctl.update(); M3.fly = null; return; }
  M3.fly = { p0: cam.position.clone(), p1, q0: ctl.target.clone(), q1: f.c.clone(), t0: performance.now(), dur: reduce ? 1 : 1150 };
}
function modelLooks() {
  if (!M3) return;
  const unit = focus.kind === 'unit' ? focus.id : focus.kind === 'area' ? focus.parent.id : null;
  const areaK = focus.kind === 'area' ? focus.id : null;
  const twin = { 'C|CO2 Absorber Section-2': 'C|CO2 Absorber Section-1' };
  Object.entries(M3.groups).forEach(([k, g]) => {
    const u = k.includes('|') ? k.split('|')[k.startsWith('pad|') || k.startsWith('rack|') || k.startsWith('site|') ? 1 : 0] : null;
    let mode = 'n';
    if (unit && u !== unit) mode = 'dim';
    else if (areaK && !k.startsWith('pad|')) mode = (k === areaK || twin[areaK] === k) ? 'hi' : 'soft';
    if (M3.fade && M3.fade.has(k) && mode !== 'dim') mode = 'soft';   // equipment between the camera and the selected instrument
    g.userData.mats.forEach(mt => {
      const tr = mode === 'dim' || mode === 'soft';
      if (mt.transparent !== tr) { mt.transparent = tr; mt.needsUpdate = true; }
      mt.opacity = mode === 'dim' ? 0.2 : mode === 'soft' ? 0.32 : 1;
      mt.depthWrite = !tr;
      if (mt.emissive) mt.emissive.setHex(0x000000);   // white steel on the light ground: no tint; the faded neighbours mark the area
    });
  });
  Object.entries(M3.rings).forEach(([k, rg]) => { rg.userData.on = k === 'unit|' + unit && !areaK ? 1 : k === areaK ? 1 : 0; });
  M3.pins.forEach(p => {
    const k = p.userData.key, pu = k.split('|')[0];
    const a = !unit ? 1 : areaK ? (k === areaK ? 1 : 0) : (pu === unit ? 1 : 0.1);
    p.userData.far.material.opacity = a; p.visible = a > 0; p.userData.act = a >= 0.5;
    p.autoUpdate = a >= 0.5;   // dimmed instruments stay as dots: the models share materials, so they cannot fade one by one
    if (p.userData.near && a < 0.5) { p.userData.near.visible = false; p.userData.far.visible = true; }
    p.userData.haloOn = p.userData.st === 'exp' && a >= 0.9;
  });
}
function modelFocus(instant) {
  if (!M3) return;
  flyTo(sel || focus, instant === true);
  modelLooks();
  $('mreset').hidden = true;
  $('mhint').textContent = focus.kind === 'root' ? `${coarse ? 'Tap' : 'Click'} a unit to fly in. ${coarse ? '' : 'Drag to turn; click inside, then scroll to zoom.'}` : focus.kind === 'unit' ? `${coarse ? 'Tap' : 'Click'} a piece of equipment to fly to its sensors.` : `${coarse ? 'Tap' : 'Click'} an instrument to select it.`;
}
function modelLayout(H) {
  const W = mstage.clientWidth;
  mstage.style.height = H + 'px';
  M3.r.setSize(W, H, false);
  M3.cam.aspect = W / H; M3.cam.updateProjectionMatrix();
  const first = !M3.W;
  M3.W = W; M3.H = H;
  M3.labels.forEach(l => { l.w = 0; });
  if (first) flyTo(focus, true);
  inspOffset();
}
const MPV = GL ? new THREE.Vector3() : null;
function modelFrame(dt, t) {
  if (M3.voT && M3.vo && (Math.abs(M3.voT.x - M3.vo.x) + Math.abs(M3.voT.y - M3.vo.y) > 0.3)) applyVO(dt);
  if (M3.fly) {
    const f = M3.fly, k = Math.min(1, (performance.now() - f.t0) / f.dur), e = k < 0.5 ? 4 * k * k * k : 1 - ((-2 * k + 2) ** 3) / 2;
    M3.cam.position.lerpVectors(f.p0, f.p1, e); M3.ctl.target.lerpVectors(f.q0, f.q1, e);
    if (k >= 1) M3.fly = null;
  }
  /* slow orbit when idle: 4 s after the last interaction, never during a flight, while pointing at the model, or with reduced motion */
  const nowMs = performance.now();
  if (M3.fly || M3.over) M3.lastAct = nowMs;
  const want = !reduce && !sel && nowMs - M3.lastAct > 4000 ? 0.4 : 0;   // no idle orbit round a selected instrument
  M3.spin = M3.fly ? 0 : M3.spin + (want - M3.spin) * Math.min(1, dt * (want ? 0.7 : 5));
  M3.ctl.autoRotate = M3.spin > 0.003; M3.ctl.autoRotateSpeed = M3.spin;
  M3.ctl.update();
  const hn = ringHov || hovNode;
  if (hn !== M3.hovNode) { M3.hovNode = hn; M3.hovSet = hn ? new Set(leaves(hn)) : null; }
  const ph = (t * 0.85) % 1, kk = Math.min(1, dt * 10);
  if (InstrumentModels && !reduce) InstrumentModels.tick(t);
  M3.pins.forEach(p => {
    const close = !!(p.userData.near && p.userData.near.visible && p.visible);
    const r = p.userData.r, tg = sel && sel.r === r ? (close ? 1.5 : 1.9) : M3.hovSet && M3.hovSet.has(r) ? (close ? 1.25 : 1.55) : 1;
    const s = p.scale.x + (tg - p.scale.x) * kk; p.scale.setScalar(s);
    const h = p.userData.halo;
    h.visible = !!p.userData.haloOn && !close;   // up close the model's own ring pulses
    if (h.visible) { h.scale.setScalar(s * (1 + ph * (reduce ? 0.6 : 1.9))); h.material.opacity = 0.5 * (1 - ph); }
  });
  const pr = 0.55 + 0.25 * Math.sin(t * 3);
  Object.values(M3.rings).forEach(rg => { rg.material.opacity += ((rg.userData.on ? pr : 0) - rg.material.opacity) * kk; });
  const sp = sel && PIN[sel.r.no];
  M3.selRing.visible = !!sp;
  if (sp) { const nearOn = sp.userData.near && sp.userData.near.visible; M3.selRing.position.copy(sp.position); M3.selRing.scale.setScalar((nearOn ? 0.98 : 0.58) * (1 + 0.025 * Math.sin(t * 2.2))); M3.selRing.material.uniforms.time.value = t; }
  M3.r.render(M3.sc, M3.cam);
  if (IV.r && IV.obj && sel && !$('insp').hidden) { if (!reduce) IV.obj.rotation.y += dt * 0.45; IV.r.render(IV.sc, IV.cam); }
  const W = M3.W, H = M3.H, kept = [];
  M3.labels.forEach(l => {
    l.show = l.when() && !(sel && l.inst && l.inst !== sel);   // with an instrument selected, only its own tag stays
    if (!l.show) { l.el.style.visibility = 'hidden'; return; }
    if (!l.w) { l.w = l.el.offsetWidth; l.h = l.el.offsetHeight; }
    MPV.copy(l.p).project(M3.cam);
    l.px = (MPV.x + 1) / 2 * W - l.w / 2; l.py = (1 - MPV.y) / 2 * H - l.h; l.z = MPV.z;
    if (l.inst) l.el.classList.toggle('on', sel === l.inst);
  });
  M3.labels.filter(l => l.show).sort((a, b) => (b.inst && sel === b.inst ? 999 : b.pri) - (a.inst && sel === a.inst ? 999 : a.pri)).forEach(l => {
    const ok = l.z < 1 && l.px >= 4 && l.py >= 4 && l.px + l.w <= W - 4 && l.py + l.h <= H - 30 && !kept.some(k => l.px < k.px + k.w + 4 && l.px + l.w + 4 > k.px && l.py < k.py + k.h + 2 && l.py + l.h + 2 > k.py);
    if (ok) kept.push(l);
    l.el.style.transform = `translate(${Math.round(l.px)}px,${Math.round(l.py)}px)`;
    l.el.style.visibility = ok ? 'visible' : 'hidden';
  });
}
/* model picking: instruments first, then equipment and pads */
const MRC = GL ? new THREE.Raycaster() : null, MND = GL ? new THREE.Vector2() : null;
function mhit(e) {
  const b = mstage.getBoundingClientRect();
  MND.set((e.clientX - b.left) / b.width * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1);
  MRC.setFromCamera(MND, M3.cam);
  const pins = M3.pins.filter(p => p.userData.act);
  const hp = MRC.intersectObjects(pins, true)[0];
  if (hp) { let o = hp.object; while (o && !o.userData.r) o = o.parent; if (o) return { pin: o }; }
  const h = MRC.intersectObjects(M3.pick, false)[0];
  if (!h) return null;
  const o = h.object;
  if (o.userData.area) return { area: o.userData.area };
  if (o.userData.unit) return { unit: o.userData.unit };
  return null;
}
const nodeOfHit = h => !h ? null : h.pin ? BY['i' + h.pin.userData.r.no] : h.area ? BY[h.area] : h.unit && h.unit !== 'F' ? BY[h.unit] : null;
function mtipHTML(h) {
  if (h.unit === 'F') return `<b>Fujairah: CO₂ injection</b><br><span class="m">Wellheads, CO₂ storage and water tank. Register not loaded yet.</span>`;
  const n = nodeOfHit(h); if (!n) return '';
  if (n.kind === 'inst') { const r = n.r, d = dTo(r); return `<b class="tag">${esc(r.tag)}</b> <span class="m">${esc(r.type)}</span><br>${esc(n.parent.name)}<br>Due ${fmt(r.d0)}: ${dayTxt(d)}<br><span class="m">${coarse ? 'Tap' : 'Click'} to select</span>`; }
  const L = leaves(n), c = cnt(L);
  return `<b>${esc(n.name)}</b><br>${pl(L.length, 'instrument')}: ${c.exp} overdue, ${c.d30} due within 30 days<br><span class="m">${coarse ? 'Tap' : 'Click'} to fly in</span>`;
}
function mact(h) {
  const n = nodeOfHit(h); if (!n) return;
  if (n.kind === 'inst') { if (focus !== n.parent) go(n.parent); sel = sel === n ? null : n; panel(); modelFocus(); return; }
  if (n !== focus) go(n);
}
if (GL) {
  const mcv = $('mcv');
  let mdown = null;
  mcv.addEventListener('pointermove', e => {
    if (!M3 || e.pointerType === 'touch' || e.buttons) return;
    const h = mhit(e), n = nodeOfHit(h);
    hovNode = n;
    mcv.style.cursor = h ? 'pointer' : '';
    if (!h) { mtip.hidden = true; return; }
    mtip.innerHTML = mtipHTML(h); mtip.hidden = false;
    const b = mstage.getBoundingClientRect(), tw = mtip.offsetWidth, th = mtip.offsetHeight;
    let x = e.clientX - b.left + 16, y = e.clientY - b.top + 16;
    if (x + tw > b.width - 8) x = e.clientX - b.left - tw - 16;
    if (y + th > b.height - 8) y = e.clientY - b.top - th - 16;
    mtip.style.transform = `translate(${Math.max(8, x)}px,${Math.max(8, y)}px)`;
  });
  mcv.addEventListener('pointerenter', () => { if (M3) M3.over = true; });
  mcv.addEventListener('pointerleave', () => { if (!M3) return; mtip.hidden = true; hovNode = null; M3.ctl.enableZoom = false; M3.over = false; M3.lastAct = performance.now(); });
  mcv.addEventListener('pointerdown', e => { mdown = [e.clientX, e.clientY]; if (M3 && !coarse) M3.ctl.enableZoom = true; });
  mcv.addEventListener('pointerup', e => { if (M3 && mdown && Math.hypot(e.clientX - mdown[0], e.clientY - mdown[1]) < 6) { mtip.hidden = true; mact(mhit(e)); } mdown = null; });
  $('mreset').addEventListener('click', () => { if (!M3) return; flyTo(sel || focus); $('mreset').hidden = true; });
  const mio = new IntersectionObserver(es => { mOn = es[0].isIntersecting; });
  mio.observe(mstage);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (M3) M3.labels.forEach(l => { l.w = 0; }); });
}

/* ---------- breadcrumbs and panel ---------- */
function crumbs() {
  const chain = []; let n = focus;
  while (n) { chain.unshift(n); n = n.parent; }
  $('crumbs').innerHTML = chain.map((c, i) => { const cur = c === focus; const target = c.kind === 'site' ? 'root' : c.id; return (i ? '<span class="sep" aria-hidden="true">/</span>' : '') + `<button type="button" data-go="${esc(target)}"${cur ? ' aria-current="page"' : ''}>${esc(c.name)}</button>`; }).join('');
  $('back').hidden = focus.kind === 'root';
}
$('crumbs').addEventListener('click', e => { const b = e.target.closest('button[data-go]'); if (b && !b.hasAttribute('aria-current')) go(BY[b.dataset.go]); });
$('back').addEventListener('click', () => go(focus.parent.kind === 'site' ? ROOT : focus.parent));
document.addEventListener('keydown', e => { if (e.key === 'Escape' && focus.kind !== 'root' && !e.target.closest('input')) go(focus.parent.kind === 'site' ? ROOT : focus.parent); }, { signal: STOP.signal });

const cbar = c => `<span class="cbar" aria-hidden="true">${SK.filter(k => c[k]).map(k => `<i style="--c:${ST[k].css};flex:${c[k]}"></i>`).join('')}</span>`;
function rowFor(n) {
  if (n.kind === 'inst') {
    const r = n.r, d = dTo(r), s = stOf(d);
    return `<button type="button" class="row${n === sel ? ' on' : ''}" data-id="${esc(n.id)}"><span class="nm"><span class="tag">${esc(r.tag)}</span><small>${esc(r.type)}</small></span><span class="v"><span class="st"><i class="sw" style="--c:${ST[s].css}"></i>${d < 0 ? `<b>${-d} d</b>&nbsp;overdue` : `due ${fmtS(r.d0)}`}</span></span></button>`;
  }
  const L = leaves(n), c = cnt(L);
  if (!L.length) return `<button type="button" class="row" disabled><span class="nm">${esc(n.name)}<small>Register not loaded yet</small></span><span class="v"></span></button>`;
  return `<button type="button" class="row" data-id="${esc(n.id)}"><span class="nm">${esc(n.name)}</span><span class="v">${c.exp ? `<b>${c.exp}</b> overdue of ${L.length}` : c.d30 ? `<b>${c.d30}</b> due within 30 days` : `${L.length} in date`}</span>${cbar(c)}</button>`;
}
function typeNotes(r) {
  const i = INFO[r.type]; if (!i) return '';
  return `<div class="ti"><b>How to recognise it</b><ul>${i.cues.map(c => `<li>${esc(c)}</li>`).join('')}</ul><p><b>Typical calibration</b>${esc(i.method)}</p></div>`;
}
function panel() {
  const L = focus.kind === 'root' ? D : leaves(focus), c = cnt(L), site = siteOf(focus);
  const title = focus.kind === 'root' ? ROOT.name : focus.name;
  const sub = sel ? `${site.name}, ${focus.parent.name}, ${focus.name}: ${sel.r.tag} selected` : focus.kind === 'root' ? SITES.map(x => `${x.name} (${x.what.replace('CO₂ ', '')})`).join(' and ') : focus.kind === 'unit' ? `${site.name}, ${pl(L.length, 'instrument')} in ${pl(focus.children.length, 'area')}` : `${site.name}, ${focus.parent.name}, ${pl(L.length, 'instrument')}`;
  let h = `<div class="phead"><div><h2>${esc(title)}</h2><p class="sub">${esc(sub)}</p></div>`;
  h += `<div class="chips">${SK.map(k => `<div class="chip" style="--f:${ST[k].fill};--i:${ST[k].ink}"><div class="k">${ST[k].l}</div><div class="v">${c[k]}</div></div>`).join('')}</div></div><div class="pbody${sel ? ' withcard' : ''}">`;
  if (sel) {
    const r = sel.r, d = dTo(r);
    h += `<div class="card"><div class="tag">${esc(r.tag)}</div><div>${esc(r.desc || r.type)}</div><dl><dt>Type</dt><dd>${esc(r.type)}</dd><dt>Make</dt><dd>${esc(r.make || 'not recorded')}</dd><dt>Range</dt><dd>${esc([r.range, r.units].filter(Boolean).join(' ') || 'not recorded')}</dd><dt>Interval</dt><dd>${esc(CL[r.c].name)}, every ${pl(months(r), 'month')}</dd><dt>Calibrated</dt><dd>${fmt(parse(r.cal))}</dd><dt>Due</dt><dd>${fmt(r.d0)}, ${dayTxt(d)}</dd></dl>${typeNotes(r)}${(r.fl || []).map(f => `<p class="fl">Check: ${esc(f)}</p>`).join('')}</div>`;
  }
  const what = focus.kind === 'root' ? 'Units' : focus.kind === 'unit' ? 'Areas' : 'Instruments';
  const how = focus.kind === 'area' ? 'by due date' : 'most overdue first';
  h += `<div class="lw"><div class="lh"><b>${what}</b><span>${how}</span></div><div class="list" id="list">`;
  if (focus.kind === 'root') focus.children.forEach(s => { h += `<div class="gh">${esc(s.name)}: ${esc(s.what)}</div>` + s.children.map(rowFor).join(''); });
  else {
    const kids = focus.children.slice();
    if (focus.kind === 'area') kids.sort((a, b) => dTo(a.r) - dTo(b.r));
    else kids.sort((a, b) => { const ca = cnt(leaves(a)), cb = cnt(leaves(b)); return cb.exp - ca.exp || cb.d30 - ca.d30 || leaves(b).length - leaves(a).length; });
    h += kids.map(rowFor).join('');
  }
  h += '</div></div></div>';
  $('panel').innerHTML = h;
  inspShow();
}
$('panel').addEventListener('click', e => { const b = e.target.closest('.row[data-id]'); if (!b) return; const n = BY[b.dataset.id]; if (!n) return; if (n.kind === 'inst') { sel = sel === n ? null : n; panel(); modelFocus(); } else go(n); });
$('panel').addEventListener('pointerover', e => { const b = e.target.closest('.row[data-id]'); hovNode = b ? BY[b.dataset.id] : null; });
$('panel').addEventListener('pointerleave', () => { hovNode = null; });
$('ix').addEventListener('click', () => { sel = null; panel(); modelFocus(); });
$('insp').addEventListener('click', e => { if (e.target.closest('#imore') && sel) OPTS.open(sel.r.id); });

/* ---------- time ---------- */
const day = $('day'), dPick = $('dPick'), BASE = +day.max, LIMIT = 1095; // look ahead up to three years
let maxOff = BASE, audOff = -1;
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
/* the slider covers six months, or as far as the picked date or the audit day when either is later */
function setMax(n) { maxOff = Math.max(BASE, Math.min(LIMIT, Math.ceil(n))); day.max = maxOff; }
dPick.min = iso(T0); dPick.max = iso(add(T0, LIMIT));
function placeAudit() {
  audOff = AUDIT ? dd(T0, AUDIT) : -1;
  if (audOff > maxOff && audOff <= LIMIT) setMax(audOff + 14);
  const on = audOff > 0 && audOff <= maxOff;
  ['mk', 'mkl', 'tAudit'].forEach(id => { $(id).hidden = !on; });
  if (on) { const p = audOff / maxOff * 100; $('mk').style.left = `calc(11px + (100% - 22px) * ${p / 100})`; $('mkl').style.left = `calc(11px + (100% - 22px) * ${p / 100})`; $('mkl').textContent = `Audit ${fmtS(AUDIT)}`; }
}
placeAudit();
function setOff(v) {
  off = Math.max(0, Math.min(maxOff, v)); day.value = off; day.style.setProperty('--p', (off / maxOff * 100) + '%');
  $('dOut').textContent = off ? fmt(VD()) : `today, ${fmtS(T0)}`;
  dPick.value = iso(VD());
  circles.forEach(C => { if (!C.leaving) { targets(C); recolor(C); if (C.labels.length) labelText(C); } });
  if (M3) recolorPins();
  panel();
}
day.addEventListener('input', () => { stopPlay(); setOff(+day.value); });
$('tToday').addEventListener('click', () => { stopPlay(); setOff(0); });
$('tAudit').addEventListener('click', () => { stopPlay(); setOff(audOff); });
// a picked day: the status then if nothing more is calibrated, the same as dragging to it
dPick.addEventListener('change', () => {
  if (!dPick.value) return;
  stopPlay();
  const n = Math.max(0, Math.min(LIMIT, dd(T0, parse(dPick.value))));
  if (n > maxOff) { setMax(n); placeAudit(); }
  setOff(n);
});
dPick.addEventListener('click', () => { try { dPick.showPicker(); } catch (e) { /* the field still takes typing */ } });
AUDIT = OPTS.audit ? parse(OPTS.audit) : null; placeAudit();

let timer = null;
function stopPlay() { if (timer) { clearInterval(timer); timer = null; } $('play').textContent = 'Play'; $('play').setAttribute('aria-pressed', 'false'); }
$('play').addEventListener('click', () => {
  if (timer) { stopPlay(); return; }
  if (off >= maxOff) setOff(0);
  $('play').textContent = 'Pause'; $('play').setAttribute('aria-pressed', 'true');
  timer = setInterval(() => { if (off >= maxOff) { stopPlay(); return; } setOff(off + 2); }, 90);
});

$('foot').textContent = 'Status follows each instrument’s due date in the register. The Advisor compares those dates with the intervals the calibration-validity report recommends.';
setOff(0);
crumbs();
const fontsIn = document.fonts ? Promise.race([Promise.all([document.fonts.load('600 40px "Geist Mono"'), document.fonts.load('500 20px Geist')]).catch(() => null), new Promise(r => setTimeout(r, 1500))]) : Promise.resolve();
if (GL) fontsIn.then(() => { if (STOP.signal.aborted) return; try { initModel(); } catch (e) { M3 = null; } ROOT.children.forEach(n => { const C = newCircle(n); C.sc = 0.6; C.alpha = 0; circles.push(C); }); layout(); if (M3) { recolorPins(); modelFocus(true); } requestAnimationFrame(loop); });
panel();

  if (OPTS.focus && BY[OPTS.focus]) setTimeout(() => { if (!STOP.signal.aborted) go(BY[OPTS.focus]); }, 400);
  return () => {
    STOP.abort();
    if (timer) clearInterval(timer);
    RENDERERS.forEach(r => { try { r.dispose(); r.forceContextLoss(); } catch (e) {} });
  };
}
