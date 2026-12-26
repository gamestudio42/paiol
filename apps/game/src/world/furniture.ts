import * as THREE from 'three';
import type { NewThingType, ThingType } from '@paiol/sim';
import type { Dish } from '../year/stores';
import { buildNewThing, isNewThing } from '@paiol/pecas-novas';
import { newKit } from './looks';
import { createRng } from '../core/random';
import { Builder } from './builder';
import { BLUE, CLAY, CLOTH, CORN, DARK_WOOD, INSIDE, OLD_WOOD, STONE, STRAW, WOOD } from './palette';
import { plantMaterial } from './wind';

const IRON = '#3a3634';
const COPPER = '#c8703a';
const TIN = '#aeb4b2';
const LINEN = '#f6efe0';
const EMBER = new THREE.MeshBasicMaterial({ color: '#ff9a3c' });
const FLAME = plantMaterial(0.3);

function legs(b: Builder, w: number, d: number, h: number, color: string, r = 0.07): void {
  for (const x of [-w / 2 + r, w / 2 - r]) for (const z of [-d / 2 + r, d / 2 - r]) b.box(r, h, r, color, x, h / 2, z);
}
function pan(b: Builder, r: number, h: number, color: string, x: number, y: number, z: number, lid = false): void {
  b.add(new THREE.CylinderGeometry(r, r * 0.82, h, 9).translate(x, y + h / 2, z), color, 0.04);
  if (lid) b.add(new THREE.CylinderGeometry(r * 0.35, r * 1.02, h * 0.22, 9).translate(x, y + h * 1.1, z), color, 0.04).ball(r * 0.14, color, x, y + h * 1.28, z);
  else b.add(new THREE.CylinderGeometry(r * 0.88, r * 0.88, 0.01, 9).translate(x, y + h, z), INSIDE, 0);
  for (const s of [-1, 1]) b.box(0.08, 0.03, 0.05, color, x + s * (r + 0.02), y + h * 0.8, z);
}
/** A string of sausages hanging in a loop. */
function links(b: Builder, x: number, y: number, z: number, drop: number, color: string): void {
  const n = 6;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const px = x + (t - 0.5) * 0.24;
    const py = y - Math.sin(Math.PI * t) * drop;
    b.add(new THREE.CapsuleGeometry(0.036, 0.1, 2, 6).rotateZ((0.5 - t) * -1.2).translate(px, py, z), color, 0.08);
  }
}
function quilt(b: Builder, w: number, from: number, to: number, y: number, seed: number): void {
  const cols = Math.round(w / 0.3);
  const rows = Math.round((to - from) / 0.3);
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      b.box(w / cols, 0.07, (to - from) / rows, CLOTH[(i * 2 + j * 3 + seed) % 6]!, -w / 2 + (w / cols) * (i + 0.5), y, from + ((to - from) / rows) * (j + 0.5), 0.05);
    }
  }
  // It hangs over the sides.
  for (const s of [-1, 1]) b.box(0.05, 0.24, to - from, CLOTH[(seed + 1) % 6]!, s * (w / 2 + 0.01), y - 0.1, (from + to) / 2);
}

const DRAW: Record<Exclude<ThingType, NewThingType>, (b: Builder) => void> = {
  stove(b) {
    // Lime and red clay, an iron plate, and the fumeiro over it.
    b.box(1.7, 0.72, 0.78, '#efe2c8', 0, 0.36, 0).box(1.74, 0.16, 0.82, '#a8512f', 0, 0.08, 0).box(1.76, 0.1, 0.84, '#b8573a', 0, 0.77, 0);
    b.box(1.05, 0.03, 0.52, IRON, 0.18, 0.83, 0.02);
    b.box(0.4, 0.34, 0.06, INSIDE, -0.35, 0.42, 0.38).box(0.46, 0.06, 0.1, '#b8573a', -0.35, 0.62, 0.39);
    for (let i = 0; i < 4; i++) b.beam([-0.48 + i * 0.09, 0.3, 0.1], [-0.5 + i * 0.1, 0.32, 0.6], 0.035, OLD_WOOD[i % 3]!);
    pan(b, 0.19, 0.2, IRON, 0.02, 0.85, 0, true);
    pan(b, 0.15, 0.14, TIN, 0.45, 0.85, 0.08);
    b.add(new THREE.CylinderGeometry(0.07, 0.11, 0.2, 8).translate(-0.62, 0.92, -0.12), '#5c7fa8').beam([-0.55, 0.98, -0.12], [-0.45, 1.05, -0.12], 0.018, '#5c7fa8');
    for (const x of [-0.8, 0.8]) b.box(0.07, 2.15, 0.07, DARK_WOOD, x, 1.07, -0.34).beam([x, 1.98, -0.36], [x, 2.05, 0.28], 0.03, DARK_WOOD);
    for (const z of [-0.12, 0.2]) b.beam([-0.95, 2.02, z], [0.95, 2.02, z], 0.025, WOOD[0]);
    links(b, -0.55, 1.98, 0.2, 0.34, '#a33d2a');
    links(b, -0.2, 1.98, 0.2, 0.28, '#b4472f');
    links(b, 0.2, 1.98, -0.12, 0.34, '#8f3324');
    b.box(0.26, 0.36, 0.05, '#f0d9c0', 0.58, 1.76, 0.2).box(0.26, 0.07, 0.055, '#b8573a', 0.58, 1.62, 0.2);
    links(b, 0.58, 1.98, -0.12, 0.3, '#a33d2a');
  },
  worktable(b) {
    legs(b, 1.3, 0.6, 0.8, DARK_WOOD, 0.08);
    b.box(1.34, 0.08, 0.64, WOOD[2], 0, 0.83, 0).box(1.15, 0.05, 0.5, WOOD[0], 0, 0.3, 0);
    b.add(new THREE.SphereGeometry(0.24, 9, 4, 0, 6.29, Math.PI / 2, Math.PI / 2).scale(1.25, 0.6, 0.85).translate(-0.32, 1.02, 0.02), WOOD[1]).ball(0.17, '#f4e6c4', -0.32, 1, 0.02, [1.2, 0.5, 0.8]);
    b.box(0.36, 0.04, 0.24, OLD_WOOD[2], 0.2, 0.89, 0.1).ball(0.07, '#a33d2a', 0.14, 0.94, 0.1).ball(0.06, '#e8dcc0', 0.27, 0.94, 0.12);
    b.beam([0.3, 0.92, 0.02], [0.44, 0.92, 0.12], 0.014, TIN, 4);
    b.add(new THREE.CylinderGeometry(0.1, 0.07, 0.17, 8).translate(0.5, 0.95, -0.14), WOOD[1]).beam([0.5, 0.98, -0.14], [0.58, 1.22, -0.1], 0.02, DARK_WOOD);
    for (let i = 0; i < 4; i++) b.ball(0.13, [CORN[0], '#7fa04a', '#e0893a', '#d8342b'][i]!, -0.42 + i * 0.27, 0.42, 0, [1, 0.8, 1]);
  },
  cupboard(b) {
    b.box(1.2, 0.86, 0.46, '#5f8f7a', 0, 0.45, 0).box(1.26, 0.06, 0.5, DARK_WOOD, 0, 0.9, 0);
    for (const s of [-1, 1]) b.box(0.52, 0.66, 0.04, '#7fae95', s * 0.29, 0.45, 0.24).ball(0.03, DARK_WOOD, s * 0.08, 0.47, 0.28);
    b.box(1.2, 0.95, 0.05, '#4d7a67', 0, 1.4, -0.2);
    for (const x of [-0.58, 0.58]) b.box(0.05, 0.95, 0.28, '#5f8f7a', x, 1.4, -0.08);
    for (const y of [1.2, 1.55, 1.88]) b.box(1.2, 0.04, 0.3, '#5f8f7a', 0, y, -0.07);
    for (let i = 0; i < 5; i++) b.add(new THREE.CylinderGeometry(0.11, 0.11, 0.02, 10).rotateX(Math.PI / 2 - 0.15).translate(-0.44 + i * 0.22, 1.35, -0.12), i % 2 ? LINEN : '#8fb0d0');
    for (let i = 0; i < 4; i++) b.add(new THREE.CylinderGeometry(0.06, 0.05, 0.12, 7).translate(-0.4 + i * 0.26, 1.64, -0.05), [CLAY, LINEN, BLUE, '#d8342b'][i]!);
    b.add(new THREE.CylinderGeometry(0.09, 0.11, 0.2, 8).translate(-0.3, 1.03, 0.02), '#f6efe0').ball(0.12, '#e3b84a', 0.25, 1, 0.02, [1, 0.6, 1]);
  },
  lard(b) {
    // Meat kept in lard: two tins and a crock with a cloth on it.
    for (const [x, z, h] of [[-0.24, -0.04, 0.46], [0.08, 0.02, 0.38]] as const) {
      b.add(new THREE.CylinderGeometry(0.16, 0.16, h, 10).translate(x, h / 2, z), TIN, 0.05).add(new THREE.CylinderGeometry(0.17, 0.17, 0.03, 10).translate(x, h, z), '#8b918f');
      b.add(new THREE.CylinderGeometry(0.163, 0.163, 0.13, 10).translate(x, h * 0.55, z), '#c8433a', 0.02);
    }
    b.ball(0.13, CLAY, 0.31, 0.14, 0, [0.9, 1.1, 0.9]).add(new THREE.CylinderGeometry(0.09, 0.11, 0.05, 9).translate(0.31, 0.28, 0), LINEN);
  },
  jar(b) {
    b.box(0.42, 0.05, 0.42, WOOD[1], 0, 0.5, 0);
    legs(b, 0.42, 0.42, 0.48, DARK_WOOD, 0.05);
    b.ball(0.21, CLAY, 0, 0.72, 0, [1, 1.05, 1]).add(new THREE.CylinderGeometry(0.12, 0.14, 0.1, 9).translate(0, 0.95, 0), CLAY).add(new THREE.CylinderGeometry(0.15, 0.15, 0.03, 9).translate(0, 1.01, 0), WOOD[2]);
    b.add(new THREE.CylinderGeometry(0.05, 0.045, 0.1, 7).translate(0.05, 1.08, 0), TIN);
  },
  pans(b) {
    b.beam([-0.62, 1.85, -0.03], [0.62, 1.85, -0.03], 0.024, DARK_WOOD).box(0.06, 0.12, 0.06, DARK_WOOD, -0.5, 1.88, -0.07).box(0.06, 0.12, 0.06, DARK_WOOD, 0.5, 1.88, -0.07);
    // Copper pans show their round bottoms.
    for (const [x, r, color] of [[-0.42, 0.21, COPPER], [0.02, 0.17, COPPER], [0.37, 0.14, IRON]] as const) {
      b.add(new THREE.SphereGeometry(r, 10, 5, 0, 6.29, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(1, 1, 0.6).translate(x, 1.77 - r, -0.05), color, 0.07);
      b.beam([x, 1.83, -0.03], [x, 1.75, -0.04], 0.014, IRON, 4);
    }
    for (const [i, x] of [0.54, 0.6].entries()) b.beam([x, 1.84, 0], [x, 1.45 + i * 0.05, 0], 0.012, WOOD[2], 4).ball(0.045, WOOD[2], x, 1.43 + i * 0.05, 0, [1, 1.3, 0.4], 0);
  },
  sausages(b) {
    b.beam([-0.65, 1.95, 0.04], [0.65, 1.95, 0.04], 0.026, WOOD[0]);
    for (const x of [-0.6, 0.6]) b.beam([x, 1.95, 0.08], [x, 1.8, -0.14], 0.022, DARK_WOOD);
    links(b, -0.46, 1.92, 0.04, 0.42, '#a33d2a');
    links(b, -0.18, 1.92, 0.04, 0.32, '#b4472f');
    b.box(0.24, 0.42, 0.06, '#f0d9c0', 0.12, 1.68, 0.04).box(0.24, 0.08, 0.065, '#c0573c', 0.12, 1.55, 0.04).box(0.24, 0.05, 0.065, '#c0573c', 0.12, 1.75, 0.04);
    b.ball(0.13, '#9c4630', 0.45, 1.66, 0.04, [0.85, 1.5, 0.6]).beam([0.45, 1.92, 0.04], [0.45, 1.82, 0.04], 0.012, STRAW[1], 4).ball(0.05, LINEN, 0.45, 1.45, 0.04);
  },
  table(b) {
    legs(b, 1.4, 0.76, 0.74, DARK_WOOD, 0.09);
    for (let i = 0; i < 4; i++) b.box(1.5, 0.06, 0.2, WOOD[i % 3]!, 0, 0.77, -0.31 + i * 0.207);
    for (const s of [-1, 1]) b.box(1.36, 0.06, 0.24, WOOD[1], 0, 0.43, s * 0.6).box(0.08, 0.42, 0.2, DARK_WOOD, -0.55, 0.21, s * 0.6).box(0.08, 0.42, 0.2, DARK_WOOD, 0.55, 0.21, s * 0.6);
    b.box(0.5, 0.012, 0.82, '#c8433a', 0, 0.807, 0, 0.02);
    for (const [x, z] of [[-0.45, 0.24], [0.45, 0.24], [-0.45, -0.24], [0.45, -0.24]] as const) b.add(new THREE.CylinderGeometry(0.13, 0.1, 0.03, 10).translate(x, 0.82, z), LINEN);
    pan(b, 0.15, 0.13, CLAY, 0, 0.81, -0.05);
    b.ball(0.12, '#d9a052', 0.05, 0.86, 0.24, [1.3, 0.7, 0.8]).add(new THREE.CylinderGeometry(0.05, 0.07, 0.18, 8).translate(-0.22, 0.9, 0.02), '#5c7fa8');
  },
  chair(b) {
    legs(b, 0.42, 0.42, 0.44, DARK_WOOD, 0.05);
    b.box(0.44, 0.05, 0.42, STRAW[1], 0, 0.46, 0);
    for (const x of [-0.18, 0.18]) b.box(0.05, 0.55, 0.05, DARK_WOOD, x, 0.72, -0.19);
    for (const y of [0.68, 0.9]) b.box(0.36, 0.09, 0.03, WOOD[1], 0, y, -0.19);
  },
  rocker(b) {
    for (const x of [-0.25, 0.25]) {
      for (let i = 0; i < 6; i++) {
        const at = (k: number): readonly [number, number, number] => { const t = k / 6 - 0.5; return [x, 0.03 + t * t * 0.42, t * 0.95]; };
        b.beam(at(i), at(i + 1), 0.026, DARK_WOOD, 4);
      }
      b.beam([x, 0.08, 0.22], [x, 0.62, 0.24], 0.024, DARK_WOOD).beam([x, 0.08, -0.22], [x, 1.12, -0.36], 0.026, DARK_WOOD).beam([x, 0.62, 0.28], [x, 0.66, -0.27], 0.028, WOOD[1]);
    }
    b.box(0.5, 0.05, 0.5, STRAW[1], 0, 0.42, 0).box(0.46, 0.06, 0.42, '#c8433a', 0, 0.47, 0.02);
    for (let i = 0; i < 4; i++) b.beam([-0.16 + i * 0.107, 0.45, -0.24], [-0.16 + i * 0.107, 1.05, -0.35], 0.016, WOOD[0], 4);
    b.beam([-0.27, 1.1, -0.36], [0.27, 1.1, -0.36], 0.04, DARK_WOOD);
  },
  hammock(b) {
    for (const s of [-1, 1]) b.beam([s * 1.1, 0, 0], [s * 1.1, 1.65, 0], 0.045, DARK_WOOD).box(0.1, 0.06, 0.7, DARK_WOOD, s * 1.1, 0.03, 0).beam([s * 1.1, 0.05, 0], [s * 0.7, 0.05, 0], 0.035, DARK_WOOD);
    const cloth: number[] = [];
    const p = (t: number): readonly [number, number, number] => [-1.08 + 2.16 * t, 1.5 - Math.sin(Math.PI * t) * 0.92, 0.04 + 0.34 * Math.sin(Math.PI * t)];
    for (let i = 0; i < 10; i++) {
      const [ax, ay, aw] = p(i / 10);
      const [bx, by, bw] = p((i + 1) / 10);
      for (const s of [-1, 1]) {
        const lift = 0.22;
        cloth.push(ax, ay, 0, ax, ay + aw * lift * 2, s * aw, bx, by + bw * lift * 2, s * bw, ax, ay, 0, bx, by + bw * lift * 2, s * bw, bx, by, 0);
      }
    }
    b.triangles(cloth, '#3f8f86', 0.12);
    // The pillow lies along the slope of the cloth, clear of it.
    b.add(new THREE.SphereGeometry(0.13, 14, 10).scale(1.25, 0.42, 0.85).rotateZ(-0.727).translate(-0.435, 0.865, 0), LINEN);
  },
  oratory(b) {
    b.box(0.72, 0.82, 0.38, WOOD[0], 0, 0.42, 0).box(0.8, 0.05, 0.45, DARK_WOOD, 0, 0.85, 0).box(0.7, 0.012, 0.47, LINEN, 0, 0.882, 0.01, 0.02);
    b.box(0.46, 0.6, 0.24, BLUE, 0, 1.18, -0.08).box(0.36, 0.46, 0.05, '#f0dca8', 0, 1.17, 0.03);
    b.triangles([-0.27, 1.48, 0.05, 0.27, 1.48, 0.05, 0, 1.72, 0.05], BLUE).box(0.03, 0.16, 0.03, '#d9b04a', 0, 1.8, 0.03).box(0.1, 0.03, 0.03, '#d9b04a', 0, 1.82, 0.03);
    for (const s of [-1, 1]) b.at(s * 0.23, 1.17, 0.05, s * 0.9, () => b.box(0.2, 0.54, 0.03, '#4f88c0', s * 0.1, 0, 0));
    b.add(new THREE.ConeGeometry(0.075, 0.26, 7).translate(0, 1.08, 0.08), '#3f6fb0').ball(0.045, '#c08a62', 0, 1.24, 0.08);
    for (const s of [-1, 1]) {
      b.add(new THREE.CylinderGeometry(0.02, 0.02, 0.13, 6).translate(s * 0.29, 0.95, 0.12), LINEN).ball(0.022, '#ffb84a', s * 0.29, 1.04, 0.12, [1, 1.6, 1], 0, 0);
      for (let i = 0; i < 4; i++) b.ball(0.04, ['#e2476a', '#f6c234'][i % 2]!, s * 0.17 + (i % 2) * 0.05, 0.94 + i * 0.03, 0.15, [1, 1, 1], 0);
    }
  },
  sewing(b) {
    for (const x of [-0.36, 0.36]) b.box(0.05, 0.7, 0.42, IRON, x, 0.36, 0).beam([x, 0.05, -0.2], [-x, 0.65, -0.2], 0.018, IRON, 4);
    b.box(0.5, 0.03, 0.3, IRON, 0, 0.12, 0.02).box(0.95, 0.05, 0.52, WOOD[1], 0, 0.73, 0);
    b.box(0.5, 0.05, 0.16, IRON, 0.05, 0.78, -0.05).box(0.09, 0.26, 0.1, IRON, 0.25, 0.9, -0.05).box(0.42, 0.09, 0.09, IRON, 0.07, 1.03, -0.05).box(0.07, 0.2, 0.07, IRON, -0.13, 0.94, -0.05);
    b.add(new THREE.CylinderGeometry(0.1, 0.1, 0.03, 10).rotateZ(Math.PI / 2).translate(0.32, 0.98, -0.05), '#d9b04a').box(0.4, 0.02, 0.36, '#e8743b', -0.24, 0.8, 0.06).box(0.3, 0.3, 0.02, '#e8743b', -0.24, 0.63, 0.26);
  },
  mat(b) {
    for (let i = 0; i < 9; i++) b.box(1.7 / 9, 0.025, 1.1, ['#c8433a', '#e8c37a', '#3f7f8a', '#e8c37a'][i % 4]!, -0.85 + (1.7 / 9) * (i + 0.5), 0.015, 0, 0.04);
    for (const s of [-1, 1]) for (let i = 0; i < 12; i++) b.box(0.07, 0.015, 0.02, LINEN, s * 0.88, 0.012, -0.5 + i * 0.09);
  },
  bed(b) {
    for (const x of [-0.7, 0.7]) b.box(0.09, 1.15, 0.09, DARK_WOOD, x, 0.57, -0.93).box(0.09, 0.7, 0.09, DARK_WOOD, x, 0.35, 0.93).ball(0.07, DARK_WOOD, x, 1.18, -0.93).ball(0.06, DARK_WOOD, x, 0.74, 0.93);
    b.box(1.4, 0.5, 0.05, WOOD[0], 0, 0.85, -0.94).box(1.4, 0.22, 0.05, WOOD[0], 0, 0.5, 0.94).box(1.46, 0.14, 1.84, DARK_WOOD, 0, 0.32, 0);
    b.box(1.38, 0.2, 1.8, LINEN, 0, 0.46, 0, 0.02);
    quilt(b, 1.42, -0.35, 0.88, 0.57, 0);
    for (const s of [-1, 1]) b.ball(0.24, LINEN, s * 0.34, 0.63, -0.66, [1.25, 0.42, 0.75], 1, 0.02);
    b.add(new THREE.CylinderGeometry(0.13, 0.1, 0.13, 9).translate(0.45, 0.07, 0.75), LINEN).box(0.08, 0.02, 0.03, BLUE, 0.6, 0.09, 0.75);
  },
  cot(b) {
    for (const x of [-0.4, 0.4]) b.box(0.07, 0.8, 0.07, DARK_WOOD, x, 0.4, -0.87).box(0.07, 0.55, 0.07, DARK_WOOD, x, 0.27, 0.87);
    b.box(0.8, 0.28, 0.04, WOOD[1], 0, 0.64, -0.87).box(0.84, 0.1, 1.76, DARK_WOOD, 0, 0.3, 0).box(0.8, 0.15, 1.7, LINEN, 0, 0.41, 0, 0.02);
    quilt(b, 0.82, -0.32, 0.82, 0.5, 3);
    b.ball(0.23, LINEN, 0, 0.54, -0.62, [1.2, 0.4, 0.75], 1, 0.02);
  },
  cradle(b) {
    for (const x of [-0.36, 0.36]) {
      for (let i = 0; i < 4; i++) {
        const at = (k: number): readonly [number, number, number] => { const t = k / 4 - 0.5; return [x, 0.03 + t * t * 0.4, t * 0.6]; };
        b.beam(at(i), at(i + 1), 0.024, DARK_WOOD, 4);
      }
      b.box(0.05, 0.5, 0.42, WOOD[0], x + Math.sign(x) * 0.06, 0.36, 0);
    }
    for (const s of [-1, 1]) b.box(0.84, 0.26, 0.04, WOOD[2], 0, 0.36, s * 0.22);
    b.box(0.8, 0.05, 0.42, WOOD[0], 0, 0.22, 0).box(0.76, 0.14, 0.38, LINEN, 0, 0.32, 0, 0.02).box(0.48, 0.05, 0.4, '#a9cfe0', 0.12, 0.42, 0).ball(0.11, LINEN, -0.27, 0.42, 0, [0.8, 0.5, 1.2]);
  },
  chest(b) {
    b.box(1, 0.42, 0.5, '#8f5a35', 0, 0.25, 0).add(new THREE.CylinderGeometry(0.25, 0.25, 1, 10, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).scale(1, 0.7, 1).translate(0, 0.46, 0), '#a5693d');
    for (const x of [-0.36, 0.36]) b.box(0.07, 0.44, 0.53, DARK_WOOD, x, 0.26, 0);
    b.box(0.12, 0.13, 0.04, '#d9b04a', 0, 0.43, 0.26).box(0.6, 0.05, 0.36, '#e2b8a8', 0.05, 0.66, 0);
  },
  washstand(b) {
    legs(b, 0.62, 0.44, 0.74, DARK_WOOD, 0.06);
    b.box(0.68, 0.05, 0.48, WOOD[2], 0, 0.75, 0).box(0.56, 0.04, 0.38, WOOD[0], 0, 0.25, 0);
    b.add(new THREE.CylinderGeometry(0.2, 0.13, 0.11, 11).translate(-0.08, 0.83, 0.03), LINEN, 0.02).add(new THREE.CylinderGeometry(0.17, 0.17, 0.01, 11).translate(-0.08, 0.875, 0.03), '#8fc0d4', 0);
    b.ball(0.1, LINEN, 0.22, 0.88, -0.06, [0.95, 1.1, 0.95]).add(new THREE.CylinderGeometry(0.06, 0.05, 0.12, 8).translate(0.22, 1.02, -0.06), LINEN).add(new THREE.CylinderGeometry(0.102, 0.102, 0.025, 9).translate(0.22, 0.88, -0.06), BLUE);
    b.box(0.42, 0.52, 0.04, DARK_WOOD, 0, 1.4, -0.2).box(0.33, 0.43, 0.05, '#c9e0e4', 0, 1.4, -0.19, 0).box(0.05, 0.36, 0.2, '#e8743b', 0.34, 0.55, 0.05).box(0.05, 0.04, 0.24, STONE[2], -0.34, 0.72, 0);
  },
};

/** Rice with beans on every plate, and a bowl of rice pudding with cinnamon in the months of the feasts. */
export function serve(dishes: readonly Dish[]): THREE.Object3D {
  const b = new Builder(createRng(43));
  const y = 0.83;
  if (dishes.includes('rice-and-beans')) for (const x of [-0.45, 0.45]) for (const z of [-0.24, 0.24]) b.ball(0.066, '#fffaf0', x - 0.038, y + 0.012, z, [1, 0.55, 1.15], 1, 0.03).ball(0.058, '#5a2f1d', x + 0.05, y + 0.008, z, [0.9, 0.45, 1.2], 1, 0.08);
  if (dishes.includes('rice-pudding')) pudding(b, 0.64, y - 0.02, 0, 0.1);
  if (dishes.includes('fish')) {
    // Two fried lambari on the rim of each plate.
    for (const x of [-0.45, 0.45]) for (const z of [-0.24, 0.24]) for (const i of [0, 1]) {
      const out = z + 0.075 + i * 0.04;
      b.ball(0.025, i ? '#c98534' : '#dc9a40', x, y + 0.03, out, [2.7, 0.8, 0.72], 1, 0.08).ball(0.02, '#a35f24', x + 0.075, y + 0.03, out, [0.6, 0.6, 1.1], 0, 0.05);
    }
  }
  return b.mesh();
}
export function pudding(b: Builder, x: number, y: number, z: number, r: number): void {
  b.add(new THREE.CylinderGeometry(r, r * 0.66, r * 0.7, 12).translate(x, y + r * 0.35, z), CLAY).add(new THREE.CylinderGeometry(r * 0.9, r * 0.9, 0.012, 12).translate(x, y + r * 0.71, z), '#fff6e0', 0.02);
  // Cinnamon, sprinkled in a cross.
  for (const turn of [0.6, 0.6 + Math.PI / 2]) b.add(new THREE.BoxGeometry(r * 1.4, 0.006, r * 0.2).rotateY(turn).translate(x, y + r * 0.71 + 0.008, z), '#a5602f', 0.08);
}

/** What a settled family adds to its table: more on the plates, a cake and flowers. `served` leaves the plates as they are. */
export function spread(served = false): THREE.Object3D {
  const b = new Builder(createRng(41));
  const y = 0.83;
  if (!served) for (const [x, z, food] of [[-0.45, 0.24, '#e3b84a'], [0.45, 0.24, '#8a4a2c'], [-0.45, -0.24, '#8a4a2c'], [0.45, -0.24, '#e3b84a']] as const) b.ball(0.075, food, x, y + 0.02, z, [1, 0.5, 1]).ball(0.045, '#5d8a4a', x + 0.05, y + 0.03, z + 0.03, [1, 0.6, 1]);
  b.add(new THREE.CylinderGeometry(0.13, 0.13, 0.09, 10).translate(-0.18, y + 0.04, -0.24), '#c98a45').ball(0.05, '#fbf4e4', -0.18, y + 0.09, -0.24, [2, 0.4, 2], 0);
  b.add(new THREE.CylinderGeometry(0.16, 0.1, 0.07, 9).translate(0.22, y + 0.03, -0.12), WOOD[1]);
  for (let i = 0; i < 4; i++) b.ball(0.055, ['#e0893a', '#f0c23b', '#d8342b', '#e0893a'][i]!, 0.18 + (i % 2) * 0.09, y + 0.1, -0.16 + Math.floor(i / 2) * 0.09);
  b.add(new THREE.CylinderGeometry(0.045, 0.06, 0.16, 8).translate(0.24, y + 0.07, 0.22), CLAY);
  for (let i = 0; i < 5; i++) b.ball(0.05, ['#e2476a', '#f6c234', '#fbf4e4'][i % 3]!, 0.24 + Math.cos(i * 1.3) * 0.07, y + 0.25 + (i % 2) * 0.05, 0.22 + Math.sin(i * 1.3) * 0.07);
  return b.mesh();
}

const made = new Map<string, THREE.Object3D[]>();

/** One piece of furniture, standing on its own floor with the back to -z. */
export function furnish(type: ThingType, style = 0): THREE.Object3D[] {
  const key = `${type} ${style}`;
  let parts = made.get(key);
  if (!parts && isNewThing(type)) made.set(key, (parts = buildNewThing(type, newKit, style)));
  if (!parts && !isNewThing(type)) {
    const b = new Builder(createRng(type.length * 31));
    DRAW[type](b);
    parts = [b.mesh()];
    if (type === 'stove') {
      const embers = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.1, 0.02).translate(-0.35, 0.31, 0.415), EMBER);
      const f = new Builder(createRng(3));
      for (let i = 0; i < 4; i++) f.add(new THREE.ConeGeometry(0.05, 0.2 + (i % 2) * 0.06, 5).translate(-0.47 + i * 0.08, 0.42, 0.42), ['#ffb23c', '#ff7a2a'][i % 2]!);
      const g = f.geometry();
      const p = g.getAttribute('position');
      const sway = Array.from({ length: p.count }, (_, i) => Math.max(0, p.getY(i) - 0.35) * 2);
      g.setAttribute('sway', new THREE.Float32BufferAttribute(sway, 1));
      g.setAttribute('leaf', new THREE.Float32BufferAttribute(sway.map(() => 0), 1));
      parts.push(embers, new THREE.Mesh(g, FLAME));
    }
    made.set(key, parts);
  }
  return parts!.map((part) => part.clone());
}


