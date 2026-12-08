// @ts-nocheck
/**
 * The location picker: the site's plant model with the chosen area in view. A click on the unit's ground or equipment
 * pins the sensor there; dragging the pin moves it; the arrow keys nudge it and Page Up / Page Down raise and lower it.
 * Spots off the area's unit are refused. Positions go out in the site's own frame (lib/layout.ts).
 */
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { areaLabel, MAX_HEIGHT, onPad, siteLayout, unitOfArea, type Pos } from "../../lib/layout";
import { createInstrumentModels } from "./models";
import { buildPlant, fromScene, GEO, PAD, place, reach, toScene, unitOfGroup } from "./plant";

/** Another instrument on the site, drawn as a grey dot so a new pin does not land on it. unit: C, L or F. */
export interface PickerOther { id: string; tag: string; unit: string; area: string | null; pos: Pos | null }
export interface PickerOptions {
  site: string; area: string; type: string; tag: string;
  /** the instrument being moved, if it is already on the register */
  self?: string | null;
  value: Pos | null;
  others: PickerOther[];
  onChange: (p: Pos) => void;
  onRefuse: (message: string) => void;
}
export interface Picker { set(p: Pos): boolean; stop(): void }

const MS = 0.75, LIFT = 0.45;

/** Mounts the picker in host; null when the browser has no WebGL. */
export function mountPicker(host: HTMLElement, o: PickerOptions): Picker | null {
  const unit = unitOfArea(o.site, o.area), layout = siteLayout(o.site);
  if (!unit || !layout) return null;
  const code = unit.code, key = code + '|' + o.area, a = GEO[key] || { x: PAD[code].x, z: PAD[code].z, w: 4, d: 4 };
  const canvas = document.createElement('canvas');
  let r;
  try { r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch (e) { return null; }
  THREE.ColorManagement.enabled = false;   // the plant's colours are set for the Visualise model, which runs without it
  r.outputColorSpace = THREE.LinearSRGBColorSpace;
  r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); r.setClearColor(0x000000, 0);
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
  canvas.className = 'pk-cv'; canvas.tabIndex = 0;
  canvas.setAttribute('aria-label', `Plant model. Click where ${o.tag || 'the sensor'} sits; drag the pin to move it. Arrow keys move the pin, Page Up and Page Down raise and lower it.`);
  const tagEl = document.createElement('div'); tagEl.className = 'pk-tag'; tagEl.textContent = o.tag || 'New instrument'; tagEl.hidden = true;
  host.append(canvas, tagEl);

  const sc = new THREE.Scene();
  const hemi = new THREE.HemisphereLight(0xffffff, 0xbeb290, 0.95 * Math.PI);
  const sun = new THREE.DirectionalLight(0xfff6e8, 0.72 * Math.PI);
  sun.position.set(a.x - 30, 70, a.z + 46); sun.target.position.set(a.x, 0, a.z);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0005;
  Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 40, bottom: -40, near: 1, far: 220 });
  sc.add(hemi, sun, sun.target);
  const shows = (u) => layout.units.some((x) => x.code === u);
  const P = buildPlant(sc, shows);
  /* the area's own unit stays solid; the rest of the site fades */
  Object.entries(P.groups).forEach(([k, g]) => {
    if (unitOfGroup(k) === code) return;
    g.userData.mats.forEach((m) => { m.transparent = true; m.opacity = 0.22; m.depthWrite = false; });
  });
  if (P.rings[key]) P.rings[key].material.opacity = 0.75;
  if (P.rings['unit|' + code]) P.rings['unit|' + code].material.opacity = 0.55;

  /* the other instruments: grey dots where the model puts them */
  const byKey = {};
  o.others.forEach((x) => { const k = x.unit + '|' + (x.area ?? ''); (byKey[k] = byKey[k] || []).push(x); });
  let auto = null;
  const dotGeo = new THREE.SphereGeometry(0.2, 14, 10), dotMat = new THREE.MeshBasicMaterial({ color: 0x746f5e, transparent: true, opacity: 0.55 });
  Object.entries(byKey).forEach(([k, list]) => {
    if (!shows(k[0])) return;
    list.sort((p, q) => p.tag.localeCompare(q.tag));
    place(k, list).forEach((v, i) => {
      if (list[i].id === o.self) { if (k === key) auto = v; return; }
      const d = new THREE.Mesh(dotGeo, dotMat); d.position.copy(v); sc.add(d);
    });
  });

  /* the pin: the instrument's own model, a glass halo to grab it by, and a line down to the ground */
  const models = createInstrumentModels();
  const pin = new THREE.Group(); pin.visible = false; sc.add(pin);
  let model = null;
  try { model = models ? models.create(o.type) : null; } catch (e) { model = null; }
  if (model) { model.scale.setScalar(MS); model.position.y = -0.65 * MS; model.userData.setStatus?.('ok'); pin.add(model); }
  else pin.add(new THREE.Mesh(new THREE.SphereGeometry(0.32, 18, 14), new THREE.MeshBasicMaterial({ color: 0x6f7f35 })));
  const halo = new THREE.Mesh(new THREE.SphereGeometry(0.75, 24, 16), new THREE.MeshBasicMaterial({ color: 0xb2be8b, transparent: true, opacity: 0.22, depthWrite: false }));
  pin.add(halo);
  const stalkGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
  const stalk = new THREE.Line(stalkGeo, new THREE.LineDashedMaterial({ color: 0x576627, dashSize: 0.25, gapSize: 0.18 }));
  stalk.visible = false; sc.add(stalk);
  const foot = new THREE.Mesh(new THREE.RingGeometry(0.35, 0.5, 32), new THREE.MeshBasicMaterial({ color: 0x576627, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false }));
  foot.rotation.x = -Math.PI / 2; foot.visible = false; sc.add(foot);
  let cur = null;
  const show = (v) => {
    cur = v.clone();
    pin.position.copy(cur); pin.visible = true;
    pin.rotation.y = Math.atan2(cur.x - a.x, cur.z - a.z);   // face out from the equipment, as on the Visualise model
    stalkGeo.setFromPoints([cur.clone().add(new THREE.Vector3(0, -0.4, 0)), new THREE.Vector3(cur.x, 0.02, cur.z)]);
    stalk.computeLineDistances(); stalk.visible = cur.y > 0.9;
    foot.position.set(cur.x, 0.03, cur.z); foot.visible = true;
  };
  const emit = () => o.onChange(fromScene(code, cur));

  /* camera: the area in view, the pin centred if there is one */
  const cam = new THREE.PerspectiveCamera(36, 1, 0.3, 600);
  const ctl = new OrbitControls(cam, canvas);
  Object.assign(ctl, { enableDamping: true, dampingFactor: 0.1, screenSpacePanning: true, rotateSpeed: 0.6, minDistance: 3, maxDistance: 140, maxPolarAngle: 1.45 });
  const start = o.value ? toScene(code, o.value) : auto;
  if (start) { show(start); if (!o.value) emit(); }   // an unpinned instrument starts where the model already shows it
  const c = start ? start.clone() : new THREE.Vector3(a.x, 2, a.z), size = Math.max(14, reach(a) * 2 + 8);
  const fitDistance = () => (size / 2) / Math.tan(Math.min(cam.fov * Math.PI / 180, 2 * Math.atan(Math.tan(cam.fov * Math.PI / 360) * cam.aspect)) / 2);
  const frame = () => { const d = fitDistance(), az = 0.55, el = 0.62; cam.position.set(c.x + Math.sin(az) * Math.cos(el) * d, c.y + Math.sin(el) * d, c.z + Math.cos(az) * Math.cos(el) * d); ctl.target.copy(c); ctl.update(); };

  /* where a pointer meets the plant: a spot just off the surface it hits, on the area's unit only */
  const rc = new THREE.Raycaster(), nd = new THREE.Vector2(), up = new THREE.Vector3(0, 1, 0);
  const ray = (e) => { const b = canvas.getBoundingClientRect(); nd.set((e.clientX - b.left) / b.width * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1); rc.setFromCamera(nd, cam); };
  const label = (u) => layout.units.find((x) => x.code === u)?.label ?? 'another unit';
  function surfaceAt(e, quiet) {
    ray(e);
    const h = rc.intersectObjects(P.pick, false)[0];
    if (!h) { if (!quiet) o.onRefuse(`Click on ${unit.label}: its ground or one of its pieces of equipment.`); return null; }
    if (h.object.userData.unit !== code) { if (!quiet) o.onRefuse(`That is ${label(h.object.userData.unit)}. ${areaLabel(o.area)} is on ${unit.label}, so the pin goes there.`); return null; }
    const n = h.face ? h.face.normal.clone().transformDirection(h.object.matrixWorld) : up;
    const v = h.point.clone().addScaledVector(n, LIFT);
    v.y = Math.min(MAX_HEIGHT, Math.max(0.3, v.y));
    if (!onPad(unit, fromScene(code, v))) { if (!quiet) o.onRefuse(`That is past the edge of ${unit.label}.`); return null; }
    return v;
  }
  const onPin = (e) => { if (!pin.visible) return false; ray(e); return rc.intersectObject(pin, true).length > 0; };

  let down = null, drag = false;
  const ac = new AbortController(), sig = { signal: ac.signal };
  canvas.addEventListener('pointerdown', (e) => {
    down = [e.clientX, e.clientY];
    if (e.button === 0 && onPin(e)) { drag = true; ctl.enabled = false; canvas.setPointerCapture(e.pointerId); canvas.style.cursor = 'grabbing'; }
  }, sig);
  canvas.addEventListener('pointermove', (e) => {
    if (drag) { const v = surfaceAt(e, true); if (v) { show(v); emit(); } return; }
    if (e.buttons) return;
    canvas.style.cursor = onPin(e) ? 'grab' : surfaceAt(e, true) ? 'crosshair' : '';
  }, sig);
  canvas.addEventListener('pointerup', (e) => {
    if (drag) { drag = false; ctl.enabled = true; canvas.releasePointerCapture(e.pointerId); canvas.style.cursor = 'grab'; down = null; return; }
    if (down && e.button === 0 && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 6) { const v = surfaceAt(e, false); if (v) { show(v); emit(); } }
    down = null;
  }, sig);
  canvas.addEventListener('keydown', (e) => {
    const step = e.shiftKey ? 1 : 0.25;
    const f = ctl.target.clone().sub(cam.position).setY(0).normalize(), rt = new THREE.Vector3().crossVectors(f, up);
    const mv = { ArrowUp: f, ArrowDown: f.clone().negate(), ArrowLeft: rt.clone().negate(), ArrowRight: rt, PageUp: up, PageDown: up.clone().negate() }[e.key];
    if (!mv) return;
    e.preventDefault();
    const v = (cur || new THREE.Vector3(a.x, LIFT, a.z)).clone().addScaledVector(mv, step);
    v.y = Math.min(MAX_HEIGHT, Math.max(0.3, v.y));
    if (!onPad(unit, fromScene(code, v))) return o.onRefuse(`That is past the edge of ${unit.label}.`);
    show(v); emit();
  }, sig);

  let W = 0, H = 0, raf = 0;
  const ro = new ResizeObserver(() => {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    const first = !W; W = w; H = h;
    r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    if (first) frame();
  });
  ro.observe(host);
  const pv = new THREE.Vector3(), t0 = performance.now();
  const loop = () => {
    raf = requestAnimationFrame(loop);
    if (!W) return;
    const t = (performance.now() - t0) / 1000;
    ctl.update(); models?.tick(t);
    halo.material.opacity = drag ? 0.4 : 0.18 + 0.08 * Math.sin(t * 3);
    r.render(sc, cam);
    tagEl.hidden = !cur;
    if (cur) { pv.copy(cur).add(new THREE.Vector3(0, 1.1, 0)).project(cam); tagEl.style.transform = `translate(${Math.round((pv.x + 1) / 2 * W - tagEl.offsetWidth / 2)}px,${Math.round((1 - pv.y) / 2 * H - tagEl.offsetHeight)}px)`; }
  };
  loop();

  return {
    set(p) {
      const v = toScene(code, p);
      if (!onPad(unit, p)) { o.onRefuse(`That is past the edge of ${unit.label}.`); return false; }
      show(v); return true;
    },
    stop() {
      cancelAnimationFrame(raf); ro.disconnect(); ac.abort(); ctl.dispose();
      sc.traverse((x) => { x.geometry?.dispose?.(); (Array.isArray(x.material) ? x.material : [x.material]).forEach((m) => m?.dispose?.()); });
      r.dispose(); r.forceContextLoss(); canvas.remove(); tagEl.remove();
    },
  };
}
