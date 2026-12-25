import type { Point, Pose } from './types';

/** Pieces may share a wall: overlaps thinner than this are contact, not collision. */
export const CONTACT = 0.01;

type Triangle = readonly [Point, Point, Point];

export function normalizeAngle(angle: number): number {
  const wrapped = angle - Math.PI * 2 * Math.round(angle / (Math.PI * 2));
  return wrapped <= -Math.PI ? wrapped + Math.PI * 2 : wrapped;
}

export function toWorld(pose: Pose, p: Point): Point {
  const c = Math.cos(pose.rotation);
  const s = Math.sin(pose.rotation);
  return { x: pose.x + p.x * c + p.z * s, z: pose.z - p.x * s + p.z * c };
}

export function toLocal(pose: Pose, p: Point): Point {
  const c = Math.cos(pose.rotation);
  const s = Math.sin(pose.rotation);
  const x = p.x - pose.x;
  const z = p.z - pose.z;
  return { x: x * c - z * s, z: x * s + z * c };
}

export function compose(parent: Pose, child: Pose): Pose {
  return {
    ...toWorld(parent, child),
    rotation: normalizeAngle(parent.rotation + child.rotation),
  };
}

export function rectangle(width: number, depth: number): Point[] {
  const x = width / 2;
  const z = depth / 2;
  return [
    { x: -x, z: -z },
    { x, z: -z },
    { x, z },
    { x: -x, z },
  ];
}

const cross = (a: Point, b: Point, c: Point): number =>
  (b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x);

export function signedArea(polygon: readonly Point[]): number {
  let sum = 0;
  polygon.forEach((a, i) => {
    const b = polygon[(i + 1) % polygon.length]!;
    sum += a.x * b.z - b.x * a.z;
  });
  return sum / 2;
}

function onSegment(a: Point, b: Point, p: Point): boolean {
  return (
    Math.min(a.x, b.x) <= p.x &&
    p.x <= Math.max(a.x, b.x) &&
    Math.min(a.z, b.z) <= p.z &&
    p.z <= Math.max(a.z, b.z)
  );
}

function segmentsMeet(a: Point, b: Point, c: Point, d: Point): boolean {
  const abc = Math.sign(cross(a, b, c));
  const abd = Math.sign(cross(a, b, d));
  const cda = Math.sign(cross(c, d, a));
  const cdb = Math.sign(cross(c, d, b));
  if (abc !== abd && cda !== cdb) return true;
  return (
    (abc === 0 && onSegment(a, b, c)) ||
    (abd === 0 && onSegment(a, b, d)) ||
    (cda === 0 && onSegment(c, d, a)) ||
    (cdb === 0 && onSegment(c, d, b))
  );
}

/** True when no two sides that are not neighbours meet. */
export function isSimple(polygon: readonly Point[]): boolean {
  const n = polygon.length;
  for (let i = 0; i < n; i++) {
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      if (segmentsMeet(polygon[i]!, polygon[i + 1]!, polygon[j]!, polygon[(j + 1) % n]!)) {
        return false;
      }
    }
  }
  return true;
}

/** Ear clipping, enough for the short outlines a player draws. */
function triangulate(polygon: readonly Point[]): Triangle[] {
  const ring = signedArea(polygon) < 0 ? [...polygon].reverse() : [...polygon];
  const triangles: Triangle[] = [];
  while (ring.length > 3) {
    const n = ring.length;
    let flat = -1;
    let ear = -1;
    for (let i = 0; i < n; i++) {
      const a = ring[(i + n - 1) % n]!;
      const b = ring[i]!;
      const c = ring[(i + 1) % n]!;
      const turn = cross(a, b, c);
      if (Math.abs(turn) < 1e-9) {
        flat = i;
        break;
      }
      const hasPointInside = ring.some(
        (p) =>
          p !== a &&
          p !== b &&
          p !== c &&
          cross(a, b, p) >= 0 &&
          cross(b, c, p) >= 0 &&
          cross(c, a, p) >= 0,
      );
      if (turn > 0 && !hasPointInside) {
        ear = i;
        triangles.push([a, b, c]);
        break;
      }
    }
    if (flat < 0 && ear < 0) break;
    ring.splice(flat >= 0 ? flat : ear, 1);
  }
  if (ring.length === 3) triangles.push([ring[0]!, ring[1]!, ring[2]!]);
  return triangles;
}

/** Separating axis test: some side of `a` keeps both apart, up to contact. */
function separates(a: Triangle, b: Triangle): boolean {
  return a.some((p, i) => {
    const q = a[(i + 1) % 3]!;
    const length = Math.hypot(q.x - p.x, q.z - p.z);
    if (length < 1e-9) return false;
    const nx = (q.z - p.z) / length;
    const nz = -(q.x - p.x) / length;
    const span = (t: Triangle): [number, number] => {
      const d = t.map((v) => v.x * nx + v.z * nz);
      return [Math.min(...d), Math.max(...d)];
    };
    const [minA, maxA] = span(a);
    const [minB, maxB] = span(b);
    return Math.min(maxA, maxB) - Math.max(minA, minB) <= CONTACT;
  });
}

function boundsApart(a: readonly Point[], b: readonly Point[]): boolean {
  const apart = (axis: 'x' | 'z'): boolean => {
    const da = a.map((p) => p[axis]);
    const db = b.map((p) => p[axis]);
    return (
      Math.max(...da) - Math.min(...db) <= CONTACT || Math.max(...db) - Math.min(...da) <= CONTACT
    );
  };
  return apart('x') || apart('z');
}

export function polygonsOverlap(a: readonly Point[], b: readonly Point[]): boolean {
  if (boundsApart(a, b)) return false;
  const others = triangulate(b);
  return triangulate(a).some((t) => others.some((u) => !separates(t, u) && !separates(u, t)));
}

export function distanceToSegment(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const lengthSquared = dx * dx + dz * dz;
  const along = lengthSquared === 0 ? 0 : ((p.x - a.x) * dx + (p.z - a.z) * dz) / lengthSquared;
  const t = Math.min(1, Math.max(0, along));
  return Math.hypot(p.x - a.x - dx * t, p.z - a.z - dz * t);
}
