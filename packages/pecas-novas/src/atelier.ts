import * as THREE from 'three';
import { BRASS, CLAY, CLOTH, DARK_WOOD, FLOWER, INSIDE, IRON, LIME, LINEN, OLD_WOOD, PANE, STONE, STRAW, TIN, WOOD } from './colors';
import { basket, boards, disc, heap, jar, legs, pot, ring, stones, table, TAU } from './shapes';
import type { Brush, Furnishing, Piece, Source, Vec3 } from './types';
import { door, FLOOR, pane, shell, sign, step } from './village';

/** Paints ground from earth, stone and plants. */
const EARTHS = ['#b5482e', '#d99a35', '#8a5a34', '#f3ead6', '#3a332f', '#3f6fb0', '#6f8f4a'] as const;
const WET_CLAY = '#a86a4c';
const DRY_CLAY = '#c9987a';
const PAPER = '#fbf3df';
const LEAVES = '#5f9a38';

/** A canvas already painted, facing +z, with its middle at x, y. */
function picture(b: Brush, x: number, y: number, z: number, w: number, h: number, scene: number, frame?: string): void {
  if (frame) b.box(w + 0.07, h + 0.07, 0.03, frame, x, y, z - 0.004);
  b.box(w, h, 0.03, '#efe3c6', x, y, z, 0.02);
  const s = Math.min(w, h);
  const flat = (r: number, color: string, u: number, v: number, wide = 1, tall = 1, up = 0): void => { b.ball(s * r, color, x + u * w, y + v * h, z + 0.016 + up, [wide, tall, 0.06], 1, 0.03); };
  const patch = (pw: number, ph: number, color: string, u: number, v: number, up = 0): void => { b.box(pw * w, ph * h, 0.004, color, x + u * w, y + v * h, z + 0.017 + up, 0.02); };
  switch (scene % 5) {
    case 0: // The farm at the foot of the hills.
      patch(0.94, 0.56, '#ffb04a', 0, 0.19); patch(0.94, 0.38, '#4fae5a', 0, -0.28); for (let i = 0; i < 5; i++) patch(0.94, 0.03, ['#e2476a', '#f6c234', '#2f8fc0', '#e8743b', '#8f63c7'][i]!, 0, -0.27 - i * 0.045, 0.001); flat(0.27, '#8f63c7', -0.2, -0.06, 1, 0.62, 0.002); flat(0.23, '#1c8a7a', 0.17, -0.07, 1.1, 0.55, 0.003); flat(0.09, '#e2476a', 0.25, 0.31, 1, 1, 0.006);
      patch(0.2, 0.15, LIME, 0.06, -0.18, 0.018); b.triangles([x - 0.07 * w, y - 0.105 * h, z + 0.041, x + 0.19 * w, y - 0.105 * h, z + 0.041, x + 0.06 * w, y + 0.03 * h, z + 0.041], '#c2583a', 0.02); patch(0.05, 0.1, '#3f6fb0', 0.06, -0.2, 0.021); break;
    case 1: // Flowers in a jar.
      patch(0.94, 0.94, '#e85a86', 0, 0); patch(0.94, 0.24, '#f0a52e', 0, -0.35, 0.002); flat(0.14, '#3f6fb0', 0, -0.2, 0.9, 1.15, 0.005);
      for (let i = 0; i < 9; i++) flat(0.075, i % 3 ? FLOWER[i % 5]! : LEAVES, Math.cos(i * 2.4) * 0.09 * Math.sqrt(i), 0.16 + Math.sin(i * 2.4) * 0.07 * Math.sqrt(i), 1, 1, 0.006 + i * 0.001); break;
    case 2: // An ipê in flower.
      patch(0.94, 0.94, '#2f9fc0', 0, 0); patch(0.94, 0.2, '#d8543f', 0, -0.37, 0.002); patch(0.05, 0.42, '#6b4a32', 0, -0.16, 0.004); for (let i = 0; i < 8; i++) flat(0.12, ['#f3bf2f', '#e8a820', '#f9d65c'][i % 3]!, Math.cos(i * 2.4) * 0.075 * Math.sqrt(i), 0.16 + Math.sin(i * 2.4) * 0.055 * Math.sqrt(i), 1, 1, 0.006 + i * 0.001); break;
    case 3: // A bird on a branch.
      patch(0.94, 0.94, '#ffc94f', 0, 0); b.beam([x - w * 0.4, y - h * 0.2, z + 0.02], [x + w * 0.42, y - h * 0.08, z + 0.02], s * 0.018, '#6b4a32', 4); flat(0.15, '#2f6fb0', 0, 0.02, 1.25, 0.9, 0.006); flat(0.09, '#2f6fb0', 0.17, 0.13, 1, 1, 0.008); flat(0.08, '#f3bf2f', 0.06, -0.03, 1.2, 0.8, 0.012); flat(0.016, INSIDE, 0.19, 0.15, 1, 1, 0.02); flat(0.05, '#2f6fb0', -0.23, -0.02, 2, 0.5, 0.006); for (let i = 0; i < 4; i++) flat(0.045, LEAVES, -0.3 + i * 0.2, -0.24 + (i % 2) * 0.16, 1.5, 0.7, 0.004); break;
    default: // The river at sundown.
      patch(0.94, 0.5, '#ff9a4a', 0, 0.22); patch(0.94, 0.2, '#e2476a', 0, 0.03, 0.001); flat(0.12, '#fbe08a', 0.1, 0.1, 1, 1, 0.002); patch(0.94, 0.16, '#6a4a9a', 0, -0.06, 0.012); patch(0.94, 0.33, '#1f8fa8', 0, -0.3, 0.012); for (let i = 0; i < 4; i++) patch(0.24 - i * 0.04, 0.018, '#fbd9a0', 0.1 - (i % 2) * 0.04, -0.19 - i * 0.07, 0.015);
  }
}

/** Linen stretched in a hoop and embroidered, facing +z. */
function hoop(b: Brush, x: number, y: number, z: number, r: number, kind: number): void {
  b.add(new THREE.CylinderGeometry(r, r, 0.012, 16).rotateX(Math.PI / 2).translate(x, y, z), LINEN, 0.02).add(new THREE.TorusGeometry(r, r * 0.055, 4, 16).translate(x, y, z), WOOD[2]).box(r * 0.16, r * 0.14, 0.02, BRASS, x, y + r * 1.06, z);
  const dot = (u: number, v: number, s: number, color: string, wide = 1, tall = 1): void => { b.ball(r * s, color, x + u * r, y + v * r, z + 0.008, [wide, tall, 0.35], 0, 0.02); };
  if (kind % 3 === 0) { for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; dot(Math.cos(a) * 0.52, Math.sin(a) * 0.52, 0.15, FLOWER[i % 3]!); dot(Math.cos(a + 0.45) * 0.55, Math.sin(a + 0.45) * 0.55, 0.09, LEAVES, 1.4, 0.8); } dot(0, 0, 0.13, '#c8433a'); }
  else if (kind % 3 === 1) { for (const s of [-1, 0, 1]) { b.beam([x, y - r * 0.65, z + 0.01], [x + s * r * 0.4, y + r * (0.4 - Math.abs(s) * 0.18), z + 0.01], r * 0.022, LEAVES, 3); const [u, v] = [s * 0.4, 0.42 - Math.abs(s) * 0.18]; for (let i = 0; i < 5; i++) dot(u + Math.cos(i * 1.257) * 0.14, v + Math.sin(i * 1.257) * 0.14, 0.09, s ? '#8f63c7' : '#e2476a'); dot(u, v, 0.08, '#f6c234'); } for (const s of [-1, 1]) dot(s * 0.2, -0.32, 0.12, LEAVES, 1.6, 0.7); }
  else { dot(-0.05, 0.05, 0.3, '#3f6fb0', 1.25, 0.85); dot(0.35, 0.28, 0.17, '#3f6fb0'); dot(0.02, -0.03, 0.15, '#f6c234', 1.3, 0.8); dot(-0.52, 0, 0.14, '#2f5f98', 1.9, 0.6); for (let i = 0; i < 6; i++) dot(-0.6 + i * 0.24, -0.5 + (i % 2) * 0.12, 0.1, i % 2 ? '#e2476a' : LEAVES); }
}

const SCULPTURES = ['Passarinho', 'Boi', 'Mãe e filho'] as const;
/** A sculpture that stands on `y`, about 0.45 high at size 1. */
function sculpture(b: Brush, y: number, kind: number, color: string, s = 1): void {
  b.at(0, y, 0, 0, () => {
    const ball = (r: number, x: number, h: number, z: number, scale: Vec3 = [1, 1, 1]): void => { b.ball(r * s, color, x * s, h * s, z * s, scale, 1, 0.04); };
    const bar = (p: Vec3, q: Vec3, r: number): void => { b.beam([p[0] * s, p[1] * s, p[2] * s], [q[0] * s, q[1] * s, q[2] * s], r * s, color, 6); };
    if (kind === 0) { ball(0.09, 0, 0.05, 0, [1.3, 0.6, 1.1]); bar([0, 0.07, 0], [0, 0.17, 0], 0.03); ball(0.13, 0, 0.25, 0, [1.3, 0.95, 0.85]); ball(0.08, 0.15, 0.37, 0); b.add(new THREE.ConeGeometry(0.022 * s, 0.08 * s, 5).rotateZ(-1.5).translate(0.25 * s, 0.37 * s, 0), color, 0.04); bar([-0.1, 0.26, 0], [-0.3, 0.33, 0], 0.035); for (const k of [-1, 1]) ball(0.09, -0.04, 0.28, k * 0.1, [1.35, 0.6, 0.3]); }
    if (kind === 1) { for (const x of [-0.14, 0.13]) for (const z of [-0.06, 0.06]) bar([x, 0, z], [x, 0.18, z], 0.035); ball(0.13, 0, 0.24, 0, [1.7, 0.85, 0.85]); ball(0.09, 0.13, 0.33, 0, [1, 0.8, 0.8]); ball(0.075, 0.27, 0.28, 0, [1.3, 0.95, 0.9]); for (const k of [-1, 1]) { bar([0.25, 0.33, k * 0.04], [0.27, 0.38, k * 0.14], 0.015); bar([0.27, 0.38, k * 0.14], [0.29, 0.46, k * 0.13], 0.011); } bar([-0.21, 0.28, 0], [-0.25, 0.12, 0], 0.012); }
    if (kind === 2) { b.add(new THREE.CylinderGeometry(0.09 * s, 0.17 * s, 0.26 * s, 9).translate(0, 0.13 * s, 0), color, 0.04); ball(0.1, 0, 0.29, 0, [1.05, 1, 0.8]); ball(0.066, 0, 0.44, 0, [0.95, 1.1, 1]); ball(0.045, 0, 0.47, -0.05); ball(0.06, 0.05, 0.27, 0.09, [1.5, 0.8, 0.8]); ball(0.04, -0.045, 0.31, 0.11); bar([-0.1, 0.33, 0], [-0.1, 0.24, 0.1], 0.028); bar([0.1, 0.33, 0], [0.12, 0.24, 0.1], 0.028); }
  });
}

/** Skeins of dyed thread over a pole. */
function skein(b: Brush, x: number, y: number, z: number, color: string, long = 0.42): void {
  for (const s of [-1, 1]) b.beam([x + s * 0.02, y, z], [x + s * 0.05, y - long * 0.6, z], 0.03, color, 5).beam([x + s * 0.05, y - long * 0.6, z], [x, y - long, z], 0.032, color, 5);
}

function brushes(b: Brush, x: number, y: number, z: number, color: string = CLAY): void {
  disc(b, 0.045, 0.11, color, x, y + 0.055, z, 9);
  for (let i = 0; i < 6; i++) { const a = i * 2.4; const top: Vec3 = [x + Math.cos(a) * 0.055, y + 0.25 + (i % 3) * 0.025, z + Math.sin(a) * 0.055]; b.beam([x, y + 0.08, z], top, 0.006, WOOD[i % 3]!, 4).ball(0.013, EARTHS[i]!, ...top, [0.8, 1.8, 0.8], 0); }
}

/** Three legs and a rest, with the canvas on it. `y` is where the canvas stands. */
function easel(b: Brush, scene: number, w: number, h: number, y = 0.72): void {
  for (const s of [-1, 1]) b.beam([s * 0.32, 0, 0.14], [s * 0.05, y + h + 0.22, -0.06], 0.021, WOOD[1], 5);
  b.beam([0, 0, -0.38], [0, y + h + 0.12, -0.08], 0.021, WOOD[0], 5).box(0.72, 0.035, 0.1, WOOD[2], 0, y - 0.02, 0.08).box(0.2, 0.04, 0.09, DARK_WOOD, 0, y + h + 0.015, 0.01);
  picture(b, 0, y + h / 2, 0.075, w, h, scene);
}

// ---- Outside

/** A plate of cocada, white and burnt, always there for whoever works here. */
function cocadas(b: Brush, x: number, y: number, z: number): void {
  disc(b, 0.17, 0.018, '#f6efe0', x, y + 0.012, z, 16, 0.02, 0.12); ring(b, 0.165, 0.009, '#2f6fb0', x, y + 0.022, z, 16);
  for (let i = 0; i < 7; i++) {
    const [px, py, pz] = i < 5 ? [x + Math.cos(i * 1.257) * 0.088, y + 0.045, z + Math.sin(i * 1.257) * 0.088] : [x + (i - 5.5) * 0.09, y + 0.092, z];
    b.ball(0.056, i % 3 === 1 ? '#c98238' : '#fffaf0', px, py, pz, [1, 0.62, 0.9], 1, 0.06);
    for (let k = 0; k < 4; k++) b.box(0.034, 0.008, 0.009, i % 3 === 1 ? '#e6b36a' : '#ece0c6', px + Math.cos(k * 1.9 + i) * 0.028, py + 0.034, pz + Math.sin(k * 1.9 + i) * 0.028, 0.04);
  }
}
const studio: Piece = {
  name: 'Ateliê', group: 'art', kind: 'yard', width: 7, depth: 6.6, styles: ['Laranja e azul', 'Rosa e verde', 'Amarela e roxa'],
  parts: ({ style }) => [{ draw: (b) => {
    const [wall, trim] = ([['#f08a4a', '#2464a8'], ['#ec7f9c', '#1f8a6a'], ['#f6c43c', '#7a4fa8']] as const)[style]!;
    const front = 1.4;
    shell(b, { w: 6.4, d: 4.4, h: 3.2, wall, trim, z: -0.8 });
    door(b, -2, FLOOR, front, 1.05, 2.05, trim);
    step(b, -2, front, 1.7);
    // The great window that lets the light in to work.
    const [wx, wy, ww, wh] = [1.05, FLOOR + 1.62, 2.9, 1.9];
    b.box(ww + 0.24, wh + 0.24, 0.1, trim, wx, wy, front).box(ww, wh, 0.05, PANE, wx, wy, front + 0.04, 0).box(ww + 0.4, 0.1, 0.32, WOOD[2], wx, wy - wh / 2 - 0.14, front + 0.14);
    for (let i = 1; i < 5; i++) b.box(0.045, wh, 0.04, LIME, wx - ww / 2 + (i * ww) / 5, wy, front + 0.065); for (const k of [-0.17, 0.17]) b.box(ww, 0.045, 0.04, LIME, wx, wy + k * wh, front + 0.065);
    // Some panes are of coloured glass, and the shutters each of their own colour.
    for (const [i, c] of ['#e2476a', '#f6c234', '#1c8a7a', '#e8743b', '#8f63c7'].entries()) b.box(ww / 5 - 0.06, wh * 0.3, 0.03, c, wx - ww / 2 + ((i + 0.5) * ww) / 5, wy + wh * 0.335, front + 0.055, 0.02);
    // And the skylight.
    b.add(new THREE.BoxGeometry(1.7, 0.1, 1.15).rotateX(0.5).translate(1.05, FLOOR + 4.06, 0.36), DARK_WOOD).add(new THREE.BoxGeometry(1.52, 0.12, 0.98).rotateX(0.5).translate(1.05, FLOOR + 4.075, 0.37), PANE, 0); for (const x of [0.55, 1.05, 1.55]) b.add(new THREE.BoxGeometry(0.045, 0.14, 1).rotateX(0.5).translate(x, FLOOR + 4.08, 0.372), LIME);
    // A vine painted on the wall by hand, around the door and along the window.
    const leaf = (x: number, y: number, i: number): void => { b.ball(0.06, i % 2 ? LEAVES : '#3f7a3a', x + (i % 2 ? 0.07 : -0.07), y + 0.02, front + 0.012, [1.4, 0.7, 0.15], 0, 0.03); if (i % 3 === 0) { for (let k = 0; k < 5; k++) b.ball(0.05, FLOWER[(i / 3) % 3]!, x + Math.cos(k * 1.257) * 0.062, y + Math.sin(k * 1.257) * 0.062, front + 0.02, [1, 1, 0.2], 0, 0.02); b.ball(0.036, '#f6c234', x, y, front + 0.03, [1, 1, 0.3], 0, 0.02); } };
    const vine: [number, number][] = []; for (let i = 0; i < 12; i++) vine.push([-2.82 + Math.sin(i * 0.9) * 0.05, FLOOR + 0.55 + i * 0.2]); for (let i = 0; i < 8; i++) vine.push([-2.7 + i * 0.2, FLOOR + 2.82 + Math.sin(i * 0.9) * 0.04]); for (let i = 0; i < 17; i++) vine.push([-0.9 + i * 0.235, FLOOR + 2.88 + Math.sin(i * 0.9) * 0.05]);
    vine.forEach(([x, y], i) => { const q = vine[i + 1]; if (q && Math.hypot(q[0] - x, q[1] - y) < 0.4) b.beam([x, y, front + 0.006], [q[0], q[1], front + 0.006], 0.013, '#3f7a3a', 3); leaf(x, y, i); });
    sign(b, -1.05, FLOOR + 2.3, front, LIME, () => { for (const s of [-1, 1]) { b.ball(0.2, '#b98a55', s * 0.03, 0, 0, [0.12, 0.85, 1.05], 1, 0.02); for (let i = 0; i < 5; i++) b.ball(0.035, EARTHS[i]!, s * 0.06, Math.sin(i * 1.1 - 0.6) * 0.1, Math.cos(i * 1.1 - 0.6) * 0.13, [0.4, 1, 1], 0, 0.02); } });
    for (const s of [-1, 1]) b.at(s * 3.2, 0, -0.8, (s * Math.PI) / 2, () => { for (const x of [-1, 1]) pane(b, x, FLOOR + 1.55, 0, 0.75, 1.2, x * s > 0 ? '#e2476a' : '#1c8a7a'); });
    b.at(0, 0, -3, Math.PI, () => { for (const x of [-1.9, 0]) pane(b, x, FLOOR + 1.55, 0, 0.75, 1.2, trim); b.box(0.95, 1.95, 0.08, trim, 1.9, FLOOR + 0.97, 0); });
    // On the sill and under it: small works, a bench and finished canvases.
    for (const [x, k] of [[0.1, 0], [1, 1], [1.95, 2]] as const) b.at(x, 0, front + 0.17, 0, () => sculpture(b, wy - wh / 2 - 0.09, k, k === 1 ? DRY_CLAY : CLAY, 0.62));
    boards(b, 1.05, 0.44, 2.1, 1.9, 0.36, WOOD); for (const x of [0.3, 1.8]) b.box(0.08, 0.4, 0.3, DARK_WOOD, x, 0.2, 2.1); brushes(b, 1.75, 0.47, 2.1); cocadas(b, 1.3, 0.455, 2.12); picture(b, 0.62, 0.72, 2.04, 0.6, 0.45, 4, DARK_WOOD);
    b.at(2.75, 0, 2.05, -0.25, () => picture(b, 0, 0.42, 0, 0.62, 0.78, 2, DARK_WOOD)); pot(b, -2.95, 0, 2.0, 0.2, '#3f6fb0'); b.ball(0.24, LEAVES, -2.95, 0.5, 2, [1, 0.8, 1], 0); for (let i = 0; i < 6; i++) b.ball(0.06, FLOWER[0], -2.95 + Math.cos(i * 1.05) * 0.17, 0.62, 2 + Math.sin(i * 1.05) * 0.17, [1, 1, 1], 0);
  } }],
  spots: [{ x: 0.6, z: 2.65, turn: 0, chore: 'rest' }, { x: -2, z: 2.6, turn: 0, chore: 'rest' }],
};

const yardEasel: Piece = {
  name: 'Cavalete no terreiro', group: 'art', kind: 'charm', width: 1.5, depth: 1.5, styles: ['Sítio', 'Flores', 'Ipê', 'Passarinho', 'Rio'],
  parts: ({ style }) => [{ draw: (b) => {
    b.at(0, 0, -0.25, 0, () => easel(b, style, 0.85, 0.65));
    b.at(0.5, 0, 0.35, 0, () => { for (let i = 0; i < 3; i++) b.beam([Math.cos(i * 2.1) * 0.17, 0, Math.sin(i * 2.1) * 0.17], [Math.cos(i * 2.1) * 0.09, 0.42, Math.sin(i * 2.1) * 0.09], 0.02, DARK_WOOD); disc(b, 0.17, 0.045, WOOD[2], 0, 0.44, 0, 11); b.add(new THREE.CylinderGeometry(0.15, 0.15, 0.014, 12).scale(1.15, 1, 0.85).translate(0, 0.475, 0), '#b98a55'); for (let i = 0; i < 6; i++) b.ball(0.023, EARTHS[i]!, Math.cos(i * 0.9) * 0.11, 0.487, Math.sin(i * 0.9) * 0.08, [1, 0.5, 1], 0, 0.02); });
    b.box(0.4, 0.13, 0.26, WOOD[0], -0.45, 0.07, 0.3).box(0.36, 0.01, 0.22, INSIDE, -0.45, 0.137, 0.3); for (let i = 0; i < 5; i++) disc(b, 0.028, 0.08, EARTHS[i]!, -0.59 + i * 0.07, 0.15, 0.26, 7); brushes(b, -0.3, 0.13, 0.36, TIN);
  } }],
  spots: [{ x: -0.05, z: 0.75, turn: Math.PI, chore: 'reach' }],
};

const pottersWheel: Piece = {
  name: 'Torno de barro', group: 'art', kind: 'charm', width: 1.7, depth: 1.5,
  parts: () => [{ draw: (b) => {
    for (const x of [-0.42, 0.42]) for (const z of [-0.36, 0.36]) b.box(0.07, 0.72, 0.07, DARK_WOOD, x, 0.36, z); for (const z of [-0.36, 0.36]) b.box(0.92, 0.08, 0.06, WOOD[1], 0, 0.68, z); for (const x of [-0.42, 0.42]) b.box(0.06, 0.08, 0.78, WOOD[1], x, 0.68, 0);
    b.box(0.2, 0.05, 0.76, WOOD[2], -0.36, 0.74, 0).box(0.92, 0.06, 0.08, WOOD[0], 0, 0.12, 0); b.box(0.75, 0.05, 0.26, WOOD[2], 0, 0.5, 0.6); for (const x of [-0.3, 0.3]) b.box(0.05, 0.48, 0.2, DARK_WOOD, x, 0.24, 0.6);
    bowl(b, -0.36, 0.765, 0.18); b.ball(0.09, WET_CLAY, -0.36, 0.82, -0.14, [1, 0.8, 1], 1); for (const [x, z, r] of [[0.7, -0.35, 0.12], [0.72, 0.02, 0.09], [0.68, 0.35, 0.1]] as const) jar(b, x, 0, z, r, DRY_CLAY);
  } }, { move: 'spin', pivot: [0.06, 0, 0], draw: (b) => {
    disc(b, 0.33, 0.06, WOOD[0], 0, 0.2, 0, 14); b.beam([0, 0.14, 0], [0, 0.78, 0], 0.028, IRON); disc(b, 0.18, 0.04, WOOD[2], 0, 0.8, 0, 13); for (let i = 0; i < 4; i++) b.box(0.05, 0.012, 0.2, DARK_WOOD, Math.cos(i * 1.57) * 0.2, 0.235, Math.sin(i * 1.57) * 0.2);
    b.add(new THREE.LatheGeometry([[0.07, 0], [0.115, 0.08], [0.12, 0.15], [0.07, 0.23], [0.085, 0.27], [0.07, 0.268], [0.055, 0.23]].map(([r, y]) => new THREE.Vector2(r!, y!)), 12).translate(0, 0.82, 0), WET_CLAY, 0.05);
  } }],
  spots: [{ x: 0, z: 0.62, turn: Math.PI, chore: 'rest' }],
};
function bowl(b: Brush, x: number, y: number, z: number): void { disc(b, 0.075, 0.06, CLAY, x, y + 0.03, z, 9, 0.05, 0.05); disc(b, 0.063, 0.01, '#8fc0d4', x, y + 0.057, z, 9); }

const kiln: Piece = {
  name: 'Forno de barro cozido', group: 'art', kind: 'charm', width: 2.2, depth: 2.3,
  parts: () => [{ draw: (b) => {
    disc(b, 0.86, 0.14, STONE[1], 0, 0.07, -0.25, 14, 0.08); b.add(new THREE.LatheGeometry([[0.78, 0], [0.8, 0.5], [0.72, 0.95], [0.5, 1.3], [0.24, 1.5], [0.2, 1.8], [0.16, 1.8]].map(([r, y]) => new THREE.Vector2(r!, y!)), 14).translate(0, 0.12, -0.25), '#b8674a', 0.06);
    for (const [y, r] of [[0.45, 0.805], [0.8, 0.775], [1.12, 0.66]] as const) ring(b, r, 0.022, '#8f4d36', 0, y + 0.1, -0.25, 14);
    b.box(0.62, 0.5, 0.2, '#8f4d36', 0, 0.34, 0.5).box(0.4, 0.36, 0.06, INSIDE, 0, 0.3, 0.6, 0); for (let i = 0; i < 4; i++) b.add(new THREE.CylinderGeometry(0.04, 0.045, 0.42, 6).rotateX(Math.PI / 2 - 0.1).translate(-0.12 + i * 0.08, 0.17 + (i % 2) * 0.06, 0.7), OLD_WOOD[i % 3]!);
    b.at(0.82, 0, 0.75, 0, () => { boards(b, 0, 0.3, 0, 0.5, 0.36, OLD_WOOD); legs(b, 0.44, 0.3, 0.28, DARK_WOOD, 0.05); }); jar(b, 0.7, 0.33, 0.75, 0.08); jar(b, 0.92, 0.33, 0.72, 0.1); jar(b, -0.85, 0, 0.7, 0.13); disc(b, 0.12, 0.05, CLAY, -0.6, 0.03, 0.92, 10); b.at(-0.95, 0, 0.98, 0.6, () => sculpture(b, 0, 0, CLAY, 0.6));
  } }, { as: 'flame', draw: (b) => { for (let i = 0; i < 6; i++) b.add(new THREE.ConeGeometry(0.045, 0.18 + (i % 3) * 0.05, 4).translate(-0.12 + i * 0.05, 0.3, 0.64 + (i % 2) * 0.03), ['#ff7a1f', '#ffb32e', '#ffe27a'][i % 3]!); } }],
  spots: [{ x: 0, z: 1.05, turn: Math.PI, chore: 'reach' }],
  lights: [[0, 0.4, 0.8]], smoke: [[0, 2, -0.25]],
};

const statue: Piece = {
  name: 'Escultura', group: 'art', kind: 'charm', width: 1.1, depth: 1.1, styles: SCULPTURES,
  parts: ({ style }) => [{ draw: (b) => {
    b.box(0.95, 0.12, 0.95, STONE[1], 0, 0.06, 0).box(0.68, 0.62, 0.68, STONE[2], 0, 0.42, 0, 0.05).box(0.82, 0.1, 0.82, STONE[0], 0, 0.77, 0); sculpture(b, 0.82, style, '#c4b9a6', 2.1);
    for (let i = 0; i < 10; i++) { const a = i * 0.628; const [x, z] = [Math.cos(a) * 0.52, Math.sin(a) * 0.52]; b.ball(0.07, LEAVES, x, 0.05, z, [1, 0.7, 1], 0).ball(0.035, FLOWER[i % 4]!, x, 0.12, z, [1, 1, 1], 0); }
  } }],
};

const dyeing: Piece = {
  name: 'Tintura de linha', group: 'art', kind: 'charm', width: 2.8, depth: 1.8,
  parts: () => [{ draw: (b) => {
    for (const x of [-1.25, 1.25]) b.beam([x, 0, -0.55], [x, 1.62, -0.55], 0.04, DARK_WOOD).beam([x - 0.1, 1.72, -0.55], [x, 1.58, -0.55], 0.022, DARK_WOOD).beam([x + 0.1, 1.72, -0.55], [x, 1.58, -0.55], 0.022, DARK_WOOD);
    b.beam([-1.38, 1.64, -0.55], [1.38, 1.64, -0.55], 0.024, WOOD[2]);
    for (const [x, c] of [[-0.75, '#3f5f9a'], [0.1, '#b5382e'], [0.9, '#e0a52e']] as const) { stones(b, 0.24, 7, 0.08, x, 0.35); b.add(new THREE.CylinderGeometry(0.25, 0.18, 0.28, 12).translate(x, 0.28, 0.35), IRON, 0.05); disc(b, 0.225, 0.012, c, x, 0.42, 0.35, 12, 0.03); ring(b, 0.25, 0.014, IRON, x, 0.42, 0.35, 12); b.beam([x - 0.1, 0.42, 0.35], [x + 0.24, 0.86, 0.3], 0.013, WOOD[2]); }
    basket(b, -1.15, 0, 0.5, 0.17); heap(b, -1.15, 0.17, 0.5, 0.1, 0.07, 6, [LINEN, '#efe0c0']);
  } }, { as: 'hanging', top: 1.64, draw: (b) => { for (let i = 0; i < 11; i++) skein(b, -1 + i * 0.2, 1.64, -0.55, ['#b5382e', '#3f5f9a', '#e0a52e', '#7f9a4a', '#8a5a34', '#c76a8a'][i % 6]!, 0.5 + (i % 3) * 0.05); } }],
  spots: [{ x: 0.1, z: 0.95, turn: Math.PI, chore: 'reach' }],
};

const artLine: Piece = {
  name: 'Varal de arte', group: 'art', kind: 'charm', width: 3.4, depth: 0.7, get source() { return STRIPS; }, styles: ['Pinturas', 'Bordados', 'Desenhos', 'Panos em tiras'],
  parts: ({ style }) => [{ draw: (b) => { for (const x of [-1.55, 1.55]) b.beam([x, 0, 0], [x, 2, 0], 0.045, DARK_WOOD).ball(0.06, WOOD[2], x, 2.02, 0).beam([x, 0.5, 0], [x, 0, 0.28], 0.028, DARK_WOOD).beam([x, 0.5, 0], [x, 0, -0.28], 0.028, DARK_WOOD); b.beam([-1.55, 1.86, 0], [1.55, 1.86, 0], 0.01, STRAW[1], 4); } }, { as: 'hanging', top: 1.86, draw: (b) => {
    for (let i = 0; i < 4; i++) {
      const x = -1.08 + i * 0.72;
      for (const s of [-1, 1]) b.box(0.025, 0.09, 0.05, WOOD[2], x + s * 0.18, 1.85, 0);
      if (style === 0) { for (const s of [-1, 1]) b.beam([x + s * 0.18, 1.85, 0], [x + s * 0.18, 1.72, 0], 0.005, STRAW[1], 3); picture(b, x, 1.46, 0, 0.52, 0.52 - (i % 2) * 0.1, [0, 1, 4, 3][i]!, DARK_WOOD); }
      if (style === 1) { b.box(0.56, 0.72, 0.012, ['#f6c234', '#1f8a9a', '#e85a86', '#f08a4a'][i]!, x, 1.48, 0, 0.02); for (let k = 0; k < 7; k++) b.ball(0.022, LINEN, x - 0.27 + k * 0.09, 1.12, 0, [1, 1, 0.3], 0); hoopless(b, x, 1.45, 0.012, i); }
      if (style === 3) stripCloth(b, x, 1.83, 0.012, 5, 0.105, 0.95, i);
      if (style === 2) { b.box(0.44, 0.56, 0.006, PAPER, x, 1.55, 0, 0.02); sketch(b, x, 1.55, 0.006, 0.44, i); }
    }
  } }],
};

/** Embroidery straight on a cloth. */
function hoopless(b: Brush, x: number, y: number, z: number, kind: number): void {
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; b.ball(0.028, FLOWER[(i + kind) % 3]!, x + Math.cos(a) * 0.14, y + Math.sin(a) * 0.14, z, [1, 1, 0.3], 0, 0.02).ball(0.02, LEAVES, x + Math.cos(a + 0.39) * 0.16, y + Math.sin(a + 0.39) * 0.16, z, [1.3, 1, 0.3], 0, 0.02); }
  for (let i = 0; i < 5; i++) b.ball(0.026, ['#c8433a', '#3f6fb0', '#8f63c7', '#e8743b'][kind % 4]!, x + Math.cos(i * 1.257) * 0.035, y + Math.sin(i * 1.257) * 0.035, z, [1, 1, 0.3], 0, 0.02); b.ball(0.02, '#f6c234', x, y, z + 0.005, [1, 1, 0.4], 0, 0.02);
}

/** A charcoal drawing: a jar, a tree, a house or a bird, in a few strokes. */
function sketch(b: Brush, x: number, y: number, z: number, s: number, kind: number): void {
  const line = (...points: readonly (readonly [number, number])[]): void => { points.slice(1).forEach((q, i) => { const p = points[i]!; b.beam([x + p[0] * s, y + p[1] * s, z], [x + q[0] * s, y + q[1] * s, z], s * 0.013, '#4a443f', 3); }); };
  if (kind % 4 === 0) { line([-0.1, -0.35], [-0.24, -0.1], [-0.18, 0.12], [-0.08, 0.2], [-0.1, 0.3], [0.1, 0.3], [0.08, 0.2], [0.18, 0.12], [0.24, -0.1], [0.1, -0.35], [-0.1, -0.35]); line([-0.22, -0.05], [0.22, -0.05]); }
  if (kind % 4 === 1) { line([-0.03, -0.4], [-0.02, 0]); line([0.05, -0.4], [0.03, 0]); line([-0.02, 0], [-0.26, 0.02], [-0.3, 0.22], [-0.12, 0.4], [0.12, 0.4], [0.3, 0.22], [0.26, 0.02], [0.03, 0]); line([-0.35, -0.4], [0.35, -0.4]); }
  if (kind % 4 === 2) { line([-0.28, -0.3], [-0.28, 0.05], [0, 0.32], [0.28, 0.05], [0.28, -0.3], [-0.28, -0.3]); line([-0.34, 0], [-0.28, 0.05], [0.28, 0.05], [0.34, 0]); line([-0.07, -0.3], [-0.07, -0.05], [0.07, -0.05], [0.07, -0.3]); }
  if (kind % 4 === 3) { line([-0.35, 0.05], [-0.1, 0.1], [0.08, 0.22], [0.2, 0.22], [0.32, 0.12], [0.2, 0.08], [0.12, -0.12], [-0.08, -0.16], [-0.35, 0.05]); line([-0.02, -0.16], [-0.02, -0.32]); line([0.06, -0.14], [0.06, -0.32]); line([-0.3, -0.32], [0.3, -0.32]); }
}

export const ART = { atelier: studio, 'yard-easel': yardEasel, 'potters-wheel': pottersWheel, kiln, statue, 'dyed-thread': dyeing, 'art-line': artLine } as const satisfies Record<string, Piece>;

// ---- Inside

const studioEasel: Furnishing = {
  name: 'Cavalete', room: 'studio', width: 0.85, depth: 0.75, layer: 'floor', styles: ['Ipê', 'Sítio', 'Flores', 'Passarinho', 'Rio', 'Tela em branco'],
  draw: (b, style) => { b.at(0, 0, 0.1, 0, () => { if (style < 5) easel(b, [2, 0, 1, 3, 4][style]!, 0.62, 0.8, 0.62); else { easel(b, 0, 0.62, 0.8, 0.62); b.box(0.63, 0.81, 0.06, PAPER, 0, 1.02, 0.09, 0.01); for (const [x, y, w] of [[-0.1, 1.05, 0.25], [0.08, 0.9, 0.3]] as const) b.box(w, 0.008, 0.004, '#4a443f', x, y, 0.122); } }); },
};

const paintTable: Furnishing = {
  name: 'Mesa de tintas', room: 'studio', width: 1.35, depth: 0.65, layer: 'floor', backed: true,
  draw: (b) => {
    table(b, 0, 0, 1.3, 0.6, 0.78);
    for (let i = 0; i < 7; i++) { const [x, z] = [-0.54 + i * 0.15, -0.17]; disc(b, 0.052, 0.06, CLAY, x, 0.84, z, 9, 0.05, 0.04); b.ball(0.045, EARTHS[i]!, x, 0.865, z, [1, 0.6, 1], 1, 0.03); }
    b.add(new THREE.CylinderGeometry(0.19, 0.19, 0.016, 14).scale(1.2, 1, 0.82).translate(-0.3, 0.825, 0.1), '#b98a55'); for (let i = 0; i < 6; i++) b.ball(0.03, EARTHS[i]!, -0.3 + Math.cos(i * 0.9) * 0.15, 0.838, 0.1 + Math.sin(i * 0.9) * 0.1, [1, 0.45, 1], 0, 0.02); b.beam([-0.36, 0.845, 0.13], [-0.1, 0.85, 0.02], 0.007, WOOD[2], 4);
    // The stone where colour is ground with oil.
    b.box(0.3, 0.025, 0.24, STONE[2], 0.16, 0.825, 0.1).ball(0.08, '#b5482e', 0.13, 0.84, 0.1, [1.2, 0.12, 0.9], 1); b.add(new THREE.CylinderGeometry(0.03, 0.05, 0.11, 9).translate(0.2, 0.895, 0.08), STONE[0]); brushes(b, 0.42, 0.81, 0.08); brushes(b, 0.55, 0.81, -0.03, TIN); disc(b, 0.035, 0.13, '#c9a24a', 0.55, 0.875, 0.17, 8); disc(b, 0.015, 0.05, '#c9a24a', 0.55, 0.96, 0.17, 7);
    boards(b, 0, 0.24, 0, 1.15, 0.45, WOOD, 0.03); for (const [x, c] of [[-0.35, EARTHS[0]], [0, EARTHS[1]], [0.35, EARTHS[2]]] as const) { jar(b, x, 0.255, 0, 0.12, '#d9c49a', 0.8); b.ball(0.07, c, x, 0.44, 0, [1, 0.5, 1], 1); } b.box(0.18, 0.12, 0.012, '#e8dcc8', 0.45, 0.74, 0.31).ball(0.03, EARTHS[5], 0.43, 0.74, 0.317, [1, 1, 0.1], 0);
  },
};

const pigmentShelf: Furnishing = {
  name: 'Prateleira de pigmentos', room: 'studio', width: 1.15, depth: 0.26, layer: 'hung', backed: true,
  draw: (b) => { for (const y of [1.32, 1.68]) { b.box(1.1, 0.035, 0.22, WOOD[0], 0, y, 0); for (const x of [-0.42, 0.42]) b.beam([x, y - 0.14, -0.11], [x, y - 0.01, 0.06], 0.014, DARK_WOOD, 4); for (let i = 0; i < 7; i++) { const x = -0.45 + i * 0.15; const c = [...EARTHS, '#c76a8a', '#e8743b', '#1c8a7a'][(i * 3 + (y > 1.5 ? 4 : 0)) % 10]!; disc(b, 0.048, 0.13, c, x, y + 0.085, 0, 9, 0.03).add(new THREE.CylinderGeometry(0.03, 0.045, 0.035, 9).translate(x, y + 0.168, 0), '#dfe9e6').add(new THREE.CylinderGeometry(0.027, 0.027, 0.03, 7).translate(x, y + 0.2, 0), '#c9a878').box(0.05, 0.04, 0.004, PAPER, x, y + 0.08, 0.048); } } },
};

const paintings: Furnishing = {
  name: 'Quadros da artista', room: 'studio', width: 1.6, depth: 0.12, layer: 'hung', backed: true, styles: ['Do sítio', 'De flores e bichos'],
  draw: (b, style) => { const s = style ? [1, 3, 2, 1] : [0, 4, 2, 0]; picture(b, -0.48, 1.6, -0.03, 0.52, 0.62, s[0]!, BRASS); picture(b, 0.1, 1.74, -0.03, 0.46, 0.34, s[1]!, DARK_WOOD); picture(b, 0.12, 1.35, -0.03, 0.4, 0.28, s[3]!, WOOD[2]); picture(b, 0.59, 1.58, -0.03, 0.34, 0.5, s[2]!, DARK_WOOD); },
};

const drawings: Furnishing = {
  name: 'Desenhos na parede', room: 'studio', width: 1.2, depth: 0.1, layer: 'hung', backed: true,
  draw: (b) => { for (const [i, [x, y, s]] of ([[-0.4, 1.7, 0.3], [-0.02, 1.76, 0.26], [0.36, 1.68, 0.32], [-0.3, 1.3, 0.28], [0.14, 1.33, 0.3]] as const).entries()) { b.box(s, s * 1.22, 0.006, i % 2 ? '#f0e2c0' : PAPER, x, y, -0.035, 0.02).ball(0.011, IRON, x, y + s * 0.56, -0.028, [1, 1, 1], 0); sketch(b, x, y, -0.03, s, i); } },
};

const drawingDesk: Furnishing = {
  name: 'Mesa de desenho', room: 'studio', width: 1.05, depth: 0.7, layer: 'floor',
  draw: (b) => {
    for (const s of [-1, 1]) b.beam([s * 0.42, 0, 0.27], [s * 0.42, 1, -0.2], 0.026, DARK_WOOD, 5).beam([s * 0.42, 0, -0.29], [s * 0.42, 0.78, 0.18], 0.026, DARK_WOOD, 5); b.box(0.84, 0.05, 0.05, WOOD[0], 0, 0.3, 0.13);
    // The board leans to whoever draws, from the front.
    const lean = 0.42; const on = (g: THREE.BufferGeometry, x: number, up: number, d: number): THREE.BufferGeometry => g.translate(x, up, d).rotateX(lean).translate(0, 0.9, 0);
    b.add(on(new THREE.BoxGeometry(1, 0.035, 0.62), 0, 0, 0), WOOD[2]).add(on(new THREE.BoxGeometry(1, 0.04, 0.025), 0, 0.03, 0.3), DARK_WOOD).add(on(new THREE.BoxGeometry(0.5, 0.006, 0.4), -0.12, 0.022, 0), PAPER, 0.01).add(on(new THREE.BoxGeometry(0.26, 0.006, 0.34), 0.32, 0.022, 0.02), '#f0e2c0', 0.01);
    const stroke = (points: readonly (readonly [number, number])[]): void => { points.slice(1).forEach(([x1, z1], i) => { const [x0, z0] = points[i]!; b.add(on(new THREE.BoxGeometry(Math.hypot(x1 - x0, z1 - z0), 0.004, 0.007).rotateY(-Math.atan2(z1 - z0, x1 - x0)), (x0 + x1) / 2, 0.028, (z0 + z1) / 2), '#4a443f', 0); }); };
    stroke([[-0.24, 0.12], [-0.24, -0.02], [-0.12, -0.13], [0, -0.02], [0, 0.12], [-0.24, 0.12]]); stroke([[-0.33, 0.12], [0.1, 0.12]]); stroke([[-0.15, 0.12], [-0.15, 0.03], [-0.09, 0.03], [-0.09, 0.12]]); stroke([[0.26, 0.1], [0.24, -0.02], [0.32, -0.1], [0.4, -0.02], [0.38, 0.1], [0.26, 0.1]]);
    b.add(on(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 5).rotateZ(Math.PI / 2).rotateY(0.6), 0.08, 0.034, 0.06), INSIDE);
  },
};

const embroideryStand: Furnishing = {
  name: 'Bastidor de pé', room: 'studio', width: 0.7, depth: 0.55, layer: 'floor', styles: ['Guirlanda', 'Ramo', 'Passarinho'],
  draw: (b, style) => {
    for (const s of [-1, 1]) b.beam([s * 0.29, 0, 0.2], [s * 0.29, 0, -0.2], 0.026, DARK_WOOD, 5).beam([s * 0.29, 0, 0], [s * 0.29, 0.98, 0], 0.024, WOOD[1], 6).ball(0.034, DARK_WOOD, s * 0.29, 1, 0); b.beam([-0.29, 0.22, 0], [0.29, 0.22, 0], 0.02, WOOD[0], 5);
    hoop(b, 0, 0.8, 0.01, 0.255, style); b.beam([0.1, 0.72, 0.03], [0.17, 0.62, 0.09], 0.004, IRON, 3).beam([0.17, 0.62, 0.09], [0.12, 0.3, 0.05], 0.003, '#c8433a', 3); basket(b, 0, 0.0, 0.02, 0.12); for (let i = 0; i < 5; i++) b.ball(0.042, CLOTH[i]!, Math.cos(i * 1.3) * 0.055, 0.14, 0.02 + Math.sin(i * 1.3) * 0.055, [1, 1, 1], 1);
  },
};

const hoops: Furnishing = {
  name: 'Bordados na parede', room: 'studio', width: 1.15, depth: 0.1, layer: 'hung', backed: true,
  draw: (b) => { hoop(b, -0.34, 1.62, -0.03, 0.2, 0); hoop(b, 0.08, 1.75, -0.03, 0.15, 1); hoop(b, 0.41, 1.55, -0.03, 0.17, 2); hoop(b, 0.05, 1.37, -0.03, 0.13, 0); },
};

const threads: Furnishing = {
  name: 'Armário de linhas', room: 'studio', width: 0.95, depth: 0.42, layer: 'floor', backed: true,
  draw: (b) => {
    b.box(0.9, 0.62, 0.36, WOOD[1], 0, 0.41, 0).box(0.95, 0.04, 0.42, DARK_WOOD, 0, 0.74, 0); for (const x of [-0.4, 0.4]) for (const z of [-0.13, 0.13]) b.box(0.05, 0.1, 0.05, DARK_WOOD, x, 0.05, z); for (let i = 0; i < 6; i++) { const [x, y] = [(i % 2 ? 1 : -1) * 0.22, 0.2 + Math.floor(i / 2) * 0.2]; b.box(0.41, 0.17, 0.02, WOOD[2], x, y, 0.185).ball(0.017, BRASS, x, y, 0.205, [1, 1, 1], 0); }
    for (const s of [-1, 1]) b.box(0.03, 0.62, 0.2, DARK_WOOD, s * 0.43, 1.06, -0.08); b.box(0.86, 0.6, 0.015, WOOD[0], 0, 1.06, -0.17); const spools = [...CLOTH, '#8f63c7', '#c76a8a', '#7f9a4a', '#3f5f9a']; for (let row = 0; row < 3; row++) { b.box(0.86, 0.022, 0.18, DARK_WOOD, 0, 0.79 + row * 0.2, -0.08); for (let i = 0; i < 8; i++) { const x = -0.35 + i * 0.1; disc(b, 0.032, 0.085, spools[(i * 3 + row * 4) % 10]!, x, 0.855 + row * 0.2, -0.06, 8, 0.03); for (const k of [0, 1]) disc(b, 0.038, 0.012, '#d9b98a', x, 0.808 + row * 0.2 + k * 0.095, -0.06, 8); } } b.box(0.92, 0.03, 0.22, DARK_WOOD, 0, 1.38, -0.08);
  },
};

const sculptureStand: Furnishing = {
  name: 'Escultura no cavalete', room: 'studio', width: 0.6, depth: 0.6, layer: 'floor', styles: SCULPTURES,
  draw: (b, style) => {
    for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.785; b.beam([Math.cos(a) * 0.3, 0, Math.sin(a) * 0.3], [Math.cos(a) * 0.17, 0.82, Math.sin(a) * 0.17], 0.022, DARK_WOOD, 5); } b.box(0.36, 0.025, 0.36, WOOD[0], 0, 0.36, 0); disc(b, 0.23, 0.045, WOOD[2], 0, 0.84, 0, 13); disc(b, 0.17, 0.03, WET_CLAY, 0, 0.875, 0, 11); sculpture(b, 0.885, style, WET_CLAY, 1.15);
    b.ball(0.09, WET_CLAY, -0.05, 0.42, 0, [1.1, 0.7, 1], 1).beam([0.08, 0.385, 0.12], [0.13, 0.385, -0.1], 0.009, WOOD[2], 4).beam([0.03, 0.385, 0.14], [0.02, 0.385, -0.12], 0.008, IRON, 4);
  },
};

const clayTub: Furnishing = {
  name: 'Tina de barro', room: 'studio', width: 0.75, depth: 0.6, layer: 'floor', backed: true,
  draw: (b) => { b.add(new THREE.CylinderGeometry(0.27, 0.23, 0.36, 13).translate(-0.06, 0.18, 0), OLD_WOOD[0], 0.08); for (const y of [0.08, 0.28]) ring(b, 0.245 + y * 0.09, 0.013, IRON, -0.06, y, 0, 13); heap(b, -0.06, 0.34, 0, 0.13, 0.11, 6, [WET_CLAY, '#9c6146'], [1.2, 0.8, 1], 1); b.box(0.26, 0.012, 0.3, '#e8dcc8', 0.05, 0.445, -0.03).box(0.012, 0.17, 0.28, '#e8dcc8', 0.2, 0.36, -0.03); b.box(0.16, 0.12, 0.16, WET_CLAY, 0.28, 0.06, 0.16).beam([-0.2, 0.42, 0.08], [-0.3, 0.7, 0.02], 0.012, WOOD[2], 4); },
};

const worksShelf: Furnishing = {
  name: 'Estante de esculturas', room: 'studio', width: 1.15, depth: 0.42, layer: 'floor', backed: true,
  draw: (b) => {
    for (const s of [-1, 1]) for (const z of [-0.15, 0.15]) b.box(0.05, 1.62, 0.05, DARK_WOOD, s * 0.53, 0.81, z);
    for (const [row, y] of [0.14, 0.63, 1.12, 1.6].entries()) { boards(b, 0, y, 0, 1.1, 0.36, WOOD, 0.035); if (row === 3) continue; for (let i = 0; i < 3; i++) { const x = -0.34 + i * 0.34; const k = (i + row) % 4; if (k === 3) { jar(b, x, y + 0.018, 0, 0.1, row ? CLAY : DRY_CLAY); b.box(0.02, 0.02, 0.02, LINEN, x, y + 0.1, 0.1); } else b.at(x, 0, 0, k === 2 ? 0 : 0.25, () => sculpture(b, y + 0.018, k, [CLAY, DRY_CLAY, '#e6d8c0'][(i + row * 2) % 3]!, 0.72)); } } pot(b, -0.3, 1.62, 0, 0.09); b.ball(0.14, LEAVES, -0.3, 1.85, 0, [1, 0.8, 1], 0); disc(b, 0.13, 0.05, CLAY, 0.25, 1.645, 0, 11);
  },
};

const canvases: Furnishing = {
  name: 'Telas encostadas', room: 'studio', width: 1.1, depth: 0.45, layer: 'floor', backed: true,
  draw: (b) => { for (const [x, z, w, h, k] of [[-0.18, -0.16, 0.66, 0.9, 2], [0.26, -0.09, 0.5, 0.66, 1], [-0.24, 0, 0.56, 0.44, 0], [0.14, 0.09, 0.34, 0.3, 3]] as const) picture(b, x, h / 2 + 0.02, z, w, h, k, k === 1 ? undefined : k ? DARK_WOOD : WOOD[2]); for (let i = 0; i < 4; i++) b.add(new THREE.CylinderGeometry(0.032, 0.032, 0.85 + (i % 2) * 0.1, 8).rotateZ(0.05 * (i - 1)).translate(0.44 - (i % 2) * 0.05, 0.45, -0.17 + i * 0.04), i % 2 ? PAPER : LINEN); },
};

const GUARANI: Source = {
  text: 'Cestaria do povo Guarani Mbya, de taquara com cipó imbé, que é escuro. Os trançados se chamam ypará korá (losangos), ypará jaxá (linhas retas) e ypará ixy (ziguezague), e lembram a pele das cobras. Os cestos são obra dos Guarani, não da artista.',
  links: ['https://licenciaturaindigena.ufsc.br/files/2015/04/Alexandrina-da-Silva.pdf', 'https://www.maxwell.vrac.puc-rio.br/7049/7049_5.PDF', 'https://econtents.bc.unicamp.br/inpec/index.php/proa/article/download/17826/12485/46673'],
};
const STRIPS: Source = {
  text: 'Pano da costa: pano de origem africana, tecido em tiras estreitas num tear de pedal e depois costurado tira com tira. O mais antigo era azul e branco, de índigo; há registro de 1852 com listras carmim. As cores vivas vieram depois, no Brasil.',
  links: ['https://www.scielo.br/j/cpa/a/BWn36FWrSP6t5nL7z5TQL9w/?lang=pt'],
};
const BEADS: Source = {
  text: 'Duas contas de colar coloridas foram achadas no chão da senzala da Fazenda do Pinhal, em São Carlos, do século XIX. Em Salvador, crioulas usavam contas de coral, cornalina e azeviche. Aqui as cores são livres, sem imitar os fios de nenhum santo.',
  links: ['https://jornal.usp.br/?p=1002808', 'https://www.scielo.br/j/cpa/a/BWn36FWrSP6t5nL7z5TQL9w/?lang=pt'],
};
const PAULISTA: Source = {
  text: 'Cerâmica paulista, criada por mulheres tupiniquins e feita no Vale do Ribeira até o século XX. O vermelho é de taguá e o branco, de tabatinga; os sulcos em pé no ombro do pote estão numa peça registrada.',
  links: ['https://revistapesquisa.fapesp.br/no-rastro-da-ceramica-paulista/', 'https://periodicos.ufpel.edu.br/index.php/lepaarq/article/download/22874/14599'],
};

/** Woven cane. `dark` says which cells show the dark vine or the dyed cane. */
function wicker(b: Brush, x: number, y: number, z: number, r: number, h: number, weave: number, dye: string): void {
  const [cols, rows] = [40, 12];
  const VINE = '#3a2a20';
  const tone = (i: number, j: number): string => {
    if (j === 0 || j === rows - 1) return VINE;
    if (weave === 0) { const d = Math.floor(Math.abs((i % 10) - 4.5) + Math.abs(j - 5.5)) % 4; return d === 1 ? dye : d === 3 ? VINE : STRAW[2]; }
    if (weave === 1) return j % 4 === 1 ? VINE : j % 4 === 3 ? dye : STRAW[2];
    const k = (j + Math.abs((i % 8) - 4)) % 5; return k === 0 ? VINE : k === 2 ? dye : STRAW[2];
  };
  const at = (i: number, j: number): Vec3 => { const a = (i / cols) * TAU; const q = r * (0.84 + 0.16 * Math.sin((j / rows) * 2.2)); return [x + Math.cos(a) * q, y + (j / rows) * h, z + Math.sin(a) * q]; };
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const [p, q, s, t] = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]; b.triangles([...p, ...s, ...q, ...p, ...t, ...s], tone(i, j), 0.04); }
  ring(b, r * 0.97, r * 0.045, VINE, x, y + h, z, 20); disc(b, r * 0.92, 0.01, '#8a6a45', x, y + h * 0.72, z, 16);
}

const guaraniBaskets: Furnishing = {
  name: 'Cestos guarani', room: 'studio', width: 0.95, depth: 0.7, layer: 'floor', styles: ['Losangos', 'Linhas retas', 'Ziguezague'], source: GUARANI,
  draw: (b, style) => { wicker(b, -0.2, 0, -0.06, 0.22, 0.42, style, '#a8402c'); wicker(b, 0.24, 0, -0.1, 0.17, 0.28, style, '#e0a52e'); wicker(b, 0.1, 0, 0.2, 0.12, 0.17, style, '#a8402c'); for (const [x, y, z, r] of [[-0.2, 0.42, -0.06, 0.2]] as const) b.add(new THREE.TorusGeometry(r, 0.012, 4, 12, Math.PI).translate(x, y, z), '#3a2a20'); for (let i = 0; i < 5; i++) b.beam([0.22 + i * 0.012, 0.2, -0.1], [0.14 + i * 0.05, 0.62, -0.12], 0.007, STRAW[i % 3]!, 3); },
};

/** Narrow woven strips sewn side by side, whose stripes seldom meet. Hangs from `y`. */
function stripCloth(b: Brush, x: number, y: number, z: number, strips: number, w: number, long: number, kind: number): void {
  const [ground, lines] = ([['#2f4f8a', ['#f6efe0', '#f6efe0', '#7f9cc8']], ['#5f7488', ['#a8283c', '#f6efe0', '#a8283c']], ['#e8743b', ['#f6c234', '#1c8a7a', '#e2476a']], ['#e2476a', ['#f6c234', '#3f6fb0', '#f6efe0']]] as const)[kind % 4]!;
  for (let i = 0; i < strips; i++) {
    const px = x + (i - (strips - 1) / 2) * w; b.box(w * 0.97, long, 0.012, ground, px, y - long / 2, z, 0.03); b.box(w * 0.14, long, 0.02, lines[i % 3]!, px, y - long / 2, z, 0.02);
    for (let k = 0; k < 7; k++) { const at = 0.05 + (k / 7) * 0.93 + (i % 2) * 0.05; if (at < 0.97) b.box(w * 0.97, long * (k % 2 ? 0.02 : 0.045), 0.028, lines[k % 3]!, px, y - at * long, z, 0.02); }
    for (const s of [-0.3, 0, 0.3]) b.box(w * 0.1, 0.05, 0.006, lines[0], px + s * w, y - long - 0.02, z);
  }
}

const stripCloths: Furnishing = {
  name: 'Panos da costa', room: 'studio', width: 1.45, depth: 0.16, layer: 'hung', backed: true, styles: ['Índigo e branco', 'Índigo e carmim', 'Muita cor'], source: STRIPS,
  draw: (b, style) => { b.beam([-0.7, 2.02, 0], [0.7, 2.02, 0], 0.02, DARK_WOOD, 6); for (const s of [-1, 1]) b.ball(0.034, BRASS, s * 0.71, 2.02, 0); stripCloth(b, -0.33, 2.03, 0.02, 6, 0.1, 1, style); stripCloth(b, 0.35, 2.03, 0.02, 6, 0.1, 0.84, style === 2 ? 3 : style); },
};

const stripLoom: Furnishing = {
  name: 'Tear de tiras', room: 'studio', width: 0.75, depth: 1.6, layer: 'floor', styles: ['Índigo', 'Colorido'], source: STRIPS,
  draw: (b, style) => {
    const colors = style ? ['#e2476a', '#f6c234', '#1c8a7a', '#e8743b'] : ['#2f4f8a', '#f6efe0', '#2f4f8a', '#7f9cc8'];
    for (const x of [-0.27, 0.27]) { for (const z of [-0.35, 0.3]) b.beam([x, 0, z], [x, 1.3, z], 0.028, DARK_WOOD, 6); b.beam([x, 1.27, -0.4], [x, 1.27, 0.35], 0.024, WOOD[1], 5).beam([x, 0.62, -0.35], [x, 0.62, 0.3], 0.022, WOOD[1], 5); } for (const [y, z] of [[1.3, -0.35], [1.3, 0.3], [0.62, 0.3], [0.62, -0.35]] as const) b.beam([-0.3, y, z], [0.3, y, z], 0.022, WOOD[0], 6);
    // The warp runs far ahead, held by a stone; the strip rolls towards the weaver.
    for (let i = 0; i < 9; i++) b.beam([-0.05 + i * 0.0125, 0.68, 0.1], [-0.05 + i * 0.0125, 0.12, -0.72], 0.004, colors[i % 2 ? 1 : 0]!, 3); b.ball(0.085, STONE[1], 0, 0.08, -0.74, [1.2, 0.8, 0.8]);
    for (let i = 0; i < 9; i++) b.box(0.115, 0.012, 0.05, colors[i % 4]!, 0, 0.68, 0.5 - i * 0.05, 0.02); b.add(new THREE.CylinderGeometry(0.06, 0.06, 0.125, 11).rotateZ(Math.PI / 2).translate(0, 0.65, 0.54), colors[0]!).add(new THREE.CylinderGeometry(0.02, 0.02, 0.6, 6).rotateZ(Math.PI / 2).translate(0, 0.65, 0.54), WOOD[2]); for (const x of [-0.27, 0.27]) b.beam([x, 0.62, 0.3], [x, 0.65, 0.56], 0.02, WOOD[1], 5);
    for (const z of [-0.03, -0.12]) { for (const y of [0.78, 0.58]) b.box(0.24, 0.022, 0.022, WOOD[2], 0, y, z); for (let i = 0; i < 6; i++) b.beam([-0.08 + i * 0.032, 0.58, z], [-0.08 + i * 0.032, 0.78, z], 0.004, LINEN, 3); b.beam([0, 0.79, z], [0, 1.27, z], 0.006, STRAW[1], 3).beam([0, 0.57, z], [z < -0.1 ? 0.08 : -0.08, 0.08, 0.1], 0.005, STRAW[1], 3); } for (const x of [-0.08, 0.08]) b.box(0.1, 0.025, 0.24, WOOD[1], x, 0.06, 0.16);
    b.box(0.42, 0.045, 0.2, WOOD[2], 0, 0.42, 0.7); for (const x of [-0.17, 0.17]) b.box(0.045, 0.4, 0.17, DARK_WOOD, x, 0.2, 0.7); for (let i = 0; i < 3; i++) b.add(new THREE.CylinderGeometry(0.055, 0.055, 0.11, 10).translate(0.24, 0.06, -0.2 + i * 0.13), colors[i]!);
  },
};

const beadTable: Furnishing = {
  name: 'Mesa de contas', room: 'studio', width: 0.95, depth: 0.55, layer: 'floor', backed: true, source: BEADS,
  draw: (b) => {
    table(b, 0, 0, 0.9, 0.5, 0.74); b.box(0.86, 0.5, 0.025, '#3f5f9a', 0, 1.06, -0.2).box(0.9, 0.03, 0.05, DARK_WOOD, 0, 1.32, -0.2);
    const tones = ['#c23a2e', '#f6c234', '#1c8a7a', '#f6efe0', '#3f6fb0', '#e8743b', '#8f63c7', '#d8648f'];
    for (let k = 0; k < 5; k++) { const x = -0.34 + k * 0.17; for (let i = 0; i < 17; i++) { const t = (i / 16) * Math.PI; b.ball(i === 8 ? 0.021 : 0.014, tones[(k * 3 + (i * (k + 2)) % 5) % 8]!, x - Math.cos(t) * 0.058, 1.27 - Math.sin(t) * (0.24 + (k % 2) * 0.07), -0.175, [1, 1, 1], 0, 0.02); } b.ball(0.012, BRASS, x, 1.28, -0.18, [1, 1, 1], 0); }
    for (let i = 0; i < 6; i++) { const [x, z] = [-0.32 + (i % 3) * 0.2, i < 3 ? -0.06 : 0.12]; disc(b, 0.075, 0.035, CLAY, x, 0.79, z, 10, 0.05, 0.055); heap(b, x, 0.79, z, 0.045, 0.014, 9, [tones[i]!, tones[i]!, tones[(i + 3) % 8]!]); } for (let i = 0; i < 9; i++) b.ball(0.014, tones[i % 8]!, 0.24 + i * 0.016, 0.785, 0.02 + Math.sin(i) * 0.05, [1, 1, 1], 0, 0.02); b.beam([0.38, 0.78, 0.05], [0.3, 0.775, 0.18], 0.003, LINEN, 3);
  },
};

const paintedPots: Furnishing = {
  name: 'Potes pintados', room: 'studio', width: 0.95, depth: 0.5, layer: 'floor', backed: true, source: PAULISTA,
  draw: (b) => {
    boards(b, 0, 0.32, 0, 0.92, 0.42, WOOD, 0.04); for (const x of [-0.38, 0.38]) b.box(0.06, 0.3, 0.34, DARK_WOOD, x, 0.15, 0);
    for (const [k, [x, z, r, base, paint]] of ([[-0.27, -0.03, 0.16, '#a8402c', '#f3ead6'], [0.07, -0.05, 0.13, '#f3ead6', '#a8402c'], [0.33, 0, 0.1, '#33291f', '#6a5444'], [-0.06, 0.14, 0.065, '#a8402c', '#f3ead6']] as const).entries()) {
      jar(b, x, 0.345, z, r, base); for (const h of [0.72, 1.1]) ring(b, r * 0.985, r * 0.045, paint, x, 0.345 + r * h, z, 14); for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; b.beam([x + Math.cos(a) * r * 0.97, 0.345 + r * 1.16, z + Math.sin(a) * r * 0.97], [x + Math.cos(a) * r * 0.76, 0.345 + r * 1.52, z + Math.sin(a) * r * 0.76], r * 0.035, k === 2 ? '#1f1813' : paint, 3); }
    }
    jar(b, 0, 0, 0, 0.12, CLAY);
  },
};

export const STUDIO = {
  'strip-loom': stripLoom, 'strip-cloths': stripCloths, 'guarani-baskets': guaraniBaskets, 'bead-table': beadTable, 'painted-pots': paintedPots,
  easel: studioEasel, 'paint-table': paintTable, 'pigment-shelf': pigmentShelf, paintings, canvases, 'drawing-desk': drawingDesk, drawings,
  'embroidery-stand': embroideryStand, hoops, 'thread-cabinet': threads, 'sculpture-stand': sculptureStand, 'clay-tub': clayTub, 'sculpture-shelf': worksShelf,
} as const satisfies Record<string, Furnishing>;
