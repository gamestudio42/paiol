import { isSimple, normalizeAngle, polygonsOverlap, rectangle, signedArea, toLocal, toWorld } from './geometry';
import { hasInside, homeOf, isGoodHome, isStyle, stretchHome } from './home';
import { PIECES, suits } from './pieces';
import type {
  Command,
  Outside,
  PieceId,
  PieceType,
  PlacedPiece,
  Point,
  Problem,
  ProblemCode,
  Side,
  Spot,
  World,
} from './types';
import {
  footprintOf,
  frameOf,
  freeStretch,
  groupOf,
  slideLimit,
  sizeOf,
  socketOf,
  socketsOf,
  squareUp,
  withPiece,
} from './world';

export type Result =
  | { readonly ok: true; readonly world: World }
  | { readonly ok: false; readonly problem: Problem };

/** One press of the turn key for a piece on the ground. */
export const TURN_STEP = Math.PI / 12;

export const OUTLINE = { minArea: 2, minLine: 0.3, maxArea: 400, maxPoints: 64, minSide: 0.05 } as const;

const SLACK = 1e-6;

/** How much longer than its wall an attached piece may be, both ends together. */
const HANG = 0.4;

const fail = (code: ProblemCode): Result => ({ ok: false, problem: { code } });

/** Applies a command, or explains why not. Never changes the given world. */
export function apply(world: World, command: Command): Result {
  if (command.do === 'place') return place(world, command.piece, command.spot, command.outline, command.outside, command.style);
  if (command.do === 'furnish') return furnish(world, command.homes);
  if (command.do === 'clear') return clear(world, command);
  if (!world.pieces[command.id]) return fail('unknown');
  switch (command.do) {
    case 'move':
      return move(world, command.id, command.spot);
    case 'resize':
      return resize(world, command.id, command.side, command.by);
    case 'turn':
      return turn(world, command.id, command.angle);
    case 'restyle':
      return restyle(world, command.id, command.style);
    case 'remove':
      return remove(world, command.id);
  }
}

function clear(world: World, { ground, wild = [] }: Extract<Command, { do: 'clear' }>): Result {
  const more = world.more ?? [];
  const { x, z, width, depth } = ground;
  const good = [x, z, width, depth].every(Number.isFinite) && width > 0 && depth > 0;
  if (!good || more.some((g) => g.x === x && g.z === z)) return fail('unknown');
  let next: World = { ...world, more: [...more, { x, z, width, depth }] };
  for (const { piece, spot } of wild) {
    const placed = place(next, piece, spot, undefined, undefined);
    if (placed.ok) next = placed.world;
  }
  return { ok: true, world: next };
}

function furnish(world: World, homes: Extract<Command, { do: 'furnish' }>['homes']): Result {
  const pieces: Record<PieceId, PlacedPiece> = { ...world.pieces };
  for (const { id, home } of homes) {
    const piece = pieces[id];
    if (!piece || !isGoodHome(piece, home)) return fail('unknown');
    pieces[id] = { ...piece, home };
  }
  return { ok: true, world: { ...world, pieces } };
}

function place(
  world: World,
  type: PieceType,
  spot: Spot,
  outline: readonly Point[] | undefined,
  outside: Outside | undefined,
  style = 0,
): Result {
  if (!PIECES[type] || !isStyle(PIECES[type], style)) return fail('unknown');
  if (outline && (PIECES[type].kind !== 'area' || !isGoodOutline(outline, PIECES[type].line))) {
    return fail('bad-outline');
  }
  const wrong = spotProblem(world, { type, spot });
  if (wrong) return fail(wrong);
  const id = `p${world.nextId}`;
  let next = withPiece(world, type, tidy(spot), outline);
  if (outside && hasInside({ type })) {
    const home = { ...homeOf(next, id), outside };
    next = { ...next, pieces: { ...next.pieces, [id]: { ...next.pieces[id]!, home } } };
  }
  next = { ...next, pieces: { ...next.pieces, [id]: squareUp(next.pieces[id]!) } };
  if (style) next = { ...next, pieces: { ...next.pieces, [id]: { ...next.pieces[id]!, style } } };
  return settle(next, [id]);
}

function restyle(world: World, id: PieceId, style: number): Result {
  const { style: old = 0, ...piece } = world.pieces[id]!;
  if (!isStyle(PIECES[piece.type], style)) return fail('unknown');
  if (style === old) return { ok: true, world };
  return { ok: true, world: { ...world, pieces: { ...world.pieces, [id]: style ? { ...piece, style } : piece } } };
}

function move(world: World, id: PieceId, spot: Spot): Result {
  const piece = world.pieces[id]!;
  const group = groupOf(world, id);
  if (spot.on === 'wall' && group.includes(spot.host)) return fail('own-wall');
  const wrong = spotProblem(world, { ...piece, spot });
  if (wrong) return fail(wrong);
  const next = tidy(spot);
  if (sameSpot(piece.spot, next)) return { ok: true, world };
  const pieces = { ...world.pieces, [id]: { ...piece, spot: next } };
  return settle({ ...world, pieces }, group);
}

/** On the ground a piece spins in place. On a wall it walks to the next wall where it fits. */
function turn(world: World, id: PieceId, angle: number): Result {
  if (!angle) return { ok: true, world };
  const piece = world.pieces[id]!;
  const { type, spot } = piece;
  if (spot.on === 'ground') {
    return move(world, id, { ...spot, rotation: spot.rotation + angle });
  }
  const sockets = socketsOf(world.pieces[spot.host]!);
  const start = sockets.findIndex((s) => s.id === spot.socket);
  for (let step = 1; step < sockets.length; step++) {
    const index = (start + Math.sign(angle) * step + sockets.length) % sockets.length;
    const socket = sockets[index]!;
    const shortest = PIECES[type].stretchesFrom;
    const limit = slideLimit(socket, sizeOf(piece).width);
    const place = shortest
      ? freeStretch(world, spot.host, socket, shortest, spot.offset, [id])
      : { offset: Math.min(limit, Math.max(-limit, spot.offset)) };
    if (!place) continue;
    const result = move(world, id, { on: 'wall', host: spot.host, socket: socket.id, ...place });
    if (result.ok) return result;
  }
  return fail('no-other-wall');
}

/**
 * Pulls one side of a piece. What leans on it stays in place where it can, slides
 * where the wall got shorter, and porches grow or shrink with the wall.
 */
function resize(world: World, id: PieceId, side: Side, by: number): Result {
  const piece = world.pieces[id]!;
  const limits = PIECES[piece.type].resize;
  const { spot } = piece;
  const sideways = side === 'right' || side === 'left';
  if (!limits || !Number.isFinite(by) || (spot.on === 'wall' && side === 'back')) {
    return fail('bad-size');
  }
  if (!by) return { ok: true, world };
  if (PIECES[piece.type].kind === 'area') return stretchArea(world, piece, side, by);
  const old = sizeOf(piece);
  const size = sideways
    ? { width: old.width + by, depth: old.depth }
    : { width: old.width, depth: old.depth + by };
  const { min, max } = limits;
  const fits =
    size.width >= min.width - SLACK &&
    size.depth >= min.depth - SLACK &&
    size.width <= max.width + SLACK &&
    size.depth <= max.depth + SLACK;
  if (!fits) return fail('bad-size');

  // The middle moves half as much, so the opposite side stays.
  const half = (side === 'right' || side === 'front' ? by : -by) / 2;
  let next: Spot;
  if (spot.on === 'ground') {
    const middle = toWorld(spot, sideways ? { x: half, z: 0 } : { x: 0, z: half });
    next = { ...spot, ...middle };
  } else {
    next = sideways ? { ...spot, offset: spot.offset + half } : spot;
  }
  const resized: PlacedPiece = { ...piece, size, spot: next, ...(piece.home ? { home: stretchHome(piece.home, old, side, by) } : {}) };
  const wrong = spotProblem(world, resized);
  if (wrong) return fail(wrong);
  const pieces: Record<PieceId, PlacedPiece> = { ...world.pieces, [id]: resized };

  // Offsets count from the middle of each wall, seen from outside.
  const porches: PieceId[] = [];
  for (const child of Object.values(world.pieces)) {
    if (child.spot.on !== 'wall') continue;
    const stretches = PIECES[child.type].stretchesFrom !== undefined;
    if (spot.on === 'wall' && child.id !== id && stretches && child.spot.host === spot.host) {
      if (child.spot.socket === spot.socket) porches.push(child.id);
    }
    if (child.spot.host !== id) continue;
    const socket = socketOf(resized, child.spot.socket)!;
    const drift = { front: -half, back: half, right: half, left: -half }[socket.id as Side];
    const runsAlong = (socket.id === 'front' || socket.id === 'back') === sideways;
    const offset = child.spot.offset + (runsAlong ? drift : 0);
    const limit = slideLimit(socket, sizeOf(child).width);
    const kept = Math.min(limit, Math.max(-limit, offset));
    if (stretches) porches.push(child.id);
    else if (sizeOf(child).width > socket.length + HANG) return fail('bad-size');
    pieces[child.id] = { ...child, spot: { ...child.spot, offset: stretches ? offset : kept } };
  }
  let after: World = { ...world, pieces };
  for (const porch of porches) {
    const { type, spot: at } = after.pieces[porch]!;
    if (at.on !== 'wall') continue;
    const wall = socketOf(after.pieces[at.host]!, at.socket)!;
    const shortest = PIECES[type].stretchesFrom!;
    const free = freeStretch(after, at.host, wall, shortest, at.offset, [porch]);
    if (!free) return fail('bad-size');
    const refitted = { ...after.pieces[porch]!, spot: { ...at, ...free } };
    after = { ...after, pieces: { ...after.pieces, [porch]: refitted } };
  }
  const touched = [...new Set([...groupOf(after, id), ...porches])];
  return settle(after, touched, true);
}

/** Pulls a side of a drawn area: the whole shape stretches with it, and the opposite side stays. */
function stretchArea(world: World, piece: PlacedPiece, side: Side, by: number): Result {
  const { spot } = piece;
  if (spot.on !== 'ground') return fail('needs-ground');
  const { x, z, turn, width, depth } = frameOf(piece);
  const along = side === 'left' || side === 'right' ? 'width' : 'depth';
  const { min, max } = PIECES[piece.type].resize!;
  const old = along === 'width' ? width : depth;
  const now = old + by;
  if (now < Math.min(old, min[along]) - SLACK || now > Math.max(old, max[along]) + SLACK) return fail('bad-size');
  const frame = { x, z, rotation: turn };
  const outward = side === 'right' || side === 'front' ? 1 : -1;
  const pull = (v: number): number => outward * ((outward * v + old / 2) * (now / old) - old / 2);
  const shape = (piece.outline ?? rectangle(width, depth)).map((p) => {
    const at = toLocal(frame, p);
    return toWorld(frame, along === 'width' ? { x: pull(at.x), z: at.z } : { x: at.x, z: pull(at.z) });
  });
  if (!isGoodOutline(shape)) return fail('bad-size');
  const next = squareUp({ ...piece, outline: shape });
  return settle({ ...world, pieces: { ...world.pieces, [piece.id]: next } }, [piece.id]);
}

/** Takes down the piece with everything leaning on it. */
function remove(world: World, id: PieceId): Result {
  const group = groupOf(world, id);
  if (group.some((member) => PIECES[world.pieces[member]!.type].permanent)) {
    return fail('permanent');
  }
  const pieces = Object.fromEntries(
    Object.entries(world.pieces).filter(([key]) => !group.includes(key)),
  );
  return { ok: true, world: { ...world, pieces } };
}

function tidy(spot: Spot): Spot {
  if (spot.on === 'wall') {
    const { host, socket, offset, width } = spot;
    return { on: 'wall', host, socket, offset, ...(width === undefined ? {} : { width }) };
  }
  return { on: 'ground', x: spot.x, z: spot.z, rotation: normalizeAngle(spot.rotation) };
}

function sameSpot(a: Spot, b: Spot): boolean {
  if (a.on === 'ground' && b.on === 'ground') {
    return a.x === b.x && a.z === b.z && a.rotation === b.rotation;
  }
  if (a.on === 'wall' && b.on === 'wall') {
    return (
      a.host === b.host &&
      a.socket === b.socket &&
      a.offset === b.offset &&
      a.width === b.width
    );
  }
  return false;
}

/** Problems of the joint itself, before looking at the neighbours. */
function spotProblem(
  world: World,
  piece: Pick<PlacedPiece, 'type' | 'spot' | 'size'>,
): ProblemCode | null {
  const { type, spot } = piece;
  const definition = PIECES[type];
  if (spot.on === 'ground') return definition.kind === 'attached' ? 'needs-wall' : null;
  if (definition.kind !== 'attached') return 'needs-ground';
  const host = world.pieces[spot.host];
  const socket = host && socketOf(host, spot.socket);
  if (!socket) return 'unknown';
  if (!suits(type, socket)) return socket.door ? 'blocks-door' : 'off-wall';
  if (spot.width !== undefined) {
    const shortest = definition.stretchesFrom;
    if (!shortest || spot.width < shortest - SLACK || spot.width > socket.length + SLACK) {
      return 'off-wall';
    }
  }
  const { width } = sizeOf(piece);
  // A wall that is too short would leave the back of the piece in the air.
  if (width > socket.length + HANG) return 'off-wall';
  const limit = slideLimit(socket, width);
  return Math.abs(spot.offset) <= limit + SLACK ? null : 'off-wall';
}

function isGoodOutline(outline: readonly Point[], line = false): boolean {
  if (outline.length < 3 || outline.length > OUTLINE.maxPoints) return false;
  const longEnough = outline.every((a, i) => {
    const b = outline[(i + 1) % outline.length]!;
    return Math.hypot(b.x - a.x, b.z - a.z) >= OUTLINE.minSide;
  });
  const area = Math.abs(signedArea(outline));
  return longEnough && area >= (line ? OUTLINE.minLine : OUTLINE.minArea) && area <= OUTLINE.maxArea && isSimple(outline);
}

/** Checks the pieces that changed place against the terrain and everyone else. */
function settle(world: World, group: readonly PieceId[], amongThemselves = false): Result {
  const footprints = group.map((id) => footprintOf(world, id));
  const grounds = [{ x: 0, z: 0, width: world.width, depth: world.depth }, ...(world.more ?? [])];
  const inside = footprints.every((footprint) =>
    grounds.some((ground) =>
      footprint.every(
        (p) =>
          Math.abs(p.x - ground.x) <= ground.width / 2 + SLACK &&
          Math.abs(p.z - ground.z) <= ground.depth / 2 + SLACK,
      ),
    ),
  );
  if (!inside) return fail('outside');
  const blockedBy = Object.keys(world.pieces).filter((id) => {
    if (group.includes(id) && !amongThemselves) return false;
    const other = footprintOf(world, id);
    return footprints.some((footprint, i) => group[i] !== id && polygonsOverlap(footprint, other));
  });
  if (blockedBy.length > 0) return { ok: false, problem: { code: 'blocked', blockedBy } };
  return { ok: true, world };
}
