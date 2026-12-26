import type { Command, Ground, World } from '@paiol/sim';
import { clamp, noise } from '../core/random';

type Line = readonly (readonly [number, number])[];
type Wild = NonNullable<Extract<Command, { do: 'clear' }>['wild']>;

/** Metres between where the player builds and the fence. */
const OUT = 1.8;

/** Goes around the ground, a little crooked, leaving the gate open on the side that looks at the largo. */
function around({ x, z, width, depth }: Ground, side: 1 | -1, gateZ: number): Pick<Clearing, 'gate' | 'fence'> {
  const [w, d] = [width / 2 + OUT, depth / 2 + OUT];
  const near = x + side * w;
  const far = x - side * w;
  const fence: Line = [
    [near, gateZ + 1.8], [near + 0.2, z + d], [x + side * w * 0.3, z + d + 0.4], [x - side * w * 0.4, z + d - 0.1], [far, z + d + 0.1],
    [far - 0.3 * side, z + d * 0.3], [far + 0.1, z - d * 0.4], [far, z - d], [x - side * w * 0.3, z - d - 0.3], [x + side * w * 0.4, z - d + 0.1], [near, z - d], [near, gateZ - 1.8],
  ];
  return { gate: { x: near, z: gateZ, turn: Math.PI / 2 }, fence };
}

/** A stretch of the woods that may open: room for a house with its field and its pasture. */
export interface Clearing extends Ground {
  readonly id: string;
  readonly name: string;
  readonly text: string;
  /** From the largo into the clearing. */
  readonly trail: Line;
  /** Where the trail comes in, for the gate. */
  readonly gate: { readonly x: number; readonly z: number; readonly turn: number };
  /** The fence, from one gate post around to the other. */
  readonly fence: Line;
  /** What already grew there. The player may move it. */
  readonly wild: Wild;
}

const tree = (piece: 'mango-tree' | 'orange-tree' | 'banana', x: number, z: number): Wild[number] => ({ piece, spot: { on: 'ground', x, z, rotation: 0 } });

export const CLEARINGS: readonly Clearing[] = [
  {
    id: 'mango', name: 'Clareira da Mangueira', text: 'Do lado do poente, com uma mangueira velha', x: -50, z: 44, width: 32, depth: 30,
    trail: [[-24, 42.5], [-29.4, 43.2], [-32.2, 43.6], [-38, 44]],
    ...around({ x: -50, z: 44, width: 32, depth: 30 }, 1, 43.6),
    wild: [tree('mango-tree', -61, 34)],
  },
  {
    id: 'orange', name: 'Clareira das Laranjeiras', text: 'Do lado do nascente, com três pés de laranja', x: 54, z: 27, width: 30, depth: 28,
    trail: [[29, 33.5], [34, 31.6], [37.2, 30.4], [43, 29]],
    ...around({ x: 54, z: 27, width: 30, depth: 28 }, -1, 30.4),
    wild: [tree('orange-tree', 65.5, 16), tree('orange-tree', 65.8, 20), tree('orange-tree', 61.8, 15.8)],
  },
  {
    id: 'banana', name: 'Clareira das Bananeiras', text: 'Atrás da casa de vocês, com um bananal', x: -58, z: -1, width: 30, depth: 30,
    trail: [[-17, 34], [-27, 27.6], [-35, 15.5], [-41.2, 10], [-48, 8]],
    ...around({ x: -58, z: -1, width: 30, depth: 30 }, 1, 10),
    wild: [tree('banana', -70, -13), tree('banana', -68.6, -13.4), tree('banana', -69.6, -11.4), tree('banana', -67.4, -12.2), tree('banana', -70.6, -9.8)],
  },
];

/** The clearings that are already open in this world. */
export const clearingsOf = (world: World): Clearing[] => CLEARINGS.filter((c) => world.more?.some((g) => g.x === c.x && g.z === c.z));

export const groundOf = ({ x, z, width, depth }: Clearing): Ground => ({ x, z, width, depth });

/** The clearing under a point of the ground, trail left out. */
export const clearingAt = (open: readonly Clearing[], x: number, z: number): Clearing | undefined =>
  open.find((c) => Math.abs(x - c.x) <= c.width / 2 + 1 && Math.abs(z - c.z) <= c.depth / 2 + 1);

export function distanceTo(line: Line, x: number, z: number): number {
  let best = 1e18;
  for (let i = 0; i < line.length - 1; i++) {
    const [ax, az] = line[i]!;
    const [bx, bz] = line[i + 1]!;
    const dx = bx - ax;
    const dz = bz - az;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1);
    // Asked millions of times as the land is painted: the root comes once, at the end.
    const awayX = x - ax - dx * t;
    const awayZ = z - az - dz * t;
    best = Math.min(best, awayX * awayX + awayZ * awayZ);
  }
  return Math.sqrt(best);
}

/** Negative inside the clearing and on its trail, positive in the woods around. */
export function clearingEdge(c: Clearing, x: number, z: number): number {
  const qx = Math.abs(x - c.x) - c.width / 2;
  const qz = Math.abs(z - c.z) - c.depth / 2;
  const box = Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0);
  // Far from it nothing else matters, and this is asked for every blade of grass.
  if (box > 60) return box;
  return Math.min(box - 4 - 3 * noise(x / 8 + 60, z / 8 + 11), distanceTo(c.trail, x, z) - 4.6);
}
