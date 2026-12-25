import * as THREE from 'three';
import { BLUE, BRASS, CLAY, CLOTH, CORN, DARK_WOOD, EARTH, FOAM, FRESH, INSIDE, IRON, LINEN, MOSS, OLD_WOOD, OCHRE, STEEL, STONE, STRAW, TILE, TIN, WATER, WOOD } from './colors';
import { preserve, around, barrel, basket, blade, blossom, boards, bush, disc, gable, heap, jar, legs, ring, sack, sheet, stones, table, TAU, wheel } from './shapes';
import type { Brush, Piece, Vec3 } from './types';

const one = (draw: (b: Brush) => void): (() => { draw: (b: Brush) => void }[]) => () => [{ draw }];
const FRONT = Math.PI;

// ---- Work

const mortar: Piece = {
  name: 'Pilão', group: 'yard', kind: 'charm', width: 1.3, depth: 1.1,
  parts: one((b) => {
    const points = [[0.3, 0], [0.32, 0.08], [0.2, 0.3], [0.2, 0.42], [0.33, 0.62], [0.35, 0.92], [0.27, 0.92], [0.12, 0.66]].map(([x, y]) => new THREE.Vector2(x!, y!));
    b.add(new THREE.LatheGeometry(points, 11), OLD_WOOD[1], 0.09);
    disc(b, 0.24, 0.02, CORN[2], 0, 0.84, 0, 10, 0.1);
    for (const [x, z, lean] of [[0.08, 0, 0.28], [-0.1, 0.05, -0.3]] as const) b.beam([x, 0.72, z], [x + lean, 1.95, z - 0.08], 0.032, WOOD[2], 6).beam([x, 0.72, z], [x + lean * 0.3, 1.1, z], 0.06, WOOD[0], 6).beam([x + lean * 0.75, 1.66, z - 0.06], [x + lean, 1.95, z - 0.08], 0.055, WOOD[0], 6);
    disc(b, 0.24, 0.05, STRAW[1], 0.46, 0.04, 0.3, 12).add(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 12).translate(0.46, 0.07, 0.3), '#f7e6ad', 0.08);
  }),
  spots: [{ x: 0, z: 0.75, turn: FRONT, chore: 'reach' }],
};

const woodpile: Piece = {
  name: 'Pilha de lenha', group: 'yard', kind: 'charm', width: 2.7, depth: 1.5, styles: ['Aberta', 'Coberta'],
  parts: ({ style }) => [{ draw: (b) => {
    for (const s of [-1, 1]) b.beam([s * 1.1, -0.2, 0.1], [s * 1.12, 1.35, 0.1], 0.06, DARK_WOOD, 6).beam([s * 1.1, -0.2, -0.25], [s * 1.12, style ? 1.75 : 1.35, -0.25], 0.06, DARK_WOOD, 6);
    for (let row = 0; row < 7; row++) for (let i = 0; i < 11 - (row % 2); i++) {
      const r = 0.092 + b.rng() * 0.014;
      const [x, y] = [(i + (row % 2) * 0.5 - 5) * 0.2, 0.1 + row * 0.172];
      b.add(new THREE.CylinderGeometry(r, r, 0.62 + b.rng() * 0.12, 6).rotateX(Math.PI / 2).translate(x, y, -0.05), OLD_WOOD[(i + row) % 3]!, 0.08);
      b.add(new THREE.CylinderGeometry(r * 0.8, r * 0.8, 0.02, 6).rotateX(Math.PI / 2).translate(x, y, 0.31), WOOD[2], 0.1);
    }
    if (style) b.slope([-1.35, 1.78, -0.5], [2.7, 0, 0], [0, -0.34, 1.15], STRAW, 'straw');
  } }],
};

const choppingBlock: Piece = {
  name: 'Cepo e machado', group: 'yard', kind: 'charm', width: 1.3, depth: 1.1,
  parts: one((b) => {
    disc(b, 0.3, 0.46, OLD_WOOD[1], 0, 0.21, 0, 10, 0.07, 0.34);
    disc(b, 0.27, 0.02, WOOD[2], 0, 0.445, 0, 10);
    ring(b, 0.15, 0.008, WOOD[1], 0, 0.455, 0);
    b.beam([-0.03, 0.55, 0], [0.55, 0.86, 0.1], 0.024, WOOD[0], 5).box(0.09, 0.25, 0.045, STEEL, -0.04, 0.54, 0);
    for (const [x, z, a] of [[0.45, 0.32, 0.6], [-0.45, 0.25, 2], [-0.4, -0.3, 1], [0.4, -0.35, 2.6], [0.05, 0.45, 0.1]] as const) b.at(x, 0.07, z, a, () => b.add(new THREE.CylinderGeometry(0.1, 0.1, 0.46, 3).rotateZ(Math.PI / 2), WOOD[Math.floor(b.rng() * 3)]!, 0.1));
    for (let i = 0; i < 16; i++) b.box(0.07, 0.015, 0.035, STRAW[i % 3]!, (b.rng() - 0.5) * 1.1, 0.012, (b.rng() - 0.5) * 0.95);
  }),
  spots: [{ x: 0, z: 0.75, turn: FRONT, chore: 'hoe' }],
};

const grindstone: Piece = {
  name: 'Rebolo', group: 'yard', kind: 'charm', width: 1.2, depth: 0.9,
  parts: one((b) => {
    for (const x of [-0.45, 0.45]) for (const z of [-0.18, 0.18]) b.beam([x * 1.1, 0, z * 1.4], [x, 0.62, z], 0.04, DARK_WOOD, 5);
    for (const z of [-0.18, 0.18]) b.box(1.1, 0.08, 0.07, WOOD[0], 0, 0.62, z);
    b.add(new THREE.CylinderGeometry(0.33, 0.33, 0.11, 14).rotateX(Math.PI / 2).translate(0, 0.68, 0), STONE[2], 0.06);
    b.beam([0, 0.68, -0.28], [0, 0.68, 0.32], 0.022, IRON).beam([0, 0.68, 0.32], [0.12, 0.52, 0.32], 0.018, IRON).beam([0.12, 0.52, 0.32], [0.12, 0.52, 0.44], 0.026, WOOD[2]);
    b.box(0.6, 0.12, 0.2, OLD_WOOD[1], 0, 0.36, 0).box(0.52, 0.02, 0.14, WATER, 0, 0.425, 0, 0);
  }),
  spots: [{ x: 0, z: 0.7, turn: FRONT, chore: 'reach' }],
};

const washStand: Piece = {
  name: 'Batedor de roupa', group: 'yard', kind: 'charm', width: 2.3, depth: 1.4,
  parts: one((b) => {
    for (let i = 0; i < 16; i++) { const [x, z] = i < 7 ? [-0.95 + i * 0.32, 0.42] : i < 14 ? [-0.95 + (i - 7) * 0.32, -0.42] : [i === 14 ? -0.98 : 0.98, 0]; b.ball(0.23, STONE[i % 3]!, x, 0.22, z, [0.85, 1.3, 0.8], 0); }
    b.box(1.85, 0.36, 0.72, WATER, 0, 0.27, 0, 0);
    for (let i = 0; i < 6; i++) b.ball(0.08, FOAM, -0.6 + i * 0.13, 0.46, 0.1 + Math.sin(i) * 0.14, [1.2, 0.5, 1], 0);
    // The ribbed board and the wet clothes on it.
    b.at(0.55, 0.62, 0.35, 0, () => { b.box(0.62, 0.05, 0.75, WOOD[1], 0, 0, 0); for (let i = 0; i < 6; i++) b.box(0.56, 0.03, 0.04, WOOD[2], 0, 0.035, -0.28 + i * 0.11); b.ball(0.18, CLOTH[4], -0.05, 0.08, -0.05, [1.2, 0.5, 0.9], 0).ball(0.14, LINEN, 0.14, 0.09, 0.12, [1.2, 0.5, 0.9], 0); });
    basket(b, -0.75, 0.48, 0.42, 0.24);
    heap(b, -0.75, 0.68, 0.42, 0.17, 0.1, 7, CLOTH, [1.3, 0.7, 1]);
    b.box(0.13, 0.07, 0.08, '#d9b26a', 0.05, 0.5, 0.45);
  }),
  spots: [{ x: 0.5, z: 0.95, turn: FRONT, chore: 'reach' }],
};

const rainBarrel: Piece = {
  name: 'Tonel de água', group: 'yard', kind: 'charm', width: 0.9, depth: 0.9,
  parts: one((b) => {
    barrel(b, 0, 0.12, 0, 0.38, 0.95);
    stones(b, 0.3, 6, 0.14);
    disc(b, 0.31, 0.02, WATER, 0, 1.055, 0, 12, 0);
    b.beam([0.05, 1.05, 0.1], [0.3, 1.32, 0.28], 0.018, WOOD[2], 4).ball(0.09, '#c9a86a', 0.02, 1.07, 0.06, [1, 0.6, 1], 1);
    b.ball(0.09, MOSS, -0.3, 0.12, 0.26, [1.3, 0.5, 0.8], 0);
  }),
};

const trough: Piece = {
  name: 'Cocho', group: 'yard', kind: 'charm', width: 2.2, depth: 0.8, styles: ['Água', 'Milho', 'Capim'],
  parts: ({ style }) => [{ draw: (b) => {
    // One trunk, hollowed with an adze.
    b.add(new THREE.CylinderGeometry(0.33, 0.33, 2, 9, 1, false, Math.PI / 2, Math.PI).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2).translate(0, 0.62, 0), OLD_WOOD[1], 0.08);
    for (const s of [-1, 1]) { b.box(2, 0.07, 0.06, OLD_WOOD[2], 0, 0.62, s * 0.3).box(0.06, 0.07, 0.6, OLD_WOOD[0], s * 0.97, 0.62, 0); b.beam([s * 0.65, 0, 0.3], [s * 0.65, 0.42, -0.1], 0.06, DARK_WOOD, 5).beam([s * 0.65, 0, -0.3], [s * 0.65, 0.42, 0.1], 0.06, DARK_WOOD, 5); }
    b.box(1.86, 0.03, 0.55, style === 0 ? WATER : INSIDE, 0, 0.6, 0, 0);
    if (style === 1) for (let i = 0; i < 34; i++) b.ball(0.07, CORN[i % 3]!, (b.rng() - 0.5) * 1.65, 0.62 + b.rng() * 0.05, (b.rng() - 0.5) * 0.4, [1.6, 0.8, 0.8], 0);
    if (style === 2) for (let i = 0; i < 46; i++) { const x = (b.rng() - 0.5) * 1.7; b.beam([x, 0.6, (b.rng() - 0.5) * 0.4], [x + (b.rng() - 0.5) * 0.4, 0.75 + b.rng() * 0.12, (b.rng() - 0.5) * 0.75], 0.018, [...FRESH, STRAW[1]][i % 4]!, 3); }
  } }],
};

const saltLick: Piece = {
  name: 'Cocho de sal', group: 'yard', kind: 'charm', width: 2.3, depth: 1.8,
  parts: one((b) => {
    for (const s of [-1, 1]) b.beam([s * 0.9, -0.2, 0], [s * 0.9, 1.75, 0], 0.08, DARK_WOOD, 6).beam([s * 0.9, 1.35, 0], [s * 0.9, 1.72, 0.45], 0.04, DARK_WOOD).beam([s * 0.9, 1.35, 0], [s * 0.9, 1.72, -0.45], 0.04, DARK_WOOD);
    b.box(1.9, 0.26, 0.5, OLD_WOOD[0], 0, 0.72, 0).box(1.7, 0.05, 0.36, '#fbf7ee', 0, 0.85, 0, 0.05);
    for (const x of [-0.5, 0.1, 0.55]) b.ball(0.13, '#fbf7ee', x, 0.88, 0, [1.3, 0.6, 0.9], 0);
    gable(b, 0, 1.65, 0, 1.9, 1.1, 0.4, 'straw', undefined, 0.2);
  }),
};

const haystack: Piece = {
  name: 'Meda de palha', group: 'yard', kind: 'charm', width: 2.2, depth: 2.2,
  parts: one((b) => {
    b.beam([0, 0, 0], [0.04, 3.1, 0], 0.06, DARK_WOOD, 5);
    const side = (y: number): number => 1.02 * Math.sqrt(Math.max(0, 1 - ((y - 0.6) / 2.15) ** 2)) + 0.03;
    b.add(new THREE.LatheGeometry([0, 0.3, 0.65, 1.05, 1.45, 1.85, 2.2, 2.5, 2.72].map((y) => new THREE.Vector2(side(y), y)), 13), STRAW[0], 0.14);
    for (let i = 0; i < 130; i++) {
      const y = 0.3 + (i / 130) * 2.35;
      const a = i * 2.4;
      const low = y - 0.32;
      b.beam([Math.cos(a) * (side(y) + 0.02), y, Math.sin(a) * (side(y) + 0.02)], [Math.cos(a + 0.1) * (side(Math.max(0, low)) + 0.06), Math.max(0.02, low), Math.sin(a + 0.1) * (side(Math.max(0, low)) + 0.06)], 0.024, STRAW[i % 3]!, 3);
    }
    b.beam([0.95, 0, 0.7], [0.5, 1.75, 0.75], 0.025, WOOD[0], 5);
    for (const d of [-0.1, 0, 0.1]) b.beam([0.5 + d, 1.75, 0.75], [0.42 + d, 2.1, 0.76], 0.014, IRON, 4);
  }),
};

const beehives: Piece = {
  name: 'Abelhas', group: 'yard', kind: 'charm', width: 2.4, depth: 1.5, styles: ['Caixas', 'Troncos'],
  parts: ({ style }) => [{ draw: (b) => {
    if (style) {
      // Native bees live in hollow logs, under a little roof.
      for (const s of [-1, 1]) b.beam([s, -0.2, 0], [s, 1.7, 0], 0.07, DARK_WOOD, 6);
      for (const [k, y] of [0.55, 1.12].entries()) { b.box(2.1, 0.06, 0.4, WOOD[0], 0, y - 0.18, 0); for (const x of [-0.52, 0.48]) { b.add(new THREE.CylinderGeometry(0.16, 0.17, 0.85, 9).rotateZ(Math.PI / 2).translate(x, y, 0), OLD_WOOD[(k + (x > 0 ? 1 : 0)) % 3]!, 0.09).ball(0.035, '#e8b23e', x, y, 0.165, [1, 1, 1.4], 0); for (const e of [-1, 1]) b.add(new THREE.CylinderGeometry(0.13, 0.13, 0.02, 9).rotateZ(Math.PI / 2).translate(x + e * 0.43, y, 0), CLAY); } }
      gable(b, 0, 1.6, 0, 2, 0.8, 0.32, 'straw', undefined, 0.16);
    } else for (const [i, x] of [-0.8, 0, 0.8].entries()) {
      const color = ['#f3dfb4', '#8fb8d8', '#e8c37a'][i]!;
      b.at(x, 0.32, 0, 0, () => legs(b, 0.5, 0.5, 0.02, DARK_WOOD)).box(0.62, 0.05, 0.62, DARK_WOOD, x, 0.31, 0);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(0.07, 0.3, 0.07, DARK_WOOD, x + sx * 0.24, 0.14, sz * 0.24);
      b.box(0.56, 0.36, 0.54, color, x, 0.52, 0).box(0.56, 0.02, 0.55, DARK_WOOD, x, 0.7, 0).box(0.56, 0.26, 0.54, color, x, 0.84, 0).box(0.66, 0.07, 0.66, TIN, x, 1, 0).box(0.34, 0.03, 0.03, INSIDE, x, 0.375, 0.275, 0).box(0.4, 0.03, 0.12, WOOD[2], x, 0.345, 0.32);
    }
    // A few bees, always.
    for (let i = 0; i < 9; i++) b.ball(0.022, i % 2 ? '#e8b23e' : INSIDE, -1 + b.rng() * 2, 0.5 + b.rng() * 0.9, 0.4 + b.rng() * 0.3, [1.5, 1, 1], 0);
  } }],
};

const scarecrow: Piece = {
  name: 'Espantalho', group: 'yard', kind: 'charm', width: 1.8, depth: 0.8,
  parts: () => [{ draw: (b) => {
    b.beam([0, -0.2, 0], [0, 1.9, 0], 0.045, DARK_WOOD).beam([-0.75, 1.38, 0], [0.75, 1.42, 0], 0.035, DARK_WOOD);
    b.ball(0.19, '#e3cf9c', 0, 1.78, 0, [1, 1.1, 0.95], 1, 0.03).ball(0.022, INSIDE, -0.07, 1.82, 0.175, [1, 1, 1], 0).ball(0.022, INSIDE, 0.07, 1.82, 0.175, [1, 1, 1], 0).beam([-0.07, 1.71, 0.175], [0.07, 1.71, 0.175], 0.01, '#8f3b2c', 3);
    b.add(new THREE.ConeGeometry(0.035, 0.12, 5).rotateX(Math.PI / 2).translate(0, 1.77, 0.23), '#e0893a');
    disc(b, 0.36, 0.03, STRAW[1], 0, 1.93, 0, 12, 0.08);
    b.add(new THREE.CylinderGeometry(0.13, 0.2, 0.2, 10).translate(0, 2.03, 0), STRAW[0], 0.08);
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) b.beam([s * 0.68, 1.4, 0], [s * (0.82 + b.rng() * 0.08), 1.3 + i * 0.035, (i - 2.5) * 0.03], 0.012, STRAW[i % 3]!, 3);
    // A bird that does not mind him.
    b.ball(0.07, '#3b3a44', 0.48, 1.51, 0, [1.4, 0.9, 0.8], 1).ball(0.045, '#3b3a44', 0.56, 1.58, 0, [1, 1, 1], 1).box(0.05, 0.015, 0.02, OCHRE, 0.62, 1.58, 0);
  } }, { as: 'hanging', top: 1.55, draw: (b) => {
    b.add(new THREE.CylinderGeometry(0.2, 0.34, 0.75, 9, 3, true).translate(0, 1.12, 0), '#c8433a', 0.05).box(0.16, 0.16, 0.02, OCHRE, 0.12, 1.05, 0.29).box(0.14, 0.14, 0.02, BLUE, -0.14, 0.88, 0.32);
    for (const s of [-1, 1]) b.add(new THREE.CylinderGeometry(0.09, 0.13, 0.56, 7, 2, true).rotateZ(Math.PI / 2).translate(s * 0.42, 1.38, 0), '#c8433a', 0.05);
    b.add(new THREE.CylinderGeometry(0.2, 0.3, 0.55, 8, 2, true).translate(0, 0.55, 0), '#3f5f8a', 0.05);
    b.box(0.3, 0.1, 0.24, '#f0c23b', 0, 1.56, 0.02);
  } }],
};

const wheelbarrow: Piece = {
  name: 'Carrinho de mão', group: 'yard', kind: 'charm', width: 0.9, depth: 2, styles: ['Terra', 'Abóboras', 'Flores'],
  parts: ({ style }) => [{ draw: (b) => {
    b.at(0, 0.24, -0.72, Math.PI / 2, () => wheel(b, 0, 0, 0, 0.22));
    for (const s of [-1, 1]) b.beam([s * 0.12, 0.28, -0.75], [s * 0.36, 0.55, 0.9], 0.032, WOOD[0]).beam([s * 0.26, 0, 0.3], [s * 0.27, 0.45, 0.25], 0.035, DARK_WOOD);
    b.box(0.6, 0.04, 0.8, WOOD[1], 0, 0.44, -0.1);
    for (const s of [-1, 1]) b.triangles([s * 0.3, 0.44, -0.5, s * 0.3, 0.44, 0.3, s * 0.42, 0.72, 0.36, s * 0.3, 0.44, -0.5, s * 0.42, 0.72, 0.36, s * 0.42, 0.72, -0.58], WOOD[s > 0 ? 0 : 2]!);
    b.triangles([-0.3, 0.44, -0.5, 0.3, 0.44, -0.5, 0.42, 0.72, -0.58, -0.3, 0.44, -0.5, 0.42, 0.72, -0.58, -0.42, 0.72, -0.58], WOOD[1]);
    if (style === 1) heap(b, 0, 0.55, -0.12, 0.28, 0.17, 7, ['#ee8d28', '#d9762a', '#e8a53c'], [1, 0.75, 1], 1);
    else { b.ball(0.38, EARTH, 0, 0.56, -0.12, [1, 0.45, 1.15], 1, 0.1); if (style === 0) b.beam([0.05, 0.6, -0.1], [0.3, 1.25, 0.4], 0.022, WOOD[2]).box(0.2, 0.26, 0.03, STEEL, 0.03, 0.6, -0.16); }
  } }, ...(style === 2 ? [{ grow: (p: Parameters<typeof bush>[0]): void => { for (let i = 0; i < 6; i++) { const crown = bush(p, (i % 2 ? 0.16 : -0.15), 0.64, -0.42 + Math.floor(i / 2) * 0.28, 0.16, FRESH); for (const q of around(crown, 8, i, 1.1, 0)) blossom(p, q, 0.07, ['#e2476a', '#f6c234', '#8f63c7'][i % 3]!, '#fff6e6', 5, 3); } } }] : [])],
};

const doghouse: Piece = {
  name: 'Casa do cachorro', group: 'yard', kind: 'charm', width: 1.5, depth: 1.5,
  parts: one((b) => {
    b.box(0.9, 0.68, 0.95, WOOD[0], 0, 0.42, -0.12);
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) b.box(0.03, 0.11, 0.96, WOOD[i % 3]!, s * 0.455, 0.14 + i * 0.136, -0.12, 0.07);
    b.triangles([-0.45, 0.76, 0.355, 0.45, 0.76, 0.355, 0, 1.16, 0.355, -0.45, 0.76, -0.6, 0.45, 0.76, -0.6, 0, 1.16, -0.6], WOOD[2]);
    b.box(0.4, 0.4, 0.03, INSIDE, 0, 0.3, 0.36, 0).add(new THREE.CylinderGeometry(0.2, 0.2, 0.03, 10, 1, false, Math.PI / 2, Math.PI).rotateX(Math.PI / 2).translate(0, 0.5, 0.36), INSIDE, 0);
    for (const s of [-1, 1]) b.slope([0, 1.24, -0.72], [0, 0, 1.2], [s * 0.62, -0.55, 0], TILE);
    disc(b, 0.15, 0.08, CLAY, 0.42, 0.04, 0.52, 9).add(new THREE.CylinderGeometry(0.12, 0.12, 0.02, 9).translate(0.42, 0.08, 0.52), WATER, 0);
    b.beam([-0.45, 0.04, 0.5], [-0.25, 0.04, 0.58], 0.025, LINEN).ball(0.04, LINEN, -0.46, 0.04, 0.49, [1, 1, 1], 0).ball(0.04, LINEN, -0.24, 0.04, 0.59, [1, 1, 1], 0);
  }),
};

const compost: Piece = {
  name: 'Composteira', group: 'yard', kind: 'charm', width: 1.7, depth: 1.5,
  parts: () => [{ draw: (b) => {
    for (const x of [-0.75, 0.75]) for (const z of [-0.62, 0.62]) b.post(0.06, 0.95, DARK_WOOD, x, -0.1, z);
    for (let i = 0; i < 4; i++) { for (const s of [-1, 1]) b.box(0.05, 0.14, 1.3, OLD_WOOD[(i + 1) % 3]!, s * 0.77, 0.13 + i * 0.2, 0); b.box(1.55, 0.14, 0.05, OLD_WOOD[i % 3]!, 0, 0.13 + i * 0.2, -0.65); if (i < 2) b.box(1.55, 0.14, 0.05, OLD_WOOD[(i + 2) % 3]!, 0, 0.13 + i * 0.2, 0.65); }
    b.ball(0.78, '#5c3a26', 0, 0.28, -0.05, [0.95, 0.62, 0.76], 1, 0.16);
    for (let i = 0; i < 24; i++) { const a = i * 2.4; const r = Math.sqrt(i / 24) * 0.55; b.ball(0.055, ['#7fa04a', '#e0893a', '#d9c23c', '#f6efe0', '#8f5a35'][i % 5]!, Math.cos(a) * r, 0.76 - r * r * 0.7, Math.sin(a) * r * 0.8 - 0.05, [1.6, 0.5, 1], 0); }
  } }, { grow: (p) => { for (const [x, z, a] of [[0.55, 0.45, 0.4], [0.62, 0.3, 1.4]] as const) for (let k = 0; k < 5; k++) blade(p, [x, 0.45, z], a + k * 0.9, 0.4, 0.13, 0.2, 0.35, FRESH[k % 3]!, 0, 3); } }],
};

const toolRack: Piece = {
  name: 'Ferramentas', group: 'yard', kind: 'charm', width: 1.9, depth: 0.7,
  parts: one((b) => {
    for (const x of [-0.85, 0.85]) b.beam([x, -0.2, -0.1], [x, 1.35, -0.1], 0.06, DARK_WOOD, 6);
    b.box(1.85, 0.09, 0.08, WOOD[0], 0, 1.2, -0.08).box(1.85, 0.07, 0.07, WOOD[1], 0, 0.55, -0.08);
    const tools: readonly ((x: number) => void)[] = [
      (x) => b.box(0.24, 0.17, 0.03, STEEL, x + 0.05, 1.83, -0.02),
      (x) => { for (let i = 0; i < 3; i++) b.beam([x - 0.1 + i * 0.1, 1.72, -0.03], [x - 0.1 + i * 0.1, 2, -0.03], 0.012, IRON, 4); b.box(0.24, 0.03, 0.03, IRON, x, 1.72, -0.03); },
      (x) => b.add(new THREE.TorusGeometry(0.17, 0.018, 4, 9, Math.PI * 0.9).translate(x + 0.15, 1.78, -0.03), STEEL),
      (x) => b.box(0.2, 0.27, 0.03, STEEL, x, 1.86, -0.03),
      (x) => { b.box(0.42, 0.04, 0.04, WOOD[2], x, 1.75, -0.03); for (let i = 0; i < 7; i++) b.box(0.015, 0.1, 0.02, WOOD[2], x - 0.18 + i * 0.06, 1.81, -0.03); },
    ];
    tools.forEach((head, i) => { const x = -0.66 + i * 0.33; b.beam([x, 0.02, 0.22], [x, 1.76, -0.03], 0.02, WOOD[i % 3]!, 5); head(x); });
    disc(b, 0.17, 0.24, TIN, 0.6, 0.12, 0.2, 10, 0.05, 0.13).add(new THREE.TorusGeometry(0.16, 0.01, 4, 10, Math.PI).translate(0.6, 0.24, 0.2), IRON);
  }),
};

const dryingMat: Piece = {
  name: 'Feijão no terreiro', group: 'yard', kind: 'charm', width: 2.4, depth: 1.8, styles: ['Feijão', 'Milho', 'Pimenta'],
  parts: ({ style }) => [{ draw: (b) => {
    for (let i = 0; i < 12; i++) b.box(2.2 / 12 - 0.01, 0.03, 1.6, STRAW[i % 3]!, -1.1 + (2.2 / 12) * (i + 0.5), 0.015, 0, 0.06);
    const colors = [['#8a4a35', '#a05c42', '#74392a'], CORN, ['#d8342b', '#e8562b', '#b82a24']][style]!;
    b.add(new THREE.CylinderGeometry(0.72, 0.82, 0.07, 16).scale(1.2, 1, 0.86).translate(0, 0.06, 0), colors[0]!, 0.08);
    for (let i = 0; i < 90; i++) { const a = i * 2.4; const r = Math.sqrt((i + 0.5) / 90) * 0.78; b.ball(0.045, colors[i % 3]!, Math.cos(a) * r * 1.2, 0.1, Math.sin(a) * r * 0.86, [1.6, 0.7, 1], 0, 0.1); }
    b.beam([0.85, 0.05, 0.75], [0.1, 0.12, -0.35], 0.02, WOOD[2]).box(0.5, 0.08, 0.05, WOOD[0], 0.05, 0.13, -0.42);
    basket(b, -0.95, 0.03, 0.6, 0.22, colors[1]);
  } }],
  spots: [{ x: 0.9, z: 1.05, turn: FRONT + 0.5, chore: 'hoe' }],
};

const caneMill: Piece = {
  name: 'Engenho de boi', group: 'yard', kind: 'yard', width: 6, depth: 6,
  parts: () => [{ draw: (b) => {
    // The track the ox wore, and the three rollers in the middle.
    b.add(new THREE.RingGeometry(1.9, 2.75, 28).rotateX(-Math.PI / 2).translate(0, 0.02, 0), '#a9643c', 0.05);
    b.box(1.5, 0.22, 1.1, STONE[1], 0, 0.1, 0).box(1.3, 0.16, 0.7, OLD_WOOD[1], 0, 0.45, 0).box(1.3, 0.16, 0.7, OLD_WOOD[1], 0, 1.35, 0);
    for (const x of [-0.58, 0.58]) for (const z of [-0.27, 0.27]) b.box(0.13, 1.3, 0.13, DARK_WOOD, x, 0.75, z);
    for (const x of [-0.31, 0.31]) { disc(b, 0.15, 0.74, WOOD[1], x, 0.9, 0, 10); for (let i = 0; i < 10; i++) b.box(0.05, 0.1, 0.05, WOOD[2], x + Math.cos((i / 10) * TAU) * 0.16, 1.2, Math.sin((i / 10) * TAU) * 0.16); }
    b.box(0.5, 0.04, 0.3, WOOD[2], 0, 0.56, 0.5).beam([0, 0.55, 0.55], [0, 0.4, 0.95], 0.04, WOOD[0]);
    disc(b, 0.24, 0.4, OLD_WOOD[0], 0, 0.2, 1.1, 10).add(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 10).translate(0, 0.4, 1.1), '#b8b24a', 0);
    for (let i = 0; i < 16; i++) b.beam([-1.55 + (i % 4) * 0.09, 0.06 + Math.floor(i / 4) * 0.08, -0.75], [-1.5 + (i % 4) * 0.09, 0.06 + Math.floor(i / 4) * 0.08, 0.7], 0.038, ['#a8b84a', '#8fa53c', '#c0b45a', '#93643f'][i % 4]!, 5);
    for (let i = 0; i < 18; i++) b.box(0.35, 0.03, 0.05, ['#d8cf96', '#c9bd7c'][i % 2]!, 1.2 + (b.rng() - 0.5) * 0.5, 0.03 + i * 0.008, -0.5 + (b.rng() - 0.5) * 0.6, 0.1);
  } }, { move: 'wheel', pivot: [0, 1.5, 0], draw: (b) => {
    disc(b, 0.17, 1.2, WOOD[0], 0, -0.45, 0, 10).box(0.2, 0.5, 0.2, DARK_WOOD, 0, 0.35, 0);
    b.beam([-0.6, 0.72, 0], [2.4, 0.3, 0], 0.075, WOOD[1], 6).beam([0, 0.75, 0], [1.4, 0.44, 0], 0.03, OLD_WOOD[0], 4);
    // The yoke, waiting for the ox.
    b.beam([2.35, 0.3, 0], [2.35, -0.25, 0.1], 0.025, STRAW[1], 4).beam([2.32, -0.3, -0.4], [2.38, -0.3, 0.5], 0.05, DARK_WOOD, 5);
  } }],
  spots: [{ x: -0.95, z: 0.7, turn: 2.2, chore: 'feed' }],
};

// ---- Full store rooms, out in the open

const HARVEST = ['Milho', 'Laranja', 'Abóbora', 'Mandioca'] as const;
const harvest: Piece = {
  name: 'Cestos da colheita', group: 'yard', kind: 'charm', width: 1.6, depth: 1.2, styles: HARVEST,
  parts: ({ style }) => [{ draw: (b) => {
    for (const [i, [x, z, r]] of ([[-0.42, -0.1, 0.33], [0.35, -0.14, 0.36], [0.02, 0.28, 0.24]] as const).entries()) {
      basket(b, x, 0, z, r);
      const y = r * 1.02;
      if (style === 0) for (let k = 0; k < 13; k++) b.add(new THREE.CylinderGeometry(0.035, 0.06, 0.27, 6).rotateZ(1.2 + b.rng() * 0.8).rotateY(b.rng() * 6).translate(x + (b.rng() - 0.5) * r, y + 0.05 + b.rng() * 0.1, z + (b.rng() - 0.5) * r), CORN[k % 3]!, 0.08);
      if (style === 1) heap(b, x, y, z, r * 0.8, 0.1, 13, ['#f59a23', '#f0851c', '#f8b13a'], [1, 1, 1], 0);
      if (style === 2) heap(b, x, y - 0.02, z, r * 0.62, 0.17, i === 2 ? 2 : 5, ['#ee8d28', '#d9762a', '#7f9f52'], [1, 0.75, 1], 1);
      if (style === 3) for (let k = 0; k < 10; k++) b.add(new THREE.CylinderGeometry(0.03, 0.062, 0.4, 6).rotateZ(0.7 + b.rng() * 0.9).rotateY(b.rng() * 6).translate(x + (b.rng() - 0.5) * r * 0.8, y + 0.06 + b.rng() * 0.1, z + (b.rng() - 0.5) * r * 0.8), ['#7d5233', '#8f6240', '#f0e6d2'][k % 3]!, 0.08);
    }
  } }],
};

const pumpkins: Piece = {
  name: 'Abóboras', group: 'yard', kind: 'charm', width: 1.7, depth: 1.4,
  parts: () => [{ draw: (b) => {
    const pumpkin = (x: number, y: number, z: number, r: number, color: string): void => {
      for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; b.ball(r * 0.52, color, x + Math.cos(a) * r * 0.5, y + r * 0.6, z + Math.sin(a) * r * 0.5, [1, 1.12, 1], 1, 0.05); }
      b.beam([x, y + r * 1, z], [x + r * 0.16, y + r * 1.45, z], r * 0.09, '#7f9a45', 5);
    };
    for (const [x, y, z, r, c] of [[-0.42, 0, 0, 0.33, 0], [0.32, 0, -0.18, 0.36, 1], [0.12, 0, 0.36, 0.24, 2], [-0.12, 0.33, -0.2, 0.25, 1], [0.68, 0, 0.26, 0.18, 0], [-0.55, 0, 0.45, 0.17, 3]] as const) pumpkin(x, y, z, r, ['#e8842a', '#d9702a', '#efa53c', '#8fa65a'][c]!);
  } }, { grow: (p) => { for (let i = 0; i < 7; i++) blade(p, [-0.7 + i * 0.22, 0.05, -0.42], i * 1.3, 0.34, 0.17, 0.2, 0.22, FRESH[i % 3]!, 0, 3); } }],
};

const sacks: Piece = {
  name: 'Sacas', group: 'yard', kind: 'charm', width: 1.8, depth: 1.2, styles: ['Café', 'Milho', 'Farinha'],
  parts: ({ style }) => [{ draw: (b) => {
    const inside = ['#6b4a30', CORN[0], '#f7efd8'][style]!;
    boards(b, 0, 0.12, -0.08, 1.7, 0.8, OLD_WOOD, 0.05);
    for (const x of [-0.6, 0.6]) b.box(0.1, 0.08, 0.8, DARK_WOOD, x, 0.04, -0.08);
    // Full sacks lying down, sewn at both ends.
    const lying = (x: number, y: number, turn: number, color: string): void => { b.at(x, y, -0.16, turn, () => {
      b.add(new THREE.CapsuleGeometry(0.2, 0.36, 3, 9).rotateX(Math.PI / 2).scale(1.18, 0.72, 1), color, 0.05);
      for (const s of [-1, 1]) for (const e of [-1, 1]) b.add(new THREE.ConeGeometry(0.05, 0.13, 5).rotateX((s * Math.PI) / 2).rotateY(e * s * 0.6).translate(e * 0.15, 0, s * 0.38), color, 0.04);
      b.box(0.012, 0.012, 0.62, '#a5895a', 0, 0.145, 0).box(0.16, 0.012, 0.012, '#8f3b2c', 0.09, 0.143, 0.1);
    }); };
    for (const [x, turn] of [[-0.52, 0.06], [0, -0.05], [0.53, 0.04]] as const) lying(x, 0.27, turn, x > 0.2 ? '#cdb583' : '#d9c595');
    lying(-0.25, 0.55, -0.12, '#d3bd8a');
    lying(0.3, 0.56, 0.1, '#dccaa0');
    sack(b, -0.42, 0.1, 0.28, 0.85, inside);
    disc(b, 0.09, 0.16, WOOD[1], -0.38, 0.66, 0.28, 8);
  } }],
};

const barrels: Piece = {
  name: 'Barris', group: 'yard', kind: 'charm', width: 1.7, depth: 1.3,
  parts: one((b) => {
    barrel(b, -0.45, 0, -0.12, 0.34, 0.92);
    barrel(b, 0.3, 0, -0.2, 0.32, 0.85, WOOD);
    b.at(0.25, 0.27, 0.32, 0.25, () => { b.add(new THREE.CylinderGeometry(0.26, 0.26, 0.72, 11).rotateZ(Math.PI / 2), OLD_WOOD[2], 0.1); for (const x of [-0.26, 0, 0.26]) b.add(new THREE.CylinderGeometry(0.268, 0.268, 0.04, 11).rotateZ(Math.PI / 2).translate(x, 0, 0), IRON); b.beam([0.36, -0.1, 0], [0.46, -0.1, 0], 0.025, BRASS); });
    jar(b, -0.2, 0.9, -0.1, 0.09, '#d7ccb0');
  }),
};

const jars: Piece = {
  name: 'Potes de barro', group: 'yard', kind: 'charm', width: 1.5, depth: 1.3,
  parts: one((b) => {
    jar(b, -0.45, 0, -0.1, 0.28, CLAY, 1.2);
    jar(b, 0.15, 0, -0.16, 0.24, '#c07a50', 1.35);
    jar(b, 0.56, 0, 0.08, 0.18, '#a55a38');
    jar(b, -0.08, 0, 0.26, 0.14, '#c98a5c');
    for (const [x, y, z, r] of [[-0.45, 0.36, -0.1, 0.285], [0.15, 0.38, -0.16, 0.243]] as const) for (let i = 0; i < 9; i++) b.ball(0.03, LINEN, x + Math.cos((i / 9) * TAU) * r, y, z + Math.sin((i / 9) * TAU) * r, [1, 1, 1], 0);
    b.at(0.32, 0.13, 0.36, 0.6, () => b.add(new THREE.LatheGeometry([[0.03, 0], [0.12, 0.1], [0.13, 0.22], [0.07, 0.34], [0.09, 0.4]].map(([x, y]) => new THREE.Vector2(x!, y!)), 9).rotateZ(1.5), CLAY));
  }),
};

// ---- Rest and play

const swing: Piece = {
  name: 'Balanço', group: 'yard', kind: 'charm', width: 2.4, depth: 1.6, styles: ['Um lugar', 'Dois lugares'],
  parts: ({ style }) => {
    const seats = style ? [-0.45, 0.45] : [0];
    return [{ draw: (b) => {
      for (const s of [-1, 1]) for (const z of [-0.7, 0.7]) b.beam([s * 1.1, -0.1, z], [s * 0.98, 2.4, 0], 0.07, DARK_WOOD, 6);
      b.beam([-1.2, 2.38, 0], [1.2, 2.38, 0], 0.08, OLD_WOOD[1], 7);
      for (const s of [-1, 1]) b.beam([s * 1.05, 1, -0.4], [s * 1.05, 1, 0.4], 0.045, OLD_WOOD[0]);
    } }, ...seats.map((x, i) => ({ move: 'swing' as const, pivot: [x, 2.36, 0] as Vec3, draw: (b: Brush): void => {
      for (const s of [-1, 1]) b.beam([s * 0.24, 0, 0], [s * 0.24, -1.86, 0], 0.016, STRAW[1], 4);
      b.box(0.6, 0.05, 0.26, i ? BLUE : '#c8433a', 0, -1.87, 0);
    } }))];
  },
  spots: [{ x: 0, z: 0, turn: 0, chore: 'rest' }],
};

const seesaw: Piece = {
  name: 'Gangorra', group: 'yard', kind: 'charm', width: 3, depth: 0.7,
  parts: () => [{ draw: (b) => { b.add(new THREE.CylinderGeometry(0.2, 0.22, 0.6, 9).rotateX(Math.PI / 2).translate(0, 0.2, 0), OLD_WOOD[1], 0.08); for (const z of [-0.28, 0.28]) b.beam([-0.22, 0, z], [0, 0.55, z], 0.04, DARK_WOOD).beam([0.22, 0, z], [0, 0.55, z], 0.04, DARK_WOOD); } },
    { move: 'seesaw', pivot: [0, 0.5, 0], draw: (b) => { b.box(2.8, 0.08, 0.28, WOOD[2], 0, 0, 0); for (const s of [-1, 1]) b.beam([s * 0.95, 0.03, 0], [s * 0.95, 0.3, 0], 0.025, DARK_WOOD).beam([s * 0.95, 0.3, -0.14], [s * 0.95, 0.3, 0.14], 0.025, DARK_WOOD).box(0.4, 0.03, 0.3, s > 0 ? BLUE : '#c8433a', s * 1.2, 0.05, 0); } }],
};

const picnicTable: Piece = {
  name: 'Mesa no terreiro', group: 'yard', kind: 'charm', width: 2.6, depth: 1.9, styles: ['Vazia', 'Café da tarde', 'Almoço'],
  parts: ({ style }) => [{ draw: (b) => {
    boards(b, 0, 0.78, 0, 2.5, 0.85, WOOD, 0.07);
    for (const x of [-0.95, 0.95]) b.beam([x, 0, -0.35], [x, 0.74, 0.25], 0.055, DARK_WOOD).beam([x, 0, 0.35], [x, 0.74, -0.25], 0.055, DARK_WOOD);
    b.beam([-0.95, 0.38, 0], [0.95, 0.38, 0], 0.045, DARK_WOOD);
    for (const s of [-1, 1]) { boards(b, 0, 0.45, s * 0.76, 2.4, 0.32, OLD_WOOD); for (const x of [-0.85, 0.85]) b.box(0.1, 0.4, 0.28, DARK_WOOD, x, 0.2, s * 0.76); }
    if (!style) return;
    const y = 0.785;
    b.box(1.7, 0.012, 0.87, style === 1 ? '#f6efe0' : '#c8433a', 0, y, 0, 0.02);
    if (style === 1) for (let i = 0; i < 9; i++) for (let k = 0; k < 4; k++) if ((i + k) % 2) b.box(0.19, 0.005, 0.21, '#d8564a', -0.76 + i * 0.19, y + 0.008, -0.32 + k * 0.213, 0.02);
    for (const [x, z] of [[-0.6, 0.27], [0, 0.27], [0.6, 0.27], [-0.6, -0.27], [0, -0.27], [0.6, -0.27]] as const) { disc(b, 0.12, 0.02, LINEN, x, y + 0.02, z, 11); if (style === 1) disc(b, 0.04, 0.07, '#5c7fa8', x + 0.16, y + 0.04, z, 8); else b.ball(0.07, x > 0 ? '#8a4a2c' : '#f4ecd8', x, y + 0.04, z, [1, 0.5, 1], 0); }
    if (style === 1) {
      disc(b, 0.17, 0.1, '#c98a45', -0.3, y + 0.06, 0, 12); disc(b, 0.17, 0.02, '#f7e6c0', -0.3, y + 0.115, 0, 12);
      b.add(new THREE.CylinderGeometry(0.07, 0.11, 0.24, 9).translate(0.28, y + 0.13, 0), '#5c7fa8').beam([0.36, y + 0.12, 0], [0.47, y + 0.22, 0], 0.018, '#5c7fa8').ball(0.025, IRON, 0.28, y + 0.27, 0);
      basket(b, 0.72, y, 0, 0.12); heap(b, 0.72, y + 0.12, 0, 0.09, 0.055, 6, ['#d9a052', '#c98a45']);
    } else {
      for (const [x, c] of [[-0.45, '#3f2b22'], [0.05, '#f4ecd8'], [0.5, '#6f9a48']] as const) disc(b, 0.15, 0.13, x > 0.4 ? LINEN : CLAY, x, y + 0.065, 0, 11, 0.04, 0.11).add(new THREE.CylinderGeometry(0.13, 0.13, 0.02, 11).translate(x, y + 0.13, 0), c, 0.12);
      b.ball(0.13, '#b8713a', 0.88, y + 0.06, 0, [1.3, 0.75, 0.9], 1);
    }
  } }],
  spots: [{ x: -0.6, z: 0.76, turn: FRONT, chore: 'rest' }, { x: 0.6, z: 0.76, turn: FRONT, chore: 'rest' }, { x: 0, z: -0.76, turn: 0, chore: 'rest' }],
};

const yardHammock: Piece = {
  name: 'Rede no terreiro', group: 'yard', kind: 'charm', width: 3.2, depth: 1, styles: ['Vermelha', 'Azul', 'Amarela'],
  parts: ({ style }) => [{ draw: (b) => { for (const s of [-1, 1]) b.beam([s * 1.5, -0.3, 0], [s * 1.42, 1.95, 0], 0.085, DARK_WOOD, 7).beam([s * 1.42, 1.6, 0], [s * 1.12, 1.35, 0], 0.012, STRAW[1], 3); } }, { as: 'hanging', top: 1.4, draw: (b) => {
    const [color, stripe] = [['#d8433a', '#f0c23b'], ['#3f7fbd', '#f6efe0'], ['#efb93c', '#c8433a']][style]!;
    const n = 14;
    const at = (t: number, s: number): Vec3 => { const deep = Math.sin(Math.PI * t); return [-1.12 + 2.24 * t, 1.36 - deep * 0.85 + Math.abs(s) * deep * 0.24, s * (0.05 + 0.4 * deep)]; };
    for (let i = 0; i < n; i++) for (const s of [-1, 1]) for (const [k0, k1] of [[0, 0.5], [0.5, 1]] as const) {
      const q = [at(i / n, s * k0), at((i + 1) / n, s * k0), at((i + 1) / n, s * k1), at(i / n, s * k1)] as const;
      sheet(b, [...q[0], ...q[1], ...q[2], ...q[0], ...q[2], ...q[3]], i % 3 === 1 ? stripe! : color!, 0.05);
    }
    // The fringe along the edges.
    for (let i = 1; i < 22; i++) for (const s of [-1, 1]) { const [x, y, z] = at(i / 22, s); b.box(0.045, 0.16, 0.01, LINEN, x, y - 0.08, z); }
  } }],
  spots: [{ x: 0, z: 0.7, turn: FRONT, chore: 'rest' }],
};

const stumps: Piece = {
  name: 'Tocos de prosa', group: 'yard', kind: 'charm', width: 2, depth: 1.8,
  parts: one((b) => {
    disc(b, 0.42, 0.42, OLD_WOOD[1], 0, 0.2, 0, 11, 0.07, 0.46); disc(b, 0.39, 0.02, WOOD[2], 0, 0.42, 0, 11); ring(b, 0.22, 0.009, WOOD[1], 0, 0.43, 0);
    for (const [x, z, h] of [[-0.75, 0.3, 0.38], [0.72, 0.38, 0.42], [0.1, -0.72, 0.36], [-0.55, -0.55, 0.34]] as const) { disc(b, 0.22, h, OLD_WOOD[0], x, h / 2 - 0.02, z, 9, 0.08, 0.25); disc(b, 0.2, 0.02, WOOD[2], x, h - 0.01, z, 9); }
    b.add(new THREE.CylinderGeometry(0.06, 0.09, 0.19, 9).translate(0.05, 0.53, 0.05), '#5c7fa8').beam([0.11, 0.52, 0.05], [0.2, 0.6, 0.05], 0.014, '#5c7fa8');
    for (const [x, z] of [[-0.16, 0.14], [-0.12, -0.16], [0.24, -0.1]] as const) disc(b, 0.04, 0.07, LINEN, x, 0.465, z, 8);
  }),
  spots: [{ x: -0.75, z: 0.3, turn: 1.95, chore: 'rest' }, { x: 0.72, z: 0.38, turn: -2.05, chore: 'rest' }],
};

const kiosk: Piece = {
  name: 'Quiosque de palha', group: 'yard', kind: 'yard', width: 3.6, depth: 3.6,
  parts: one((b) => {
    disc(b, 1.75, 0.12, '#b98a62', 0, 0.02, 0, 18, 0.05);
    stones(b, 1.72, 26, 0.13);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.52; b.beam([Math.cos(a) * 1.45, 0, Math.sin(a) * 1.45], [Math.cos(a) * 1.42, 2.25, Math.sin(a) * 1.42], 0.08, DARK_WOOD, 6); const n = ((i + 1) / 6) * TAU + 0.52; b.beam([Math.cos(a) * 1.5, 2.2, Math.sin(a) * 1.5], [Math.cos(n) * 1.5, 2.2, Math.sin(n) * 1.5], 0.06, OLD_WOOD[1], 5); if (i !== 0) b.beam([Math.cos(a) * 1.42, 0.62, Math.sin(a) * 1.42], [Math.cos(n) * 1.42, 0.62, Math.sin(n) * 1.42], 0.045, WOOD[i % 3]!, 5); }
    // Straw in skirts, each over the next.
    for (let k = 0; k < 5; k++) { const [r, y] = [2.05 - k * 0.42, 2.05 + k * 0.36]; b.add(new THREE.ConeGeometry(r, 0.75, 20, 1, true).translate(0, y + 0.3, 0), STRAW[k % 3]!, 0.13); }
    b.add(new THREE.ConeGeometry(0.24, 0.6, 8).translate(0, 4.05, 0), STRAW[1], 0.1);
    disc(b, 0.5, 0.06, WOOD[2], 0, 0.76, 0, 14); b.post(0.07, 0.74, DARK_WOOD, 0, 0, 0, 7);
    for (const a of [0.9, 2.6, 4.4]) disc(b, 0.2, 0.42, OLD_WOOD[2], Math.cos(a) * 0.88, 0.22, Math.sin(a) * 0.88, 9);
    jar(b, 0.05, 0.79, 0, 0.09);
  }),
  spots: [{ x: 0.55, z: 0.69, turn: -2.47, chore: 'rest' }],
};

const lampPost: Piece = {
  name: 'Lampião do terreiro', group: 'yard', kind: 'charm', width: 0.6, depth: 0.6,
  parts: one((b) => {
    b.beam([0, -0.3, 0], [0, 2.35, 0], 0.07, DARK_WOOD, 6).beam([0, 2.2, 0], [0.42, 2.25, 0], 0.035, DARK_WOOD).beam([0, 1.9, 0], [0.3, 2.22, 0], 0.025, DARK_WOOD);
    stones(b, 0.17, 6, 0.11);
    b.beam([0.38, 2.24, 0], [0.38, 2.12, 0], 0.01, IRON, 3);
    disc(b, 0.1, 0.03, IRON, 0.38, 2.12, 0, 8).add(new THREE.ConeGeometry(0.12, 0.08, 8).translate(0.38, 2.15, 0), IRON);
    disc(b, 0.075, 0.2, '#ffe2a0', 0.38, 2, 0, 8, 0); disc(b, 0.09, 0.05, IRON, 0.38, 1.88, 0, 8);
    for (let i = 0; i < 4; i++) b.beam([0.38 + Math.cos(i * 1.57) * 0.085, 1.88, Math.sin(i * 1.57) * 0.085], [0.38 + Math.cos(i * 1.57) * 0.085, 2.12, Math.sin(i * 1.57) * 0.085], 0.008, IRON, 3);
  }),
  lights: [[0.38, 2, 0]],
};

const hitchingPost: Piece = {
  name: 'Palanque e arreios', group: 'yard', kind: 'charm', width: 2.2, depth: 0.8,
  parts: one((b) => {
    for (const x of [-0.95, 0.95]) b.beam([x, -0.3, 0], [x, 1.2, 0], 0.085, DARK_WOOD, 7);
    b.beam([-1.1, 1.05, 0], [1.1, 1.05, 0], 0.07, OLD_WOOD[1], 7);
    // A saddle on its blanket.
    b.box(0.6, 0.04, 0.62, CLOTH[2], -0.35, 1.13, 0).box(0.6, 0.34, 0.035, CLOTH[2], -0.35, 0.96, 0.31).box(0.6, 0.06, 0.04, CLOTH[1], -0.35, 0.86, 0.32);
    b.ball(0.24, '#7d4a2a', -0.35, 1.2, 0, [1.05, 0.42, 0.95], 1).ball(0.1, '#6b3d22', -0.13, 1.29, 0, [0.6, 1, 1.5], 1).ball(0.05, '#5c341d', -0.55, 1.26, 0, [0.8, 1.8, 0.8], 1);
    b.box(0.06, 0.4, 0.02, '#5c341d', -0.32, 0.86, 0.345).add(new THREE.TorusGeometry(0.07, 0.014, 4, 8).translate(-0.32, 0.62, 0.35), STEEL);
    // Ropes and a halter.
    for (const [x, r] of [[0.38, 0.16], [0.42, 0.13], [0.7, 0.14]] as const) b.add(new THREE.TorusGeometry(r, 0.018, 4, 11).scale(0.8, 1.2, 1).translate(x, 0.88, 0.08), STRAW[1]);
  }),
};

const cartWheel: Piece = {
  name: 'Roda de carro', group: 'yard', kind: 'charm', width: 1.5, depth: 0.7,
  parts: one((b) => {
    // Solid, as in an ox cart, with its two eyes.
    b.at(0, 0.68, 0, 0, () => { b.add(new THREE.CylinderGeometry(0.68, 0.68, 0.12, 18).rotateX(Math.PI / 2 - 0.22), OLD_WOOD[1], 0.07); b.add(new THREE.TorusGeometry(0.68, 0.04, 5, 18).rotateX(-0.22), IRON); b.add(new THREE.CylinderGeometry(0.13, 0.13, 0.3, 9).rotateX(Math.PI / 2 - 0.22), DARK_WOOD); for (const s of [-1, 1]) b.add(new THREE.CylinderGeometry(0.13, 0.13, 0.14, 9).rotateX(Math.PI / 2).scale(0.7, 1.5, 1).translate(s * 0.36, 0, 0).rotateX(-0.22), INSIDE, 0); });
    b.beam([0.55, 0, -0.32], [0.4, 0.95, -0.16], 0.05, DARK_WOOD);
    b.ball(0.12, MOSS, -0.4, 0.05, 0.12, [1.5, 0.5, 0.8], 0);
  }),
};

const pond: Piece = {
  name: 'Laguinho', group: 'yard', kind: 'yard', width: 4.6, depth: 3.6,
  parts: () => [{ draw: (b) => {
    b.add(new THREE.CylinderGeometry(1.95, 2.05, 0.1, 22).scale(1, 1, 0.76).translate(0, 0.0, 0), '#7a5236', 0.04);
    b.add(new THREE.CylinderGeometry(1.8, 1.8, 0.05, 22).scale(1, 1, 0.75).translate(0, 0.045, 0), WATER, 0.02);
    b.add(new THREE.CylinderGeometry(1.1, 1.1, 0.02, 18).scale(1, 1, 0.7).translate(-0.15, 0.078, -0.05), '#5aa0b4', 0.02);
    for (let i = 0; i < 28; i++) { if (i > 4 && i < 8) continue; const a = (i / 28) * TAU; b.ball(0.2 + b.rng() * 0.1, STONE[i % 3]!, Math.cos(a) * 2, 0.07, Math.sin(a) * 1.52, [1.15, 0.7, 1], 0); }
    // A plank to stand on, over the water.
    b.at(1.05, 0, 1.15, 0.7, () => { boards(b, 0, 0.26, -0.1, 0.62, 1.3, WOOD); for (const s of [-1, 1]) for (const z of [-0.6, 0.4]) b.post(0.045, 0.3, DARK_WOOD, s * 0.26, -0.05, z); });
  } }, { grow: (p) => {
    for (const [x, z, r] of [[-0.8, 0.35, 0.26], [-1.15, -0.1, 0.22], [-0.45, 0.65, 0.2], [0.3, -0.75, 0.24], [-0.3, -0.55, 0.18]] as const) { for (let k = 0; k < 10; k++) { const a = 0.3 + k * 0.58; p.triangle(v3(x, 0.09, z), v3(x + Math.cos(a + 0.58) * r, 0.095, z + Math.sin(a + 0.58) * r), v3(x + Math.cos(a) * r, 0.095, z + Math.sin(a) * r), v3(0, 1, 0), ['#5f9f48', '#6fae52'][k % 2]!, 1, 0, () => 0); } }
    for (const [x, z, c] of [[-0.95, 0.15, '#f5a9c3'], [0.42, -0.6, '#fff6f0'], [-0.5, 0.5, '#f5a9c3']] as const) { blossom(p, [x, 0.12, z], 0.15, c, '#f4c22f', 8, 9); blossom(p, [x, 0.16, z], 0.1, c, '#f4c22f', 6, 9); }
    for (const [x, z] of [[-1.75, -0.6], [1.5, -0.95], [-1.6, 0.8]] as const) { for (let k = 0; k < 15; k++) blade(p, [x + (k % 4) * 0.07, 0, z + (k % 3) * 0.07], k * 2.4, 0.3, 0.025, 1.05 + (k % 4) * 0.15, 0.22, ['#6f9f42', '#86b250'][k % 2]!, 0, 3); for (let k = 0; k < 4; k++) { const q: Vec3 = [x + k * 0.08, 1.15 + (k % 2) * 0.15, z + (k % 3) * 0.06]; p.limb([q[0], 0, q[2]], q, 0.012, 0.01, 3, '#7f9a45', 3).limb(q, [q[0], q[1] + 0.2, q[2]], 0.035, 0.03, 6, '#7a4f2c', 3); } }
  } }],
  spots: [{ x: 1.75, z: 1.7, turn: -2.4, chore: 'rest' }],
};
const v3 = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);

const footbridge: Piece = {
  name: 'Pontezinha', group: 'yard', kind: 'charm', width: 1.5, depth: 3.4,
  parts: one((b) => {
    const at = (t: number): readonly [number, number] => [-1.6 + 3.2 * t, 0.12 + Math.sin(Math.PI * t) * 0.42];
    const n = 15;
    for (let i = 0; i < n; i++) { const [z, y] = at((i + 0.5) / n); b.add(new THREE.BoxGeometry(1.25, 0.06, 0.2).rotateX(-Math.cos(Math.PI * ((i + 0.5) / n)) * 0.39).translate(0, y, z), WOOD[i % 3]!, 0.06); }
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const [z0, y0] = at(i / 6); const [z1, y1] = at((i + 1) / 6); b.beam([s * 0.58, y0 - 0.06, z0], [s * 0.58, y1 - 0.06, z1], 0.06, DARK_WOOD).beam([s * 0.62, y0 + 0.75, z0], [s * 0.62, y1 + 0.75, z1], 0.04, OLD_WOOD[1]); if (i % 2 === 0) b.beam([s * 0.62, y0 - 0.12, z0], [s * 0.62, y0 + 0.8, z0], 0.05, DARK_WOOD); if (i === 5) b.beam([s * 0.62, y1 - 0.12, z1], [s * 0.62, y1 + 0.8, z1], 0.05, DARK_WOOD); }
  }),
};

const nests: Piece = {
  name: 'Ninhos', group: 'yard', kind: 'charm', width: 1.6, depth: 1.1,
  parts: one((b) => {
    for (const s of [-1, 1]) b.box(0.05, 1.15, 0.45, WOOD[0], s * 0.68, 0.6, 0);
    for (const y of [0.2, 0.68, 1.15]) b.box(1.42, 0.05, 0.47, WOOD[1], 0, y, 0);
    b.box(1.4, 1, 0.04, OLD_WOOD[1], 0, 0.67, -0.21).box(0.04, 0.95, 0.42, WOOD[2], 0, 0.67, 0);
    b.slope([-0.82, 1.42, -0.32], [1.64, 0, 0], [0, -0.2, 0.72], STRAW, 'straw');
    for (const [i, [x, y]] of ([[-0.34, 0.24], [0.34, 0.24], [-0.34, 0.72], [0.34, 0.72]] as const).entries()) {
      ring(b, 0.19, 0.06, STRAW[i % 3]!, x, y + 0.03, 0.05, 9); disc(b, 0.17, 0.04, STRAW[1], x, y + 0.02, 0.05, 9);
      if (i === 1) { b.ball(0.16, '#b8683a', x, y + 0.16, 0.05, [1.2, 0.85, 0.9], 1).ball(0.075, '#c47a48', x - 0.15, y + 0.29, 0.08, [1, 1.1, 0.9], 1).box(0.05, 0.05, 0.02, '#d8342b', x - 0.15, y + 0.375, 0.08).box(0.05, 0.02, 0.02, OCHRE, x - 0.23, y + 0.29, 0.08); }
      else for (let k = 0; k < 3; k++) b.ball(0.045, ['#f6ecd8', '#e6c9a0'][k % 2]!, x + Math.cos(k * 2.1) * 0.06, y + 0.08, 0.05 + Math.sin(k * 2.1) * 0.06, [1, 1.25, 1], 1);
    }
  }),
};

const breadTable: Piece = {
  name: 'Mesa de quitandas', group: 'yard', kind: 'charm', width: 1.8, depth: 0.9,
  parts: one((b) => {
    table(b, 0, 0, 1.6, 0.7, 0.8);
    b.box(1.62, 0.012, 0.74, LINEN, 0, 0.806, 0, 0.02).box(1.62, 0.18, 0.012, LINEN, 0, 0.72, 0.37, 0.02);
    for (let i = 0; i < 8; i++) b.box(0.09, 0.03, 0.014, CLOTH[i % 6]!, -0.7 + i * 0.2, 0.65, 0.376);
    for (const [x, z, r, c] of [[-0.55, -0.1, 0.17, '#c98a45'], [0.55, -0.12, 0.17, '#e8c06a']] as const) { disc(b, r, 0.11, c, x, 0.87, z, 13); disc(b, r * 0.35, 0.02, INSIDE, x, 0.925, z, 9, 0); }
    basket(b, -0.05, 0.81, -0.1, 0.17); heap(b, -0.05, 0.98, -0.1, 0.13, 0.06, 10, ['#e3b56a', '#d9a052', '#f0cb86']);
    for (let i = 0; i < 4; i++) b.ball(0.085, '#c07c3c', -0.3 + i * 0.2, 0.86, 0.2, [0.8, 0.6, 1.3], 1);
    jar(b, 0.62, 0.81, 0.2, 0.07, '#d7ccb0');
  }),
};

/** Inside, bits and cap: pumpkin, guava, fig, orange, milk; then chilies, goat peppers, cumari, chayote and mixed greens. */
const KEPT = [
  [['#e8842a', '#f3a84e'], ['#b83246', '#cf4a58'], ['#6f8f3a', '#5a3a5c'], ['#f0a02c', '#f7c86a'], ['#c98a4e', '#e0ac74']],
  [['#c9d9a0', '#d9271f'], ['#d9e0a0', '#f7c62e'], ['#d6dca4', '#f07a24'], ['#cfe39a', '#8fbf57'], ['#c2d68a', '#f0842a']],
] as const;
const CAPS = ['#d8463b', '#f0c23b', '#1c8a7a', '#e2476a', '#3f6fb0'] as const;
const jarTable: Piece = {
  name: 'Mesa de potinhos', group: 'yard', kind: 'charm', width: 1.8, depth: 0.9, styles: ['Doces', 'Pimentas e conservas'],
  parts: ({ style }) => [{ draw: (b) => {
    const kinds = KEPT[style ? 1 : 0];
    table(b, 0, 0, 1.6, 0.7, 0.72);
    b.box(1.62, 0.012, 0.74, CLOTH[style ? 1 : 3]!, 0, 0.726, 0, 0.02).box(1.62, 0.2, 0.012, CLOTH[style ? 1 : 3]!, 0, 0.63, 0.37, 0.02);
    for (let i = 0; i < 11; i++) b.ball(0.036, i % 2 ? '#e2476a' : '#1c8a7a', -0.74 + i * 0.148, 0.62, 0.376, [1, 1, 0.2], 0, 0.02);
    b.box(1.3, 0.14, 0.22, WOOD[1], 0, 0.8, -0.2);
    for (let i = 0; i < 6; i++) { const [inside, bits] = kinds[i % 5]!; preserve(b, -0.54 + i * 0.216, 0.87, -0.2, 0.078, inside, CAPS[(i * 2) % 5]!, bits); }
    for (let i = 0; i < 5; i++) { const [inside, bits] = kinds[(i + 2) % 5]!; preserve(b, -0.62 + i * 0.2, 0.73, 0.13 + (i % 2) * 0.09, 0.066, inside, CAPS[(i * 3 + 1) % 5]!, bits); }
    if (style) { basket(b, 0.56, 0.73, 0.14, 0.15); heap(b, 0.56, 0.87, 0.14, 0.12, 0.04, 14, ['#d9271f', '#e8752c', '#f7c62e'], [0.8, 0.8, 1.5]); }
    else { disc(b, 0.17, 0.02, '#f6efe0', 0.56, 0.745, 0.14, 14); for (let i = 0; i < 6; i++) b.box(0.085, 0.045, 0.06, ['#b83246', '#e8842a', '#a8642e'][i % 3]!, 0.56 + Math.cos(i * 1.05) * 0.09, 0.78, 0.14 + Math.sin(i * 1.05) * 0.09, 0.05); }
  } }],
  spots: [{ x: 0, z: 0.8, turn: FRONT, chore: 'reach' }],
};

export const YARD = {
  mortar, woodpile, 'chopping-block': choppingBlock, grindstone, 'wash-trough': washStand, 'rain-barrel': rainBarrel, trough, 'salt-lick': saltLick, haystack, beehives, scarecrow, wheelbarrow, doghouse, nests, compost, 'tool-rack': toolRack, 'drying-mat': dryingMat, 'cane-mill': caneMill,
  harvest, pumpkins, sacks, barrels, jars, 'jar-table': jarTable, 'bread-table': breadTable,
  swing, seesaw, 'yard-table': picnicTable, 'yard-hammock': yardHammock, stumps, kiosk, 'yard-lamp': lampPost, 'hitching-post': hitchingPost, 'cart-wheel': cartWheel, pond, footbridge,
} as const satisfies Record<string, Piece>;
