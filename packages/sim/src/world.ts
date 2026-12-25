import { compose, normalizeAngle, rectangle, toLocal, toWorld } from './geometry';
import { PIECES } from './pieces';
import type { Ground, PieceId, PieceType, PlacedPiece, Point, Pose, Size, Socket, Spot, World } from './types';

export function createWorld(
  size: { width: number; depth: number },
  house?: Pose,
  more: readonly Ground[] = [],
): World {
  const empty: World = {
    width: size.width,
    depth: size.depth,
    ...(more.length ? { more } : {}),
    nextId: 1,
    pieces: {},
  };
  if (!house) return empty;
  const { x, z, rotation } = house;
  return withPiece(empty, 'house', { on: 'ground', x, z, rotation: normalizeAngle(rotation) });
}

/** Adds without checking. Players go through `apply`. */
export function withPiece(
  world: World,
  type: PieceType,
  spot: Spot,
  outline?: readonly Point[],
): World {
  const id = `p${world.nextId}`;
  const piece: PlacedPiece = outline ? { id, type, spot, outline } : { id, type, spot };
  return { ...world, nextId: world.nextId + 1, pieces: { ...world.pieces, [id]: piece } };
}

type Sized = Pick<PlacedPiece, 'type' | 'spot' | 'size'>;

/** Local extents of a piece as it stands. */
export function sizeOf({ type, spot, size }: Sized): Size {
  const { width, depth } = size ?? PIECES[type];
  return { width: (spot.on === 'wall' ? spot.width : undefined) ?? width, depth };
}

/** The box around a piece in its own space, squared with its longest sides. */
export interface Frame extends Point, Size {
  /** Turned from the piece. Only a drawn area is ever drawn askew. */
  readonly turn: number;
}

/** The sides that can be pulled belong to this box, whatever the shape drawn inside it. */
export function frameOf(piece: Sized & Pick<PlacedPiece, 'outline'>): Frame {
  const { outline } = piece;
  if (!outline) return { x: 0, z: 0, turn: 0, ...sizeOf(piece) };
  // Four times the angle makes opposite and square sides agree.
  let [c, s] = [0, 0];
  outline.forEach((a, i) => {
    const b = outline[(i + 1) % outline.length]!;
    const length = Math.hypot(b.x - a.x, b.z - a.z);
    const angle = -4 * Math.atan2(b.z - a.z, b.x - a.x);
    c += Math.cos(angle) * length * length;
    s += Math.sin(angle) * length * length;
  });
  const turn = Math.hypot(c, s) < 1e-6 ? 0 : Math.atan2(s, c) / 4;
  const askew: Pose = { x: 0, z: 0, rotation: turn };
  const points = outline.map((p) => toLocal(askew, p));
  const [xs, zs] = [points.map((p) => p.x), points.map((p) => p.z)];
  const [left, right, back, front] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  const middle = toWorld(askew, { x: (left + right) / 2, z: (back + front) / 2 });
  return { ...middle, turn, width: right - left, depth: front - back };
}

/** How much deeper than wide a plot gets before its rows turn to run along the other side. */
const TURNS_AT = 1.15;

/** A plot turned so that it stands square in its own space, with the long side along x: beds and rows follow it. The ground it takes stays the same. */
export function squareUp(piece: PlacedPiece): PlacedPiece {
  const { spot, outline } = piece;
  if (!outline || spot.on !== 'ground' || !PIECES[piece.type].resize) return piece;
  const { x, z, turn, width, depth } = frameOf(piece);
  const rotation = turn + (depth > width * TURNS_AT ? Math.PI / 2 : 0);
  if (Math.abs(rotation) < 1e-3 && Math.hypot(x, z) < 1e-3) return piece;
  const frame = { x, z, rotation };
  return { ...piece, spot: { on: 'ground', ...toWorld(spot, frame), rotation: normalizeAngle(spot.rotation + rotation) }, outline: outline.map((p) => toLocal(frame, p)) };
}

export function socketsOf(piece: Sized): readonly Socket[] {
  return PIECES[piece.type].walls?.(sizeOf(piece)) ?? [];
}

export function socketOf(piece: Sized, id: string): Socket | undefined {
  return socketsOf(piece).find((s) => s.id === id);
}

/** Where a piece stands, following its hosts. Throws if the host or wall does not exist. */
export function poseOfPiece(world: World, piece: Sized): Pose {
  const { spot } = piece;
  if (spot.on === 'ground') return { x: spot.x, z: spot.z, rotation: spot.rotation };
  const host = world.pieces[spot.host];
  const socket = host && socketOf(host, spot.socket);
  if (!host || !socket) throw new Error(`No wall ${spot.socket} on ${spot.host}`);
  const wall: Pose = { x: socket.x, z: socket.z, rotation: socket.facing };
  const onWall: Pose = { x: spot.offset, z: sizeOf(piece).depth / 2, rotation: 0 };
  return compose(poseOfPiece(world, host), compose(wall, onWall));
}

export function poseOf(world: World, id: PieceId): Pose {
  const piece = world.pieces[id];
  if (!piece) throw new Error(`No piece ${id}`);
  return poseOfPiece(world, piece);
}

/** Ground taken by a piece, in world space. */
export function footprintOf(world: World, id: PieceId): Point[] {
  const pose = poseOf(world, id);
  const piece = world.pieces[id]!;
  const { width, depth } = sizeOf(piece);
  return (piece.outline ?? rectangle(width, depth)).map((p) => toWorld(pose, p));
}

/** The piece and everything leaning on it, directly or not. It comes first. */
export function groupOf(world: World, id: PieceId): PieceId[] {
  const group = [id];
  for (const member of group) {
    for (const piece of Object.values(world.pieces)) {
      if (piece.spot.on === 'wall' && piece.spot.host === member) group.push(piece.id);
    }
  }
  return group;
}

/** How far a piece may slide each way: flush with the wall ends, never hanging loose. */
export function slideLimit(socket: Socket, width: number): number {
  return Math.abs(socket.length - width) / 2;
}

/**
 * The free stretch of a wall closest to `wanted`, for pieces that grow along it.
 * `without` are pieces that do not count, such as the one being moved.
 */
export function freeStretch(
  world: World,
  host: PieceId,
  socket: Socket,
  shortest: number,
  wanted: number,
  without: readonly PieceId[],
): { offset: number; width: number } | null {
  const taken = Object.values(world.pieces)
    .flatMap((piece) => {
      const { id, spot } = piece;
      if (without.includes(id) || spot.on !== 'wall') return [];
      if (spot.host !== host || spot.socket !== socket.id) return [];
      const half = sizeOf(piece).width / 2;
      return [{ from: spot.offset - half, to: spot.offset + half }];
    })
    .sort((a, b) => a.from - b.from);
  const end = socket.length / 2;
  let from = -end;
  let best: { offset: number; width: number; distance: number } | null = null;
  for (const next of [...taken, { from: end, to: end }]) {
    const width = next.from - from;
    if (width >= shortest - 1e-6) {
      const distance = Math.max(from - wanted, wanted - next.from, 0);
      if (!best || distance < best.distance) {
        best = { offset: (from + next.from) / 2, width, distance };
      }
    }
    from = Math.max(from, next.to);
  }
  return best && { offset: best.offset, width: best.width };
}
