import { DOOR_X, doorwaysOf, groupOf, hasInside, homeOf, poseOf, roomsOf, sizeOf, thingBox, THINGS, toLocal, toWorld } from '@paiol/sim';
import type { PlacedPiece, Point, Pose, RoomSpace, ThingType, World } from '@paiol/sim';
import { FLOOR } from './buildings';
import type { Chore, Post, Who } from './household';
import { height } from './land';

const CELL = 0.2;
const BODY = 0.17;

/** What the family does with furniture: who, what, and where from the thing itself. */
const USES: Partial<Record<ThingType, readonly { who: Who; chore: Chore; x: number; z: number; turn: number; taste: number; when?: Post['when'] }[]>> = {
  stove: [{ who: 'mother', chore: 'reach', x: 0.15, z: 0.78, turn: Math.PI, taste: 2.6 }],
  worktable: [{ who: 'mother', chore: 'reach', x: -0.2, z: 0.66, turn: Math.PI, taste: 1.6 }],
  cupboard: [{ who: 'mother', chore: 'reach', x: 0, z: 0.62, turn: Math.PI, taste: 0.5 }],
  table: [{ who: 'child', chore: 'sit', x: 0.3, z: -0.62, turn: 0, taste: 1.2 }, { who: 'grandmother', chore: 'sit', x: -0.3, z: 0.62, turn: Math.PI, taste: 0.8 },
    { who: 'father', chore: 'sit', x: -0.3, z: -0.62, turn: 0, taste: 1, when: 'meal' }, { who: 'mother', chore: 'sit', x: 0.3, z: 0.62, turn: Math.PI, taste: 1, when: 'meal' }],
  rocker: [{ who: 'grandmother', chore: 'sit', x: 0, z: -0.14, turn: 0, taste: 2 }],
  bed: [{ who: 'mother', chore: 'lie', x: -0.38, z: 0.1, turn: 0, taste: 1, when: 'sleep' }, { who: 'father', chore: 'lie', x: 0.38, z: 0.1, turn: 0, taste: 1, when: 'sleep' }, { who: 'child', chore: 'lie', x: 0, z: 0.1, turn: 0, taste: 0.2, when: 'sleep' }],
  cot: [{ who: 'child', chore: 'lie', x: 0, z: 0.1, turn: 0, taste: 1, when: 'sleep' }, { who: 'grandmother', chore: 'lie', x: 0, z: 0.1, turn: 0, taste: 1, when: 'sleep' }],
  chair: [{ who: 'child', chore: 'sit', x: 0, z: -0.12, turn: 0, taste: 0.5 }],
  sewing: [{ who: 'grandmother', chore: 'reach', x: 0, z: 0.6, turn: Math.PI, taste: 1.2 }],
  oratory: [{ who: 'grandmother', chore: 'rest', x: 0, z: 0.7, turn: Math.PI, taste: 0.9 }],
  cradle: [{ who: 'mother', chore: 'rest', x: 0, z: 0.6, turn: Math.PI, taste: 0.8 }],
  settee: [{ who: 'mother', chore: 'sit', x: -0.4, z: 0.05, turn: 0, taste: 0.9 }, { who: 'father', chore: 'sit', x: 0.4, z: 0.05, turn: 0, taste: 0.9 }],
  armchair: [{ who: 'father', chore: 'sit', x: 0, z: -0.05, turn: 0, taste: 1.2 }],
  'long-bench': [{ who: 'child', chore: 'sit', x: -0.4, z: 0, turn: 0, taste: 0.7 }, { who: 'father', chore: 'sit', x: 0.4, z: 0, turn: 0, taste: 0.6 }],
  'ground-fire': [{ who: 'mother', chore: 'reach', x: 0, z: 0.8, turn: Math.PI, taste: 2.4 }],
  'plank-bench': [{ who: 'father', chore: 'sit', x: 0.3, z: 0, turn: 0, taste: 0.6 }],
  'hide-stool': [{ who: 'grandmother', chore: 'sit', x: 0, z: 0, turn: 0, taste: 0.7 }],
  stump: [{ who: 'child', chore: 'sit', x: 0, z: 0, turn: 0, taste: 0.5 }],
  'pole-bed': [{ who: 'mother', chore: 'lie', x: -0.3, z: 0.1, turn: 0, taste: 1, when: 'sleep' }, { who: 'father', chore: 'lie', x: 0.3, z: 0.1, turn: 0, taste: 1, when: 'sleep' }],
  'straw-bed': [{ who: 'child', chore: 'lie', x: 0, z: 0.1, turn: 0, taste: 1, when: 'sleep' }],
  stool: [{ who: 'child', chore: 'sit', x: 0, z: 0, turn: 0, taste: 0.5 }],
  'dough-trough': [{ who: 'mother', chore: 'reach', x: 0, z: 0.68, turn: Math.PI, taste: 1.2 }],
  churn: [{ who: 'grandmother', chore: 'reach', x: 0, z: 0.6, turn: Math.PI, taste: 0.8 }],
  loom: [{ who: 'mother', chore: 'reach', x: 0, z: 0.95, turn: Math.PI, taste: 1.2 }],
  'spinning-wheel': [{ who: 'grandmother', chore: 'reach', x: 0, z: 0.6, turn: Math.PI, taste: 1.2 }],
  'writing-desk': [{ who: 'father', chore: 'reach', x: 0, z: 0.7, turn: Math.PI, taste: 0.8 }],
  bookcase: [{ who: 'child', chore: 'reach', x: 0, z: 0.6, turn: Math.PI, taste: 0.6 }],
  'toy-horse': [{ who: 'child', chore: 'rest', x: 0.5, z: 0, turn: -Math.PI / 2, taste: 1 }],
  'canopy-bed': [{ who: 'mother', chore: 'lie', x: -0.38, z: 0.1, turn: 0, taste: 1, when: 'sleep' }, { who: 'father', chore: 'lie', x: 0.38, z: 0.1, turn: 0, taste: 1, when: 'sleep' }],
  'iron-bed': [{ who: 'child', chore: 'lie', x: 0, z: 0.1, turn: 0, taste: 1, when: 'sleep' }, { who: 'grandmother', chore: 'lie', x: 0, z: 0.1, turn: 0, taste: 1, when: 'sleep' }],
  washstand: [{ who: 'father', chore: 'reach', x: 0, z: 0.55, turn: Math.PI, taste: 0.7 }],
};

/** Everything there is to do inside the house, with the way from the front door around the furniture. */
export function indoorPosts(world: World, house: PlacedPiece, access: Point): Post[] {
  const pose = poseOf(world, house.id);
  const buildings = groupOf(world, house.id).map((id) => world.pieces[id]!).filter(hasInside).map((piece) => {
    const at = poseOf(world, piece.id);
    const doors = doorwaysOf(world, piece.id).filter((d) => d.kind !== 'outside');
    return {
      at,
      piece,
      things: homeOf(world, piece.id).things,
      rooms: roomsOf(piece),
      ways: doors.map(({ x, z, facing }): RoomSpace => {
        const across = Math.abs(Math.sin(facing)) > 0.5;
        const [w, d] = across ? [0.5, 0.28] : [0.28, 0.5];
        return { x0: x - w, x1: x + w, z0: z - d, z1: z + d };
      }),
    };
  });
  const within = (p: Point, r: RoomSpace, grow: number): boolean => p.x > r.x0 - grow && p.x < r.x1 + grow && p.z > r.z0 - grow && p.z < r.z1 + grow;
  const free = (p: Point): boolean => {
    const w = toWorld(pose, p);
    return buildings.some(({ at, rooms, ways, things }) => {
      const q = toLocal(at, w);
      if (!ways.some((r) => within(q, r, 0)) && !rooms.some((r) => within(q, r, -BODY))) return false;
      return !things.some((t) => THINGS[t.type].layer === 'floor' && within(q, thingBox(t), BODY - 0.05));
    });
  };

  // One flood from the front door reaches everything there is.
  const { width, depth } = sizeOf(house);
  const reach = 10;
  const cols = Math.ceil((width + reach * 2) / CELL);
  const rows = Math.ceil((depth + reach * 2) / CELL);
  const centre = (k: number): Point => ({ x: -width / 2 - reach + ((k % cols) + 0.5) * CELL, z: -depth / 2 - reach + (Math.floor(k / cols) + 0.5) * CELL });
  const cell = (p: Point): number => Math.floor((p.z + depth / 2 + reach) / CELL) * cols + Math.floor((p.x + width / 2 + reach) / CELL);
  const came = new Int32Array(cols * rows).fill(-2);
  const start = cell({ x: DOOR_X, z: depth / 2 - 0.4 });
  came[start] = -1;
  const line = [start];
  for (const k of line) {
    for (const step of [1, -1, cols, -cols]) {
      const n = k + step;
      if (n < 0 || n >= came.length || came[n] !== -2) continue;
      came[n] = -3;
      if (!free(centre(n))) continue;
      came[n] = k;
      line.push(n);
    }
  }
  const floor = (at: Pose): number => height(at.x, at.z) + FLOOR + 0.03;
  const y = floor(pose);
  const threshold = [{ x: DOOR_X, z: depth / 2 + 0.35 }, { x: DOOR_X, z: depth / 2 - 0.4 }];

  return buildings.flatMap(({ piece, at, things }) => things.flatMap((thing) => (USES[thing.type] ?? []).flatMap((use): Post[] => {
    const spot = toWorld(at, toWorld({ x: thing.x, z: thing.z, rotation: (thing.turn * Math.PI) / 2 }, use));
    const local = toLocal(pose, spot);
    let end = -1;
    // A bed is climbed into from its side.
    let least = use.chore === 'lie' ? 1.7 : 0.75;
    const k = cell(local);
    for (let j = -8; j <= 8; j++) {
      for (let i = -8; i <= 8; i++) {
        const n = k + j * cols + i;
        if ((came[n] ?? -2) < -1) continue;
        const c = centre(n);
        const far = Math.hypot(c.x - local.x, c.z - local.z);
        if (far < least) { least = far; end = n; }
      }
    }
    if (end < 0) return [];
    const cells: Point[] = [];
    for (let n = end; n >= 0; n = came[n]!) cells.push(centre(n));
    cells.reverse();
    const inside = [...threshold, ...straighten(cells, free)].map((p) => ({ ...toWorld(pose, p), y }));
    return [{ who: use.who, chore: use.chore, piece: piece.id, access, at: { ...spot, y: floor(at), turn: at.rotation + (thing.turn * Math.PI) / 2 + use.turn }, taste: use.taste, inside, tool: null, ...(thing.type === 'table' ? { table: true } : {}), ...(use.when ? { when: use.when } : {}) }];
  })));
}

/** Drops every step that a straight walk can skip. */
function straighten(line: readonly Point[], free: (p: Point) => boolean): Point[] {
  const out: Point[] = [];
  let i = 0;
  while (i < line.length - 1) {
    let next = i + 1;
    for (let j = Math.min(line.length - 1, i + 40); j > i + 1; j--) {
      const a = line[i]!;
      const b = line[j]!;
      const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.1);
      let clear = true;
      for (let s = 1; s < n && clear; s++) clear = free({ x: a.x + ((b.x - a.x) * s) / n, z: a.z + ((b.z - a.z) * s) / n });
      if (clear) { next = j; break; }
    }
    out.push(line[next]!);
    i = next;
  }
  return out;
}
