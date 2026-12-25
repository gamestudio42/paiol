import { CORN, DARK_WOOD, FLOUR, OLD_WOOD, STONE, STRAW, WATER, WOOD } from './colors';
import { basket, bowl, disc, mortar, sack, sieve } from './props';
import type { Brush, FoodPiece } from './types';

export const AXLE = { x: 0.25, y: 0.98 } as const;
export const SPOON = -2.05;
const PESTLE = 1.45;
const FLUME = 1.42;
/** How far the water falls into the spoon at rest. */
export const FALL = 0.38;

function still(b: Brush): void {
  // The spring: water held by stones, then a split trunk that brings it to the spoon.
  const spring = { x: SPOON, z: -1.35 };
  for (let ring = 0; ring < 5; ring++) {
    const r = 0.74 - ring * 0.035;
    for (let i = 0; i < 11; i++) {
      const a = ((i + (ring % 2) * 0.5) / 11) * Math.PI * 2;
      b.ball(0.2 + b.rng() * 0.06, STONE[(i + ring) % 3]!, spring.x + Math.cos(a) * r, 0.1 + ring * 0.29, spring.z + Math.sin(a) * r * 0.9, [1.15, 0.85, 1], 0);
    }
  }
  disc(b, 0.62, 0.1, WATER, spring.x, FLUME + 0.02, spring.z, 11, 0.06);
  for (const [x, z] of [[-0.75, 0.35], [0.72, -0.3], [-0.5, -0.62]] as const) b.ball(0.2, '#5f9a38', spring.x + x, 1.25, spring.z + z, [1, 0.7, 1], 0, 0.12);
  const z0 = spring.z + 0.5;
  const z1 = -0.2;
  for (const s of [-1, 1]) b.beam([SPOON + s * 0.13, FLUME + 0.05, z0 - 0.1], [SPOON + s * 0.13, FLUME - 0.03, z1], 0.045, OLD_WOOD[1]);
  b.beam([SPOON, FLUME - 0.03, z0 - 0.1], [SPOON, FLUME - 0.11, z1], 0.1, OLD_WOOD[0], 6).beam([SPOON, FLUME + 0.05, z0 - 0.2], [SPOON, FLUME - 0.02, z1 + 0.03], 0.065, WATER, 4);

  // The pool and the brook that leaves it.
  disc(b, 0.68, 0.06, WATER, SPOON - 0.1, 0.03, 0.12, 12, 0.06);
  for (let i = 0; i < 13; i++) {
    const a = (i / 13) * Math.PI * 2;
    if (Math.sin(a) > 0.8) continue;
    b.ball(0.15 + b.rng() * 0.06, STONE[i % 3]!, SPOON - 0.1 + Math.cos(a) * 0.76, 0.05, 0.12 + Math.sin(a) * 0.76, [1.2, 0.75, 1], 0);
  }
  // It narrows as it goes and sinks in the grass.
  const banks = [[-0.17, 0.75, 0.2], [-0.05, 1.05, 0.17], [-0.1, 1.4, 0]] as const;
  banks.slice(1).forEach(([x, z, r], i) => {
    const [px, pz, pr] = banks[i]!;
    const at = (dx: number, dz: number): [number, number, number] => [SPOON + dx, 0.13 - i * 0.012, dz];
    b.triangles([...at(px - pr, pz), ...at(x + r, z), ...at(px + pr, pz), ...at(px - pr, pz), ...at(x - r, z), ...at(x + r, z)], WATER, 0.05);
  });

  // The fork that carries the beam.
  for (const z of [-0.24, 0.24]) b.box(0.24, 1.32, 0.14, DARK_WOOD, AXLE.x, 0.6, z);
  b.box(0.5, 0.18, 0.75, OLD_WOOD[1], AXLE.x, 0.05, 0).beam([AXLE.x, AXLE.y, -0.42], [AXLE.x, AXLE.y, 0.42], 0.055, OLD_WOOD[2], 7);

  // The pounding place, dry under straw. The roof climbs to the yard so the work can be seen.
  const [x0, x1, back, front] = [0.62, 2.55, -1.15, 1.05];
  for (const x of [x0, x1]) b.post(0.085, 2.0, DARK_WOOD, x, -0.1, back, 6).post(0.085, 2.72, DARK_WOOD, x, -0.1, front, 6);
  for (const [y, z] of [[1.86, back], [2.58, front]] as const) b.beam([x0 - 0.25, y, z], [x1 + 0.25, y, z], 0.06, DARK_WOOD);
  for (const x of [x0, x1]) b.beam([x, 1.88, back - 0.2], [x, 2.62, front + 0.12], 0.05, DARK_WOOD);
  b.slope([x0 - 0.35, 2.78, front + 0.25], [x1 - x0 + 0.7, 0, 0], [0, -0.93, -(front - back) - 0.65], STRAW, 'straw');
  for (let i = 0; i < 8; i++) b.box(0.21, 1.15 + b.rng() * 0.1, 0.05, (i % 3 ? WOOD : OLD_WOOD)[i % 3]!, x0 + 0.12 + i * 0.241, 0.62, back, 0.08);
  mortar(b, PESTLE, 0, 0.3, 0.56, CORN[0]);
}

function goods(b: Brush, fill: number): void {
  basket(b, 0.95, 0.03, 0.82, 0.25);
  b.ball(0.2, CORN[0], 0.95, 0.31, 0.82, [1, 0.45, 1], 1, 0.16);
  sieve(b, 1.75, 0.03, 0.72, 0.3, FLOUR);
  bowl(b, 2.3, 0.03, 0.55, 0.23, FLOUR);
  const spots = [[2.35, -0.72, 1], [1.85, -0.85, 0.95], [1.35, -0.85, 1], [2.45, -0.15, 0.9]] as const;
  spots.slice(0, Math.round(fill * spots.length)).forEach(([x, z, s], i) => sack(b, x, 0.03, z, s, i % 2 ? undefined : FLOUR));
}

/** The beam at rest, around its axle: spoon to the left, pestle to the right. */
function beam(b: Brush): void {
  const s = SPOON - AXLE.x;
  const p = PESTLE - AXLE.x;
  b.box(p + 0.35 - (s + 0.75), 0.2, 0.22, WOOD[0], (p + 0.35 + s + 0.75) / 2, 0, 0, 0.05);
  b.box(0.12, 0.26, 0.26, DARK_WOOD, 0, 0, 0);
  // The spoon is carved in the thick end.
  b.box(0.95, 0.09, 0.44, WOOD[1], s + 0.28, -0.13, 0);
  for (const z of [-0.2, 0.2]) b.box(0.95, 0.26, 0.07, WOOD[2], s + 0.28, -0.03, z);
  for (const x of [s - 0.18, s + 0.74]) b.box(0.08, x < s ? 0.15 : 0.26, 0.42, WOOD[0], x, x < s ? -0.09 : -0.03, 0);
  b.box(0.82, 0.04, 0.33, WATER, s + 0.28, 0.02, 0, 0.06);
  // The pestle falls into the mortar.
  b.beam([p, 0.2, 0], [p, -0.5, 0], 0.075, DARK_WOOD, 7).beam([p, -0.3, 0], [p, -0.5, 0], 0.1, OLD_WOOD[0], 7).box(0.3, 0.07, 0.05, DARK_WOOD, p, 0.14, 0);
}

/** "Monjolo": the water pounds the corn by itself. */
export const monjolo: FoodPiece = {
  type: 'monjolo',
  name: 'Monjolo',
  width: 5.8,
  depth: 4.2,
  parts: (fill) => [
    { draw: (b) => { still(b); goods(b, fill); } },
    { draw: beam, move: 'monjolo', pivot: [AXLE.x, AXLE.y, 0] },
    // From the flume to the spoon. It stretches when the spoon goes down.
    { draw: (b) => { b.box(0.13, FALL, 0.05, '#a9dbe4', 0, -FALL / 2, 0, 0.08); }, move: 'monjolo-fall', pivot: [SPOON, FLUME - 0.02, -0.15] },
    {
      draw: (b) => { b.box(0.1, 0.42, 0.3, '#a9dbe4', 0, -0.21, 0, 0.08).box(0.16, 0.05, 0.42, '#d5eef2', 0, -0.4, 0, 0.05); },
      move: 'monjolo-spill',
      pivot: [SPOON - 0.27, 0.45, 0],
    },
  ],
  work: [{ x: 1.75, z: 1.45, turn: Math.PI, chore: 'reach' }],
  entry: { x: 1.6, z: 2.1 },
  smoke: [],
};
