import * as THREE from 'three';
import { PIECES, sizeOf } from '@paiol/sim';
import type { PlacedPiece } from '@paiol/sim';
import { createRng } from '../core/random';
import { Builder } from './builder';
import type { Vec3 } from './builder';
import type { Chore, Who } from './household';
import { butchery, shoeShop, smithy, tannery } from './masters';
import { bark, barrel, bars, bench, boards, bricks, crates, pots, rolls, sacks, wheel } from './piles';
import { clayPot, letters, sack, shelter, table } from './shop-kit';
import { BLUE, CLAY, CLOTH, CORN, DARK_WOOD, INSIDE, OLD_WOOD, PAINT, PANE, STONE, STRAW, TILE, WOOD } from './palette';

export interface Workshop {
  /** The way in, in front. */
  entry: { x: number; z: number };
  /** Where people work: the master first. */
  work: readonly { x: number; z: number; turn: number; chore: Chore }[];
  smoke: readonly Vec3[];
  draw(b: Builder): void;
}

function carpentry(b: Builder): void {
  shelter(b, 0, -0.75, 4.6, 2.6, 'tile');
  // Boards at the back, with the tools hung on them.
  for (let i = 0; i < 16; i++) b.box(0.27, 1.75 + b.rng() * 0.1, 0.06, (i % 5 ? WOOD : OLD_WOOD)[i % 3]!, -2.15 + i * 0.287, 0.92, -2.03, 0.08);
  for (let i = 0; i < 5; i++) {
    const x = -1.8 + i * 0.42;
    b.beam([x, 1.62, -1.96], [x, 1.2, -1.96], 0.025, WOOD[i % 3]!, 4).box(i % 2 ? 0.26 : 0.1, i % 2 ? 0.1 : 0.3, 0.04, '#6b7074', x, 1.12, -1.95);
  }
  b.box(0.95, 0.2, 0.025, '#8a9296', 1.3, 1.4, -1.96).box(0.18, 0.2, 0.05, DARK_WOOD, 1.86, 1.4, -1.95);
  // The bench with a plane, a half planed board and curls of wood.
  table(b, -0.7, -0.95, 2.2, 0.75, 0.86);
  b.box(1.7, 0.06, 0.3, '#e3bd86', -0.75, 0.94, -0.9).box(0.34, 0.13, 0.12, DARK_WOOD, -0.35, 1.03, -0.9).box(0.05, 0.12, 0.06, '#8a9296', -0.32, 1.13, -0.9);
  for (let i = 0; i < 22; i++) b.add(new THREE.TorusGeometry(0.05, 0.016, 3, 5, 4.4).rotateX(b.rng() * 3).translate(-1.7 + b.rng() * 2, 0.04, -0.4 + b.rng() * 0.9), i % 2 ? '#ecca94' : '#dcb277');
  // A chair just finished and a wheel on the post.
  b.at(1.55, 0, -1.1, -0.5, () => {
    b.box(0.46, 0.05, 0.44, '#e3bd86', 0, 0.45, 0);
    for (const s of [-0.19, 0.19]) b.box(0.05, 0.45, 0.05, WOOD[0], s, 0.22, 0.18).box(0.05, 1, 0.05, WOOD[0], s, 0.5, -0.19);
    for (const y of [0.68, 0.9]) b.box(0.4, 0.09, 0.03, WOOD[2], 0, y, -0.19);
  });
  b.at(2.42, 0.62, 0.05, Math.PI / 2 - 0.12, () => {
    b.add(new THREE.TorusGeometry(0.55, 0.06, 5, 14), WOOD[0]).ball(0.11, DARK_WOOD, 0, 0, 0);
    for (let i = 0; i < 4; i++) b.add(new THREE.BoxGeometry(1.06, 0.07, 0.05).rotateZ((i * Math.PI) / 4), WOOD[2]);
  });
  // In the sun: a log on trestles with the saw in it, and boards stacked with air between them.
  for (const x of [-1.95, -0.55]) for (const s of [-1, 1]) b.beam([x, 0, 1.35 + s * 0.38], [x, 0.85, 1.35 - s * 0.2], 0.055, DARK_WOOD);
  b.beam([-2.35, 0.78, 1.35], [-0.1, 0.78, 1.35], 0.19, OLD_WOOD[0], 9).beam([-0.12, 0.78, 1.35], [-0.08, 0.78, 1.35], 0.165, '#e3bd86', 9);
  b.box(0.03, 0.2, 1.15, '#9aa2a5', -1.2, 1, 1.4);
  for (const s of [-1, 1]) b.beam([-1.2, 0.95, 1.4 + s * 0.58], [-1.2, 1.25, 1.4 + s * 0.58], 0.025, DARK_WOOD);
  for (let y = 0; y < 5; y++) {
    for (let i = 0; i < 3; i++) b.box(1.9, 0.06, 0.27, ['#e3bd86', WOOD[2], WOOD[0]][(y + i) % 3]!, 1.5, 0.16 + y * 0.13, 1.1 + i * 0.3, 0.06);
    for (const x of [0.8, 2.2]) b.box(0.07, 0.07, 0.9, DARK_WOOD, x, 0.095 + y * 0.13, 1.4);
  }
}

function pottery(b: Builder): void {
  // The kiln: a brick dome with its mouth lit and a short chimney.
  b.at(-1.85, 0, -0.5, 0, () => {
    b.add(new THREE.CylinderGeometry(1.22, 1.32, 0.95, 14).translate(0, 0.47, 0), CLAY, 0.05);
    b.ball(1.2, '#b86f49', 0, 0.95, 0, [1, 0.85, 1], 2, 0.06);
    for (const y of [0.25, 0.5, 0.75]) b.add(new THREE.TorusGeometry(1.3 - y * 0.08, 0.025, 3, 18).rotateX(Math.PI / 2).translate(0, y, 0), '#93502f', 0.02);
    b.box(0.95, 0.95, 0.5, '#a35c3a', 0, 0.48, 1.12).box(0.6, 0.62, 0.1, '#1f120c', 0, 0.42, 1.36, 0);
    b.box(0.46, 0.1, 0.06, '#f0702a', 0, 0.2, 1.41, 0.1).box(0.26, 0.09, 0.05, '#ffb32e', 0.03, 0.29, 1.41, 0.1);
    b.add(new THREE.CylinderGeometry(0.2, 0.27, 0.85, 8).translate(0, 2.2, -0.2), '#9c5636').add(new THREE.CylinderGeometry(0.25, 0.22, 0.12, 8).translate(0, 2.62, -0.2), CLAY);
  });
  for (let i = 0; i < 12; i++) b.beam([-2.95, 0.12 + Math.floor(i / 4) * 0.2, 0.75 + (i % 4) * 0.21], [-2.35, 0.12 + Math.floor(i / 4) * 0.2, 0.75 + (i % 4) * 0.21], 0.1, i % 3 ? WOOD[i % 3]! : DARK_WOOD, 5);
  // The shelter with the wheel, the clay and the shelf of pots.
  shelter(b, 1.35, -0.75, 3.1, 2.6, 'straw');
  b.box(2.7, 0.06, 0.38, WOOD[1], 1.35, 0.72, -1.85).box(2.7, 0.06, 0.38, WOOD[2], 1.35, 1.36, -1.85);
  for (const x of [0.05, 2.65]) b.box(0.08, 1.7, 0.36, DARK_WOOD, x, 0.85, -1.85);
  for (let i = 0; i < 6; i++) clayPot(b, 0.32 + i * 0.41, 0.75, -1.85, 0.12 + (i % 3) * 0.025, i % 2 ? CLAY : '#c47a50');
  for (let i = 0; i < 5; i++) clayPot(b, 0.42 + i * 0.48, 1.39, -1.85, 0.15 - (i % 2) * 0.03, i % 2 ? '#a5583a' : '#c98a62');
  b.add(new THREE.CylinderGeometry(0.42, 0.42, 0.09, 12).translate(1.05, 0.12, -0.75), OLD_WOOD[1]).post(0.06, 0.6, DARK_WOOD, 1.05, 0.1, -0.75).add(new THREE.CylinderGeometry(0.27, 0.27, 0.06, 12).translate(1.05, 0.7, -0.75), WOOD[2]);
  clayPot(b, 1.05, 0.73, -0.75, 0.15, '#9c6a52');
  b.box(0.8, 0.3, 0.6, DARK_WOOD, 2.3, 0.15, -0.8).ball(0.34, '#8f5f49', 2.3, 0.32, -0.8, [1, 0.6, 0.75]);
  // Tiles drying in rows in the sun, and bricks stacked by the way.
  for (let j = 0; j < 3; j++) {
    for (let i = 0; i < 9; i++) {
      b.add(new THREE.CylinderGeometry(0.13, 0.155, 0.46, 6, 1, true, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2).translate(-0.35 + i * 0.36, 0.03, 0.98 + j * 0.53), ['#c98a62', TILE[2], TILE[3]][(i + j) % 3]!, 0.06);
    }
  }
  for (let y = 0; y < 4; y++) for (let i = 0; i < 4 - (y > 2 ? 1 : 0); i++) b.box(0.27, 0.13, 0.5, TILE[(y + i) % 5]!, -1.5 + i * 0.29, 0.07 + y * 0.14, 1.85, 0.07);
}

function store(b: Builder): void {
  const [w, back, front, h] = [5.6, -2.2, 0.55, 2.42];
  const wall = PAINT.yellow;
  const deep = front - back;
  // Three walls and two bits of a fourth, over a band of blue; the counter closes the rest.
  b.box(w, h, 0.18, wall, 0, h / 2, back, 0.015);
  for (const s of [-1, 1]) {
    b.box(0.18, h, deep, wall, s * (w / 2), h / 2, (front + back) / 2, 0.015).box(0.2, 0.55, deep + 0.02, BLUE, s * (w / 2 + 0.005), 0.28, (front + back) / 2);
    b.box(0.95, h, 0.18, wall, s * (w / 2 - 0.47), h / 2, front, 0.015).box(0.97, 0.55, 0.22, BLUE, s * (w / 2 - 0.47), 0.28, front);
    b.box(0.14, h, 0.26, BLUE, s * 1.86, h / 2, front);
  }
  b.box(w + 0.02, 0.55, 0.2, BLUE, 0, 0.28, back - 0.01).box(3.9, 0.16, 0.26, BLUE, 0, h - 0.1, front).box(w - 0.1, 0.05, deep - 0.1, WOOD[1], 0, 0.03, (front + back) / 2);
  shelter(b, 0, (front + back) / 2, w, deep + 0.1, 'tile');
  // The board stands on the edge of the roof.
  b.box(2.1, 0.5, 0.07, '#8f3b2c', 0, 2.6, 1.14).box(1.94, 0.36, 0.09, '#fbf4e4', 0, 2.6, 1.14);
  letters(b, 'VENDA', 0, 2.6, 1.195);
  // Shelves up to the roof.
  for (const y of [0.55, 1.05, 1.55, 2.02]) b.box(w - 0.5, 0.05, 0.4, WOOD[2], 0, y, back + 0.32);
  for (const x of [-2.5, -0.85, 0.85, 2.5]) b.box(0.06, 2, 0.4, DARK_WOOD, x, 1.05, back + 0.32);
  const row = (y: number, from: number, to: number, step: number, draw: (x: number, i: number) => void): void => { for (let x = from, i = 0; x <= to; x += step, i++) b.at(x, y, back + 0.32, 0, () => draw(x, i)); };
  row(1.58, -2.3, -1.05, 0.2, (_, i) => b.box(0.13, 0.3, 0.13, ['#3f7f5a', '#7a4a28', '#cfe0d8'][i % 3]!, 0, 0.15, 0).box(0.05, 0.12, 0.05, ['#3f7f5a', '#7a4a28', '#cfe0d8'][i % 3]!, 0, 0.35, 0));
  row(1.08, -2.3, -1.05, 0.26, (_, i) => b.box(0.2, 0.22, 0.2, [CLOTH[0], CORN[0], CLOTH[4]][i % 3]!, 0, 0.11, 0).box(0.21, 0.07, 0.21, '#fbf4e4', 0, 0.11, 0));
  for (const y of [1.58, 1.08]) row(y, -0.62, 0.65, 0.31, (_, i) => { for (let k = 0; k < 3; k++) b.beam([0, 0.07 + k * 0.12, -0.16], [0, 0.07 + k * 0.12, 0.17], 0.065, CLOTH[(i + k * 2 + (y > 1.2 ? 1 : 0)) % CLOTH.length]!, 7); });
  row(1.58, 1.1, 2.3, 0.4, (_, i) => clayPot(b, 0, 0, 0, 0.12, i % 2 ? '#e8efe9' : '#a9cfe0'));
  row(1.08, 1.1, 2.3, 0.3, () => b.ball(0.1, '#3a3a40', 0, 0.09, 0, [1, 0.8, 1], 1));
  row(0.58, -2.2, 2.3, 0.42, (_, i) => b.box(0.34, 0.3, 0.3, i % 3 ? WOOD[0] : OLD_WOOD[1], 0, 0.15, 0));
  row(2.05, -2.2, 2.3, 0.5, (_, i) => (i % 2 ? b.add(new THREE.CylinderGeometry(0.25, 0.25, 0.03, 9).translate(0, 0.03, 0), STRAW[2]).add(new THREE.CylinderGeometry(0.11, 0.13, 0.13, 8).translate(0, 0.1, 0), STRAW[0]) : b.box(0.3, 0.2, 0.25, '#c9a56a', 0, 0.1, 0)));
  // The counter: a brass scale, a jar of sweets, cheese and a roll of tobacco.
  b.box(3.6, 0.92, 0.5, '#8a5a35', 0, 0.46, front - 0.1).box(3.74, 0.08, 0.64, WOOD[2], 0, 0.96, front - 0.08);
  for (let i = 0; i < 6; i++) b.box(0.5, 0.62, 0.04, WOOD[0], -1.48 + i * 0.59, 0.46, front + 0.17);
  b.at(-0.95, 1, front - 0.08, 0, () => {
    b.box(0.3, 0.05, 0.2, DARK_WOOD, 0, 0.03, 0).box(0.04, 0.42, 0.04, '#c9992f', 0, 0.24, 0).beam([-0.27, 0.43, 0], [0.27, 0.4, 0], 0.018, '#c9992f', 5);
    for (const s of [-1, 1]) b.beam([s * 0.27, 0.42, 0], [s * 0.27, 0.15, 0], 0.007, '#c9992f', 3).add(new THREE.CylinderGeometry(0.13, 0.08, 0.05, 10).translate(s * 0.27, 0.14, 0), '#d9ad45');
  });
  for (const [x, c] of [[0.2, CLOTH[0]], [0.48, CORN[0]]] as const) b.add(new THREE.CylinderGeometry(0.1, 0.1, 0.24, 9).translate(x, 1.12, front - 0.05), c).add(new THREE.CylinderGeometry(0.08, 0.11, 0.06, 9).translate(x, 1.27, front - 0.05), DARK_WOOD);
  b.add(new THREE.CylinderGeometry(0.17, 0.17, 0.12, 12).translate(1, 1.06, front - 0.05), '#f3e0a0').add(new THREE.CylinderGeometry(0.15, 0.15, 0.11, 12).translate(1, 1.175, front - 0.05), '#f7e9b8');
  // Hanging from the beam: a lamp, lit at night with the windows, and rope.
  b.box(0.16, 0.24, 0.16, PANE, -0.5, 1.95, front - 0.35, 0).add(new THREE.ConeGeometry(0.2, 0.13, 8).translate(-0.5, 2.13, front - 0.35), '#b08a3a').beam([-0.5, 2.2, front - 0.35], [-0.5, 2.45, front - 0.35], 0.01, INSIDE, 3);
  for (const x of [-1.45, 1.45]) b.add(new THREE.TorusGeometry(0.15, 0.045, 5, 12).translate(x, 1.98, front + 0.16), x < 0 ? '#d8c08a' : STRAW[1]);
  // Outside: sacks on one side, a barrel, and on the other the bench where the talk goes on.
  sack(b, -2.42, 0.98, 0.25, CORN[0]);
  sack(b, -1.93, 1, 0.23, '#7a3b28');
  b.add(new THREE.CylinderGeometry(0.27, 0.27, 0.75, 10).translate(-2.95, 0.38, 0.98), WOOD[0]);
  for (const y of [0.16, 0.6]) b.add(new THREE.CylinderGeometry(0.29, 0.29, 0.06, 10).translate(-2.95, y, 0.98), '#5a5f62');
  b.box(1.3, 0.07, 0.36, WOOD[2], 2.35, 0.45, 0.95);
  for (const s of [-1, 1]) b.box(0.08, 0.45, 0.32, DARK_WOOD, 2.35 + s * 0.52, 0.22, 0.95);
}

/** The two tables before the store, and how far from the middle of each one the chairs stand. */
const TABLES = [{ x: 2.32, z: 1.78 }, { x: -2.2, z: 1.78 }] as const;
const CHAIR = 0.68;

/** A round table with its two chairs, a pot of coffee, the mugs and, when there is some, bread and cake. */
function coffeeTable(b: Builder, baked: boolean): void {
  const top = 0.74;
  b.add(new THREE.CylinderGeometry(0.36, 0.36, 0.05, 14).translate(0, top - 0.025, 0), WOOD[2]).add(new THREE.CylinderGeometry(0.3, 0.3, 0.012, 14).translate(0, top + 0.005, 0), '#fbf4e4');
  b.post(0.055, top - 0.05, DARK_WOOD, 0, 0, 0, 7);
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; b.beam([0, 0.2, 0], [Math.sin(a) * 0.25, 0.03, Math.cos(a) * 0.25], 0.03, DARK_WOOD, 5); }
  for (const s of [-1, 1]) {
    b.box(0.38, 0.05, 0.38, WOOD[s > 0 ? 0 : 2], s * CHAIR, 0.45, 0);
    for (const z of [-0.15, 0.15]) b.box(0.045, 0.45, 0.045, DARK_WOOD, s * (CHAIR - 0.15), 0.22, z).box(0.045, 0.94, 0.045, DARK_WOOD, s * (CHAIR + 0.17), 0.47, z);
    for (const y of [0.66, 0.86]) b.box(0.03, 0.09, 0.32, WOOD[0], s * (CHAIR + 0.17), y, 0);
    // Tin mugs, white with a blue rim.
    b.add(new THREE.CylinderGeometry(0.035, 0.03, 0.07, 8).translate(s * 0.2, top + 0.045, 0.12), '#fbf4e4').add(new THREE.CylinderGeometry(0.037, 0.037, 0.012, 8).translate(s * 0.2, top + 0.08, 0.12), BLUE);
  }
  // The blue pot, with its spout and lid.
  b.add(new THREE.CylinderGeometry(0.05, 0.08, 0.17, 9).translate(0, top + 0.095, -0.17), BLUE).add(new THREE.ConeGeometry(0.055, 0.05, 9).translate(0, top + 0.2, -0.17), '#fbf4e4').beam([0.06, top + 0.07, -0.17], [0.14, top + 0.16, -0.17], 0.013, BLUE, 5);
  if (!baked) return;
  b.add(new THREE.CylinderGeometry(0.13, 0.1, 0.02, 10).translate(0, top + 0.022, 0.06), '#a9cfe0');
  // A corn cake with a slice gone, and two rolls.
  b.add(new THREE.CylinderGeometry(0.085, 0.09, 0.07, 12, 1, false, 0.5, 5.2).translate(-0.01, top + 0.067, 0.05), '#e8b23f').add(new THREE.CylinderGeometry(0.08, 0.085, 0.012, 12, 1, false, 0.5, 5.2).translate(-0.01, top + 0.107, 0.05), '#b9722f');
  for (const x of [-0.05, 0.06]) b.ball(0.035, '#d49a4a', x, top + 0.04, 0.22, [1.3, 0.8, 0.9], 1);
}

/** Where someone sits for a coffee, two by two. */
export const COFFEE_SEATS: readonly { x: number; z: number; turn: number; chore: Chore }[] =
  TABLES.flatMap(({ x, z }) => [1, -1].map((s) => ({ x: x - s * CHAIR, z, turn: (s * Math.PI) / 2, chore: 'drink' as const })));

/** Where customers stand or sit, the best places first. */
export const STORE_FRONT: readonly { x: number; z: number; turn: number; chore: Chore }[] = [
  { x: 0.75, z: 1.3, turn: Math.PI, chore: 'rest' },
  { x: 2.6, z: 1, turn: -0.25, chore: 'sit' },
  { x: -0.35, z: 1.45, turn: Math.PI - 0.35, chore: 'rest' },
  { x: 0.1, z: 2.2, turn: Math.PI, chore: 'rest' },
];

/** Where a family waits for its first shoes, all together: those who try them on sit. */
export const FITTING: Readonly<Record<Who, { x: number; z: number; turn: number; chore: Chore }>> = {
  mother: { x: 1.5, z: 0.72, turn: 0.1, chore: 'sit' },
  child: { x: 0.8, z: 0.72, turn: -0.15, chore: 'sit' },
  grandmother: { x: -1.65, z: 0.72, turn: 0.35, chore: 'sit' },
  father: { x: 0.1, z: 1.6, turn: Math.PI - 0.3, chore: 'rest' },
};

export const WORKSHOPS = {
  store: {
    entry: { x: 0.4, z: 2.5 },
    work: [{ x: 0.1, z: -0.35, turn: 0, chore: 'rest' }, { x: 1.2, z: -1.25, turn: Math.PI, chore: 'reach' }],
    smoke: [],
    draw: store,
  },
  carpentry: {
    entry: { x: 0.35, z: 2.5 },
    work: [{ x: -0.7, z: -0.32, turn: Math.PI, chore: 'reach' }, { x: -0.72, z: 1.95, turn: Math.PI, chore: 'hammer' }],
    smoke: [],
    draw: carpentry,
  },
  pottery: {
    entry: { x: -0.7, z: 2.55 },
    work: [{ x: 1.05, z: -0.2, turn: Math.PI, chore: 'reach' }, { x: -1.85, z: 1.55, turn: Math.PI, chore: 'feed' }],
    smoke: [[-1.85, 2.7, -0.7]],
    draw: pottery,
  },
  smithy: {
    entry: { x: 0.9, z: 2.6 },
    work: [{ x: 0.35, z: -0.05, turn: Math.PI, chore: 'hammer' }, { x: -1.3, z: -0.05, turn: Math.PI, chore: 'reach' }],
    smoke: [[-1.75, 4.1, -1.35]],
    draw: smithy,
  },
  butchery: {
    entry: { x: 0.3, z: 2.4 },
    work: [{ x: 0.35, z: -0.5, turn: 0, chore: 'reach' }, { x: -0.8, z: -0.95, turn: Math.PI, chore: 'reach' }],
    smoke: [],
    draw: butchery,
  },
  tannery: {
    entry: { x: 0.2, z: 2.6 },
    work: [{ x: 1.55, z: 0.3, turn: Math.PI, chore: 'reach' }, { x: -1.2, z: 1.75, turn: Math.PI, chore: 'shovel' }],
    smoke: [],
    draw: tannery,
  },
  'shoe-shop': {
    entry: { x: 0.2, z: 2.45 },
    work: [{ x: -0.75, z: -0.75, turn: 0.15, chore: 'sit' }, { x: 0.9, z: -1, turn: Math.PI, chore: 'reach' }],
    smoke: [],
    draw: shoeShop,
  },
} as const satisfies Record<string, Workshop>;

export const isWorkshop = (type: string): type is keyof typeof WORKSHOPS => type in WORKSHOPS;

/** How much wider than when it was new. The first part stays at the left, and the new bays come after it. */
export const grownBy = (piece: PlacedPiece): number => (isWorkshop(piece.type) ? sizeOf(piece).width - PIECES[piece.type].width : 0);

/** What piles up in the new bays and under the lean-tos of each trade, one thing after the other. */
const GOODS_OF: Readonly<Record<keyof typeof WORKSHOPS, readonly ((b: Builder) => void)[]>> = {
  store: [sacks, barrel, crates],
  carpentry: [boards, wheel, boards],
  pottery: [pots, bricks, pots],
  smithy: [wheel, bars, barrel],
  butchery: [barrel, crates, sacks],
  tannery: [rolls, barrel, bark],
  'shoe-shop': [rolls, crates, bench],
};
const COVER: Readonly<Partial<Record<keyof typeof WORKSHOPS, 'straw'>>> = { pottery: 'straw', tannery: 'straw' };
/** Where the roof of each one ends at the right, and its middle and depth from front to back. */
const BODY: Readonly<Record<keyof typeof WORKSHOPS, readonly [end: number, z: number, depth: number]>> = {
  store: [2.8, -0.83, 2.8], carpentry: [2.3, -0.75, 2.6], pottery: [2.9, -0.75, 2.6], smithy: [2.5, -0.75, 2.8], butchery: [2.3, -0.75, 2.4], tannery: [3.1, -1, 2.4], 'shoe-shop': [2.2, -0.9, 2.2],
};
/** Room for one pile. */
const PILE = 1.35;

function pileUp(b: Builder, type: keyof typeof WORKSHOPS, from: number, to: number, z: number): void {
  const count = Math.max(1, Math.floor((to - from) / PILE));
  const goods = GOODS_OF[type];
  for (let i = 0; i < count; i++) b.at(from + ((to - from) * (i + 0.5)) / count, 0, z, 0, () => goods[i % goods.length]!(b));
}

export function buildWorkshop(type: keyof typeof WORKSHOPS, more = 0, baked = false): THREE.Object3D[] {
  const b = new Builder(createRng(type.length * 31));
  b.at(-more / 2, 0, 0, 0, () => {
    WORKSHOPS[type].draw(b);
    if (type === 'store') for (const { x, z } of TABLES) b.at(x, 0, z, 0, () => coffeeTable(b, baked));
  });
  if (more > 0.6) {
    const [end, z, depth] = BODY[type];
    const from = end - more / 2 + 0.45;
    const to = (PIECES[type].width + more) / 2 - 0.42;
    shelter(b, (from + to) / 2, z, to - from, depth * 0.92, COVER[type] ?? 'tile');
    pileUp(b, type, from + 0.1, to - 0.1, z - depth * 0.16);
  }
  return [b.mesh()];
}

/** A roof on posts leaning on a workshop, with the overflow of its trade under it. */
export function buildLeanTo(type: keyof typeof WORKSHOPS, width: number): THREE.Object3D[] {
  const b = new Builder(createRng(type.length * 17));
  const cover = COVER[type] ?? 'tile';
  const [back, front, high, low] = [-1.02, 0.82, 2.2, 1.72];
  const count = Math.max(2, Math.round(width / 2.4) + 1);
  for (let i = 0; i < count; i++) {
    const x = -width / 2 + 0.16 + ((width - 0.32) * i) / (count - 1);
    b.box(0.15, high, 0.15, DARK_WOOD, x, high / 2, back).box(0.15, low, 0.15, DARK_WOOD, x, low / 2, front).beam([x, high, back], [x, low, front], 0.06, WOOD[1]);
  }
  for (const [y, z] of [[high, back], [low, front]] as const) b.box(width - 0.1, 0.13, 0.13, DARK_WOOD, 0, y, z);
  b.slope([-width / 2, high + 0.16, back - 0.08], [width, 0, 0], [0, low - high - 0.16, front - back + 0.34], cover === 'tile' ? TILE : STRAW, cover);
  pileUp(b, type, -width / 2 + 0.2, width / 2 - 0.2, -0.3);
  return [b.mesh()];
}
