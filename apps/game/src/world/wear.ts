import * as THREE from 'three';
import type { Point } from '@paiol/sim';
import { clamp, noise, smoothstep } from '../core/random';

/** The stretch of ground that changes as the player builds: the yard, the largo and the clearings. */
export const WEAR = { x: -2, z: 45.5, width: 148, depth: 137 } as const;
const COLS = 1064;
const ROWS = 984;

const data = new Uint8Array(COLS * ROWS * 4);
const texture = new THREE.DataTexture(data, COLS, ROWS);
texture.magFilter = texture.minFilter = THREE.LinearFilter;
texture.needsUpdate = true;

/** Red is bare earth, green is tilled soil and blue is ground under a building. */
export const wearMap = { value: texture };

export interface Mark {
  /** Outline on the ground. */
  area: readonly Point[];
  /** How far around it feet wear the grass, in metres. */
  apron: number;
  soil?: boolean;
}

function distanceToLine(px: number, pz: number, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const t = clamp(((px - a.x) * dx + (pz - a.z) * dz) / (dx * dx + dz * dz || 1), 0, 1);
  return Math.hypot(px - a.x - dx * t, pz - a.z - dz * t);
}

/** Distance to an outline, negative inside. */
export function outlineDistance(area: readonly Point[], x: number, z: number): number {
  let best = 1e9;
  let inside = false;
  for (let i = 0, j = area.length - 1; i < area.length; j = i++) {
    const a = area[i]!;
    const b = area[j]!;
    best = Math.min(best, distanceToLine(x, z, a, b));
    if (a.z > z !== b.z > z && x < ((b.x - a.x) * (z - a.z)) / (b.z - a.z) + a.x) inside = !inside;
  }
  return inside ? -best : best;
}

/** The ground answers to what stands on it and to where people walk, a little at a time. */
export class Wear {
  private readonly now = new Float32Array(COLS * ROWS * 3);
  private readonly goal = new Float32Array(COLS * ROWS * 3);
  private readonly rough = new Float32Array(COLS * ROWS);
  private busy = false;
  /** Texels that still have to change, so a corner of the village never costs the whole of it. */
  private box = { i0: 0, i1: 0, j0: 0, j1: 0 };

  constructor() {
    for (let j = 0; j < ROWS; j++) {
      for (let i = 0; i < COLS; i++) {
        const x = this.metresX(i);
        const z = this.metresZ(j);
        this.rough[j * COLS + i] = (noise(x / 1.7, z / 1.7) - 0.5) * 1.5 + (noise(x / 0.55 + 9, z / 0.55) - 0.5) * 0.5;
      }
    }
  }

  private metresX(i: number): number {
    return WEAR.x + ((i + 0.5) / COLS - 0.5) * WEAR.width;
  }

  private metresZ(j: number): number {
    return WEAR.z + ((j + 0.5) / ROWS - 0.5) * WEAR.depth;
  }

  /** Visits the texels of the box around some points. */
  private near(points: readonly Point[], margin: number, visit: (k: number, x: number, z: number) => void): void {
    const column = (v: number): number => clamp(Math.round(((v - WEAR.x) / WEAR.width + 0.5) * COLS), 1, COLS - 2);
    const row = (v: number): number => clamp(Math.round(((v - WEAR.z) / WEAR.depth + 0.5) * ROWS), 1, ROWS - 2);
    const xs = points.map((p) => p.x);
    const zs = points.map((p) => p.z);
    const i1 = column(Math.max(...xs) + margin);
    const j1 = row(Math.max(...zs) + margin);
    for (let j = row(Math.min(...zs) - margin); j <= j1; j++) {
      for (let i = column(Math.min(...xs) - margin); i <= i1; i++) visit(j * COLS + i, this.metresX(i), this.metresZ(j));
    }
  }

  draw(marks: readonly Mark[], paths: readonly { line: readonly Point[]; strength: number }[], atOnce = false): void {
    const { goal, rough } = this;
    goal.fill(0);
    const raise = (k: number, v: number): void => { if (v > goal[k]!) goal[k] = v; };
    for (const { area, apron, soil } of marks) {
      this.near(area, apron + 1.6, (k, x, z) => {
        const d = outlineDistance(area, x, z);
        if (soil) raise(k * 3 + 1, 1 - smoothstep(-0.25, 0.2, d));
        else raise(k * 3 + 2, 1 - smoothstep(-0.1, 0.15, d));
        if (apron) raise(k * 3, (1 - smoothstep(-0.9, 1.1, d - apron + rough[k]! * 0.8)) * 0.95);
      });
    }
    for (const { line, strength } of paths) {
      for (let i = 0; i < line.length - 1; i++) {
        const a = line[i]!;
        const b = line[i + 1]!;
        this.near([a, b], 2, (k, x, z) => raise(k * 3, (1 - smoothstep(0.25, 1.25, distanceToLine(x, z, a, b) + rough[k]! * 0.45)) * strength));
      }
    }
    this.box = this.changed();
    this.busy = true;
    if (atOnce) this.update(1e3);
  }

  private changed(): { i0: number; i1: number; j0: number; j1: number } {
    const { now, goal } = this;
    const box = { i0: COLS, i1: 0, j0: ROWS, j1: 0 };
    for (let j = 0; j < ROWS; j++) {
      for (let i = 0; i < COLS; i++) {
        const k = (j * COLS + i) * 3;
        if (goal[k] === now[k] && goal[k + 1] === now[k + 1] && goal[k + 2] === now[k + 2]) continue;
        if (i < box.i0) box.i0 = i;
        if (i >= box.i1) box.i1 = i + 1;
        if (j < box.j0) box.j0 = j;
        box.j1 = j + 1;
      }
    }
    return box;
  }

  update(dt: number): void {
    if (!this.busy) return;
    const { now, goal } = this;
    const ease = 1 - Math.exp(-dt * 3.2);
    let rest = 0;
    const { i0, i1, j0, j1 } = this.box;
    for (let j = j0; j < j1; j++) {
      for (let i = i0, k = (j * COLS + i0) * 3, o = (j * COLS + i0) * 4; i < i1; i++, k += 3, o += 4) {
        for (let c = 0; c < 3; c++) {
          const gap = goal[k + c]! - now[k + c]!;
          if (gap > rest) rest = gap;
          else if (-gap > rest) rest = -gap;
          now[k + c]! += gap * ease;
          data[o + c] = now[k + c]! * 255;
        }
      }
    }
    if (rest < 0.004) this.busy = false;
    texture.needsUpdate = true;
  }
}
