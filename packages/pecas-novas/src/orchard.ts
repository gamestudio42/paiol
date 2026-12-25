import * as THREE from 'three';
import { DARK_WOOD, EARTH, OLD_WOOD, STRAW } from './colors';
import { around, basket, berry, blade, blossom, bush, dice, disc, hand, heap, solid, TAU, twigs } from './shapes';
import type { Brush, Lobe, Look, Part, Piece, Sprout, Vec3 } from './types';

const ALL = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const;

/** A tree with a crown of leaves on a few limbs: what most of the orchard is. */
interface Plan {
  crown: readonly Lobe[];
  /** Leaves by square metre and their size. */
  leaf: readonly [number, number];
  greens: readonly string[];
  core: string;
  bark: string;
  /** Radius at the foot and where the limbs part. */
  trunk: readonly [number, Vec3];
  /** More trunks from the same foot. */
  stems?: readonly Vec3[];
}

function tree(p: Sprout, { crown, leaf, greens, core, bark, trunk: [r, fork], stems = [] }: Plan, look: Look): void {
  const high = Math.max(...crown.map(([, y, , cr, f]) => y + cr * f));
  const low = Math.min(...crown.map(([, y, , cr, f]) => y - cr * f));
  p.limb([0, -0.25, 0], [fork[0] * 0.5, fork[1] * 0.5, fork[2] * 0.5], r, r * 0.76, 7, bark, high);
  p.limb([fork[0] * 0.5, fork[1] * 0.5, fork[2] * 0.5], fork, r * 0.76, r * 0.62, 7, bark, high);
  for (const to of stems) p.limb([to[0] * 0.12, -0.15, to[2] * 0.12], to, r * 0.7, r * 0.4, 6, bark, high);
  if (look.season === 'bare') return twigs(p, fork, crown, bark, look.seed);
  for (const [x, y, z, cr, f] of crown) p.limb(fork, [x * 0.8, y - cr * f * 0.3, z * 0.8], r * 0.45, r * 0.2, 5, bark, high);
  p.core(crown, 1, core, 0.95, high, 0.82).leaves(crown, leaf[0] * 1.6, leaf[1], greens, low, high);
}

/** Turns and stretches a crown a little for each seed. */
const vary = (crown: readonly Lobe[], seed: number): Lobe[] => {
  const R = dice(seed * 13 + 5);
  const turn = R() * TAU;
  return crown.map(([x, y, z, r, f]) => [x * Math.cos(turn) - z * Math.sin(turn), y + (R() - 0.5) * r * 0.2, x * Math.sin(turn) + z * Math.cos(turn), r * (0.94 + R() * 0.12), f]);
};

const petals = (p: Sprout, at: readonly Vec3[], r: number, colors: readonly string[], high: number): void => at.forEach((q, i) => berry(p, r, colors[i % colors.length]!, q, high, [1.1, 0.75, 1.1]));

/** Fruit fallen on the ground. */
const fallen = (look: Look, draw: (b: Brush) => void): Part[] => (look.season === 'fruit' ? [{ draw }] : []);

const scatter = (b: Brush, n: number, from: number, to: number, r: number, colors: readonly string[], scale: Vec3 = [1, 1, 1]): void => {
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + b.rng();
    const d = from + (to - from) * b.rng();
    b.ball(r, colors[i % colors.length]!, Math.cos(a) * d, r * 0.75 * scale[1], Math.sin(a) * d, scale, 0, 0.08);
  }
};

const LOW: readonly Lobe[] = [[0, 2.5, 0, 1.25, 0.85], [0.95, 2.1, 0.35, 0.95, 0.85], [-0.85, 2.15, 0.5, 0.95, 0.85], [-0.2, 2.1, -0.9, 0.95, 0.85]];
const OPEN: readonly Lobe[] = [[0, 2.9, 0, 1.05, 0.75], [1.25, 2.4, 0.4, 0.95, 0.75], [-1.1, 2.5, 0.65, 1, 0.75], [-0.35, 2.4, -1.2, 0.95, 0.75], [0.6, 2.2, 1.2, 0.8, 0.75]];
const TALL: readonly Lobe[] = [[0, 6.4, 0, 1.7, 0.95], [1.2, 5, 0.6, 1.6, 0.9], [-1.2, 5.2, 0.7, 1.6, 0.9], [-0.2, 4.8, -1.3, 1.6, 0.9], [0.3, 4.3, 1.3, 1.4, 0.85]];
const WIDE: readonly Lobe[] = [[0, 3.4, 0, 1.8, 0.62], [2, 2.7, 0.6, 1.5, 0.66], [-1.9, 2.8, 0.9, 1.5, 0.66], [-0.7, 2.7, -1.9, 1.5, 0.66], [1, 2.6, -1.6, 1.3, 0.66], [0.4, 2.5, 2, 1.4, 0.66]];

// ---- Banana: the clump of the game, made again with torn leaves, hands of fruit and the purple heart.

/** Where the bunch hangs, around the stem. */
const BUNCH = 0.9;

function bananaStem(p: Sprout, x: number, z: number, s: number, seed: number, bears: boolean, flowers: boolean): void {
  const R = dice(seed);
  const lean = (R() - 0.5) * 0.25;
  const top: Vec3 = [x + lean * s, 2.35 * s, z + (R() - 0.5) * 0.2];
  // Sheaths, one inside the other, and the dry skin at the foot.
  p.limb([x, -0.15, z], top, 0.2 * s, 0.11 * s, 8, '#a3ad5c', 5);
  p.limb([x + 0.02, -0.15, z + 0.02], [x + lean * 0.5 * s, 1.5 * s, z], 0.215 * s, 0.13 * s, 7, '#8f9a4e', 5);
  p.limb([x, -0.15, z], [x + lean * 0.2 * s, 0.7 * s, z], 0.235 * s, 0.17 * s, 7, '#a5824f', 5);
  const n = s > 0.6 ? 8 : 5;
  const greens = ['#7fbb40', '#6cab38', '#93c94c', '#76b53f'];
  for (let i = 0; i < n; i++) {
    const young = i > n - 3;
    const heading = i * 2.4 + R() * 0.4;
    // The bunch comes out where there is no leaf in front of it.
    if (bears && !young && Math.cos(heading - BUNCH) > 0.8) continue;
    blade(p, top, heading, (young ? 1.7 : 2.15) * s, 0.34 * s, (young ? 2 : 1.45) * s, (young ? 1.1 : 1.95) * s, greens[i % 4]!, 0.8, 9);
  }
  // A leaf that dried up and hangs along the stem.
  blade(p, [top[0], top[1] - 0.15, top[2]], seed, 0.5 * s, 0.2 * s, 0.1, 1.5 * s, '#b08a4c', 0.8, 5);
  if (!bears && !flowers) return;
  const [cx, cz] = [top[0] + Math.cos(BUNCH) * 0.72, top[2] + Math.sin(BUNCH) * 0.72];
  p.limb(top, [cx, top[1] + 0.05, cz], 0.045, 0.045, 5, '#7f9a45', 5).limb([cx, top[1] + 0.05, cz], [cx, top[1] - 1.35, cz], 0.045, 0.025, 5, '#7f9a45', 5);
  if (bears) {
    for (let row = 0; row < 5; row++) {
      const count = 9 - row;
      for (let i = 0; i < count; i++) {
        const t = (i / count) * TAU + row * 0.5;
        const g = new THREE.CylinderGeometry(0.022, 0.05, 0.25, 5).translate(0, 0.12, 0).rotateZ(-0.62).translate(0.07, 0, 0).rotateY(t).translate(cx, top[1] - 0.16 - row * 0.17, cz);
        solid(p, g, row < 2 ? '#f0cf3c' : row < 4 ? '#e0cd42' : '#b6c448', 5);
      }
    }
  }
  berry(p, 0.13, '#7d2f57', [cx, top[1] - 1.42, cz], 5, [0.8, 1.5, 0.8], 1);
}

const banana: Piece = {
  name: 'Bananeira', group: 'orchard', kind: 'charm', width: 0.7, depth: 0.7,
  year: { flowers: [], bears: ALL },
  parts: ({ season, seed }) => [{ grow: (p) => {
    bananaStem(p, 0, 0, 1.08, 90 + seed, season === 'fruit', season === 'flowers');
    bananaStem(p, -0.6, 0.55, 0.8, 140 + seed, false, seed % 2 === 0);
    bananaStem(p, 0.62, -0.5, 0.5, 170 + seed, false, false);
    bananaStem(p, -0.6, -0.42, 0.34, 190 + seed, false, false);
  } }],
};

// ---- Papaya: one bare stem with the fruit under its crown.

const papaya: Piece = {
  name: 'Mamoeiro', group: 'orchard', kind: 'charm', width: 0.6, depth: 0.6,
  year: { flowers: [], bears: ALL },
  parts: (look) => [{ grow: (p) => {
    const R = dice(30 + look.seed);
    const plants: readonly (readonly [number, number, number])[] = [[0, 0, 1], [0.75, 0.55, 0.62]];
    for (const [x, z, s] of plants) {
      const h = (3.1 + R() * 0.4) * s;
      p.limb([x, -0.15, z], [x + 0.06, h, z], 0.15 * s, 0.09 * s, 8, '#a99a7c', 5);
      for (let i = 0; i < 9; i++) p.limb([x + 0.006 * i, h * (0.2 + i * 0.085), z], [x + 0.006 * i, h * (0.2 + i * 0.085) + 0.035, z], (0.158 - i * 0.005) * s, (0.158 - i * 0.005) * s, 7, '#8d7d62', 5);
      for (let i = 0; i < 15; i++) {
        const a = i * 2.4 + R() * 0.3;
        const up = (i / 15) * 0.75 - 0.12;
        const at: Vec3 = [x + 0.06 + Math.cos(a) * 0.98 * s * (1 - up * 0.45), h + up * s, z + Math.sin(a) * 0.98 * s * (1 - up * 0.45)];
        p.limb([x + 0.06, h - 0.05, z], at, 0.02, 0.014, 4, '#a9c06a', 5);
        hand(p, at, a, 0.62 * s, ['#5f9f3c', '#70ad43', '#558f37'][i % 3]!, 7, 0.4);
      }
      if (look.season !== 'fruit' || s < 1) continue;
      for (let i = 0; i < 15; i++) {
        const a = i * 2.4;
        const row = Math.floor(i / 5);
        const size = 0.21 - row * 0.03;
        berry(p, size, row === 0 ? (i % 2 ? '#f0a32e' : '#f4bd3a') : row === 1 ? '#a9b944' : '#6f9f3f', [x + 0.05 + Math.cos(a) * 0.26, h - 0.95 + row * 0.27, z + Math.sin(a) * 0.26], 5, [0.85, 1.4, 0.85], 1);
      }
    }
  } }],
};

// ---- Jabuticaba: flower and fruit straight on the bark.

const jabuticaba: Piece = {
  name: 'Jabuticabeira', group: 'orchard', kind: 'charm', width: 0.9, depth: 0.9,
  year: { flowers: [8], bears: [9, 10] },
  parts: (look) => {
    const crown = vary([[0, 3.3, 0, 1.5, 0.82], [1, 2.8, 0.4, 1.15, 0.82], [-0.95, 2.9, 0.6, 1.15, 0.82], [-0.2, 2.8, -1.05, 1.15, 0.82]], look.seed);
    const stems: Vec3[] = [0, 1, 2, 3, 4].map((i) => [Math.cos(i * 1.257 + look.seed) * 0.78, 2.35, Math.sin(i * 1.257 + look.seed) * 0.78]);
    return [{ grow: (p) => {
      const R = dice(look.seed + 3);
      tree(p, { crown, leaf: [80, 0.21], greens: ['#4b8a3b', '#5c9b43', '#3f7b34', '#76a94a'], core: '#2a5226', bark: '#b79f84', trunk: [0.17, [0, 2, 0]], stems }, look);
      for (const [x, y, z] of stems) p.limb([x * 0.45, 0.85, z * 0.45], [x * 0.3 + Math.cos(x * 9) * 0.25, 2.3, z * 0.3 + Math.sin(x * 9) * 0.25], 0.07, 0.045, 5, '#c7b196', 4);
      if (look.season === 'leaves' || look.season === 'bare') return;
      for (let i = 0; i < 150; i++) {
        const s = stems[i % 5]!;
        const t = 0.1 + R() * 0.84;
        const a = R() * TAU;
        const r = 0.13 - t * 0.04;
        const at: Vec3 = [s[0] * (0.12 + 0.88 * t) + Math.cos(a) * r, 2.35 * t, s[2] * (0.12 + 0.88 * t) + Math.sin(a) * r];
        if (look.season === 'fruit') berry(p, 0.062, ['#2c1a33', '#3a2145', '#241529'][i % 3]!, at, 4);
        else berry(p, 0.065, i % 3 ? '#fffaf0' : '#f4ecd2', at, 4);
      }
    } }, ...fallen(look, (b) => { scatter(b, 14, 0.5, 1.4, 0.06, ['#2c1a33', '#3a2145']); basket(b, 1.15, 0, 0.85, 0.24); heap(b, 1.15, 0.24, 0.85, 0.18, 0.055, 20, ['#2c1a33', '#3a2145', '#241529']); })];
  },
};

// ---- Trees with fruit among the leaves.

const guava: Piece = {
  name: 'Goiabeira', group: 'orchard', kind: 'charm', width: 0.7, depth: 0.7,
  year: { flowers: [10, 11], bears: [1, 2, 3] },
  parts: (look) => {
    const crown = vary(OPEN, look.seed);
    return [{ grow: (p) => {
      tree(p, { crown, leaf: [48, 0.3], greens: ['#7da84a', '#8fb857', '#6b973f', '#9abf62'], core: '#4a6e30', bark: '#b9805a', trunk: [0.15, [0.15, 1.25, -0.1]], stems: [[-0.7, 1.95, 0.45], [0.75, 1.8, 0.35]] }, look);
      // Skin that peels and shows a lighter wood.
      for (const [y, a] of [[0.35, 0.4], [0.7, 2.6], [1, 4.4]] as const) berry(p, 0.1, '#dcb890', [Math.cos(a) * 0.09 + y * 0.09, y, Math.sin(a) * 0.09 - y * 0.06], 4, [0.8, 1.6, 0.8]);
      if (look.season === 'flowers') petals(p, around(crown, 55, look.seed), 0.075, ['#fffaf0', '#fdf3da'], 4);
      if (look.season === 'fruit') for (const [i, q] of around(crown, 34, look.seed + 2, 1.03, -0.45).entries()) berry(p, 0.115, ['#e8d44e', '#d3cf55', '#f0de6a'][i % 3]!, q, 4, [0.95, 1.12, 0.95], 1);
    } }, ...fallen(look, (b) => {
      scatter(b, 6, 0.7, 1.7, 0.11, ['#e8d44e', '#f0de6a']);
      // One was cut open.
      for (const [x, z] of [[0.85, 1.1], [1.05, 1.2]] as const) disc(b, 0.11, 0.07, '#e8d44e', x, 0.04, z, 9).add(new THREE.CylinderGeometry(0.09, 0.09, 0.02, 9).translate(x, 0.085, z), '#ec6a72');
    })];
  },
};

const CITRUS = { leaf: [66, 0.25], greens: ['#4f9238', '#5fa03e', '#43842f', '#6fae46'], core: '#2e5b27', bark: '#8a7259' } as const;

const lemon: Piece = {
  name: 'Limoeiro', group: 'orchard', kind: 'charm', width: 0.6, depth: 0.6, styles: ['Limão-galego', 'Limão-cravo', 'Limão-siciliano'],
  year: { flowers: [9, 10], bears: [3, 4, 5, 6, 7] },
  parts: (look) => {
    const crown = vary(LOW.map(([x, y, z, r, f]) => [x * 0.85, y - 0.25, z * 0.85, r * 0.92, f] as const), look.seed);
    const colors = [['#b5cf4a', '#93bd3d', '#d3d957'], ['#f08a2a', '#f29d3a', '#c9bd45'], ['#f6de49', '#f2d236', '#fae96f']][look.style]!;
    return [{ grow: (p) => {
      tree(p, { ...CITRUS, crown, trunk: [0.12, [0, 1.1, 0]] }, look);
      if (look.season === 'flowers') petals(p, around(crown, 75, look.seed), 0.06, ['#fffaf0', '#f6e6f0'], 3.6);
      if (look.season === 'fruit') for (const [i, q] of around(crown, 44, look.seed + 4, 1.03, -0.3).entries()) berry(p, 0.1, colors[i % 3]!, q, 3.6, look.style === 2 ? [0.85, 1.3, 0.85] : [1, 0.95, 1], look.style === 2 ? 1 : 0);
    } }, ...fallen(look, (b) => scatter(b, 6, 0.6, 1.4, 0.1, colors))];
  },
};

const tangerine: Piece = {
  name: 'Mexeriqueira', group: 'orchard', kind: 'charm', width: 0.6, depth: 0.6,
  year: { flowers: [9], bears: [5, 6, 7, 8] },
  parts: (look) => {
    const crown = vary([[0, 2.2, 0, 1.15, 1.15], [0.5, 1.8, 0.45, 0.8, 1], [-0.55, 1.85, -0.3, 0.85, 1]], look.seed);
    return [{ grow: (p) => {
      tree(p, { ...CITRUS, crown, leaf: [74, 0.22], trunk: [0.12, [0, 1, 0]] }, look);
      if (look.season === 'flowers') petals(p, around(crown, 80, look.seed), 0.055, ['#fffaf0', '#fff3dc'], 3.6);
      if (look.season === 'fruit') for (const [i, q] of around(crown, 55, look.seed + 7, 1.02, -0.4).entries()) berry(p, 0.115, ['#f2852a', '#f4993a', '#ea7420'][i % 3]!, q, 3.6, [1.1, 0.82, 1.1]);
    } }, ...fallen(look, (b) => { scatter(b, 5, 0.6, 1.3, 0.11, ['#f2852a', '#f4993a'], [1.1, 0.82, 1.1]); basket(b, -1, 0, 0.9, 0.28); heap(b, -1, 0.29, 0.9, 0.2, 0.1, 9, ['#f2852a', '#f4993a']); })];
  },
};

const acerola: Piece = {
  name: 'Pé de acerola', group: 'orchard', kind: 'charm', width: 0.6, depth: 0.6,
  year: { flowers: [9, 11, 1], bears: [10, 12, 2] },
  parts: (look) => {
    const crown = vary([[0, 1.75, 0, 1, 0.85], [0.85, 1.4, 0.3, 0.8, 0.85], [-0.75, 1.45, 0.45, 0.8, 0.85], [-0.2, 1.4, -0.85, 0.8, 0.85]], look.seed);
    return [{ grow: (p) => {
      tree(p, { crown, leaf: [105, 0.19], greens: ['#5a9a3c', '#6bab45', '#4b8a34'], core: '#30602a', bark: '#8f7660', trunk: [0.09, [0, 0.8, 0]], stems: [[-0.5, 1.2, 0.3], [0.5, 1.15, 0.2], [0.05, 1.2, -0.55]] }, look);
      if (look.season === 'flowers') for (const [i, q] of around(crown, 46, look.seed).entries()) blossom(p, q, 0.085, i % 2 ? '#f2a0bd' : '#f7bfd2', '#f4d45a', 5, 3);
      if (look.season === 'fruit') for (const [i, q] of around(crown, 95, look.seed + 1, 1.03, -0.3).entries()) berry(p, 0.068, ['#e0302a', '#c9242a', '#ee5a34'][i % 3]!, q, 3, [1.1, 0.9, 1.1]);
    } }, ...fallen(look, (b) => scatter(b, 9, 0.5, 1.2, 0.06, ['#e0302a', '#c9242a']))];
  },
};

const mulberry: Piece = {
  name: 'Amoreira', group: 'orchard', kind: 'charm', width: 0.7, depth: 0.7,
  year: { flowers: [8], bears: [9, 10, 11], bare: [7] },
  parts: (look) => {
    const crown = vary([[0, 3.5, 0, 1.35, 0.8], [1.2, 2.8, 0.4, 1.1, 0.95], [-1.15, 2.9, 0.6, 1.1, 0.95], [-0.2, 2.8, -1.2, 1.1, 0.95], [0.2, 2.6, 1.25, 1, 0.95]], look.seed);
    return [{ grow: (p) => {
      tree(p, { crown, leaf: [42, 0.34], greens: ['#6da83e', '#7fb94a', '#5b9635', '#8cc455'], core: '#3a6b2c', bark: '#94775a', trunk: [0.18, [0.05, 1.5, 0]] }, look);
      if (look.season === 'flowers') petals(p, around(crown, 80, look.seed), 0.055, ['#dfe6a4', '#c9d98a'], 4.5);
      // Three colours at once: green, red and ripe.
      if (look.season === 'fruit') for (const [i, q] of around(crown, 95, look.seed + 1, 1.03, -0.55).entries()) berry(p, 0.062, ['#3b1a35', '#5a1f3d', '#c23350', '#2d1429'][i % 4]!, q, 4.5, [0.85, 1.6, 0.85]);
    } }, ...fallen(look, (b) => { for (let i = 0; i < 9; i++) disc(b, 0.09 + b.rng() * 0.08, 0.02, '#6a2a48', Math.cos(i * 2.4) * (0.6 + i * 0.12), 0.015, Math.sin(i * 2.4) * (0.6 + i * 0.12), 6); scatter(b, 14, 0.4, 1.7, 0.055, ['#3b1a35', '#5a1f3d']); })];
  },
};

const pitanga: Piece = {
  name: 'Pitangueira', group: 'orchard', kind: 'charm', width: 0.6, depth: 0.6,
  year: { flowers: [8, 9], bears: [10, 11] },
  parts: (look) => {
    const crown = vary([[0, 2.1, 0, 0.95, 1], [0.65, 1.6, 0.3, 0.8, 0.95], [-0.6, 1.65, 0.4, 0.8, 0.95], [-0.1, 1.55, -0.65, 0.8, 0.95]], look.seed);
    return [{ grow: (p) => {
      // New leaves come out red.
      tree(p, { crown, leaf: [110, 0.18], greens: ['#4f8f3a', '#61a044', '#45822f', '#a8553a', '#5a9a40'], core: '#2d5727', bark: '#a58a6e', trunk: [0.09, [0, 0.85, 0]], stems: [[0.45, 1.2, 0.25], [-0.45, 1.25, 0.2], [0, 1.2, -0.45]] }, look);
      if (look.season === 'flowers') petals(p, around(crown, 110, look.seed), 0.05, ['#fffaf0', '#fbf3e0'], 3);
      if (look.season === 'fruit') for (const [i, q] of around(crown, 85, look.seed + 1, 1.04, -0.4).entries()) berry(p, 0.07, ['#e2331f', '#f0662a', '#b81f22'][i % 3]!, q, 3, [1.15, 0.8, 1.15]);
    } }, ...fallen(look, (b) => scatter(b, 9, 0.4, 1.1, 0.06, ['#e2331f', '#f0662a'], [1.15, 0.8, 1.15]))];
  },
};

const cashew: Piece = {
  name: 'Cajueiro', group: 'orchard', kind: 'charm', width: 0.9, depth: 0.9,
  year: { flowers: [6, 7, 8], bears: [9, 10, 11, 12] },
  parts: (look) => {
    const crown = vary(WIDE, look.seed);
    return [{ grow: (p) => {
      tree(p, { crown, leaf: [34, 0.36], greens: ['#6f9f42', '#84b250', '#5d8d38', '#93a94c'], core: '#3e642b', bark: '#97836e', trunk: [0.3, [0.35, 1.3, 0.1]], stems: [[-1.3, 2.1, 0.5]] }, look);
      if (look.season === 'flowers') petals(p, around(crown, 110, look.seed), 0.09, ['#eeb3a6', '#f4d2c0', '#d98d86'], 4.5);
      if (look.season === 'fruit') for (const [i, [x, y, z]] of around(crown, 40, look.seed + 1, 1.03, -0.35).entries()) {
        berry(p, 0.12, ['#e8432c', '#f2b02e', '#ef6a2c'][i % 3]!, [x, y, z], 4.5, [0.85, 1.25, 0.85], 1);
        // The nut hangs under it.
        berry(p, 0.055, '#6d6a4c', [x + 0.02, y - 0.18, z], 4.5, [1.3, 0.9, 0.8]);
      }
    } }, ...fallen(look, (b) => { for (const [x, z, c] of [[1.2, 0.7, '#e8432c'], [-0.9, 1.3, '#f2b02e'], [0.6, -1.4, '#ef6a2c'], [1.8, -0.4, '#f2b02e']] as const) b.ball(0.12, c, x, 0.09, z, [1.3, 0.8, 0.85], 1).ball(0.05, '#6d6a4c', x + 0.18, 0.05, z, [0.9, 0.8, 1.3], 0); })];
  },
};

const avocado: Piece = {
  name: 'Abacateiro', group: 'orchard', kind: 'charm', width: 0.9, depth: 0.9,
  year: { flowers: [8, 9], bears: [3, 4, 5, 6, 7] },
  parts: (look) => {
    const crown = vary(TALL, look.seed);
    return [{ grow: (p) => {
      tree(p, { crown, leaf: [40, 0.36], greens: ['#4d8a38', '#5f9c42', '#3f7a30', '#79a94b'], core: '#2b5426', bark: '#84705c', trunk: [0.3, [0.1, 3.1, 0]] }, look);
      if (look.season === 'flowers') petals(p, around(crown, 150, look.seed), 0.085, ['#dfe08a', '#cfd873'], 8);
      if (look.season === 'fruit') for (const [i, [x, y, z]] of around(crown, 46, look.seed + 1, 1.03, -0.5).entries()) {
        const color = ['#7fb83f', '#94c653', '#6aa538'][i % 3]!;
        berry(p, 0.16, color, [x, y, z], 8, [0.95, 1.1, 0.95], 1);
        berry(p, 0.1, color, [x, y + 0.17, z], 8, [0.8, 1.2, 0.8]);
      }
    } }, ...fallen(look, (b) => {
      for (const [x, z] of [[1.1, 0.9], [-1.2, 0.6], [0.4, -1.5], [1.7, -0.5]] as const) b.ball(0.15, '#5d9a36', x, 0.12, z, [1.3, 0.9, 0.9], 1);
      for (const [x, stone] of [[0.5, true], [0.8, false]] as const) { b.ball(0.15, '#4b842f', x, 0.07, 1.5, [0.9, 0.6, 1.25], 1).ball(0.135, '#e6dc8a', x, 0.1, 1.5, [0.9, 0.5, 1.25], 1); b.ball(0.06, stone ? '#8a5a35' : '#cfc26a', x, 0.15, 1.55, [1, 0.8, 1], 0); }
    })];
  },
};

const pomegranate: Piece = {
  name: 'Romãzeira', group: 'orchard', kind: 'charm', width: 0.6, depth: 0.6,
  year: { flowers: [10, 11], bears: [12, 1, 2] },
  parts: (look) => {
    const crown = vary([[0, 2.1, 0, 0.9, 0.95], [0.7, 1.7, 0.25, 0.75, 0.95], [-0.65, 1.75, 0.4, 0.75, 0.95], [0, 1.6, -0.7, 0.75, 0.95]], look.seed);
    return [{ grow: (p) => {
      tree(p, { crown, leaf: [90, 0.19], greens: ['#75a83f', '#88ba4b', '#639537'], core: '#40702d', bark: '#a08468', trunk: [0.08, [0, 0.8, 0]], stems: [[0.45, 1.2, 0.2], [-0.4, 1.2, 0.3], [0.05, 1.15, -0.45]] }, look);
      if (look.season === 'flowers') for (const q of around(crown, 36, look.seed)) blossom(p, q, 0.11, '#ee4a26', '#f6b83a', 6, 3);
      if (look.season === 'fruit') for (const [i, [x, y, z]] of around(crown, 24, look.seed + 1, 1.05, -0.4).entries()) {
        berry(p, 0.135, ['#c93a38', '#d9583f', '#b52d3a'][i % 3]!, [x, y, z], 3, [1, 0.95, 1], 1);
        // The little crown, that hangs down.
        solid(p, new THREE.CylinderGeometry(0.035, 0.065, 0.08, 6, 1, true).translate(x, y - 0.16, z), '#c25a3a', 3);
      }
    } }, ...fallen(look, (b) => { b.ball(0.13, '#c93a38', 0.85, 0.09, 0.7, [1, 0.75, 1], 1).ball(0.1, '#7d1428', 0.85, 0.14, 0.7, [1, 0.5, 1], 1, 0.3); })];
  },
};

const fig: Piece = {
  name: 'Figo', group: 'orchard', kind: 'charm', width: 0.6, depth: 0.6,
  year: { flowers: [], bears: [12, 1, 2, 3], bare: [6, 7] },
  parts: (look) => {
    const crown = vary([[0, 2.2, 0, 0.95, 0.8], [0.9, 1.8, 0.3, 0.8, 0.8], [-0.8, 1.85, 0.5, 0.8, 0.8], [-0.1, 1.75, -0.9, 0.8, 0.8]], look.seed);
    return [{ grow: (p) => {
      const leafy = look.season !== 'bare';
      tree(p, { crown: leafy ? crown.map(([x, y, z, r, f]) => [x, y, z, r * 0.7, f] as const) : crown, leaf: [26, 0.3], greens: ['#5f9441'], core: '#38632c', bark: '#aa9c88', trunk: [0.12, [0, 0.8, 0]], stems: [[0.6, 1.4, 0.25], [-0.55, 1.4, 0.35], [0, 1.35, -0.6]] }, look);
      if (!leafy) return;
      // Big leaves, cut like a hand.
      for (const [i, q] of around(crown, 62, look.seed, 0.95, -0.25).entries()) hand(p, q, Math.atan2(q[2], q[0]), 0.42, ['#5f9441', '#71a64c', '#528638'][i % 3]!, 5, 0.45);
      if (look.season === 'fruit') for (const [i, q] of around(crown, 38, look.seed + 1, 1.12, -0.35).entries()) berry(p, 0.09, ['#5a2f56', '#6d3a63', '#8d9a4c'][i % 3]!, q, 3, [0.95, 1.2, 0.95]);
    } }];
  },
};

const peach: Piece = {
  name: 'Pessegueiro', group: 'orchard', kind: 'charm', width: 0.6, depth: 0.6,
  year: { flowers: [7, 8], bears: [10, 11, 12], bare: [6] },
  parts: (look) => {
    const crown = vary(OPEN.map(([x, y, z, r, f]) => [x * 0.85, y * 0.88, z * 0.85, r * 0.9, f] as const), look.seed);
    return [{ grow: (p) => {
      // It flowers before the leaves come.
      tree(p, { crown, leaf: [60, 0.25], greens: ['#6fa544', '#82b650', '#5f9439'], core: '#3f6c2d', bark: '#7d6150', trunk: [0.14, [0, 1.1, 0]] }, look.season === 'flowers' ? { ...look, season: 'bare' } : look);
      if (look.season === 'flowers') {
        for (const [i, q] of around(crown, 130, look.seed, 0.95, -0.4).entries()) berry(p, 0.13, ['#f3a3bf', '#ee86ac', '#f8c3d4', '#f3a3bf'][i % 4]!, q, 4, [1.15, 0.8, 1.15]);
        for (const [i, q] of around(crown, 90, look.seed + 5, 0.7, -0.5).entries()) berry(p, 0.12, ['#ee86ac', '#e2719b'][i % 2]!, q, 4, [1.15, 0.8, 1.15]);
      }
      if (look.season === 'fruit') for (const [i, q] of around(crown, 40, look.seed + 1, 1.03, -0.4).entries()) berry(p, 0.11, ['#f2a14a', '#ee7f56', '#f6bd62'][i % 3]!, q, 4, [1, 1, 1], 1);
    } }, ...(look.season === 'flowers' ? [{ draw: (b: Brush): void => scatter(b, 34, 0.3, 1.9, 0.055, ['#f3a3bf', '#f8c3d4'], [1.4, 0.3, 1]) }] : [])];
  },
};

const persimmon: Piece = {
  name: 'Caquizeiro', group: 'orchard', kind: 'charm', width: 0.7, depth: 0.7,
  year: { flowers: [], bears: [3, 4, 5], bare: [7, 8] },
  parts: (look) => {
    const crown = vary([[0, 3.3, 0, 1.25, 0.95], [0.95, 2.6, 0.3, 1.05, 0.9], [-0.9, 2.7, 0.5, 1.05, 0.9], [-0.1, 2.6, -1, 1.05, 0.9]], look.seed);
    // The leaves turn while the fruit ripens.
    const greens = look.season === 'fruit' ? ['#c98a3a', '#d9743a', '#a9a045', '#8fa345'] : ['#5f9a3d', '#71aa48', '#508a35'];
    return [{ grow: (p) => {
      tree(p, { crown, leaf: [look.season === 'fruit' ? 30 : 48, 0.32], greens, core: look.season === 'fruit' ? '#7a5a2c' : '#35632a', bark: '#6f5c4d', trunk: [0.18, [0, 1.5, 0]] }, look);
      if (look.season === 'fruit') for (const [i, q] of around(crown, 60, look.seed + 1, 1.05, -0.45).entries()) berry(p, 0.13, ['#f0671f', '#f58232', '#e6521f'][i % 3]!, q, 4.4, [1.1, 0.85, 1.1], 1);
    } }, ...fallen(look, (b) => { basket(b, 1, 0, 0.9, 0.3); heap(b, 1, 0.31, 0.9, 0.22, 0.12, 9, ['#f0671f', '#f58232'], [1.1, 0.85, 1.1]); })];
  },
};

const jackfruit: Piece = {
  name: 'Jaqueira', group: 'orchard', kind: 'charm', width: 1, depth: 1,
  year: { flowers: [], bears: [12, 1, 2, 3, 4] },
  parts: (look) => {
    const crown = vary(TALL.map(([x, y, z, r, f]) => [x * 1.15, y * 0.98, z * 1.15, r * 1.12, f] as const), look.seed);
    return [{ grow: (p) => {
      tree(p, { crown, leaf: [48, 0.33], greens: ['#3f7d35', '#4f8f3e', '#34702d', '#639c47'], core: '#234a21', bark: '#7e6a58', trunk: [0.42, [0, 3, 0]] }, look);
      if (look.season !== 'fruit') return;
      for (const [y, a, s] of [[1.05, 0.6, 1.45], [1.9, 2.5, 1.3], [2.5, 4.6, 1.1], [1.5, 5, 1.25], [2.1, 1.3, 1.15]] as const) {
        const at: Vec3 = [Math.cos(a) * 0.66, y, Math.sin(a) * 0.66];
        p.limb([Math.cos(a) * 0.3, y + 0.42 * s, Math.sin(a) * 0.3], [at[0], y + 0.25 * s, at[2]], 0.04, 0.035, 4, '#6f8a3f', 9);
        berry(p, 0.25 * s, '#a3ad4a', at, 9, [0.95, 1.45, 0.95], 2);
        for (let i = 0; i < 26; i++) {
          const h = 1 - (2 * (i + 0.5)) / 26;
          const q = Math.sqrt(1 - h * h);
          berry(p, 0.035, '#bcc25c', [at[0] + Math.cos(i * 2.4) * q * 0.245 * s, y + h * 0.36 * s, at[2] + Math.sin(i * 2.4) * q * 0.245 * s], 9);
        }
      }
    } }];
  },
};

const coffee: Piece = {
  name: 'Pé de café', group: 'orchard', kind: 'charm', width: 2.6, depth: 0.9,
  year: { flowers: [9, 10], bears: [5, 6, 7] },
  parts: (look) => [{ grow: (p) => {
    // Three plants of a row, that goes on when another is set beside it.
    for (const [k, x] of [-0.87, 0, 0.87].entries()) {
      const h = 1.65 + dice(look.seed * 3 + k)() * 0.3;
      const crown: Lobe[] = [[x, h * 0.42, 0, 0.5, 1], [x, h * 0.78, 0, 0.36, 1]];
      p.limb([x, -0.1, 0], [x, h, 0], 0.045, 0.02, 5, '#8c7458', 3);
      p.core(crown, 1, '#234d25', 0.75, 3, 0.75).leaves(crown, 210, 0.17, ['#2f6f33', '#3f8340', '#275f2c', '#559a4c'], 0, h);
      if (look.season === 'leaves' || look.season === 'bare') continue;
      // Along the branches, in rings.
      for (const [i, q] of around(crown, look.season === 'fruit' ? 62 : 75, look.seed + k, 1.05, -0.6).entries()) berry(p, look.season === 'fruit' ? 0.045 : 0.05, look.season === 'fruit' ? ['#c9302a', '#dd4632', '#a92426', '#e2a03a'][i % 4]! : '#fffaf2', q, 3);
    }
  } }, { draw: (b) => { for (let i = 0; i < 9; i++) b.ball(0.22, EARTH, -1.15 + i * 0.29, -0.04, (b.rng() - 0.5) * 0.12, [1.1, 0.5, 1.3], 0, 0.08); } }],
};

// ---- Climbers and low plants.

const grapevine: Piece = {
  name: 'Parreira', group: 'orchard', kind: 'yard', width: 4, depth: 3, styles: ['Uva preta', 'Uva verde'],
  year: { flowers: [9, 10], bears: [12, 1, 2], bare: [6, 7, 8] },
  parts: (look) => {
    const [w, d, h] = [3.6, 2.6, 2.35];
    return [{ draw: (b) => {
      for (const x of [-w / 2, 0, w / 2]) for (const z of [-d / 2, d / 2]) b.beam([x, -0.2, z], [x + (b.rng() - 0.5) * 0.06, h, z], 0.075, DARK_WOOD, 6);
      for (const z of [-d / 2, d / 2]) b.beam([-w / 2 - 0.25, h, z], [w / 2 + 0.25, h, z], 0.06, OLD_WOOD[1], 6);
      for (let i = 0; i < 8; i++) b.beam([-w / 2 + (w / 7) * i, h + 0.08, -d / 2 - 0.25], [-w / 2 + (w / 7) * i, h + 0.08, d / 2 + 0.25], 0.04, OLD_WOOD[i % 3]!, 5);
    } }, { grow: (p) => {
      const R = dice(look.seed + 8);
      const bark = '#7a5c44';
      for (const [x, z] of [[-w / 2 + 0.16, d / 2], [w / 2 - 0.16, -d / 2], [w / 2 - 0.16, d / 2]] as const) {
        p.limb([x, -0.1, z], [x + 0.1, 1.2, z * 0.98], 0.06, 0.05, 6, bark, 5).limb([x + 0.1, 1.2, z * 0.98], [x, h + 0.1, z * 0.94], 0.05, 0.04, 6, bark, 5);
        for (let i = 0; i < 4; i++) p.limb([x, h + 0.12, z * 0.94], [x - Math.sign(x) * (0.9 + i * 0.75), h + 0.16, z * (0.9 - i * 0.42)], 0.032, 0.014, 4, bark, 5);
      }
      if (look.season === 'bare') return;
      for (let i = 0; i < 230; i++) {
        const edge = i % 5 === 0;
        const x = (R() - 0.5) * (w + 0.6);
        const z = edge ? Math.sign(R() - 0.5) * (d / 2 + 0.25) : (R() - 0.5) * (d + 0.6);
        hand(p, [x, h + 0.12 + R() * 0.24 - (edge ? 0.25 : 0), z], R() * TAU, 0.34 + R() * 0.1, ['#6ea53e', '#7fb748', '#5d9335', '#93c458'][i % 4]!, 5, 0.3);
      }
      if (look.season === 'leaves') return;
      const colors = look.season === 'flowers' ? ['#d9e29a'] : look.style ? ['#b9cf5a', '#a5c04b', '#cbdb74'] : ['#4a2a5c', '#5d3670', '#38204a'];
      for (let i = 0; i < 20; i++) {
        const x = -w / 2 + 0.25 + (i % 5) * 0.78 + R() * 0.2;
        const z = -d / 2 + 0.2 + Math.floor(i / 5) * 0.74;
        const n = look.season === 'flowers' ? 5 : 13;
        for (let k = 0; k < n; k++) {
          const t = k / n;
          const r = 0.12 * (1 - t * 0.85);
          berry(p, look.season === 'flowers' ? 0.03 : 0.065, colors[k % colors.length]!, [x + Math.cos(k * 2.4) * r, h - 0.1 - t * 0.42, z + Math.sin(k * 2.4) * r], 5);
        }
      }
    } }];
  },
  spots: [{ x: 0, z: 0.2, turn: 0, chore: 'rest' }, { x: 1, z: 0.4, turn: 0.5, chore: 'reach' }],
};

const passionfruit: Piece = {
  name: 'Maracujá', group: 'orchard', kind: 'charm', width: 2.8, depth: 0.5,
  year: { flowers: [10, 11, 12], bears: [1, 2, 3, 4, 5, 6] },
  parts: (look) => [{ draw: (b) => {
    for (const x of [-1.3, 0, 1.3]) b.beam([x, -0.2, 0], [x, 1.75, (b.rng() - 0.5) * 0.08], 0.06, OLD_WOOD[1], 6);
    for (const y of [0.55, 1.1, 1.65]) b.beam([-1.38, y, 0], [1.38, y + 0.03, 0], 0.028, STRAW[1], 5);
  } }, { grow: (p) => {
    const R = dice(look.seed + 40);
    for (let i = 0; i < 6; i++) p.limb([-1 + i * 0.4, 0, 0.03], [-1.2 + i * 0.48, 1.7, 0.03], 0.02, 0.014, 4, '#7c8a44', 3);
    for (let i = 0; i < 135; i++) {
      const side = i % 2 ? 1 : -1;
      hand(p, [(R() - 0.5) * 2.7, 0.3 + Math.sqrt(R()) * 1.5, side * (0.06 + R() * 0.12)], side * 1.57, 0.2 + R() * 0.08, ['#4f9238', '#61a344', '#40822f'][i % 3]!, 3, 0.7);
    }
    for (let i = 0; i < 15; i++) {
      const at: Vec3 = [-1.2 + (i % 5) * 0.6 + R() * 0.2, 0.55 + Math.floor(i / 5) * 0.45 + R() * 0.15, (i % 2 ? 1 : -1) * 0.24];
      if (look.season === 'fruit') berry(p, 0.105, ['#f0c838', '#d9d04a', '#8fb545'][i % 3]!, at, 4, [1, 1.15, 1], 1);
      else if (look.season === 'flowers') {
        const s = Math.sign(at[2]);
        for (const [r, z, c] of [[0.15, 0, '#f4ecf6'], [0.1, 0.02, '#7b4fae'], [0.045, 0.04, '#f0dc6a']] as const) solid(p, new THREE.CylinderGeometry(r, r * 0.7, 0.03, 9).rotateX(Math.PI / 2).translate(at[0], at[1], at[2] + s * z), c, 4);
      }
    }
  } }],
};

/** Leaves hang over a flat frame of poles, and the pale green fruit hangs under it. */
const chayoteVine: Piece = {
  name: 'Chuchuzeiro', group: 'orchard', kind: 'yard', width: 3.4, depth: 2.4,
  year: { flowers: [10, 11], bears: [12, 1, 2, 3, 4, 5, 6], bare: [8] },
  parts: (look) => {
    const [w, d, h] = [3, 2, 1.95];
    return [{ draw: (b) => {
      for (const x of [-w / 2, w / 2]) for (const z of [-d / 2, d / 2]) b.beam([x, -0.2, z], [x + (b.rng() - 0.5) * 0.08, h, z], 0.06, OLD_WOOD[0], 6);
      for (const z of [-d / 2, d / 2]) b.beam([-w / 2 - 0.2, h, z], [w / 2 + 0.2, h + 0.03, z], 0.045, OLD_WOOD[1], 5);
      for (let i = 0; i < 9; i++) b.beam([-w / 2 + (w / 8) * i, h + 0.06, -d / 2 - 0.2], [-w / 2 + (w / 8) * i, h + 0.06, d / 2 + 0.2], 0.026, STRAW[i % 3]!, 4);
    } }, { grow: (p) => {
      const R = dice(look.seed + 71);
      const stem = '#86a04f';
      const roots = [[-w / 2 + 0.1, d / 2 - 0.05], [w / 2 - 0.1, -d / 2 + 0.05], [w / 2 - 0.12, d / 2 - 0.05]] as const;
      for (const [x, z] of roots) {
        for (let k = 0; k < 7; k++) {
          const at = (n: number): Vec3 => [x + Math.cos(n * 1.5) * 0.08, (h * n) / 7, z + Math.sin(n * 1.5) * 0.08];
          p.limb(at(k), at(k + 1), 0.022, 0.018, 4, stem, 4);
        }
        if (look.season === 'bare') p.limb([x, h + 0.08, z], [x * 0.2, h + 0.1, z * 0.3], 0.018, 0.008, 4, stem, 4);
        else for (let k = 0; k < 9; k++) hand(p, [x + (R() - 0.5) * 0.3, 0.3 + k * 0.19, z + (R() - 0.5) * 0.3], R() * TAU, 0.17 + R() * 0.05, ['#7db84a', '#6ba840', '#93c85c'][k % 3]!, 5, 0.45);
      }
      if (look.season === 'bare') return;
      for (let i = 0; i < 210; i++) {
        // Some runners fall over the edge.
        const edge = i % 3 === 0;
        const long = i % 6 === 0;
        const x = edge && long ? Math.sign(R() - 0.5) * (w / 2 + 0.24) : (R() - 0.5) * (w + 0.5);
        const z = edge && !long ? Math.sign(R() - 0.5) * (d / 2 + 0.24) : (R() - 0.5) * (d + 0.5);
        hand(p, [x, h + 0.14 + R() * 0.2 - (edge ? R() * 0.75 : 0), z], R() * TAU, 0.23 + R() * 0.08, ['#7db84a', '#6ba840', '#93c85c', '#5c9838'][i % 4]!, 5, 0.32);
      }
      if (look.season === 'leaves') return;
      for (let i = 0; i < 20; i++) {
        const rim = i % 2 === 0;
        const x = rim ? -w / 2 + (i / 19) * w : -w / 2 + 0.2 + R() * (w - 0.4);
        const z = rim ? (i % 4 ? -1 : 1) * (d / 2 + 0.3) : (R() - 0.5) * (d - 0.3);
        const y = h - 0.12 - R() * 0.3;
        if (look.season === 'flowers') { blossom(p, [x, y + 0.2, z], 0.06, '#f1efc0', '#dfe08a', 5, 5); continue; }
        p.limb([x, h + 0.05, z], [x, y + 0.12, z], 0.01, 0.01, 3, stem, 5);
        // A pear with its wrinkles.
        berry(p, 0.115, ['#b9d977', '#a9cf68', '#c8e28c'][i % 3]!, [x, y - 0.02, z], 5, [1, 1.12, 1], 1);
        berry(p, 0.09, ['#b9d977', '#a9cf68', '#c8e28c'][i % 3]!, [x, y + 0.065, z], 5, [0.92, 1.15, 0.92], 1);
      }
    } }];
  },
  spots: [{ x: 0, z: 1.7, turn: Math.PI, chore: 'reach' }],
};

/** Runs over the ground wherever it is left, with the pumpkins of Brazil: `moranga`, the necked `menina` and the striped one. */
const pumpkinVine: Piece = {
  name: 'Aboboreira', group: 'orchard', kind: 'charm', width: 2.8, depth: 2.4,
  year: { flowers: [11, 12, 1], bears: [2, 3, 4, 5, 6], bare: [8, 9] },
  parts: (look) => [{ grow: (p) => {
    const R = dice(look.seed + 83);
    const bare = look.season === 'bare';
    const ends: Vec3[] = [];
    for (let i = 0; i < 7; i++) {
      const start = (i / 7) * TAU + R() * 0.5;
      let at: Vec3 = [0, 0.05, 0];
      for (let k = 1; k <= 8; k++) {
        const a = start + Math.sin(k * 0.8 + i) * 0.35;
        const r = (k / 8) * (bare ? 0.55 : 1);
        const to: Vec3 = [Math.cos(a) * r * 1.5, 0.05, Math.sin(a) * r * 1.25];
        p.limb(at, to, 0.026, 0.02, 4, bare ? '#b39a5c' : '#8fae5a', 2);
        at = to;
        if (bare ? k > 3 : k === 8) { if (bare) hand(p, [to[0], 0.14, to[2]], a, 0.14, '#9bbd58', 5, 0.3); continue; }
        const side = a + (k % 2 ? 1.3 : -1.3);
        const y = 0.22 + ((k * 3 + i) % 4) * 0.05;
        const [x, z] = [to[0] + Math.cos(side) * 0.15, to[2] + Math.sin(side) * 0.15];
        p.limb([to[0], 0.05, to[2]], [x, y, z], 0.014, 0.012, 3, '#8fae5a', 2);
        hand(p, [x, y, z], side, 0.3 - k * 0.012, ['#5c9b3a', '#6dab43', '#4f8a34', '#78b34e'][(i + k) % 4]!, 7, 0.16);
        if (look.season === 'flowers' && k % 2) blossom(p, [to[0] - Math.cos(side) * 0.1, 0.26, to[2] - Math.sin(side) * 0.1], 0.12, '#f7b92c', '#e89a1c', 5, 2);
        if (k === 5) ends.push(to);
      }
    }
    if (look.season !== 'fruit') return;
    ends.slice(0, 6).forEach(([x, , z], i) => {
      if (i % 3 === 1) {
        berry(p, 0.23, '#e0a45a', [x, 0.2, z], 9, [1, 0.95, 1], 1);
        p.limb([x, 0.19, z], [x + 0.44, 0.13, z + 0.14], 0.14, 0.11, 8, '#d99a4e', 9);
        berry(p, 0.115, '#c9944c', [x + 0.44, 0.13, z + 0.14], 9, [1, 1, 1], 1);
        return;
      }
      const r = i % 3 ? 0.23 : 0.29;
      const colors = i % 3 ? ['#6f8f4a', '#c9b45a'] : ['#e8842a', '#dd7526'];
      for (let k = 0; k < 8; k++) berry(p, r * 0.6, colors[k % 2]!, [x + Math.cos((k / 8) * TAU) * r * 0.5, r * 0.64, z + Math.sin((k / 8) * TAU) * r * 0.5], 9, [1, 1.08, 1], 1);
      p.limb([x, r * 1.15, z], [x + r * 0.16, r * 1.6, z], r * 0.13, r * 0.09, 5, '#8a9a4a', 9);
    });
  } }],
};

const pineapple: Piece = {
  name: 'Abacaxi', group: 'orchard', kind: 'charm', width: 2.2, depth: 1.4,
  year: { flowers: [8, 9], bears: [11, 12, 1] },
  parts: (look) => [{ draw: (b) => {
    for (const z of [-0.4, 0.4]) for (let i = 0; i < 6; i++) b.ball(0.24, EARTH, -0.9 + i * 0.36, -0.05, z, [1.1, 0.55, 1.1], 0, 0.08);
  } }, { grow: (p) => {
    for (let i = 0; i < 8; i++) {
      const [x, z] = [-0.82 + (i % 4) * 0.54 + (i > 3 ? 0.12 : 0), i > 3 ? 0.4 : -0.4];
      for (let k = 0; k < 13; k++) blade(p, [x, 0.05, z], k * 2.4 + i, 0.46, 0.03, 0.4 + (k % 3) * 0.17, 0.34, ['#7f9f52', '#6d9148', '#94ab5e'][k % 3]!, 0, 3);
      if (look.season !== 'fruit' && look.season !== 'flowers') continue;
      const ripe = look.season === 'fruit';
      const y = ripe ? 0.5 : 0.42;
      p.limb([x, 0, z], [x, y - 0.12, z], 0.03, 0.03, 5, '#86a04f', 3);
      berry(p, ripe ? 0.125 : 0.08, ripe ? ['#e59a2c', '#d98a28'][i % 2]! : '#d2557a', [x, y, z], 3, [0.9, 1.4, 0.9], 1);
      if (ripe) for (let k = 0; k < 16; k++) { const h = 0.8 - k * 0.1; const q = Math.sqrt(Math.max(0, 1 - h * h)) * 0.112; berry(p, 0.02, '#8f7a2c', [x + Math.cos(k * 2.4) * q, y + h * 0.165, z + Math.sin(k * 2.4) * q], 3); }
      for (let k = 0; k < 7; k++) blade(p, [x, y + (ripe ? 0.15 : 0.09), z], k * 2.4, 0.13, 0.018, 0.24, 0.07, '#7ba04c', 0, 2);
    }
  } }],
};

const nursery: Piece = {
  name: 'Mudas', group: 'orchard', kind: 'charm', width: 2, depth: 1.1,
  parts: ({ seed }) => [{ draw: (b) => {
    for (const x of [-0.9, 0.9]) for (const z of [-0.42, 0.42]) b.beam([x, -0.1, z], [x, 1.35, z], 0.04, OLD_WOOD[0], 5);
    for (let i = 0; i < 13; i++) b.beam([-1 + i * 0.167, 1.4, -0.55], [-1 + i * 0.167, 1.36, 0.55], 0.022, STRAW[i % 3]!, 4);
    for (let i = 0; i < 12; i++) disc(b, 0.12, 0.2, ['#b0643f', '#9aa09c', '#c07a50'][(i + seed) % 3]!, -0.72 + (i % 6) * 0.29, 0.1, i < 6 ? -0.22 : 0.18, 8, 0.05, 0.09);
  } }, { grow: (p) => {
    for (let i = 0; i < 12; i++) {
      const [x, z] = [-0.72 + (i % 6) * 0.29, i < 6 ? -0.22 : 0.18];
      const h = 0.38 + (i % 4) * 0.07;
      p.limb([x, 0.18, z], [x, h + 0.1, z], 0.012, 0.008, 3, '#7c6a4a', 2);
      if (i % 3 === 0) p.fronds(5, 0.22, 0.24, 0.05, 0.4, 0.16, ['#86bd43', '#74ae3b'], x, z);
      else bush(p, x, h - 0.05, z, 0.11, i % 3 === 1 ? ['#5fa03e', '#74ae3b'] : ['#4f9238', '#a8553a']);
    }
  } }],
  spots: [{ x: 0, z: 0.9, turn: Math.PI, chore: 'reach' }],
};

export const ORCHARD = {
  banana, papaya, jabuticaba, guava, lemon, tangerine, acerola, mulberry, pitanga, cashew, avocado, pomegranate, fig, peach, persimmon, jackfruit,
  'coffee-row': coffee, grapevine, passionfruit, 'chayote-vine': chayoteVine, 'pumpkin-vine': pumpkinVine, pineapple, nursery,
} as const satisfies Record<string, Piece>;
