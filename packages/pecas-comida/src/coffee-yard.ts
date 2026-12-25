import * as THREE from 'three';
import { BEAN, CHERRY, DARK_WOOD, IRON, OLD_WOOD, ROASTED, STONE, STRAW, TILE, WOOD } from './colors';
import { basket, disc, firewood, flames, mortar, pick, sack, sieve } from './props';
import type { Brush, FoodPiece } from './types';

/** The brick floor where the beans dry, and the hearth under straw. */
const FLOOR = { x: -1.05, z: 0.2, w: 3.3, d: 3.5 } as const;
const HEARTH = { x: 1.75, z: -0.55 } as const;
const BALL = 1.02;

function still(b: Brush): void {
  const { x, z, w, d } = FLOOR;
  b.box(w + 0.16, 0.14, d + 0.16, STONE[1], x, 0.04, z);
  const [nx, nz] = [11, 15];
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) b.box(w / nx - 0.015, 0.06, d / nz - 0.015, TILE[(i * 3 + j * 2 + (i * j) % 3) % 5]!, x - w / 2 + (w / nx) * (i + 0.5), 0.12, z - d / 2 + (d / nz) * (j + 0.5), 0.04);
  for (const s of [-1, 1]) b.box(w + 0.16, 0.14, 0.12, STONE[2], x, 0.13, z + s * (d / 2 + 0.05)).box(0.12, 0.14, d + 0.16, STONE[0], x + s * (w / 2 + 0.05), 0.13, z);

  // The hearth: stones, fire and two forks for the roaster.
  b.box(0.1, 0.02, 0.1, STONE[0], HEARTH.x, 0.01, HEARTH.z);
  for (let i = 0; i < 12; i++) b.ball(0.16, STONE[i % 3]!, HEARTH.x + Math.cos(i * 0.524) * 0.52, 0.12, HEARTH.z + Math.sin(i * 0.524) * 0.42, [1, 0.95, 1], 0);
  disc(b, 0.46, 0.08, '#4a3a30', HEARTH.x, 0.05, HEARTH.z, 10);
  for (let i = 0; i < 5; i++) b.beam([HEARTH.x + Math.cos(i * 1.26) * 0.36, 0.1, HEARTH.z + Math.sin(i * 1.26) * 0.3], [HEARTH.x, 0.34, HEARTH.z], 0.05, OLD_WOOD[i % 3]!);
  for (const s of [-1, 1]) {
    b.beam([HEARTH.x + s * 0.62, -0.1, HEARTH.z], [HEARTH.x + s * 0.62, BALL - 0.04, HEARTH.z], 0.05, DARK_WOOD, 6);
    for (const k of [-1, 1]) b.beam([HEARTH.x + s * 0.62, BALL - 0.08, HEARTH.z], [HEARTH.x + s * 0.62, BALL + 0.1, HEARTH.z + k * 0.09], 0.03, DARK_WOOD);
  }

  const [x0, x1, back, front] = [0.95, 2.7, -1.55, 0.6];
  for (const px of [x0, x1]) b.post(0.085, 2.05, DARK_WOOD, px, -0.1, back, 6).post(0.085, 2.8, DARK_WOOD, px, -0.1, front, 6);
  for (const [y, pz] of [[1.9, back], [2.64, front]] as const) b.beam([x0 - 0.25, y, pz], [x1 + 0.25, y, pz], 0.06, DARK_WOOD);
  for (const px of [x0, x1]) b.beam([px, 1.93, back - 0.2], [px, 2.68, front + 0.12], 0.05, DARK_WOOD);
  b.slope([x0 - 0.35, 2.84, front + 0.25], [x1 - x0 + 0.7, 0, 0], [0, -0.95, back - front - 0.55], STRAW, 'straw');
  b.at(2.35, 0, -1.3, 0, () => firewood(b, 0, 0, 4, 3, 0.4));

  // Pounded and served right here.
  mortar(b, 1.1, 1.3, 0.24, 0.52, ROASTED[1]);
  b.beam([1.1, 0.42, 1.3], [1.24, 1.32, 1.2], 0.045, WOOD[2], 6).beam([1.1, 0.42, 1.3], [1.125, 0.58, 1.28], 0.065, WOOD[0], 6);
  disc(b, 0.26, 0.07, WOOD[2], 2.45, 0.5, 1.2, 9).post(0.13, 0.48, OLD_WOOD[1], 2.45, 0, 1.2, 7);
  disc(b, 0.075, 0.2, '#3f6fb0', 2.4, 0.635, 1.16, 8, 0.03, 0.105);
  b.beam([2.48, 0.62, 1.18], [2.57, 0.74, 1.2], 0.018, '#3f6fb0', 4).ball(0.03, '#3f6fb0', 2.4, 0.75, 1.16, [1, 1, 1], 0);
  for (const [px, pz] of [[2.58, 1.34], [2.36, 1.38]] as const) disc(b, 0.045, 0.065, '#fbf4e4', px, 0.565, pz, 7, 0.02, 0.035).add(new THREE.CylinderGeometry(0.036, 0.036, 0.01, 7).translate(px, 0.6, pz), ROASTED[2]);
}

function goods(b: Brush, fill: number): void {
  const { x, z, w, d } = FLOOR;
  // Raked rows: cherries just picked at the back, dry beans near the front.
  const rows = 8;
  const many = Math.max(0, Math.round(fill * rows));
  for (let r = 0; r < many; r++) {
    const row = rows - 1 - r;
    const at = z - d / 2 + 0.28 + row * ((d - 0.56) / (rows - 1));
    const colors = row < 3 ? CHERRY : row < 5 ? ['#8f4a30', '#a35a38', '#7a4430'] : BEAN;
    const n = 17;
    const long = (w - 0.5) / n;
    for (let i = 0; i < n; i++) b.ball(0.17 + b.rng() * 0.025, pick(b, colors), x - w / 2 + 0.25 + long * (i + 0.5), 0.15, at + (b.rng() - 0.5) * 0.05, [0.95, 0.55 + b.rng() * 0.2, 0.8], 0, 0.14);
    for (let i = 0; i < 16; i++) b.ball(0.036, pick(b, colors), x + (b.rng() - 0.5) * (w - 0.3), 0.18 + b.rng() * 0.05, at + (b.rng() - 0.5) * 0.4, [1, 0.8, 1], 0, 0.1);
  }
  // The rake rests on the edge.
  b.beam([0.42, 0.3, 1.75], [-0.85, 0.24, 0.75], 0.026, WOOD[2]).at(-0.85, 0.22, 0.75, 0.66, () => { b.box(0.07, 0.12, 0.62, WOOD[0], 0, 0, 0); });
  sieve(b, 1.62, 0, 1.5, 0.3, ROASTED[0]);
  basket(b, -2.95, 0, -1.2, 0.27);
  for (let i = 0; i < 14; i++) b.ball(0.055, CHERRY[i % 4]!, -2.95 + (b.rng() - 0.5) * 0.34, 0.3 + b.rng() * 0.05, -1.2 + (b.rng() - 0.5) * 0.34, [1, 1, 1], 0, 0.08);
  const sacks = [[2.55, -0.02, 0.85, ROASTED[0]], [2.5, 0.42, 0.9, BEAN[1]], [1.2, -1.35, 0.95, undefined]] as const;
  for (const [px, pz, s, inside] of sacks.slice(0, Math.round(fill * 3))) sack(b, px, 0, pz, s, inside);
}

/** The iron ball full of beans, around its axle. */
function roaster(b: Brush): void {
  b.ball(0.3, IRON, 0, 0, 0, [1, 1, 1], 1, 0.09);
  b.add(new THREE.TorusGeometry(0.302, 0.022, 4, 12).rotateY(Math.PI / 2), '#6b625a').box(0.2, 0.06, 0.16, '#6b625a', 0, 0.28, 0);
  b.beam([-0.72, 0, 0], [0.86, 0, 0], 0.024, IRON).beam([0.86, 0, 0], [0.86, 0.24, 0], 0.022, IRON).beam([0.84, 0.24, 0], [1.04, 0.24, 0], 0.032, WOOD[0]);
}

/** "Terreiro de café": dried on bricks, roasted in the ball, pounded and served. */
export const coffeeYard: FoodPiece = {
  type: 'coffee-yard',
  name: 'Terreiro de café',
  width: 6.2,
  depth: 4,
  parts: (fill) => [
    { draw: (b) => { still(b); goods(b, fill); } },
    { draw: (b) => flames(b, HEARTH.x, 0.16, HEARTH.z, 0.3), as: 'flame' },
    { draw: roaster, move: 'roast', pivot: [HEARTH.x, BALL, HEARTH.z] },
  ],
  work: [
    { x: -0.55, z: 2.25, turn: Math.PI, chore: 'hoe' },
    { x: 1.9, z: 0.3, turn: Math.PI, chore: 'reach' },
  ],
  entry: { x: 0.8, z: 2.6 },
  // Above the straw, so it does not cross it.
  smoke: [[HEARTH.x, 2.75, HEARTH.z]],
};
