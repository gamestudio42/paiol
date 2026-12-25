import * as THREE from 'three';
import { CHEESE, CLOTH, DARK_WOOD, LIME, OLD_WOOD, RIPE_CHEESE, STONE, TILE, WOOD } from './colors';
import { disc, footing, table } from './props';
import type { Brush, FoodPiece } from './types';

const W = 3.5;
const BACK = -1.35;
const SIDE = 0.15;
const FRONT = 0.95;
const FLOOR = 0.3;
const GREEN = '#1c8a7a';
const SHELVES = [0.4, 0.78, 1.16] as const;
/** The whey drips here, in front of the wall. */
const DRIP = { x: -1.12, z: 0.5 } as const;

function still(b: Brush): void {
  footing(b, W + 0.1, FRONT - BACK + 0.15, FLOOR, 0, (FRONT + BACK) / 2);
  for (let i = 0; i < 9; i++) for (let j = 0; j < 6; j++) b.box(0.375, 0.05, 0.37, TILE[(i * 2 + j * 3) % 5]!, -W / 2 + 0.2 + i * 0.388, FLOOR + 0.015, BACK + 0.22 + j * 0.39);

  // Three limewashed walls, open to the yard.
  const low = 2.05;
  b.box(W, low, 0.16, LIME, 0, FLOOR + low / 2, BACK, 0.02).box(W + 0.04, 0.4, 0.2, GREEN, 0, FLOOR + 0.2, BACK, 0.02);
  for (const s of [-1, 1]) {
    const x = (s * W) / 2;
    b.box(0.16, 1.95, SIDE - BACK, LIME, x, FLOOR + 0.975, (SIDE + BACK) / 2, 0.02).box(0.2, 0.4, SIDE - BACK + 0.04, GREEN, x, FLOOR + 0.2, (SIDE + BACK) / 2, 0.02);
    // A lattice lets the breeze in under the roof.
    for (let i = 0; i < 7; i++) {
      const z = BACK + 0.12 + i * 0.22;
      const tall = 0.1 + i * 0.066;
      b.box(0.06, tall, 0.05, GREEN, x, FLOOR + 1.94 + tall / 2, z);
    }
    b.box(0.14, 2.62, 0.14, GREEN, x, FLOOR + 1.31, FRONT - 0.05).box(0.12, 2.3, 0.12, DARK_WOOD, x, FLOOR + 1.15, SIDE);
    b.beam([x, FLOOR + 2.72, FRONT + 0.2], [x, FLOOR + 1.98, BACK - 0.2], 0.055, DARK_WOOD);
    b.beam([x, FLOOR + 2.1, FRONT - 0.05], [x - s * 0.45, FLOOR + 2.55, FRONT - 0.05], 0.045, GREEN);
  }
  b.box(W + 0.4, 0.14, 0.15, DARK_WOOD, 0, FLOOR + 2.62, FRONT - 0.05);
  b.slope([-W / 2 - 0.35, FLOOR + 2.86, FRONT + 0.32], [W + 0.7, 0, 0], [0, -0.92, BACK - FRONT - 0.7], TILE);

  // Curing shelves.
  for (const y of SHELVES) b.box(W - 0.3, 0.06, 0.42, WOOD[2], 0, FLOOR + y, BACK + 0.3);
  for (const x of [-W / 2 + 0.2, -0.55, 0.55, W / 2 - 0.2]) b.box(0.07, 1.2, 0.4, OLD_WOOD[0], x, FLOOR + 0.6, BACK + 0.29);

  // The slanted board where the forms drain, and the stone that presses them.
  b.at(0, FLOOR, 0, 0, () => table(b, 0.75, 0.28, 1.5, 0.66, 0.74, WOOD));
  b.box(1.5, 0.06, 0.05, WOOD[2], 0.75, FLOOR + 0.77, 0.6).box(1.5, 0.06, 0.05, WOOD[2], 0.75, FLOOR + 0.77, -0.04);
  const top = FLOOR + 0.74;
  for (const x of [0.25, 0.65]) disc(b, 0.165, 0.2, WOOD[1], x, top + 0.1, 0.28, 10, 0.06).add(new THREE.CylinderGeometry(0.14, 0.14, 0.03, 10).translate(x, top + 0.2, 0.28), CHEESE[2]);
  disc(b, 0.165, 0.2, WOOD[1], 1.12, top + 0.1, 0.28, 10, 0.06).box(0.3, 0.05, 0.3, OLD_WOOD[0], 1.12, top + 0.23, 0.28).ball(0.17, STONE[2], 1.12, top + 0.36, 0.28, [1.1, 0.75, 1], 0);

  // Tripod for the curd cloth, over a tub.
  for (let i = 0; i < 3; i++) b.beam([DRIP.x + Math.cos(i * 2.1 + 0.5) * 0.36, FLOOR, DRIP.z + Math.sin(i * 2.1 + 0.5) * 0.3], [DRIP.x, FLOOR + 1.36, DRIP.z], 0.03, DARK_WOOD);
  disc(b, 0.25, 0.24, OLD_WOOD[2], DRIP.x, FLOOR + 0.14, DRIP.z, 9, 0.06, 0.2);
  disc(b, 0.22, 0.03, '#eef0cf', DRIP.x, FLOOR + 0.265, DRIP.z, 9, 0.03);

  // Milk cans on the step.
  b.box(1.3, 0.16, 0.42, STONE[2], -0.1, 0.1, FRONT + 0.3);
  for (const [x, z, s] of [[1.35, 1.32, 1], [1.72, 1.2, 0.86]] as const) {
    disc(b, 0.17 * s, 0.48 * s, '#c3cacb', x, 0.24 * s, z, 9, 0.05);
    disc(b, 0.1 * s, 0.13 * s, '#aeb6b8', x, 0.54 * s, z, 9, 0.05, 0.16 * s);
    disc(b, 0.13 * s, 0.06 * s, '#d5dbdb', x, 0.63 * s, z, 9, 0.05);
  }
  // The milking stool and its pail.
  disc(b, 0.2, 0.06, WOOD[2], -1.45, 0.36, 1.38, 8);
  for (let i = 0; i < 3; i++) b.beam([-1.45 + Math.cos(i * 2.1) * 0.12, 0.34, 1.38 + Math.sin(i * 2.1) * 0.12], [-1.45 + Math.cos(i * 2.1) * 0.19, 0, 1.38 + Math.sin(i * 2.1) * 0.19], 0.025, DARK_WOOD);
  disc(b, 0.17, 0.26, OLD_WOOD[0], -1.02, 0.13, 1.42, 9, 0.06, 0.13);
  disc(b, 0.15, 0.03, '#fffaf0', -1.02, 0.265, 1.42, 9, 0.02);
}

/** The top shelves have the oldest, yellower cheeses. */
function goods(b: Brush, fill: number): void {
  const across = 8;
  const many = Math.round(fill * across * SHELVES.length);
  for (let i = 0; i < many; i++) {
    const row = SHELVES.length - 1 - (Math.floor(i / across) % SHELVES.length);
    const x = -W / 2 + 0.42 + (i % across) * ((W - 0.84) / (across - 1));
    const h = 0.12 + b.rng() * 0.05;
    disc(b, 0.155 + b.rng() * 0.02, h, (row ? RIPE_CHEESE : CHEESE)[(i * 5) % 3]!, x, FLOOR + SHELVES[row]! + 0.03 + h / 2, BACK + 0.33, 11, 0.05);
  }
  // One is cut, for whoever comes by.
  if (fill > 0.3) b.add(new THREE.CylinderGeometry(0.16, 0.16, 0.13, 10, 1, false, 0.5, Math.PI * 1.65).translate(1.36, FLOOR + 0.81, 0.02), RIPE_CHEESE[2], 0.05);
}

/** The curd in its cloth, dripping. */
function curd(b: Brush): void {
  b.beam([DRIP.x, FLOOR + 1.32, DRIP.z], [DRIP.x, FLOOR + 1.05, DRIP.z], 0.03, CLOTH, 5);
  b.ball(0.19, CLOTH, DRIP.x, FLOOR + 0.9, DRIP.z, [1, 1.15, 1], 1, 0.04);
}

/** "Queijaria": fresh cheese drains in front, and ages on the shelves. */
export const dairy: FoodPiece = {
  type: 'dairy',
  name: 'Queijaria',
  width: 3.9,
  depth: 3.2,
  parts: (fill) => [{ draw: (b) => { still(b); goods(b, fill); } }, { draw: curd, as: 'hanging', top: FLOOR + 1.4 }],
  work: [{ x: 0.45, z: 1.1, turn: Math.PI, chore: 'reach' }],
  entry: { x: 0, z: 2 },
  smoke: [],
};
