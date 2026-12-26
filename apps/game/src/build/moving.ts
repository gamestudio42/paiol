import { apply, footprintOf, poseOf } from '@paiol/sim';
import type { GroundSpot, PieceId, World } from '@paiol/sim';
import { LARGO } from '../world/land';
import { isWater } from '../world/stream';

/**
 * Whether a village from before the stream opens on the new land, with its largo moved past the water.
 * With `false` such a game is only set aside. This file and its two uses in `session.ts` are all there is of it.
 */
export const MOVES_OLD_VILLAGES: boolean = true;

const NORTH = LARGO.z - LARGO.depth / 2;
/** Metres between the places tried for what no longer fits, and how many turns around it. */
const STEP = 1.5;
const TURNS = 40;

const isDry = (world: World, id: PieceId): boolean => footprintOf(world, id).every(({ x, z }) => !isWater(x, z));

/** The same village on the land of now. Null when it is not from an older one. Every piece keeps its id, because the year remembers them. */
export function moveVillage(old: World): World | null {
  const largo = old.more?.[0];
  if (!largo) return null;
  const by = NORTH - (largo.z - largo.depth / 2);
  if (!by) return null;
  const inLargo = ({ x, z }: GroundSpot): boolean => Math.abs(x - largo.x) <= largo.width / 2 + 1 && Math.abs(z - largo.z) <= largo.depth / 2 + 1;
  const pieces = Object.fromEntries(Object.entries(old.pieces).map(([id, piece]) => {
    const { spot } = piece;
    return [id, spot.on === 'ground' && inLargo(spot) ? { ...piece, spot: { ...spot, z: spot.z + by } } : piece];
  }));
  let world: World = { ...old, pieces, more: [LARGO, ...old.more!.slice(1)] };
  // What leans on a wall goes along with it.
  for (const [id, { spot }] of Object.entries(world.pieces)) if (spot.on === 'ground') world = settle(world, id, spot);
  return world;
}

/** The piece where it is or, when that is no longer possible, in the closest free place. */
function settle(world: World, id: PieceId, spot: GroundSpot): World {
  // Taken from far away: a move to where a piece already stands is not looked at by the rules.
  const lifted: World = { ...world, pieces: { ...world.pieces, [id]: { ...world.pieces[id]!, spot: { ...spot, x: spot.x + 1000 } } } };
  const at = (x: number, z: number): World | null => {
    const done = apply(lifted, { do: 'move', id, spot: { ...spot, x, z } });
    return done.ok && isDry(done.world, id) ? done.world : null;
  };
  const same = at(spot.x, spot.z);
  if (same) return same;
  const { x, z } = poseOf(world, id);
  for (let ring = 1; ring <= TURNS; ring++) {
    const many = ring * 6;
    for (let k = 0; k < many; k++) {
      const a = (k / many) * Math.PI * 2;
      const there = at(x + Math.cos(a) * ring * STEP, z + Math.sin(a) * ring * STEP);
      if (there) return there;
    }
  }
  // Better a little crowded than gone.
  return world;
}
