import * as THREE from 'three';
import { CANDY, CANE, CLAY, DARK_WOOD, GUAVA, INSIDE, IRON, LIME, OLD_WOOD, TILE, WOOD } from './colors';
import { basket, copperPot, disc, firewood, flames, sack, table } from './props';
import type { Brush, FoodPiece, Vec3 } from './types';

const W = 4.7;
const BACK = -1.45;
const FRONT = 1.35;
const STOVE = { x: -0.7, z: -0.5, w: 2.7, d: 1.15, h: 0.84 } as const;
const POTS = [{ x: -1.28, inside: CANDY[0] }, { x: -0.05, inside: GUAVA[0] }] as const;
const CHIMNEY = { x: -2.05, z: -0.75, top: 3.35 } as const;

function still(b: Brush): void {
  b.box(W + 0.1, 0.1, FRONT - BACK + 0.2, '#c58257', 0, 0.03, (BACK + FRONT) / 2);
  for (let i = 0; i < 26; i++) {
    const t = (i % 13) / 12 - 0.5;
    b.box(0.32, 0.12, 0.16, TILE[i % 5]!, t * (W - 0.2), 0.05, i < 13 ? FRONT + 0.06 : BACK - 0.06);
  }

  // The long stove, limewashed over clay, with a fire under each pot.
  b.box(STOVE.w, STOVE.h, STOVE.d, LIME, STOVE.x, STOVE.h / 2, STOVE.z, 0.02);
  b.box(STOVE.w + 0.08, 0.09, STOVE.d + 0.08, CLAY, STOVE.x, STOVE.h + 0.02, STOVE.z).box(STOVE.w + 0.04, 0.2, STOVE.d + 0.04, '#b5452f', STOVE.x, 0.14, STOVE.z);
  const face = STOVE.z + STOVE.d / 2;
  for (const { x, inside } of POTS) {
    b.box(0.56, 0.44, 0.06, CLAY, x, 0.42, face + 0.01).box(0.42, 0.34, 0.08, INSIDE, x, 0.4, face + 0.015, 0);
    b.box(0.36, 0.08, 0.06, '#f0702a', x, 0.28, face + 0.04, 0.14);
    b.beam([x - 0.1, 0.25, face - 0.1], [x - 0.16, 0.17, face + 0.42], 0.045, OLD_WOOD[0]).beam([x + 0.08, 0.25, face - 0.1], [x + 0.15, 0.17, face + 0.36], 0.05, OLD_WOOD[2]);
    copperPot(b, x, STOVE.h + 0.18, STOVE.z, 0.5, inside);
  }
  b.box(0.58, CHIMNEY.top, 0.58, LIME, CHIMNEY.x, CHIMNEY.top / 2, CHIMNEY.z, 0.02).box(0.62, 0.2, 0.62, '#b5452f', CHIMNEY.x, 0.14, CHIMNEY.z);
  b.box(0.74, 0.12, 0.74, CLAY, CHIMNEY.x, CHIMNEY.top - 0.06, CHIMNEY.z).box(0.54, 0.2, 0.54, CLAY, CHIMNEY.x, CHIMNEY.top + 0.1, CHIMNEY.z).box(0.34, 0.05, 0.34, INSIDE, CHIMNEY.x, CHIMNEY.top + 0.21, CHIMNEY.z);

  // An open shed. The roof climbs to the yard, and the pots stay in sight.
  const low = 2.15;
  const high = 2.95;
  for (const x of [-W / 2 + 0.1, W / 2 - 0.1]) b.box(0.16, high - 0.1, 0.16, DARK_WOOD, x, (high - 0.1) / 2, FRONT).box(0.16, low - 0.1, 0.16, DARK_WOOD, x, (low - 0.1) / 2, BACK);
  b.box(0.16, low - 0.1, 0.16, DARK_WOOD, 0.9, (low - 0.1) / 2, BACK);
  b.box(W + 0.4, 0.15, 0.16, DARK_WOOD, 0, high - 0.1, FRONT).box(W + 0.4, 0.15, 0.16, DARK_WOOD, 0, low - 0.1, BACK);
  for (const x of [-W / 2 + 0.1, 0.4, W / 2 - 0.1]) b.beam([x, high + 0.02, FRONT + 0.25], [x, low - 0.03, BACK - 0.25], 0.055, DARK_WOOD);
  for (const s of [-1, 1]) b.beam([s * (W / 2 - 0.1), high - 0.65, FRONT], [s * (W / 2 - 0.65), high - 0.14, FRONT], 0.05, DARK_WOOD);
  b.slope([-W / 2 - 0.3, high + 0.14, FRONT + 0.35], [W + 0.6, 0, 0], [0, -(high - low) - 0.2, BACK - FRONT - 0.7], TILE);
  // Planks close the back on the table's side.
  for (let i = 0; i < 6; i++) b.box(0.225, 1.5, 0.05, WOOD[i % 3]!, 1.05 + i * 0.235, 0.8, BACK, 0.08);

  // A small cane press worked by hand, with its bucket.
  b.at(1.6, 0, 1.95, -0.35, () => {
    for (const s of [-0.36, 0.36]) b.box(0.13, 1.05, 0.2, DARK_WOOD, s, 0.52, 0);
    b.box(0.95, 0.12, 0.4, OLD_WOOD[1], 0, 0.06, 0).box(0.85, 0.1, 0.22, OLD_WOOD[0], 0, 1.05, 0);
    for (const y of [0.62, 0.85]) b.beam([-0.42, y, 0], [0.42, y, 0], 0.11, WOOD[2], 8);
    b.beam([0.42, 0.85, 0], [0.62, 0.85, 0], 0.035, IRON).beam([0.6, 0.85, 0], [0.6, 1.2, 0.12], 0.03, IRON).beam([0.6, 1.2, 0.12], [0.78, 1.2, 0.12], 0.035, WOOD[0]);
    b.beam([0.05, 0.74, -0.65], [0.02, 0.73, 0.55], 0.035, CANE[0], 5).beam([-0.1, 0.74, -0.6], [-0.12, 0.72, 0.45], 0.035, CANE[2], 5);
    disc(b, 0.17, 0.26, OLD_WOOD[2], 0, 0.25, 0.05, 8, 0.06, 0.14);
    disc(b, 0.15, 0.03, '#b8b45a', 0, 0.385, 0.05, 8);
  });
}

function goods(b: Brush, fill: number): void {
  // Rapadura in rows on the table, goiabada in its round boxes.
  table(b, 1.6, -0.2, 1.15, 1.5, 0.8, WOOD);
  const blocks = Math.round(fill * 24);
  for (let i = 0; i < blocks; i++) {
    const layer = Math.floor(i / 12);
    b.box(0.2, 0.11, 0.13, CANDY[(i * 5) % 3]!, 1.22 + (i % 3) * 0.23, 0.86 + layer * 0.115, 0.42 - (Math.floor(i / 3) % 4) * 0.17, 0.06);
  }
  // The mould they come out of.
  b.box(0.72, 0.07, 0.26, OLD_WOOD[2], 1.45, 0.835, -0.8);
  for (let i = 0; i < 3; i++) b.box(0.18, 0.03, 0.17, CANDY[1], 1.22 + i * 0.23, 0.875, -0.8);
  const tins = Math.round(fill * 7);
  for (let i = 0; i < tins; i++) {
    const [x, y, z] = [[2.0, 0, 0.38], [2.0, 0, 0.03], [2.0, 1, 0.2], [2.0, 0, -0.32], [2.0, 1, -0.14], [1.66, 0, -0.42], [1.28, 0, -0.45]][i] as unknown as Vec3;
    disc(b, 0.165, 0.11, WOOD[2], x, 0.86 + y * 0.12, z, 10, 0.05);
    disc(b, 0.145, 0.02, GUAVA[i % 3]!, x, 0.92 + y * 0.12, z, 10, 0.06);
  }
  // A bundle of cane, and guavas just picked.
  const canes = 6 + Math.round(fill * 14);
  for (let i = 0; i < canes; i++) {
    const row = i < 8 ? 0 : i < 15 ? 1 : 2;
    const k = row === 0 ? i - 3.5 : row === 1 ? i - 11 : i - 17;
    const x = 0.05 + b.rng() * 0.2;
    const [y, z] = [0.09 + row * 0.085, 2 + k * 0.1];
    b.beam([x - 1.15, y, z], [x + 0.85, y + 0.02, z + (b.rng() - 0.5) * 0.12], 0.042, CANE[i % 3]!, 5);
    if (i % 3 === 0) b.beam([x + 0.85, y + 0.02, z], [x + 1.12, y + 0.08, z + (b.rng() - 0.5) * 0.2], 0.03, '#7fa83a', 3);
  }
  basket(b, -1.75, 0, 1.75, 0.32);
  for (let i = 0; i < 12; i++) b.ball(0.095, ['#d9d25a', '#b9c64a', '#e8d86a'][i % 3]!, -1.75 + Math.cos(i * 2.4) * 0.2 * Math.sqrt(i / 8), 0.37 + (12 - i) * 0.008, 1.75 + Math.sin(i * 2.4) * 0.2 * Math.sqrt(i / 8), [1, 0.95, 1], 0);
  b.ball(0.1, '#e8d86a', -1.28, 0.08, 1.95, [1, 0.9, 1], 0).ball(0.1, '#e8d86a', -1.4, 0.06, 2.12, [1, 0.6, 1], 0).add(new THREE.CylinderGeometry(0.095, 0.095, 0.02, 8).translate(-1.4, 0.115, 2.12), '#ee7f78');
  b.at(-2.1, 0, 0.72, 0.4, () => firewood(b, 0, 0, 3, 3, 0.55));
  sack(b, 2.15, 0.08, 0.75, 0.9);
}

/** The long paddle that never stops, around the middle of a pot. */
const paddle = (b: Brush): void => {
  b.beam([0.24, -0.05, 0], [-0.1, 0.95, 0.12], 0.028, WOOD[2]).box(0.17, 0.2, 0.04, WOOD[0], 0.25, -0.06, 0);
};

/** "Casa do tacho": rapadura from cane and goiabada from guava, in copper pots. */
export const sweetKitchen: FoodPiece = {
  type: 'sweet-kitchen',
  name: 'Casa do tacho',
  width: 5.1,
  depth: 4.6,
  parts: (fill) => [
    { draw: (b) => { still(b); goods(b, fill); } },
    { draw: (b) => { for (const { x } of POTS) flames(b, x, 0.26, STOVE.z + STOVE.d / 2 + 0.07, 0.15); }, as: 'flame' },
    { draw: paddle, move: 'stir', pivot: [POTS[0].x, STOVE.h + 0.18, STOVE.z] },
    { draw: paddle, move: 'stir-back', pivot: [POTS[1].x, STOVE.h + 0.18, STOVE.z] },
  ],
  work: [{ x: -0.65, z: 0.75, turn: Math.PI, chore: 'reach' }],
  entry: { x: -0.6, z: 2.5 },
  smoke: [[CHIMNEY.x, CHIMNEY.top + 0.3, CHIMNEY.z]],
};
