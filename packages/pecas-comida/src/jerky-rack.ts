import { DARK_WOOD, MEAT, OLD_WOOD, SALT, WOOD } from './colors';
import { barrel, bowl, jerky, sack, table } from './props';
import type { Brush, FoodPiece } from './types';

const HALF = 1.75;
const LINES = [{ y: 1.72, z: 0.32 }, { y: 2.12, z: -0.5 }] as const;

function frame(b: Brush): void {
  for (const { y, z } of LINES) {
    for (const x of [-HALF, 0.05, HALF]) {
      const lean = (b.rng() - 0.5) * 0.08;
      b.beam([x + lean, -0.15, z], [x, y - 0.03, z], 0.065, DARK_WOOD, 6);
      // The fork that holds the pole.
      for (const s of [-1, 1]) b.beam([x, y - 0.07, z], [x, y + 0.14, z + s * 0.11], 0.04, DARK_WOOD);
    }
    b.beam([-HALF - 0.28, y, z], [HALF + 0.28, y + 0.03, z], 0.042, OLD_WOOD[2], 6);
  }
  for (const x of [-HALF, HALF]) b.beam([x, LINES[0].y - 0.35, LINES[0].z], [x, LINES[1].y - 0.35, LINES[1].z], 0.04, OLD_WOOD[0]);

  // Where the sheets are opened and salted.
  table(b, 2.45, 0.1, 0.72, 1.15, 0.78, WOOD);
  b.box(0.5, 0.05, 0.5, MEAT[1], 2.45, 0.81, -0.12).box(0.36, 0.03, 0.34, SALT, 2.43, 0.845, -0.12, 0.03);
  bowl(b, 2.45, 0.78, 0.43, 0.18, SALT);
  sack(b, 2.35, 0, 0.98, 0.85, SALT);
  barrel(b, -2.45, -0.25, 0.27, 0.7);
}

function food(b: Brush, fill: number): void {
  LINES.forEach(({ y, z }, row) => {
    const n = 5;
    const many = Math.round(n * Math.min(1, fill * (row ? 1 : 1.3)));
    for (let i = 0; i < many; i++) {
      const x = -HALF + 0.38 + i * ((HALF * 2 - 0.76) / (n - 1)) * 0.99;
      jerky(b, x, y + 0.03, z, 0.48 + b.rng() * 0.2, 0.72 + b.rng() * 0.42, 0.5 + b.rng() * 0.3);
    }
  });
}

/** "Varal de carne de sol": salted beef sheets in the breeze. */
export const jerkyRack: FoodPiece = {
  type: 'jerky-rack',
  name: 'Varal de carne',
  width: 5.6,
  depth: 2.4,
  parts: (fill) => [{ draw: frame }, { draw: (b) => food(b, fill), as: 'hanging', top: 2.1 }],
  work: [{ x: 0.5, z: 1, turn: Math.PI, chore: 'reach' }],
  entry: { x: 0.4, z: 1.6 },
  smoke: [],
};
