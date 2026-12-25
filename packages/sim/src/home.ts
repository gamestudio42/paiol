import { toLocal } from './geometry';
import { NEW_THINGS } from './new-pieces';
import type { Doorway, Home, PieceId, PlacedPiece, Point, Pose, RoomFinish, Side, Size, Thing, ThingType, World } from './types';
import { poseOf, sizeOf, socketsOf } from './world';

/** Where the front door stands, off the middle as in the old houses. */
export const DOOR_X = -0.2;
/** Half of what the outer walls take from the rooms, and the same for the ones inside. */
const OUTER = 0.13;
const INNER = 0.08;
export const LEAST_ROOM = 1.7;
export const MOST_THINGS = 120;
const DOOR_ROOM = 0.68;

interface ThingDefinition {
  readonly width: number;
  /** The back is -z, as in every piece. */
  readonly depth: number;
  /** `flat` lies under everything else and `hung` goes on an outer wall, above the rest. */
  readonly layer: 'floor' | 'flat' | 'hung';
  /** Looks for a wall to stand against. */
  readonly backed?: true;
  /** How many variations it has, when there is more than one. */
  readonly styles?: number;
}

export const THINGS: Readonly<Record<ThingType, ThingDefinition>> = {
  stove: { width: 1.75, depth: 0.85, layer: 'floor', backed: true },
  worktable: { width: 1.3, depth: 0.62, layer: 'floor', backed: true },
  cupboard: { width: 1.2, depth: 0.5, layer: 'floor', backed: true },
  lard: { width: 0.8, depth: 0.45, layer: 'floor', backed: true },
  jar: { width: 0.5, depth: 0.5, layer: 'floor', backed: true },
  pans: { width: 1.3, depth: 0.2, layer: 'hung', backed: true },
  sausages: { width: 1.3, depth: 0.3, layer: 'hung', backed: true },
  table: { width: 1.5, depth: 1.5, layer: 'floor' },
  chair: { width: 0.5, depth: 0.5, layer: 'floor' },
  rocker: { width: 0.65, depth: 0.9, layer: 'floor' },
  hammock: { width: 2.3, depth: 0.8, layer: 'floor' },
  oratory: { width: 0.8, depth: 0.45, layer: 'floor', backed: true },
  sewing: { width: 0.95, depth: 0.55, layer: 'floor', backed: true },
  mat: { width: 1.7, depth: 1.1, layer: 'flat' },
  bed: { width: 1.5, depth: 2, layer: 'floor', backed: true },
  cot: { width: 0.9, depth: 1.85, layer: 'floor', backed: true },
  cradle: { width: 0.95, depth: 0.6, layer: 'floor' },
  chest: { width: 1.05, depth: 0.55, layer: 'floor', backed: true },
  washstand: { width: 0.7, depth: 0.5, layer: 'floor', backed: true },
  ...NEW_THINGS,
};

/** Whether something comes in that variation. */
export const isStyle = ({ styles = 1 }: { readonly styles?: number }, style = 0): boolean => Number.isInteger(style) && style >= 0 && style < styles;

export const hasInside = (piece: Pick<PlacedPiece, 'type'>): boolean =>
  piece.type === 'house' || piece.type === 'room' || piece.type === 'outdoor-kitchen';

/** The kitchen door looks along its wall, to the side closer to the gate. */
export const kitchenSide = (pose: Pose): 1 | -1 => (Math.sin(pose.rotation) > 0.01 ? -1 : 1);

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

/** Partitions that fit, from left to right. Those that no longer do are left out. */
function wallsThatFit(piece: PlacedPiece, wanted: readonly number[]): number[] {
  const half = sizeOf(piece).width / 2;
  const walls: number[] = [];
  for (const x of [...wanted].sort((a, b) => a - b)) {
    let at = Math.max(x, (walls[walls.length - 1] ?? -half) + LEAST_ROOM);
    if (piece.type === 'house' && Math.abs(at - DOOR_X) < 0.8) {
      const left = DOOR_X - 0.8;
      at = at < DOOR_X && left >= (walls[walls.length - 1] ?? -half) + LEAST_ROOM ? left : DOOR_X + 0.8;
    }
    // Towards the right end there may be less room than asked for.
    if (at > half - LEAST_ROOM) {
      const last = half - LEAST_ROOM;
      const free = last >= (walls[walls.length - 1] ?? -half) + LEAST_ROOM && !(piece.type === 'house' && Math.abs(last - DOOR_X) < 0.8);
      if (!free) continue;
      at = last;
    }
    walls.push(at);
  }
  return walls;
}

function usualWalls(piece: PlacedPiece): number[] {
  if (piece.type !== 'house') return [];
  const { width } = sizeOf(piece);
  return [Math.max(DOOR_X + 0.85, width / 2 - clamp(width * 0.36, 2.3, 3.4))];
}

/** The partitions of a building, as positions along its width. */
export function partitionsOf(piece: PlacedPiece): readonly number[] {
  return wallsThatFit(piece, piece.home?.walls ?? usualWalls(piece));
}

/** Where the door of a partition is, along the depth. */
export const partitionDoor = (size: Size): number => size.depth / 2 - 1.1;

/** What leans on one side and opens into the building. Lengths run along the wall, seen from outside. */
export interface Contact {
  readonly id: PieceId;
  readonly side: Side;
  readonly from: number;
  readonly to: number;
  /** The way through. */
  readonly at: number;
}

/** From a position along a wall, seen from outside, to the building's own space. */
export function alongWall({ width, depth }: Size, side: Side, along: number): Point {
  if (side === 'front') return { x: along, z: depth / 2 };
  if (side === 'back') return { x: -along, z: -depth / 2 };
  return side === 'right' ? { x: width / 2, z: -along } : { x: -width / 2, z: along };
}

export function contactsOf(world: World, id: PieceId): Contact[] {
  const host = world.pieces[id]!;
  const walls = partitionsOf(host);
  return Object.values(world.pieces).flatMap((child) => {
    const { spot } = child;
    if (spot.on !== 'wall' || spot.host !== id || !hasInside(child)) return [];
    const side = spot.socket as Side;
    const length = socketsOf(host).find((s) => s.id === side)!.length;
    const half = sizeOf(child).width / 2;
    const from = Math.max(spot.offset - half, -length / 2);
    const to = Math.min(spot.offset + half, length / 2);
    const own = partitionsOf(child);
    const sign = side === 'front' ? 1 : side === 'back' ? -1 : 0;
    // The way through keeps off the partitions of both.
    const free = (at: number): boolean =>
      own.every((x) => Math.abs(at - spot.offset - x) >= DOOR_ROOM) &&
      (sign === 0 || walls.every((x) => Math.abs(at * sign - x) >= DOOR_ROOM));
    const middle = (from + to) / 2;
    let at = middle;
    for (let step = 0; step * 0.1 <= (to - from) / 2 - DOOR_ROOM; step++) {
      const found = [middle + step * 0.1, middle - step * 0.1].find(free);
      if (found !== undefined) { at = found; break; }
    }
    return [{ id: child.id, side, from, to, at }];
  });
}

/** Every way in or through, in the building's own space. `facing` points out of the building. */
export function doorwaysOf(world: World, id: PieceId): Doorway[] {
  const piece = world.pieces[id]!;
  const size = sizeOf(piece);
  const doors: Doorway[] = [];
  const facing: Record<Side, number> = { front: 0, right: Math.PI / 2, back: Math.PI, left: -Math.PI / 2 };
  if (piece.type === 'house') doors.push({ kind: 'outside', x: DOOR_X, z: size.depth / 2, facing: 0 });
  if (piece.type === 'outdoor-kitchen') {
    const side = kitchenSide(poseOf(world, id));
    doors.push({ kind: 'outside', x: (side * size.width) / 2, z: -0.55, facing: (side * Math.PI) / 2 });
  }
  for (const { spot, type } of Object.values(world.pieces)) {
    if (type !== 'porch' || spot.on !== 'wall' || spot.host !== id) continue;
    if (piece.type === 'house' && spot.socket === 'front') continue;
    const side = spot.socket as Side;
    doors.push({ kind: 'outside', ...alongWall(size, side, spot.offset), facing: facing[side] });
  }
  for (const contact of contactsOf(world, id)) {
    doors.push({ kind: 'passage', to: contact.id, ...alongWall(size, contact.side, contact.at), facing: facing[contact.side] });
  }
  const { spot } = piece;
  if (spot.on === 'wall') {
    const here = contactsOf(world, spot.host).find((c) => c.id === id);
    if (here) doors.push({ kind: 'passage', to: spot.host, x: here.at - spot.offset, z: -size.depth / 2, facing: Math.PI });
  }
  for (const x of partitionsOf(piece)) doors.push({ kind: 'inner', x, z: partitionDoor(size), facing: Math.PI / 2 });
  return doors;
}

export interface RoomSpace { readonly x0: number; readonly x1: number; readonly z0: number; readonly z1: number }

/** The free floor of each room, from left to right. */
export function roomsOf(piece: PlacedPiece): RoomSpace[] {
  const { width, depth } = sizeOf(piece);
  const walls = partitionsOf(piece);
  const z = depth / 2 - OUTER;
  return [...walls, null].map((wall, i) => ({
    x0: i ? walls[i - 1]! + INNER : -width / 2 + OUTER,
    x1: wall === null ? width / 2 - OUTER : wall - INNER,
    z0: -z,
    z1: z,
  }));
}

interface Inside { piece: PlacedPiece; size: Size; rooms: RoomSpace[]; clear: RoomSpace[]; contacts: Contact[]; back: boolean }

function insideOf(world: World, id: PieceId): Inside {
  const piece = world.pieces[id]!;
  // Nobody can walk through a door with a bed in front of it.
  const clear = doorwaysOf(world, id).map(({ x, z, facing, kind }) => {
    const across = Math.abs(Math.sin(facing)) > 0.5;
    const deep = kind === 'inner' ? 0.6 : 0.75;
    const w = across ? deep : 0.45;
    const d = across ? 0.45 : deep;
    return { x0: x - w, x1: x + w, z0: z - d, z1: z + d };
  });
  return { piece, size: sizeOf(piece), rooms: roomsOf(piece), clear, contacts: contactsOf(world, id), back: piece.spot.on === 'wall' };
}

/** The floor a thing takes. */
export function thingBox({ type, x, z, turn }: Thing): RoomSpace {
  const { width, depth } = THINGS[type];
  const [w, d] = turn % 2 ? [depth / 2, width / 2] : [width / 2, depth / 2];
  return { x0: x - w, x1: x + w, z0: z - d, z1: z + d };
}

const SLACK = 1e-4;
const meet = (a: RoomSpace, b: RoomSpace): boolean =>
  a.x0 < b.x1 - SLACK && b.x0 < a.x1 - SLACK && a.z0 < b.z1 - SLACK && b.z0 < a.z1 - SLACK;

/** The outer wall behind something hung, or null when that wall is not there for it. */
function wallBehind({ size, contacts, back }: Inside, thing: Thing): Side | null {
  const side = (['back', 'left', 'front', 'right'] as const)[thing.turn]!;
  const reach = OUTER + THINGS[thing.type].depth / 2 + 0.02;
  const near = {
    back: thing.z < -size.depth / 2 + reach,
    front: thing.z > size.depth / 2 - reach,
    left: thing.x < -size.width / 2 + reach,
    right: thing.x > size.width / 2 - reach,
  }[side];
  if (!near || (back && side === 'back')) return null;
  const along = { front: thing.x, back: -thing.x, right: -thing.z, left: thing.z }[side];
  const half = THINGS[thing.type].width / 2;
  return contacts.some((c) => c.side === side && along + half > c.from && along - half < c.to) ? null : side;
}

/** The outer wall that something hung is on. */
export const hungOn = (world: World, id: PieceId, thing: Thing): Side | null => wallBehind(insideOf(world, id), thing);

function fits(inside: Inside, thing: Thing, others: readonly Thing[]): boolean {
  const box = thingBox(thing);
  const room = inside.rooms.some((r) => box.x0 >= r.x0 - SLACK && box.x1 <= r.x1 + SLACK && box.z0 >= r.z0 - SLACK && box.z1 <= r.z1 + SLACK);
  if (!room) return false;
  const { layer } = THINGS[thing.type];
  if (layer === 'flat') return true;
  if (inside.clear.some((c) => meet(box, c))) return false;
  if (layer === 'hung' && !wallBehind(inside, thing)) return false;
  return !others.some((other) => THINGS[other.type].layer === layer && meet(box, thingBox(other)));
}

/** Turned so that its back touches the closest wall of its room. */
function againstWall(room: RoomSpace, type: ThingType, x: number, z: number): { thing: Thing; far: number } {
  const { width, depth } = THINGS[type];
  const reach = { 0: z - room.z0, 1: x - room.x0, 2: room.z1 - z, 3: room.x1 - x } as const;
  const turn = ([0, 1, 2, 3] as const).reduce((best, t) => (reach[t] < reach[best] ? t : best));
  const at = {
    0: { x, z: room.z0 + depth / 2 },
    1: { x: room.x0 + depth / 2, z },
    2: { x, z: room.z1 - depth / 2 },
    3: { x: room.x1 - depth / 2, z },
  }[turn];
  return { thing: into(room, { type, ...at, turn }), far: reach[turn] - Math.min(width, depth) / 2 };
}

function into(room: RoomSpace, thing: Thing): Thing {
  const box = thingBox(thing);
  const w = (box.x1 - box.x0) / 2;
  const d = (box.z1 - box.z0) / 2;
  const x = w * 2 > room.x1 - room.x0 ? (room.x0 + room.x1) / 2 : clamp(thing.x, room.x0 + w, room.x1 - w);
  const z = d * 2 > room.z1 - room.z0 ? (room.z0 + room.z1) / 2 : clamp(thing.z, room.z0 + d, room.z1 - d);
  return { ...thing, x, z };
}

/** The closest place where a thing fits, in its own room first. */
function closest(inside: Inside, thing: Thing, others: readonly Thing[], most = Infinity): Thing | null {
  if (fits(inside, thing, others)) return thing;
  const home = roomAt(inside.rooms, thing.x);
  const { backed } = THINGS[thing.type];
  let best: Thing | null = null;
  let least = most;
  inside.rooms.forEach((room, i) => {
    const turns = [thing.turn, 0, 1, 2, 3] as const;
    for (let x = room.x0; x <= room.x1; x += 0.15) {
      for (let z = room.z0; z <= room.z1; z += 0.15) {
        const far = Math.hypot(x - thing.x, z - thing.z) + (i === home ? 0 : 4);
        if (far >= least + 0.5) continue;
        const tries = backed ? [againstWall(room, thing.type, x, z).thing] : turns.map((turn) => into(room, { ...thing, x, z, turn }));
        for (const tried of tries) {
          const cost = Math.hypot(tried.x - thing.x, tried.z - thing.z) + (i === home ? 0 : 4) + (tried.turn === thing.turn ? 0 : 0.4);
          if (cost < least && fits(inside, tried, others)) { best = tried; least = cost; }
        }
      }
    }
  });
  return best;
}

const roomAt = (rooms: readonly RoomSpace[], x: number): number => {
  const i = rooms.findIndex((r) => x <= r.x1 + INNER);
  return i < 0 ? rooms.length - 1 : i;
};

/** Which room a point of the building is in. */
export const roomIndex = (piece: PlacedPiece, x: number): number => roomAt(roomsOf(piece), x);

const TRIMS = ['ochre', 'green', 'red', 'blue'] as const;

/** How a building is before anyone touches it: simple, furnished and ready to live in. */
function usualHome(world: World, id: PieceId): Home {
  const piece = world.pieces[id]!;
  const { width, depth } = sizeOf(piece);
  const walls = usualWalls(piece);
  const back = -depth / 2;
  if (piece.type === 'house') {
    const wall = partitionsOf(piece)[0] ?? width / 2;
    const bedroom = (wall + width / 2) / 2;
    return {
      walls,
      rooms: [{ floor: 'plank', paint: 'cream' }, { floor: 'plank', paint: 'sky' }],
      outside: { wall: 'lime', trim: 'blue' },
      things: [
        { type: 'table', x: (-width / 2 + DOOR_X) / 2 - 0.3, z: back + 1.35, turn: 0 },
        { type: 'oratory', x: wall - 0.8, z: back + 0.35, turn: 0 },
        { type: 'rocker', x: -width / 2 + 0.75, z: depth / 2 - 0.8, turn: 1 },
        { type: 'mat', x: DOOR_X, z: 0.55, turn: 0 },
        { type: 'bed', x: bedroom, z: back + 1.13, turn: 0 },
        { type: 'chest', x: width / 2 - 0.4, z: depth / 2 - 0.8, turn: 3 },
      ],
    };
  }
  if (piece.type === 'outdoor-kitchen') {
    const side = kitchenSide(poseOf(world, id));
    return {
      walls,
      rooms: [{ floor: 'brick', paint: 'cream' }],
      outside: { wall: 'ochre', trim: 'green' },
      things: [
        { type: 'stove', x: -side * 0.85, z: depth / 2 - 0.56, turn: 2 },
        { type: 'worktable', x: (-side * width) / 2 + side * 0.44, z: -0.35, turn: side > 0 ? 1 : 3 },
        { type: 'jar', x: side * 1.45, z: 1.1, turn: 2 },
        { type: 'pans', x: (-side * width) / 2 + side * 0.23, z: -0.35, turn: side > 0 ? 1 : 3 },
      ],
    };
  }
  const seed = Number(id.slice(1)) || 0;
  return {
    walls,
    rooms: [{ floor: 'plank', paint: (['rose', 'mint', 'cream', 'sky'] as const)[seed % 4]! }],
    outside: { wall: 'lime', trim: TRIMS[seed % 4]! },
    things: [
      { type: 'cot', x: -width / 2 + 0.6, z: depth / 2 - 1.06, turn: 2 },
      { type: 'washstand', x: width / 2 - 0.5, z: depth / 2 - 0.4, turn: 2 },
    ],
  };
}

const known = new WeakMap<World, Map<PieceId, Home>>();

/**
 * The inside of a building as it can be seen now. What the player chose is kept as
 * it was; if a new door or a shorter wall gets in the way, things step aside here.
 */
export function homeOf(world: World, id: PieceId): Home {
  let homes = known.get(world);
  if (!homes) known.set(world, (homes = new Map()));
  const ready = homes.get(id);
  if (ready) return ready;
  const home = tidyHome(world, id, world.pieces[id]!.home ?? usualHome(world, id));
  homes.set(id, home);
  return home;
}

function tidyHome(world: World, id: PieceId, home: Home): Home {
  const inside = insideOf(world, id);
  const things: Thing[] = [];
  for (const thing of home.things) {
    const placed = closest(inside, thing, things);
    if (placed) things.push(placed);
  }
  const last = home.rooms[home.rooms.length - 1] ?? { floor: 'plank', paint: 'cream' };
  return { ...home, walls: partitionsOf(inside.piece), rooms: inside.rooms.map((_, i) => home.rooms[i] ?? last), things };
}

export interface ThingAim { readonly thing: Thing; readonly fits: boolean }

/** Tries a thing at a point of the building. `without` is the one being carried, if it is already there. */
export function aimThing(world: World, id: PieceId, type: ThingType, at: Point & { turn: 0 | 1 | 2 | 3 }, without = -1): ThingAim {
  const inside = insideOf(world, id);
  const others = homeOf(world, id).things.filter((_, i) => i !== without);
  const room = inside.rooms[roomAt(inside.rooms, at.x)]!;
  const { backed, layer } = THINGS[type];
  let thing = into(room, { type, x: at.x, z: at.z, turn: at.turn });
  if (backed) {
    const wall = againstWall(room, type, clamp(at.x, room.x0, room.x1), clamp(at.z, room.z0, room.z1));
    if (layer === 'hung' || wall.far < 0.55) thing = wall.thing;
  }
  const placed = closest(inside, thing, others, 0.9);
  return placed ? { thing: placed, fits: true } : { thing, fits: false };
}

/** Tries a partition at `x`. `moving` is the one being carried, if it is already there. */
export function aimPartition(piece: PlacedPiece, x: number, moving = -1): { x: number; fits: boolean } {
  const half = sizeOf(piece).width / 2;
  const others = partitionsOf(piece).filter((_, i) => i !== moving);
  const free = (at: number): boolean =>
    at >= -half + LEAST_ROOM - SLACK && at <= half - LEAST_ROOM + SLACK &&
    others.every((o) => Math.abs(o - at) >= LEAST_ROOM - SLACK) &&
    !(piece.type === 'house' && Math.abs(at - DOOR_X) < 0.8 - SLACK);
  const wanted = Math.round(x * 10) / 10;
  for (let step = 0; step <= 12; step++) {
    const found = [wanted + step * 0.1, wanted - step * 0.1].find(free);
    if (found !== undefined) return { x: found, fits: true };
  }
  return { x: wanted, fits: false };
}

/** Rooms after a partition goes in or out, keeping what each side looks like. */
export function withPartitions(piece: PlacedPiece, home: Home, walls: readonly number[]): Home {
  const sorted = [...walls].sort((a, b) => a - b);
  const old = roomsOf({ ...piece, home });
  const half = sizeOf(piece).width / 2;
  const rooms: RoomFinish[] = [...sorted, half].map((to, i) => home.rooms[roomAt(old, ((i ? sorted[i - 1]! : -half) + to) / 2)]!);
  return { ...home, walls: sorted, rooms };
}

/** Keeps things where they stand when a side is pulled; those against that wall go with it. */
export function stretchHome(home: Home, old: Size, side: Side, by: number): Home {
  const sideways = side === 'left' || side === 'right';
  const sign = side === 'right' || side === 'front' ? 1 : -1;
  const drift = (-sign * by) / 2;
  const edge = (sideways ? old.width : old.depth) / 2;
  const things = home.things.map((thing): Thing => {
    const box = thingBox(thing);
    const gap = edge - (sideways ? (sign > 0 ? box.x1 : -box.x0) : sign > 0 ? box.z1 : -box.z0);
    const shift = drift + (gap < 0.3 ? sign * by : 0);
    return sideways ? { ...thing, x: thing.x + shift } : { ...thing, z: thing.z + shift };
  });
  return { ...home, things, walls: sideways ? home.walls.map((x) => x + drift) : home.walls };
}

export function isGoodHome(piece: PlacedPiece, home: Home): boolean {
  if (!hasInside(piece) || home.things.length > MOST_THINGS || home.rooms.length !== home.walls.length + 1) return false;
  return home.walls.every(Number.isFinite) && home.things.every((t) => THINGS[t.type] && Number.isFinite(t.x + t.z) && isStyle(THINGS[t.type], t.style));
}

/** The building under a point of the ground, among those of a group. */
export function buildingAt(world: World, ids: readonly PieceId[], p: Point): { id: PieceId; at: Point } | null {
  for (const id of ids) {
    const at = toLocal(poseOf(world, id), p);
    const { width, depth } = sizeOf(world.pieces[id]!);
    if (Math.abs(at.x) <= width / 2 && Math.abs(at.z) <= depth / 2) return { id, at };
  }
  return null;
}
