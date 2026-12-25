import * as THREE from 'three';
import type { Builder } from './builder';
import { CLAY, DARK_WOOD, INSIDE, OLD_WOOD, STRAW, TILE, WOOD } from './palette';

/** Four posts and a roof with its ridge along x. */
export function shelter(b: Builder, x: number, z: number, w: number, d: number, kind: 'tile' | 'straw'): void {
  const top = 2.45;
  const rise = d * 0.3;
  for (const s of [-1, 1]) {
    for (const t of [-1, 1]) b.box(0.18, top, 0.18, DARK_WOOD, x + (s * w) / 2, top / 2, z + (t * d) / 2);
    b.box(0.14, 0.16, d + 0.3, DARK_WOOD, x + (s * w) / 2, top - 0.04, z).box(w + 0.4, 0.16, 0.14, DARK_WOOD, x, top + 0.06, z + (s * d) / 2);
    b.triangles([x + (s * w) / 2, top, z - d / 2, x + (s * w) / 2, top, z + d / 2, x + (s * w) / 2, top + rise, z], OLD_WOOD[1], 0.08);
    b.slope([x - w / 2 - 0.4, top + rise + 0.14, z], [w + 0.8, 0, 0], [0, -rise - 0.28, s * (d / 2 + 0.45)], kind === 'tile' ? TILE : STRAW, kind);
  }
  b.add(new THREE.CylinderGeometry(0.17, 0.19, w + 0.86, 6).rotateZ(Math.PI / 2).translate(x, top + rise + 0.19, z), kind === 'tile' ? TILE[1] : STRAW[2], 0.06);
}

export function table(b: Builder, x: number, z: number, w: number, d: number, h: number): void {
  b.box(w, 0.1, d, WOOD[2], x, h, z);
  for (const s of [-1, 1]) for (const t of [-1, 1]) b.box(0.1, h, 0.1, DARK_WOOD, x + s * (w / 2 - 0.1), h / 2, z + t * (d / 2 - 0.08));
}

/** A pot turned on the wheel: belly, neck and rim. */
export function clayPot(b: Builder, x: number, y: number, z: number, r: number, color: string = CLAY): void {
  b.ball(r, color, x, y + r * 0.85, z, [1, 0.95, 1], 1, 0.03);
  b.add(new THREE.CylinderGeometry(r * 0.62, r * 0.5, r * 0.5, 9).translate(x, y + r * 1.85, z), color).add(new THREE.CylinderGeometry(r * 0.48, r * 0.48, 0.03, 9).translate(x, y + r * 2.1, z), INSIDE, 0);
}

/** A sack with its mouth open and what it holds. */
export function sack(b: Builder, x: number, z: number, r: number, holds: string): void {
  b.ball(r, '#d9c49a', x, r * 0.85, z, [0.95, 1.1, 0.95], 1, 0.04).add(new THREE.CylinderGeometry(r * 0.8, r * 0.72, r * 0.35, 9).translate(x, r * 1.75, z), '#e6d5b0').add(new THREE.CylinderGeometry(r * 0.68, r * 0.68, 0.04, 9).translate(x, r * 1.93, z), holds, 0.08);
}

/** Five letters are all this place needs. Strokes on a grid of 2 by 4, from the bottom left. */
const STROKES: Readonly<Record<string, readonly (readonly [number, number, number, number])[]>> = {
  V: [[0, 4, 1, 0], [1, 0, 2, 4]],
  E: [[0, 0, 0, 4], [0, 4, 2, 4], [0, 2, 1.6, 2], [0, 0, 2, 0]],
  N: [[0, 0, 0, 4], [0, 4, 2, 0], [2, 0, 2, 4]],
  D: [[0, 0, 0, 4], [0, 4, 1.4, 4], [1.4, 4, 2, 3], [2, 3, 2, 1], [2, 1, 1.4, 0], [1.4, 0, 0, 0]],
  A: [[0, 0, 1, 4], [1, 4, 2, 0], [0.5, 1.5, 1.5, 1.5]],
};
export function letters(b: Builder, word: string, x: number, y: number, z: number): void {
  const [cell, step] = [0.06, 0.32];
  [...word].forEach((letter, i) => {
    const left = x + (i - (word.length - 1) / 2) * step - cell;
    for (const [x0, y0, x1, y1] of STROKES[letter] ?? []) b.beam([left + x0 * cell, y + (y0 - 2) * cell, z], [left + x1 * cell, y + (y1 - 2) * cell, z], 0.016, '#8f3b2c', 4);
  });
}
