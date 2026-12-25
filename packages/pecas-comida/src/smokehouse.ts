import * as THREE from 'three';
import { CLAY, DARK_WOOD, FAT, INSIDE, MEAT, OLD_WOOD, SALT, SAUSAGE, SMOKED, STONE, TILE, WOOD } from './colors';
import { bacon, barrel, bowl, disc, firewood, flames, footing, ham, sausages, table } from './props';
import type { Brush, FoodPiece } from './types';

const W = 2.9;
/** The closed room runs from BACK to WALL and the open porch from there to FRONT. */
const BACK = -1.75;
const WALL = 0.35;
const FRONT = 1.55;
const FLOOR = 0.3;
const H = 2.15;
const RISE = 1.12;
const POLES = [{ y: 2.32, z: 1.36 }, { y: 2.42, z: 0.86 }] as const;
const DAUB = '#d08a58';

function body(b: Brush): void {
  const top = FLOOR + H;
  const middle = (BACK + WALL) / 2;
  const deep = WALL - BACK;
  footing(b, W + 0.1, FRONT - BACK + 0.1, FLOOR, 0, (BACK + FRONT) / 2);
  b.box(W + 0.02, 0.04, FRONT - WALL, '#a8683f', 0, FLOOR + 0.02, (WALL + FRONT) / 2);

  // Bare wattle and daub, with the frame and some of the laths showing.
  b.box(W, H, deep, DAUB, 0, FLOOR + H / 2, middle, 0.03);
  for (const z of [BACK, WALL]) {
    b.triangles([-W / 2, top, z, W / 2, top, z, 0, top + RISE, z], DAUB, 0.04);
    for (const s of [-1, 1]) b.beam([(s * W) / 2, top, z + Math.sign(z) * 0.03], [0, top + RISE, z + Math.sign(z) * 0.03], 0.065, DARK_WOOD);
    b.box(W + 0.12, 0.16, 0.14, DARK_WOOD, 0, top - 0.06, z);
    for (const s of [-1, 1]) b.box(0.2, H, 0.2, DARK_WOOD, (s * W) / 2, FLOOR + H / 2, z);
  }
  for (const s of [-1, 1]) {
    const x = (s * W) / 2;
    b.box(0.12, 0.16, deep, DARK_WOOD, x, top - 0.06, middle).box(0.08, H, 0.14, DARK_WOOD, x + s * 0.02, FLOOR + H / 2, middle);
    // Where the clay fell off.
    b.box(0.03, 0.5, 0.62, '#8a5535', x + s * 0.008, FLOOR + 0.95, middle + s * 0.52);
    for (let i = 0; i < 4; i++) b.box(0.05, 0.5, 0.035, WOOD[i % 3]!, x + s * 0.015, FLOOR + 0.95, middle + s * 0.52 - 0.24 + i * 0.16);
    for (const y of [0.8, 1.08]) b.box(0.055, 0.035, 0.62, OLD_WOOD[0], x + s * 0.02, FLOOR + y, middle + s * 0.52);
    // Slits for the smoke, black around.
    for (let i = 0; i < 5; i++) b.box(0.04, 0.24, 0.09, INSIDE, x + s * 0.01, top - 0.32, BACK + 0.35 + i * 0.35, 0);
  }

  // The door stands open: embers on the floor, and more meat hanging in the dark.
  b.box(1.06, 1.92, 0.08, DARK_WOOD, 0, FLOOR + 0.95, WALL + 0.02).box(0.86, 1.8, 0.1, INSIDE, 0, FLOOR + 0.9, WALL + 0.03, 0);
  b.box(0.6, 0.09, 0.06, '#f0702a', 0, FLOOR + 0.1, WALL + 0.08, 0.14).box(0.3, 0.06, 0.06, '#ffb32e', 0.05, FLOOR + 0.17, WALL + 0.08, 0.1);
  b.at(-0.46, FLOOR, WALL + 0.06, -1.25, () => {
    for (let i = 0; i < 4; i++) b.box(0.21, 1.76, 0.05, WOOD[i % 3]!, 0.11 + i * 0.215, 0.9, 0, 0.07);
    for (const y of [0.35, 1.4]) b.box(0.84, 0.1, 0.08, DARK_WOOD, 0.43, y, 0.02);
  });

  // Porch posts and the poles that carry the food.
  for (const s of [-1, 1]) {
    const x = s * (W / 2);
    b.box(0.15, H, 0.15, DARK_WOOD, x, FLOOR + H / 2, FRONT - 0.12).box(0.12, 0.16, FRONT - WALL, DARK_WOOD, x, top - 0.06, (FRONT + WALL) / 2);
  }
  for (const { y, z } of POLES) b.beam([-W / 2 - 0.08, y, z], [W / 2 + 0.08, y, z], 0.035, OLD_WOOD[2], 5);

  // The gable faces the yard, so the porch is open to the eye. A little roof over the ridge lets the smoke out.
  const ridge = top + RISE + 0.12;
  const from = BACK - 0.35;
  const long = FRONT + 0.22 - from;
  for (const s of [-1, 1]) {
    b.slope([0, ridge, from], [0, 0, long], [s * (W / 2 + 0.42), -RISE - 0.36, 0], TILE);
    b.box(0.06, 0.3, 0.95, '#4a3527', s * 0.3, ridge + 0.02, middle);
    b.slope([0, ridge + 0.46, middle - 0.7], [0, 0, 1.4], [s * 0.56, -0.3, 0], TILE);
  }
  for (const z of [from + 0.06, FRONT + 0.16]) for (const s of [-1, 1]) b.beam([0, ridge - 0.06, z], [s * (W / 2 + 0.4), ridge - RISE - 0.4, z], 0.05, DARK_WOOD);
  for (let z = from + 0.2; z < FRONT + 0.2; z += 0.4) {
    if (Math.abs(z - middle) < 0.6) continue;
    b.add(new THREE.CylinderGeometry(0.17, 0.19, 0.43, 6).rotateX(Math.PI / 2).translate(0, ridge + 0.04, z), TILE[Math.floor(b.rng() * 5)]!, 0.05);
  }

  // Salting trough on the left, the sausage maker's table on the right.
  b.box(0.62, 0.3, 0.92, OLD_WOOD[1], -1.02, FLOOR + 0.42, 0.95).box(0.5, 0.04, 0.8, SALT, -1.02, FLOOR + 0.575, 0.95, 0.03);
  for (const z of [0.65, 1.25]) b.box(0.56, 0.28, 0.1, DARK_WOOD, -1.02, FLOOR + 0.14, z);
  b.ball(0.16, MEAT[1], -1.05, FLOOR + 0.6, 0.8, [1.1, 0.5, 1]).ball(0.13, MEAT[0], -0.98, FLOOR + 0.6, 1.12, [1, 0.5, 1.2]).ball(0.09, FAT, -1.1, FLOOR + 0.65, 0.84, [1, 0.4, 1], 0);
  b.at(0, FLOOR, 0, 0, () => table(b, 1.02, 0.95, 0.62, 0.95, 0.78, WOOD));
  bowl(b, 1.02, FLOOR + 0.78, 0.72, 0.2, MEAT[1]);
  for (let i = 0; i < 7; i++) {
    const a = i * 0.85;
    b.beam([1.02 + Math.cos(a) * 0.15, FLOOR + 0.83, 1.18 + Math.sin(a) * 0.15], [1.02 + Math.cos(a + 0.75) * 0.15, FLOOR + 0.83, 1.18 + Math.sin(a + 0.75) * 0.15], 0.05, SAUSAGE[0], 5);
  }
  b.box(0.05, 0.02, 0.3, '#aeb4b6', 1.24, FLOOR + 0.8, 0.98);

  b.box(1.1, 0.16, 0.4, STONE[2], 0, 0.1, FRONT + 0.22);
  // Firewood by the wall, and lard in its crock.
  b.at(-W / 2 - 0.42, 0, -0.75, -Math.PI / 2, () => firewood(b, 0, 0, 7, 4));
  barrel(b, W / 2 + 0.38, -0.3, 0.27, 0.72);
  disc(b, 0.17, 0.36, CLAY, W / 2 + 0.34, 0.18, 0.35, 8, 0.05, 0.13);
  disc(b, 0.14, 0.03, FAT, W / 2 + 0.34, 0.37, 0.35, 8);
}

/** Fuller poles from the front to the back, and from the sides to the middle. */
function food(b: Brush, fill: number): void {
  POLES.forEach(({ y, z }, row) => {
    const n = 9;
    const spots = Array.from({ length: n }, (_, i) => i).sort((p, q) => Math.abs(q - 4) - Math.abs(p - 4));
    const many = Math.round(n * Math.min(1, fill * (row ? 1.15 : 1.3)));
    for (const i of spots.slice(0, many)) {
      const x = ((i - 4) / 4) * (W / 2 - 0.24);
      // Nobody should bump a head on the way in.
      const short = Math.abs(i - 4) < 2;
      const kind = row ? (i % 2 ? 1 : 0) : i % 4;
      if (!short && kind === 1) ham(b, x, y, z, 1.1);
      else if (!short && kind === 2) bacon(b, x, y, z, 0.55);
      else sausages(b, x, y + 0.03, z, short ? 0.38 : 0.6 + b.rng() * 0.18, row ? SMOKED : SAUSAGE);
    }
  });
}

/** "Casa de defumar": sausages, hams and pork fat cured in the smoke. */
export const smokehouse: FoodPiece = {
  type: 'smokehouse',
  name: 'Casa de defumar',
  width: 3.8,
  depth: 4,
  parts: (fill) => [
    { draw: body },
    { draw: (b) => food(b, fill), as: 'hanging', top: 2.35 },
    { draw: (b) => flames(b, 0.02, FLOOR + 0.12, WALL + 0.13, 0.13), as: 'flame' },
  ],
  work: [{ x: 0.55, z: 1.95, turn: Math.PI, chore: 'reach' }],
  entry: { x: 0, z: 2.4 },
  smoke: [[0, FLOOR + H + RISE + 0.65, (BACK + WALL) / 2]],
};
