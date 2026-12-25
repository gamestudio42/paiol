import * as THREE from 'three';
import { CLAY, CLOTH, DARK_WOOD, FIRE, GOLD, INSIDE, LEAF, OLD_WOOD, PINK, STONE, STRAW, TILE, WHITE } from './colors';
import type { Brush, Vec3 } from './types';

export const pick = <T>(b: Brush, from: readonly T[]): T => from[Math.floor(b.rng() * from.length)]!;

export function disc(b: Brush, r: number, h: number, color: string, x: number, y: number, z: number, sides = 10, foot = r): Brush {
  return b.add(new THREE.CylinderGeometry(r, foot, h, sides).translate(x, y, z), color);
}

/** A stone base with rubble along its edge. */
export function footing(b: Brush, w: number, d: number, h: number, x = 0, z = 0): void {
  b.box(w, h + 0.2, d, STONE[1], x, h / 2 - 0.1, z);
  const each = Math.round((w + d) * 0.95);
  for (let i = 0; i < each * 4; i++) {
    const alongX = i % 4 < 2;
    const side = i % 2 ? 1 : -1;
    const along = (Math.floor(i / 4) / (each - 1) - 0.5) * (alongX ? w : d);
    const [px, pz] = alongX ? [along, (side * d) / 2] : [(side * w) / 2, along];
    b.ball(0.2 + b.rng() * 0.08, STONE[i % 3]!, x + px, h * (0.3 + b.rng() * 0.4), z + pz, [1.25, 0.8, alongX ? 0.5 : 1.2], 0);
  }
}

/** The outline of an opening with a round top. `y` is its foot and `h` its whole height. */
function archShape<T extends THREE.Path>(path: T, w: number, y: number, h: number): T {
  const r = w / 2;
  path.moveTo(-r, y);
  path.lineTo(r, y);
  path.lineTo(r, y + h - r);
  path.absarc(0, y + h - r, r, 0, Math.PI, false);
  path.lineTo(-r, y);
  return path;
}

/** A solid slab with a round top, its front at z + depth. */
export function arch(b: Brush, w: number, h: number, depth: number, color: string, x: number, y: number, z: number, vary?: number): void {
  b.add(new THREE.ExtrudeGeometry(archShape(new THREE.Shape(), w, 0, h), { depth, bevelEnabled: false, curveSegments: 5 }).translate(x, y, z), color, vary);
}

/** A wall with an arched hole right through it, its foot at y. */
export function pierced(b: Brush, w: number, h: number, depth: number, hole: { w: number; y: number; h: number }, color: string, y: number, z: number): void {
  const shape = new THREE.Shape([[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]].map(([px, py]) => new THREE.Vector2(px, py)));
  shape.holes.push(archShape(new THREE.Path(), hole.w, hole.y, hole.h));
  b.add(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 6 }).translate(0, y, z), color, 0.02);
}

/** A tall window with a round top, on a wall that faces +z. */
export function archWindow(b: Brush, x: number, y: number, z: number, w: number, h: number, color: string): void {
  arch(b, w + 0.26, h + 0.26, 0.08, color, x, y - 0.13, z);
  arch(b, w, h, 0.1, INSIDE, x, y, z, 0);
  b.box(0.06, h, 0.05, WHITE, x, y + h / 2, z + 0.11);
  for (const k of [0.3, 0.62]) b.box(w, 0.055, 0.05, WHITE, x, y + h * k, z + 0.11);
  b.box(w + 0.42, 0.1, 0.24, color, x, y - 0.17, z + 0.08);
}

/** The glass of the same window with candles behind it. */
export function litWindow(b: Brush, x: number, y: number, z: number, w: number, h: number): void {
  arch(b, w, h, 0.108, '#ffc35e', x, y, z, 0.04);
}

/** A big double door with a round top, one leaf open. */
export function archDoor(b: Brush, y: number, z: number, w: number, h: number, frame: string, leaf: string): void {
  arch(b, w + 0.44, h + 0.22, 0.12, frame, 0, y, z);
  arch(b, w, h, 0.15, INSIDE, 0, y, z, 0);
  const straight = h - w / 2;
  // Candlelight from the altar.
  b.box(w * 0.16, 0.34, 0.04, '#ffb84a', w * 0.12, y + h * 0.42, z + 0.15, 0.1).box(w * 0.4, 0.1, 0.04, '#d8823a', w * 0.12, y + h * 0.3, z + 0.15, 0.1);
  for (const s of [-1, 1]) {
    b.at((s * w) / 2, y, z + 0.16, s * 1.2, () => {
      const at = (-s * w) / 4;
      b.box(w / 2, straight, 0.08, leaf, at, straight / 2, 0);
      for (const k of [0.18, 0.5, 0.82]) for (const back of [-0.05, 0.05]) b.box(w / 2 - 0.16, straight * 0.22, 0.05, WHITE, at, straight * k, back);
    });
  }
}

/** Four slopes of tiles that meet in a point. `half` is half the side at the eaves. */
export function pyramid(b: Brush, y: number, half: number, h: number): void {
  b.add(new THREE.ConeGeometry(half * Math.SQRT2, h, 4).rotateY(Math.PI / 4).translate(0, y + h / 2, 0), '#8a3f2a');
  const across = Math.round((half * 2) / 0.3);
  const rows = Math.max(3, Math.round(h / 0.45));
  for (let face = 0; face < 4; face++) {
    b.at(0, y, 0, (face * Math.PI) / 2, () => {
      for (let i = 0; i < across; i++) {
        const u = ((i + 0.5) / across) * 2 - 1;
        const reach = 1 - Math.abs(u);
        for (let j = 0; j < rows; j++) {
          const from = j / rows;
          if (from >= reach) break;
          const to = Math.min(reach, from + 1.1 / rows);
          b.beam([u * half, from * h, half * (1 - from) + 0.05], [u * half, to * h, half * (1 - to)], half / across, pick(b, TILE), 5);
        }
      }
      b.beam([half, 0, half], [0, h, 0], 0.09, TILE[2], 5);
    });
  }
}

/** Tiles along a ridge that runs along z. */
export function ridge(b: Brush, y: number, from: number, to: number): void {
  const n = Math.round((to - from) / 0.42);
  const long = (to - from) / n;
  for (let i = 0; i < n; i++) b.add(new THREE.CylinderGeometry(0.19, 0.21, long * 1.1, 6).rotateX(Math.PI / 2).translate(0, y, from + long * (i + 0.5)), TILE[i % 5]!, 0.05);
}

export function cross(b: Brush, x: number, y: number, z: number, h: number, color: string, thick = h * 0.1): void {
  b.box(thick, h, thick, color, x, y + h / 2, z).box(h * 0.62, thick, thick, color, x, y + h * 0.68, z);
}

export function flowerPot(b: Brush, x: number, y: number, z: number, flower: string, s = 1): void {
  disc(b, 0.2 * s, 0.32 * s, CLAY, x, y + 0.16 * s, z, 7, 0.14 * s);
  posy(b, x, y + 0.42 * s, z, flower, s);
}

/** A small bunch of flowers. */
export function posy(b: Brush, x: number, y: number, z: number, flower: string, s = 1): void {
  b.ball(0.22 * s, LEAF[0], x, y, z, [1, 0.75, 1], 0, 0.1);
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05 + x;
    b.ball(0.075 * s, flower, x + Math.cos(a) * 0.16 * s, y + (0.09 + (i % 2) * 0.09) * s, z + Math.sin(a) * 0.16 * s, [1, 1, 1], 0);
  }
}

/** Little paper flags on a line that sags from one point to the other. */
export function bunting(b: Brush, from: Vec3, to: Vec3, sag: number, gap = 0.34, size = 0.25): void {
  const flat = Math.hypot(to[0] - from[0], to[2] - from[2]);
  const n = Math.max(3, Math.round(flat / gap));
  const p = (u: number): Vec3 => [from[0] + (to[0] - from[0]) * u, from[1] + (to[1] - from[1]) * u - Math.sin(u * Math.PI) * sag, from[2] + (to[2] - from[2]) * u];
  const start = Math.floor(b.rng() * 6);
  for (let i = 0; i < n; i++) {
    const a = p(i / n);
    const c = p((i + 1) / n);
    b.beam(a, c, 0.012, '#efe6d2', 3);
    // The flag has a notch at its foot.
    const l = p((i + 0.5 - (size * 0.4) / gap) / n);
    const r = p((i + 0.5 + (size * 0.4) / gap) / n);
    const m = p((i + 0.5) / n);
    const low = size * 1.25;
    const down = (q: Vec3, by: number): Vec3 => [q[0], q[1] - by, q[2]];
    const color = CLOTH[(i + start) % 6]!;
    b.triangles([...l, ...down(l, low), ...down(m, low * 0.72), ...l, ...down(m, low * 0.72), ...m, ...m, ...down(m, low * 0.72), ...r, ...r, ...down(m, low * 0.72), ...down(r, low)], color, 0.03);
  }
}

/** A round paper lantern. */
export function lantern(b: Brush, x: number, y: number, z: number, color: string): void {
  b.beam([x, y, z], [x, y - 0.12, z], 0.01, INSIDE, 3).ball(0.15, color, x, y - 0.27, z, [1, 1.15, 1], 1, 0.06);
  disc(b, 0.07, 0.035, DARK_WOOD, x, y - 0.1, z, 6);
  disc(b, 0.07, 0.035, DARK_WOOD, x, y - 0.44, z, 6);
}

/** Wide boards on four legs. */
export function table(b: Brush, x: number, y: number, z: number, w: number, d: number, h: number, colors: readonly string[]): void {
  const n = Math.max(2, Math.round(d / 0.26));
  for (let i = 0; i < n; i++) b.box(w, 0.07, d / n - 0.015, colors[i % colors.length]!, x, y + h - 0.035, z - d / 2 + (d / n) * (i + 0.5));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(0.09, h - 0.06, 0.09, DARK_WOOD, x + sx * (w / 2 - 0.1), y + h / 2 - 0.03, z + sz * (d / 2 - 0.08));
}

export function bench(b: Brush, x: number, z: number, w: number, turn = 0): void {
  b.at(x, 0, z, turn, () => {
    b.box(w, 0.08, 0.34, OLD_WOOD[2], 0, 0.45, 0);
    for (const s of [-1, 1]) b.box(0.1, 0.44, 0.28, DARK_WOOD, s * (w / 2 - 0.2), 0.22, 0);
  });
}

export function basket(b: Brush, x: number, y: number, z: number, r: number): void {
  disc(b, r, r * 1.05, STRAW[1], x, y + r * 0.52, z, 9, r * 0.74);
  b.add(new THREE.TorusGeometry(r, r * 0.1, 4, 9).rotateX(Math.PI / 2).translate(x, y + r * 1.05, z), STRAW[2]);
}

export function plate(b: Brush, x: number, y: number, z: number, r: number): void {
  disc(b, r, 0.035, WHITE, x, y + 0.018, z, 9, r * 0.7);
}

/** A ring cake on its plate. */
export function cake(b: Brush, x: number, y: number, z: number, r: number, color: string): void {
  plate(b, x, y, z, r * 1.5);
  b.add(new THREE.TorusGeometry(r * 0.75, r * 0.4, 6, 9).rotateX(Math.PI / 2).scale(1, 1.25, 1).translate(x, y + r * 0.45, z), color, 0.06);
}

export function bottle(b: Brush, x: number, y: number, z: number, color: string, s = 1): void {
  disc(b, 0.055 * s, 0.22 * s, color, x, y + 0.11 * s, z, 7).beam([x, y + 0.2 * s, z], [x, y + 0.34 * s, z], 0.022 * s, color, 5);
  b.ball(0.028 * s, OLD_WOOD[0], x, y + 0.35 * s, z, [1, 1, 1], 0);
}

export function flames(b: Brush, x: number, y: number, z: number, size: number, tall = 1): void {
  FIRE.forEach((color, ring) => {
    for (let i = 0; i < 6 - ring; i++) {
      const a = i * 1.3 + ring;
      const r = (0.7 - ring * 0.25) * size;
      const h = (1.2 + ring * 0.2 - (i % 3) * 0.25) * size * tall;
      b.add(new THREE.ConeGeometry(size * 0.36, h, 4).translate(x + Math.cos(a) * r, y + h / 2, z + Math.sin(a) * r), color, 0.04);
    }
  });
}

export const FLOWERS = [PINK, GOLD, WHITE, '#e8743b'] as const;
