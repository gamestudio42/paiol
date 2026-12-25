import { apply } from './commands';
import {
  compose,
  distanceToSegment,
  normalizeAngle,
  signedArea,
  toLocal,
  toWorld,
} from './geometry';
import { PIECES, suits } from './pieces';
import type {
  Command,
  GroundSpot,
  PieceId,
  PieceType,
  Point,
  Pose,
  Problem,
  Side,
  Size,
  Socket,
  Spot,
  WallSpot,
  World,
} from './types';
import { frameOf, freeStretch, groupOf, poseOf, poseOfPiece, sizeOf, slideLimit, socketsOf } from './world';

/** Distances in metres and angles in radians. First guesses, to be tuned by playing. */
export const MAGNET = {
  /** From the pointer to a wall, for attached pieces. */
  wallReach: 4.5,
  /** Along a wall: middle, ends and neighbours. */
  slide: 0.35,
  /** From a yard piece to the building it lines up with. */
  yardReach: 9,
  yardPull: 0.45,
  // Half a turn step, so some step always lines up with any building.
  yardAngle: Math.PI / 24,
} as const;

/** What the screen shows under the pointer, and the command that a click would send. */
export interface Aim {
  readonly command: Command;
  readonly pose: Pose;
  /** Where the leaning pieces would go along. Empty when placing. */
  readonly carried: readonly { readonly id: PieceId; readonly pose: Pose }[];
  readonly problem: Problem | null;
  /** The building that pulled the piece into line. */
  readonly alignedTo: PieceId | null;
}

export interface AimOptions {
  /** `false` while the player holds the key for free placement. Walls still hold. */
  readonly magnet?: boolean;
  readonly outline?: readonly Point[];
  /** Which variation, from 0. */
  readonly style?: number;
}

interface Candidate {
  readonly spot: Spot;
  readonly alignedTo: PieceId | null;
}

export function aimPlace(
  world: World,
  piece: PieceType,
  pointer: Pose,
  options: AimOptions = {},
): Aim {
  const { outline, style } = options;
  const toCommand = (spot: Spot): Command =>
    ({ do: 'place', piece, spot, ...(outline ? { outline } : {}), ...(style ? { style } : {}) });
  return choose(world, piece, null, pointer, options.magnet !== false, toCommand);
}

export function aimMove(
  world: World,
  id: PieceId,
  pointer: Pose,
  options: Pick<AimOptions, 'magnet'> = {},
): Aim {
  const piece = world.pieces[id];
  if (!piece) throw new Error(`No piece ${id}`);
  const toCommand = (spot: Spot): Command => ({ do: 'move', id, spot });
  return choose(world, piece.type, id, pointer, options.magnet !== false, toCommand);
}

/** Steps in which a side is pulled while the magnet is on, in metres. */
export const PULL_STEP = 0.25;

/**
 * What pulling a side by `by` metres would do. It stops at the smallest and the
 * largest size instead of refusing. Null when that side cannot be pulled.
 */
export function aimResize(
  world: World,
  id: PieceId,
  side: Side,
  by: number,
  options: Pick<AimOptions, 'magnet'> = {},
): { command: Command; size: Size; problem: Problem | null } | null {
  const piece = world.pieces[id];
  const limits = piece && PIECES[piece.type].resize;
  if (!limits || (piece.spot.on === 'wall' && side === 'back')) return null;
  const old = frameOf(piece);
  const along = side === 'left' || side === 'right' ? 'width' : 'depth';
  const step = options.magnet === false ? 0.01 : PULL_STEP;
  const wanted = old[along] + Math.round(by / step) * step;
  const pulled = Math.min(Math.max(old[along], limits.max[along]), Math.max(Math.min(old[along], limits.min[along]), wanted));
  const command: Command = { do: 'resize', id, side, by: pulled - old[along] };
  const result = apply(world, command);
  return {
    command,
    size: { width: old.width, depth: old.depth, [along]: pulled },
    problem: result.ok ? null : result.problem,
  };
}

/** Sides of a piece that the player can pull. */
export function pullableSides(world: World, id: PieceId): readonly Side[] {
  const piece = world.pieces[id];
  const limits = piece && PIECES[piece.type].resize;
  if (!limits) return [];
  const { min, max } = limits;
  const sides: readonly Side[] = piece.spot.on === 'wall' ? ['front', 'right', 'left'] : ['front', 'right', 'back', 'left'];
  return sides.filter((side) => (side === 'front' || side === 'back' ? max.depth > min.depth : max.width > min.width));
}

/** Turns a drawn line, such as a fence, into what `place` expects: up one side and back the other. */
export function drawLine(points: readonly Point[], width = 0.3): { spot: GroundSpot; outline: Point[] } {
  const near: Point[] = [];
  const far: Point[] = [];
  points.forEach((p, i) => {
    const before = points[i - 1] ?? p;
    const after = points[i + 1] ?? p;
    const direction = (a: Point, b: Point): Point => {
      const length = Math.hypot(b.x - a.x, b.z - a.z) || 1;
      return { x: (b.x - a.x) / length, z: (b.z - a.z) / length };
    };
    const u = direction(before === p ? p : before, before === p ? after : p);
    const v = direction(after === p ? before : p, after === p ? p : after);
    const middle = { x: u.x + v.x, z: u.z + v.z };
    const length = Math.hypot(middle.x, middle.z) || 1;
    const n = { x: -middle.z / length, z: middle.x / length };
    // Corners reach a little further, up to a limit on sharp ones.
    const reach = width / 2 / Math.max(0.5, Math.abs(n.x * -u.z + n.z * u.x));
    near.push({ x: p.x + n.x * reach, z: p.z + n.z * reach });
    far.unshift({ x: p.x - n.x * reach, z: p.z - n.z * reach });
  });
  return drawArea([...near, ...far]);
}

/** Turns points drawn on the ground into what `place` expects for an area. */
export function drawArea(points: readonly Point[]): {
  spot: GroundSpot;
  outline: Point[];
} {
  const ring = signedArea(points) < 0 ? [...points].reverse() : points;
  const xs = ring.map((p) => p.x);
  const zs = ring.map((p) => p.z);
  const x = (Math.min(...xs) + Math.max(...xs)) / 2;
  const z = (Math.min(...zs) + Math.max(...zs)) / 2;
  return {
    spot: { on: 'ground', x, z, rotation: 0 },
    outline: ring.map((p) => ({ x: p.x - x, z: p.z - z })),
  };
}

/** Takes the first candidate that works. If none does, shows the last one with its problem. */
function choose(
  world: World,
  type: PieceType,
  moving: PieceId | null,
  pointer: Pose,
  magnet: boolean,
  toCommand: (spot: Spot) => Command,
): Aim {
  const group = moving === null ? [] : groupOf(world, moving);
  const size: Size = moving === null ? PIECES[type] : sizeOf(world.pieces[moving]!);
  const free: Candidate = {
    spot: {
      on: 'ground',
      x: pointer.x,
      z: pointer.z,
      rotation: normalizeAngle(pointer.rotation),
    },
    alignedTo: null,
  };
  let candidates: Candidate[] = [free];
  if (PIECES[type].kind === 'attached') {
    const leaning = wallCandidates(world, type, size, group, pointer, magnet);
    if (leaning.length > 0) candidates = leaning;
  } else if (magnet && PIECES[type].kind === 'yard') {
    const lined = yardCandidate(world, size, group, pointer);
    if (lined) candidates = [lined, free];
  }

  let shown = candidates[candidates.length - 1]!;
  let problem: Problem | null = null;
  for (const candidate of candidates) {
    const result = apply(world, toCommand(candidate.spot));
    if (result.ok) {
      shown = candidate;
      problem = null;
      break;
    }
    problem = result.problem;
  }

  const pose = poseOfPiece(world, { type, size, spot: shown.spot });
  const carried = group.slice(1).map((id) => {
    const before = poseOf(world, moving!);
    const now = poseOf(world, id);
    const relative = { ...toLocal(before, now), rotation: now.rotation - before.rotation };
    return { id, pose: compose(pose, relative) };
  });
  return { command: toCommand(shown.spot), pose, carried, problem, alignedTo: shown.alignedTo };
}

/** Spots on the nearest wall, best first; the plain one closes the list. */
function wallCandidates(
  world: World,
  type: PieceType,
  size: Size,
  group: readonly PieceId[],
  pointer: Pose,
  magnet: boolean,
): Candidate[] {
  let nearest: { host: PieceId; socket: Socket; wall: Pose; distance: number } | null = null;
  for (const host of Object.values(world.pieces)) {
    if (group.includes(host.id)) continue;
    for (const socket of socketsOf(host)) {
      if (!suits(type, socket)) continue;
      const wall = compose(poseOf(world, host.id), {
        x: socket.x,
        z: socket.z,
        rotation: socket.facing,
      });
      const distance = distanceToSegment(
        pointer,
        toWorld(wall, { x: -socket.length / 2, z: 0 }),
        toWorld(wall, { x: socket.length / 2, z: 0 }),
      );
      if (distance <= MAGNET.wallReach && (!nearest || distance < nearest.distance)) {
        nearest = { host: host.id, socket, wall, distance };
      }
    }
  }
  if (!nearest) return [];

  const { host, socket, wall } = nearest;
  const shortest = PIECES[type].stretchesFrom;
  if (shortest) {
    const along = toLocal(wall, pointer).x;
    const free = freeStretch(world, host, socket, shortest, along, group);
    const place = free ?? { offset: 0, width: Math.max(shortest, socket.length) };
    return [{ spot: { on: 'wall', host, socket: socket.id, ...place }, alignedTo: host }];
  }
  const limit = slideLimit(socket, size.width);
  const wanted = Math.min(limit, Math.max(-limit, toLocal(wall, pointer).x));
  const besideNeighbours = Object.values(world.pieces).flatMap((other) => {
    const { id, spot } = other;
    if (group.includes(id) || spot.on !== 'wall') return [];
    if (spot.host !== host || spot.socket !== socket.id) return [];
    const gap = (sizeOf(other).width + size.width) / 2;
    return [spot.offset - gap, spot.offset + gap];
  });
  const byDistance = (a: number, b: number): number => Math.abs(a - wanted) - Math.abs(b - wanted);
  const marks = [0, -limit, limit, ...besideNeighbours]
    .filter((offset) => Math.abs(offset) <= limit)
    .sort(byDistance);
  const pulled = magnet ? marks.filter((m) => Math.abs(m - wanted) <= MAGNET.slide) : [];
  // With the wanted place taken, slide to the closest mark that is still free.
  const offsets = [...pulled, wanted, ...marks, wanted];
  return offsets.map((offset) => {
    const spot: WallSpot = { on: 'wall', host, socket: socket.id, offset };
    return { spot, alignedTo: host };
  });
}

/** Lines a loose building up with the closest one: same direction, then edges and middles. */
function yardCandidate(
  world: World,
  mine: Size,
  group: readonly PieceId[],
  pointer: Pose,
): Candidate | null {
  let nearest: { id: PieceId; pose: Pose; distance: number } | null = null;
  for (const { id, type: other } of Object.values(world.pieces)) {
    const { kind } = PIECES[other];
    if (group.includes(id) || kind === 'area' || kind === 'charm') continue;
    const pose = poseOf(world, id);
    const distance = Math.hypot(pose.x - pointer.x, pose.z - pointer.z);
    if (distance <= MAGNET.yardReach && (!nearest || distance < nearest.distance)) {
      nearest = { id, pose, distance };
    }
  }
  if (!nearest) return null;

  const { id, pose } = nearest;
  const relative = normalizeAngle(pointer.rotation - pose.rotation);
  const quarters = Math.round(relative / (Math.PI / 2));
  const rotation = quarters * (Math.PI / 2);
  if (Math.abs(relative - rotation) > MAGNET.yardAngle + 1e-6) return null;

  const theirs = sizeOf(world.pieces[id]!);
  const sideways = quarters % 2 !== 0;
  const at = toLocal(pose, pointer);
  const local: Pose = {
    x: pull(at.x, theirs.width, sideways ? mine.depth : mine.width),
    z: pull(at.z, theirs.depth, sideways ? mine.width : mine.depth),
    rotation,
  };
  return { spot: { on: 'ground', ...compose(pose, local) }, alignedTo: id };
}

/** Middles together, edges flush, or side by side. */
function pull(value: number, theirSize: number, mySize: number): number {
  const flush = (theirSize - mySize) / 2;
  const beside = (theirSize + mySize) / 2;
  let best = value;
  let bestDistance: number = MAGNET.yardPull;
  for (const mark of [0, flush, -flush, beside, -beside]) {
    const distance = Math.abs(mark - value);
    if (distance < bestDistance) {
      best = mark;
      bestDistance = distance;
    }
  }
  return best;
}
