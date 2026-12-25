import * as THREE from 'three';
import { BLUE, BRASS, CLOTH, DARK_WOOD, FLOWER, FRESH, LIME, OLD_WOOD, PANE, STONE, STRAW, WOOD } from './colors';
import { boards, disc, pot } from './shapes';
import type { Brush, Piece, Vec3 } from './types';
import { door, FLOOR, pane, shell, sign, step } from './village';

const RED = '#c8433a';
const BOOKS = [RED, '#3f7f5a', BLUE, '#e6b04a', '#8f63c7', '#8a4a2c'] as const;

/** Where the children go in these pieces, for whoever moves them. */
export const PLAY = {
  /** Two seats that hang from `y`, `rope` metres long, and swing along z. */
  swings: { xs: [-2.55, -1.55], y: 2.4, z: -0.7, rope: 1.9 },
  /** Along x; the seats are `out` metres to each side. */
  seesaw: { x: 1.75, y: 0.62, z: -1.05, out: 1.15 },
  /** Hopscotch, from its first square to the sky. */
  hopscotch: { from: -1.9, to: 1.7, z: 1.55 },
  /** Half of the ball field. */
  field: { x: 5.2, z: 3.1 },
  /** Two benches before the library, with two places each. */
  readers: [-2.35, -1.6, 1.6, 2.35], bench: 2.3,
} as const;

/** Spines of books in a row, standing on `y`. */
function books(b: Brush, x: number, y: number, z: number, count: number, seed = 0): void {
  for (let i = 0; i < count; i++) {
    const h = 0.17 + ((i * 7 + seed) % 4) * 0.018;
    b.box(0.045, h, 0.13, BOOKS[(i * 5 + seed) % BOOKS.length]!, x + (i - (count - 1) / 2) * 0.05, y + h / 2, z);
  }
}

/** Lies just under the grass, where the feet wear it away, and gives the picture of the piece its ground. */
const bareEarth = (b: Brush, w: number, d: number): void => { b.box(w, 0.06, d, '#cf8f5f', 0, -0.13, 0, 0); };

const library: Piece = {
  name: 'Biblioteca', group: 'village', kind: 'yard', width: 6.8, depth: 6.2, styles: ['Verde', 'Azul', 'Barro'],
  parts: ({ style }) => [{ draw: (b) => {
    const [wall, trim] = [['#efe0b4', '#3f7f5a'], ['#f5ecd9', '#2f6fb0'], ['#eab3a0', '#8a4a35']][style]! as [string, string];
    const front = 1.45;
    shell(b, { w: 6.2, d: 4.2, h: 3.1, wall, trim, z: -0.65 });
    door(b, 0, FLOOR, front, 1.1, 2.05, trim);
    step(b, 0, front, 1.7);
    // Wide windows with the shelves showing behind them.
    for (const x of [-1.95, 1.95]) {
      b.box(1.62, 1.6, 0.08, trim, x, FLOOR + 1.6, front).box(1.42, 1.4, 0.05, PANE, x, FLOOR + 1.6, front + 0.03, 0);
      for (const y of [0.92, 1.38, 1.84]) { b.box(1.42, 0.05, 0.12, WOOD[1], x, FLOOR + y, front + 0.06); books(b, x - 0.35, FLOOR + y + 0.02, front + 0.07, 12, y > 1 ? 3 : 0); books(b, x + 0.42, FLOOR + y + 0.02, front + 0.07, 8, 5); }
      b.box(1.8, 0.09, 0.24, STONE[2], x, FLOOR + 0.72, front + 0.08);
    }
    // An open book, hung beside the door.
    sign(b, -0.82, FLOOR + 2.4, front, LIME, () => { for (const s of [-1, 1]) for (const t of [-1, 1]) { b.box(0.02, 0.3, 0.2, trim, s * 0.045, 0, t * 0.105).box(0.02, 0.24, 0.17, '#fffaf0', s * 0.055, 0.02, t * 0.1); for (const y of [-0.04, 0.03, 0.1]) b.box(0.01, 0.018, 0.11, OLD_WOOD[1], s * 0.067, y, t * 0.1); } });
    for (const s of [-1, 1]) b.at(s * 3.1, 0, -0.65, (s * Math.PI) / 2, () => { for (const x of [-1, 1]) pane(b, x, FLOOR + 1.6, 0, 0.75, 1.2, trim, false); });
    b.at(0, 0, -2.75, Math.PI, () => { for (const x of [-1.9, 0, 1.9]) pane(b, x, FLOOR + 1.6, 0, 0.75, 1.2, trim); });
    for (const s of [-1, 1]) {
      const x = s * 1.98;
      boards(b, x, 0.46, PLAY.bench, 1.6, 0.36, WOOD);
      for (const t of [-0.65, 0.65]) b.box(0.09, 0.42, 0.3, DARK_WOOD, x + t, 0.21, PLAY.bench);
    }
    // A pile left on the step, and a pot by the door.
    for (let i = 0; i < 4; i++) b.at(-0.95, 0.045 + i * 0.07, front + 0.35, i * 0.35, () => b.box(0.3, 0.06, 0.22, BOOKS[i]!, 0, 0, 0));
    pot(b, 0.98, 0, front + 0.4, 0.17); b.ball(0.2, FRESH[0], 0.98, 0.42, front + 0.4, [1, 0.8, 1], 0);
    for (let i = 0; i < 5; i++) b.ball(0.05, FLOWER[style]!, 0.98 + Math.cos(i * 1.3) * 0.14, 0.54, front + 0.4 + Math.sin(i * 1.3) * 0.14, [1, 1, 1], 0);
  } }],
  spots: [{ x: -1.6, z: 2.95, turn: Math.PI, chore: 'rest' }],
};

const ballField: Piece = {
  name: 'Campinho', group: 'village', kind: 'yard', width: 12, depth: 7.6,
  parts: () => [{ draw: (b) => {
    bareEarth(b, 11.8, 7.4);
    // Goals of bamboo, tied with vine.
    for (const s of [-1, 1]) {
      const x = s * 5.6;
      for (const z of [-1.25, 1.25]) { b.beam([x, -0.1, z], [x, 1.75, z], 0.05, '#c9b55c', 6).beam([x + s * 0.32, -0.05, z], [x, 1.1, z], 0.03, '#b39f4c', 5); for (const y of [0.45, 0.95, 1.4]) disc(b, 0.056, 0.03, '#8f7f3a', x, y, z, 7); disc(b, 0.075, 0.1, STRAW[1], x, 1.68, z, 7); }
      b.beam([x, 1.7, -1.45], [x, 1.7, 1.45], 0.048, '#d3c06a', 6);
    }
    // Rags at the corners.
    for (const [i, [x, z]] of ([[-5.6, -3.5], [5.6, -3.5], [-5.6, 3.5], [5.6, 3.5]] as const).entries()) {
      b.beam([x, -0.1, z], [x, 0.85, z], 0.022, OLD_WOOD[0], 5);
      b.triangles([x, 0.85, z, x, 0.6, z, x + 0.3, 0.72, z, x, 0.85, z, x + 0.3, 0.72, z, x, 0.6, z], CLOTH[i]!, 0.03);
    }
    // Logs for whoever comes to watch.
    for (const x of [-1.6, 1.6]) { b.beam([x - 0.95, 0.3, -3.45], [x + 0.95, 0.3, -3.45], 0.16, WOOD[1], 8); for (const t of [-0.6, 0.6]) b.box(0.16, 0.2, 0.34, DARK_WOOD, x + t, 0.08, -3.45); }
  } }],
  spots: [{ x: -2.6, z: 3.5, turn: Math.PI, chore: 'rest' }],
};

const playground: Piece = {
  name: 'Parquinho', group: 'village', kind: 'yard', width: 6.8, depth: 4.6,
  parts: () => {
    const { swings, seesaw, hopscotch } = PLAY;
    const middle = (swings.xs[0] + swings.xs[1]) / 2;
    return [{ draw: (b: Brush) => {
      bareEarth(b, 6.8, 4.6);
      for (const s of [-1, 1]) for (const t of [-0.75, 0.75]) b.beam([middle + s * 1.12, -0.1, swings.z + t], [middle + s * 1, swings.y + 0.04, swings.z], 0.07, DARK_WOOD, 6);
      b.beam([middle - 1.22, swings.y + 0.02, swings.z], [middle + 1.22, swings.y + 0.02, swings.z], 0.08, OLD_WOOD[1], 7);
      b.add(new THREE.CylinderGeometry(0.2, 0.24, 0.6, 9).rotateX(Math.PI / 2).translate(seesaw.x, 0.22, seesaw.z), OLD_WOOD[1], 0.08);
      for (const z of [-0.26, 0.26]) for (const s of [-1, 1]) b.beam([seesaw.x + s * 0.26, -0.05, seesaw.z + z], [seesaw.x, seesaw.y, seesaw.z + z], 0.045, DARK_WOOD);
      // Hopscotch in lime, laid thick enough for uneven ground.
      const { from, to, z } = hopscotch;
      const size = 0.48;
      const line = (x: number, w: number, at: number, d: number): void => { b.box(w, 0.12, d, LIME, x, -0.02, at, 0.02); };
      let x = from;
      for (const two of [false, true, false, true, false, false]) {
        const half = two ? size : size / 2;
        for (const t of [0, 1]) line(x + t * size, 0.05, z, half * 2);
        for (const s of two ? [-1, 0, 1] : [-1, 1]) line(x + size / 2, size, z + s * half, 0.05);
        x += size;
      }
      for (let i = 0; i < 8; i++) { const [a, c] = [(-0.5 + i / 8) * Math.PI, (-0.5 + (i + 1) / 8) * Math.PI]; b.beam([x + Math.cos(a) * 0.42, 0.02, z + Math.sin(a) * 0.42], [x + Math.cos(c) * 0.42, 0.02, z + Math.sin(c) * 0.42], 0.035, i % 2 ? BLUE : LIME, 4); }
      b.ball(0.06, BRASS, to - 1.4, 0.06, z + 0.1, [1.2, 0.6, 1], 0);
    } }, ...swings.xs.map((at, i) => ({ move: 'swing' as const, pivot: [at, swings.y, swings.z] as Vec3, draw: (b: Brush): void => {
      for (const s of [-1, 1]) b.beam([s * 0.25, 0, 0], [s * 0.25, -swings.rope, 0], 0.016, STRAW[1], 4);
      b.box(0.6, 0.05, 0.26, i ? BLUE : RED, 0, -swings.rope, 0);
    } })), { move: 'seesaw' as const, pivot: [seesaw.x, seesaw.y, seesaw.z] as Vec3, draw: (b: Brush): void => {
      b.box(2.7, 0.08, 0.28, WOOD[2], 0, 0, 0);
      for (const s of [-1, 1]) b.beam([s * 0.82, 0.03, 0], [s * 0.82, 0.3, 0], 0.025, DARK_WOOD).beam([s * 0.82, 0.3, -0.14], [s * 0.82, 0.3, 0.14], 0.025, DARK_WOOD).box(0.4, 0.03, 0.3, s > 0 ? BLUE : RED, s * seesaw.out, 0.05, 0);
    } }];
  },
  spots: [{ x: 2.9, z: 1.3, turn: -Math.PI / 2, chore: 'rest' }],
};

export const SCHOOL_YARD = { library, 'ball-field': ballField, playground } as const satisfies Record<string, Piece>;
