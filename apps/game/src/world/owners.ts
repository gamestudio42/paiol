import { poseOf } from '@paiol/sim';
import type { PieceId, PlacedPiece, Point, World } from '@paiol/sim';
import { clearingAt, clearingsOf } from './clearings';

/** Beyond this many metres from its house, a neighbour does not look after a piece. */
const REACH = 18;

const housesOf = (world: World): PlacedPiece[] => Object.values(world.pieces).filter((p) => p.type === 'house');

/** The house whose family would look after something standing here. Far from every neighbour, it is the first one's. */
export function ownerAt(world: World, at: Point): PieceId | null {
  const houses = housesOf(world);
  const first = houses[0];
  if (!first) return null;
  // A clearing is of whoever lives there, all of it and nothing else.
  const open = clearingsOf(world);
  const land = (p: Point): string | undefined => clearingAt(open, p.x, p.z)?.id;
  const here = land(at);
  let best = first.id;
  let least = Infinity;
  for (const { id } of houses) {
    const p = poseOf(world, id);
    if (land(p) !== here) continue;
    const far = Math.hypot(p.x - at.x, p.z - at.z);
    if (far < least) { least = far; best = id; }
  }
  return least > REACH && !here ? first.id : best;
}

/** What leans on a house belongs to it. */
export function ownerOf(world: World, piece: PlacedPiece): PieceId | null {
  let root = piece;
  while (root.spot.on === 'wall' && world.pieces[root.spot.host]) root = world.pieces[root.spot.host]!;
  return root.type === 'house' ? root.id : ownerAt(world, poseOf(world, root.id));
}
