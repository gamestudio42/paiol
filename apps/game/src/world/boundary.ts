import { toLocal, toWorld } from '@paiol/sim';
import type { Point, Pose } from '@paiol/sim';
import { CLEARINGS } from './clearings';
import { PLACE } from './land';

const { gate } = PLACE;
/** The outer fence, from one gate post around to the other. */
export const FENCE = [
  [gate.x + 1.8, gate.z], [10, 20.6], [19.9, 19.8], [20.3, 9], [20.1, -4], [20.2, -13], [19.4, -19.6], [8, -19.8],
  [-3, -19.5], [-13, -19.9], [-19.9, -19.3], [-20.3, -8], [-20, 3], [-20.4, 13], [-19.7, 19.9], [-9, 20.5], [gate.x - 1.8, gate.z],
] as const;

/** Every fence that is not the player's. Those of closed clearings are too far from anything to matter. */
const FENCES: readonly (readonly (readonly [number, number])[])[] = [FENCE, ...CLEARINGS.map((c) => c.fence)];
const SIDES = FENCES.flatMap((line) => line.slice(1).map((end, i) => [line[i]!, end] as const));
const GATES = [gate, ...CLEARINGS.map((c) => c.gate)];
/** Half of the opening of a gate. */
const OPENING = 1.8;

/** Closer than this, one fence is enough. */
const NEAR = 2.8;

function closest(p: Point): Point & { distance: number } {
  let best = { x: 0, z: 0, distance: Infinity };
  for (const [[ax, az], [bx, bz]] of SIDES) {
    const t = Math.min(1, Math.max(0, ((p.x - ax) * (bx - ax) + (p.z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)));
    const at = { x: ax + (bx - ax) * t, z: az + (bz - az) * t };
    const distance = Math.hypot(at.x - p.x, at.z - p.z);
    if (distance < best.distance) best = { ...at, distance };
  }
  return best;
}

/** Where a fence that runs from `from` through `to` meets the outer one, if it is close ahead. */
function meet(from: Point, to: Point): Point {
  const long = Math.hypot(to.x - from.x, to.z - from.z) || 1;
  const [dx, dz] = [(to.x - from.x) / long, (to.z - from.z) / long];
  let best = Infinity;
  for (const [[ax, az], [bx, bz]] of SIDES) {
    const [ex, ez] = [bx - ax, bz - az];
    const cross = dx * ez - dz * ex;
    if (Math.abs(cross) < 1e-6) continue;
    const along = ((ax - to.x) * ez - (az - to.z) * ex) / cross;
    const share = ((ax - to.x) * dz - (az - to.z) * dx) / cross;
    if (along >= 0 && along < best && share >= 0 && share <= 1) best = along;
  }
  return best < NEAR * 1.6 ? { x: to.x + dx * best, z: to.z + dz * best } : closest(to);
}

export interface Leaning {
  /** The outline, reaching the outer fence where it is close. */
  outline: Point[];
  /** Sides closed by the outer fence, which need no fence of their own. */
  open: number[];
}

/** A pen beside the outer fence uses it instead of raising another one next to it. */
export function leanOnFence(outline: readonly Point[], pose: Pose): Leaning {
  const n = outline.length;
  const points = outline.map((p) => toWorld(pose, p));
  const near = points.map((p) => closest(p).distance < NEAR);
  const open = points.flatMap((p, i) => {
    const q = points[(i + 1) % n]!;
    if (!near[i] || !near[(i + 1) % n]) return [];
    // Both ends may be close to different stretches, as when a side cuts a corner of the yard.
    if (closest({ x: (p.x + q.x) / 2, z: (p.z + q.z) / 2 }).distance > NEAR) return [];
    // Nothing would close it across the opening of the gate.
    const covers = (a: number, b: number, at: number, reach: number): boolean => Math.min(a, b) < at + reach && Math.max(a, b) > at - reach;
    const beside = (a: number, b: number, at: number): boolean => Math.max(Math.abs(a - at), Math.abs(b - at)) < NEAR * 1.5;
    const atGate = GATES.some((g) => (covers(p.x, q.x, g.x, OPENING) && beside(p.z, q.z, g.z)) || (covers(p.z, q.z, g.z, OPENING) && beside(p.x, q.x, g.x)));
    return atGate ? [] : [i];
  });
  // At least one side stays, for the way in.
  if (!open.length || open.length === n) return { outline: [...outline], open: [] };
  const moved = points.map((p, i) => {
    const before = open.includes((i + n - 1) % n);
    const after = open.includes(i);
    if (before && after) return closest(p);
    if (before) return meet(points[(i + 1) % n]!, p);
    return after ? meet(points[(i + n - 1) % n]!, p) : p;
  });
  return { outline: moved.map((p) => toLocal(pose, p)), open };
}

/** A line of fence whose ends reach the outer one when they stop close to it. */
export function reachFence(line: readonly Point[], pose: Pose): Point[] {
  const points = line.map((p) => toWorld(pose, p));
  const n = points.length;
  const first = closest(points[0]!).distance < NEAR ? [toLocal(pose, meet(points[1]!, points[0]!))] : [];
  const last = closest(points[n - 1]!).distance < NEAR ? [toLocal(pose, meet(points[n - 2]!, points[n - 1]!))] : [];
  return [...first, ...line, ...last];
}
