import { footprintOf } from '@paiol/sim';
import type { PieceId, Point, World } from '@paiol/sim';
import { isNewLine, isPath } from '../../year/stores';
import { FENCE } from '../boundary';
import { clearingsOf, distanceTo } from '../clearings';
import { woodsEdge } from '../land';
import { streamAway } from '../stream';
import { outlineDistance } from '../wear';

const STEP = 0.25;
/** The thickest thing that can be jumped over. */
const THICK = 3.2;
/** Half of the width of the water that they fly over. */
const WATER = 1.15;
/** They come from this deep in the woods, and from no farther than this. */
const DEEP = 3.5;
const FARTHEST = 52;

export type Block = 'free' | 'low' | 'shut';

/** What is in the way at each point of the ground: nothing, something to jump over, or something to go around, `room` metres away from it. */
export function blocks(world: World, room: number, except?: PieceId): (x: number, z: number) => Block {
  const shut: Point[][] = [];
  const low: Point[][] = [];
  const lines: (readonly (readonly [number, number])[])[] = [FENCE, ...clearingsOf(world).map((c) => c.fence)];
  for (const [id, { type }] of Object.entries(world.pieces)) {
    if (isPath(type) || id === except) continue;
    const area = footprintOf(world, id);
    if (type === 'pasture') lines.push([...area, area[0]!].map(({ x, z }) => [x, z] as const));
    else if (type === 'fence' || isNewLine(type)) low.push(area);
    else shut.push(area);
  }
  return (x, z) => {
    if (shut.some((area) => outlineDistance(area, x, z) < room)) return 'shut';
    return streamAway(x, z) < WATER || lines.some((line) => distanceTo(line, x, z) < 0.35) || low.some((area) => outlineDistance(area, x, z) < 0.35) ? 'low' : 'free';
  };
}

export interface Way {
  readonly points: readonly [from: Point, to: Point];
  /** Where each jump starts and ends, in metres from the start. */
  readonly flights: readonly (readonly [number, number])[];
  readonly long: number;
}

/** Straight from a point of the clearing into the woods, when nothing big is in the way. */
export function escape(from: Point, turn: number, at: (x: number, z: number) => Block): Way | null {
  const [dx, dz] = [Math.sin(turn), Math.cos(turn)];
  const flights: (readonly [number, number])[] = [];
  let start = -1;
  for (let d = 0; d < FARTHEST; d += STEP) {
    const [x, z] = [from.x + dx * d, from.z + dz * d];
    const block = at(x, z);
    if (block === 'shut') return null;
    if (block === 'low' && start < 0) start = d;
    if (block !== 'low' && start >= 0) {
      if (d - start > THICK) return null;
      const flight = [start - 1, d + 1] as const;
      // No room to land between two of them, or to take off.
      if (flight[0] < 0.6 || (flights.length && flight[0] < flights.at(-1)![1] + 0.5)) return null;
      flights.push(flight);
      start = -1;
    }
    if (woodsEdge(x, z) > DEEP) return start >= 0 ? null : { points: [from, { x, z }], flights, long: d };
  }
  return null;
}
