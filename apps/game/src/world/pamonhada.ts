import * as THREE from 'three';
import { headOf, householdsOf, lightAt, membersOf, NEWCOMERS, PAMONHADA, pamonhadaAt, routineOf, yearFor } from '@paiol/ano';
import type { Farm, Tool, Year } from '@paiol/ano';
import { lookOf, Person } from '@paiol/gente-bichos';
import { DOOR_X, poseOf, sizeOf, toWorld } from '@paiol/sim';
import type { PieceId, Point, Pose, World } from '@paiol/sim';
import { createRng } from '../core/random';
import { Builder } from './builder';
import { rowsOf } from './crops';
import type { Chore, Post, Who } from './household';
import { ENTRANCE, height } from './land';
import { kit, outlineOf } from './looks';
import { CLAY, CLOTH, DARK_WOOD, OLD_WOOD, STONE, STRAW, WOOD } from './palette';
import type { WalkMap } from './walk';

/** The name of the place in a `Post`, as the troop has its own. */
export const PAMONHADA_PLACE = 'pamonhada';

const HUSK = ['#86b04c', '#9cc05c', '#739c40'] as const;
const DRY_HUSK = ['#b9c077', '#c9cf8b', '#a4b262'] as const;
const TIED = ['#c3c97c', '#d2d490', '#b2ba68'] as const;
const EAR = ['#f4d65a', '#f8e07c', '#eecb48'] as const;
const CREAM = '#f7e08a';
const COPPER = '#c8703a';

/* The place, around its own middle and with the front at +z. */
const HEAP = { x: -2.35, z: 0.35 } as const;
const BENCH = { x: 1, z: -0.15 } as const;
const TABLE = { x: 1.3, z: -1.8, width: 2.6, depth: 0.8, height: 0.82 } as const;
const STOVE = { x: -1.55, z: -2.05 } as const;
const FEAST = { x: 3.65, z: 0.1, width: 0.95, depth: 3.1, height: 0.8 } as const;

interface Spot { readonly x: number; readonly z: number; readonly turn: number; readonly chore: Chore; readonly tool: Tool | null }
type Station = 'husk' | 'grate' | 'tie' | 'stir' | 'fire' | 'carry' | 'look';

const HUSKERS = [-0.55, 0.45, -1.5, 1.4, -2.45] as const;
const huskAt = (a: number): { x: number; z: number; turn: number } => ({ x: HEAP.x + Math.sin(a) * 1.4, z: HEAP.z + Math.cos(a) * 1.4, turn: a + Math.PI });
const GRATERS = [1, 0.15, 1.85] as const;
const row = (n: number, z: number, from: number, gap: number): { x: number; z: number }[] => Array.from({ length: n }, (_, i) => ({ x: from + i * gap, z }));

/** Who stands where while there is work. A station with no more room sends people on to the next. */
const WORK: Readonly<Record<Station, readonly Spot[]>> = {
  husk: HUSKERS.map((a) => ({ ...huskAt(a), chore: 'husk', tool: 'ear' })),
  grate: GRATERS.map((x) => ({ x, z: BENCH.z, turn: 0, chore: 'grate', tool: 'ear' })),
  tie: [0.55, 1.4, 2.2].map((x) => ({ x, z: TABLE.z - 0.72, turn: 0, chore: 'tie', tool: 'pamonha' })),
  stir: [{ x: STOVE.x - 0.1, z: STOVE.z - 0.98, turn: 0.1, chore: 'stir', tool: 'spoon' }],
  fire: [{ x: STOVE.x + 0.15, z: STOVE.z + 1.0, turn: Math.PI, chore: 'squat', tool: null }],
  carry: [{ x: HEAP.x + 1.15, z: HEAP.z - 0.75, turn: -0.9, chore: 'pick', tool: 'basket' }, { x: HEAP.x + 1.25, z: HEAP.z + 0.1, turn: -1.5, chore: 'pick', tool: 'basket' }],
  look: [...row(6, 2.75, -2.6, 1.15), ...row(5, 3.6, -2, 1.15), ...row(6, 4.4, -2.6, 1.15), ...row(5, 5.2, -2, 1.15)].map(({ x, z }, i) => ({ x, z, turn: Math.PI + (i % 2 ? 0.5 : -0.5), chore: i % 3 ? 'talk' : 'rest', tool: null })),
};
/** The other end of the way of who carries: the graters, and back to the heap. */
const DELIVER: readonly Spot[] = [{ x: -0.5, z: 0.95, turn: 2.3, chore: 'reach', tool: 'basket' }, { x: 2.65, z: 0.75, turn: -2, chore: 'reach', tool: 'basket' }];

/** What each one likes to do, in the order they come. */
const LIKES: Readonly<Record<Who, readonly Station[]>> = {
  mother: ['stir', 'grate', 'tie', 'grate'],
  father: ['husk', 'grate', 'husk', 'fire'],
  grandmother: ['tie', 'husk', 'tie'],
  child: ['husk', 'carry', 'carry'],
};
const ANY: readonly Station[] = ['tie', 'husk', 'grate', 'fire', 'look'];

/** Everyone eats: at the long table, on the stools, on the bench, and then standing in front. */
const EVENING: readonly Spot[] = [
  ...[-0.95, 0.95, 0].flatMap((z) => [-1, 1].map((s): Spot => ({ x: FEAST.x + s * 0.86, z: FEAST.z + z, turn: (-s * Math.PI) / 2, chore: 'sit-eat', tool: 'pamonha' }))),
  ...GRATERS.map((x): Spot => ({ x, z: BENCH.z, turn: 0, chore: 'sit-eat', tool: 'pamonha' })),
  ...HUSKERS.slice(0, 4).map((a): Spot => ({ ...huskAt(a), chore: 'sit-eat', tool: 'pamonha' })),
];

/** Gives each person a place. Two for who goes back and forth. Where there is a wall or a tree, nobody stands. */
function shareOut(people: readonly Who[], evening: boolean, free: (spot: Spot) => boolean): Spot[][] {
  const open = WORK.look.filter(free);
  const looks = open.length ? open : WORK.look;
  if (evening) return people.map((_, i) => [EVENING[i] ?? { ...looks[(i - EVENING.length) % looks.length]!, chore: 'eat', tool: 'pamonha' }]);
  const taken: Record<Station, number> = { husk: 0, grate: 0, tie: 0, stir: 0, fire: 0, carry: 0, look: 0 };
  const came: Record<Who, number> = { mother: 0, father: 0, grandmother: 0, child: 0 };
  return people.map((who) => {
    const likes = LIKES[who];
    const first = likes[came[who]++ % likes.length]!;
    const station = [first, ...likes, ...ANY].find((s) => taken[s] < WORK[s].length) ?? 'look';
    const i = taken[station]++;
    const spot = station === 'look' ? looks[i % looks.length]! : WORK[station][i]!;
    return station === 'carry' ? [spot, DELIVER[i % DELIVER.length]!] : [spot];
  });
}

/** Ground that has to be free, in the middle of the place and where people work. */
const NEEDED: readonly Point[] = [
  ...Object.values(WORK).flat().slice(0, 21), ...DELIVER, ...EVENING.slice(0, 6), HEAP, BENCH, TABLE, STOVE, FEAST,
  { x: -3.9, z: -1 }, { x: -3.4, z: -2.4 }, { x: 4.7, z: 1.9 }, { x: 4.7, z: -1.7 }, { x: 2.8, z: -2.4 }, { x: 0, z: -1.2 }, { x: 0, z: 1.4 }, { x: 1.6, z: 1.4 },
];
const FARTHEST = 60;

/** Trees with a crown wide enough to hide it all. */
const CROWNS: readonly string[] = ['mango-tree', 'big-tree'];
const CROWN = 5.5;

/** The nearest open ground to the front of a house, out from under the big trees if it can be. Null when there is none in the whole village. */
function groundFor(world: World, house: PieceId, walk: WalkMap): Pose | null {
  const crowns = Object.values(world.pieces).filter((p) => CROWNS.includes(p.type)).map((p) => poseOf(world, p.id));
  return search(world, house, walk, crowns) ?? (crowns.length ? search(world, house, walk, []) : null);
}

function search(world: World, house: PieceId, walk: WalkMap, crowns: readonly Point[]): Pose | null {
  const piece = world.pieces[house];
  if (!piece) return null;
  const home = poseOf(world, house);
  const door = toWorld(home, { x: DOOR_X, z: sizeOf(piece).depth / 2 + 4 });
  for (let far = 0; far <= FARTHEST; far += 1.5) {
    const around = Math.max(1, Math.round(far * 1.6));
    for (let k = 0; k < around; k++) {
      // From the front of the house outwards, to one side and to the other.
      const a = home.rotation + ((k % 2 ? -1 : 1) * Math.ceil(k / 2) * Math.PI * 2) / around;
      const at = { x: door.x + Math.sin(a) * far, z: door.z + Math.cos(a) * far };
      if (!walk.isFree(at)) continue;
      for (const turn of [0, 0.4, -0.4, 0.8, -0.8, 1.57, -1.57]) {
        const pose = { ...at, rotation: turn };
        const open = NEEDED.every((p) => { const q = toWorld(pose, p); return walk.isFree(q) && crowns.every((c) => Math.hypot(c.x - q.x, c.z - q.z) > CROWN); });
        if (open && walk.path(door, at)) return pose;
      }
    }
  }
  return null;
}

/* What is on the ground. */

const stool = (b: Builder, x: number, z: number): void => {
  b.add(new THREE.CylinderGeometry(0.19, 0.17, 0.07, 9).translate(x, 0.45, z), WOOD[2]);
  for (let i = 0; i < 3; i++) { const a = i * 2.09 + x; b.beam([x + Math.sin(a) * 0.17, 0, z + Math.cos(a) * 0.17], [x + Math.sin(a) * 0.1, 0.43, z + Math.cos(a) * 0.1], 0.024, DARK_WOOD, 5); }
};
export function bench(b: Builder, x: number, z: number, long: number, turn = 0): void {
  b.at(x, 0, z, turn, () => {
    b.box(long, 0.07, 0.3, OLD_WOOD[2], 0, 0.45, 0);
    for (const s of [-1, 1]) b.box(0.08, 0.42, 0.25, DARK_WOOD, s * (long / 2 - 0.2), 0.21, 0);
  });
}
function board(b: Builder, { x, z, width, depth, height: high }: typeof TABLE | typeof FEAST): void {
  for (let i = 0; i < 3; i++) b.box(width > depth ? width : width / 3 - 0.01, 0.06, width > depth ? depth / 3 - 0.01 : depth, OLD_WOOD[i]!, width > depth ? x : x + (i - 1) * (width / 3), high - 0.03, width > depth ? z + (i - 1) * (depth / 3) : z);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(0.08, high - 0.05, 0.08, DARK_WOOD, x + sx * (width / 2 - 0.12), high / 2 - 0.03, z + sz * (depth / 2 - 0.12));
}
/** A wide bowl cut from one piece of wood, with something in it. */
function gamela(b: Builder, x: number, y: number, z: number, r: number, full: string | null): void {
  b.add(new THREE.CylinderGeometry(r, r * 0.72, r * 0.42, 11, 1, true).translate(x, y + r * 0.21, z), WOOD[1], 0.05).add(new THREE.CylinderGeometry(r * 0.72, r * 0.72, 0.02, 11).translate(x, y + 0.01, z), DARK_WOOD);
  if (full) b.add(new THREE.CylinderGeometry(r * 0.93, r * 0.86, 0.03, 11).translate(x, y + r * 0.31, z), full, 0.04);
}
function greenEar(b: Builder, x: number, y: number, z: number, turn: number, tilt: number): void {
  const d = [Math.sin(turn) * Math.cos(tilt), Math.sin(tilt), Math.cos(turn) * Math.cos(tilt)] as const;
  const at = (k: number): [number, number, number] => [x + d[0] * k, y + d[1] * k, z + d[2] * k];
  const color = HUSK[Math.floor(b.rng() * 3)]!;
  b.add(new THREE.CylinderGeometry(0.018, 0.05, 0.26, 6).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...d))).translate(...at(0.04)), color, 0.1);
  b.beam(at(0.15), at(0.23), 0.017, '#a8642e', 4);
}
function bareEar(b: Builder, x: number, y: number, z: number, turn: number): void {
  b.beam([x - Math.sin(turn) * 0.1, y, z - Math.cos(turn) * 0.1], [x + Math.sin(turn) * 0.1, y, z + Math.cos(turn) * 0.1], 0.034, EAR[Math.floor(b.rng() * 3)]!, 7);
}
function tied(b: Builder, x: number, y: number, z: number, turn: number): void {
  b.at(x, y, z, turn, () => b.box(0.17, 0.075, 0.1, TIED[Math.floor(b.rng() * 3)]!, 0, 0.038, 0, 0.09).box(0.022, 0.082, 0.107, '#7f8f3e', 0, 0.038, 0, 0));
}
/** Rows and layers, each one smaller, up to `n`. */
function stack(b: Builder, n: number, x: number, y: number, z: number): void {
  let left = n;
  for (let layer = 0; left > 0 && layer < 5; layer++) {
    const [across, deep] = [Math.max(1, 3 - Math.floor(layer / 2)), Math.max(1, 5 - layer)];
    for (let i = 0; i < across * deep && left > 0; i++, left--) tied(b, x + ((i % across) - (across - 1) / 2) * 0.185, y + layer * 0.074, z + (Math.floor(i / across) - (deep - 1) / 2) * 0.12, (b.rng() - 0.5) * 0.24);
  }
}

/** Everything still. `done` goes from 0, with the corn just in from the field, to 1, with the table laid. */
function layOut(b: Builder, done: number, ground: (x: number, z: number) => number): void {
  const on = (x: number, z: number, draw: () => void): void => { b.at(0, ground(x, z), 0, 0, draw); };
  const lying = (draw: (x: number, z: number, i: number) => void, n: number, x: number, z: number, r: number): void => { for (let i = 0; i < n; i++) { const a = b.rng() * 6.28; const out = Math.sqrt(b.rng()) * r; draw(x + Math.sin(a) * out, z + Math.cos(a) * out, i); } };

  // The heap goes down while the husks pile up beside it.
  on(HEAP.x, HEAP.z, () => {
    b.add(new THREE.CylinderGeometry(1.12, 1.16, 0.035, 14).translate(HEAP.x, 0.03, HEAP.z), STRAW[1], 0.06);
    const [r, h] = [0.78 - done * 0.3, 0.66 * (1 - done) + 0.1];
    b.ball(1, HUSK[2], HEAP.x, 0, HEAP.z, [r * 0.86, h * 0.85, r * 0.86], 1, 0.08);
    lying((x, z) => { const k = 1 - Math.hypot(x - HEAP.x, z - HEAP.z) / r; greenEar(b, x, h * Math.sqrt(Math.max(0, k)) + 0.05, z, b.rng() * 6.28, (b.rng() - 0.4) * 0.5); }, Math.round(74 * (1 - done) + 9), HEAP.x, HEAP.z, r);
    for (const a of HUSKERS) { const at = huskAt(a); stool(b, at.x, at.z); }
    // Between the stools, where the hands let them fall.
    const husks = Math.round(16 + done * 74);
    lying((x, z, i) => { const y = 0.05 + (i / husks) * 0.24 * done; const t = b.rng() * 6.28; b.triangles([x - Math.cos(t) * 0.05, y, z + Math.sin(t) * 0.05, x + Math.cos(t) * 0.05, y + 0.02, z - Math.sin(t) * 0.05, x + Math.sin(t) * 0.24, y + 0.03 + b.rng() * 0.08, z + Math.cos(t) * 0.24], (i % 3 ? HUSK : DRY_HUSK)[i % 3]!, 0.1); }, husks, HEAP.x - 1.05, HEAP.z - 0.75, 0.5);
  });
  on(-0.6, -0.75, () => {
    b.add(new THREE.CylinderGeometry(0.34, 0.25, 0.32, 10, 1, true).translate(-0.6, 0.16, -0.75), STRAW[1], 0.09);
    lying((x, z) => bareEar(b, x, 0.27 + b.rng() * 0.1, z, b.rng() * 6.28), 15, -0.6, -0.75, 0.24);
  });

  // Graters: tin punched with a nail, on a board that stands in the bowl.
  on(BENCH.x, BENCH.z, () => {
    bench(b, BENCH.x, BENCH.z, 2.6);
    // Out of the way when people sit down there to eat.
    if (done < 1) for (const x of GRATERS) {
      const z = BENCH.z + 0.68;
      b.box(0.44, 0.3, 0.3, OLD_WOOD[1], x, 0.15, z);
      gamela(b, x, 0.3, z, 0.29, CREAM);
      b.at(x, 0.36, z - 0.14, 0, () => {
        b.add(new THREE.BoxGeometry(0.19, 0.42, 0.025).rotateX(0.55).translate(0, 0.17, 0.02), WOOD[2]).add(new THREE.BoxGeometry(0.15, 0.28, 0.02).rotateX(0.55).translate(0, 0.17, 0.0), '#a9afb3', 0.09);
      });
      for (let i = 0; i < 3 + Math.round(done * 4); i++) bareEar(b, x + 0.36 + (b.rng() - 0.5) * 0.12, 0.05 + (i % 3) * 0.05, z + (b.rng() - 0.5) * 0.24, b.rng() * 0.6);
    }
  });

  // The table for filling and tying.
  on(TABLE.x, TABLE.z, () => {
    board(b, TABLE);
    const y = TABLE.height;
    gamela(b, TABLE.x - 0.45, y, TABLE.z + 0.06, 0.27, CREAM);
    b.beam([TABLE.x - 0.38, y + 0.1, TABLE.z + 0.05], [TABLE.x - 0.15, y + 0.3, TABLE.z + 0.2], 0.014, WOOD[2], 5);
    gamela(b, TABLE.x + 0.5, y, TABLE.z + 0.1, 0.2, '#fbf6ea');
    // Clean husks to be filled, and strips to tie them with.
    for (let i = 0; i < 9; i++) b.box(0.24, 0.014, 0.12, DRY_HUSK[i % 3]!, TABLE.x + 0.02 + (b.rng() - 0.5) * 0.03, y + 0.01 + i * 0.013, TABLE.z + 0.16, 0.08);
    for (let i = 0; i < 7; i++) b.beam([TABLE.x + 0.86 + i * 0.012, y + 0.012, TABLE.z - 0.2], [TABLE.x + 0.8 + i * 0.03, y + 0.014, TABLE.z + 0.2], 0.007, '#8f9a4a', 3);
    stack(b, Math.round(6 + Math.sin(done * Math.PI) * 14), TABLE.x - 1.02, y, TABLE.z);
  });

  // The copper pot over a stove of clay and stones.
  on(STOVE.x, STOVE.z, () => {
    const { x, z } = STOVE;
    for (let i = 0; i < 9; i++) { const a = 0.62 + (i / 8) * (Math.PI * 2 - 1.24); b.ball(0.2, STONE[i % 3]!, x + Math.sin(a) * 0.5, 0.14, z + Math.cos(a) * 0.5, [1, 0.95, 1], 1).ball(0.17, CLAY, x + Math.sin(a + 0.2) * 0.5, 0.4, z + Math.cos(a + 0.2) * 0.5, [1.15, 0.8, 1.15], 1, 0.06); }
    b.add(new THREE.CylinderGeometry(0.6, 0.4, 0.4, 14, 1, true).translate(x, 0.68, z), COPPER, 0.07).add(new THREE.CylinderGeometry(0.4, 0.3, 0.04, 14).translate(x, 0.49, z), '#8a4526');
    b.add(new THREE.TorusGeometry(0.6, 0.026, 5, 16).rotateX(Math.PI / 2).translate(x, 0.88, z), '#dd8a52');
    for (const s of [-1, 1]) b.add(new THREE.TorusGeometry(0.1, 0.018, 4, 8, Math.PI).rotateY(Math.PI / 2).translate(x + s * 0.61, 0.88, z), '#8a4526');
    b.add(new THREE.CylinderGeometry(0.55, 0.55, 0.02, 14).translate(x, 0.8, z), '#d9dcae', 0.03);
    for (let i = 0; i < 6 + Math.round(done * 5); i++) { const a = i * 2.4; tied(b, x + Math.sin(a) * 0.12 * Math.sqrt(i), 0.775, z + Math.cos(a) * 0.12 * Math.sqrt(i), a); }
    for (let i = 0; i < 3; i++) b.beam([x - 0.12 + i * 0.12, 0.08, z + 0.15], [x - 0.2 + i * 0.2, 0.06, z + 0.86], 0.045, WOOD[i]!, 5);
    for (let i = 0; i < 8; i++) b.beam([x + 0.95 + (i % 4) * 0.11, 0.06 + Math.floor(i / 4) * 0.1, z - 0.05], [x + 0.95 + (i % 4) * 0.11, 0.06 + Math.floor(i / 4) * 0.1, z + 0.5], 0.05, WOOD[i % 3]!, 5);
  });

  // The long table fills up through the day.
  on(FEAST.x, FEAST.z, () => {
    const { x, z, height: y } = FEAST;
    board(b, FEAST);
    b.box(FEAST.width + 0.08, 0.02, FEAST.depth + 0.1, '#fbf4e4', x, y + 0.01, z, 0.015);
    for (const s of [-1, 1]) {
      b.box(0.015, 0.2, FEAST.depth + 0.1, '#fbf4e4', x + s * (FEAST.width / 2 + 0.045), y - 0.08, z, 0.015).box(0.02, 0.045, FEAST.depth + 0.1, CLOTH[0], x + s * (FEAST.width / 2 + 0.047), y - 0.13, z, 0.01);
      bench(b, x + s * 0.86, z, FEAST.depth - 0.2, Math.PI / 2);
    }
    const piles = Math.round(done * 56);
    [0, -0.95, 0.95].forEach((dz, i) => {
      const n = Math.min(22, Math.max(0, piles - i * 18));
      if (!n) return;
      b.box(0.62, 0.025, 0.68, STRAW[i]!, x, y + 0.03, z + dz, 0.05);
      stack(b, n, x, y + 0.04, z + dz);
    });
    // Coffee, mugs and a jar of flowers.
    b.add(new THREE.CylinderGeometry(0.06, 0.09, 0.22, 9).translate(x + 0.05, y + 0.13, z + 0.47), '#3f6fb0').beam([x + 0.1, y + 0.1, z + 0.47], [x + 0.21, y + 0.23, z + 0.47], 0.016, '#3f6fb0').ball(0.03, '#2f4f80', x + 0.05, y + 0.26, z + 0.47);
    b.add(new THREE.CylinderGeometry(0.06, 0.05, 0.13, 8).translate(x, y + 0.08, z - 0.47), CLAY);
    for (let i = 0; i < 7; i++) b.ball(0.045, CLOTH[[0, 1, 5][i % 3]!]!, x + Math.sin(i * 2.4) * 0.07, y + 0.2 + (i % 3) * 0.035, z - 0.47 + Math.cos(i * 2.4) * 0.07, [1, 1, 1], 0);
    for (let i = 0; i < 8; i++) b.add(new THREE.CylinderGeometry(0.036, 0.03, 0.08, 7).translate(x + (i % 2 ? 0.38 : -0.38), y + 0.06, z - 1.25 + Math.floor(i / 2) * 0.82), i % 3 ? '#e9e4da' : '#3f6fb0');
  });
}

/** Fire under the pot. Its material moves what is higher. */
function buildFire(): THREE.Mesh {
  const b = kit.brush(61);
  (['#ff7a1f', '#ffb32e', '#ffe27a'] as const).forEach((color, ring) => {
    for (let i = 0; i < 6 - ring; i++) { const a = i * 1.3 + ring; const r = 0.2 - ring * 0.06; b.add(new THREE.ConeGeometry(0.1, 0.42 + ring * 0.05 - (i % 3) * 0.08, 4).translate(Math.sin(a) * r, 0.24, Math.cos(a) * r + 0.12), color, 0.04); }
  });
  const g = b.geometry();
  const p = g.getAttribute('position');
  g.setAttribute('sway', new THREE.Float32BufferAttribute(Array.from({ length: p.count }, (_, i) => p.getY(i) * 0.5), 1));
  g.setAttribute('leaf', new THREE.Float32BufferAttribute(new Float32Array(p.count), 1));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: p.count * 3 }, (_, k) => (k % 3 === 1 ? 1 : 0)), 3));
  return new THREE.Mesh(g, kit.flame);
}

/** Paper lanterns on two poles over the long table, for the evening. */
function buildLanterns(): THREE.Mesh[] {
  const poles = kit.brush(62);
  const lights = kit.brush(63);
  const { x, z } = FEAST;
  for (const s of [-1, 1]) poles.beam([x, 0, z + s * 1.95], [x, 2.55, z + s * 1.95], 0.035, DARK_WOOD, 6);
  const sag = (u: number): number => 2.5 - Math.sin(u * Math.PI) * 0.22;
  for (let i = 0; i < 8; i++) poles.beam([x, sag(i / 8), z - 1.95 + (i / 8) * 3.9], [x, sag((i + 1) / 8), z - 1.95 + ((i + 1) / 8) * 3.9], 0.009, '#efe6d2', 3);
  [0.2, 0.4, 0.6, 0.8].forEach((u, i) => lights.ball(0.14, i % 2 ? '#ff9d5c' : '#ffd27a', x, sag(u) - 0.2, z - 1.95 + u * 3.9, [1, 1.15, 1], 1, 0.06));
  const still = new THREE.Mesh(poles.geometry(), kit.paint);
  still.castShadow = true;
  return [still, new THREE.Mesh(lights.geometry(), kit.glow ?? kit.paint)];
}

/** Where the road comes into the largo. */
const ENTRY: Point = ENTRANCE;
const PACE = 1.5;

/** Someone from the farms around, while few families live here. They come on foot and go home at night. */
export class Guest {
  readonly person: Person;
  private way: Point[] = [];
  private readonly at: { x: number; z: number; turn: number } = { ...ENTRY, turn: Math.PI };
  private spots: readonly Post[] = [];
  private now = 0;
  private stay = 0;
  private leaving = false;

  constructor(name: string, readonly who: Who, private readonly wait: number, look = lookOf(name, who, { standing: 'settled', feet: 'bare' })) {
    this.person = new Person(look, 3 + Math.round(wait * 2));
  }

  get gone(): boolean { return this.leaving && !this.way.length; }

  send(spots: readonly Post[], walk: WalkMap, atOnce: boolean): void {
    this.spots = spots;
    this.now = 0;
    if (atOnce) { const { x, z, turn } = spots[0]!.at; Object.assign(this.at, { x, z, turn }); this.way = []; this.stay = 5; } else this.go(walk);
  }

  leave(walk: WalkMap): void {
    if (this.leaving) return;
    this.leaving = true;
    this.person.hold(null);
    this.way = walk.path(this.at, ENTRY) ?? [];
  }

  private go(walk: WalkMap): void {
    const post = this.spots[this.now]!;
    this.stay = post.stay ?? 60;
    this.way = [...(walk.path(this.at, post.access) ?? []), post.at].slice(1);
  }

  update(time: number, dt: number, haste: number, walk: WalkMap): void {
    const { at, person } = this;
    const far = this.way.length > 6 ? 1.75 : 1;
    let left = PACE * haste * far * dt;
    while (this.way.length && left > 0) {
      const next = this.way[0]!;
      const [dx, dz] = [next.x - at.x, next.z - at.z];
      const long = Math.hypot(dx, dz);
      if (long > 0.05) this.turnTo(Math.atan2(dx, dz), dt * 9);
      if (long <= left) { at.x = next.x; at.z = next.z; left -= long; this.way.shift(); } else { at.x += (dx / long) * left; at.z += (dz / long) * left; left = 0; }
    }
    const post = this.way.length || this.leaving ? null : this.spots[this.now];
    if (post) {
      this.turnTo(post.at.turn, dt * 6);
      if (this.spots.length > 1 && (this.stay -= dt * haste) <= 0) { this.now = (this.now + 1) % this.spots.length; this.go(walk); }
    }
    person.root.position.set(at.x, height(at.x, at.z), at.z);
    person.root.rotation.y = at.turn;
    // Who carries keeps the basket on the way.
    person.hold(this.leaving ? null : (post ?? (this.spots.length > 1 ? this.spots[0] : null))?.tool ?? null);
    person.pose(post?.chore ?? 'walk', time + this.wait, { pace: Math.min(3.2, PACE * haste * far) });
  }

  private turnTo(want: number, share: number): void {
    this.at.turn += Math.atan2(Math.sin(want - this.at.turn), Math.cos(want - this.at.turn)) * Math.min(1, share);
  }
}

/** With this many people nobody else has to come from outside. */
const ENOUGH = 11;
const GUESTS: readonly Who[] = ['mother', 'father', 'grandmother', 'mother', 'father', 'child', 'mother'];
const STEPS = 6;

/** The green corn of February: the place where it is made, who comes from outside, and what each one does there. */
export class PamonhadaPlace {
  readonly group = new THREE.Group();
  /** What it asks of each family, in the order of `householdsOf`. Empty when there is none. */
  posts: readonly (readonly Post[])[] = [];
  /** Where the steam goes up, in the world. */
  steam: { x: number; y: number; z: number; piece: PieceId } | null = null;
  private readonly things = new THREE.Group();
  private readonly fire = buildFire();
  private readonly lanterns = buildLanterns();
  private table: THREE.Mesh | null = null;
  private step = -1;
  private world: World | null = null;
  private walk: WalkMap | null = null;
  private house: PieceId | null = null;
  private pose: Pose | null = null;
  private free: (() => void) | null = null;
  private guests: Guest[] = [];
  /** What it last heard; null right after the ground changed. */
  private told: string | null = null;
  /** Nobody walks in when the place has only just been opened. */
  private fresh = true;

  constructor() {
    this.things.add(this.fire, ...this.lanterns);
    this.things.visible = false;
    this.things.userData.pamonhada = true;
    this.group.add(this.things);
    for (const lantern of this.lanterns) lantern.visible = false;
  }

  settle(world: World, walk: WalkMap, atOnce: boolean): void {
    this.world = world;
    this.walk = walk;
    this.fresh ||= atOnce;
    // The old map went away with what was marked on it.
    this.free = null;
    this.house = null;
    this.told = null;
  }

  /** Where it has just been set up, so the game may raise some dust; null the rest of the time. */
  follow(year: Year, farm: Farm): Pose | null {
    const { world, walk } = this;
    if (!world || !walk) return null;
    const light = lightAt(year.seconds).light;
    const party = light === 'day' || light === 'dusk' ? pamonhadaAt(year, farm) : null;
    const now = party ? `${party.house} ${party.field} ${year.days} ${light} ${year.families.map((f) => f.house).join()}` : '';
    if (now === this.told) return null;
    this.told = now;
    if (!party) { this.end(); this.fresh = false; return null; }
    const before = this.pose;
    if (party.house !== this.house) this.setUp(party.house);
    const { pose } = this;
    if (!pose) { this.end(); this.told = now; return null; }

    const evening = light === 'dusk';
    this.draw(evening ? 1 : (year.days - PAMONHADA.days[0]) / (PAMONHADA.days[1] - PAMONHADA.days[0]), pose);
    for (const lantern of this.lanterns) lantern.visible = evening;
    const homes = householdsOf(year, farm);
    const coming = homes.map((home) => routineOf(yearFor(year, home), home.farm).filter((a) => a.task === 'pamonhada'));
    // Whoever stays in the field in the day has a place kept, so nobody moves when they come.
    const living = coming.flat().map((a) => a.who);
    const visitors = GUESTS.slice(0, Math.max(0, ENOUGH - homes.reduce((sum, h) => sum + membersOf(h.family, year.months).length, 0)));
    const spots = shareOut([...living, ...visitors], evening, (spot) => walk.isFree(toWorld(pose, spot))).map((list) => list.map((spot) => this.postAt(spot, pose, list.length > 1)));
    let i = 0;
    this.posts = coming.map((people, k) => people.flatMap(({ who, one }) => {
      const mine = spots[i++]!.map((post) => ({ ...post, who, one }));
      const field = one === headOf(membersOf(homes[k]!.family, year.months))?.one && !evening ? this.picking(party.field, homes[k]!.farm, year.days) : null;
      return field ? [{ ...field, who, one }, { ...this.postAt(WORK.carry[1]!, pose, true), chore: 'reach' as const, who, one }] : mine;
    }));
    this.invite(year, visitors, spots.slice(living.length));
    this.fresh = false;
    return before !== pose ? pose : null;
  }

  /** The head of the house brings the ears in from the field, when it is not far. */
  private picking(id: PieceId, farm: Farm, day: number): Post | null {
    const { world, pose } = this;
    const field = world?.pieces[id];
    if (!world || !pose || !field || !farm.pieces.some((p) => p.id === id)) return null;
    const ground = poseOf(world, id);
    if (Math.hypot(ground.x - pose.x, ground.z - pose.z) > 32) return null;
    const rows = rowsOf(outlineOf(field));
    const line = rows[day % Math.max(1, rows.length)];
    if (!line) return null;
    const at = toWorld(ground, { x: line.from + (line.to - line.from) * 0.3, z: line.z - 0.62 });
    return { who: 'father', chore: 'pick', piece: PAMONHADA_PLACE, access: at, at: { ...at, y: height(at.x, at.z), turn: ground.rotation }, taste: 1, tool: 'basket', stay: 6 };
  }

  private postAt({ x, z, turn, chore, tool }: Spot, pose: Pose, moves: boolean): Post {
    const at = toWorld(pose, { x, z });
    return { who: 'mother', chore, piece: PAMONHADA_PLACE, access: at, at: { ...at, y: height(at.x, at.z), turn: pose.rotation + turn }, taste: 1, tool, stay: moves ? 6 : 90 };
  }

  private setUp(house: PieceId): void {
    const { world, walk } = this;
    if (!world || !walk) return;
    this.free?.();
    this.free = null;
    this.house = house;
    // Where it already stands, if nobody has built there.
    const { pose } = this;
    if (!pose || !NEEDED.every((p) => walk.isFree(toWorld(pose, p)))) { this.pose = groundFor(world, house, walk); this.step = -1; }
    if (!this.pose) return;
    const at = (x: number, z: number): Point => toWorld(this.pose!, { x, z });
    this.free = walk.block([
      { ...at(HEAP.x, HEAP.z), r: 0.7 }, { ...at(STOVE.x, STOVE.z), r: 0.65 },
      ...[-0.9, 0, 0.9].flatMap((d) => [{ ...at(TABLE.x + d, TABLE.z), r: 0.45 }, { ...at(FEAST.x, FEAST.z + d), r: 0.5 }]),
    ]);
  }

  private draw(done: number, pose: Pose): void {
    const y = height(pose.x, pose.z);
    this.things.position.set(pose.x, y, pose.z);
    this.things.rotation.y = pose.rotation;
    this.things.visible = true;
    const step = Math.min(STEPS, Math.floor(done * STEPS + 1e-6));
    if (step === this.step) return;
    this.step = step;
    this.clear();
    const ground = (x: number, z: number): number => { const p = toWorld(pose, { x, z }); return height(p.x, p.z) - y; };
    const b = new Builder(createRng(1888));
    layOut(b, step / STEPS, ground);
    this.things.add((this.table = b.mesh()));
    this.fire.position.set(STOVE.x, ground(STOVE.x, STOVE.z), STOVE.z);
    for (const lantern of this.lanterns) lantern.position.y = ground(FEAST.x, FEAST.z);
    this.steam = { ...toWorld(pose, STOVE), y: y + 1.1, piece: PAMONHADA_PLACE };
  }

  private invite(year: Year, visitors: readonly Who[], spots: readonly (readonly Post[])[]): void {
    const { walk } = this;
    if (!walk) return;
    // Families that may still come to live here some day.
    const names = NEWCOMERS.filter((n) => !year.families.some((f) => f.name === n.name)).map((n) => n.name).reverse();
    while (this.guests.length > visitors.length) this.guests.pop()!.person.dispose();
    visitors.forEach((who, i) => {
      let guest = this.guests[i];
      const known = guest !== undefined;
      if (!guest) {
        guest = new Guest(names[Math.floor(i / 3) % Math.max(1, names.length)] ?? 'Prado', who, i * 0.8);
        this.guests.push(guest);
        this.group.add(guest.person.root);
      }
      const key = spots[i]!.map((p) => `${p.chore} ${p.at.x} ${p.at.z}`).join();
      if (known && key === this.keys.get(guest)) return;
      this.keys.set(guest, key);
      guest.send(spots[i]!, walk, this.fresh);
    });
  }
  private readonly keys = new WeakMap<Guest, string>();

  private end(): void {
    this.posts = [];
    this.steam = null;
    this.things.visible = false;
    this.house = null;
    this.pose = null;
    this.step = -1;
    this.free?.();
    this.free = null;
    this.clear();
    if (this.walk) for (const guest of this.guests) guest.leave(this.walk);
  }

  private clear(): void {
    this.table?.removeFromParent();
    this.table?.geometry.dispose();
    this.table = null;
  }

  update(time: number, dt: number, haste: number): void {
    const { walk } = this;
    if (!walk || !this.guests.length) return;
    for (const guest of this.guests) guest.update(time, dt, haste, walk);
    this.guests = this.guests.filter((guest) => {
      if (guest.gone) guest.person.dispose();
      return !guest.gone;
    });
  }
}
