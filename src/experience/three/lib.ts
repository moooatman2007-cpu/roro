import { useEffect, useRef } from "react";
import { useFrame, type RootState } from "@react-three/fiber";
import { isLive } from "../store";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/* ---------- palette (three.js needs concrete colors) ---------- */
export const C = {
  night: "#0b0509",
  dreamNight: "#190811",
  plum: "#2a0f26",
  purple: "#3b1747",
  burgundy: "#5e1a32",
  roseGold: "#e2a48c",
  rose: "#f2a7bd",
  softPink: "#f7c9d6",
  champagne: "#f3dcb2",
  warmWhite: "#fff6ec",
  flame: "#ffc46b",
};

/* ---------- math ---------- */
export const damp = (a: number, b: number, lambda: number, dt: number) =>
  THREE.MathUtils.lerp(a, b, 1 - Math.exp(-lambda * dt));
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const easeOut = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);
/** 0..1 progress of `t` inside the window [a, b]. */
export const seg = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));

/** Settles past 1 and back, like a hinge with a little spring in it. */
export const springy = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.exp(-5.5 * t) * Math.cos(9.5 * t));

/** Values one scene writes every frame and others read (no React re-renders). */
export const fx = {
  /** 0..1 how gathered the final heart is. */
  cosmic: 0,
};

/** Free a geometry / material made in this component when it unmounts. */
export function useDispose(obj: { dispose: () => void }) {
  useEffect(() => () => obj.dispose(), [obj]);
}

/** Deterministic pseudo-random generator so layouts are stable between renders. */
export function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/* ---------- geometry ---------- */
let heartCache: THREE.ExtrudeGeometry | null = null;
/** A plump, beveled 3D heart about 2.2 units wide, centered on the origin. */
export function heartGeometry() {
  if (heartCache) return heartCache;
  const s = new THREE.Shape();
  s.moveTo(5, 5);
  s.bezierCurveTo(5, 5, 4, 0, 0, 0);
  s.bezierCurveTo(-6, 0, -6, 7, -6, 7);
  s.bezierCurveTo(-6, 11, -3, 15.4, 5, 19);
  s.bezierCurveTo(12, 15.4, 16, 11, 16, 7);
  s.bezierCurveTo(16, 7, 16, 0, 10, 0);
  s.bezierCurveTo(7, 0, 5, 5, 5, 5);
  const g = new THREE.ExtrudeGeometry(s, {
    depth: 2.4,
    bevelEnabled: true,
    bevelSegments: 10,
    steps: 1,
    bevelSize: 2.2,
    bevelThickness: 2.6,
    curveSegments: 28,
  });
  g.center();
  g.rotateZ(Math.PI);
  g.scale(0.1, 0.1, 0.1);
  g.computeVertexNormals();
  heartCache = g;
  return g;
}

/** A single cupped, curled petal (base at the origin, facing +z). */
export function petalGeometry(w: number, h: number, cup: number, curl: number, seg = 6) {
  const g = new THREE.PlaneGeometry(w, h, seg, seg + 2);
  g.translate(0, h / 2, 0);
  const p = g.attributes["position"] as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i);
    const y = p.getY(i);
    const v = y / h;
    x *= Math.sin(Math.min(1, v * 1.1) * Math.PI * 0.82 + 0.3);
    const nx = x / (w / 2);
    const z = cup * nx * nx - curl * v * v * v + 0.02 * Math.sin(v * 9 + nx * 3) * w;
    p.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals();
  return g;
}

let roseCache: { head: THREE.BufferGeometry; leaves: THREE.BufferGeometry } | null = null;
/** Procedural rose: spiral of opening petals plus a few leaves. About 0.5 units tall. */
export function roseGeometry() {
  if (roseCache) return roseCache;
  const parts: THREE.BufferGeometry[] = [];
  const N = 15;
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  for (let i = 0; i < N; i++) {
    const t = i / (N - 1);
    const size = 0.16 + t * 0.2;
    const petal = petalGeometry(size * 1.05, size, size * 0.55, size * (0.15 + t * 0.6), 5);
    const angle = i * 2.399963;
    e.set(-(0.08 + t * 1.05), angle, 0, "YXZ");
    q.setFromEuler(e);
    const r = 0.01 + t * 0.07;
    m.compose(new THREE.Vector3(Math.sin(angle) * -r, -t * 0.05, Math.cos(angle) * -r), q, new THREE.Vector3(1, 1, 1));
    petal.applyMatrix4(m);
    parts.push(petal);
  }
  const head = mergeGeometries(parts)!;
  head.computeVertexNormals();

  const leafParts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 4; i++) {
    const leaf = petalGeometry(0.2, 0.42, 0.05, -0.08, 4);
    e.set(-1.35, (i / 4) * Math.PI * 2 + 0.4, 0, "YXZ");
    q.setFromEuler(e);
    m.compose(new THREE.Vector3(0, -0.08, 0), q, new THREE.Vector3(1, 1, 1));
    leaf.applyMatrix4(m);
    leafParts.push(leaf);
  }
  const leaves = mergeGeometries(leafParts)!;
  roseCache = { head, leaves };
  return roseCache;
}

/* ---------- textures ---------- */
const texCache = new Map<string, THREE.Texture>();

function canvasTexture(key: string, w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const hit = texCache.get(key);
  if (hit) return hit;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext("2d")!;
  draw(c);
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  texCache.set(key, t);
  return t;
}

/** Warm handmade paper with fibers. */
export function paperTexture(tint = "#f6e8d6") {
  return canvasTexture(`paper-${tint}`, 512, 512, (c) => {
    c.fillStyle = tint;
    c.fillRect(0, 0, 512, 512);
    const r = rng(7);
    for (let i = 0; i < 9000; i++) {
      const a = r() * 0.06;
      c.fillStyle = r() > 0.5 ? `rgba(120,70,60,${a})` : `rgba(255,255,255,${a * 1.5})`;
      c.fillRect(r() * 512, r() * 512, 1 + r() * 2, 1 + r() * 2);
    }
    c.strokeStyle = "rgba(150,100,80,0.05)";
    for (let i = 0; i < 140; i++) {
      c.beginPath();
      const x = r() * 512;
      const y = r() * 512;
      c.moveTo(x, y);
      c.quadraticCurveTo(x + r() * 30, y + r() * 10, x + r() * 50 - 25, y + r() * 20);
      c.stroke();
    }
  });
}

/** Letter paper: lines, gold border and a small heart. */
export function letterTexture() {
  return canvasTexture("letter", 512, 340, (c) => {
    const paper = paperTexture("#fbf1e4").image as HTMLCanvasElement;
    c.drawImage(paper, 0, 0, 512, 340);
    c.strokeStyle = "rgba(201,160,110,0.9)";
    c.lineWidth = 3;
    c.strokeRect(16, 16, 480, 308);
    c.lineWidth = 1;
    c.strokeRect(24, 24, 464, 292);
    c.strokeStyle = "rgba(120,50,60,0.16)";
    for (let y = 92; y < 300; y += 30) {
      c.beginPath();
      c.moveTo(60, y);
      c.lineTo(452, y);
      c.stroke();
    }
    c.fillStyle = "rgba(160,40,70,0.75)";
    c.font = "40px serif";
    c.textAlign = "center";
    c.fillText("♥", 256, 66);
  });
}

/** Candle stripes. */
export function stripeTexture() {
  return canvasTexture("stripes", 64, 256, (c) => {
    c.fillStyle = "#fff4ea";
    c.fillRect(0, 0, 64, 256);
    c.fillStyle = "#f2a7bd";
    for (let y = -64; y < 256; y += 48) {
      c.save();
      c.translate(0, y);
      c.transform(1, 0.6, 0, 1, 0, 0);
      c.fillRect(0, 0, 64, 16);
      c.restore();
    }
  });
}

/** Soft radial glow for sprites. */
export function glowTexture() {
  return canvasTexture("glow", 128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.25, "rgba(255,255,255,0.45)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
}

/**
 * useFrame that only runs while chapter `id` is on screen (current, or a neighbour during a
 * camera flight). It always runs once on mount so instanced objects get their first pose.
 */
export function useSceneFrame(id: number, cb: (state: RootState, delta: number) => void) {
  const first = useRef(true);
  useFrame((st, d) => {
    if (!first.current && !isLive(id)) return;
    first.current = false;
    cb(st, d);
  });
}
