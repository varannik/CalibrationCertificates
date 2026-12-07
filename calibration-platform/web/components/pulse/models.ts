// @ts-nocheck
// Ported from the Calibration Pulse prototype (artifact 24QMzpMBtVCN2fWdUGwn4B) by scripts in the dashboard work;
// imperative three.js code kept close to the original so the two stay comparable.
import * as THREE from "three";

// InstrumentModels: one recognisable three.js r128 model per instrument type in the Holcim register.
// create(type, { status }) -> THREE.Group (about 1.3 units tall, standing on y = 0, status ring at its base)
// tick(seconds) once a frame runs the motion; group.userData.setStatus('ok' | 'due' | 'over') recolours it.
export function createInstrumentModels() { return (() => {
  const T = THREE;
  const STATUS = { ok: 0x9ead69, due: 0xeacd9c, over: 0xb4685c };
  const live = new Set();
  const std = (color, roughness = 0.55, metalness = 0.15, o = {}) => new T.MeshStandardMaterial(Object.assign({ color, roughness, metalness }, o));
  const MAT = {
    steel: std(0xa9aca4, 0.32, 0.75), cast: std(0x57544a, 0.62, 0.35), dark: std(0x2b2f22, 0.7, 0.2),
    shell: std(0xe4dccb, 0.48, 0.22), olive: std(0x576627, 0.55, 0.2), spring: std(0x8b9c44, 0.4, 0.45),
    glass: std(0xd9e4dc, 0.06, 0.1, { transparent: true, opacity: 0.2, depthWrite: false }),
    tube: std(0xe8efe9, 0.1, 0.05, { transparent: true, opacity: 0.4, depthWrite: false }),
    bulb: std(0xcfe3d6, 0.1, 0.05, { transparent: true, opacity: 0.6 }),
    liquid: std(0x7f9e8f, 0.25, 0.05, { transparent: true, opacity: 0.72 }),
  };
  const glow = (color, opacity = 1) => new T.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false });
  const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const o = new T.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = o.receiveShadow = !mat.transparent; return o; };
  const cyl = (rt, rb, h, mat, x, y, z, seg = 32) => mesh(new T.CylinderGeometry(rt, rb, h, seg), mat, x, y, z);
  const hex = (r, h, mat, x, y, z) => cyl(r, r, h, mat, x, y, z, 6);
  const box = (w, h, d, mat, x, y, z) => mesh(new T.BoxGeometry(w, h, d), mat, x, y, z);
  const ball = (r, mat, x, y, z) => mesh(new T.SphereGeometry(r, 24, 16), mat, x, y, z);
  const torus = (r, tube, mat, x, y, z) => mesh(new T.TorusGeometry(r, tube, 10, 48), mat, x, y, z);
  const alongX = o => (o.rotation.z = Math.PI / 2, o);
  const alongZ = o => (o.rotation.x = Math.PI / 2, o);
  const pipe = (pts, r, mat, seg = 64) => mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), seg, r, 10), mat);

  // canvas textures for plates and displays
  const MONO = '"Geist Mono", ui-monospace, monospace', SANS = 'Geist, system-ui, sans-serif';
  const INK = '#eadac7', SUB = '#beb290', BG = '#0d1802', EDGE = '#576627';
  function tex(w, h, paint) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d'), t = new T.CanvasTexture(c); t.anisotropy = 4;
    const draw = (...a) => { x.clearRect(0, 0, w, h); paint(x, w, h, ...a); t.needsUpdate = true; };
    draw(); return { t, draw };
  }
  function rr(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
  const card = (big, small, icon) => tex(256, 128, (x, w, h, b = big) => {
    x.fillStyle = BG; rr(x, 0, 0, w, h, 22); x.fill();
    x.strokeStyle = EDGE; x.lineWidth = 5; rr(x, 4, 4, w - 8, h - 8, 18); x.stroke();
    const cx = icon ? w * 0.6 : w / 2;
    if (icon) icon(x, w * 0.2, h / 2);
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = INK; x.font = `600 ${b.length > 4 ? 40 : b.length > 3 ? 48 : 60}px ${MONO}`; x.fillText(b, cx, h * 0.42);
    x.fillStyle = SUB; x.font = `500 21px ${SANS}`; x.fillText(small, cx, h * 0.79);
  });
  const lcd = (value, unit, caption) => tex(256, 256, (x, w, h, v = value) => {
    x.fillStyle = '#16200b'; x.beginPath(); x.arc(128, 128, 127, 0, 7); x.fill();
    x.strokeStyle = EDGE; x.lineWidth = 8; x.beginPath(); x.arc(128, 128, 118, 0, 7); x.stroke();
    x.lineCap = 'round'; x.lineWidth = 9; x.strokeStyle = '#2c3910'; x.beginPath(); x.arc(128, 128, 98, Math.PI * 0.8, Math.PI * 2.2); x.stroke();
    x.strokeStyle = INK; x.beginPath(); x.arc(128, 128, 98, Math.PI * 0.8, Math.PI * 1.55); x.stroke();
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = INK; x.font = `600 ${v.length > 4 ? 50 : 62}px ${MONO}`; x.fillText(v, 128, 120);
    x.fillStyle = SUB; x.font = `500 30px ${SANS}`; x.fillText(unit, 128, 170);
    if (caption) { x.font = `600 26px ${MONO}`; x.fillText(caption, 128, 72); }
  });
  const dial = (max, unit) => tex(512, 512, x => {
    x.fillStyle = '#f3ede2'; x.beginPath(); x.arc(256, 256, 255, 0, 7); x.fill();
    x.strokeStyle = BG; x.fillStyle = BG; x.textAlign = 'center'; x.textBaseline = 'middle';
    const at = (v, r) => { const a = (-135 + 270 * v / max) * Math.PI / 180; return [256 + r * Math.sin(a), 256 - r * Math.cos(a)]; };
    for (let i = 0; i <= 32; i++) {
      const v = i * max / 32, major = i % 4 === 0, [a, b] = at(v, 232), [c, d] = at(v, major ? 194 : 214);
      x.lineWidth = major ? 7 : 3; x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke();
      if (major) { const [tx, ty] = at(v, 158); x.font = `600 38px ${MONO}`; x.fillText(String(v), tx, ty); }
    }
    x.font = `500 46px ${SANS}`; x.fillText(unit, 256, 356);
  });
  const strip = () => tex(96, 864, x => {
    x.fillStyle = 'rgba(13,24,2,0.85)'; rr(x, 0, 0, 96, 864, 12); x.fill();
    x.strokeStyle = INK; x.fillStyle = INK; x.font = `600 18px ${MONO}`; x.textBaseline = 'middle';
    for (let i = 0; i <= 16; i++) { const y = 836 - i * 50.75; x.lineWidth = i % 4 ? 2 : 4; x.beginPath(); x.moveTo(8, y); x.lineTo(i % 4 ? 24 : 36, y); x.stroke(); if (i % 4 === 0) x.fillText(String(i * 100), 42, y); }
  });
  const sinter = () => { const s = tex(128, 128, x => { x.fillStyle = '#b9b7ad'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#6f6c62'; for (let i = 0; i < 240; i++) { x.beginPath(); x.arc((i * 97) % 128, (i * 61 + (i >> 3) * 13) % 128, 2.2, 0, 7); x.fill(); } }); s.t.wrapS = s.t.wrapT = T.RepeatWrapping; s.t.repeat.set(3, 1.5); return s; };
  const plate = (tx, w, h, x, y, z, ry = 0) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tx.t, transparent: true })); m.position.set(x, y, z); m.rotation.y = ry; return m; };
  const disc = (tx, r, x, y, z) => { const m = new T.Mesh(new T.CircleGeometry(r, 48), new T.MeshBasicMaterial({ map: tx.t })); m.position.set(x, y, z); return m; };
  const thermo = (x, cx, cy) => { x.strokeStyle = INK; x.fillStyle = INK; x.lineWidth = 9; x.lineCap = 'round'; x.beginPath(); x.moveTo(cx, cy - 34); x.lineTo(cx, cy + 12); x.stroke(); x.beginPath(); x.arc(cx, cy + 24, 14, 0, 7); x.fill(); x.lineWidth = 3; for (const d of [-26, -14, -2]) { x.beginPath(); x.moveTo(cx + 12, cy + d); x.lineTo(cx + 20, cy + d); x.stroke(); } };
  const drop = (x, cx, cy) => { x.fillStyle = INK; x.beginPath(); x.moveTo(cx, cy - 36); x.bezierCurveTo(cx + 28, cy - 4, cx + 24, cy + 30, cx, cy + 30); x.bezierCurveTo(cx - 24, cy + 30, cx - 28, cy - 4, cx, cy - 36); x.fill(); };
  const molecule = (x, cx, cy) => { x.fillStyle = INK; for (const [dx, r] of [[-22, 12], [22, 12], [0, 16]]) { x.beginPath(); x.arc(cx + dx, cy, r, 0, 7); x.fill(); } x.fillStyle = BG; x.beginPath(); x.arc(cx, cy, 7, 0, 7); x.fill(); };

  // one builder per type: adds the parts, returns where the status light sits and the motion
  function temperature(g) {
    g.add(cyl(0.03, 0.026, 0.74, MAT.steel, 0, 0.43), ball(0.027, MAT.steel, 0, 0.06));            // thermowell
    g.add(hex(0.1, 0.07, MAT.steel, 0, 0.83), cyl(0.055, 0.055, 0.06, MAT.steel, 0, 0.895));        // process connection
    g.add(cyl(0.032, 0.032, 0.14, MAT.steel, 0, 0.995), cyl(0.21, 0.2, 0.2, MAT.shell, 0, 1.165));  // neck and head
    const lid = ball(0.205, MAT.shell, 0, 1.265); lid.scale.y = 0.3; g.add(lid);
    g.add(alongX(cyl(0.04, 0.04, 0.1, MAT.dark, 0.25, 1.15)));
    g.add(plate(card('°C', 'temperature', thermo), 0.26, 0.13, 0, 1.165, 0.214));
    return { led: [0.15, 1.28, 0.12] };
  }
  function pressure(g) {
    g.add(cyl(0.05, 0.05, 0.12, MAT.steel, 0, 0.06), hex(0.11, 0.07, MAT.steel, 0, 0.155));
    g.add(cyl(0.085, 0.085, 0.22, MAT.steel, 0, 0.3), cyl(0.05, 0.05, 0.08, MAT.steel, 0, 0.45));
    g.add(alongZ(cyl(0.24, 0.24, 0.3, MAT.olive, 0, 0.73, 0)), torus(0.215, 0.024, MAT.steel, 0, 0.73, 0.15));
    g.add(disc(lcd('6.42', 'bar'), 0.19, 0, 0.73, 0.152), alongX(cyl(0.04, 0.04, 0.12, MAT.dark, 0.29, 0.73)));
    return { led: [-0.17, 0.9, 0.11] };
  }
  function flow(g) {
    const y = 0.3;
    g.add(alongX(cyl(0.085, 0.085, 1.1, MAT.steel, 0, y)));
    for (const x of [-0.5, 0.5]) {
      g.add(alongX(cyl(0.18, 0.18, 0.05, MAT.steel, x, y)));
      for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; g.add(alongX(cyl(0.018, 0.018, 0.08, MAT.dark, x, y + Math.cos(a) * 0.14, Math.sin(a) * 0.14, 8))); }
    }
    g.add(box(0.5, 0.3, 0.3, MAT.shell, 0, y + 0.02), cyl(0.045, 0.045, 0.1, MAT.steel, 0, y + 0.22));
    g.add(box(0.34, 0.24, 0.22, MAT.olive, 0, 0.69), plate(card('kg/h', 'mass flow'), 0.24, 0.12, 0, 0.69, 0.112));
    const arrows = [];
    for (let i = 0; i < 4; i++) { const m = mesh(new T.ConeGeometry(0.05, 0.12, 16), glow(0xeadac7, 0.9), 0, y, 0.21); m.rotation.z = -Math.PI / 2; arrows.push(m); g.add(m); }
    return { led: [0.13, 0.775, 0.112], anim: t => arrows.forEach((m, i) => { const p = (t * 0.3 + i / 4) % 1; m.position.x = -0.55 + p * 1.1; m.material.opacity = Math.sin(p * Math.PI) * 0.95; }) };
  }
  function gauge(g) {
    g.add(cyl(0.032, 0.032, 0.24, MAT.steel, 0, 0.12), hex(0.085, 0.06, MAT.steel, 0, 0.27), cyl(0.03, 0.03, 0.1, MAT.steel, 0, 0.34));
    const cy = 0.72, R = 0.33;
    g.add(alongZ(cyl(R, R, 0.13, MAT.steel, 0, cy, 0)), torus(R, 0.03, MAT.steel, 0, cy, 0.065), disc(dial(16, 'bar'), R - 0.02, 0, cy, 0.067));
    const needle = new T.Group(); needle.position.set(0, cy, 0.08);
    needle.add(box(0.016, 0.25, 0.008, MAT.dark, 0, 0.095, 0), alongZ(cyl(0.025, 0.025, 0.02, MAT.dark, 0, 0, 0)));
    g.add(needle);
    const glass = new T.Mesh(new T.CircleGeometry(R - 0.01, 48), MAT.glass); glass.position.set(0, cy, 0.096); g.add(glass);
    const base = (135 - 270 * 6.2 / 16) * Math.PI / 180;
    return { led: [0, cy + R + 0.035, 0], anim: t => { needle.rotation.z = base + Math.sin(t * 0.7) * 0.05 + Math.sin(t * 2.9) * 0.012; } };
  }
  function valve(g) {
    g.add(cyl(0.19, 0.19, 0.05, MAT.cast, 0, 0.025), cyl(0.1, 0.12, 0.14, MAT.cast, 0, 0.12));     // inlet flange and nozzle
    const body = ball(0.19, MAT.cast, 0, 0.32); body.scale.set(1, 0.95, 1); g.add(body);
    g.add(alongX(cyl(0.095, 0.095, 0.24, MAT.cast, 0.2, 0.3)), alongX(cyl(0.17, 0.17, 0.05, MAT.cast, 0.34, 0.3)));  // outlet
    g.add(cyl(0.15, 0.15, 0.05, MAT.olive, 0, 0.52), cyl(0.018, 0.018, 0.48, MAT.olive, -0.115, 0.78), cyl(0.018, 0.018, 0.48, MAT.olive, 0.115, 0.78));
    const pts = []; for (let i = 0; i <= 280; i++) { const a = i / 280 * Math.PI * 14; pts.push([Math.cos(a) * 0.065, -0.42 * i / 280, Math.sin(a) * 0.065]); }
    const spring = new T.Group(); spring.position.y = 0.99; spring.add(pipe(pts, 0.011, MAT.spring, 280)); g.add(spring);
    g.add(cyl(0.15, 0.15, 0.05, MAT.olive, 0, 1.045), cyl(0.06, 0.07, 0.14, MAT.olive, 0, 1.14));
    const lever = box(0.3, 0.024, 0.024, MAT.steel, 0.13, 1.12, 0); lever.rotation.z = -0.35; g.add(lever);
    g.add(plate(card('19.8', 'set, bar'), 0.2, 0.1, 0, 0.3, 0.196));
    const puff = mesh(new T.SphereGeometry(0.06, 16, 12), glow(0xeadac7, 0), 0.4, 0.3, 0); g.add(puff);
    return { led: [-0.1, 1.085, 0.11], anim: t => {
      const p = (t % 7) / 7, lift = p > 0.84 ? Math.sin((p - 0.84) / 0.16 * Math.PI) : 0;
      spring.scale.y = 1 - 0.09 * lift;
      puff.position.x = 0.4 + lift * 0.18; puff.scale.setScalar(1 + lift * 2.2); puff.material.opacity = 0.45 * lift;
    } };
  }
  function detector(g) {
    g.add(cyl(0.16, 0.18, 0.04, MAT.dark, 0, 0.02), cyl(0.022, 0.022, 0.86, MAT.steel, 0, 0.47, -0.13), box(0.1, 0.07, 0.05, MAT.steel, 0, 0.8, -0.105));
    g.add(box(0.34, 0.4, 0.18, MAT.shell, 0, 0.8, 0), plate(card('CO₂', 'gas detector', molecule), 0.26, 0.13, 0, 0.86, 0.091));
    g.add(cyl(0.08, 0.08, 0.16, MAT.dark, 0, 0.52), cyl(0.07, 0.07, 0.02, MAT.steel, 0, 0.43), cyl(0.03, 0.03, 0.12, MAT.steel, 0, 1.06));
    for (const y of [0.47, 0.51, 0.55]) g.add(alongZ(torus(0.083, 0.008, MAT.steel, 0, y, 0)));   // grille
    const gas = [];
    for (let i = 0; i < 12; i++) { const m = mesh(new T.SphereGeometry(0.02, 10, 8), glow(0xeadac7, 0)); m.userData.a = i * 2.39996; m.userData.o = i / 12; gas.push(m); g.add(m); }
    return { led: [0.12, 0.965, 0.092], anim: t => gas.forEach(m => { const p = (t * 0.22 + m.userData.o) % 1, r = 0.38 * (1 - p), a = m.userData.a + p * 1.4; m.position.set(Math.cos(a) * r, 0.08 + p * 0.34, Math.sin(a) * r); m.material.opacity = Math.sin(p * Math.PI) * 0.8; }) };
  }
  function level(g) {
    g.add(cyl(0.3, 0.3, 0.03, MAT.steel, 0, 0.015));
    const liq = mesh(new T.CylinderGeometry(0.285, 0.285, 1, 40).translate(0, 0.5, 0), MAT.liquid, 0, 0.03, 0); g.add(liq);
    const top = new T.Mesh(new T.CircleGeometry(0.285, 40), glow(0xc9d8cc, 0.55)); top.rotation.x = -Math.PI / 2; g.add(top);
    const shell = cyl(0.3, 0.3, 0.94, MAT.glass, 0, 0.5); shell.renderOrder = 2; g.add(shell);
    for (const y of [0.035, 0.965]) g.add(alongZ(torus(0.3, 0.014, MAT.steel, 0, y, 0)));
    g.add(cyl(0.31, 0.31, 0.03, MAT.steel, 0, 0.985), cyl(0.09, 0.09, 0.08, MAT.steel, 0, 1.04), cyl(0.14, 0.14, 0.04, MAT.steel, 0, 1.1));
    g.add(cyl(0.16, 0.16, 0.2, MAT.olive, 0, 1.22), plate(card('mm', 'level'), 0.2, 0.1, 0, 1.22, 0.163));
    const lid = ball(0.16, MAT.olive, 0, 1.32); lid.scale.y = 0.3; g.add(lid);
    g.add(cyl(0.01, 0.01, 0.9, MAT.steel, 0, 0.53), plate(strip(), 0.1, 0.9, 0.37, 0.5, 0));
    const pulses = [0, 0.5].map(o => { const m = new T.Mesh(new T.RingGeometry(0.02, 0.05, 32), glow(0xeadac7, 0)); m.rotation.x = -Math.PI / 2; m.userData.o = o; g.add(m); return m; });
    return { led: [0.11, 1.3, 0.12], anim: t => {
      const lv = 0.5 + 0.13 * Math.sin(t * 0.45);
      liq.scale.y = lv * 0.94; top.position.y = 0.032 + lv * 0.94;
      pulses.forEach(m => { const p = (t * 0.6 + m.userData.o) % 1; m.position.y = 0.97 - p * (0.97 - top.position.y); m.scale.setScalar(1 + p * 4); m.material.opacity = 0.8 * (1 - p); });
    } };
  }
  function humidity(g) {
    g.add(cyl(0.17, 0.17, 0.04, MAT.steel, 0, 0.02));
    const cell = cyl(0.15, 0.15, 0.34, MAT.glass, 0, 0.21); cell.renderOrder = 2; g.add(cell);
    g.add(cyl(0.17, 0.17, 0.04, MAT.steel, 0, 0.4), alongX(cyl(0.022, 0.022, 0.24, MAT.steel, -0.26, 0.1)), alongX(cyl(0.022, 0.022, 0.24, MAT.steel, 0.26, 0.32)));
    const tip = new T.MeshStandardMaterial({ map: sinter().t, roughness: 0.8, metalness: 0.3 });
    g.add(cyl(0.045, 0.045, 0.16, tip, 0, 0.2), ball(0.045, tip, 0, 0.12), cyl(0.045, 0.045, 0.1, MAT.steel, 0, 0.33));
    g.add(hex(0.08, 0.05, MAT.steel, 0, 0.445), cyl(0.04, 0.04, 0.36, MAT.steel, 0, 0.65), cyl(0.13, 0.13, 0.18, MAT.shell, 0, 0.92));
    const lid = ball(0.13, MAT.shell, 0, 1.01); lid.scale.y = 0.3; g.add(lid);
    g.add(plate(card('°C', 'dew point', drop), 0.2, 0.1, 0, 0.92, 0.133));
    const drops = [];
    for (let i = 0; i < 9; i++) { const a = i * 2.4, m = mesh(new T.SphereGeometry(0.014, 10, 8), glow(0xdfe9e2, 0), Math.cos(a) * 0.14, 0.08 + (i * 0.37 % 1) * 0.26, Math.sin(a) * 0.14); m.userData.o = i / 9; drops.push(m); g.add(m); }
    return { led: [0.09, 1.0, 0.09], anim: t => drops.forEach(m => { const p = (t * 0.25 + m.userData.o) % 1; m.scale.setScalar(0.3 + p * 1.2); m.material.opacity = p < 0.85 ? p * 0.9 : (1 - p) / 0.15 * 0.75; }) };
  }
  function ph(g) {
    const bx = -0.14, tx = 0.3;
    const beaker = cyl(0.23, 0.2, 0.5, MAT.glass, bx, 0.25); beaker.renderOrder = 2; g.add(beaker);
    g.add(cyl(0.215, 0.2, 0.3, MAT.liquid, bx, 0.16), cyl(0.028, 0.028, 0.66, MAT.tube, bx, 0.46), ball(0.05, MAT.bulb, bx, 0.12));
    g.add(cyl(0.006, 0.006, 0.6, MAT.steel, bx, 0.47), cyl(0.04, 0.04, 0.12, MAT.dark, bx, 0.85));
    g.add(pipe([[bx, 0.91, 0], [bx + 0.02, 1.02, 0], [0.12, 1.06, 0.02], [0.27, 0.98, 0.03]], 0.012, MAT.dark));
    g.add(cyl(0.1, 0.11, 0.03, MAT.dark, tx, 0.015, -0.03), cyl(0.02, 0.02, 0.7, MAT.steel, tx, 0.37, -0.03), box(0.32, 0.26, 0.1, MAT.shell, tx, 0.85, 0));
    const disp = card('7.02', 'pH'); g.add(plate(disp, 0.26, 0.13, tx, 0.86, 0.051));
    const bub = [];
    for (let i = 0; i < 6; i++) { const m = mesh(new T.SphereGeometry(0.011, 8, 6), glow(0xf3f6f1, 0), bx + ((i * 0.37) % 1 - 0.5) * 0.24, 0.1, ((i * 0.61) % 1 - 0.5) * 0.24); m.userData.o = i / 6; bub.push(m); g.add(m); }
    let shown = '7.02';
    return { led: [tx + 0.13, 0.955, 0.051], anim: t => {
      bub.forEach(m => { const p = (t * 0.3 + m.userData.o) % 1; m.position.y = 0.05 + p * 0.25; m.material.opacity = Math.sin(p * Math.PI) * 0.8; });
      const v = (7 + Math.sin(t * 0.8) * 0.03).toFixed(2); if (v !== shown) { shown = v; disp.draw(v); }
    } };
  }
  function differential(g) {
    g.add(box(0.44, 0.16, 0.24, MAT.steel, 0, 0.44, 0), plate(card('H Δp L', 'differential'), 0.28, 0.14, 0, 0.44, 0.121));
    for (const s of [-1, 1]) {
      g.add(alongX(cyl(0.12, 0.12, 0.06, MAT.steel, s * 0.25, 0.44)));
      for (let k = 0; k < 4; k++) { const a = (k + 0.5) / 4 * Math.PI * 2; g.add(alongX(cyl(0.016, 0.016, 0.09, MAT.dark, s * 0.25, 0.44 + Math.cos(a) * 0.085, Math.sin(a) * 0.085, 8))); }
      g.add(plate(card(s < 0 ? 'H' : 'L', s < 0 ? 'high side' : 'low side'), 0.16, 0.08, s * 0.285, 0.44, 0, s * Math.PI / 2));
      g.add(pipe([[s * 0.25, 0.38, 0], [s * 0.25, 0.24, 0], [s * 0.32, 0.12, 0], [s * 0.44, 0.05, 0]], 0.018, MAT.steel), cyl(0.04, 0.04, 0.04, MAT.steel, s * 0.46, 0.02, 0));
    }
    g.add(cyl(0.05, 0.05, 0.1, MAT.steel, 0, 0.57), alongZ(cyl(0.22, 0.22, 0.28, MAT.olive, 0, 0.84, 0)), torus(0.2, 0.022, MAT.steel, 0, 0.84, 0.14));
    g.add(disc(lcd('1 850', 'mmH₂O', 'Δp'), 0.175, 0, 0.84, 0.142), alongX(cyl(0.035, 0.035, 0.1, MAT.dark, 0.27, 0.84)));
    return { led: [-0.15, 1.0, 0.1] };
  }

  const BUILD = {
    'Temperature Transmitter': temperature, 'Pressure Transmitter': pressure, 'Flow Transmitter': flow, 'Pressure Gauge': gauge,
    'Pressure Safety Valve': valve, 'Detector': detector, 'Level Transmitter': level, 'Humidity Sensor': humidity,
    'pH Analyzer': ph, 'Differential Pressure Transmitter': differential,
  };
  const KEY = Object.fromEntries(Object.keys(BUILD).map(k => [k.toLowerCase(), k]));

  function addStatus(g, at) {
    const ringMat = glow(STATUS.ok, 0.95), haloMat = glow(STATUS.ok, 0);
    ringMat.side = haloMat.side = T.DoubleSide;
    const ring = new T.Mesh(new T.RingGeometry(0.56, 0.62, 64), ringMat), halo = new T.Mesh(new T.RingGeometry(0.62, 0.7, 64), haloMat);
    ring.rotation.x = halo.rotation.x = -Math.PI / 2; ring.position.y = 0.012; halo.position.y = 0.011;
    const led = new T.Mesh(new T.SphereGeometry(0.028, 12, 10), new T.MeshBasicMaterial({ color: STATUS.ok })); led.position.set(...at);
    g.add(ring, halo, led);
    Object.assign(g.userData, {
      ring, halo, led, status: 'ok',
      setStatus(s) { const c = STATUS[s] ?? STATUS.ok; g.userData.status = STATUS[s] ? s : 'ok'; ringMat.color.setHex(c); haloMat.color.setHex(c); led.material.color.setHex(c); haloMat.opacity = 0; led.visible = true; },
      pulse(t) { if (g.userData.status !== 'over') return; const k = (t * 0.9) % 1; halo.scale.setScalar(1 + k * 0.45); haloMat.opacity = 0.55 * (1 - k); led.visible = Math.sin(t * 6) > -0.3; },
    });
  }
  function create(type, { status = 'ok' } = {}) {
    const key = KEY[String(type).toLowerCase()];
    if (!key) throw new Error(`Unknown instrument type "${type}". Known: ${Object.keys(BUILD).join(', ')}`);
    const g = new T.Group(); g.name = key;
    const r = BUILD[key](g);
    addStatus(g, r.led);
    g.userData.type = key; g.userData.anim = r.anim;
    g.userData.setStatus(status);
    if (r.anim) r.anim(0);
    g.userData.dispose = () => { live.delete(g); g.traverse(o => { if (o.geometry) o.geometry.dispose(); }); };
    live.add(g);
    return g;
  }
  function tick(t) { live.forEach(g => { if (g.userData.anim) g.userData.anim(t); g.userData.pulse(t); }); }
  return { create, tick, types: Object.keys(BUILD), STATUS };
})(); }
