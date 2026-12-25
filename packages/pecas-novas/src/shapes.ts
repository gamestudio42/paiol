import * as THREE from 'three';
import { CLAY, DARK_WOOD, INSIDE, IRON, LEAF, OLD_WOOD, STONE, STRAW, TILE, WOOD } from './colors';
import type { Brush, Lobe, Sprout, Vec3 } from './types';

export const TAU = Math.PI * 2;
export const v = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);

/** The same chance for the same seed, for parts that have no brush of their own. */
export function dice(seed: number): () => number {
  let s = (seed + 1) * 0x9e3779b1 >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---- Plants

/** Puts any solid in a plant. `high` is the height where the wind moves it in full. */
export function solid(p: Sprout, g: THREE.BufferGeometry, color: string, high: number, light = 1): void {
  const pos = (g.index ? g.toNonIndexed() : g).getAttribute('position');
  for (let i = 0; i < pos.count; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => v(0, 0, 0).fromBufferAttribute(pos, i + k)) as [THREE.Vector3, THREE.Vector3, THREE.Vector3];
    p.triangle(a, b, c, null, color, light * (0.95 + (i % 5) * 0.025), 0, (y) => Math.max(0, y / high) ** 2);
  }
}

export function berry(p: Sprout, r: number, color: string, at: Vec3, high: number, scale: Vec3 = [1, 1, 1], detail = 0): void {
  solid(p, new THREE.IcosahedronGeometry(r, detail).scale(...scale).translate(...at), color, high);
}

/** Points over a crown, `out` times its radius away. `low` keeps them from its foot: -1 is the very bottom. */
export function around(crown: readonly Lobe[], count: number, seed: number, out = 1.02, low = 0.05): Vec3[] {
  const R = dice(seed);
  const points: Vec3[] = [];
  for (let i = 0; points.length < count && i < count * 6; i++) {
    const [x, y, z, r, flat] = crown[i % crown.length]!;
    const a = R() * TAU;
    const h = low + R() * (1 - low);
    const q = Math.sqrt(1 - h * h) * r * out;
    const at: Vec3 = [x + Math.cos(a) * q, y + h * r * flat * out, z + Math.sin(a) * q];
    const buried = crown.some((o) => (o[0] !== x || o[2] !== z || o[1] !== y) && ((at[0] - o[0]) / o[3]) ** 2 + ((at[1] - o[1]) / (o[3] * o[4])) ** 2 + ((at[2] - o[2]) / o[3]) ** 2 < 0.95);
    if (!buried) points.push(at);
  }
  return points;
}

/** Long blade from `at`: `torn` cuts its edges, as the wind does to banana leaves. */
export function blade(p: Sprout, at: Vec3, heading: number, length: number, width: number, rise: number, droop: number, color: string, torn = 0, steps = 7): void {
  const [c, s] = [Math.cos(heading), Math.sin(heading)];
  const mid = (t: number): THREE.Vector3 => v(at[0] + c * length * t * (1 - 0.14 * t), at[1] + rise * t - droop * t * t, at[2] + s * length * t * (1 - 0.14 * t));
  const edge = (t: number, side: number): THREE.Vector3 => {
    const w = width * Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.14));
    return mid(t).add(v(-s * w * side, -w * 0.32, c * w * side));
  };
  const sway = (): number => 0.6;
  for (let k = 0; k < steps; k++) {
    const [t0, t1] = [k / steps, (k + 1) / steps];
    const cut = (torn * ((k * 7) % 5)) / 5 / steps;
    for (const side of [-1, 1]) {
      const n = v(c * t0 * 0.7 - s * side * 0.4, 1, s * t0 * 0.7 + c * side * 0.4).normalize();
      const light = (side > 0 ? 1.05 : 0.88) * (0.84 + 0.22 * t1) * (0.96 + ((k * 3 + side) % 4) * 0.02);
      p.triangle(mid(t0), mid(t1), edge(t0 + cut, side), n, color, light, 1, sway);
      p.triangle(mid(t1), edge(t1 - cut * 0.4, side), edge(t0 + cut, side), n, color, light, 1, sway);
    }
  }
}

/** A leaf like an open hand, facing up and out. */
export function hand(p: Sprout, at: Vec3, heading: number, r: number, color: string, fingers = 7, droop = 0.35): void {
  const o = v(...at);
  for (let i = 0; i < fingers; i++) {
    const a = heading + (i / (fingers - 1) - 0.5) * 4.6;
    const long = r * (1 - Math.abs(i / (fingers - 1) - 0.5) * 0.55);
    const tip = v(at[0] + Math.cos(a) * long, at[1] - droop * long, at[2] + Math.sin(a) * long);
    const half = 0.27;
    const l = v(at[0] + Math.cos(a - half) * long * 0.62, at[1] - droop * long * 0.25, at[2] + Math.sin(a - half) * long * 0.62);
    const g = v(at[0] + Math.cos(a + half) * long * 0.62, at[1] - droop * long * 0.25, at[2] + Math.sin(a + half) * long * 0.62);
    const n = v(Math.cos(a) * 0.3, 1, Math.sin(a) * 0.3).normalize();
    p.triangle(o, l, tip, n, color, 0.9, 1, () => 0.6);
    p.triangle(o, tip, g, n, color, 1.06, 1, () => 0.6);
  }
}

/** Five or six petals around a heart, facing `up`. */
export function blossom(p: Sprout, at: Vec3, r: number, color: string, heart = '#f4c22f', petals = 5, high = 3): void {
  const o = v(...at);
  for (let i = 0; i < petals; i++) {
    const a = (i / petals) * TAU + at[0] * 9;
    const w = Math.PI / petals;
    const q = (t: number, k: number, y: number): THREE.Vector3 => v(at[0] + Math.cos(t) * r * k, at[1] + y, at[2] + Math.sin(t) * r * k);
    p.triangle(o, q(a - w * 0.85, 0.8, r * 0.25), q(a + w * 0.85, 0.8, r * 0.25), v(0, 1, 0), color, 0.95, 0, (y) => Math.max(0, y / high) ** 2);
    p.triangle(q(a - w * 0.85, 0.8, r * 0.25), q(a, 1.12, r * 0.22), q(a + w * 0.85, 0.8, r * 0.25), v(0, 1, 0), color, 1.04, 0, (y) => Math.max(0, y / high) ** 2);
  }
  berry(p, r * 0.26, heart, [at[0], at[1] + r * 0.12, at[2]], high);
}

/** A twig that forks into the crown, for trees that lose their leaves. */
export function twigs(p: Sprout, from: Vec3, crown: readonly Lobe[], color: string, seed: number, each = 5): void {
  const R = dice(seed);
  for (const [x, y, z, r, flat] of crown) {
    p.limb(from, [x, y - r * flat * 0.35, z], 0.05 + r * 0.03, 0.045, 5, color, 9);
    for (let i = 0; i < each; i++) {
      const a = (i / each) * TAU + R();
      const h = R() * 1.1 - 0.15;
      const q = Math.sqrt(Math.max(0.1, 1 - h * h)) * r * 0.95;
      const tip: Vec3 = [x + Math.cos(a) * q, y + h * r * flat, z + Math.sin(a) * q];
      p.limb([x, y - r * flat * 0.35, z], tip, 0.04, 0.012, 4, color, 9);
      p.limb([(x + tip[0]) / 2, (y - r * flat * 0.35 + tip[1]) / 2, (z + tip[2]) / 2], [tip[0] + (R() - 0.5) * r * 0.7, tip[1] + 0.25 * r, tip[2] + (R() - 0.5) * r * 0.7], 0.022, 0.008, 3, color, 9);
    }
  }
}

/** A small round bush with its leaves. */
export function bush(p: Sprout, x: number, y: number, z: number, r: number, colors: readonly string[] = LEAF, flat = 0.9, core = '#3a7030'): Lobe[] {
  const lobes: Lobe[] = [[x, y + r * flat * 0.8, z, r, flat]];
  const high = y + r * 4;
  p.core(lobes, 1, core, 0.95, high, 0.8).leaves(lobes, 30 / (r * r), r * 0.4, colors, y - r * 0.2, y + r * 1.8);
  return lobes;
}

// ---- Built things

export const pick = (b: Brush, colors: readonly string[]): string => colors[Math.floor(b.rng() * colors.length)]!;

export function disc(b: Brush, r: number, h: number, color: string, x: number, y: number, z: number, sides = 10, vary?: number, foot = r): Brush {
  return b.add(new THREE.CylinderGeometry(r, foot, h, sides).translate(x, y, z), color, vary);
}

/** A disc lying on its side, facing z. */
export function wheel(b: Brush, x: number, y: number, z: number, r: number, wood: readonly string[] = WOOD): void {
  b.add(new THREE.TorusGeometry(r, r * 0.1, 5, 16).translate(x, y, z), wood[0]!).add(new THREE.TorusGeometry(r * 1.09, r * 0.035, 4, 16).translate(x, y, z), IRON);
  for (let i = 0; i < 4; i++) b.add(new THREE.BoxGeometry(r * 1.94, r * 0.1, r * 0.08).rotateZ((i * Math.PI) / 4 + 0.2).translate(x, y, z), wood[2]!);
  b.add(new THREE.CylinderGeometry(r * 0.2, r * 0.2, r * 0.36, 8).rotateX(Math.PI / 2).translate(x, y, z), DARK_WOOD);
}

export function ring(b: Brush, r: number, thick: number, color: string, x: number, y: number, z: number, sides = 12): Brush {
  return b.add(new THREE.TorusGeometry(r, thick, 5, sides).rotateX(Math.PI / 2).translate(x, y, z), color, 0.05);
}

/** Boards side by side along x, lying flat with their top at `y`. */
export function boards(b: Brush, x: number, y: number, z: number, w: number, d: number, colors: readonly string[] = WOOD, h = 0.06): void {
  const n = Math.max(2, Math.round(d / 0.2));
  for (let i = 0; i < n; i++) b.box(w, h, d / n - 0.012, colors[i % colors.length]!, x, y - h / 2, z - d / 2 + (d / n) * (i + 0.5));
}

export function table(b: Brush, x: number, z: number, w: number, d: number, h: number, colors: readonly string[] = WOOD): void {
  boards(b, x, h, z, w, d, colors);
  for (const s of [-1, 1]) for (const t of [-1, 1]) b.box(0.08, h - 0.05, 0.08, DARK_WOOD, x + s * (w / 2 - 0.08), h / 2 - 0.03, z + t * (d / 2 - 0.07));
  for (const t of [-1, 1]) b.box(w - 0.18, 0.09, 0.03, DARK_WOOD, x, h - 0.11, z + t * (d / 2 - 0.07));
}

export function legs(b: Brush, w: number, d: number, h: number, color: string, r = 0.06): void {
  for (const x of [-w / 2 + r / 2, w / 2 - r / 2]) for (const z of [-d / 2 + r / 2, d / 2 - r / 2]) b.box(r, h, r, color, x, h / 2, z);
}

export function basket(b: Brush, x: number, y: number, z: number, r: number, inside?: string): void {
  b.add(new THREE.CylinderGeometry(r, r * 0.74, r * 1.05, 10).translate(x, y + r * 0.52, z), STRAW[1], 0.12);
  ring(b, r, r * 0.1, STRAW[2], x, y + r * 1.05, z, 10);
  if (inside) disc(b, r * 0.86, 0.03, inside, x, y + r * 1.06, z, 10, 0.1);
}

/** Round things heaped over a disc of radius `r`. */
export function heap(b: Brush, x: number, y: number, z: number, r: number, size: number, count: number, colors: readonly string[], scale: Vec3 = [1, 1, 1], detail = 0): void {
  for (let i = 0; i < count; i++) {
    const t = Math.sqrt((i + 0.5) / count);
    const a = i * 2.4;
    b.ball(size * (0.9 + b.rng() * 0.2), colors[i % colors.length]!, x + Math.cos(a) * t * r, y + (1 - t * t) * r * 0.55 + size * 0.35, z + Math.sin(a) * t * r, scale, detail, 0.08);
  }
}

export function sack(b: Brush, x: number, y: number, z: number, s: number, inside?: string): void {
  b.ball(0.33 * s, '#e7d9b6', x, y + 0.28 * s, z, [0.92, 0.92, 0.8], 1, 0.06);
  if (!inside) { b.ball(0.12 * s, '#d9c89e', x, y + 0.6 * s, z, [1, 0.8, 1], 0); return; }
  disc(b, 0.25 * s, 0.12 * s, '#d9c89e', x, y + 0.53 * s, z, 8, 0.05, 0.22 * s);
  b.ball(0.21 * s, inside, x, y + 0.57 * s, z, [1, 0.5, 1], 1, 0.14);
}

export function barrel(b: Brush, x: number, y: number, z: number, r: number, h: number, colors: readonly string[] = OLD_WOOD): void {
  const points = [0.86, 0.97, 1.02, 0.97, 0.86].map((k, i) => new THREE.Vector2(r * k, (h * i) / 4));
  b.add(new THREE.LatheGeometry(points, 12).translate(x, y, z), colors[0]!, 0.12);
  for (const t of [0.14, 0.38, 0.64, 0.88]) disc(b, r * (1.03 - Math.abs(t - 0.5) * 0.26), 0.05, IRON, x, y + h * t, z, 12);
  disc(b, r * 0.84, 0.02, colors[2]!, x, y + h * 0.97, z, 12);
}

/** A pot turned on the wheel: belly, neck and mouth. */
export function jar(b: Brush, x: number, y: number, z: number, r: number, color: string = CLAY, tall = 1): void {
  const points = [[0.55, 0], [0.86, 0.35], [1, 0.85], [0.86, 1.35], [0.5, 1.7], [0.48, 1.85], [0.62, 2]].map(([a, c]) => new THREE.Vector2(a! * r, c! * r * tall));
  b.add(new THREE.LatheGeometry(points, 11).translate(x, y, z), color, 0.05);
  disc(b, r * 0.5, 0.015, INSIDE, x, y + r * 1.93 * tall, z, 11, 0);
}

/** A small glass jar with what is in it and a cap of printed cotton. */
export function preserve(b: Brush, x: number, y: number, z: number, r: number, inside: string, cap: string, bits: string = inside): void {
  disc(b, r, r * 1.9, inside, x, y + r * 0.95, z, 10, 0.03);
  for (let i = 0; i < 5; i++) b.ball(r * 0.3, bits, x + Math.cos(i * 1.4 + 0.4) * r * 0.86, y + r * (0.4 + (i % 3) * 0.5), z + Math.sin(i * 1.4 + 0.4) * r * 0.86, [1, 1, 1], 0, 0.05);
  disc(b, r * 0.72, r * 0.3, '#e8f0ec', x, y + r * 2.05, z, 10, 0.02, r);
  disc(b, r * 0.62, r * 0.6, cap, x, y + r * 2.45, z, 11, 0.04, r * 1.24);
  ring(b, r * 0.8, r * 0.07, '#f6efe0', x, y + r * 2.42, z, 11);
}

/** An open flower pot. Returns the height of its earth. */
export function pot(b: Brush, x: number, y: number, z: number, r: number, color: string = CLAY, h = r * 1.6): number {
  b.add(new THREE.CylinderGeometry(r, r * 0.7, h, 9).translate(x, y + h / 2, z), color, 0.05);
  ring(b, r, r * 0.13, color, x, y + h, z, 9);
  disc(b, r * 0.9, 0.02, '#5a3a26', x, y + h - 0.01, z, 9, 0.05);
  return y + h;
}

/** Built leaves and flowers, for furniture and what has no wind. */
export function posy(b: Brush, x: number, y: number, z: number, r: number, flower: string | null, leaf: readonly string[] = FRESH_BUILT): void {
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4;
    const t = Math.sqrt((i + 0.5) / 9);
    b.ball(r * 0.42, leaf[i % leaf.length]!, x + Math.cos(a) * r * 0.62 * t, y + r * (0.75 - t * 0.45), z + Math.sin(a) * r * 0.62 * t, [1, 0.8, 1], 0, 0.1);
  }
  if (flower) for (let i = 0; i < 7; i++) {
    const a = i * 2.4 + 1;
    const t = Math.sqrt((i + 0.3) / 7);
    b.ball(r * 0.19, flower, x + Math.cos(a) * r * 0.85 * t, y + r * (1.18 - t * 0.5), z + Math.sin(a) * r * 0.85 * t, [1, 0.8, 1], 0, 0.08);
  }
}
const FRESH_BUILT = ['#5f9a38', '#74ae3b', '#4f8a34'] as const;

/** A roof with its ridge along x, over a rectangle centred on x, z. `y` is the wall top. */
export function gable(b: Brush, x: number, y: number, z: number, w: number, d: number, rise: number, kind: 'tile' | 'straw' = 'tile', wall?: string, over = 0.35): void {
  const colors = kind === 'tile' ? TILE : STRAW;
  const pitch = rise / (d / 2);
  for (const s of [-1, 1]) {
    if (wall) b.triangles([x + (s * w) / 2, y, z - d / 2, x + (s * w) / 2, y, z + d / 2, x + (s * w) / 2, y + rise, z], wall, 0.03);
    b.slope([x - w / 2 - over, y + rise + 0.08, z], [w + over * 2, 0, 0], [0, -rise - pitch * over, s * (d / 2 + over)], colors, kind);
  }
  b.add(new THREE.CylinderGeometry(0.14, 0.15, w + over * 2 + 0.04, 6).rotateZ(Math.PI / 2).translate(x, y + rise + 0.13, z), colors[1]!, 0.06);
}

/** A stone footing with rubble along its edge. */
export function footing(b: Brush, w: number, d: number, h: number, x = 0, z = 0): void {
  b.box(w, h + 0.2, d, STONE[1], x, h / 2 - 0.1, z);
  const long = Math.max(3, Math.round(w / 0.42));
  const deep = Math.max(3, Math.round(d / 0.42));
  for (const s of [-1, 1]) {
    for (let i = 0; i < long; i++) b.ball(0.15 + b.rng() * 0.06, STONE[i % 3]!, x + ((i + 0.5) / long - 0.5) * w, h * (0.3 + b.rng() * 0.4), z + (s * d) / 2, [1.3, 0.85, 0.5], 0);
    for (let i = 0; i < deep; i++) b.ball(0.15 + b.rng() * 0.06, STONE[(i + 1) % 3]!, x + (s * w) / 2, h * (0.3 + b.rng() * 0.4), z + ((i + 0.5) / deep - 0.5) * d, [0.5, 0.85, 1.3], 0);
  }
}

export function stones(b: Brush, r: number, n: number, size: number, x = 0, z = 0, long = 1): void {
  for (let i = 0; i < n; i++) b.ball(size * (0.85 + b.rng() * 0.3), STONE[i % 3]!, x + Math.cos((i / n) * TAU) * r * long, size * 0.45, z + Math.sin((i / n) * TAU) * r, [1.15, 0.8, 1], 0);
}

/** Thin cloth or paper. Its triangles are turned to face up, or forward if they stand, so that it does not shade itself. */
export function sheet(b: Brush, points: readonly number[], color: string, vary?: number): void {
  const out: number[] = [];
  for (let i = 0; i < points.length; i += 9) {
    const [p, q, r] = [0, 3, 6].map((k) => v(points[i + k]!, points[i + k + 1]!, points[i + k + 2]!)) as [THREE.Vector3, THREE.Vector3, THREE.Vector3];
    const n = q.clone().sub(p).cross(r.clone().sub(p));
    const back = Math.abs(n.y) > n.length() * 0.1 ? n.y < 0 : n.z < 0;
    for (const c of back ? [p, r, q] : [p, q, r]) out.push(c.x, c.y, c.z);
  }
  b.triangles(out, color, vary);
}
