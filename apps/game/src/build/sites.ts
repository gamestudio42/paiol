import { apply, createWorld, PIECES } from '@paiol/sim';
import type { Command, World } from '@paiol/sim';
import { LARGO, YARD } from '../world/land';

/** A clearing with nothing but the house. */
export const emptySite = (): World => createWorld(YARD, { x: -4, z: -4, rotation: 0.1 }, [LARGO]);

const HOUSE = 'p1';
const rectangle = (w: number, d: number) => [{ x: -w / 2, z: -d / 2 }, { x: w / 2, z: -d / 2 }, { x: w / 2, z: d / 2 }, { x: -w / 2, z: d / 2 }];

/** The corner of the first milestone, made of pieces. */
const CORNER: readonly Command[] = [
  { do: 'place', piece: 'porch', spot: { on: 'wall', host: HOUSE, socket: 'front', offset: 0, width: PIECES.house.width } },
  { do: 'place', piece: 'outdoor-kitchen', spot: { on: 'wall', host: HOUSE, socket: 'right', offset: 0.35 } },
  { do: 'place', piece: 'paiol', spot: { on: 'ground', x: 10.3, z: 0.6, rotation: -0.62 } },
  { do: 'place', piece: 'coop', spot: { on: 'ground', x: -10.3, z: 12.6, rotation: 0.55 } },
  { do: 'place', piece: 'garden', spot: { on: 'ground', x: 10.2, z: 12.8, rotation: 0 }, outline: rectangle(8.4, 7.2) },
  { do: 'place', piece: 'mango-tree', spot: { on: 'ground', x: -14, z: 3.2, rotation: 0 } },
  { do: 'place', piece: 'bench', spot: { on: 'ground', x: -13.6, z: 1.7, rotation: 0.15 } },
  { do: 'place', piece: 'well', spot: { on: 'ground', x: 4.4, z: 5.9, rotation: 0.5 } },
  { do: 'place', piece: 'oven', spot: { on: 'ground', x: 5.4, z: 1, rotation: 0.35 } },
  { do: 'place', piece: 'clothesline', spot: { on: 'ground', x: 5.9, z: -9, rotation: -0.25 } },
  { do: 'place', piece: 'field', spot: { on: 'ground', x: -12.2, z: -12.4, rotation: 0 }, outline: rectangle(9.6, 8) },
  { do: 'place', piece: 'cart', spot: { on: 'ground', x: 15.6, z: 5, rotation: 0.35 } },
];

export function readyCorner(): World {
  return CORNER.reduce((world, command) => {
    const result = apply(world, command);
    if (!result.ok && import.meta.env.DEV) console.error('The ready corner does not fit', command, result.problem);
    return result.ok ? result.world : world;
  }, emptySite());
}

/** What the largo already has when the first family comes. The player may move or remove it. */
const COMMONS: readonly Command[] = [
  { do: 'place', piece: 'big-tree', spot: { on: 'ground', x: 14.5, z: 38, rotation: -0.5 } },
  { do: 'place', piece: 'spout', spot: { on: 'ground', x: 20.5, z: 41, rotation: -0.6 } },
  { do: 'place', piece: 'wayside-cross', spot: { on: 'ground', x: -7, z: 38, rotation: 0.35 } },
];
export const withCommons = (world: World): World => COMMONS.reduce((now, command) => { const done = apply(now, command); return done.ok ? done.world : now; }, world);
