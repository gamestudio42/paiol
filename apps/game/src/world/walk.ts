import { footprintOf, poseOf, toLocal, toWorld } from '@paiol/sim';
import type { PieceType, Point, World } from '@paiol/sim';
import { isPath } from '../year/stores';
import { leanOnFence } from './boundary';
import { clearingAt, clearingsOf, distanceTo } from './clearings';
import type { Clearing } from './clearings';
import { LARGO, PLACE, YARD } from './land';
import { isWater } from './stream';
import { outlineDistance } from './wear';

const CELL = 0.5;
const MARGIN = 0.3;
/** The grid holds the yard, the largo and every clearing, open or not. */
const WEST = -75;
const NORTH = -YARD.depth / 2;
const SOUTH = LARGO.z + LARGO.depth / 2;
const COLS = Math.round((71 - WEST) / CELL);
const ROWS = Math.round((SOUTH - NORTH) / CELL);
const atHome = (p: Point): boolean => Math.abs(p.x - LARGO.x) < LARGO.width / 2 && !fenced(p);
const beyond = (p: Point, open: readonly Clearing[]): boolean => clearingAt(open, p.x, p.z) !== undefined || open.some((c) => distanceTo(c.trail, p.x, p.z) < 1.7);
/** The outer fence: beyond it, only the gate leads to the road. */
const FENCE_Z = YARD.depth / 2 + 1;
const fenced = (p: Point): boolean => p.z < FENCE_Z + 1.4 && (Math.abs(p.x) > YARD.width / 2 || (p.z > FENCE_Z && Math.abs(p.x - PLACE.gate.x) > 1.2));
/** Made to walk through, over or under. */
const OPEN: readonly PieceType[] = ['farm-gate', 'garden-gate', 'roofed-gate', 'stile', 'footbridge', 'bunting', 'drying-mat', 'ball-field'];
const STEPS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.42], [1, -1, 1.42], [-1, 1, 1.42], [-1, -1, 1.42]] as const;

/** Where people can walk between the pieces. */
export class WalkMap {
  private readonly solid = new Uint8Array(COLS * ROWS);
  /** Ways already taken are cheaper, so paths join up as they do in a real yard. */
  private readonly used = new Uint8Array(COLS * ROWS);

  constructor(world: World) {
    const open = clearingsOf(world);
    for (let k = 0; k < this.solid.length; k++) {
      const p = this.centre(k);
      if ((!atHome(p) && !beyond(p, open)) || isWater(p.x, p.z)) this.solid[k] = 1;
    }
    for (const [id, piece] of Object.entries(world.pieces)) {
      if (isPath(piece.type) || OPEN.includes(piece.type)) continue;
      let area = footprintOf(world, id);
      // People walk and dance under the flags; only the mast itself stands in the way.
      if (piece.type === 'pasture' || piece.type === 'garden') {
        // Nobody squeezes between a pen and the outer fence that closes it.
        const pose = poseOf(world, id);
        area = leanOnFence(area.map((p) => toLocal(pose, p)), pose).outline.map((p) => toWorld(pose, p));
      }
      if (piece.type === 'feast-mast') {
        const { x, z } = poseOf(world, id);
        area = [{ x: x - 0.4, z: z - 0.4 }, { x: x + 0.4, z: z - 0.4 }, { x: x + 0.4, z: z + 0.4 }, { x: x - 0.4, z: z + 0.4 }];
      }
      const xs = area.map((p) => p.x);
      const zs = area.map((p) => p.z);
      const [i0, j0] = this.cell({ x: Math.min(...xs) - MARGIN, z: Math.min(...zs) - MARGIN });
      const [i1, j1] = this.cell({ x: Math.max(...xs) + MARGIN, z: Math.max(...zs) + MARGIN });
      for (let j = j0; j <= j1; j++) {
        for (let i = i0; i <= i1; i++) {
          const p = this.centre(j * COLS + i);
          if (outlineDistance(area, p.x, p.z) < MARGIN) this.solid[j * COLS + i] = 1;
        }
      }
    }
  }

  private cell(p: Point): [number, number] {
    const at = (v: number, n: number): number => Math.min(n - 1, Math.max(0, Math.floor(v / CELL)));
    return [at(p.x - WEST, COLS), at(p.z - NORTH, ROWS)];
  }

  private centre(k: number): Point {
    return { x: WEST + ((k % COLS) + 0.5) * CELL, z: NORTH + (Math.floor(k / COLS) + 0.5) * CELL };
  }

  /** Puts round things in the way for a while. Returns what takes them out again. */
  block(things: readonly (Point & { readonly r: number })[]): () => void {
    const mine: number[] = [];
    for (const { x, z, r } of things) {
      const [i0, j0] = this.cell({ x: x - r, z: z - r });
      const [i1, j1] = this.cell({ x: x + r, z: z + r });
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const k = j * COLS + i;
        const c = this.centre(k);
        if (this.solid[k] || Math.hypot(c.x - x, c.z - z) > r) continue;
        this.solid[k] = 1;
        mine.push(k);
      }
    }
    return () => { for (const k of mine) this.solid[k] = 0; };
  }

  isFree(p: Point): boolean {
    const [i, j] = this.cell(p);
    return !this.solid[j * COLS + i];
  }

  private freeNear(p: Point): number {
    const [ci, cj] = this.cell(p);
    let best = -1;
    let distance = 1e9;
    for (let r = 0; r < 14 && best < 0; r++) {
      for (let j = Math.max(0, cj - r); j <= Math.min(ROWS - 1, cj + r); j++) {
        for (let i = Math.max(0, ci - r); i <= Math.min(COLS - 1, ci + r); i++) {
          const k = j * COLS + i;
          if (this.solid[k]) continue;
          const c = this.centre(k);
          const d = Math.hypot(c.x - p.x, c.z - p.z);
          if (d < distance) { distance = d; best = k; }
        }
      }
    }
    return best;
  }

  /** The way around things, ends included. Null when there is none. */
  path(from: Point, to: Point, keep = false): Point[] | null {
    const start = this.freeNear(from);
    const goal = this.freeNear(to);
    if (start < 0 || goal < 0) return null;
    const { came } = this.search(start, goal);
    if (goal !== start && came[goal]! < 0) return null;
    const cells: number[] = [];
    for (let k = goal; k >= 0; k = came[k]!) cells.push(k);
    cells.reverse();
    if (keep) for (const k of cells) this.used[k] = 1;
    return [from, ...soften(cells.map((k) => this.centre(k))), to];
  }

  /** How many metres from here to any other place, Infinity when there is no way. Looks once at everything that can be reached. */
  distances(from: Point): (to: Point) => number {
    const start = this.freeNear(from);
    if (start < 0) return () => Infinity;
    const { came, long } = this.search(start, -1);
    return (to) => {
      const goal = this.freeNear(to);
      return goal === start ? 0 : goal < 0 || came[goal]! < 0 ? Infinity : long[goal]! * CELL;
    };
  }

  /** Spreads from `start` until `goal`, or everywhere with -1. `long` is the way in cells; `cost` makes some of them cheaper. */
  private search(start: number, goal: number): { came: Int32Array; long: Float32Array } {
    const long = new Float32Array(COLS * ROWS);
    const cost = new Float32Array(COLS * ROWS).fill(1e9);
    const came = new Int32Array(COLS * ROWS).fill(-1);
    const target = goal < 0 ? null : this.centre(goal);
    const guess = (k: number): number => { if (!target) return 0; const c = this.centre(k); return (Math.hypot(c.x - target.x, c.z - target.z) / CELL) * 0.6; };
    // A bucket queue is enough for a yard this size.
    const buckets: number[][] = [];
    const push = (k: number, f: number): void => { (buckets[Math.floor(f * 2)] ??= []).push(k); };
    cost[start] = 0;
    push(start, guess(start));
    const done = new Uint8Array(COLS * ROWS);
    search: for (let f = 0; f < buckets.length; f++) {
      const bucket = buckets[f];
      while (bucket?.length) {
        const k = bucket.pop()!;
        if (k === goal) break search;
        if (done[k]) continue;
        done[k] = 1;
        const i = k % COLS;
        const j = (k - i) / COLS;
        for (const [di, dj, length] of STEPS) {
          const ni = i + di;
          const nj = j + dj;
          if (ni < 0 || nj < 0 || ni >= COLS || nj >= ROWS) continue;
          const n = nj * COLS + ni;
          if (this.solid[n] || (di && dj && (this.solid[j * COLS + ni] || this.solid[nj * COLS + i]))) continue;
          const c = cost[k]! + length * (this.used[n] ? 0.6 : 1);
          if (c >= cost[n]!) continue;
          cost[n] = c;
          came[n] = k;
          long[n] = long[k]! + length;
          push(n, Math.max(f / 2, c + guess(n)));
        }
      }
    }
    return { came, long };
  }
}

/** Rounds the corners of a way made of cells. */
function soften(line: Point[]): Point[] {
  let out = line;
  for (let pass = 0; pass < 5; pass++) {
    out = out.map((p, i) => {
      const a = out[i - 1];
      const b = out[i + 1];
      return a && b ? { x: (a.x + p.x * 2 + b.x) / 4, z: (a.z + p.z * 2 + b.z) / 4 } : p;
    });
  }
  return out.filter((_, i) => i % 2 === 0 || i === out.length - 1);
}
