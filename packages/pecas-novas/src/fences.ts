import * as THREE from 'three';
import { DARK_WOOD, FLOWER, LEAF, MOSS, OLD_WOOD, STONE, TILE, WOOD } from './colors';
import { around, blossom, gable } from './shapes';
import type { Brush, Lobe, Part, Piece, Sprout } from './types';

export interface Point { readonly x: number; readonly z: number }

/** Something drawn along a line of points: fences and paths. */
export interface LinePiece {
  readonly name: string;
  readonly kind: 'fence' | 'path';
  /** How wide it is, for the rules. */
  readonly depth: number;
  readonly styles?: readonly string[];
  parts(line: readonly Point[], style: number): Part[];
}

/** Calls `draw` for each stretch, turned so that the stretch runs along +x from the origin. */
function along(b: Brush, line: readonly Point[], draw: (length: number, last: boolean, k: number) => void): void {
  line.forEach((from, k) => {
    const to = line[k + 1];
    if (!to) return;
    const length = Math.hypot(to.x - from.x, to.z - from.z);
    if (length > 0.05) b.at(from.x, 0, from.z, Math.atan2(-(to.z - from.z), to.x - from.x), () => draw(length, k === line.length - 2, k));
  });
}

const wattle: LinePiece = {
  name: 'Cerca de varas', kind: 'fence', depth: 0.3,
  parts: (line) => [{ draw: (b) => along(b, line, (length, last) => {
    const n = Math.max(1, Math.round(length / 0.62));
    const step = length / n;
    for (let i = 0; i <= n; i++) if (i < n || last) b.beam([i * step, -0.2, 0], [i * step + (b.rng() - 0.5) * 0.06, 1.05 + b.rng() * 0.18, 0], 0.045, OLD_WOOD[i % 3]!, 5);
    // Rods woven in and out of the stakes.
    for (let row = 0; row < 9; row++) for (let i = 0; i < n; i++) {
      const side = (i + row) % 2 ? 0.05 : -0.05;
      const y = 0.12 + row * 0.1 + (b.rng() - 0.5) * 0.025;
      b.beam([i * step, y, 0], [(i + 0.5) * step, y + 0.01, side], 0.028, [...WOOD, OLD_WOOD[2]][(row + i) % 4]!, 4).beam([(i + 0.5) * step, y + 0.01, side], [(i + 1) * step, y, 0], 0.028, [...WOOD, OLD_WOOD[2]][(row + i) % 4]!, 4);
    }
  }) }],
};

const PICKET = [['#f8f1e2', '#efe6d2'], ['#3f7fbd', '#356fa8'], ['#5a9a78', '#4d8968'], ['#e6b04a', '#d8a13c']] as const;
const picket: LinePiece = {
  name: 'Cerquinha pintada', kind: 'fence', depth: 0.3, styles: ['Branca', 'Azul', 'Verde', 'Amarela'],
  parts: (line, style) => [{ draw: (b) => along(b, line, (length, last) => {
    const [light, dark] = PICKET[style]!;
    const n = Math.max(1, Math.round(length / 0.19));
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) / n) * length;
      const h = 0.78 + Math.sin(((i + 0.5) / n) * Math.PI) * 0.1;
      b.box(0.11, h, 0.028, i % 4 ? light : dark, x, 0.08 + h / 2, 0.035).triangles([x - 0.055, 0.08 + h, 0.035, x + 0.055, 0.08 + h, 0.035, x, 0.19 + h, 0.035], light);
    }
    for (const y of [0.3, 0.68]) b.box(length, 0.07, 0.035, dark, length / 2, y, 0);
    const posts = Math.max(1, Math.round(length / 1.8));
    for (let i = 0; i <= posts; i++) if (i < posts || last) b.box(0.11, 1.12, 0.11, dark, (i / posts) * length, 0.5, 0).ball(0.085, light, (i / posts) * length, 1.12, 0, [1, 1, 1], 0);
  }) }],
};

const stoneWall: LinePiece = {
  name: 'Muro de pedra', kind: 'fence', depth: 0.5,
  parts: (line) => [{ draw: (b) => along(b, line, (length) => {
    b.box(length + 0.2, 0.75, 0.26, '#7d766b', length / 2, 0.36, 0);
    const n = Math.max(2, Math.round(length / 0.36));
    for (let row = 0; row < 4; row++) for (let i = 0; i <= n - (row % 2); i++) {
      const x = ((i + (row % 2) * 0.5) / n) * length;
      for (const s of row === 3 ? [0] : [-1, 1]) b.ball(0.2 + b.rng() * 0.04, STONE[(i * 2 + row) % 3]!, x, 0.12 + row * 0.23, s * 0.12, [1.15, 0.68, row === 3 ? 1.25 : 0.62], 0);
      if (b.rng() < 0.1) b.ball(0.1, MOSS, x, 0.3 + row * 0.18, 0.24, [1.4, 0.7, 0.4], 0);
    }
  }) }],
};

const bambooFence: LinePiece = {
  name: 'Cerca de bambu', kind: 'fence', depth: 0.3,
  parts: (line) => [{ draw: (b) => along(b, line, (length, last) => {
    const n = Math.max(1, Math.round(length / 0.13));
    for (let i = 0; i < n + (last ? 1 : 0); i++) b.beam([(i / n) * length, 0, 0], [(i / n) * length + (b.rng() - 0.5) * 0.03, 1.15 + b.rng() * 0.22, 0], 0.045, ['#c9b45c', '#b5a24c', '#d8c670', '#a3a04a'][i % 4]!, 5);
    for (const y of [0.35, 0.95]) for (const s of [-1, 1]) b.beam([-0.05, y, s * 0.06], [length + 0.05, y, s * 0.06], 0.026, '#a08f45', 5);
  }) }],
};

const hedge: LinePiece = {
  name: 'Cerca viva', kind: 'fence', depth: 0.7, styles: ['Verde', 'Florida'],
  parts: (line, style) => [{ grow: (p: Sprout) => {
    const crown: Lobe[] = [];
    line.forEach((from, k) => {
      const to = line[k + 1];
      if (!to) return;
      const n = Math.max(1, Math.round(Math.hypot(to.x - from.x, to.z - from.z) / 0.48));
      for (let i = k ? 1 : 0; i <= n; i++) crown.push([from.x + ((to.x - from.x) * i) / n, 0.5 + ((i * 7) % 3) * 0.035, from.z + ((to.z - from.z) * i) / n, 0.4 + ((i * 5 + k) % 3) * 0.02, 1.35]);
    });
    p.core(crown, 1, '#33682f', 1, 6, 0.86).leaves(crown, 170, 0.2, [...LEAF, '#74ae3b'], 0, 1.1);
    if (style) for (const [i, q] of around(crown, crown.length * 9, 5, 1.05, -0.4).entries()) blossom(p, q, 0.1, [FLOWER[0], '#f08aa4', FLOWER[3]][i % 3]!, '#f4d45a', 5, 6);
  } }],
};

const steppingStones: LinePiece = {
  name: 'Caminho de pedra', kind: 'path', depth: 0.9,
  parts: (line) => [{ draw: (b) => along(b, line, (length) => {
    const n = Math.max(1, Math.round(length / 0.62));
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) / n) * length;
      const slab = (r: number, dx: number, z: number): void => { b.add(new THREE.CylinderGeometry(r, r * 1.06, 0.09, 7).rotateY(b.rng() * 6).scale(1.1, 1, 0.85).translate(x + dx, 0.03, z), STONE[(i + (z > 0 ? 1 : 0)) % 3]!, 0.05); };
      slab(0.29, 0, i % 2 ? 0.16 : -0.14);
      if (i % 2) slab(0.13, 0.22, -0.26); else slab(0.12, -0.2, 0.3);
    }
  }) }],
};

const brickPath: LinePiece = {
  name: 'Caminho de tijolo', kind: 'path', depth: 1,
  parts: (line) => [{ draw: (b) => {
    along(b, line, (length) => {
      b.box(length, 0.05, 0.96, '#9a7a5c', length / 2, 0.005, 0);
      const n = Math.max(1, Math.round(length / 0.24));
      for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) b.box(length / n - 0.02, 0.05, 0.2, TILE[(i * 3 + k * 2) % 5]!, ((i + 0.5) / n) * length, 0.03, -0.33 + k * 0.22 + (i % 2 ? 0.02 : -0.02), 0.08);
      for (const s of [-1, 1]) for (let i = 0; i < Math.round(length / 0.26); i++) b.box(0.22, 0.09, 0.08, TILE[(i + 1) % 5]!, ((i + 0.5) / Math.round(length / 0.26)) * length, 0.03, s * 0.5, 0.08);
    });
    for (const q of line.slice(1, -1)) b.add(new THREE.CylinderGeometry(0.5, 0.52, 0.07, 14).translate(q.x, 0.025, q.z), TILE[1], 0.08);
  } }],
};

export const NEW_LINES = {
  wattle, picket, 'stone-wall': stoneWall, 'bamboo-fence': bambooFence, hedge, 'stepping-stones': steppingStones, 'brick-path': brickPath,
} as const satisfies Record<string, LinePiece>;

// ---- Ways in, to set between two fences.

const leaf = (b: Brush, w: number, h: number, colors: readonly string[], brace: string): void => {
  const n = Math.max(3, Math.round(h / 0.24));
  for (let i = 0; i < n; i++) b.box(w, 0.11, 0.05, colors[i % colors.length]!, w / 2, 0.26 + (i / (n - 1)) * (h - 0.32), 0);
  for (const x of [0.06, w - 0.06]) b.box(0.11, h, 0.07, brace, x, 0.16 + h / 2, 0);
  b.beam([0.08, 0.24, 0.04], [w - 0.08, h, 0.04], 0.04, brace, 5);
};

const farmGate: Piece = {
  name: 'Porteira', group: 'fences', kind: 'charm', width: 3.4, depth: 0.5, styles: ['Madeira', 'Branca', 'Azul'],
  parts: ({ style }) => [{ draw: (b) => {
    const colors = [WOOD, ['#f8f1e2', '#efe6d2'], ['#3f7fbd', '#356fa8']][style]!;
    for (const s of [-1, 1]) b.beam([s * 1.6, -0.3, 0], [s * 1.58, 1.9, 0], 0.14, DARK_WOOD, 7).ball(0.15, OLD_WOOD[2], s * 1.58, 1.9, 0, [1, 0.5, 1], 0);
    b.beam([1.58, 0.9, 0.1], [1.58, 0.9, 0.3], 0.03, '#4b4540');
    b.at(-1.48, 0, 0, 0.42, () => leaf(b, 2.9, 1.3, colors, style ? colors[1]! : DARK_WOOD));
  } }],
};

const gardenGate: Piece = {
  name: 'Portãozinho', group: 'fences', kind: 'charm', width: 1.3, depth: 0.4, styles: ['Branco', 'Azul', 'Verde', 'Amarelo'],
  parts: ({ style }) => [{ draw: (b) => {
    const [light, dark] = PICKET[style]!;
    for (const s of [-1, 1]) b.box(0.14, 1.35, 0.14, dark, s * 0.58, 0.6, 0).ball(0.085, light, s * 0.58, 1.33, 0, [1, 1, 1], 1);
    b.at(-0.5, 0, 0, 0.5, () => {
      for (let i = 0; i < 6; i++) { const h = 0.75 + Math.sin(((i + 0.5) / 6) * Math.PI) * 0.22; b.box(0.12, h, 0.03, i % 3 ? light : dark, 0.1 + i * 0.16, 0.12 + h / 2, 0.03).triangles([0.04 + i * 0.16, 0.12 + h, 0.03, 0.16 + i * 0.16, 0.12 + h, 0.03, 0.1 + i * 0.16, 0.22 + h, 0.03], light); }
      for (const y of [0.32, 0.72]) b.box(0.98, 0.08, 0.035, dark, 0.5, y, 0);
      b.beam([0.05, 0.32, -0.01], [0.95, 0.72, -0.01], 0.025, dark, 4);
    });
  } }],
};

const roofedGate: Piece = {
  name: 'Portal da entrada', group: 'fences', kind: 'charm', width: 4, depth: 1, styles: ['Telha', 'Palha'],
  parts: ({ style }) => [{ draw: (b) => {
    for (const s of [-1, 1]) {
      b.box(0.62, 0.9, 0.62, STONE[0], s * 1.68, 0.4, 0, 0.05).box(0.72, 0.1, 0.72, STONE[2], s * 1.68, 0.88, 0).box(0.24, 2, 0.24, DARK_WOOD, s * 1.68, 1.9, 0);
      for (let i = 0; i < 9; i++) b.ball(0.14, STONE[i % 3]!, s * 1.68 + (i % 3 - 1) * 0.21, 0.14 + Math.floor(i / 3) * 0.26, 0.3, [1.2, 0.8, 0.4], 0);
      b.beam([s * 1.68, 2.2, 0], [s * 1.05, 2.82, 0], 0.07, DARK_WOOD, 5);
    }
    b.box(4.1, 0.2, 0.22, DARK_WOOD, 0, 2.92, 0);
    for (const x of [-1.7, -0.6, 0.6, 1.7]) b.box(0.12, 0.12, 1.2, DARK_WOOD, x, 3.05, 0);
    gable(b, 0, 3.1, 0, 4, 1, 0.5, style ? 'straw' : 'tile', undefined, 0.2);
    // A board with no name yet and a horseshoe for luck.
    b.box(1.5, 0.4, 0.06, WOOD[2], 0, 2.4, 0.08).box(1.6, 0.05, 0.08, DARK_WOOD, 0, 2.61, 0.08);
    b.add(new THREE.TorusGeometry(0.11, 0.028, 4, 9, Math.PI * 1.4).rotateZ(-Math.PI * 0.2).translate(0, 2.4, 0.13), '#4b4540');
    for (const x of [-0.6, 0.6]) b.beam([x, 2.6, 0.05], [x, 2.85, 0.05], 0.012, '#4b4540', 3);
  } }],
};

const stile: Piece = {
  name: 'Passadiço', group: 'fences', kind: 'charm', width: 1.2, depth: 1.6,
  parts: () => [{ draw: (b) => {
    for (const x of [-0.5, 0.5]) b.beam([x, 0, 0.75], [x, 1.15, 0], 0.05, DARK_WOOD, 5).beam([x, 0, -0.75], [x, 1.15, 0], 0.05, DARK_WOOD, 5).beam([x, -0.1, 0], [x, 1.7, 0], 0.055, OLD_WOOD[1], 6);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.box(1.02, 0.06, 0.24, WOOD[i % 3]!, 0, 0.27 + i * 0.3, s * (0.6 - i * 0.2));
    b.box(1.04, 0.07, 0.3, WOOD[2], 0, 1.17, 0);
  } }],
};

export const GATES = { 'farm-gate': farmGate, 'garden-gate': gardenGate, 'roofed-gate': roofedGate, stile } as const satisfies Record<string, Piece>;
