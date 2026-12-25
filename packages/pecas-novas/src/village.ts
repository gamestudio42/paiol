import * as THREE from 'three';
import { BLUE, BRASS, CLAY, CLOTH, DARK_WOOD, FLOWER, FOAM, FRESH, INSIDE, IRON, LIME, LINEN, OLD_WOOD, PANE, STONE, STRAW, TILE, WATER, WOOD } from './colors';
import { around, basket, blossom, boards, bush, disc, footing, gable, heap, jar, pot, ring, sheet, TAU, wheel } from './shapes';
import type { Brush, Part, Piece, Vec3 } from './types';

/** Limewash and trim that go well together, for the houses of one street. */
const PAINTS = [['#f3dfb4', '#2f6fb0'], ['#eab3a0', '#3f7f5a'], ['#a9cfe0', '#c2583a'], ['#efc44a', '#3f6f8f'], ['#b5d6b0', '#8a4a35'], ['#f5ecd9', '#c2583a']] as const;
const PAINT_NAMES = ['Creme e azul', 'Rosa e verde', 'Céu e barro', 'Amarela e azul', 'Menta e marrom', 'Cal e barro'] as const;
export const FLOOR = 0.36;

/** A window with its frame, panes, open shutters and sill. `y` is its middle. */
export function pane(b: Brush, x: number, y: number, z: number, w: number, h: number, trim: string, shutters = true): void {
  b.box(w + 0.2, h + 0.2, 0.08, trim, x, y, z).box(w, h, 0.05, PANE, x, y, z + 0.03, 0);
  b.box(0.05, h, 0.04, LIME, x, y, z + 0.05).box(w, 0.05, 0.04, LIME, x, y + h * 0.12, z + 0.05).box(w + 0.32, 0.08, 0.2, STONE[2], x, y - h / 2 - 0.12, z + 0.06);
  if (shutters) for (const s of [-1, 1]) b.at(x + s * (w / 2 + 0.08), y, z + 0.05, s * -0.35, () => { b.box(w * 0.48, h + 0.06, 0.05, trim, s * w * 0.24, 0, 0.02); for (const t of [-0.25, 0.25]) b.box(w * 0.34, 0.05, 0.02, LIME, s * w * 0.24, t * h, 0.05); });
}

/** A door of two leaves with a glazed light above it, standing on `y`. */
export function door(b: Brush, x: number, y: number, z: number, w: number, h: number, trim: string): void {
  b.box(w + 0.24, h + 0.5, 0.08, LIME, x, y + (h + 0.5) / 2, z).box(w, h, 0.06, trim, x, y + h / 2, z + 0.03);
  b.box(w, 0.3, 0.05, PANE, x, y + h + 0.2, z + 0.03, 0).box(0.03, h, 0.03, DARK_WOOD, x, y + h / 2, z + 0.065);
  for (const s of [-1, 1]) for (const t of [0.28, 0.7]) b.box(w * 0.34, h * 0.26, 0.03, DARK_WOOD, x + s * w * 0.25, y + h * t, z + 0.055, 0.02).box(w * 0.28, h * 0.21, 0.03, trim, x + s * w * 0.25, y + h * t, z + 0.065);
  b.ball(0.035, BRASS, x + 0.06, y + h * 0.48, z + 0.09, [1, 1, 1], 0);
}

export interface Shell { w: number; d: number; h: number; wall: string; trim: string; rise?: number; z?: number }
/** Walls, corner posts, skirting, cornice and roof. The front wall stands at `z + d / 2`. */
export function shell(b: Brush, { w, d, h, wall, trim, rise = d * 0.27, z = 0 }: Shell): void {
  footing(b, w + 0.12, d + 0.12, FLOOR, 0, z);
  b.box(w, h, d, wall, 0, FLOOR + h / 2, z, 0.02);
  b.box(w + 0.05, 0.42, d + 0.05, trim, 0, FLOOR + 0.21, z, 0.03);
  for (const s of [-1, 1]) for (const t of [-1, 1]) b.box(0.22, h, 0.22, trim, s * (w / 2 - 0.08), FLOOR + h / 2, z + t * (d / 2 - 0.08), 0.03);
  for (const s of [-1, 1]) b.box(w + 0.2, 0.14, 0.2, LIME, 0, FLOOR + h - 0.02, z + s * (d / 2 + 0.03));
  gable(b, 0, FLOOR + h, z, w, d, rise, 'tile', wall);
}

export function step(b: Brush, x: number, z: number, w = 1.5): void {
  b.box(w, 0.36, 0.3, STONE[2], x, 0.0, z + 0.14).box(w + 0.2, 0.18, 0.34, STONE[0], x, 0.0, z + 0.42);
}

/** A board hung from an iron arm, square to the wall. */
export function sign(b: Brush, x: number, y: number, z: number, color: string, draw: () => void): void {
  b.beam([x, y + 0.36, z], [x, y + 0.36, z + 0.85], 0.022, IRON).beam([x, y + 0.05, z], [x, y + 0.36, z + 0.45], 0.014, IRON);
  b.box(0.05, 0.56, 0.62, DARK_WOOD, x, y, z + 0.48).box(0.07, 0.48, 0.54, color, x, y, z + 0.48);
  b.at(x, y, z + 0.48, 0, draw);
}

function awning(b: Brush, x: number, y: number, z: number, w: number, colors: readonly [string, string]): void {
  const n = Math.round(w / 0.3);
  for (let i = 0; i < n; i++) {
    const [x0, x1] = [x - w / 2 + (w / n) * i, x - w / 2 + (w / n) * (i + 1)];
    sheet(b, [x0, y, z, x1, y, z, x1, y - 0.4, z + 1, x0, y, z, x1, y - 0.4, z + 1, x0, y - 0.4, z + 1, x0, y - 0.4, z + 1, x1, y - 0.4, z + 1, (x0 + x1) / 2, y - 0.6, z + 1.01], colors[i % 2]!, 0.03);
  }
  for (const s of [-1, 1]) b.beam([x + (s * w) / 2, y - 0.75, z], [x + (s * w) / 2, y - 0.41, z + 0.97], 0.02, IRON);
}

const townHouse: Piece = {
  name: 'Casinha de rua', group: 'village', kind: 'yard', width: 5.2, depth: 5.6, styles: PAINT_NAMES,
  parts: ({ style }) => [{ draw: (b) => {
    const [wall, trim] = PAINTS[style]!;
    const front = 2.05;
    shell(b, { w: 4.9, d: 4.4, h: 2.9, wall, trim, z: -0.15 });
    door(b, -1.35, FLOOR, front, 0.95, 1.95, trim);
    for (const x of [0.25, 1.55]) pane(b, x, FLOOR + 1.45, front, 0.68, 1.1, trim, false);
    step(b, -1.35, front);
    for (const s of [-1, 1]) b.at((s * 4.9) / 2, 0, -0.15, (s * Math.PI) / 2, () => pane(b, 0, FLOOR + 1.45, 0, 0.7, 1, trim));
    b.at(0, 0, -2.35, Math.PI, () => { pane(b, -1.2, FLOOR + 1.45, 0, 0.7, 1, trim); b.box(0.95, 1.95, 0.08, trim, 1.1, FLOOR + 0.97, 0); });
    pot(b, 2.1, 0, 2.45, 0.17); b.ball(0.2, FRESH[0], 2.1, 0.42, 2.45, [1, 0.8, 1], 0);
  } }],
  spots: [{ x: -1.35, z: 2.95, turn: 0, chore: 'rest' }],
};

const sobrado: Piece = {
  name: 'Sobrado', group: 'village', kind: 'yard', width: 7, depth: 6.6, styles: PAINT_NAMES,
  parts: ({ style }) => [{ draw: (b) => {
    const [wall, trim] = PAINTS[style]!;
    const front = 2.45;
    const upper = FLOOR + 2.95;
    shell(b, { w: 6.6, d: 5.2, h: 5.6, wall, trim, z: -0.15, rise: 1.35 });
    b.box(6.72, 0.16, 5.32, LIME, 0, upper - 0.08, -0.15);
    door(b, 0, FLOOR, front, 1.15, 2.05, trim);
    for (const x of [-2.1, 2.1]) pane(b, x, FLOOR + 1.45, front, 0.8, 1.2, trim, false);
    step(b, 0, front, 1.8);
    // The balcony: three tall windows that open to an iron rail.
    boards(b, 0, upper + 0.02, front + 0.42, 5.9, 0.85, WOOD, 0.08);
    for (const x of [-2.1, 0, 2.1]) { pane(b, x, upper + 1.12, front, 0.8, 1.9, trim, false); b.beam([x, upper - 0.45, front + 0.03], [x, upper - 0.06, front + 0.72], 0.045, DARK_WOOD); }
    for (let i = 0; i <= 34; i++) b.beam([-2.9 + i * 0.1706, upper, front + 0.8], [-2.9 + i * 0.1706, upper + 0.78, front + 0.8], 0.013, IRON, 4);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) b.beam([s * 2.9, upper, front + 0.08 + i * 0.18], [s * 2.9, upper + 0.78, front + 0.08 + i * 0.18], 0.013, IRON, 4);
    for (const y of [upper + 0.12, upper + 0.8]) b.beam([-2.92, y, front + 0.8], [2.92, y, front + 0.8], 0.024, IRON).beam([-2.9, y, front], [-2.9, y, front + 0.8], 0.02, IRON).beam([2.9, y, front], [2.9, y, front + 0.8], 0.02, IRON);
    for (const s of [-1, 1]) b.at(s * 3.3, 0, -0.15, (s * Math.PI) / 2, () => { for (const x of [-1.3, 1.3]) { pane(b, x, FLOOR + 1.45, 0, 0.7, 1.1, trim); pane(b, x, upper + 1.2, 0, 0.7, 1.1, trim); } });
    b.at(0, 0, -2.75, Math.PI, () => { for (const x of [-1.9, 0, 1.9]) { pane(b, x, upper + 1.2, 0, 0.7, 1.1, trim); if (x) pane(b, x, FLOOR + 1.45, 0, 0.7, 1.1, trim); } b.box(0.95, 1.95, 0.08, trim, 0, FLOOR + 0.97, 0); });
    for (const [x, c] of [[-1.05, 0], [1.05, 1]] as const) { pot(b, x, upper + 0.02, front + 0.6, 0.12); b.ball(0.16, FRESH[c], x, upper + 0.32, front + 0.6, [1, 0.8, 1], 0); for (let i = 0; i < 5; i++) b.ball(0.05, FLOWER[c]!, x + Math.cos(i * 1.3) * 0.11, upper + 0.4, front + 0.6 + Math.sin(i * 1.3) * 0.11, [1, 1, 1], 0); }
  } }],
  spots: [{ x: 0, z: 3.2, turn: 0, chore: 'rest' }],
};

const school: Piece = {
  name: 'Escola', group: 'village', kind: 'yard', width: 9.2, depth: 7.4,
  parts: () => [{ draw: (b) => {
    const [wall, trim] = [LIME, '#2f6fb0'];
    const front = 1.95;
    shell(b, { w: 8.4, d: 4.8, h: 3.3, wall, trim, z: -0.45 });
    for (const x of [-3.2, -1.9, 1.9, 3.2]) pane(b, x, FLOOR + 1.7, front, 0.8, 1.5, trim, false);
    // The entrance: two pillars, a pediment and the little bell.
    step(b, 0, front + 0.95, 2.2);
    b.box(2.5, FLOOR + 0.02, 1, STONE[0], 0, FLOOR / 2, front + 0.5);
    door(b, 0, FLOOR, front, 1.25, 2.1, trim);
    for (const s of [-1, 1]) { disc(b, 0.13, 2.7, LIME, s * 1.02, FLOOR + 1.35, front + 0.82, 9, 0.02); b.box(0.36, 0.14, 0.36, STONE[2], s * 1.02, FLOOR + 0.07, front + 0.82).box(0.36, 0.14, 0.36, STONE[2], s * 1.02, FLOOR + 2.68, front + 0.82); }
    b.box(2.6, 0.24, 1.1, trim, 0, FLOOR + 2.86, front + 0.48);
    b.triangles([-1.25, FLOOR + 2.98, front + 0.98, 1.25, FLOOR + 2.98, front + 0.98, 0, FLOOR + 3.85, front + 0.98], LIME, 0.02);
    for (const s of [-1, 1]) b.slope([0, FLOOR + 3.98, front - 0.7], [0, 0, 1.85], [s * 1.5, -1.02, 0], TILE);
    // An open book over the door.
    for (const s of [-1, 1]) b.at(0, FLOOR + 3.3, front + 1.01, s * 0.3, () => b.box(0.34, 0.26, 0.03, '#fffaf0', s * 0.17, 0, 0).box(0.36, 0.28, 0.02, '#c2583a', s * 0.17, 0, -0.02));
    const y = FLOOR + 4.55;
    for (const x of [-0.32, 0.32]) for (const z of [-0.77, -0.13]) b.box(0.1, 1.1, 0.1, trim, x, y + 0.3, z);
    b.box(0.86, 0.3, 0.86, LIME, 0, y - 0.25, -0.45).add(new THREE.ConeGeometry(0.75, 0.6, 4).rotateY(Math.PI / 4).translate(0, y + 1.1, -0.45), TILE[1], 0.08);
    b.add(new THREE.CylinderGeometry(0.08, 0.2, 0.3, 10).translate(0, y + 0.45, -0.45), BRASS).ball(0.05, IRON, 0, y + 0.27, -0.45);
    for (const s of [-1, 1]) b.at(s * 4.2, 0, -0.45, (s * Math.PI) / 2, () => { for (const x of [-1.1, 1.1]) pane(b, x, FLOOR + 1.7, 0, 0.8, 1.4, trim, false); });
    b.at(0, 0, -2.85, Math.PI, () => { for (const x of [-2.8, 0, 2.8]) pane(b, x, FLOOR + 1.7, 0, 0.8, 1.4, trim); });
    // A bench for those who wait, and a slate left on it.
    boards(b, -2.6, 0.44, 2.7, 1.7, 0.34, WOOD); for (const x of [-3.2, -2]) b.box(0.1, 0.4, 0.3, DARK_WOOD, x, 0.2, 2.7);
    b.box(0.3, 0.02, 0.22, '#3c4a44', -2.3, 0.46, 2.7).box(0.18, 0.012, 0.02, '#fffaf0', -2.32, 0.475, 2.7);
    b.beam([3.9, 0, 3.1], [3.9, 4.6, 3.1], 0.05, LIME, 7).ball(0.09, BRASS, 3.9, 4.65, 3.1);
  } }, { as: 'hanging', top: 4.5, pivot: [3.9, 0, 3.1], draw: (b) => {
    b.box(1.15, 0.78, 0.015, '#3a8a4f', 0.62, 4.1, 0, 0.02);
    b.triangles([0.15, 4.1, 0.02, 0.62, 3.8, 0.02, 1.09, 4.1, 0.02, 0.15, 4.1, 0.02, 1.09, 4.1, 0.02, 0.62, 4.4, 0.02, 0.15, 4.1, -0.02, 0.62, 3.8, -0.02, 1.09, 4.1, -0.02, 0.15, 4.1, -0.02, 1.09, 4.1, -0.02, 0.62, 4.4, -0.02], '#f4cc3a', 0.02);
    b.add(new THREE.CylinderGeometry(0.15, 0.15, 0.06, 12).rotateX(Math.PI / 2).translate(0.62, 4.1, 0), '#2f5fa8', 0.02);
  } }],
  spots: [{ x: 0, z: 3.5, turn: 0, chore: 'rest' }, { x: -2.6, z: 2.7, turn: 0, chore: 'rest' }],
};

/** A shop of the street: the same house, with its goods outside. */
function shopHouse(b: Brush, wall: string, trim: string, cloth: readonly [string, string]): number {
  const front = 1.75;
  shell(b, { w: 5.8, d: 4.4, h: 3.1, wall, trim, z: -0.45 });
  door(b, 0, FLOOR, front, 1.15, 2.05, trim);
  for (const x of [-1.95, 1.95]) { b.box(1.42, 1.3, 0.08, trim, x, FLOOR + 1.42, front).box(1.22, 1.1, 0.05, PANE, x, FLOOR + 1.42, front + 0.03, 0); for (const t of [-0.3, 0.3]) b.box(0.04, 1.1, 0.04, LIME, x + t, FLOOR + 1.42, front + 0.05); b.box(1.6, 0.09, 0.4, WOOD[2], x, FLOOR + 0.74, front + 0.18); awning(b, x, FLOOR + 2.65, front + 0.05, 1.8, cloth); }
  step(b, 0, front, 1.8);
  for (const s of [-1, 1]) b.at(s * 2.9, 0, -0.45, (s * Math.PI) / 2, () => pane(b, 0, FLOOR + 1.5, 0, 0.75, 1.05, trim));
  b.at(0, 0, -2.65, Math.PI, () => { pane(b, -1.5, FLOOR + 1.5, 0, 0.75, 1.05, trim); pane(b, 1.5, FLOOR + 1.5, 0, 0.75, 1.05, trim); });
  return front;
}

const bakery: Piece = {
  name: 'Padaria', group: 'village', kind: 'yard', width: 6.2, depth: 6.4,
  parts: () => [{ draw: (b) => {
    const front = shopHouse(b, '#f3dfb4', '#9a4a30', ['#c8433a', '#f6efe0']);
    b.box(0.75, 1.9, 0.75, '#b8674a', 1.7, FLOOR + 4.1, -1.35, 0.05).box(0.9, 0.14, 0.9, STONE[2], 1.7, FLOOR + 5.08, -1.35);
    sign(b, -0.95, FLOOR + 2.5, front, LIME, () => { for (const s of [-1, 1]) b.ball(0.15, '#d49a4a', s * 0.045, 0, 0, [0.35, 0.75, 1.35], 1); });
    for (const x of [-1.95, 1.95]) for (let i = 0; i < 6; i++) b.ball(0.1, ['#d9a052', '#c98a45', '#e3b56a'][i % 3]!, x - 0.55 + i * 0.22, FLOOR + 0.84, front + 0.2, [0.85, 0.65, 1.5], 1);
    // Bread just out of the oven, on the table outside.
    boards(b, 1.95, 0.72, front + 0.95, 1.5, 0.55, WOOD); for (const x of [1.3, 2.6]) for (const z of [0.75, 1.15]) b.box(0.07, 0.68, 0.07, DARK_WOOD, x, 0.34, front + z);
    for (const [x, c] of [[1.5, '#c98a45'], [2, '#e3b56a'], [2.45, '#d9a052']] as const) { basket(b, x, 0.72, front + 0.95, 0.17); heap(b, x, 0.89, front + 0.95, 0.13, 0.065, 9, [c, '#d9a052']); }
    for (const [x, z] of [[-2.35, 0.95], [-1.95, 1.15]] as const) { b.ball(0.26, '#efe2c4', x, 0.24, front + z, [0.95, 1, 0.8], 1, 0.03).ball(0.1, '#dccaa0', x, 0.52, front + z, [1, 0.8, 1], 0); }
  } }],
  spots: [{ x: 1.95, z: 3.05, turn: Math.PI, chore: 'reach' }],
  smoke: [[1.7, FLOOR + 5.2, -1.35]],
};

const apothecary: Piece = {
  name: 'Botica', group: 'village', kind: 'yard', width: 6.2, depth: 6.4,
  parts: () => [{ draw: (b) => {
    const front = shopHouse(b, '#b5d6b0', '#3f7f5a', ['#3f7f5a', '#f6efe0']);
    sign(b, -0.95, FLOOR + 2.5, front, LIME, () => { for (const s of [-1, 1]) b.at(s * 0.045, 0, 0, 0, () => { b.box(0.02, 0.14, 0.24, '#3f7f5a', 0, -0.07, 0).box(0.02, 0.05, 0.3, '#3f7f5a', 0, 0.02, 0).beam([0, 0.02, 0.02], [0, 0.18, 0.12], 0.02, BRASS, 4); }); });
    const glass = ['#4f8fb8', '#c8433a', '#e6b04a', '#5a9a78', '#8a63b0'];
    for (const x of [-1.95, 1.95]) for (let i = 0; i < 6; i++) { const c = glass[(i + (x > 0 ? 2 : 0)) % 5]!; const px = x - 0.55 + i * 0.22; disc(b, 0.075, 0.2, c, px, FLOOR + 0.88, front + 0.2, 8, 0.02); disc(b, 0.03, 0.09, c, px, FLOOR + 1.02, front + 0.2, 7, 0.02); b.ball(0.035, BRASS, px, FLOOR + 1.09, front + 0.2, [1, 1, 1], 0); }
    for (const [x, c] of [[-2.35, '#8f63c7'], [-1.7, '#fff6e6'], [1.6, '#e2476a'], [2.3, '#f6c234']] as const) { pot(b, x, 0, front + 0.85, 0.18, CLAY); b.ball(0.24, FRESH[0], x, 0.46, front + 0.85, [1, 0.8, 1], 0); for (let i = 0; i < 7; i++) b.ball(0.05, c, x + Math.cos(i * 0.9) * 0.17, 0.58 + (i % 2) * 0.05, front + 0.85 + Math.sin(i * 0.9) * 0.17, [1, 1, 1], 0); }
  } }],
  spots: [{ x: 0, z: 2.8, turn: Math.PI, chore: 'reach' }],
};

const haberdashery: Piece = {
  name: 'Armarinho', group: 'village', kind: 'yard', width: 6.2, depth: 6.4,
  parts: () => [{ draw: (b) => {
    const front = shopHouse(b, '#eab3a0', '#6f4f86', ['#e6b04a', '#f6efe0']);
    sign(b, -0.95, FLOOR + 2.5, front, LIME, () => { for (const s of [-1, 1]) { b.add(new THREE.CylinderGeometry(0.1, 0.1, 0.02, 10).rotateZ(Math.PI / 2).translate(s * 0.045, 0.1, -0.12), '#c8433a').add(new THREE.CylinderGeometry(0.08, 0.08, 0.02, 10).rotateZ(Math.PI / 2).translate(s * 0.045, -0.09, 0.1), BLUE); b.beam([s * 0.05, -0.16, -0.14], [s * 0.05, 0.17, 0.12], 0.012, IRON, 4); } });
    for (const x of [-1.95, 1.95]) for (let i = 0; i < 5; i++) { const px = x - 0.5 + i * 0.25; disc(b, 0.05, 0.13, CLOTH[(i + (x > 0 ? 2 : 0)) % 6]!, px, FLOOR + 0.86, front + 0.2, 8); for (const t of [0.8, 0.93]) disc(b, 0.07, 0.02, WOOD[2], px, FLOOR + t, front + 0.2, 8); }
    // Rolls of cloth on trestles, with their ends let loose.
    for (const side of [-1, 1]) { const x = side * 1.95; for (const s of [-0.62, 0.62]) b.beam([x + s, 0, front + 0.7], [x + s, 0.72, front + 0.95], 0.035, DARK_WOOD).beam([x + s, 0, front + 1.25], [x + s, 0.72, front + 0.95], 0.035, DARK_WOOD); b.box(1.5, 0.05, 0.55, WOOD[1], x, 0.74, front + 0.95); for (let i = 0; i < 4; i++) { const c = CLOTH[(i * 2 + (side > 0 ? 1 : 0)) % 6]!; b.add(new THREE.CylinderGeometry(0.1, 0.1, 0.56, 9).rotateX(Math.PI / 2).translate(x - 0.54 + i * 0.36, 0.86, front + 0.95), c, 0.03).box(0.2, 0.5, 0.02, c, x - 0.54 + i * 0.36, 0.55, front + 1.24, 0.03); } }
  } }],
  spots: [{ x: 1.95, z: 3.05, turn: Math.PI, chore: 'reach' }],
};

const inn: Piece = {
  name: 'Pouso dos tropeiros', group: 'village', kind: 'yard', width: 9.4, depth: 7,
  parts: () => [{ draw: (b) => {
    const [wall, trim] = ['#e9d3a8', '#7a5232'];
    const front = 0.55;
    shell(b, { w: 8.8, d: 3.9, h: 2.8, wall, trim, z: -1.4, rise: 1.25 });
    for (const x of [-3, 0, 3]) door(b, x, FLOOR, front, 0.95, 1.85, trim);
    for (const x of [-1.5, 1.5]) pane(b, x, FLOOR + 1.35, front, 0.65, 0.85, trim, false);
    // A deep porch where the troop sleeps and hangs its harness.
    b.box(8.9, 0.24, 2.3, '#a9643c', 0, 0.06, front + 1.2, 0.04);
    for (let i = 0; i < 5; i++) b.beam([-4.25 + i * 2.125, 0, front + 2.25], [-4.25 + i * 2.125, 2.3, front + 2.25], 0.09, DARK_WOOD, 6);
    b.beam([-4.6, 2.32, front + 2.25], [4.6, 2.32, front + 2.25], 0.08, DARK_WOOD, 6);
    b.slope([-4.75, FLOOR + 2.75, front - 0.05], [9.5, 0, 0], [0, -0.75, 2.75], TILE);
    for (const [x, c, s] of [[-3.2, '#c8433a', '#f0c23b'], [3.2, '#3f7fbd', '#f6efe0']] as const) for (let i = 0; i < 9; i++) { const y = (t: number): number => 1.65 - Math.sin(Math.PI * t) * 0.85; const [t0, t1] = [i / 9, (i + 1) / 9]; for (const e of [-1, 1]) { const q = (t: number, k: number): Vec3 => [x - 0.9 + 1.8 * t, y(t) + k * 0.18, front + 1.15 + e * k * 0.38 * Math.sin(Math.PI * t)]; sheet(b, [...q(t0, 0), ...q(t1, 0), ...q(t1, 1), ...q(t0, 0), ...q(t1, 1), ...q(t0, 1)], i % 3 === 1 ? s : c, 0.05); } }
    for (const x of [-4.1, -2.3, 2.3, 4.1]) b.beam([x, 1.65, front + 1.15], [x > 0 ? (x > 3 ? 4.25 : 2.125) : x < -3 ? -4.25 : -2.125, 1.9, front + 2.2], 0.014, STRAW[1], 3);
    // Pack saddles and a coffee fire.
    for (const x of [-0.75, 0.75]) { b.box(0.75, 0.4, 0.5, '#8f5a35', x, 0.38, front + 0.7).box(0.8, 0.05, 0.54, DARK_WOOD, x, 0.6, front + 0.7).box(0.1, 0.42, 0.52, IRON, x, 0.38, front + 0.7); }
    for (const x of [-0.55, 0.55]) b.beam([x, 0.1, front + 2.95], [0, 1.25, front + 2.95], 0.03, OLD_WOOD[1]); b.beam([0, 0.1, front + 3.15], [0, 1.25, front + 2.95], 0.03, OLD_WOOD[1]).beam([0, 1.2, front + 2.95], [0, 0.68, front + 2.95], 0.012, IRON, 3).ball(0.16, IRON, 0, 0.52, front + 2.95, [1, 0.9, 1], 1);
    for (let i = 0; i < 7; i++) b.ball(0.09, STONE[i % 3]!, Math.cos((i / 7) * TAU) * 0.3, 0.05, front + 2.95 + Math.sin((i / 7) * TAU) * 0.26, [1, 0.8, 1], 0);
    for (const s of [-1, 1]) b.at(s * 4.4, 0, -1.4, (s * Math.PI) / 2, () => pane(b, 0, FLOOR + 1.4, 0, 0.7, 0.9, trim));
    b.at(0, 0, -3.35, Math.PI, () => { for (const x of [-2.6, 0, 2.6]) pane(b, x, FLOOR + 1.4, 0, 0.65, 0.85, trim); });
  } }, { as: 'flame', draw: (b) => { for (let i = 0; i < 7; i++) b.add(new THREE.ConeGeometry(0.06, 0.24 + (i % 3) * 0.06, 4).translate(Math.cos(i * 2.4) * 0.1, 0.16, 3.5 + Math.sin(i * 2.4) * 0.1), ['#ff7a1f', '#ffb32e', '#ffe27a'][i % 3]!); } }],
  spots: [{ x: -3.2, z: 1.75, turn: 0, chore: 'rest' }, { x: 0, z: 2.45, turn: 0, chore: 'feed' }],
  lights: [[0, 0.4, 3.5]], smoke: [[0, 0.9, 3.5]],
};

// ---- The square

const bandstand: Piece = {
  name: 'Coreto', group: 'village', kind: 'yard', width: 5.2, depth: 6.3,
  parts: () => [{ draw: (b) => {
    const n = 8;
    const at = (i: number, r: number): readonly [number, number] => [Math.cos(((i + 0.5) / n) * TAU) * r, Math.sin(((i + 0.5) / n) * TAU) * r];
    b.add(new THREE.CylinderGeometry(2.3, 2.38, 0.8, n).rotateY(Math.PI / 8).translate(0, 0.4, 0), LIME, 0.02).add(new THREE.CylinderGeometry(2.42, 2.42, 0.12, n).rotateY(Math.PI / 8).translate(0, 0.82, 0), STONE[2]).add(new THREE.CylinderGeometry(2.42, 2.45, 0.16, n).rotateY(Math.PI / 8).translate(0, 0.08, 0), STONE[1]);
    b.add(new THREE.CylinderGeometry(2.2, 2.2, 0.03, n).rotateY(Math.PI / 8).translate(0, 0.89, 0), '#b8674a', 0.04);
    for (let i = 0; i < n; i++) {
      const [x, z] = at(i, 2.12);
      const [nx, nz] = at(i + 1, 2.12);
      b.beam([x, 0.85, z], [x, 3.35, z], 0.055, '#3f7f5a', 7).ball(0.1, BRASS, x, 3.3, z, [1, 0.7, 1]).box(0.2, 0.16, 0.2, '#3f7f5a', x, 0.95, z);
      b.beam([x, 3.38, z], [nx, 3.38, nz], 0.06, '#3f7f5a');
      // Lace under the eaves.
      for (let k = 1; k < 6; k++) { const t = k / 6; const [px, pz] = [x + (nx - x) * t, z + (nz - z) * t]; b.beam([px, 3.36, pz], [px, 3.2 - Math.abs(t - 0.5) * 0.36, pz], 0.022, LIME, 4); }
      if (i === 1) continue;
      for (const y of [1.05, 1.62]) b.beam([x, y, z], [nx, y, nz], 0.03, '#3f7f5a');
      for (let k = 1; k < 7; k++) { const t = k / 7; b.beam([x + (nx - x) * t, 1.05, z + (nz - z) * t], [x + (nx - x) * t, 1.62, z + (nz - z) * t], 0.014, LIME, 4); }
    }
    b.add(new THREE.ConeGeometry(2.75, 1.15, n, 1, true).rotateY(Math.PI / 8).translate(0, 3.98, 0), '#c2583a', 0.08).add(new THREE.CylinderGeometry(0.6, 0.72, 0.35, n).rotateY(Math.PI / 8).translate(0, 4.45, 0), LIME, 0.02).add(new THREE.ConeGeometry(0.88, 0.6, n).rotateY(Math.PI / 8).translate(0, 4.92, 0), '#c2583a', 0.08);
    for (let i = 0; i < n; i++) { const [x, z] = at(i, 2.75); b.beam([x, 3.42, z], [x * 0.22, 4.44, z * 0.22], 0.045, TILE[1], 5); }
    b.beam([0, 5.1, 0], [0, 5.65, 0], 0.025, BRASS).ball(0.09, BRASS, 0, 5.35, 0);
    for (let i = 0; i < 4; i++) b.box(1.25, 0.21, 0.3, STONE[i % 3]!, 0, 0.72 - i * 0.2, 2.2 + i * 0.27);
    for (const [x, z] of [[-0.8, -0.7], [0.1, -1], [0.95, -0.55]] as const) { disc(b, 0.19, 0.05, WOOD[2], x, 1.34, z, 10); for (let k = 0; k < 3; k++) b.beam([x, 1.33, z], [x + Math.cos(k * 2.1) * 0.2, 0.9, z + Math.sin(k * 2.1) * 0.2], 0.022, DARK_WOOD); }
  } }],
  spots: [{ x: 0, z: -0.2, turn: 0, chore: 'rest' }],
};

const fountain: Piece = {
  name: 'Chafariz', group: 'village', kind: 'yard', width: 3.8, depth: 3.8,
  parts: () => [{ draw: (b) => {
    const ringOf = (r: number, inner: number, h: number, y: number, color: string): void => { b.add(new THREE.LatheGeometry([[inner, 0], [r, 0], [r * 1.03, h * 0.8], [r * 1.06, h], [inner, h], [inner, 0]].map(([x, z]) => new THREE.Vector2(x!, z!)), 16).translate(0, y, 0), color, 0.05); };
    disc(b, 1.88, 0.14, STONE[1], 0, 0.02, 0, 16);
    ringOf(1.55, 1.32, 0.6, 0.06, STONE[2]);
    disc(b, 1.33, 0.05, WATER, 0, 0.48, 0, 16, 0.02);
    b.add(new THREE.LatheGeometry([[0.3, 0], [0.2, 0.3], [0.16, 0.85], [0.25, 1.05]].map(([x, y]) => new THREE.Vector2(x!, y!)), 10).translate(0, 0.45, 0), STONE[0], 0.05);
    b.add(new THREE.LatheGeometry([[0.12, 0], [0.62, 0.17], [0.74, 0.3], [0.68, 0.3], [0.1, 0.12]].map(([x, y]) => new THREE.Vector2(x!, y!)), 14).translate(0, 1.42, 0), STONE[2], 0.05);
    disc(b, 0.66, 0.02, WATER, 0, 1.68, 0, 14, 0);
    b.add(new THREE.LatheGeometry([[0.13, 0], [0.08, 0.3], [0.17, 0.42], [0.1, 0.6], [0, 0.78]].map(([x, y]) => new THREE.Vector2(x!, y!)), 9).translate(0, 1.6, 0), STONE[0], 0.05);
    // Four spouts that fall from the upper bowl.
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + 0.4;
      const at = (t: number): Vec3 => [Math.cos(a) * (0.7 + t * 0.34), 1.74 - t * t * 1.24, Math.sin(a) * (0.7 + t * 0.34)];
      for (let k = 0; k < 5; k++) b.beam(at(k / 5), at((k + 1) / 5), 0.035, k % 2 ? '#a5d6e0' : '#c3e6ec', 5);
      const [x, , z] = at(1);
      for (let k = 0; k < 4; k++) b.ball(0.07, FOAM, x + Math.cos(k * 1.6) * 0.1, 0.52, z + Math.sin(k * 1.6) * 0.1, [1.2, 0.5, 1.2], 0);
      b.beam([0, 2.02, 0], [Math.cos(a) * 0.3, 1.72, Math.sin(a) * 0.3], 0.022, '#c3e6ec', 4);
    }
    jar(b, 1.62, 0.09, 0.85, 0.15);
  } }],
  spots: [{ x: 0.9, z: 1.75, turn: Math.PI + 0.5, chore: 'reach' }],
};

const streetLamp: Piece = {
  name: 'Lampião de rua', group: 'village', kind: 'charm', width: 0.7, depth: 0.7, styles: ['Verde', 'Preto'],
  parts: ({ style }) => [{ draw: (b) => {
    const iron = style ? '#3a3634' : '#35614c';
    b.add(new THREE.LatheGeometry([[0.24, 0], [0.24, 0.16], [0.14, 0.24], [0.12, 0.6], [0.075, 0.72], [0.06, 2.3], [0.1, 2.36], [0.05, 2.46]].map(([x, y]) => new THREE.Vector2(x!, y!)), 9), iron, 0.06);
    ring(b, 0.085, 0.025, BRASS, 0, 0.74, 0, 9);
    b.beam([-0.26, 2.2, 0], [0.26, 2.2, 0], 0.02, iron).ball(0.035, BRASS, -0.27, 2.2, 0, [1, 1, 1], 0).ball(0.035, BRASS, 0.27, 2.2, 0, [1, 1, 1], 0);
    b.add(new THREE.CylinderGeometry(0.19, 0.11, 0.38, 6).translate(0, 2.68, 0), '#ffe2a0', 0);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; b.beam([Math.sin(a) * 0.115, 2.48, Math.cos(a) * 0.115], [Math.sin(a) * 0.2, 2.88, Math.cos(a) * 0.2], 0.012, iron, 4); }
    b.add(new THREE.ConeGeometry(0.27, 0.2, 6).translate(0, 2.97, 0), iron, 0.06).ball(0.045, BRASS, 0, 3.1, 0, [1, 1.3, 1], 0);
  } }],
  lights: [[0, 2.7, 0]],
};

const squareBench: Piece = {
  name: 'Banco da praça', group: 'village', kind: 'charm', width: 1.9, depth: 0.8, styles: ['Madeira', 'Verde', 'Azul'],
  parts: ({ style }) => [{ draw: (b) => {
    const wood = [WOOD, ['#5a9a78', '#4d8968'], ['#3f7fbd', '#356fa8']][style]!;
    for (const x of [-0.72, 0.72]) {
      b.beam([x, 0, 0.26], [x, 0.44, 0.22], 0.03, IRON).beam([x, 0, -0.26], [x, 0.44, -0.18], 0.03, IRON).beam([x, 0.44, 0.26], [x, 0.44, -0.2], 0.026, IRON).beam([x, 0.44, -0.18], [x, 0.94, -0.33], 0.026, IRON).beam([x, 0.66, 0.24], [x, 0.68, -0.24], 0.024, IRON).beam([x, 0.44, 0.22], [x, 0.66, 0.24], 0.022, IRON);
      b.add(new THREE.TorusGeometry(0.075, 0.016, 4, 9).rotateY(Math.PI / 2).translate(x, 0.24, 0.02), IRON).add(new THREE.TorusGeometry(0.05, 0.016, 4, 8).rotateY(Math.PI / 2).translate(x, 0.67, 0.27), IRON);
    }
    for (let i = 0; i < 4; i++) b.box(1.75, 0.045, 0.095, wood[i % wood.length]!, 0, 0.48, 0.2 - i * 0.115);
    for (let i = 0; i < 3; i++) b.add(new THREE.BoxGeometry(1.75, 0.1, 0.04).rotateX(-0.29).translate(0, 0.62 + i * 0.13, -0.22 - i * 0.038), wood[(i + 1) % wood.length]!);
  } }],
  spots: [{ x: -0.4, z: 0.05, turn: 0, chore: 'rest' }, { x: 0.4, z: 0.05, turn: 0, chore: 'rest' }],
};

const GOODS = ['Frutas', 'Verduras', 'Panos', 'Louça de barro', 'Flores'] as const;
const marketStall: Piece = {
  name: 'Banca de feira', group: 'village', kind: 'yard', width: 2.8, depth: 2.4, styles: GOODS,
  parts: ({ style }) => {
    const color = ['#c8433a', '#3f8f5a', '#3f6fb0', '#e6b04a', '#d8648f'][style]!;
    const parts: Part[] = [{ draw: (b) => {
      for (const s of [-1, 1]) { b.beam([s * 1.2, 0, 0.75], [s * 1.2, 2, 0.75], 0.045, WOOD[0]).beam([s * 1.2, 0, -0.85], [s * 1.2, 2.45, -0.85], 0.045, WOOD[0]).beam([s * 1.2, 2, 0.75], [s * 1.2, 2.45, -0.85], 0.035, WOOD[1]); }
      const n = 9;
      for (let i = 0; i < n; i++) { const [x0, x1] = [-1.35 + 0.3 * i, -1.05 + 0.3 * i]; const c = i % 2 ? LINEN : color; sheet(b, [x0, 2.52, -1, x1, 2.52, -1, x1, 1.98, 1, x0, 2.52, -1, x1, 1.98, 1, x0, 1.98, 1, x0, 1.98, 1, x1, 1.98, 1, (x0 + x1) / 2, 1.75, 1.02], c, 0.03); }
      // The counter leans so that everything shows.
      b.at(0, 0, 0, 0, () => { for (let i = 0; i < 5; i++) b.box(2.35, 0.05, 0.215, WOOD[i % 3]!, 0, 0.95 - i * 0.06, -0.3 + i * 0.22); });
      b.box(2.3, 0.5, 0.03, color, 0, 0.42, 0.68).box(2.35, 0.1, 0.05, WOOD[2], 0, 0.72, 0.7);
      for (const s of [-1, 1]) for (const z of [-0.35, 0.6]) b.box(0.07, z > 0 ? 0.7 : 0.92, 0.07, DARK_WOOD, s * 1.1, z > 0 ? 0.35 : 0.46, z);
      const top = (z: number): number => 0.9 - z * 0.273;
      if (style <= 1) {
        const kinds: readonly (readonly [string, string, number, Vec3])[] = style === 0
          ? [['#f59a23', '#f0851c', 0.085, [1, 1, 1]], ['#e8d44e', '#c9c04a', 0.08, [1, 1.1, 1]], ['#d9583f', '#c93a38', 0.09, [1, 1, 1]], ['#f0cf3c', '#e0cd42', 0.05, [1, 1, 3]], ['#4a2a5c', '#5d3670', 0.05, [1, 1, 1]], ['#7fb83f', '#94c653', 0.09, [0.9, 0.9, 1.3]]]
          : [['#8fc65a', '#a5d24d', 0.13, [1, 0.8, 1]], ['#e85a30', '#e0402c', 0.08, [1, 0.85, 1]], ['#ee8d28', '#d9762a', 0.045, [1, 1, 3]], ['#6fae7a', '#83be86', 0.13, [1, 0.85, 1]], ['#6a3a78', '#7d4a8c', 0.07, [0.9, 0.9, 1.8]], ['#f4ecd8', '#e8dcc0', 0.07, [1, 1, 1]]];
        kinds.forEach(([a, c, r, scale], i) => {
          const [x, z] = [-0.78 + (i % 3) * 0.78, i < 3 ? -0.12 : 0.36];
          b.box(0.7, 0.13, 0.42, OLD_WOOD[i % 3]!, x, top(z) + 0.08, z).box(0.63, 0.03, 0.36, INSIDE, x, top(z) + 0.135, z, 0);
          const [cols, rows] = [Math.max(2, Math.floor(0.6 / (r * 2 * scale[0]))), Math.max(1, Math.floor(0.36 / (r * 2 * Math.min(scale[2], 2.4))))];
          for (let q = 0; q < cols * rows; q++) b.ball(r, q % 3 ? a : c, x - 0.3 + (0.6 / cols) * ((q % cols) + 0.5), top(z) + 0.15 + r * 0.5, z - 0.17 + (0.34 / rows) * (Math.floor(q / cols) + 0.5), scale, 0, 0.08);
        });
      }
      if (style === 2) { for (let i = 0; i < 8; i++) { const x = -0.98 + i * 0.28; b.add(new THREE.CylinderGeometry(0.1, 0.1, 0.72, 9).rotateX(Math.PI / 2 + 0.27).translate(x, top(0.12) + 0.13, 0.12), CLOTH[(i * 2 + (i > 2 ? 1 : 0)) % 6]!, 0.03); } b.beam([-1.2, 1.95, -0.75], [1.2, 1.95, -0.75], 0.02, WOOD[1]); for (let i = 0; i < 6; i++) b.box(0.32, 0.75, 0.02, CLOTH[(i + 3) % 6]!, -0.95 + i * 0.38, 1.56, -0.75, 0.03); }
      if (style === 3) for (let i = 0; i < 13; i++) { const [x, z] = [-0.98 + (i % 5) * 0.48 + (i > 4 && i < 9 ? 0.24 : 0), i < 5 ? -0.22 : i < 9 ? 0.12 : 0.45]; if (i >= 9 && x > 1.1) continue; jar(b, x, top(z), z, [0.12, 0.09, 0.14, 0.1][i % 4]!, [CLAY, '#c07a50', '#a55a38', '#d7ccb0'][i % 4]!, [1.2, 0.8, 1, 1.35][i % 4]!); }
      if (style === 4) for (let i = 0; i < 9; i++) pot(b, -0.95 + (i % 5) * 0.47 + (i > 4 ? 0.23 : 0), top(i < 5 ? -0.15 : 0.35) + 0.02, i < 5 ? -0.15 : 0.35, 0.13, i % 3 ? CLAY : '#aeb4b2');
      basket(b, 1.05, 0, 1, 0.22, style === 1 ? '#8fc65a' : style === 0 ? '#f59a23' : undefined);
    } }];
    if (style === 4) parts.push({ grow: (p) => { for (let i = 0; i < 9; i++) { const [x, z] = [-0.95 + (i % 5) * 0.47 + (i > 4 ? 0.23 : 0), i < 5 ? -0.15 : 0.35]; const y = 0.9 - z * 0.273 + 0.2; const crown = bush(p, x, y, z, 0.13, FRESH); for (const q of around(crown, 9, i, 1.15, 0.05)) blossom(p, q, 0.07, FLOWER[i % 6]!, '#f4e6a0', 5, 4); } } });
    return parts;
  },
  spots: [{ x: 0, z: 1.35, turn: Math.PI, chore: 'reach' }, { x: 0, z: -0.65, turn: 0, chore: 'reach' }],
};

const noticeBoard: Piece = {
  name: 'Quadro de avisos', group: 'village', kind: 'charm', width: 1.9, depth: 0.9,
  parts: () => [{ draw: (b) => {
    for (const s of [-1, 1]) b.box(0.1, 1.95, 0.1, DARK_WOOD, s * 0.72, 0.95, 0);
    b.box(1.4, 0.95, 0.06, WOOD[1], 0, 1.3, 0).box(1.5, 0.08, 0.1, DARK_WOOD, 0, 1.8, 0).box(1.5, 0.08, 0.1, DARK_WOOD, 0, 0.82, 0);
    b.slope([-0.95, 2.18, 0], [1.9, 0, 0], [0, -0.24, 0.42], TILE).slope([-0.95, 2.18, 0], [1.9, 0, 0], [0, -0.24, -0.42], TILE);
    for (const [x, y, w, h, c] of [[-0.42, 1.45, 0.36, 0.44, '#fffaf0'], [0.02, 1.5, 0.3, 0.3, '#f3dfb4'], [0.42, 1.36, 0.34, 0.5, '#fffaf0'], [-0.02, 1.08, 0.38, 0.26, '#f4e6c4'], [-0.46, 1.02, 0.26, 0.2, '#e8c3b0']] as const) { b.box(w, h, 0.012, c, x, y, 0.04, 0.02).ball(0.018, '#c8433a', x, y + h / 2 - 0.03, 0.05, [1, 1, 1], 0); for (let i = 0; i < 3; i++) b.box(w * (0.7 - (i % 2) * 0.15), 0.018, 0.006, '#7a6a58', x, y + h * 0.18 - i * h * 0.2, 0.05); }
  } }],
  spots: [{ x: 0, z: 0.8, turn: Math.PI, chore: 'rest' }],
};

const handPump: Piece = {
  name: 'Bomba de água', group: 'village', kind: 'charm', width: 1.4, depth: 1.5,
  parts: () => [{ draw: (b) => {
    const iron = '#35614c';
    disc(b, 0.42, 0.18, STONE[2], 0, 0.07, -0.3, 10);
    b.add(new THREE.LatheGeometry([[0.15, 0], [0.1, 0.1], [0.09, 0.85], [0.14, 0.9], [0.14, 1.12], [0.05, 1.22]].map(([x, y]) => new THREE.Vector2(x!, y!)), 9).translate(0, 0.14, -0.3), iron, 0.05);
    b.beam([0, 1, -0.22], [0, 0.98, 0.08], 0.045, iron, 6).beam([0, 0.98, 0.08], [0, 0.88, 0.12], 0.04, iron, 6).beam([0, 1.32, -0.3], [0.04, 1.42, -0.42], 0.022, iron).beam([0.04, 1.42, -0.42], [0.5, 0.95, -0.72], 0.025, iron).ball(0.045, BRASS, 0.5, 0.94, -0.72);
    b.box(0.05, 0.45, 0.05, '#c3e6ec', 0, 0.66, 0.12, 0);
    disc(b, 0.2, 0.28, OLD_WOOD[2], 0, 0.2, 0.14, 10, 0.08, 0.16); disc(b, 0.17, 0.02, WATER, 0, 0.33, 0.14, 10, 0); ring(b, 0.195, 0.012, IRON, 0, 0.26, 0.14);
    b.box(1.1, 0.12, 0.85, STONE[0], 0, 0.0, 0.18);
  } }],
  spots: [{ x: 0.5, z: 0.75, turn: Math.PI + 0.4, chore: 'reach' }],
};

const bunting: Piece = {
  name: 'Bandeirinhas', group: 'village', kind: 'charm', width: 6.4, depth: 0.5, styles: ['Coloridas', 'Azul e branco', 'Vermelho e branco'],
  parts: ({ style }) => {
    const colors = [CLOTH, ['#3f6fb0', '#f6efe0'], ['#d8342b', '#f6efe0']][style]!;
    const y = (x: number, k: number): number => 2.95 - k * 0.5 - (1 - (x / 3.1) ** 2) * 0.42;
    return [{ draw: (b) => {
      for (const s of [-1, 1]) { b.beam([s * 3.1, -0.3, 0], [s * 3.1, 3.15, 0], 0.06, ['#c9b45c', '#b5a24c'][s > 0 ? 0 : 1]!, 6); for (let i = 0; i < 6; i++) b.add(new THREE.ConeGeometry(0.035, 0.3, 3).rotateZ(s * (0.9 + (i % 3) * 0.3)).rotateY(i).translate(s * 3.1, 3.1, 0), FRESH[i % 3]!); }
      for (const k of [0, 1]) for (let i = 0; i < 8; i++) { const [x0, x1] = [-3.1 + i * 0.775, -3.1 + (i + 1) * 0.775]; b.beam([x0, y(x0, k), 0], [x1, y(x1, k), 0], 0.009, '#efe6d2', 3); }
    } }, ...[0, 1].map((k): Part => ({ as: 'hanging', top: 2.95 - k * 0.5, draw: (b) => {
      for (let i = 0; i < 16; i++) { const x = -2.9 + i * 0.386; const t = y(x, k) - 0.01; sheet(b, [x - 0.13, t, 0, x + 0.13, t, 0, x + 0.13, t - 0.34, 0, x - 0.13, t, 0, x + 0.13, t - 0.34, 0, x, t - 0.23, 0, x - 0.13, t, 0, x, t - 0.23, 0, x - 0.13, t - 0.34, 0], colors[(i + k * 2) % colors.length]!, 0.02); }
    } }))];
  },
};

const planter: Piece = {
  name: 'Floreira', group: 'village', kind: 'charm', width: 1.9, depth: 0.7, styles: ['Vermelha', 'Amarela', 'Roxa', 'Misturada'],
  parts: ({ style, seed }) => [{ draw: (b) => { b.box(1.7, 0.4, 0.5, STONE[2], 0, 0.28, 0, 0.04).box(1.8, 0.08, 0.6, STONE[0], 0, 0.46, 0).box(1.6, 0.02, 0.42, '#5a3a26', 0, 0.5, 0); for (const x of [-0.6, 0.6]) b.box(0.24, 0.12, 0.5, STONE[1], x, 0.05, 0); for (const x of [-0.5, 0, 0.5]) b.box(0.34, 0.2, 0.02, STONE[0], x, 0.27, 0.255); } }, { grow: (p) => {
    for (let i = 0; i < 7; i++) { const crown = bush(p, -0.66 + i * 0.22, 0.5, (i % 2 ? 0.07 : -0.07), 0.16, FRESH); for (const q of around(crown, 10, i + seed, 1.12, -0.1)) blossom(p, q, 0.068, style === 3 ? FLOWER[i % 6]! : [['#e2476a', '#c8333f'], ['#f6c234', '#f2962b'], ['#8f63c7', '#b98ad6']][style]![i % 2]!, '#f4e6a0', 5, 3); }
  } }],
};

const clock: Piece = {
  name: 'Relógio da praça', group: 'village', kind: 'charm', width: 1.1, depth: 1.1,
  parts: () => [{ draw: (b) => {
    b.box(1, 0.3, 1, STONE[1], 0, 0.1, 0).box(0.78, 0.7, 0.78, STONE[2], 0, 0.58, 0, 0.03).box(0.88, 0.1, 0.88, STONE[0], 0, 0.96, 0).box(0.44, 1.7, 0.44, LIME, 0, 1.85, 0, 0.02).box(0.56, 0.1, 0.56, STONE[2], 0, 2.72, 0).box(0.8, 0.8, 0.8, '#35614c', 0, 3.17, 0);
    for (let i = 0; i < 4; i++) b.at(0, 0, 0, (i * Math.PI) / 2, () => {
      b.add(new THREE.CylinderGeometry(0.31, 0.31, 0.03, 16).rotateX(Math.PI / 2).translate(0, 3.17, 0.41), '#fffaf0', 0).add(new THREE.TorusGeometry(0.31, 0.025, 4, 16).translate(0, 3.17, 0.425), BRASS);
      for (let k = 0; k < 12; k++) b.box(0.02, k % 3 ? 0.03 : 0.06, 0.01, INSIDE, Math.sin((k / 12) * TAU) * 0.25, 3.17 + Math.cos((k / 12) * TAU) * 0.25, 0.43);
      b.beam([0, 3.17, 0.435], [0.09, 3.27, 0.435], 0.013, INSIDE, 4).beam([0, 3.17, 0.44], [-0.05, 3.38, 0.44], 0.009, INSIDE, 4);
    });
    b.add(new THREE.ConeGeometry(0.68, 0.5, 4).rotateY(Math.PI / 4).translate(0, 3.82, 0), TILE[1], 0.06).ball(0.07, BRASS, 0, 4.12, 0);
  } }],
};

const buggy: Piece = {
  name: 'Charrete', group: 'village', kind: 'charm', width: 1.9, depth: 3.6, styles: ['Vermelha', 'Verde', 'Azul'],
  parts: ({ style }) => [{ draw: (b) => {
    const color = ['#b8392e', '#35614c', '#2f5f98'][style]!;
    for (const s of [-1, 1]) b.at(s * 0.82, 0.62, -0.75, Math.PI / 2, () => { wheel(b, 0, 0, 0, 0.57, ['#e6b04a', '#d8a13c', '#f0c23b']); });
    b.beam([-0.82, 0.62, -0.75], [0.82, 0.62, -0.75], 0.04, IRON);
    b.box(1.15, 0.12, 1.25, color, 0, 0.78, -0.7).box(1.15, 0.34, 0.06, color, 0, 0.98, -0.1).box(1.05, 0.28, 0.5, color, 0, 0.96, -1.02);
    b.box(1.02, 0.12, 0.48, '#5c341d', 0, 1.15, -1.02).box(1.02, 0.5, 0.1, '#5c341d', 0, 1.42, -1.27);
    // The hood, in ribs.
    for (let i = 0; i < 5; i++) { const at = (k: number): readonly [number, number] => { const a = 0.15 + k * 0.42; return [1.55 + Math.sin(a) * 0.72, -1.25 + (1 - Math.cos(a)) * 0.68]; }; const [y0, z0] = at(i); const [y1, z1] = at(i + 1); sheet(b, [-0.58, y0, z0, 0.58, y0, z0, 0.58, y1, z1, -0.58, y0, z0, 0.58, y1, z1, -0.58, y1, z1], '#3a3230', 0.05); for (const s of [-1, 1]) b.triangles([s * 0.58, y0, z0, s * 0.58, y1, z1, s * 0.58, 1.5, -0.95], '#3a3230', 0.05); }
    for (const s of [-1, 1]) b.beam([s * 0.42, 0.72, -0.2], [s * 0.4, 0.55, 1.65], 0.035, WOOD[1]).beam([s * 0.6, 0.5, 0.02], [s * 0.5, 0.75, -0.2], 0.02, IRON).box(0.09, 0.16, 0.09, BRASS, s * 0.62, 1.1, -0.1);
    b.beam([0, 0.6, 0.95], [0.0, 0, 1.0], 0.03, DARK_WOOD).beam([-0.4, 0.57, 0.95], [0.4, 0.57, 0.95], 0.03, WOOD[1]);
  } }],
};

const milkCart: Piece = {
  name: 'Carrocinha de leite', group: 'village', kind: 'charm', width: 1.4, depth: 2.4,
  parts: () => [{ draw: (b) => {
    for (const s of [-1, 1]) b.at(s * 0.56, 0.42, -0.3, Math.PI / 2, () => wheel(b, 0, 0, 0, 0.38));
    b.beam([-0.56, 0.42, -0.3], [0.56, 0.42, -0.3], 0.035, IRON).box(0.92, 0.07, 1.3, WOOD[0], 0, 0.6, -0.3);
    for (const s of [-1, 1]) { b.box(0.05, 0.24, 1.3, BLUE, s * 0.45, 0.74, -0.3).beam([s * 0.36, 0.58, 0.3], [s * 0.3, 0.7, 1.15], 0.03, WOOD[1]).beam([s * 0.36, 0.55, 0.28], [s * 0.36, 0, 0.36], 0.03, DARK_WOOD); }
    b.box(0.92, 0.24, 0.05, BLUE, 0, 0.74, -0.94).beam([-0.3, 0.7, 1.15], [0.3, 0.7, 1.15], 0.028, WOOD[2]);
    for (const [x, z] of [[-0.2, -0.65], [0.2, -0.65], [-0.2, -0.2], [0.2, -0.2]] as const) b.add(new THREE.LatheGeometry([[0.17, 0], [0.17, 0.38], [0.09, 0.5], [0.09, 0.58], [0.13, 0.62], [0.12, 0.68], [0, 0.7]].map(([r, y]) => new THREE.Vector2(r!, y!)), 10).translate(x, 0.64, z), '#b9bfbd', 0.05).add(new THREE.TorusGeometry(0.172, 0.012, 4, 10).rotateX(Math.PI / 2).translate(x, 0.94, z), '#8b918f');
    b.beam([0.45, 0.86, 0.15], [0.55, 0.86, 0.15], 0.015, IRON).add(new THREE.CylinderGeometry(0.045, 0.06, 0.12, 8).translate(0.55, 0.8, 0.15), BRASS);
  } }],
};

export const VILLAGE = {
  'town-house': townHouse, 'two-floor-house': sobrado, school, bakery, apothecary, haberdashery, inn,
  bandstand, fountain, 'street-lamp': streetLamp, 'square-bench': squareBench, 'market-stall': marketStall, 'notice-board': noticeBoard, 'hand-pump': handPump, bunting, planter, 'town-clock': clock, buggy, 'milk-cart': milkCart,
} as const satisfies Record<string, Piece>;
