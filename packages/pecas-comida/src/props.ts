import * as THREE from 'three';
import { COPPER, CURED, DARK_WOOD, FAT, FIRE, IRON, MEAT, OLD_WOOD, SMOKED, STONE, STRAW } from './colors';
import type { Brush, Vec3 } from './types';

export const pick = (b: Brush, colors: readonly string[]): string => colors[Math.floor(b.rng() * colors.length)]!;

export function disc(b: Brush, r: number, h: number, color: string, x: number, y: number, z: number, sides = 10, vary?: number, foot = r): Brush {
  return b.add(new THREE.CylinderGeometry(r, foot, h, sides).translate(x, y, z), color, vary);
}

/** A stone footing with rubble along its edge. */
export function footing(b: Brush, w: number, d: number, h: number, x = 0, z = 0): void {
  b.box(w, h + 0.2, d, STONE[1], x, h / 2 - 0.1, z);
  const each = Math.round((w + d) * 1.1);
  for (let i = 0; i < each * 4; i++) {
    const alongX = i % 4 < 2;
    const side = i % 2 ? 1 : -1;
    const along = (Math.floor(i / 4) / (each - 1) - 0.5) * (alongX ? w : d);
    const [px, pz] = alongX ? [along, (side * d) / 2] : [(side * w) / 2, along];
    b.ball(0.15 + b.rng() * 0.07, STONE[i % 3]!, x + px, h * (0.3 + b.rng() * 0.45), z + pz, [1.25, 0.8, alongX ? 0.5 : 1.2], 0);
  }
}

/** Sausage links hung over a pole that runs along x: down, around and up again. */
export function sausages(b: Brush, x: number, y: number, z: number, length: number, colors: readonly string[]): void {
  const n = Math.max(3, Math.round(length / 0.17));
  const wide = 0.1;
  const color = pick(b, colors);
  const at = (i: number): Vec3 => {
    // Two strands that meet at the bottom.
    const u = i / (n * 2);
    const down = u < 0.5 ? u * 2 : (1 - u) * 2;
    const side = Math.cos(u * Math.PI);
    return [x + side * wide * (0.4 + down * 0.6), y - Math.sin(down * Math.PI * 0.5) * length, z + (u - 0.5) * 0.09];
  };
  for (let i = 0; i < n * 2; i++) {
    const [ax, ay, az] = at(i + 0.06);
    const [bx, by, bz] = at(i + 0.94);
    b.beam([ax, ay, az], [bx, by, bz], 0.062, color, 5);
  }
}

/** A cured ham hung by its shank. */
export function ham(b: Brush, x: number, y: number, z: number, s = 1): void {
  b.beam([x, y, z], [x, y - 0.18 * s, z], 0.015, STRAW[2], 3);
  b.beam([x, y - 0.16 * s, z], [x, y - 0.36 * s, z], 0.045 * s, CURED[1], 6);
  b.ball(0.2 * s, CURED[0], x, y - 0.52 * s, z, [0.85, 1.25, 0.72], 1, 0.06);
  b.ball(0.13 * s, FAT, x + 0.03 * s, y - 0.62 * s, z + 0.07 * s, [0.85, 1, 0.7], 1, 0.05);
}

/** Salted pork fat with its streaks, hung flat. */
export function bacon(b: Brush, x: number, y: number, z: number, h = 0.6): void {
  b.beam([x, y, z], [x, y - 0.14, z], 0.015, STRAW[2], 3);
  const w = 0.29;
  b.box(w, h, 0.075, FAT, x, y - 0.12 - h / 2, z);
  for (const k of [-0.075, 0.045]) b.box(0.045, h * 0.96, 0.085, MEAT[1], x + k, y - 0.12 - h / 2, z);
  b.box(w, h, 0.02, SMOKED[1], x, y - 0.12 - h / 2, z - 0.045);
}

/** A sheet of salted beef folded over a pole along x: thick, ragged and marbled with fat. */
export function jerky(b: Brush, x: number, y: number, z: number, w: number, front: number, back: number): void {
  const color = pick(b, MEAT);
  const cols = 4;
  const rows = 4;
  for (const [length, s] of [[front, 1], [back, -1]] as const) {
    // Each strip ends where it wants, longer in the middle.
    const reach = Array.from({ length: cols + 1 }, (_, i) => (0.62 + 0.38 * Math.sin(((i + 0.5) / (cols + 1)) * Math.PI)) * (0.84 + b.rng() * 0.3));
    const edge = Array.from({ length: rows + 1 }, () => 0.82 + b.rng() * 0.26);
    const p = (i: number, j: number, lift = 0): Vec3 => {
      const t = j / rows;
      return [x + (i / cols - 0.5) * w * (j ? edge[j]! : 0.9), y + 0.035 - t * length * reach[i]!, z + s * (0.05 + 0.045 * Math.sin(t * 4 + i * 1.9) * t + lift)];
    };
    const quad = (i: number, j: number, lift: number): number[] => [...p(i, j, lift), ...p(i + 1, j, lift), ...p(i + 1, j + 1, lift), ...p(i, j, lift), ...p(i + 1, j + 1, lift), ...p(i, j + 1, lift)];
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) b.triangles(quad(i, j, 0), color, 0.13);
    // Fat, in a few slivers.
    for (let k = 0; k < 3; k++) {
      const i = Math.floor(b.rng() * cols);
      const j = Math.floor(b.rng() * (rows - 1));
      b.triangles([...p(i, j, 0.012), ...p(i + 1, j, 0.012), ...p(i + (k % 2), j + 1, 0.012)], '#dba988', 0.05);
    }
  }
  b.box(w * 0.9, 0.03, 0.12, color, x, y + 0.045, z);
}

/** A shallow wooden bowl with something in it. */
export function bowl(b: Brush, x: number, y: number, z: number, r: number, inside: string, long = 1): void {
  b.add(new THREE.CylinderGeometry(r, r * 0.62, r * 0.42, 9).scale(long, 1, 1).translate(x, y + r * 0.21, z), OLD_WOOD[0]);
  b.add(new THREE.CylinderGeometry(r * 0.86, r * 0.86, 0.03, 9).scale(long, 1, 1).translate(x, y + r * 0.43, z), inside, 0.08);
}

export function sack(b: Brush, x: number, y: number, z: number, s: number, inside?: string): void {
  b.ball(0.33 * s, '#e7d9b6', x, y + 0.28 * s, z, [0.92, 0.92, 0.8], 1, 0.06);
  if (!inside) { b.ball(0.12 * s, '#d9c89e', x, y + 0.6 * s, z, [1, 0.8, 1], 0); return; }
  disc(b, 0.25 * s, 0.12 * s, '#d9c89e', x, y + 0.53 * s, z, 8, 0.05, 0.22 * s);
  b.ball(0.21 * s, inside, x, y + 0.57 * s, z, [1, 0.5, 1], 1, 0.14);
}

export function basket(b: Brush, x: number, y: number, z: number, r: number): void {
  b.add(new THREE.CylinderGeometry(r, r * 0.74, r * 1.05, 9).translate(x, y + r * 0.52, z), STRAW[1], 0.12);
  b.add(new THREE.TorusGeometry(r, r * 0.1, 4, 9).rotateX(Math.PI / 2).translate(x, y + r * 1.05, z), STRAW[2], 0.1);
}

export function barrel(b: Brush, x: number, z: number, r: number, h: number): void {
  disc(b, r, h, OLD_WOOD[0], x, h / 2, z, 9, 0.07, r * 0.9);
  for (const t of [0.22, 0.78]) disc(b, r * 1.03, 0.05, IRON, x, h * t, z, 9);
}

/** A round sieve of woven cane, lying flat. */
export function sieve(b: Brush, x: number, y: number, z: number, r: number, inside: string): void {
  disc(b, r, 0.08, STRAW[1], x, y + 0.04, z, 12, 0.08);
  disc(b, r * 0.84, 0.05, inside, x, y + 0.075, z, 12, 0.1);
}

/** Logs with their cut ends towards +z. */
export function firewood(b: Brush, x: number, z: number, across: number, rows: number, long = 0.6): void {
  for (let row = 0; row < rows; row++) {
    for (let i = 0; i < across - (row % 2); i++) {
      const g = new THREE.CylinderGeometry(0.1, 0.1, long + b.rng() * 0.1, 6).rotateX(Math.PI / 2);
      b.add(g.translate(x + (i + (row % 2) * 0.5 - (across - 1) / 2) * 0.205, 0.1 + row * 0.175, z), OLD_WOOD[(i + row) % 3]!, 0.1);
    }
  }
}

/** The copper pot of sweets, sunk to its shoulders in a stove. `y` is the rim. */
export function copperPot(b: Brush, x: number, y: number, z: number, r: number, inside: string): void {
  b.add(new THREE.CylinderGeometry(r, r * 0.8, r * 0.5, 14, 1, true).translate(x, y - r * 0.25, z), COPPER[1], 0.06);
  b.add(new THREE.TorusGeometry(r, r * 0.07, 5, 14).rotateX(Math.PI / 2).translate(x, y, z), COPPER[2], 0.05);
  disc(b, r * 0.95, 0.04, inside, x, y - r * 0.16, z, 14, 0.05);
  for (const s of [-1, 1]) b.add(new THREE.TorusGeometry(r * 0.2, r * 0.05, 4, 7).rotateY(Math.PI / 2).rotateZ(s * 0.5).translate(x + s * r * 1.08, y + r * 0.08, z), COPPER[0]);
  // Slow bubbles.
  for (let i = 0; i < 5; i++) b.ball(r * 0.09, inside, x + Math.cos(i * 2.4) * r * 0.5, y - r * 0.12, z + Math.sin(i * 2.4) * r * 0.5, [1, 0.6, 1], 0, 0.16);
}

export function table(b: Brush, x: number, z: number, w: number, d: number, h: number, colors: readonly string[]): void {
  const n = Math.max(2, Math.round(d / 0.24));
  for (let i = 0; i < n; i++) b.box(w, 0.07, d / n - 0.015, colors[i % colors.length]!, x, h - 0.035, z - d / 2 + (d / n) * (i + 0.5));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(0.09, h - 0.06, 0.09, DARK_WOOD, x + sx * (w / 2 - 0.1), h / 2 - 0.03, z + sz * (d / 2 - 0.08));
}

/** The hollowed trunk where grain is pounded. */
export function mortar(b: Brush, x: number, z: number, r: number, h: number, inside: string): void {
  b.add(new THREE.CylinderGeometry(r, r * 0.78, h * 0.55, 9).translate(x, h * 0.725, z), OLD_WOOD[1], 0.07);
  b.add(new THREE.CylinderGeometry(r * 0.62, r * 0.95, h * 0.45, 9).translate(x, h * 0.225, z), OLD_WOOD[0], 0.07);
  disc(b, r * 0.8, 0.03, inside, x, h + 0.005, z, 9, 0.1);
}

export function flames(b: Brush, x: number, y: number, z: number, size: number): void {
  FIRE.forEach((color, ring) => {
    for (let i = 0; i < 5 - ring; i++) {
      const a = i * 1.35 + ring;
      const r = (0.75 - ring * 0.28) * size;
      const h = (1.1 + ring * 0.2 - (i % 3) * 0.25) * size;
      b.add(new THREE.ConeGeometry(size * 0.32, h, 4).translate(x + Math.cos(a) * r, y + h / 2, z + Math.sin(a) * r * 0.6), color, 0.04);
    }
  });
}
