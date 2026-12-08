"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

/**
 * Three ring bands of black glass whose rims catch the light in two colours from the 44.01 palette, Olivine and Calcite. They tumble slowly, lean towards
 * the pointer, and swing into line when `align` is set: the instruments coming into calibration. `launch` flies the
 * camera into them before the page changes.
 */
interface Props {
  /**
   * where the rings sit: beside the front-page headline, beside the sign-in card (slower, a little dimmer), in the
   * middle of the dashboard while a page loads, or parked at its top right behind the work, where they stop
   */
  place?: "hero" | "side" | "load" | "park";
  align?: boolean;
  launch?: boolean;
}

/* radius, band width and thickness, starting tilt (rad), tumble speed (rad/s) and where each ring's colours start */
/* Olivine-400 and Calcite, as raw sRGB: the shader writes its colour straight out */
const srgb = (hex: number) => new THREE.Vector3(((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255);
const OLIVINE = 0x9ead69, CALCITE = 0xeadac7;

const RINGS = [
  { r: 2.6, w: 0.14, d: 0.06, tilt: [1.05, 0.3, -0.5], spin: [0.09, 0.06, 0.012], hue: 0.0 },
  { r: 1.95, w: 0.11, d: 0.05, tilt: [0.95, -0.2, -0.45], spin: [-0.07, 0.11, -0.015], hue: 0.31 },
  { r: 1.12, w: 0.075, d: 0.04, tilt: [0.5, 0.7, -0.85], spin: [0.14, -0.09, 0.03], hue: 0.62 },
] as const;

const VERTEX = /* glsl */ `
  varying vec3 vN;
  varying vec3 vV;
  varying vec3 vP;
  varying vec3 vLN;
  void main() {
    vP = position;
    vLN = normal;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vN = normalize(normalMatrix * normal);
    vV = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`;

const FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uHue;
  uniform float uGlow;
  uniform vec3 uA;
  uniform vec3 uB;
  varying vec3 vN;
  varying vec3 vV;
  varying vec3 vP;
  varying vec3 vLN;
  void main() {
    vec3 n = normalize(vN), v = normalize(vV);
    float ndv = clamp(abs(dot(n, v)), 0.0, 1.0);
    float around = atan(vP.y, vP.x) / 6.28318;
    float rimSide = 1.0 - abs(normalize(vLN).z);            // 1 on the rims, 0 on the flat faces
    // each rim drifts between the two colours around the ring and with the viewing angle
    float k = 0.5 + 0.5 * sin(6.28318 * (around + uHue + uTime * 0.035) + (1.0 - ndv) * 2.2);
    vec3 hue = mix(uA, uB, k);
    vec3 r = reflect(-v, n);
    // the rims light up only where they reflect one of two soft lights, so bright arcs travel as the rings turn
    float catchLight = pow(max(dot(r, normalize(vec3(-0.35, 0.75, 0.55))), 0.0), 3.0)
                     + 0.7 * pow(max(dot(r, normalize(vec3(0.7, -0.25, 0.6))), 0.0), 3.0);
    float rim = rimSide * (0.1 + 1.3 * catchLight + 0.3 * pow(1.0 - ndv, 2.0));
    float sky = pow(max(r.y, 0.0), 2.0);                     // a soft studio sky reflected in the black faces
    float sheen = (1.0 - rimSide) * (0.03 + 0.1 * sky + 0.3 * pow(1.0 - ndv, 4.0));
    float spec = pow(max(dot(n, normalize(normalize(vec3(-0.35, 0.75, 0.55)) + v)), 0.0), 70.0);
    vec3 col = vec3(0.012) + hue * rim * uGlow + vec3(sheen) + hue * sheen * 0.6 + vec3(0.8) * spec;
    gl_FragColor = vec4(col, 1.0);
  }
`;

function ringGeometry(r: number, w: number, d: number) {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, r, 0, Math.PI * 2, false);
  const hole = new THREE.Path();
  hole.absarc(0, 0, r - w, 0, Math.PI * 2, true);
  shape.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: d, bevelEnabled: true, bevelThickness: d * 0.3, bevelSize: d * 0.3, bevelSegments: 3, curveSegments: 240,
  });
  g.translate(0, 0, -d / 2);
  return g;
}

// Built once and kept: the public layout holds this canvas, so moving between the front page and sign-in only changes
// these props, and the same rings glide to their new place instead of being replaced.
export default function Rings({ place = "hero", align = false, launch = false }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const live = useRef({ place, align, launch, snap: false });
  const wake = useRef<(() => void) | null>(null);
  const born = useRef<number | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    // a change in the first moments (the page turned out to be loading) jumps there instead of gliding
    const snap = born.current !== null && performance.now() - born.current < 400;
    live.current = { place, align, launch, snap };
    wake.current?.();
  }, [place, align, launch]);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: el, antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch {
      setFailed(true);
      return;
    }
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setClearColor(0x000000, 0);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
    const baseZ = 10;
    camera.position.z = baseZ;
    const group = new THREE.Group();
    scene.add(group);

    const geos = RINGS.map((c) => ringGeometry(c.r, c.w, c.d));
    const mats = RINGS.map((c) => new THREE.ShaderMaterial({
      vertexShader: VERTEX, fragmentShader: FRAGMENT,
      uniforms: { uTime: { value: 0 }, uHue: { value: c.hue }, uGlow: { value: 1 }, uA: { value: srgb(OLIVINE) }, uB: { value: srgb(CALCITE) } },
    }));
    const meshes = geos.map((g, i) => { const m = new THREE.Mesh(g, mats[i]); group.add(m); return m; });

    const resize = () => {
      const w = el.clientWidth, h = el.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    // where the group should be for the current place and screen shape; portrait fits the outer ring to the width
    const goal = () => {
      const place = live.current.place;
      const halfH = Math.tan((camera.fov * Math.PI) / 360) * baseZ, halfW = halfH * camera.aspect;
      if (place === "load") return { x: 0, y: 0.25, s: Math.min(0.62, (0.8 * Math.min(halfW, halfH)) / RINGS[0].r) };
      if (place === "park") {
        const s = camera.aspect >= 1.1 ? 0.85 : 0.62, r = s * RINGS[0].r;
        return { x: halfW - 0.4 * r, y: halfH - 0.36 * r, s }; // tucked into the corner, the outer ring running off it
      }
      const side = place === "side";
      if (camera.aspect >= 1.1) return { x: side ? 2.0 : 1.7, y: 0, s: side ? 0.9 : 1 };
      return { x: 0, y: side ? 0.4 : 1.25, s: Math.min(side ? 0.95 : 0.78, (1.15 * halfW) / RINGS[0].r) };
    };
    const ro = new ResizeObserver(() => { resize(); wake.current?.(); });
    ro.observe(el);
    resize();

    let tx = 0, ty = 0;
    const dash = () => live.current.place === "load" || live.current.place === "park";
    const onMove = (e: PointerEvent) => {
      if (reduce || e.pointerType === "touch" || dash()) return;
      tx = (e.clientX / window.innerWidth) * 2 - 1;
      ty = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onMove);

    const qFree = new THREE.Quaternion();
    // the lined-up pose: tilted enough that the rims catch the light, concentric like a gauge face
    const qAlign = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.68, -0.62, 0.12));
    const euler = new THREE.Euler();
    // a page that opens aligned (sign-in loaded directly) starts aligned; after that, changes ease in
    let t = 0, a = live.current.align ? 1 : 0, l = 0, px = 0, py = 0, raf = 0, last = performance.now(), speed = 1, glow = 1.15, settled = false;
    const frame = () => {
      raf = requestAnimationFrame(frame);
      const now = performance.now(), dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (document.hidden) return;
      if (live.current.snap) {
        live.current.snap = false;
        settled = false;
        a = live.current.align ? 1 : 0;
      }
      const place = live.current.place, side = place === "side" || place === "park";
      const g = goal(), k = settled ? 1 - Math.exp(-dt * 2.4) : 1;
      settled = true;
      if (dash()) { tx = 0; ty = 0; }
      group.position.x += (g.x - group.position.x) * k;
      group.position.y += (g.y - group.position.y) * k;
      group.scale.setScalar(group.scale.x + (g.s - group.scale.x) * k);
      speed += ((side ? 0.6 : 1) - speed) * k;
      glow += ((side ? 0.95 : 1.15) - glow) * k;
      t += dt * (reduce ? 0.2 : speed);
      const want = live.current.align || live.current.launch ? 1 : 0;
      a += (want - a) * Math.min(1, dt * 2.2);
      l += ((live.current.launch ? 1 : 0) - l) * Math.min(1, dt * 2.6);
      const s = a * a * (3 - 2 * a);
      meshes.forEach((m, i) => {
        const c = RINGS[i];
        euler.set(c.tilt[0] + c.spin[0] * t, c.tilt[1] + c.spin[1] * t, c.tilt[2] + c.spin[2] * t);
        qFree.setFromEuler(euler);
        m.quaternion.slerpQuaternions(qFree, qAlign, s);
        mats[i].uniforms.uTime.value = t;
        mats[i].uniforms.uGlow.value = glow * (1 + 0.6 * s + 0.8 * l); // lined up, the rims brighten
      });
      px += (tx - px) * Math.min(1, dt * 3);
      py += (ty - py) * Math.min(1, dt * 3);
      group.rotation.set(py * 0.22, px * 0.32, 0);
      camera.position.z = baseZ - l * (baseZ - 3.2);
      renderer.render(scene, camera);
      // parked and lined up, the rings stop: no more frames until something changes
      const still = Math.abs(g.x - group.position.x) + Math.abs(g.y - group.position.y) + Math.abs(g.s - group.scale.x) < 0.003;
      if (place === "park" && still && a > 0.998 && Math.abs(px) + Math.abs(py) < 0.002) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    };
    wake.current = () => {
      if (raf) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };
    born.current = performance.now();
    frame();

    return () => {
      wake.current = null;
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("pointermove", onMove);
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      renderer.dispose();
    };
  }, []);

  if (failed) {
    // no WebGL: three still ellipses in the same colours
    return (
      <svg className="rings" data-place={place} viewBox="0 0 1000 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id="ringsFallback" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#9ead69" />
            <stop offset="1" stopColor="#eadac7" />
          </linearGradient>
        </defs>
        <g fill="none" stroke="url(#ringsFallback)" opacity="0.75">
          <ellipse cx="660" cy="400" rx="190" ry="350" strokeWidth="7" transform="rotate(-28 660 400)" />
          <ellipse cx="660" cy="410" rx="140" ry="260" strokeWidth="6" transform="rotate(-32 660 410)" />
          <ellipse cx="670" cy="400" rx="80" ry="150" strokeWidth="5" transform="rotate(30 670 400)" />
        </g>
      </svg>
    );
  }
  return <canvas ref={canvas} className="rings" data-place={place} aria-hidden="true" />;
}
