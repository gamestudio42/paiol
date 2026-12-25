import * as THREE from 'three';
import { DARK_WOOD, EARTH, FLOWER, FRESH, LEAF, LIME, OLD_WOOD, STONE, TIN, WOOD } from './colors';
import { around, berry, blade, blossom, bush, dice, disc, hand, pot, ring, solid, stones, TAU, twigs, v, wheel } from './shapes';
import type { Brush, Lobe, Part, Piece, Sprout, Vec3 } from './types';

// ---- Shade and flower: the trees of the region, each in its month.

const spin = (crown: readonly Lobe[], seed: number): Lobe[] => crown.map(([x, y, z, r, f]) => {
  const a = seed * 2.1;
  return [x * Math.cos(a) - z * Math.sin(a), y + ((seed + 1) % 3) * 0.12, x * Math.sin(a) + z * Math.cos(a), r, f];
});

interface Crown { crown: readonly Lobe[]; bark: string; r: number; fork: Vec3; greens: readonly string[]; core: string; size: number; density: number }

function shade(p: Sprout, { crown, bark, r, fork, greens, core, size, density }: Crown, bare: boolean, seed: number): number {
  const high = Math.max(...crown.map(([, y, , cr, f]) => y + cr * f));
  p.limb([0, -0.3, 0], [fork[0] * 0.4, fork[1] * 0.5, fork[2] * 0.4], r, r * 0.72, 8, bark, high).limb([fork[0] * 0.4, fork[1] * 0.5, fork[2] * 0.4], fork, r * 0.72, r * 0.58, 8, bark, high);
  if (bare) { twigs(p, fork, crown, bark, seed, 6); return high; }
  for (const [x, y, z, cr, f] of crown) p.limb(fork, [x * 0.8, y - cr * f * 0.4, z * 0.8], r * 0.42, r * 0.18, 5, bark, high);
  p.core(crown, 1, core, 0.95, high, 0.82).leaves(crown, density, size, greens, Math.min(...crown.map(([, y, , cr, f]) => y - cr * f)), high);
  return high;
}

/** Flowers fallen in a carpet under the tree. */
const carpet = (colors: readonly string[], n: number, r: number): Part => ({ draw: (b) => {
  for (let i = 0; i < n; i++) {
    const d = Math.sqrt((i + 0.5) / n) * r;
    const a = i * 2.4 + b.rng() * 0.6;
    b.ball(0.075, colors[i % colors.length]!, Math.cos(a) * d, 0.025, Math.sin(a) * d, [1.3, 0.35, 1], 0, 0.06);
  }
} });

const IPE: readonly Lobe[] = [[0, 5.6, 0, 1.5, 0.8], [1.3, 4.8, 0.5, 1.25, 0.75], [-1.25, 4.9, 0.7, 1.25, 0.75], [-0.3, 4.7, -1.35, 1.25, 0.75], [0.5, 4.5, 1.35, 1.1, 0.75]];

const ipe: Piece = {
  name: 'Ipê', group: 'garden', kind: 'charm', width: 0.8, depth: 0.8, styles: ['Amarelo', 'Roxo', 'Branco'],
  // It loses its leaves to flower.
  year: { flowers: [7, 8, 9], bears: [], bare: [6] },
  parts: ({ season, style, seed }) => {
    const crown = spin(IPE, seed);
    const colors = [['#ffc91f', '#f7b915', '#ffd84a'], ['#c662b8', '#b14fa6', '#d98acb'], ['#fff6ee', '#f8e6e6', '#ffffff']][style]!;
    const flowering = season === 'flowers';
    return [{ grow: (p) => {
      const high = shade(p, { crown, bark: '#8b7663', r: 0.21, fork: [0.1, 2.9, 0], greens: ['#5f9440', '#73a84c', '#518538'], core: '#3b662c', size: 0.32, density: 70 }, flowering || season === 'bare', seed);
      if (!flowering) return;
      for (const [k, n] of [[0.98, 210], [0.68, 110]] as const) for (const [i, q] of around(crown, n, seed + n, k, -0.55).entries()) berry(p, 0.2, colors[(i + (k < 0.9 ? 1 : 0)) % 3]!, q, high, [1.2, 0.8, 1.2]);
    } }, ...(flowering ? [carpet(colors, 90, 2.6)] : [])];
  },
};

const gloryTree: Piece = {
  name: 'Quaresmeira', group: 'garden', kind: 'charm', width: 0.7, depth: 0.7, styles: ['Roxa', 'Rosa'],
  year: { flowers: [2, 3, 4, 8], bears: [] },
  parts: ({ season, style, seed }) => {
    const crown = spin([[0, 4.1, 0, 1.5, 0.85], [1.2, 3.4, 0.4, 1.2, 0.85], [-1.1, 3.5, 0.6, 1.2, 0.85], [-0.2, 3.4, -1.15, 1.2, 0.85]], seed);
    const colors = [['#8a3fa8', '#a458bd', '#7a3297'], ['#e26aa8', '#ee8fbf', '#d25496']][style]!;
    return [{ grow: (p) => {
      const high = shade(p, { crown, bark: '#8f7a66', r: 0.17, fork: [0.05, 1.9, 0], greens: ['#4a8238', '#5b9443', '#3f7430'], core: '#2f5a28', size: 0.27, density: 105 }, false, seed);
      if (season === 'flowers') for (const [i, q] of around(crown, 125, seed, 1.04, -0.35).entries()) blossom(p, q, 0.31, colors[i % 3]!, '#f3e6c0', 5, high);
    } }, ...(season === 'flowers' ? [carpet(colors, 34, 1.9)] : [])];
  },
};

const silkFloss: Piece = {
  name: 'Paineira', group: 'garden', kind: 'charm', width: 1.4, depth: 1.4,
  // Pink in autumn; in the dry months the pods open and the white floss that fills pillows comes out.
  year: { flowers: [3, 4, 5], bears: [8, 9], bare: [6, 7] },
  parts: ({ season, seed }) => {
    const crown = spin([[0, 7.4, 0, 1.9, 0.72], [2.1, 6.5, 0.6, 1.7, 0.7], [-2, 6.6, 1, 1.7, 0.7], [-0.7, 6.5, -2, 1.7, 0.7], [0.9, 6.2, 2, 1.55, 0.7]], seed);
    const bark = '#8f9a72';
    return [{ grow: (p) => {
      // The belly of the trunk, with its thorns.
      const line = [[0.62, -0.3], [0.68, 0.5], [0.74, 1.2], [0.64, 2.1], [0.42, 3.1], [0.3, 4.4]] as const;
      for (let i = 0; i < line.length - 1; i++) p.limb([0, line[i]![1], 0], [0, line[i + 1]![1], 0], line[i]![0], line[i + 1]![0], 10, bark, 9);
      for (let i = 0; i < 7; i++) p.limb([Math.cos(i * 0.9) * 1, -0.12, Math.sin(i * 0.9) * 1], [Math.cos(i * 0.9) * 0.45, 0.5, Math.sin(i * 0.9) * 0.45], 0.1, 0.22, 5, '#7f8a64', 9);
      for (let i = 0; i < 74; i++) {
        const y = 0.35 + (i / 74) * 3.6;
        const a = i * 2.4;
        const k = line.findIndex((l) => l[1] > y);
        const [[r0, y0], [r1, y1]] = [line[k - 1]!, line[k]!];
        const r = r0 + ((r1 - r0) * (y - y0)) / (y1 - y0);
        solid(p, new THREE.ConeGeometry(0.045, 0.13, 4).rotateX(Math.PI / 2).translate(0, 0, r + 0.045).rotateY(a).translate(0, y, 0), '#5f6a48', 9);
      }
      const high = shade(p, { crown, bark, r: 0.3, fork: [0, 4.4, 0], greens: ['#6fa048', '#82b354', '#5e8f3e'], core: '#456f30', size: 0.36, density: season === 'flowers' ? 24 : 55 }, season === 'fruit' || season === 'bare', seed);
      if (season === 'flowers') for (const [i, q] of around(crown, 270, seed, 1.02, -0.45).entries()) (i % 3 ? berry(p, 0.21, ['#ee86ab', '#f5a9c3', '#e26a98'][i % 3]!, q, high, [1.2, 0.8, 1.2]) : blossom(p, q, 0.34, '#f29ab9', '#fdf0d0', 5, high));
      if (season === 'fruit') for (const [i, [x, y, z]] of around(crown, 46, seed, 0.96, -0.6).entries()) {
        if (i % 4 === 0) { berry(p, 0.14, '#7b5a3c', [x, y, z], high, [0.85, 1.6, 0.85], 1); continue; }
        for (const [dx, dy, s] of [[0, 0, 1], [0.13, -0.1, 0.75], [-0.1, -0.16, 0.7]] as const) berry(p, 0.21 * s, '#fdfbf4', [x + dx, y + dy, z], high, [1, 0.95, 1], 1);
      }
    } }, ...(season === 'flowers' ? [carpet(['#f5a9c3', '#ee86ab'], 80, 3.3)] : []), ...(season === 'fruit' ? [{ draw: (b: Brush): void => {
      for (let i = 0; i < 30; i++) b.ball(0.07 + b.rng() * 0.08, '#fdfbf4', Math.cos(i * 2.4) * (1 + i * 0.075), 0.05, Math.sin(i * 2.4) * (1 + i * 0.075), [1.3, 0.6, 1.1], 0, 0.02);
      // Two pillows being filled.
      b.ball(0.32, '#f3ead6', 1.35, 0.13, 1, [1.3, 0.42, 0.85], 1, 0.02).ball(0.3, '#e9d3c4', 1.42, 0.34, 1.02, [1.25, 0.4, 0.85], 1, 0.02);
    } }] : [])];
  },
};

const flamboyant: Piece = {
  name: 'Flamboyant', group: 'garden', kind: 'charm', width: 0.9, depth: 0.9,
  year: { flowers: [10, 11, 12, 1], bears: [], bare: [8] },
  parts: ({ season, seed }) => {
    const crown = spin([[0, 4.8, 0, 2.2, 0.4], [2.4, 4.4, 0.6, 1.7, 0.42], [-2.2, 4.5, 0.8, 1.8, 0.42], [-0.8, 4.4, -2.2, 1.7, 0.42], [1.3, 4.6, -1.8, 1.6, 0.42], [0.4, 4.3, 2.3, 1.7, 0.42]], seed);
    return [{ grow: (p) => {
      const high = shade(p, { crown, bark: '#94806a', r: 0.33, fork: [0.2, 1.9, 0.1], greens: ['#7fa03c', '#6f953a', '#8fae48'], core: '#4f7430', size: 0.32, density: 52 }, season === 'bare', seed);
      if (season === 'flowers') for (const [i, q] of around(crown, 330, seed, 1.03, 0.02).entries()) berry(p, 0.19, ['#e8432a', '#f2602f', '#d93528', '#f58a3a'][i % 4]!, q, high, [1.35, 0.7, 1.35]);
    } }, ...(season === 'flowers' ? [carpet(['#e8432a', '#f2602f'], 60, 3)] : [])];
  },
};

const macaw: Piece = {
  name: 'Palmeira', group: 'garden', kind: 'charm', width: 0.7, depth: 0.7, styles: ['Jerivá', 'Macaúba'],
  parts: ({ style, seed }) => [{ grow: (p) => {
    const h = (style ? 5.2 : 6.2) + seed * 0.5;
    const top: Vec3 = [0.18, h, 0.1];
    const bark = style ? '#8b7a62' : '#a99c86';
    p.limb([0, -0.3, 0], [0.05, h * 0.45, 0.03], style ? 0.19 : 0.17, style ? 0.23 : 0.15, 8, bark, 11).limb([0.05, h * 0.45, 0.03], top, style ? 0.23 : 0.15, 0.13, 8, bark, 11);
    for (let i = 1; i < 11; i++) p.limb([0.014 * i, (h * i) / 11.5, 0.008 * i], [0.014 * i, (h * i) / 11.5 + 0.05, 0.008 * i], style ? 0.235 : 0.178, style ? 0.235 : 0.178, 7, '#7d6d58', 11);
    if (style) for (let i = 0; i < 40; i++) solid(p, new THREE.ConeGeometry(0.018, 0.14, 3).rotateX(Math.PI / 2).translate(0, 0, 0.26).rotateY(i * 2.4).translate(0.05, 0.5 + i * 0.11, 0.03), '#4a3f35', 11);
    for (let i = 0; i < 17; i++) {
      const low = i % 3 === 0;
      blade(p, top, i * 2.4, 2.5, 0.42, low ? 0.9 : 1.9, low ? 2.5 : 2.4, ['#6fa040', '#83b34c', '#5f9139'][i % 3]!, 1, 11);
    }
    for (const a of [0.8, 3.6]) {
      p.limb(top, [top[0] + Math.cos(a) * 0.45, h - 0.35, Math.sin(a) * 0.45], 0.03, 0.02, 4, '#c9a24a', 11);
      for (let i = 0; i < 24; i++) berry(p, style ? 0.075 : 0.06, style ? '#a59a4a' : ['#f0a22e', '#e8bb3a'][i % 2]!, [top[0] + Math.cos(a) * 0.45 + Math.cos(i * 2.4) * 0.11, h - 0.35 - i * 0.026, Math.sin(a) * 0.45 + Math.sin(i * 2.4) * 0.11], 11);
    }
  } }],
};

const bamboo: Piece = {
  name: 'Bambuzal', group: 'garden', kind: 'charm', width: 2, depth: 1.6,
  parts: ({ seed }) => [{ grow: (p) => {
    const R = dice(seed + 60);
    for (let i = 0; i < 26; i++) {
      const a = i * 2.4;
      const d = Math.sqrt((i + 0.5) / 26);
      const [x, z] = [Math.cos(a) * d * 0.85, Math.sin(a) * d * 0.65];
      const h = 4.2 + R() * 1.7;
      const lean = 0.25 + d * 0.9;
      const at = (t: number): Vec3 => [x + Math.cos(a) * lean * t * t, h * t, z + Math.sin(a) * lean * t * t];
      const color = ['#a9b84a', '#8fa83e', '#c2bf5a', '#7f9c3a'][i % 4]!;
      for (let k = 0; k < 5; k++) p.limb(at(k / 5), at((k + 0.97) / 5), 0.055 - k * 0.007, 0.05 - k * 0.007, 5, color, 6);
      for (let k = 0; k < 6; k++) {
        const q = at(0.42 + k * 0.115);
        blade(p, q, a + k * 2.1, 0.62 + R() * 0.25, 0.07, 0.24, 0.55, ['#8fbb48', '#7dac40', '#a2c85a'][(i + k) % 3]!, 0, 3);
        blade(p, q, a + k * 2.1 + 0.7, 0.5, 0.06, 0.12, 0.5, '#86b244', 0, 3);
      }
    }
  } }, { draw: (b) => { for (let i = 0; i < 30; i++) b.box(0.24, 0.012, 0.045, ['#cdb976', '#b9a562'][i % 2]!, (b.rng() - 0.5) * 2.4, 0.012 + i * 0.0004, (b.rng() - 0.5) * 1.9); } }],
};

// ---- Flowers of the yard.

const edged = (r: number, long: number, n: number): ((b: Brush) => void) => (b) => {
  stones(b, r, n, 0.12, 0, 0, long);
  b.add(new THREE.CylinderGeometry(r * 0.95, r, 0.12, 16).scale(long, 1, 1).translate(0, 0.05, 0), EARTH, 0.05);
};

const roses: Piece = {
  name: 'Roseira', group: 'garden', kind: 'charm', width: 1.3, depth: 1.2, styles: ['Vermelha', 'Rosa', 'Branca', 'Amarela'],
  parts: ({ style, seed }) => {
    const [color, deep] = [['#d42a3a', '#a81c30'], ['#f08aae', '#dc6390'], ['#fff6ea', '#eddcc6'], ['#f8cf45', '#e6ac2c']][style]!;
    return [{ draw: edged(0.44, 1, 13) }, { grow: (p) => {
      const crown: Lobe[] = [[0, 0.68, 0, 0.42, 0.9], [0.24, 0.45, 0.16, 0.32, 0.9], [-0.22, 0.47, -0.16, 0.32, 0.9]];
      for (let i = 0; i < 5; i++) p.limb([0, 0, 0], [Math.cos(i * 1.26) * 0.25, 0.55, Math.sin(i * 1.26) * 0.25], 0.018, 0.012, 4, '#6b7a3c', 3);
      p.core(crown, 1, '#2f5a2c', 1, 3, 0.75).leaves(crown, 300, 0.13, ['#3f7d38', '#4f9043', '#356d30'], 0, 1);
      for (const [i, q] of around(crown, 26, seed, 1.08, -0.2).entries()) {
        // Petals in three turns.
        blossom(p, q, 0.115, color!, deep!, 6, 3);
        blossom(p, [q[0], q[1] + 0.035, q[2]], 0.075, i % 2 ? color! : deep!, deep!, 5, 3);
      }
    } }];
  },
};

const hydrangea: Piece = {
  name: 'Hortênsia', group: 'garden', kind: 'charm', width: 1.6, depth: 1.5, styles: ['Azul', 'Rosa', 'Lilás'],
  parts: ({ style, seed }) => {
    const colors = [['#5f8fe0', '#7fa8ec', '#4d78cc'], ['#ee8fb4', '#f6b0ca', '#dc7099'], ['#a58be0', '#bda8ec', '#8c70cc']][style]!;
    return [{ grow: (p) => {
      const crown: Lobe[] = [[0, 0.5, 0, 0.55, 0.85], [0.3, 0.36, 0.2, 0.36, 0.9], [-0.3, 0.38, -0.12, 0.36, 0.9]];
      p.core(crown, 1, '#2f6230', 1, 3, 0.78).leaves(crown, 190, 0.17, ['#4a8f3f', '#5da24a', '#3f8036'], 0, 1);
      for (const [i, [x, y, z]] of around(crown, 22, seed + 2, 1.05, -0.15).entries()) for (let k = 0; k < 11; k++) {
        const h = 1 - (k / 11) * 1.1;
        const r = Math.sqrt(Math.max(0, 1 - h * h)) * 0.13;
        berry(p, 0.055, colors[(i + k) % 3]!, [x + Math.cos(k * 2.4) * r, y + h * 0.11, z + Math.sin(k * 2.4) * r], 3, [1.1, 0.8, 1.1]);
      }
    } }];
  },
};

const bougainvillea: Piece = {
  name: 'Primavera', group: 'garden', kind: 'charm', width: 2.8, depth: 0.7, styles: ['Magenta', 'Laranja', 'Branca'],
  parts: ({ style, seed }) => {
    const colors = [['#d6308c', '#e858a6', '#b82478'], ['#ee7a35', '#f59a4e', '#dd5f2c'], ['#fdf4ec', '#f3dfe0', '#ffffff']][style]!;
    return [{ draw: (b) => {
      // An arch to walk under.
      for (const s of [-1, 1]) for (const z of [-0.24, 0.24]) b.beam([s * 1.15, -0.2, z], [s * 1.12, 2.2, z], 0.055, OLD_WOOD[1], 6);
      for (const z of [-0.24, 0.24]) for (let i = 0; i < 6; i++) b.beam([Math.cos(Math.PI * (1 - i / 6)) * 1.12, 2.15 + Math.sin(Math.PI * (i / 6)) * 0.62, z], [Math.cos(Math.PI * (1 - (i + 1) / 6)) * 1.12, 2.15 + Math.sin(Math.PI * ((i + 1) / 6)) * 0.62, z], 0.045, OLD_WOOD[0], 5);
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) b.beam([s * 1.14, 0.45 + i * 0.5, -0.3], [s * 1.14, 0.45 + i * 0.5, 0.3], 0.028, WOOD[i % 3]!, 4);
    } }, { grow: (p) => {
      const R = dice(seed + 11);
      const crown: Lobe[] = [];
      for (let i = 0; i <= 8; i++) { const a = Math.PI * (1 - i / 8); crown.push([Math.cos(a) * 1.14, 2.2 + Math.sin(a) * 0.62, 0, 0.33 + R() * 0.12, 0.85]); }
      crown.push([-1.18, 1.7, 0, 0.32, 1.2], [1.18, 1.75, 0, 0.32, 1.1], [-1.2, 1.1, 0.05, 0.22, 1.2]);
      for (const s of [-1, 1]) p.limb([s * 1.28, -0.1, 0], [s * 1.18, 2, 0], 0.06, 0.04, 5, '#7d6650', 5);
      p.leaves(crown, 90, 0.18, ['#4f9238', '#5fa03e'], 0.8, 3).core(crown, 0, '#3a6b2e', 0.95, 5, 0.75);
      for (const [i, q] of around(crown, 210, seed, 1.02, -0.6).entries()) berry(p, 0.105, colors[i % 3]!, q, 5, [1.3, 0.75, 1.15]);
    } }, carpet(colors.slice(0, 2), 26, 1.2)];
  },
};

const sunflowers: Piece = {
  name: 'Girassóis', group: 'garden', kind: 'charm', width: 2, depth: 1,
  parts: ({ seed }) => [{ grow: (p) => {
    const R = dice(seed + 9);
    for (let i = 0; i < 9; i++) {
      const [x, z] = [-0.72 + (i % 5) * 0.36 + (i > 4 ? 0.18 : 0), i > 4 ? 0.2 : -0.18];
      const h = 1.3 + R() * 0.55 - (i > 4 ? 0.25 : 0);
      p.limb([x, 0, z], [x, h, z + 0.03], 0.03, 0.022, 5, '#7fa544', 3);
      for (let k = 0; k < 6; k++) blade(p, [x, h * (0.2 + k * 0.12), z], k * 2.4 + i, 0.36, 0.13, 0.14, 0.26, ['#5f9a38', '#74ae3b'][k % 2]!, 0, 3);
      const c = v(x, h, z + 0.09);
      for (let k = 0; k < 14; k++) {
        const a = (k / 14) * TAU;
        const q = (r: number, t: number, d: number): THREE.Vector3 => v(c.x + Math.cos(t) * r, c.y + Math.sin(t) * r, c.z + d);
        p.triangle(q(0.1, a - 0.42, 0), q(0.1, a + 0.42, 0), q(0.26 + (k % 2) * 0.03, a, 0.05), v(0, 0.4, 1).normalize(), ['#f9c51f', '#f2b01a'][k % 2]!, 1, 0, (y) => (y / 3) ** 2);
      }
      solid(p, new THREE.CylinderGeometry(0.1, 0.09, 0.05, 11).rotateX(Math.PI / 2).translate(c.x, c.y, c.z + 0.01), '#6b4526', 3);
    }
  } }],
};

const lilies: Piece = {
  name: 'Canteiro alto', group: 'garden', kind: 'charm', width: 2.1, depth: 0.9, styles: ['Agapanto', 'Lírio', 'Margarida', 'Misturado'],
  parts: ({ style, seed }) => [{ draw: edged(0.36, 2.4, 22) }, { grow: (p) => {
    const R = dice(seed + 77);
    for (let i = 0; i < 17; i++) {
      const [x, z] = [-0.78 + (i / 16) * 1.56, (R() - 0.5) * 0.42];
      const kind = style === 3 ? i % 3 : style;
      for (let k = 0; k < 5; k++) blade(p, [x, 0.08, z], k * 2.4 + i, 0.3, 0.028, 0.42, 0.3, FRESH[k % 3]!, 0, 3);
      const h = 0.62 + R() * 0.25;
      p.limb([x, 0.05, z], [x, h, z], 0.014, 0.01, 4, '#6f9c35', 2);
      if (kind === 0) for (let k = 0; k < 12; k++) { const y = 1 - k / 7; const r = Math.sqrt(Math.max(0, 1 - y * y)) * 0.12; berry(p, 0.036, k % 2 ? '#6d83dc' : '#8f9eea', [x + Math.cos(k * 2.4) * r, h + y * 0.1, z + Math.sin(k * 2.4) * r], 2, [0.8, 1.4, 0.8]); }
      else if (kind === 1) { for (const a of [0.4, 2.5, 4.6]) blossom(p, [x + Math.cos(a) * 0.09, h + 0.02, z + Math.sin(a) * 0.09], 0.12, i % 2 ? '#fff6ea' : '#f2a03c', '#d9762a', 6, 2); }
      else for (const a of [0, 2.1, 4.2]) blossom(p, [x + Math.cos(a) * 0.12, h - 0.1 + a * 0.03, z + Math.sin(a) * 0.12], 0.085, '#fffaf0', '#f4c22f', 8, 2);
    }
  } }],
};

const swordPlants: Piece = {
  name: 'Espada-de-são-jorge', group: 'garden', kind: 'charm', width: 1.4, depth: 0.5,
  parts: ({ seed }) => [{ grow: (p) => {
    const R = dice(seed + 4);
    for (let i = 0; i < 38; i++) {
      const [x, z] = [-0.6 + (i % 10) * 0.133 + R() * 0.06, -0.15 + (i % 4) * 0.1];
      const h = 0.5 + R() * 0.42;
      const [dx, dz] = [(R() - 0.5) * 0.18, (R() - 0.5) * 0.14];
      const tip = v(x + dx, h, z + dz);
      for (const [w, d, color] of [[0.055, 0, '#d9d06a'], [0.036, 0.006, ['#4f8a4a', '#3f7a42'][i % 2]!]] as const) for (const s of [1, -1]) {
        const y = h * 0.6;
        const m = [x + dx * 0.6, z + dz * 0.6 + s * d] as const;
        p.triangle(v(x - w * 0.7, 0, z + s * d), v(x + w * 0.7, 0, z + s * d), v(m[0] - w, y, m[1]), v(0, 0.3, s), color, 0.92, 0, () => 0.02);
        p.triangle(v(x + w * 0.7, 0, z + s * d), v(m[0] + w, y, m[1]), v(m[0] - w, y, m[1]), v(0, 0.3, s), color, 1, 0, () => 0.02);
        p.triangle(v(m[0] - w, y, m[1]), v(m[0] + w, y, m[1]), tip.clone().add(v(0, 0, s * d)), v(0, 0.5, s), color, 1.05, 0, () => 0.03);
      }
    }
  } }],
};

/** Cans, pots and an old basin with plants, as beside every kitchen door. */
const tins: Piece = {
  name: 'Vasos e latas', group: 'garden', kind: 'charm', width: 1.9, depth: 1.1, styles: ['Flores', 'Folhagens', 'Temperos'],
  parts: ({ style, seed }) => {
    const spots = [[-0.6, -0.12, 0.17], [-0.2, -0.16, 0.2], [0.22, -0.14, 0.16], [0.6, -0.1, 0.19], [-0.42, 0.18, 0.13], [0.04, 0.2, 0.14], [0.44, 0.2, 0.12]] as const;
    return [{ draw: (b) => spots.forEach(([x, z, r], i) => {
      const color = ['#b0643f', TIN, '#3f6fb0', '#c07a50', '#d8a43a', '#b0643f', '#c8433a'][(i + seed) % 7]!;
      pot(b, x, 0, z, r, color, r * (i % 2 ? 1.9 : 1.5));
      if (color === TIN) for (const t of [0.35, 0.75]) ring(b, r * 0.93, 0.012, '#8b918f', x, r * 1.9 * t, z, 9);
    }) }, { grow: (p) => spots.forEach(([x, z, r], i) => {
      const y = r * (i % 2 ? 1.9 : 1.5) - 0.02;
      if (style === 0) {
        const crown = bush(p, x, y, z, r * 0.95, FRESH);
        for (const q of around(crown, 9, i + 5, 1.1, 0.1)) blossom(p, q, 0.062, FLOWER[(i * 2 + seed) % 6]!, '#f4e6a0', 5, 3);
      } else if (style === 1) {
        if (i % 3 === 0) for (let k = 0; k < 14; k++) blade(p, [x, y, z], k * 2.4, 0.42, 0.055, 0.24 + (k % 3) * 0.08, 0.5, ['#6fb03e', '#86c04c'][k % 2]!, 0.5, 5);
        else if (i % 3 === 1) for (let k = 0; k < 6; k++) { p.limb([x, y, z], [x + Math.cos(k * 2.4) * 0.16, y + 0.32 + k * 0.03, z + Math.sin(k * 2.4) * 0.16], 0.012, 0.01, 3, '#7ea84c', 3); blade(p, [x + Math.cos(k * 2.4) * 0.12, y + 0.36 + k * 0.03, z + Math.sin(k * 2.4) * 0.12], k * 2.4, 0.3, 0.13, 0.02, 0.2, ['#3f8f44', '#8fc46a'][k % 2]!, 0, 4); }
        else for (let k = 0; k < 16; k++) hand(p, [x + Math.cos(k * 2.4) * r * (k / 14), y + 0.2 - k * 0.012, z + Math.sin(k * 2.4) * r * (k / 14)], k * 2.4, 0.12, ['#8c3f5a', '#b45a78', '#5f9a38'][k % 3]!, 5, 0.2);
      } else if (i % 3 === 0) { p.limb([x, y, z], [x, y + 0.4, z], 0.012, 0.01, 3, '#6b7a3c', 3); const crown = bush(p, x, y + 0.1, z, 0.17, ['#4f9238', '#5fa03e']); for (const q of around(crown, 10, i, 1.1)) berry(p, 0.028, '#dc2f26', q, 3, [0.7, 1.7, 0.7]); }
      else if (i % 3 === 1) for (let k = 0; k < 20; k++) blade(p, [x, y, z], k * 2.4, 0.13, 0.009, 0.34, 0.08, '#6fa84a', 0, 2);
      else bush(p, x, y, z, r, ['#86b85a', '#9cc870', '#6fa84a']);
    }) }];
  },
};

const wheelPlanter: Piece = {
  name: 'Roda florida', group: 'garden', kind: 'charm', width: 1.9, depth: 1,
  parts: ({ seed }) => [{ draw: (b) => {
    b.at(0, 0, -0.12, 0, () => wheel(b, 0, 0.78, 0, 0.72, OLD_WOOD));
    b.beam([0.5, 0, -0.34], [0.2, 1.1, -0.14], 0.04, DARK_WOOD, 5);
  } }, { grow: (p) => {
    for (let i = 0; i < 7; i++) {
      const crown = bush(p, -0.72 + i * 0.24, 0, 0.14 + (i % 2) * 0.1, 0.17, LEAF);
      for (const q of around(crown, 9, i + 3, 1.1, 0)) blossom(p, q, 0.07, FLOWER[(i + seed) % 4]!, '#f4e6a0', 5, 3);
    }
    // One climbs the spokes.
    for (let i = 0; i < 24; i++) { const a = 0.4 + i * 0.13; const at: Vec3 = [Math.cos(a) * 0.72, 0.78 + Math.sin(a) * 0.72, -0.02]; hand(p, at, a, 0.13, FRESH[i % 3]!, 3, 0.4); if (i % 3 === 0) blossom(p, [at[0], at[1] + 0.03, 0.05], 0.075, '#e2476a', '#fff6e6', 5, 3); }
  } }],
};

const herbs: Piece = {
  name: 'Canteiro de chás', group: 'garden', kind: 'charm', width: 2.2, depth: 1.3,
  parts: () => [{ draw: (b) => {
    for (const z of [-0.58, 0.58]) b.beam([-1.05, 0.1, z], [1.05, 0.12, z], 0.09, OLD_WOOD[0], 6);
    for (const x of [-1.02, 1.02]) b.beam([x, 0.1, -0.58], [x, 0.11, 0.58], 0.09, OLD_WOOD[2], 6);
    b.box(2, 0.14, 1.1, EARTH, 0, 0.07, 0, 0.05);
    for (let i = 0; i < 4; i++) b.box(0.03, 0.3, 0.03, WOOD[0], -0.75 + i * 0.5, 0.27, 0.5).box(0.2, 0.1, 0.02, LIME, -0.75 + i * 0.5, 0.42, 0.515);
  } }, { grow: (p) => {
    for (let i = 0; i < 12; i++) {
      const [x, z] = [-0.75 + (i % 4) * 0.5, -0.36 + Math.floor(i / 4) * 0.33];
      const kind = i % 4;
      if (kind === 0) bush(p, x, 0.12, z, 0.16, ['#5fae4a', '#7cc45c']);
      else if (kind === 1) for (let k = 0; k < 18; k++) blade(p, [x, 0.12, z], k * 2.4, 0.38, 0.016, 0.52, 0.42, ['#a5bf5c', '#8fae4c'][k % 2]!, 0, 3);
      else if (kind === 2) { bush(p, x, 0.12, z, 0.15, ['#a3b88c', '#b9caa0', '#8ea47a'], 1, '#6f8560'); for (let k = 0; k < 6; k++) berry(p, 0.03, '#9a7fd0', [x + Math.cos(k) * 0.08, 0.42 + (k % 2) * 0.05, z + Math.sin(k) * 0.08], 2, [0.7, 2, 0.7]); }
      else { bush(p, x, 0.12, z, 0.14, ['#8cbf50', '#a2cf62']); for (let k = 0; k < 7; k++) blossom(p, [x + Math.cos(k * 2.4) * 0.12, 0.4, z + Math.sin(k * 2.4) * 0.12], 0.05, '#fffaf0', '#f4c22f', 6, 2); }
    }
  } }],
  spots: [{ x: 0, z: 1, turn: Math.PI, chore: 'reach' }],
};

const fern: Piece = {
  name: 'Samambaia no xaxim', group: 'garden', kind: 'charm', width: 0.9, depth: 0.9,
  parts: ({ seed }) => [{ draw: (b) => {
    b.beam([-0.4, 0, 0.23], [0, 1.7, 0], 0.035, DARK_WOOD, 5).beam([0.4, 0, 0.23], [0, 1.7, 0], 0.035, DARK_WOOD, 5).beam([0, 0, -0.45], [0, 1.7, 0], 0.035, DARK_WOOD, 5);
    for (let i = 0; i < 3; i++) b.beam([Math.cos(i * 2.1) * 0.15, 1.16, Math.sin(i * 2.1) * 0.15], [0, 1.62, 0], 0.008, '#8a7a5a', 3);
    b.add(new THREE.CylinderGeometry(0.18, 0.13, 0.24, 9).translate(0, 1.05, 0), '#5b4330', 0.14);
  } }, { grow: (p) => { for (let i = 0; i < 26; i++) blade(p, [0, 1.15, 0], i * 2.4 + seed, 0.62, 0.065, 0.2 + (i % 3) * 0.1, 0.85 + (i % 4) * 0.08, ['#74b23e', '#8cc650', '#5f9f36'][i % 3]!, 0.9, 7); } }],
};

const flowerRing: Piece = {
  name: 'Canteiro redondo', group: 'garden', kind: 'charm', width: 2.4, depth: 2.4,
  parts: ({ seed }) => [{ draw: (b) => {
    edged(1.1, 1, 26)(b);
    disc(b, 0.26, 0.5, STONE[2], 0, 0.3, 0, 9);
    pot(b, 0, 0.5, 0, 0.32, STONE[0], 0.34);
  } }, { grow: (p) => {
    for (const [count, r, k] of [[16, 0.88, 0], [10, 0.56, 1]] as const) for (let i = 0; i < count; i++) {
      const a = (i / count) * TAU;
      const crown = bush(p, Math.cos(a) * r, 0.08, Math.sin(a) * r, 0.15, LEAF);
      for (const q of around(crown, 6, i, 1.12, 0.2)) blossom(p, q, 0.07, FLOWER[(k * 3 + seed + (k ? i % 2 : 0)) % 6]!, '#f4e6a0', 5, 3);
    }
    const crown = bush(p, 0, 0.8, 0, 0.3, FRESH);
    for (const q of around(crown, 16, 3, 1.1, -0.2)) blossom(p, q, 0.085, FLOWER[(seed + 1) % 6]!, '#f4e6a0', 5, 3);
  } }],
};

export const GARDEN = {
  ipe, 'glory-tree': gloryTree, 'silk-floss': silkFloss, flamboyant, palm: macaw, bamboo,
  roses, hydrangea, bougainvillea, sunflowers, 'tall-flowers': lilies, 'flower-ring': flowerRing, 'sword-plants': swordPlants, 'flower-tins': tins, 'wheel-planter': wheelPlanter, 'herb-bed': herbs, fern,
} as const satisfies Record<string, Piece>;
