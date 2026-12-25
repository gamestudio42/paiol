import * as THREE from 'three';
import { GARDEN_PLANTS, gardenLook } from '@paiol/ano';
import type { GardenPlant } from '@paiol/ano';
import type { Point } from '@paiol/sim';
import { createRng } from '../core/random';
import { Builder } from './builder';
import { gardenKind } from './garden-plants';
import type { GardenShape } from './garden-plants';
import { CLOTH, DARK_WOOD, OLD_WOOD, STRAW, WOOD } from './palette';
import { outlineDistance } from './wear';
import { plantMaterial } from './wind';

export interface Bed { z: number; from: number; to: number }

/** Where a level line at `z` runs inside the outline. */
export function crossings(outline: readonly Point[], z: number): [number, number][] {
  const xs: number[] = [];
  outline.forEach((a, i) => {
    const b = outline[(i + 1) % outline.length]!;
    if (a.z > z !== b.z > z) xs.push(a.x + ((b.x - a.x) * (z - a.z)) / (b.z - a.z));
  });
  xs.sort((a, b) => a - b);
  const runs: [number, number][] = [];
  for (let i = 0; i + 1 < xs.length; i += 2) runs.push([xs[i]!, xs[i + 1]!]);
  return runs;
}

const common = (a: [number, number][], b: [number, number][]): [number, number][] =>
  a.flatMap(([p, q]) => b.map(([r, s]): [number, number] => [Math.max(p, r), Math.min(q, s)]).filter(([p2, q2]) => q2 > p2));

/** Lays beds along x wherever the drawn shape leaves room for them. */
export function bedsOf(outline: readonly Point[]): Bed[] {
  const zs = outline.map((p) => p.z);
  const low = Math.min(...zs) + 0.78;
  const high = Math.max(...zs) - 0.78;
  const rows = Math.max(1, Math.round((high - low) / 1.42) + 1);
  const beds: Bed[] = [];
  for (let i = 0; i < rows; i++) {
    const z = rows === 1 ? (low + high) / 2 : low + ((high - low) * i) / (rows - 1);
    const free = [-0.5, 0, 0.5].map((dz) => crossings(outline, z + dz)).reduce(common);
    for (const [a, b] of free) if (b - a > 1.5) beds.push({ z, from: a + 0.5, to: b - 0.5 });
  }
  return beds;
}

/** Middle of the side where the gate goes: a side long enough, the closest one to `toward`. */
export function gardenGate(outline: readonly Point[], toward: Point, open: readonly number[] = []): { x: number; z: number; side: number } {
  const sides = outline.map((a, side) => {
    const b = outline[(side + 1) % outline.length]!;
    return { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, side, length: Math.hypot(b.x - a.x, b.z - a.z) };
  }).filter((s) => !open.includes(s.side));
  const longest = Math.max(...sides.map((s) => s.length));
  const wide = sides.filter((s) => s.length >= Math.min(1.7, longest));
  return wide.reduce((best, s) => (Math.hypot(s.x - toward.x, s.z - toward.z) < Math.hypot(best.x - toward.x, best.z - toward.z) ? s : best));
}

/** Where someone with a hoe stands: beside the longest bed. */
export function hoeSpot(outline: readonly Point[]): Point | null {
  const bed = bedsOf(outline).reduce<Bed | null>((best, b) => (!best || b.to - b.from > best.to - best.from ? b : best), null);
  if (!bed) return null;
  const x = bed.from + (bed.to - bed.from) * 0.35;
  for (const side of [1, -1]) if (outlineDistance(outline, x, bed.z + side * 0.72) < -0.2) return { x, z: bed.z + side * 0.72 };
  return { x, z: bed.z };
}

const leaves = plantMaterial(0.075);

/** One plant in a bed: x, z, turn, size and tone, and how far along its bed it is, from 0 to 1. */
type Bedded = readonly [x: number, z: number, turn: number, size: number, tone: number, along: number];
/** What a mesh of the garden needs to follow the year. It is plain data because the meshes are cloned. */
interface Tended { readonly plant: GardenPlant; readonly follows: GardenShape['follows']; readonly spots: readonly Bedded[]; when: number | null }

/** Months between the first plant of a bed and the last, sown and picked one after the other. */
const APART = 0.35;
/** A change this small does not show. */
const STILL = 0.01;
const M = new THREE.Matrix4();
const P = new THREE.Vector3();
const Q = new THREE.Quaternion();
const S = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);

/** Stands every plant as it is at that time of the year; null shows them all at their best. */
function tend(mesh: THREE.InstancedMesh, { plant, follows, spots }: Tended, when: number | null): void {
  spots.forEach(([x, z, turn, scale, , along], i) => {
    const { size, ripe } = when === null ? { size: 1, ripe: 1 } : gardenLook(plant, when - along * APART);
    const [wide, high] = follows === 'there' ? [size > 0 ? 1 : 0, size > 0 ? 1 : 0] : follows === 'ripe' ? [ripe, ripe] : size > 0 ? [0.3 + 0.7 * Math.sqrt(size), 0.12 + 0.88 * size] : [0, 0];
    mesh.setMatrixAt(i, M.compose(P.set(x, 0.21, z), Q.setFromAxisAngle(UP, turn), S.set(wide * scale, high * scale, wide * scale)));
  });
  mesh.instanceMatrix.needsUpdate = true;
}

/** Lets a garden on screen follow the year. `when` is in months: 0 is the first of January. */
export function tendGarden(body: THREE.Object3D, when: number): void {
  for (const child of body.children) {
    const own = child.userData.tended as Tended | undefined;
    if (!own || (own.when !== null && Math.abs(own.when - when) < STILL)) continue;
    own.when = when;
    tend(child as THREE.InstancedMesh, own, when);
  }
}

/** The plant closest to a point of a garden on screen, and how many months later than the first of its bed it is. */
export function plantNear(body: THREE.Object3D, at: THREE.Vector3): { plant: GardenPlant; late: number; at: THREE.Vector3 } | null {
  const here = body.worldToLocal(at.clone());
  let best: { plant: GardenPlant; late: number; at: THREE.Vector3 } | null = null;
  let closest = 0.62;
  for (const child of body.children) {
    const own = child.userData.tended as Tended | undefined;
    for (const [x, z, , , , along] of own?.follows === 'size' ? own.spots : []) {
      const away = Math.hypot(x - here.x, z - here.z);
      if (away >= closest) continue;
      closest = away;
      best = { plant: own!.plant, late: along * APART, at: new THREE.Vector3(x, 0.75, z) };
    }
  }
  if (best) body.localToWorld(best.at);
  return best;
}

/** The garden inside any outline: beds, plants, a low picket fence that closes itself and a gate at side `gate`. The sides in `open` are closed by another fence, up to `reach`. `chosen` is what grows there. */
export function buildGarden(outline: readonly Point[], gate: number, reach: readonly Point[] = outline, open: readonly number[] = [], chosen: readonly GardenPlant[] = GARDEN_PLANTS): THREE.Object3D[] {
  const b = new Builder(createRng(2025));
  const R = createRng(41);
  reach.forEach((from, side) => {
    if (open.includes(side)) return;
    const to = reach[(side + 1) % reach.length]!;
    const length = Math.hypot(to.x - from.x, to.z - from.z);
    const at = (t: number): [number, number] => [from.x + (to.x - from.x) * t, from.z + (to.z - from.z) * t];
    const gap = side === gate ? Math.min(0.55, length * 0.35) / length : 0;
    for (const [t0, t1] of gap ? [[0, 0.5 - gap], [0.5 + gap, 1]] : [[0, 1]]) {
      const [ax, az] = at(t0!);
      const [bx, bz] = at(t1!);
      b.beam([ax, 0.5, az], [bx, 0.5, bz], 0.03, DARK_WOOD, 4);
      const n = Math.max(1, Math.round(((t1! - t0!) * length) / 0.2));
      for (let i = 0; i <= n; i++) {
        const [x, z] = at(t0! + ((t1! - t0!) * i) / n);
        const post = i === 0 || i === n;
        const h = post ? 1 : 0.7 + b.rng() * 0.22;
        b.beam([x, -0.12, z], [x + (b.rng() - 0.5) * 0.08, h, z + (b.rng() - 0.5) * 0.08], post ? 0.05 : 0.034, (i % 3 ? WOOD : OLD_WOOD)[i % 3]!, 4);
      }
    }
  });

  const beds = bedsOf(outline);
  const sown = new Map<GardenPlant, Bedded[]>();
  const rows = [...new Set(beds.map((bed) => bed.z))];
  // Every plant of the garden gets a place, as long as the beds are long enough to share.
  const share = Math.min(3, Math.max(1, Math.ceil(chosen.length / Math.max(1, beds.length))));
  let next = 0;
  for (const { z, from, to } of beds) {
    const length = to - from;
    b.add(new THREE.CylinderGeometry(0.42, 0.62, length, 6, Math.max(2, Math.round(length))).rotateZ(Math.PI / 2).scale(1, 0.38, 0.95).translate((from + to) / 2, 0.03, z), rows.indexOf(z) % 2 ? '#7c4429' : '#85492c', 0.05);
    const parts = Math.max(1, Math.min(share, Math.floor(length / 1.2)));
    for (let part = 0; part < parts; part++) {
      const plant = chosen[next++ % chosen.length]!;
      const { gap, lines } = gardenKind(plant);
      const [start, end] = [from + (length * part) / parts + 0.2, from + (length * (part + 1)) / parts - 0.12];
      const list = sown.get(plant) ?? [];
      sown.set(plant, list);
      for (const line of lines === 1 ? [0] : [-0.24, 0.24]) {
        for (let x = start; x < end; x += gap) list.push([x + (R() - 0.5) * 0.07, z + line + (R() - 0.5) * 0.06, R() * 6.28, 0.88 + R() * 0.3, 0.9 + R() * 0.2, (x - start) / (end - start)]);
      }
    }
  }
  // A garden of some size gets a scarecrow, between two beds.
  const first = beds[0];
  const second = beds.find((bed) => bed.z !== first?.z && bed.to - bed.from > 3);
  if (beds.length > 2 && first && second) {
    b.at(second.to - 0.7, 0, (first.z + second.z) / 2, -0.5, () => {
      b.post(0.05, 1.9, DARK_WOOD, 0, 0, 0).beam([-0.75, 1.35, 0], [0.75, 1.4, 0], 0.04, DARK_WOOD);
      b.box(0.5, 0.6, 0.22, CLOTH[0], 0, 1.15, 0).box(0.42, 0.2, 0.2, CLOTH[0], -0.42, 1.34, 0).box(0.42, 0.2, 0.2, CLOTH[0], 0.42, 1.38, 0).box(0.18, 0.2, 0.04, CLOTH[1], 0.1, 1.05, 0.12);
      b.ball(0.18, '#ead9ae', 0, 1.68, 0).add(new THREE.CylinderGeometry(0.34, 0.36, 0.04, 9).translate(0, 1.8, 0), STRAW[0]).add(new THREE.CylinderGeometry(0.13, 0.18, 0.2, 8).translate(0, 1.9, 0), STRAW[0]);
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) b.beam([s * 0.62, 1.37, 0], [s * 0.86, 1.28 + i * 0.05, (i - 1.5) * 0.06], 0.012, STRAW[2], 3);
    });
  }
  const color = new THREE.Color();
  const plants = [...sown].flatMap(([plant, spots]) => gardenKind(plant).shapes.map(({ geometry, follows }) => {
    const mesh = new THREE.InstancedMesh(geometry, leaves, spots.length);
    const own: Tended = { plant, follows, spots, when: null };
    mesh.userData.tended = own;
    tend(mesh, own, null);
    spots.forEach((spot, i) => mesh.setColorAt(i, color.setScalar(spot[4])));
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.computeBoundingSphere();
    return mesh;
  }));
  return [b.mesh(), ...plants];
}
