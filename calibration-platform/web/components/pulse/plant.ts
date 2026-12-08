// @ts-nocheck
/**
 * The 3D plant: one piece of equipment per area of web/lib/layout.ts, on one ground pad per unit. Shared by the Visualise
 * model and the location picker on the register page, so a pin lands in the same place on both.
 *
 * Scene metres: Holcim at the origin, Fujairah FUJAIRAH_X along x. A pin is stored in its site's own frame
 * (lib/layout.ts); toScene and fromScene move between the two.
 */
import * as THREE from "three";
import { FUJAIRAH_X, LAYOUT } from "../../lib/layout";

export const FX = FUJAIRAH_X;
const ORIGIN = Object.fromEntries(LAYOUT.flatMap((s) => s.units.map((u) => [u.code, s.origin])));
/** Each unit's ground in the scene: its layout pad, moved to where its site sits. */
export const PAD = Object.fromEntries(LAYOUT.flatMap((s) => s.units.map((u) => [u.code, { ...u.pad, x: u.pad.x + s.origin }])));
export const toScene = (unit, p) => new THREE.Vector3(p[0] + (ORIGIN[unit] ?? 0), p[1], p[2]);
export const fromScene = (unit, v) => [v.x - (ORIGIN[unit] ?? 0), v.y, v.z].map((n) => Math.round(n * 100) / 100);

/* one piece of equipment per area, keyed unit code | area name as the register stores it; 'C|' holds the instruments
   the register left without an area */
export const GEO = {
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
  'L|Storage Tank': { shape: 'bullet', x: 24.5, z: 1, r: 1.4, len: 9, el: 1.6 },
  'F|Wellheads': { shape: 'wells', x: FX, z: -1.5, xs: [-8, 0, 8], w: 17.8, d: 1.8, h: 2.5 },
  'F|CO2 Storage': { shape: 'bullets', x: FX - 7.2, z: 8.5, r: 1.2, len: 7, el: 1.4, gap: 3.6 },
  'F|Water Tank': { shape: 'tank', x: FX + 6, z: 9, r: 2.2, h: 4.2 },
  'F|Pump Skid': { shape: 'skid', x: FX + 6, z: 13.5, w: 4, h: 1.8, d: 2.6 },
  'F|Control Room': { shape: 'container', x: FX - 7, z: 14, w: 6, h: 2.6, d: 2.4 },
};
/** How far round its equipment an area reaches: the radius of its highlight ring. */
export const reach = (a) => a.shape === 'hdrum' ? a.len / 2 + 1 : a.shape === 'bullet' ? a.len / 2 + 1 : a.shape === 'bullets' ? a.len / 2 + 1 : a.shape === 'twin' ? 2.4
  : a.shape === 'wells' ? a.w / 2 + 1 : a.shape === 'tray' ? Math.max(a.w, a.d) / 2 + 0.6 : a.r ? a.r + 1.3 : Math.max(a.w, a.d) / 2 + 1.2;
/** The unit a scene group belongs to: 'C|Co2 Stripper', 'pad|C', 'rack|C' and 'site|F' all name theirs. */
export const unitOfGroup = (k) => k.includes('|') ? k.split('|')[k.startsWith('pad|') || k.startsWith('rack|') || k.startsWith('site|') ? 1 : 0] : null;

export const MM = (hex, o) => new THREE.MeshStandardMaterial(Object.assign({ color: hex, roughness: 0.68, metalness: 0.12 }, o || {}));

/**
 * Draws the shown units into sc: pads, equipment, area rings and pipework. shows(code) says which units to draw.
 * Returns the scene groups by key (each with userData.mats for fading), the rings by key and the meshes a pointer can hit
 * (userData.unit on each; userData.area on equipment).
 */
export function buildPlant(sc, shows) {
  const out = { groups: {}, rings: {}, pick: [] };
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), new THREE.ShadowMaterial({ color: 0x0d1802, opacity: 0.14 }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = -0.2; shadow.receiveShadow = true; sc.add(shadow);
  const grid = new THREE.GridHelper(300, 150, 0xbeb290, 0xd4c6ab);
  grid.position.set(25, -0.19, 0); grid.material.transparent = true; grid.material.opacity = 0.5; sc.add(grid);
  const cyl = (a, b, h, s) => new THREE.CylinderGeometry(a, b, h, s || 28);
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const cap = rr => new THREE.SphereGeometry(rr, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2);
  let g = null, m = null;
  const group = key => { g = new THREE.Group(); g.userData.key = key; m = { S: MM(0xffffff, { metalness: 0.22, roughness: 0.5 }), D: MM(0x989077), B: MM(0x8d8465), Cn: MM(0x8b9c44), Cd: MM(0x6f7f35), W: MM(0xffffff, { roughness: 0.85, metalness: 0 }) }; g.userData.mats = Object.values(m); sc.add(g); out.groups[key] = g; return g; };
  const add3 = (geo, mat, x, y, z, rx, ry, rz) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.set(rx || 0, ry || 0, rz || 0); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  const B = {
    column(a) { add3(cyl(a.r * 1.08, a.r * 1.12, 0.7), m.D, a.x, 0.35, a.z); add3(cyl(a.r, a.r, a.h), m.S, a.x, a.h / 2, a.z); add3(cap(a.r), m.S, a.x, a.h, a.z); for (let y = 3; y < a.h - 1; y += 3.5) add3(new THREE.TorusGeometry(a.r + 0.35, 0.05, 6, 40), m.D, a.x, y, a.z, Math.PI / 2); },
    stack(a) { add3(cyl(a.r * 0.8, a.r, a.h, 20), m.D, a.x, a.h / 2, a.z); [a.h - 1, a.h - 2.4].forEach(y => add3(cyl(a.r * 0.84, a.r * 0.86, 0.6, 20), m.B, a.x, y, a.z)); },
    vdrum(a) { const e = 0.8; [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(p => add3(cyl(0.07, 0.07, e, 6), m.D, a.x + p[0] * a.r * 0.6, e / 2, a.z + p[1] * a.r * 0.6)); add3(cyl(a.r, a.r, a.h), m.S, a.x, e + a.h / 2, a.z); add3(cap(a.r), m.S, a.x, e + a.h, a.z); add3(cap(a.r), m.S, a.x, e, a.z, Math.PI); },
    tank(a) { add3(cyl(a.r, a.r, a.h, 40), m.S, a.x, a.h / 2, a.z); add3(new THREE.ConeGeometry(a.r * 1.03, a.r * 0.35, 40), m.D, a.x, a.h + a.r * 0.175, a.z); },
    twin(a) { [-0.8, 0.8].forEach(dx => B.vdrum({ x: a.x + dx, z: a.z, r: a.r, h: a.h })); },
    hdrum(a) { add3(cyl(a.r, a.r, a.len), m.S, a.x, a.el, a.z, 0, 0, Math.PI / 2); const s = new THREE.SphereGeometry(a.r, 24, 12); [-1, 1].forEach(k => { add3(s, m.S, a.x + k * a.len / 2, a.el, a.z).scale.set(0.45, 1, 1); add3(box(0.3, a.el, a.r * 1.4), m.D, a.x + k * a.len * 0.3, a.el / 2, a.z); }); },
    bullet(a) { add3(cyl(a.r, a.r, a.len, 32), m.S, a.x, a.el, a.z, Math.PI / 2); const s = new THREE.SphereGeometry(a.r, 28, 14); [-1, 1].forEach(k => { add3(s, m.S, a.x, a.el, a.z + k * a.len / 2).scale.set(1, 1, 0.45); add3(box(a.r * 1.4, a.el, 0.4), m.D, a.x, a.el / 2, a.z + k * a.len * 0.32); }); },
    bullets(a) { [-1, 1].forEach(k => B.bullet({ ...a, x: a.x + k * a.gap / 2 })); },
    skid(a) { add3(box(a.w, 0.3, a.d), m.D, a.x, 0.15, a.z); add3(box(a.w * 0.5, a.h, a.d * 0.7), m.S, a.x - a.w * 0.2, a.h / 2 + 0.3, a.z); add3(cyl(0.55, 0.55, a.h * 0.9, 20), m.S, a.x + a.w * 0.28, a.h * 0.45 + 0.3, a.z - a.d * 0.2); add3(cyl(0.45, 0.45, a.w, 20), m.D, a.x, a.h * 0.8, a.z + a.d * 0.32, 0, 0, Math.PI / 2); },
    compressor(a) { add3(box(a.w, 0.35, a.d), m.D, a.x, 0.175, a.z); add3(cyl(0.75, 0.75, a.w * 0.45, 24), m.S, a.x - a.w * 0.2, 1.1, a.z - 0.3, 0, 0, Math.PI / 2); add3(box(a.w * 0.32, 1.3, 1.2), m.Cn, a.x + a.w * 0.26, 1, a.z - 0.3); add3(box(a.w * 0.8, 0.7, 0.8), m.S, a.x, a.h - 0.3, a.z + a.d * 0.3); },
    container(a) { add3(box(a.w, a.h, a.d), m.Cn, a.x, a.h / 2, a.z); for (let i = -2; i <= 2; i++) add3(box(0.06, a.h * 0.9, a.d + 0.04), m.Cd, a.x + i * a.w / 5.5, a.h / 2, a.z); add3(box(0.08, a.h * 0.95, a.d * 0.95), m.Cd, a.x + a.w / 2, a.h / 2, a.z); },
    evap(a) { add3(box(a.w, a.h, a.d), m.S, a.x, a.h / 2, a.z); for (let i = 0; i < 6; i++) add3(box(a.w * 0.92, 0.04, a.d + 0.1), m.D, a.x, 0.35 + i * (a.h - 0.5) / 5, a.z); },
    dome(a) { add3(cyl(a.r, a.r, 0.4, 40), m.D, a.x, 0.2, a.z); add3(new THREE.SphereGeometry(a.r, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), m.W, a.x, 0.4, a.z); },
    tray(a) { const w = a.w / 2, d = a.d / 2; const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([[-w, -d], [w, -d], [w, d], [-w, d], [-w, -d]].map(p => V(p[0], 0, p[1]))), new THREE.LineDashedMaterial({ color: 0x989077, dashSize: 0.5, gapSize: 0.35 })); l.computeLineDistances(); l.position.set(a.x, 0.03, a.z); g.add(l); const hitp = add3(new THREE.PlaneGeometry(a.w, a.d), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }), a.x, 0.04, a.z, -Math.PI / 2); hitp.castShadow = false; },
    wellhead(x, z) { add3(box(1.8, 0.25, 1.8), m.D, x, 0.12, z); add3(cyl(0.34, 0.34, 1.6, 18), m.S, x, 1.0, z); add3(cyl(0.17, 0.17, 1.7, 12), m.D, x, 1.45, z, 0, 0, Math.PI / 2); add3(cyl(0.26, 0.26, 0.6, 16), m.S, x, 2.05, z); add3(cyl(0.38, 0.38, 0.14, 16), m.D, x, 2.42, z); },
    wells(a) { a.xs.forEach(dx => B.wellhead(a.x + dx, a.z)); },
    none() {}
  };
  /* pads, one per unit */
  Object.entries(PAD).filter(([u]) => shows(u)).forEach(([u, p]) => {
    group('pad|' + u);
    const pad = add3(box(p.w, 0.2, p.d), MM(u === 'F' ? 0xe6ded4 : 0xd9d0c3, { roughness: 0.95, metalness: 0 }), p.x, -0.1, p.z);
    pad.castShadow = false; pad.userData.unit = u; g.userData.mats = [pad.material]; out.pick.push(pad);
    const edge = new THREE.LineSegments(new THREE.EdgesGeometry(box(p.w, 0.2, p.d)), new THREE.LineBasicMaterial({ color: 0x6f7f35, transparent: true, opacity: 0 }));
    edge.position.set(p.x, -0.08, p.z); sc.add(edge); out.rings['unit|' + u] = edge;
  });
  /* pipe rack across the capture unit */
  if (shows('C')) {
    group('rack|C');
    for (let x = -13; x <= 8; x += 3.5) { add3(box(0.25, 4.6, 0.25), m.D, x, 2.3, -9.2); add3(box(0.25, 4.6, 0.25), m.D, x, 2.3, -7.8); add3(box(0.25, 0.25, 1.7), m.D, x, 4.6, -8.5); }
    [-8.9, -8.5, -8.1].forEach((z, i) => add3(cyl(0.13 + i * 0.03, 0.13 + i * 0.03, 22, 10), m.S, -2.5, 4.85, z, 0, 0, Math.PI / 2));
    g.children.forEach(o => { o.userData.unit = 'C'; if (o.isMesh) out.pick.push(o); });
  }
  /* equipment, one group per area */
  Object.entries(GEO).filter(([key]) => shows(key[0])).forEach(([key, a]) => {
    group(key); B[a.shape](a);
    g.children.forEach(o => { o.userData.area = key; o.userData.unit = key[0]; if (o.isMesh) out.pick.push(o); });
    const ring = new THREE.Mesh(new THREE.RingGeometry(reach(a), reach(a) + 0.22, 56), new THREE.MeshBasicMaterial({ color: 0x6f7f35, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.position.set(a.x, 0.06, a.z); sc.add(ring); out.rings[key] = ring;
    if (a.shape === 'wells') ring.scale.y = 0.36;   // the wellheads stand in a row: an oval round them
  });
  /* Fujairah pipework: the injection header to the wellheads and the line from the storage */
  if (shows('F')) {
    group('site|F');
    add3(cyl(0.2, 0.2, 18, 12), m.S, FX, 0.55, 1.2, 0, 0, Math.PI / 2);
    [-8, 0, 8].forEach(dx => add3(cyl(0.12, 0.12, 2.7, 10), m.S, FX + dx, 0.55, -0.15, Math.PI / 2));
    add3(cyl(0.2, 0.2, 9, 12), m.S, FX + 6, 0.55, 5.7, Math.PI / 2);
    g.children.forEach(o => { o.userData.unit = 'F'; if (o.isMesh) out.pick.push(o); });
  }
  /* CO2 transport between the sites, when both are shown */
  if (shows('C') && shows('F')) {
    const route = new THREE.Line(new THREE.BufferGeometry().setFromPoints(new THREE.CatmullRomCurve3([V(29.5, 0.05, 1), V(40, 0.05, -6), V(51, 0.05, 8), V(FX - 13.5, 0.05, 6)]).getPoints(60)), new THREE.LineDashedMaterial({ color: 0x989077, dashSize: 0.9, gapSize: 0.7 }));
    route.computeLineDistances(); sc.add(route);
  }
  return out;
}

/** n free places round an area's equipment, for instruments nobody has pinned yet. */
export function spots(a, n) {
  const out = [];
  const p = a.shape === 'stack' ? { m: 'r', r: a.r, y0: 2, y1: a.h - 1 } : a.shape === 'vdrum' ? { m: 'r', r: a.r, y0: 1, y1: a.h + 0.6 } : a.shape === 'tank' ? { m: 'r', r: a.r, y0: 0.6, y1: a.h - 0.3 } : a.shape === 'twin' ? { m: 'r', r: 1.5, y0: 1, y1: a.h } : (a.shape === 'column' || a.shape === 'none') ? { m: 'r', r: a.r, y0: a.y0 != null ? a.y0 : 1, y1: a.y1 != null ? a.y1 : a.h - 1 } : a.shape === 'dome' ? { m: 'd' } : a.shape === 'tray' ? { m: 'g' } : a.shape === 'wells' ? { m: 'w' } : a.shape === 'hdrum' ? { m: 'b', hw: a.len / 2 + 0.3, hd: a.r, y0: a.el - a.r + 0.3, y1: a.el + a.r } : a.shape === 'bullet' ? { m: 'b', hw: a.r, hd: a.len / 2 + 0.4, y0: a.el - a.r + 0.4, y1: a.el + a.r } : a.shape === 'bullets' ? { m: 'b', hw: a.gap / 2 + a.r, hd: a.len / 2 + 0.4, y0: a.el - a.r + 0.4, y1: a.el + a.r } : { m: 'b', hw: a.w / 2, hd: a.d / 2, y0: 0.6, y1: a.h };
  for (let i = 0; i < n; i++) {
    const f = n > 1 ? i / (n - 1) : 0.5, t = i * 2.39996 + 0.6;
    if (p.m === 'r') out.push(new THREE.Vector3(a.x + Math.cos(t) * (p.r + 0.5), p.y0 + f * (p.y1 - p.y0), a.z + Math.sin(t) * (p.r + 0.5)));
    else if (p.m === 'd') { const y = 0.9 + f * a.r * 0.75, rr = Math.sqrt(Math.max(0, a.r * a.r - (y - 0.4) * (y - 0.4))) + 0.45; out.push(new THREE.Vector3(a.x + Math.cos(t) * rr, y, a.z + Math.sin(t) * rr)); }
    else if (p.m === 'g') out.push(new THREE.Vector3(a.x - 3 * 1.7 + (i % 7) * 1.7, 0.45, a.z - 0.8 + Math.floor(i / 7) * 1.6));
    else if (p.m === 'w') { const k = Math.floor(i / a.xs.length), u = t + k * 1.1; out.push(new THREE.Vector3(a.x + a.xs[i % a.xs.length] + Math.cos(u) * 0.95, 0.8 + ((k * 0.618) % 1) * 1.4, a.z + Math.sin(u) * 0.95)); }
    else {
      const P = 4 * (p.hw + p.hd), o = 0.45; let s = ((i + 0.5) / n) * P, x, z;
      if (s < 2 * p.hw) { x = -p.hw + s; z = -p.hd - o; } else if ((s -= 2 * p.hw) < 2 * p.hd) { x = p.hw + o; z = -p.hd + s; } else if ((s -= 2 * p.hd) < 2 * p.hw) { x = p.hw - s; z = p.hd + o; } else { s -= 2 * p.hw; x = -p.hw - o; z = p.hd - s; }
      out.push(new THREE.Vector3(a.x + x, p.y0 + ((i * 0.618) % 1) * (p.y1 - p.y0), a.z + z));
    }
  }
  return out;
}

/**
 * Where an area's instruments sit in the scene, in the order given: a pinned one at its pin, the rest spread round the
 * equipment. items: { unit: 'C' | 'L' | 'F', pos: [x, y, z] in the site frame or null }.
 */
export function place(key, items) {
  const a = GEO[key], loose = a ? spots(a, items.filter((r) => !r.pos).length) : [];
  let j = 0;
  return items.map((r) => (r.pos ? toScene(r.unit, r.pos) : loose[j++] ?? new THREE.Vector3(a ? a.x : 0, 1, a ? a.z : 0)));
}
