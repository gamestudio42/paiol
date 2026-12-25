import * as THREE from 'three';
import { BLUE, BRASS, CLAY, CLOTH, COPPER, CORN, DARK_WOOD, FLAME, FLOWER, INSIDE, IRON, LINEN, OLD_WOOD, STEEL, STRAW, TIN, WOOD } from './colors';
import { preserve, basket, boards, disc, heap, jar, legs, pot, posy, ring, sack, table, TAU } from './shapes';
import type { Brush, Furnishing, Vec3 } from './types';

const MIRROR = '#c9e0e4';
const FRAME = '#8f5a35';

/** A lamp of kerosene: foot, glass and flame. Its flame is 0.24 above `y`. */
function lamp(b: Brush, x: number, y: number, z: number, s = 1): void {
  b.add(new THREE.LatheGeometry([[0.07, 0], [0.03, 0.04], [0.025, 0.08], [0.07, 0.12], [0.06, 0.17], [0.03, 0.18]].map(([r, h]) => new THREE.Vector2(r! * s, h! * s)), 9).translate(x, y, z), BRASS, 0.05);
  b.add(new THREE.LatheGeometry([[0.03, 0.18], [0.055, 0.24], [0.03, 0.32], [0.026, 0.4]].map(([r, h]) => new THREE.Vector2(r! * s, h! * s)), 8).translate(x, y, z), '#ffe9bd', 0.02);
}

function plate(b: Brush, x: number, y: number, z: number, r: number, color: string, rim: string): void {
  b.add(new THREE.CylinderGeometry(r, r, 0.02, 11).rotateX(Math.PI / 2 - 0.12).translate(x, y, z), color, 0.02).add(new THREE.TorusGeometry(r * 0.8, r * 0.07, 3, 11).rotateX(-0.12).translate(x, y, z + 0.012), rim, 0.02);
}

/** Someone's portrait: a frame, a pale paper and one or two busts. */
function portrait(b: Brush, x: number, y: number, z: number, w: number, h: number, people: readonly (readonly [string, string])[]): void {
  b.box(w + 0.07, h + 0.07, 0.03, DARK_WOOD, x, y, z).box(w, h, 0.03, '#ead9b4', x, y, z + 0.008, 0.02);
  people.forEach(([skin, coat], i) => {
    const px = x + (i - (people.length - 1) / 2) * w * 0.42;
    b.ball(w * 0.24, coat, px, y + h * 0.08 - w * 0.33, z + 0.025, [1, 1.05, 0.1], 1, 0.02).ball(w * 0.11, skin, px, y + h * 0.08, z + 0.03, [0.9, 1.15, 0.14], 1, 0.02).ball(w * 0.115, INSIDE, px, y + h * 0.15, z + 0.026, [1, 0.8, 0.12], 1, 0.02);
  });
}

// ---- Kitchen

const coffeeCorner: Furnishing = {
  name: 'Canto do café', room: 'kitchen', width: 0.95, depth: 0.5, layer: 'floor', backed: true,
  draw: (b) => {
    table(b, 0, 0, 0.9, 0.44, 0.8);
    // The cloth filter in its stand, dripping in the pot.
    for (const x of [-0.36, -0.08]) b.box(0.03, 0.42, 0.03, DARK_WOOD, x, 1.01, 0);
    b.box(0.34, 0.03, 0.12, WOOD[2], -0.22, 1.22, 0).box(0.34, 0.025, 0.2, WOOD[0], -0.22, 0.815, 0);
    ring(b, 0.085, 0.01, WOOD[1], -0.22, 1.24, 0.02, 10).add(new THREE.ConeGeometry(0.08, 0.22, 9).rotateX(Math.PI).translate(-0.22, 1.13, 0.02), '#7a5236');
    b.add(new THREE.CylinderGeometry(0.055, 0.075, 0.15, 9).translate(-0.22, 0.9, 0.02), '#5c7fa8').beam([-0.15, 0.9, 0.02], [-0.08, 0.97, 0.02], 0.012, '#5c7fa8');
    // A mill, cups and the tin of rapadura.
    b.box(0.17, 0.15, 0.17, WOOD[1], 0.12, 0.88, -0.05).ball(0.07, COPPER, 0.12, 0.98, -0.05, [1, 0.6, 1]).beam([0.12, 1.02, -0.05], [0.24, 1.05, -0.05], 0.009, IRON).ball(0.018, WOOD[2], 0.24, 1.07, -0.05, [1, 1, 1], 0);
    for (let i = 0; i < 3; i++) disc(b, 0.034, 0.06, [LINEN, '#5c7fa8', LINEN][i]!, 0.08 + i * 0.1, 0.835, 0.13, 8);
    for (let i = 0; i < 3; i++) b.box(0.1, 0.05, 0.07, '#a86022', 0.35, 0.83 + i * 0.052, -0.08);
    b.box(0.76, 0.03, 0.36, WOOD[0], 0, 0.24, 0); sack(b, -0.2, 0.25, 0, 0.5, '#5a3722'); jar(b, 0.2, 0.25, 0, 0.11);
  },
};

/** What shows through the glass: pumpkin, guava, fig, orange and milk; then chilies, goat peppers and cumari. */
const SWEET_AND_HOT = [
  [['#e8842a', '#f3a84e'], ['#b83246', '#cf4a58'], ['#6f8f3a', '#5a3a5c'], ['#f0a02c', '#f7c86a'], ['#c98a4e', '#e0ac74']],
  [['#c9d9a0', '#d9271f'], ['#d9e0a0', '#f7c62e'], ['#d6dca4', '#f07a24'], ['#cfd99a', '#e8402c'], ['#d9e0a0', '#f2a02c']],
] as const;
const wallShelf: Furnishing = {
  name: 'Prateleira', room: 'kitchen', width: 1.2, depth: 0.28, layer: 'hung', backed: true, styles: ['Mantimentos', 'Louça', 'Conservas', 'Doces', 'Pimentas'],
  draw: (b, style) => {
    for (const y of [1.28, 1.66]) { b.box(1.16, 0.04, 0.24, WOOD[0], 0, y, 0); for (const x of [-0.45, 0.45]) b.beam([x, y - 0.16, -0.12], [x, y - 0.01, 0.07], 0.016, DARK_WOOD, 4); }
    // Paper lace along the edge.
    for (const y of [1.25, 1.63]) for (let i = 0; i < 12; i++) { const x = -0.53 + i * 0.0964; b.triangles([x - 0.048, y, 0.125, x, y - 0.06, 0.125, x + 0.048, y, 0.125], i % 2 ? LINEN : '#e8b4b0', 0.02); }
    for (let i = 0; i < 10; i++) {
      const [x, y] = [-0.44 + (i % 5) * 0.22, i < 5 ? 1.3 : 1.68];
      if (style === 0) disc(b, 0.078, 0.19 - (i % 3) * 0.025, ['#c8433a', TIN, '#e6b04a', '#3f7f5a', '#5c7fa8'][(i * 2) % 5]!, x, y + 0.09, 0, 10, 0.03).add(new THREE.CylinderGeometry(0.082, 0.082, 0.02, 10).translate(x, y + 0.19 - (i % 3) * 0.012, 0), TIN);
      if (style === 1) (i < 5 ? plate(b, x, y + 0.1, -0.04, 0.095, LINEN, i % 2 ? BLUE : '#c8433a') : disc(b, 0.05, 0.08, i % 2 ? '#8fb0d0' : LINEN, x, y + 0.04, 0.02, 9).add(new THREE.TorusGeometry(0.028, 0.008, 3, 7).translate(x + 0.055, y + 0.045, 0.02), LINEN));
      if (style === 2) disc(b, 0.07, 0.17, ['#d8642f', '#8fa53c', '#c22f2f', '#e8b23e', '#7d3350'][(i * 3) % 5]!, x, y + 0.085, 0, 9, 0.04).add(new THREE.CylinderGeometry(0.075, 0.09, 0.04, 9).translate(x, y + 0.19, 0), i % 2 ? '#f0e0c0' : '#d9685f');
      if (style > 2) { const [inside, bits] = SWEET_AND_HOT[style - 3]![i % 5]!; preserve(b, x, y, 0, 0.066, inside, ['#d8463b', '#f0c23b', '#1c8a7a', '#3f6fb0'][i % 4]!, bits); }
    }
  },
};

const braids: Furnishing = {
  name: 'Réstias', room: 'kitchen', width: 0.95, depth: 0.22, layer: 'hung', backed: true,
  draw: (b) => {
    b.beam([-0.46, 1.95, -0.02], [0.46, 1.95, -0.02], 0.022, DARK_WOOD);
    for (const x of [-0.42, 0.42]) b.box(0.05, 0.1, 0.1, DARK_WOOD, x, 1.96, -0.07);
    for (const [k, x] of [-0.34, -0.12, 0.1, 0.33].entries()) {
      b.beam([x, 1.95, 0], [x, 1.2 + (k % 2) * 0.12, 0], 0.016, STRAW[1], 4);
      for (let i = 0; i < 12; i++) {
        const y = 1.84 - i * 0.052;
        const s = i % 2 ? 1 : -1;
        if (k % 3 === 0) b.ball(0.042, i % 3 ? '#f4ecdc' : '#e6d5dc', x + s * 0.038, y, 0.03, [1, 1, 0.9], 0);
        else if (k === 1) b.ball(0.058, ['#c9803c', '#b86a34', '#a8485a'][i % 3]!, x + s * 0.045, y, 0.03, [1, 0.95, 0.9], 0);
        else b.add(new THREE.ConeGeometry(0.02, 0.13, 5).rotateX(Math.PI).rotateZ(s * 0.7).translate(x + s * 0.045, y, 0.03), ['#d8342b', '#b82a24', '#e8562b'][i % 3]!);
      }
    }
  },
};

const dryHerbs: Furnishing = {
  name: 'Ervas secando', room: 'kitchen', width: 1.1, depth: 0.24, layer: 'hung', backed: true,
  draw: (b) => {
    b.beam([-0.55, 1.95, 0], [0.55, 1.95, 0], 0.018, WOOD[1]);
    for (const x of [-0.5, 0.5]) b.beam([x, 1.95, 0.02], [x, 2, -0.11], 0.014, IRON);
    for (let k = 0; k < 6; k++) {
      const x = -0.44 + k * 0.176;
      b.beam([x, 1.95, 0], [x, 1.82, 0], 0.008, STRAW[2], 3).ball(0.024, STRAW[1], x, 1.82, 0, [1, 1, 1], 0);
      for (let i = 0; i < 9; i++) { const a = i * 2.4; const r = 0.03 + (i % 3) * 0.022; const end: Vec3 = [x + Math.cos(a) * r * 1.1, 1.5 + (i % 4) * 0.04, Math.sin(a) * r]; b.beam([x, 1.82, 0], end, 0.007, '#7c8a4a', 3).ball(0.028, [['#7f9a5a', '#6f8a4c'], ['#a88fd0', '#8f74bd'], ['#b8a85a', '#d9c26a']][k % 3]![i % 2]!, ...end, [0.9, 1.7, 0.9], 0); }
    }
  },
};

const doughTrough: Furnishing = {
  name: 'Masseira', room: 'kitchen', width: 1.1, depth: 0.6, layer: 'floor', backed: true,
  draw: (b) => {
    for (const x of [-0.4, 0.4]) b.beam([x, 0, 0.24], [x, 0.62, -0.14], 0.032, DARK_WOOD).beam([x, 0, -0.24], [x, 0.62, 0.14], 0.032, DARK_WOOD);
    const [top, foot, y0, y1] = [[0.52, 0.27], [0.42, 0.16], 0.58, 0.84] as const;
    const at = (sx: number, sz: number, up: boolean): Vec3 => (up ? [sx * top[0], y1, sz * top[1]] : [sx * foot[0], y0, sz * foot[1]]);
    for (const [a, c] of [[[-1, 1], [1, 1]], [[1, 1], [1, -1]], [[1, -1], [-1, -1]], [[-1, -1], [-1, 1]]] as const) b.triangles([...at(a[0], a[1], false), ...at(c[0], c[1], false), ...at(c[0], c[1], true), ...at(a[0], a[1], false), ...at(c[0], c[1], true), ...at(a[0], a[1], true)], WOOD[1], 0.06);
    b.box(0.84, 0.03, 0.32, WOOD[0], 0, y0, 0).box(0.9, 0.02, 0.42, '#f7efd8', 0, 0.74, 0, 0.03);
    for (const [x, z, r] of [[-0.2, 0, 0.17], [0.16, 0.02, 0.14]] as const) b.ball(r, '#f0dcae', x, 0.77, z, [1.2, 0.6, 0.9], 1, 0.03);
    b.add(new THREE.CylinderGeometry(0.032, 0.032, 0.42, 8).rotateZ(Math.PI / 2).rotateY(0.5).translate(0.28, 0.87, 0.02), WOOD[2]);
    for (const s of [-1, 1]) b.box(1.08, 0.03, 0.03, WOOD[2], 0, y1, s * 0.275).box(0.03, 0.03, 0.56, WOOD[2], s * 0.525, y1, 0);
  },
};

const churn: Furnishing = {
  name: 'Batedeira de manteiga', room: 'kitchen', width: 0.5, depth: 0.5, layer: 'floor', backed: true,
  draw: (b) => {
    b.add(new THREE.CylinderGeometry(0.13, 0.18, 0.68, 11).translate(0, 0.34, 0), WOOD[0], 0.08);
    for (const [y, r] of [[0.1, 0.18], [0.34, 0.163], [0.58, 0.145]] as const) disc(b, r, 0.035, IRON, 0, y, 0, 11);
    disc(b, 0.145, 0.04, WOOD[2], 0, 0.7, 0, 11); b.beam([0, 0.7, 0], [0, 1.15, 0], 0.017, WOOD[1]); b.ball(0.03, WOOD[1], 0, 1.16, 0, [1, 1, 1], 0);
    disc(b, 0.09, 0.05, WOOD[1], 0.16, 0.03, 0.16, 9); b.ball(0.07, '#f6dc7a', 0.16, 0.07, 0.16, [1, 0.6, 1]);
  },
};

const pantryBin: Furnishing = {
  name: 'Tulha', room: 'kitchen', width: 1.35, depth: 0.6, layer: 'floor', backed: true,
  draw: (b) => {
    b.box(1.3, 0.68, 0.54, WOOD[1], 0, 0.42, 0); for (let i = 0; i < 4; i++) b.box(1.31, 0.015, 0.55, DARK_WOOD, 0, 0.24 + i * 0.15, 0); for (const x of [-0.6, 0, 0.6]) b.box(0.08, 0.76, 0.57, DARK_WOOD, x, 0.4, 0);
    for (const [x, c] of [[-0.3, CORN[0]], [0.3, '#7d4030']] as const) { b.box(0.5, 0.02, 0.44, c, x, 0.765, 0, 0.1); heap(b, x, 0.74, 0, 0.17, 0.04, 16, [c, x < 0 ? CORN[2] : '#93503c'], [1.4, 0.8, 1]); }
    for (const x of [-0.3, 0.3]) b.add(new THREE.BoxGeometry(0.54, 0.03, 0.5).rotateX(-1.25).translate(x, 1.02, -0.2), WOOD[2]);
    disc(b, 0.06, 0.09, WOOD[2], -0.2, 0.86, 0.08, 8);
  },
};

const woodBox: Furnishing = {
  name: 'Caixa de lenha', room: 'kitchen', width: 0.8, depth: 0.5, layer: 'floor', backed: true,
  draw: (b) => {
    for (const s of [-1, 1]) b.box(0.74, 0.3, 0.035, WOOD[s > 0 ? 0 : 1]!, 0, 0.18, s * 0.21).box(0.035, 0.36, 0.42, DARK_WOOD, s * 0.36, 0.2, 0);
    for (let i = 0; i < 13; i++) b.add(new THREE.CylinderGeometry(0.052, 0.056, 0.6, 6).rotateZ(Math.PI / 2 + (b.rng() - 0.5) * 0.16).rotateY((b.rng() - 0.5) * 0.2).translate((b.rng() - 0.5) * 0.06, 0.14 + Math.floor(i / 4) * 0.095, -0.14 + (i % 4) * 0.095), OLD_WOOD[i % 3]!, 0.1);
  },
};

const stool: Furnishing = {
  name: 'Banquinho', room: 'kitchen', width: 0.42, depth: 0.42, layer: 'floor', styles: ['Madeira', 'Azul', 'Vermelho'],
  draw: (b, style) => {
    for (let i = 0; i < 3; i++) b.beam([Math.cos(i * 2.1) * 0.18, 0, Math.sin(i * 2.1) * 0.18], [Math.cos(i * 2.1) * 0.09, 0.42, Math.sin(i * 2.1) * 0.09], 0.022, DARK_WOOD);
    disc(b, 0.18, 0.05, [WOOD[2], '#3f7fbd', '#c8433a'][style]!, 0, 0.44, 0, 12);
  },
};

const smallTable: Furnishing = {
  name: 'Mesinha', room: 'kitchen', width: 0.9, depth: 0.9, layer: 'floor', styles: ['Frutas', 'Bolo', 'Costura'],
  draw: (b, style) => {
    disc(b, 0.43, 0.05, WOOD[2], 0, 0.74, 0, 14); b.post(0.05, 0.72, DARK_WOOD, 0, 0, 0, 7);
    for (let i = 0; i < 3; i++) b.beam([0, 0.2, 0], [Math.cos(i * 2.1) * 0.3, 0.02, Math.sin(i * 2.1) * 0.3], 0.032, DARK_WOOD);
    disc(b, 0.36, 0.012, [LINEN, '#e8b4b0', '#a9cfe0'][style]!, 0, 0.772, 0, 14, 0.02); for (let i = 0; i < 16; i++) b.ball(0.025, LINEN, Math.cos((i / 16) * TAU) * 0.36, 0.775, Math.sin((i / 16) * TAU) * 0.36, [1, 0.4, 1], 0);
    if (style === 0) { b.add(new THREE.CylinderGeometry(0.2, 0.11, 0.09, 11).translate(0, 0.83, 0), WOOD[1]); heap(b, 0, 0.87, 0, 0.13, 0.065, 9, ['#f0851c', '#e8d44e', '#d9583f', '#7fb83f']); for (let i = 0; i < 4; i++) b.add(new THREE.CapsuleGeometry(0.022, 0.13, 2, 5).rotateZ(1.2).rotateY(0.4 + i * 0.22).translate(0.05, 0.99, 0.04), '#f0cf3c'); }
    if (style === 1) { disc(b, 0.17, 0.02, LINEN, 0, 0.79, 0, 12); disc(b, 0.145, 0.1, '#c98a45', 0, 0.85, 0, 12); disc(b, 0.15, 0.025, '#fdf4e4', 0, 0.905, 0, 12); for (let i = 0; i < 6; i++) b.ball(0.022, '#c22f2f', Math.cos(i * 1.05) * 0.1, 0.93, Math.sin(i * 1.05) * 0.1, [1, 1, 1], 0); }
    if (style === 2) { basket(b, -0.1, 0.78, -0.05, 0.12); for (let i = 0; i < 5; i++) b.ball(0.05, CLOTH[i]!, -0.1 + Math.cos(i * 1.3) * 0.06, 0.93, -0.05 + Math.sin(i * 1.3) * 0.06, [1, 1, 1], 1); b.box(0.26, 0.02, 0.2, '#e8743b', 0.14, 0.785, 0.12).beam([0.1, 0.81, 0.1], [0.25, 0.81, 0.17], 0.006, STEEL, 3); }
  },
};

const broomCorner: Furnishing = {
  name: 'Vassouras', room: 'kitchen', width: 0.6, depth: 0.32, layer: 'floor', backed: true,
  draw: (b) => {
    for (const [x, lean, c] of [[-0.18, 0.05, STRAW[1]], [0.06, -0.04, '#8f9a4c']] as const) { b.beam([x, 0.36, 0.05], [x + lean, 1.45, -0.12], 0.016, WOOD[0]); b.add(new THREE.CylinderGeometry(0.035, 0.12, 0.4, 9).translate(x, 0.2, 0.06), c, 0.14); for (const y of [0.3, 0.35]) ring(b, 0.062 - (y - 0.3) * 0.2, 0.009, '#c8433a', x, y, 0.06, 9); }
    b.add(new THREE.CylinderGeometry(0.12, 0.09, 0.2, 10).translate(0.2, 0.1, 0.03), TIN, 0.05).add(new THREE.TorusGeometry(0.115, 0.008, 4, 9, Math.PI).translate(0.2, 0.2, 0.03), IRON); b.ball(0.08, '#d8cfc0', 0.2, 0.2, 0.03, [1, 0.5, 1], 0);
  },
};

const laundryBasket: Furnishing = {
  name: 'Cesto de roupa', room: 'kitchen', width: 0.6, depth: 0.6, layer: 'floor',
  draw: (b) => { basket(b, 0, 0, 0, 0.27); heap(b, 0, 0.26, 0, 0.2, 0.12, 8, [LINEN, '#a9cfe0', '#e8b4b0', LINEN], [1.3, 0.6, 1]); b.box(0.02, 0.2, 0.18, '#a9cfe0', 0.275, 0.2, 0.05); },
};

// ---- Parlour

const settee: Furnishing = {
  name: 'Marquesa', room: 'parlour', width: 1.75, depth: 0.65, layer: 'floor', backed: true, styles: ['Palhinha', 'Vermelha', 'Verde'],
  draw: (b, style) => {
    const seat = [STRAW[2], '#b8392e', '#3f7f5a'][style]!;
    for (const x of [-0.8, 0.8]) for (const z of [-0.24, 0.24]) b.beam([x, 0, z * 1.1], [x, 0.42, z], 0.032, DARK_WOOD, 6);
    b.box(1.68, 0.07, 0.56, DARK_WOOD, 0, 0.42, 0).box(1.56, 0.05, 0.48, seat, 0, 0.47, 0.01, 0.03);
    // The back curves in three medallions.
    b.box(1.68, 0.06, 0.05, DARK_WOOD, 0, 0.62, -0.26);
    for (const [x, h] of [[-0.54, 0.34], [0, 0.42], [0.54, 0.34]] as const) b.add(new THREE.CylinderGeometry(0.27, 0.27, 0.04, 14).rotateX(Math.PI / 2).scale(1, h / 0.5, 1).translate(x, 0.62 + h * 0.52, -0.26), DARK_WOOD).add(new THREE.CylinderGeometry(0.22, 0.22, 0.05, 14).rotateX(Math.PI / 2).scale(1, h / 0.52, 1).translate(x, 0.62 + h * 0.52, -0.255), seat, 0.03);
    for (const s of [-1, 1]) b.beam([s * 0.82, 0.68, -0.24], [s * 0.84, 0.66, 0.24], 0.032, DARK_WOOD).beam([s * 0.84, 0.66, 0.22], [s * 0.8, 0.44, 0.22], 0.026, DARK_WOOD).ball(0.045, DARK_WOOD, s * 0.84, 0.66, 0.26).beam([s * 0.82, 0.45, -0.25], [s * 0.82, 0.85, -0.27], 0.03, DARK_WOOD);
    if (style === 0) for (const x of [-0.5, 0.5]) b.add(new THREE.BoxGeometry(0.34, 0.3, 0.1).rotateX(-0.35).translate(x, 0.64, -0.13), x < 0 ? '#c8433a' : '#e6b04a');
  },
};

const armchair: Furnishing = {
  name: 'Poltrona', room: 'parlour', width: 0.75, depth: 0.75, layer: 'floor', styles: ['Verde', 'Vinho', 'Florida'],
  draw: (b, style) => {
    const cloth = ['#4d8968', '#8a3444', '#e6d2b0'][style]!;
    for (const x of [-0.26, 0.26]) for (const z of [-0.24, 0.26]) b.beam([x, 0, z], [x, 0.2, z], 0.03, DARK_WOOD);
    b.box(0.62, 0.2, 0.6, cloth, 0, 0.29, 0.02, 0.02).add(new THREE.BoxGeometry(0.62, 0.62, 0.14).rotateX(-0.16).translate(0, 0.7, -0.28), cloth, 0.02).add(new THREE.CylinderGeometry(0.31, 0.31, 0.14, 12, 1, false, Math.PI / 2, Math.PI).rotateX(Math.PI / 2).rotateX(-0.16).scale(1, 0.5, 1).translate(0, 1, -0.33), cloth, 0.02);
    b.box(0.46, 0.1, 0.5, cloth, 0, 0.43, 0.06, 0.05);
    for (const s of [-1, 1]) b.box(0.11, 0.24, 0.54, cloth, s * 0.29, 0.48, 0.03, 0.02).add(new THREE.CylinderGeometry(0.075, 0.075, 0.56, 9).rotateX(Math.PI / 2).translate(s * 0.29, 0.61, 0.03), cloth, 0.03);
    if (style === 2) for (let i = 0; i < 16; i++) b.ball(0.035, FLOWER[i % 4]!, -0.22 + (i % 4) * 0.145, 0.5 + Math.floor(i / 4) * 0.15, -0.135 - Math.floor(i / 4) * 0.028, [1, 1, 0.35], 0);
    b.box(0.34, 0.012, 0.14, LINEN, 0, 1.13, -0.34);
  },
};

const longBench: Furnishing = {
  name: 'Banco comprido', room: 'parlour', width: 1.8, depth: 0.45, layer: 'floor', backed: true,
  draw: (b) => { boards(b, 0, 0.46, 0.02, 1.76, 0.36, WOOD); for (const x of [-0.7, 0.7]) b.box(0.07, 0.42, 0.32, DARK_WOOD, x, 0.21, 0.02).box(0.06, 0.5, 0.05, DARK_WOOD, x, 0.68, -0.18); for (const y of [0.7, 0.88]) b.box(1.76, 0.11, 0.035, WOOD[1], 0, y, -0.17); b.box(0.36, 0.05, 0.32, '#3f6fb0', -0.5, 0.49, 0.02).box(0.36, 0.05, 0.32, '#c8433a', 0.45, 0.49, 0.02); },
};

const sideTable: Furnishing = {
  name: 'Mesa de canto', room: 'parlour', width: 0.55, depth: 0.5, layer: 'floor', backed: true, styles: ['Lampião', 'Flores', 'Livros'],
  draw: (b, style) => {
    legs(b, 0.46, 0.4, 0.68, DARK_WOOD, 0.04); b.box(0.52, 0.04, 0.46, WOOD[2], 0, 0.7, 0).box(0.44, 0.1, 0.38, WOOD[0], 0, 0.63, 0).ball(0.02, BRASS, 0, 0.63, 0.2, [1, 1, 1], 0).box(0.4, 0.025, 0.34, WOOD[1], 0, 0.2, 0);
    b.add(new THREE.CylinderGeometry(0.19, 0.19, 0.01, 10).translate(0, 0.725, 0), LINEN, 0.02);
    if (style === 0) lamp(b, 0, 0.73, 0);
    if (style === 1) { jar(b, 0, 0.73, 0, 0.075, '#5c7fa8', 1.2); posy(b, 0, 0.86, 0, 0.17, FLOWER[0]); }
    if (style === 2) { for (let i = 0; i < 4; i++) b.at(0, 0.75 + i * 0.04, 0, i * 0.25 - 0.3, () => b.box(0.22, 0.035, 0.16, ['#8a3444', '#35614c', '#2f5f98', '#a86022'][i]!, 0, 0, 0)); b.add(new THREE.TorusGeometry(0.03, 0.005, 3, 9).rotateX(Math.PI / 2).translate(-0.03, 0.9, 0), BRASS).add(new THREE.TorusGeometry(0.03, 0.005, 3, 9).rotateX(Math.PI / 2).translate(0.045, 0.9, 0), BRASS); }
  },
  lights: [[0, 0.98, 0]],
};

const wallClock: Furnishing = {
  name: 'Relógio de parede', room: 'parlour', width: 0.45, depth: 0.2, layer: 'hung', backed: true,
  draw: (b) => {
    b.box(0.32, 0.82, 0.14, FRAME, 0, 1.55, -0.02).box(0.4, 0.05, 0.18, DARK_WOOD, 0, 1.98, 0).box(0.4, 0.05, 0.18, DARK_WOOD, 0, 1.13, 0).triangles([-0.2, 2, 0.05, 0.2, 2, 0.05, 0, 2.14, 0.05], DARK_WOOD);
    b.add(new THREE.CylinderGeometry(0.125, 0.125, 0.02, 14).rotateX(Math.PI / 2).translate(0, 1.76, 0.055), '#fffaf0', 0).add(new THREE.TorusGeometry(0.125, 0.012, 4, 14).translate(0, 1.76, 0.065), BRASS);
    for (let i = 0; i < 12; i++) b.box(0.01, 0.018, 0.005, INSIDE, Math.sin((i / 12) * TAU) * 0.1, 1.76 + Math.cos((i / 12) * TAU) * 0.1, 0.068);
    b.beam([0, 1.76, 0.07], [0.045, 1.81, 0.07], 0.006, INSIDE, 3).beam([0, 1.76, 0.07], [-0.03, 1.85, 0.07], 0.005, INSIDE, 3);
    b.box(0.2, 0.36, 0.02, '#e9dcb8', 0, 1.38, 0.05, 0).beam([0, 1.55, 0.065], [0.02, 1.32, 0.065], 0.006, BRASS, 3).ball(0.035, BRASS, 0.02, 1.3, 0.065, [1, 1, 0.4]);
  },
};

const portraits: Furnishing = {
  name: 'Retratos da família', room: 'parlour', width: 1.15, depth: 0.12, layer: 'hung', backed: true,
  draw: (b) => {
    portrait(b, -0.34, 1.6, -0.02, 0.32, 0.42, [['#8a5a3a', '#3f4f6a']]); portrait(b, 0.04, 1.7, -0.02, 0.3, 0.24, [['#6f4529', '#8a3444'], ['#c08a62', '#4b4540']]);
    portrait(b, 0.42, 1.6, -0.02, 0.28, 0.38, [['#6f4529', '#5a3f6a']]); portrait(b, 0.04, 1.4, -0.02, 0.22, 0.2, [['#c08a62', '#d9c49a']]);
  },
};

const saints: Furnishing = {
  name: 'Quadro de santo', room: 'parlour', width: 0.6, depth: 0.2, layer: 'hung', backed: true, styles: ['Nossa Senhora', 'São João', 'São Benedito'],
  draw: (b, style) => {
    b.box(0.46, 0.58, 0.04, BRASS, 0, 1.65, -0.06).box(0.38, 0.5, 0.04, ['#a9cfe0', '#b5d6b0', '#f0dca8'][style]!, 0, 1.65, -0.045, 0.02);
    b.add(new THREE.TorusGeometry(0.075, 0.012, 4, 12).translate(0, 1.76, -0.015), BRASS);
    b.ball(0.13, ['#2f5fa8', '#a86b3a', '#4a3226'][style]!, 0, 1.55, -0.01, [0.85, 1.15, 0.2], 1, 0.03).ball(0.05, ['#c08a62', '#c08a62', '#4f3222'][style]!, 0, 1.75, 0, [0.9, 1.1, 0.4], 1);
    if (style === 1) b.ball(0.05, '#fffaf0', 0.08, 1.56, 0.02, [1.2, 0.8, 0.5]);
    if (style === 2) b.ball(0.035, '#e8b896', 0.05, 1.6, 0.025, [1, 1.2, 0.6]);
    b.box(0.4, 0.03, 0.14, WOOD[1], 0, 1.3, 0); for (const s of [-1, 1]) { disc(b, 0.016, 0.09, LINEN, s * 0.14, 1.36, 0.01, 6); b.ball(0.016, FLAME, s * 0.14, 1.42, 0.01, [1, 1.7, 1], 0, 0); } for (let i = 0; i < 5; i++) b.ball(0.022, FLOWER[i % 3]!, -0.06 + i * 0.03, 1.335, 0.03, [1, 1, 1], 0);
  },
  lights: [[0, 1.42, 0.05]],
};

const viola: Furnishing = {
  name: 'Viola na parede', room: 'parlour', width: 0.5, depth: 0.18, layer: 'hung', backed: true,
  draw: (b) => {
    b.at(0, 0, 0, 0, () => {
      for (const [y, r] of [[1.28, 0.17], [1.5, 0.125]] as const) b.add(new THREE.CylinderGeometry(r, r, 0.09, 14).rotateX(Math.PI / 2).translate(0, y, -0.02), '#a5602f', 0.04).add(new THREE.CylinderGeometry(r * 0.93, r * 0.93, 0.015, 14).rotateX(Math.PI / 2).translate(0, y, 0.03), '#e0a55c', 0.03);
      b.box(0.17, 0.2, 0.088, '#a5602f', 0, 1.4, -0.02).box(0.155, 0.2, 0.015, '#e0a55c', 0, 1.4, 0.03);
      b.add(new THREE.CylinderGeometry(0.048, 0.048, 0.02, 11).rotateX(Math.PI / 2).translate(0, 1.42, 0.032), INSIDE, 0).box(0.13, 0.025, 0.02, DARK_WOOD, 0, 1.21, 0.04).box(0.045, 0.42, 0.03, DARK_WOOD, 0, 1.76, 0.02).box(0.075, 0.14, 0.03, '#a5602f', 0, 2.03, 0.01);
      for (let i = 0; i < 5; i++) b.beam([-0.016 + i * 0.008, 1.21, 0.052], [-0.012 + i * 0.006, 2, 0.04], 0.002, LINEN, 3);
    });
    // Ribbons of a folia.
    for (let i = 0; i < 4; i++) b.box(0.022, 0.3 + (i % 2) * 0.08, 0.008, CLOTH[i]!, 0.05 + i * 0.018, 1.88 - (i % 2) * 0.04, 0.03 + i * 0.006);
  },
};

const hatRack: Furnishing = {
  name: 'Cabideiro', room: 'parlour', width: 1.05, depth: 0.28, layer: 'hung', backed: true,
  draw: (b) => {
    b.box(1, 0.13, 0.04, WOOD[1], 0, 1.75, -0.11); for (let i = 0; i < 5; i++) b.beam([-0.4 + i * 0.2, 1.75, -0.1], [-0.4 + i * 0.2, 1.79, 0.02], 0.015, DARK_WOOD);
    for (const [x, c, band] of [[-0.4, STRAW[1], '#c8433a'], [0.2, '#5a4636', INSIDE]] as const) { b.add(new THREE.CylinderGeometry(0.18, 0.18, 0.02, 12).rotateX(1.25).translate(x, 1.74, 0.03), c, 0.06).add(new THREE.CylinderGeometry(0.085, 0.1, 0.1, 10).rotateX(1.25).translate(x, 1.75, 0.08), c, 0.06).add(new THREE.CylinderGeometry(0.103, 0.103, 0.025, 10).rotateX(1.25).translate(x, 1.745, 0.045), band); }
    b.box(0.24, 0.62, 0.07, '#5f6f5a', -0.08, 1.42, -0.03).box(0.06, 0.5, 0.075, '#5f6f5a', -0.21, 1.42, -0.03); for (let i = 0; i < 3; i++) b.ball(0.012, BRASS, -0.08, 1.58 - i * 0.12, 0.01, [1, 1, 1], 0);
    b.box(0.16, 0.5, 0.025, '#c8433a', 0.41, 1.5, 0).box(0.16, 0.06, 0.03, '#f0c23b', 0.41, 1.32, 0).add(new THREE.TorusGeometry(0.1, 0.012, 4, 10).scale(0.7, 1.3, 1).translate(0.06, 1.5, 0.05), DARK_WOOD);
  },
};

const bookcase: Furnishing = {
  name: 'Estante', room: 'parlour', width: 1.05, depth: 0.4, layer: 'floor', backed: true, styles: ['Livros', 'Lembranças'],
  draw: (b, style) => {
    for (const s of [-1, 1]) b.box(0.05, 1.7, 0.34, FRAME, s * 0.48, 0.87, 0); b.box(0.96, 1.66, 0.03, DARK_WOOD, 0, 0.87, -0.16).box(1.06, 0.06, 0.4, DARK_WOOD, 0, 1.73, 0).box(1.04, 0.08, 0.38, DARK_WOOD, 0, 0.05, 0);
    const bound = ['#8a3444', '#35614c', '#2f5f98', '#a86022', '#5a3f6a', '#c9a24a'];
    for (let row = 0; row < 4; row++) {
      const y = 0.12 + row * 0.41; b.box(0.92, 0.03, 0.32, FRAME, 0, y, 0);
      if (style === 0 || row === 0) { let x = -0.43; for (let i = 0; x < 0.36; i++) { const w = 0.035 + b.rng() * 0.03; const h = 0.21 + b.rng() * 0.1; if ((i + row) % 9 === 7) { x += 0.06; continue; } b.box(w, h, 0.2, bound[Math.floor(b.rng() * 6)]!, x + w / 2, y + 0.015 + h / 2, 0.02).box(w * 1.02, 0.015, 0.202, '#e3cf9c', x + w / 2, y + h * 0.75, 0.02); x += w + 0.004; } }
      else if (row === 1) { jar(b, -0.28, y + 0.015, 0, 0.09, CLAY); b.box(0.2, 0.13, 0.15, WOOD[0], 0.02, y + 0.08, 0).box(0.21, 0.03, 0.16, DARK_WOOD, 0.02, y + 0.15, 0); disc(b, 0.09, 0.17, STRAW[1], 0.3, y + 0.1, 0, 9, 0.1); }
      else if (row === 2) { plate(b, -0.28, y + 0.15, -0.08, 0.13, LINEN, BLUE); b.ball(0.07, '#c9803c', 0, y + 0.07, 0, [1.4, 0.8, 0.8]).ball(0.04, '#c9803c', 0.1, y + 0.13, 0).beam([-0.1, y + 0.05, 0], [-0.15, y + 0.16, 0], 0.014, '#8f5a35'); pot(b, 0.28, y + 0.015, 0, 0.075); posy(b, 0.28, y + 0.12, 0, 0.1, FLOWER[1]); }
      else { b.box(0.2, 0.26, 0.03, DARK_WOOD, -0.26, y + 0.15, 0).box(0.15, 0.2, 0.03, '#ead9b4', -0.26, y + 0.15, 0.008).ball(0.035, '#8a5a3a', -0.26, y + 0.17, 0.025, [1, 1.2, 0.3]); lamp(b, 0.05, y + 0.015, 0, 0.8); b.ball(0.08, '#f3e3cf', 0.3, y + 0.07, 0, [1.2, 0.8, 0.9]); }
    }
  },
};

const writingDesk: Furnishing = {
  name: 'Escrivaninha', room: 'parlour', width: 1.15, depth: 0.65, layer: 'floor', backed: true,
  draw: (b) => {
    for (const s of [-1, 1]) { b.box(0.32, 0.66, 0.5, FRAME, s * 0.38, 0.36, 0); for (let i = 0; i < 3; i++) b.box(0.27, 0.17, 0.02, WOOD[0], s * 0.38, 0.17 + i * 0.2, 0.255).ball(0.018, BRASS, s * 0.38, 0.17 + i * 0.2, 0.275, [1, 1, 1], 0); }
    b.box(1.14, 0.05, 0.6, DARK_WOOD, 0, 0.72, 0).box(0.6, 0.008, 0.36, '#35614c', 0, 0.75, 0.05, 0.02).box(1.1, 0.24, 0.16, FRAME, 0, 0.86, -0.2);
    for (let i = 0; i < 6; i++) b.box(0.15, 0.18, 0.02, INSIDE, -0.45 + i * 0.18, 0.86, -0.12, 0).box(0.09, 0.12, 0.02, ['#fffaf0', '#f0dca8'][i % 2]!, -0.45 + i * 0.18, 0.83, -0.11);
    b.at(0.02, 0.76, 0.06, 0.12, () => { b.box(0.26, 0.008, 0.2, '#fffaf0', 0, 0, 0); for (let i = 0; i < 4; i++) b.box(0.18, 0.002, 0.008, '#5a6a8a', -0.01, 0.006, -0.06 + i * 0.035); });
    disc(b, 0.03, 0.05, '#2f3f6a', 0.26, 0.78, -0.02, 8); b.beam([0.26, 0.8, -0.02], [0.34, 1.0, -0.06], 0.006, LINEN, 3).ball(0.03, LINEN, 0.33, 0.96, -0.055, [0.6, 1.8, 0.3], 0); lamp(b, -0.4, 0.98, -0.2, 0.9);
  },
  lights: [[-0.4, 1.2, -0.15]],
};

const loom: Furnishing = {
  name: 'Tear', room: 'parlour', width: 1.5, depth: 1.25, layer: 'floor', styles: ['Vermelho', 'Azul'],
  draw: (b, style) => {
    for (const x of [-0.68, 0.68]) { for (const z of [-0.52, 0.52]) b.box(0.09, z < 0 ? 1.65 : 0.95, 0.09, DARK_WOOD, x, z < 0 ? 0.82 : 0.47, z); b.box(0.07, 0.09, 1.1, WOOD[1], x, 0.32, 0).box(0.07, 0.09, 1.1, WOOD[1], x, 0.86, 0).beam([x, 1.6, -0.5], [x, 1.6, 0.1], 0.035, WOOD[1]); }
    for (const [y, z] of [[0.86, 0.5], [0.86, -0.5], [1.6, -0.5], [0.35, 0.5]] as const) b.add(new THREE.CylinderGeometry(0.05, 0.05, 1.36, 8).rotateZ(Math.PI / 2).translate(0, y, z), WOOD[2]);
    const colors = style ? ['#3f6fb0', '#f6efe0', '#a9cfe0', '#2f5f98'] : ['#c8433a', '#f6efe0', '#f0c23b', '#8a3444'];
    for (let i = 0; i < 9; i++) b.box(1.06, 0.015, 0.058, colors[i % 4]!, 0, 0.91, 0.48 - i * 0.055, 0.03);
    for (let i = 0; i < 6; i++) b.box(1.06, 0.075, 0.012, colors[(i + 1) % 4]!, 0, 0.86 - i * 0.075, 0.56, 0.03);
    for (let i = 0; i < 26; i++) b.beam([-0.52 + i * 0.0416, 0.91, 0.0], [-0.52 + i * 0.0416, 0.9, -0.5], 0.0045, LINEN, 3);
    for (const z of [-0.08, -0.2]) { b.box(1.2, 0.03, 0.03, WOOD[2], 0, 1.12, z).box(1.2, 0.03, 0.03, WOOD[2], 0, 0.76, z).beam([0, 1.13, z], [0, 1.58, z], 0.008, STRAW[1], 3); }
    b.box(1.2, 0.18, 0.03, WOOD[0], 0, 0.95, 0.03).box(0.24, 0.035, 0.06, WOOD[2], 0.15, 0.94, 0.12);
    for (const x of [-0.12, 0.12]) b.box(0.1, 0.025, 0.55, WOOD[1], x, 0.1, 0.15);
    basket(b, -0.45, 0, 0.0, 0.14); for (let i = 0; i < 4; i++) b.ball(0.065, colors[i]!, -0.45 + Math.cos(i * 1.6) * 0.07, 0.18, Math.sin(i * 1.6) * 0.07);
  },
};

const spinningWheel: Furnishing = {
  name: 'Roda de fiar', room: 'parlour', width: 0.95, depth: 0.5, layer: 'floor',
  draw: (b) => {
    b.beam([-0.4, 0.36, 0], [0.4, 0.5, 0], 0.045, WOOD[1]); for (const [x, z] of [[-0.34, 0.16], [-0.34, -0.16], [0.36, 0]] as const) b.beam([x * 0.8, 0.42, z * 0.3], [x * 1.1, 0, z], 0.022, DARK_WOOD);
    b.at(0.16, 0.86, 0, 0, () => { b.add(new THREE.TorusGeometry(0.29, 0.024, 5, 16), WOOD[0]); for (let i = 0; i < 5; i++) b.add(new THREE.BoxGeometry(0.56, 0.022, 0.018).rotateZ((i * Math.PI) / 5), WOOD[2]); b.add(new THREE.CylinderGeometry(0.04, 0.04, 0.12, 8).rotateX(Math.PI / 2), DARK_WOOD); });
    for (const z of [-0.07, 0.07]) b.beam([0.16, 0.45, z], [0.16, 0.88, z], 0.02, DARK_WOOD);
    b.beam([-0.34, 0.4, 0], [-0.34, 1.02, 0], 0.016, DARK_WOOD).ball(0.1, '#fdf6e8', -0.34, 1.08, 0, [0.8, 1.3, 0.8], 1, 0.03).add(new THREE.CylinderGeometry(0.03, 0.03, 0.12, 8).rotateX(Math.PI / 2).translate(-0.2, 0.68, 0), LINEN).beam([-0.2, 0.68, 0], [0.1, 1.14, 0], 0.004, LINEN, 3);
    basket(b, 0.12, 0, 0.14, 0.11); heap(b, 0.12, 0.11, 0.14, 0.07, 0.05, 5, ['#fdf6e8']);
  },
};

const rug: Furnishing = {
  name: 'Tapete de crochê', room: 'parlour', width: 1.4, depth: 1.4, layer: 'flat', styles: ['Colorido', 'Azul', 'Rosa'],
  draw: (b, style) => {
    const colors = [['#c8433a', '#f6efe0', '#e6b04a', '#3f7f5a', '#f6efe0', '#3f6fb0'], ['#3f6fb0', '#f6efe0', '#a9cfe0', '#f6efe0'], ['#d8648f', '#f6efe0', '#eab3a0', '#f6efe0']][style]!;
    for (let i = 0; i < 6; i++) disc(b, 0.63 - i * 0.105, 0.016 + i * 0.002, colors[i % colors.length]!, 0, 0.008 + i * 0.001, 0, 20, 0.03);
    for (let i = 0; i < 20; i++) b.ball(0.055, colors[1]!, Math.cos((i / 20) * TAU) * 0.635, 0.008, Math.sin((i / 20) * TAU) * 0.635, [1, 0.2, 1], 0, 0.02);
  },
};

const hide: Furnishing = {
  name: 'Couro de boi', room: 'parlour', width: 1.9, depth: 1.4, layer: 'flat',
  draw: (b) => {
    const edge = [[0.9, 0.1], [0.72, 0.28], [0.8, 0.6], [0.6, 0.62], [0.42, 0.42], [-0.35, 0.44], [-0.6, 0.66], [-0.78, 0.56], [-0.66, 0.3], [-0.92, 0.06], [-0.66, -0.26], [-0.8, -0.58], [-0.58, -0.64], [-0.38, -0.42], [0.44, -0.44], [0.62, -0.64], [0.8, -0.56], [0.7, -0.26]] as const;
    const fan = (s: number, x: number, z: number, y: number, color: string, k: number): void => { edge.forEach((p, i) => { const q = edge[(i + k) % edge.length]!; if (i % k) return; b.triangles([x, y, z, x + q[0] * s, y, z + q[1] * s, x + p[0] * s, y, z + p[1] * s], color, 0.03); }); };
    fan(1, 0, 0, 0.012, '#f3e6d0', 1); fan(0.34, -0.2, 0.1, 0.018, '#8a5232', 2); fan(0.26, 0.42, -0.12, 0.018, '#8a5232', 2); fan(0.18, 0.2, 0.24, 0.018, '#8a5232', 3); fan(0.14, -0.55, -0.2, 0.018, '#8a5232', 2);
  },
};

const plantStand: Furnishing = {
  name: 'Vaso de sala', room: 'parlour', width: 0.6, depth: 0.6, layer: 'floor', styles: ['Samambaia', 'Flores', 'Antúrio'],
  draw: (b, style) => {
    for (let i = 0; i < 3; i++) b.beam([Math.cos(i * 2.1) * 0.17, 0, Math.sin(i * 2.1) * 0.17], [Math.cos(i * 2.1) * 0.11, 0.42, Math.sin(i * 2.1) * 0.11], 0.022, DARK_WOOD); disc(b, 0.19, 0.035, WOOD[1], 0, 0.43, 0, 11);
    // A big glazed pot, with two painted bands, that the leaves must not hide.
    const [glaze, band] = ([['#f6efe0', '#2f66ad'], ['#2f66ad', '#f6efe0'], ['#efb93c', '#c8433a']] as const)[style]!;
    const y = pot(b, 0, 0.445, 0, 0.18, glaze, 0.31);
    for (const [at, wide] of [[0.1, 0.016], [0.2, 0.03]] as const) b.add(new THREE.CylinderGeometry(0.129 + 0.174 * (at + wide / 2), 0.129 + 0.174 * (at - wide / 2), wide, 9, 1, true).translate(0, 0.445 + at, 0), band, 0.03);
    const leaf = (a: number, long: number, wide: number, rise: number, droop: number, color: string): void => { const q = (t: number, s: number): Vec3 => { const w = wide * Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.14)) * s; return [Math.cos(a) * long * t - Math.sin(a) * w, y + rise * t - droop * t * t, Math.sin(a) * long * t + Math.cos(a) * w]; }; for (let k = 0; k < 4; k++) { const [t0, t1] = [k / 4, (k + 1) / 4]; b.triangles([...q(t0, -1), ...q(t0, 1), ...q(t1, 1), ...q(t0, -1), ...q(t1, 1), ...q(t1, -1)], color, 0.08); } };
    if (style === 0) for (let i = 0; i < 18; i++) leaf(i * 2.4, 0.35 - (i % 3) * 0.05, 0.045, 0.34 + (i % 3) * 0.1, 0.42, ['#74b23e', '#5f9f36', '#8cc650'][i % 3]!);
    if (style === 1) posy(b, 0, y - 0.02, 0, 0.27, FLOWER[2]);
    if (style === 2) { for (let i = 0; i < 8; i++) leaf(i * 2.4, 0.3, 0.1, 0.34, 0.24, i % 2 ? '#2f7a3f' : '#3f8f4a'); for (let i = 0; i < 4; i++) { const a = i * 1.6 + 0.4; const at: Vec3 = [Math.cos(a) * 0.13, y + 0.4 + i * 0.03, Math.sin(a) * 0.13]; b.beam([0, y, 0], at, 0.008, '#5f8f3f', 3).ball(0.065, '#d8342b', ...at, [1, 0.25, 1.2]).beam(at, [at[0], at[1] + 0.09, at[2]], 0.01, '#f4d45a', 4); } }
  },
};

const toyHorse: Furnishing = {
  name: 'Cavalinho de pau', room: 'parlour', width: 0.45, depth: 0.95, layer: 'floor',
  draw: (b) => {
    for (const x of [-0.14, 0.14]) for (let i = 0; i < 6; i++) { const at = (k: number): Vec3 => { const t = k / 6 - 0.5; return [x, 0.025 + t * t * 0.42, t * 0.9]; }; b.beam(at(i), at(i + 1), 0.022, '#c8433a', 4); }
    for (const z of [-0.18, 0.2]) for (const s of [-1, 1]) b.beam([s * 0.14, 0.08, z * 1.25], [s * 0.07, 0.42, z], 0.024, WOOD[0]);
    b.add(new THREE.CapsuleGeometry(0.1, 0.34, 3, 8).rotateX(Math.PI / 2).translate(0, 0.47, 0.01), WOOD[2]).add(new THREE.CapsuleGeometry(0.055, 0.22, 3, 7).rotateX(0.5).translate(0, 0.65, 0.24), WOOD[2]).add(new THREE.CapsuleGeometry(0.05, 0.13, 3, 7).rotateX(1.9).translate(0, 0.78, 0.34), WOOD[2]);
    b.box(0.19, 0.03, 0.2, '#3f6fb0', 0, 0.57, -0.02).ball(0.012, INSIDE, 0.045, 0.8, 0.33, [1, 1, 1], 0).ball(0.012, INSIDE, -0.045, 0.8, 0.33, [1, 1, 1], 0).beam([-0.12, 0.72, 0.24], [0.12, 0.72, 0.24], 0.012, DARK_WOOD); for (let i = 0; i < 5; i++) b.box(0.025, 0.08, 0.06, STRAW[0], 0, 0.84 - i * 0.06, 0.22 - i * 0.032); b.beam([0, 0.52, -0.25], [0, 0.32, -0.36], 0.025, STRAW[0]);
  },
};

// ---- Bedroom

const canopyBed: Furnishing = {
  name: 'Cama com mosquiteiro', room: 'bedroom', width: 1.6, depth: 2.05, layer: 'floor', backed: true, styles: ['Azul', 'Rosa', 'Branca'],
  draw: (b, style) => {
    const [cover, stripe] = [['#5f8fc0', '#f6efe0'], ['#e8a0a8', '#fff6ea'], ['#f6efe0', '#c9b48a']][style]!;
    for (const x of [-0.72, 0.72]) for (const z of [-0.95, 0.95]) b.box(0.08, 0.62, 0.08, DARK_WOOD, x, 0.31, z).beam([x, 0.6, z], [x, 2.02, z], 0.026, DARK_WOOD, 6).ball(0.045, DARK_WOOD, x, 2.05, z);
    b.box(1.46, 0.13, 1.92, DARK_WOOD, 0, 0.32, 0).box(1.4, 0.55, 0.05, FRAME, 0, 0.82, -0.95).box(1.38, 0.2, 1.84, LINEN, 0, 0.46, 0, 0.02).box(1.44, 0.07, 1.3, cover!, 0, 0.575, 0.26, 0.02); for (const s of [-1, 1]) b.box(0.04, 0.28, 1.3, cover!, s * 0.715, 0.47, 0.26, 0.02); for (let i = 0; i < 4; i++) b.box(1.445, 0.075, 0.06, stripe!, 0, 0.576, -0.2 + i * 0.32, 0.02);
    for (const s of [-1, 1]) b.ball(0.24, LINEN, s * 0.34, 0.63, -0.68, [1.25, 0.42, 0.72], 1, 0.02);
    for (const z of [-0.95, 0.95]) b.beam([-0.72, 2, z], [0.72, 2, z], 0.02, DARK_WOOD); for (const x of [-0.72, 0.72]) b.beam([x, 2, -0.95], [x, 2, 0.95], 0.02, DARK_WOOD);
    // The net, tied to the posts so the bed can be seen.
    for (const x of [-0.72, 0.72]) for (const z of [-0.95, 0.95]) { b.add(new THREE.CylinderGeometry(0.12, 0.045, 0.7, 7, 1, true).translate(x, 1.68, z), '#fffdf6', 0.03).add(new THREE.CylinderGeometry(0.045, 0.1, 0.6, 7, 1, true).translate(x, 1.03, z), '#fffdf6', 0.03).add(new THREE.TorusGeometry(0.05, 0.014, 4, 8).rotateX(Math.PI / 2).translate(x, 1.33, z), cover!); }
    for (const x of [-0.72, 0.72]) for (let i = 0; i < 6; i++) b.ball(0.15, '#fffdf6', x, 1.98, -0.8 + i * 0.32, [0.3, 0.75, 1.4], 1, 0.02); for (const z of [-0.95, 0.95]) for (let i = 0; i < 5; i++) b.ball(0.15, '#fffdf6', -0.58 + i * 0.29, 1.98, z, [1.35, 0.75, 0.3], 1, 0.02);
  },
};

const ironBed: Furnishing = {
  name: 'Cama de ferro', room: 'bedroom', width: 1, depth: 1.95, layer: 'floor', backed: true, styles: ['Colcha verde', 'Colcha amarela', 'Colcha azul'],
  draw: (b, style) => {
    const cover = ['#6fae7a', '#efc44a', '#5f8fc0'][style]!; const iron = '#3a3634';
    for (const [z, h] of [[-0.9, 1.05], [0.9, 0.75]] as const) { for (const x of [-0.43, 0.43]) b.beam([x, 0, z], [x, h, z], 0.022, iron).ball(0.035, BRASS, x, h + 0.02, z); for (let i = 0; i < 6; i++) b.beam([-0.31 + i * 0.124, 0.4, z], [-0.31 + i * 0.124, h - 0.1 + Math.sin(((i + 0.5) / 6) * Math.PI) * 0.14, z], 0.011, iron, 4); for (let i = 0; i < 6; i++) { const at = (k: number): Vec3 => [-0.43 + (k / 6) * 0.86, h - 0.05 + Math.sin((k / 6) * Math.PI) * 0.15, z]; b.beam(at(i), at(i + 1), 0.018, iron, 5); } }
    b.box(0.86, 0.05, 1.8, iron, 0, 0.34, 0).box(0.84, 0.17, 1.74, LINEN, 0, 0.45, 0, 0.02).box(0.88, 0.06, 1.2, cover, 0, 0.55, 0.26, 0.02); for (const s of [-1, 1]) b.box(0.035, 0.22, 1.2, cover, s * 0.435, 0.47, 0.26, 0.02);
    for (let i = 0; i < 12; i++) b.ball(0.05, i % 2 ? LINEN : '#d8564a', -0.28 + (i % 3) * 0.28, 0.585, -0.2 + Math.floor(i / 3) * 0.3, [1, 0.2, 1], 0, 0.02); b.ball(0.24, LINEN, 0, 0.6, -0.65, [1.2, 0.4, 0.7], 1, 0.02);
  },
};

const wardrobe: Furnishing = {
  name: 'Guarda-roupa', room: 'bedroom', width: 1.25, depth: 0.6, layer: 'floor', backed: true, styles: ['Madeira', 'Azul', 'Creme'],
  draw: (b, style) => {
    const [body, panel] = [[FRAME, WOOD[0]], ['#5f8fb0', '#83aeca'], ['#ead7ae', '#f6ead0']][style]!;
    b.box(1.18, 1.8, 0.5, body!, 0, 1, 0).box(1.28, 0.08, 0.58, DARK_WOOD, 0, 1.93, 0).box(1.24, 0.12, 0.56, DARK_WOOD, 0, 0.12, 0); for (const x of [-0.54, 0.54]) for (const z of [-0.2, 0.2]) b.ball(0.05, DARK_WOOD, x, 0.04, z);
    b.add(new THREE.CylinderGeometry(0.42, 0.42, 0.05, 14, 1, false, Math.PI / 2, Math.PI).rotateX(Math.PI / 2).scale(1, 0.42, 1).translate(0, 1.96, 0.24), DARK_WOOD).ball(0.06, BRASS, 0, 2.04, 0.27, [1, 1, 0.4]);
    for (const s of [-1, 1]) { b.box(0.52, 1.36, 0.03, panel!, s * 0.28, 1.18, 0.26); if (s < 0) b.box(0.36, 0.86, 0.02, body!, -0.28, 1.36, 0.275).box(0.36, 0.26, 0.02, body!, -0.28, 0.7, 0.275); else b.box(0.38, 1.16, 0.02, MIRROR, 0.28, 1.2, 0.277, 0.01); b.ball(0.024, BRASS, s * 0.05, 1.12, 0.29, [1, 1, 1], 0); b.box(0.52, 0.2, 0.03, panel!, s * 0.28, 0.33, 0.26).ball(0.02, BRASS, s * 0.28, 0.33, 0.285, [1, 1, 1], 0); }
    b.at(-0.25, 2.05, -0.02, 0.2, () => b.box(0.5, 0.18, 0.32, '#8f5a35', 0, 0, 0).box(0.05, 0.19, 0.33, DARK_WOOD, -0.14, 0, 0).box(0.05, 0.19, 0.33, DARK_WOOD, 0.14, 0, 0));
  },
};

const dresser: Furnishing = {
  name: 'Cômoda', room: 'bedroom', width: 1.05, depth: 0.55, layer: 'floor', backed: true,
  draw: (b) => {
    b.box(1, 0.78, 0.46, FRAME, 0, 0.47, 0).box(1.06, 0.05, 0.52, DARK_WOOD, 0, 0.88, 0); for (const x of [-0.45, 0.45]) for (const z of [-0.18, 0.18]) b.box(0.06, 0.1, 0.06, DARK_WOOD, x, 0.05, z);
    for (let i = 0; i < 3; i++) { b.box(0.92, 0.21, 0.02, WOOD[i % 2]!, 0, 0.23 + i * 0.24, 0.235); for (const x of [-0.25, 0.25]) b.ball(0.024, BRASS, x, 0.23 + i * 0.24, 0.255, [1, 1, 1], 0); }
    for (const s of [-1, 1]) b.beam([s * 0.24, 0.9, -0.14], [s * 0.24, 1.28, -0.16], 0.016, DARK_WOOD); b.add(new THREE.CylinderGeometry(0.25, 0.25, 0.03, 16).rotateX(Math.PI / 2 - 0.1).scale(0.82, 1, 1).translate(0, 1.26, -0.15), DARK_WOOD).add(new THREE.CylinderGeometry(0.215, 0.215, 0.035, 16).rotateX(Math.PI / 2 - 0.1).scale(0.82, 1, 1).translate(0, 1.26, -0.145), MIRROR, 0.01);
    b.box(0.8, 0.008, 0.3, LINEN, 0, 0.91, 0.04, 0.02); b.box(0.16, 0.08, 0.11, '#8a3444', 0.32, 0.95, 0.05).ball(0.014, BRASS, 0.32, 0.96, 0.11, [1, 1, 1], 0); disc(b, 0.028, 0.08, '#a88fd0', -0.3, 0.95, 0.08, 8).ball(0.016, BRASS, -0.3, 1.0, 0.08, [1, 1, 1], 0); disc(b, 0.024, 0.06, '#e8a0a8', -0.22, 0.94, 0.12, 8); b.box(0.16, 0.012, 0.04, BRASS, 0.05, 0.92, 0.13);
  },
};

const nightstand: Furnishing = {
  name: 'Criado-mudo', room: 'bedroom', width: 0.5, depth: 0.45, layer: 'floor', backed: true, styles: ['Vela', 'Lampião', 'Moringa'],
  draw: (b, style) => {
    legs(b, 0.42, 0.36, 0.6, DARK_WOOD, 0.04); b.box(0.42, 0.24, 0.36, FRAME, 0, 0.46, 0).box(0.35, 0.16, 0.02, WOOD[0], 0, 0.47, 0.185).ball(0.018, BRASS, 0, 0.47, 0.205, [1, 1, 1], 0).box(0.47, 0.035, 0.42, WOOD[2], 0, 0.61, 0).box(0.26, 0.008, 0.43, LINEN, 0, 0.632, 0, 0.02);
    if (style === 0) { disc(b, 0.065, 0.015, BRASS, 0, 0.645, 0, 10); disc(b, 0.02, 0.13, LINEN, 0, 0.715, 0, 7); b.ball(0.02, FLAME, 0, 0.8, 0, [1, 1.8, 1], 0, 0); b.box(0.12, 0.03, 0.09, '#5a3f6a', 0.12, 0.65, 0.08); }
    if (style === 1) lamp(b, 0, 0.635, 0, 0.95);
    if (style === 2) { jar(b, -0.03, 0.635, -0.02, 0.08, CLAY, 1.3); disc(b, 0.034, 0.07, TIN, 0.13, 0.67, 0.08, 8); }
  },
  lights: [[0, 0.85, 0]],
};

const bathTub: Furnishing = {
  name: 'Banheira de lata', room: 'bedroom', width: 1.35, depth: 0.8, layer: 'floor',
  draw: (b) => {
    b.add(new THREE.CylinderGeometry(0.34, 0.27, 0.36, 16, 1, true).scale(1.75, 1, 1).translate(0, 0.21, 0), TIN, 0.05).add(new THREE.CylinderGeometry(0.27, 0.27, 0.02, 16).scale(1.75, 1, 1).translate(0, 0.04, 0), '#8b918f').add(new THREE.TorusGeometry(0.34, 0.022, 5, 16).rotateX(Math.PI / 2).scale(1.75, 1, 1).translate(0, 0.39, 0), '#c5cac8');
    b.add(new THREE.CylinderGeometry(0.32, 0.32, 0.02, 16).scale(1.75, 1, 1).translate(0, 0.31, 0), '#8fc0d4', 0.02); for (let i = 0; i < 14; i++) b.ball(0.05 + (i % 3) * 0.014, '#ffffff', Math.cos(i * 2.4) * 0.36 * Math.sqrt(i / 14) * 1.2, 0.335, Math.sin(i * 2.4) * 0.22 * Math.sqrt(i / 14), [1, 0.7, 1], 0, 0.02);
    for (const s of [-1, 1]) b.add(new THREE.TorusGeometry(0.06, 0.012, 4, 8).rotateY(Math.PI / 2).translate(s * 0.6, 0.35, 0), IRON); b.box(0.3, 0.02, 0.2, '#e8a0a8', 0.36, 0.42, 0.24).box(0.3, 0.2, 0.02, '#e8a0a8', 0.36, 0.32, 0.345); b.box(0.09, 0.04, 0.06, '#d9b26a', -0.35, 0.41, 0.24);
  },
};

const screen: Furnishing = {
  name: 'Biombo', room: 'bedroom', width: 1.5, depth: 0.5, layer: 'floor', styles: ['Florido', 'Listrado'],
  draw: (b, style) => {
    for (const [i, x] of [-0.47, 0, 0.47].entries()) b.at(x, 0, 0, (i % 2 ? -1 : 1) * 0.5, () => { b.box(0.5, 1.55, 0.02, style ? '#f0dca8' : '#f3e6d4', 0, 0.86, 0, 0.02); for (const s of [-1, 1]) b.box(0.04, 1.72, 0.045, DARK_WOOD, s * 0.25, 0.86, 0); for (const y of [0.1, 0.62, 1.66]) b.box(0.5, 0.045, 0.045, DARK_WOOD, 0, y, 0);
      if (style) { for (let k = 0; k < 5; k++) for (const z of [-0.012, 0.012]) b.box(0.04, 0.96, 0.006, '#3f7f5a', -0.18 + k * 0.09, 1.14, z); }
      else for (let k = 0; k < 7; k++) { const [px, py] = [Math.sin(k * 1.9 + i) * 0.13, 0.76 + k * 0.125]; for (const z of [-0.014, 0.014]) { b.ball(0.05, FLOWER[(k + i) % 3]!, px, py, z, [1, 1, 0.2], 0).ball(0.035, '#5f9a38', px + 0.06, py - 0.05, z, [1.4, 0.6, 0.2], 0); } } });
    b.box(0.3, 0.42, 0.05, '#e8a0a8', 0.1, 1.5, 0.02).box(0.3, 0.03, 0.1, '#e8a0a8', 0.1, 1.71, 0);
  },
};

const wallMirror: Furnishing = {
  name: 'Espelho', room: 'bedroom', width: 0.6, depth: 0.12, layer: 'hung', backed: true, styles: ['Oval', 'Quadrado'],
  draw: (b, style) => {
    if (style === 0) b.add(new THREE.CylinderGeometry(0.26, 0.26, 0.03, 18).rotateX(Math.PI / 2).scale(0.86, 1.25, 1).translate(0, 1.55, -0.03), BRASS, 0.04).add(new THREE.CylinderGeometry(0.215, 0.215, 0.035, 18).rotateX(Math.PI / 2).scale(0.86, 1.27, 1).translate(0, 1.55, -0.02), MIRROR, 0.01).ball(0.05, BRASS, 0, 1.89, -0.02, [1.6, 0.8, 0.5]);
    else { b.box(0.52, 0.68, 0.035, FRAME, 0, 1.55, -0.03).box(0.41, 0.57, 0.04, MIRROR, 0, 1.55, -0.02, 0.01); for (const x of [-0.235, 0.235]) for (const y of [1.235, 1.865]) b.ball(0.04, BRASS, x, y, -0.01, [1, 1, 0.5], 0); }
    // A lighter stroke, as if light fell on it.
    b.triangles([-0.13, 1.42, 0.002, -0.07, 1.42, 0.002, 0.11, 1.74, 0.002, -0.13, 1.42, 0.002, 0.11, 1.74, 0.002, 0.05, 1.74, 0.002], '#eef7f8', 0);
  },
};

const curtain: Furnishing = {
  name: 'Cortina', room: 'bedroom', width: 1.5, depth: 0.2, layer: 'hung', backed: true, styles: ['Chita', 'Renda', 'Azul'],
  draw: (b, style) => {
    const cloth = ['#d8564a', '#fffaf0', '#6f9fc8'][style]!;
    b.beam([-0.74, 2.08, 0.02], [0.74, 2.08, 0.02], 0.02, DARK_WOOD); for (const s of [-1, 1]) b.ball(0.04, BRASS, s * 0.75, 2.08, 0.02);
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const x = s * (0.7 - i * 0.075); const pull = i * 0.052; b.beam([x, 2.06, 0.02 + (i % 2) * 0.03], [s * (0.7 - i * 0.075) + s * pull, 1.35, 0.02 + (i % 2) * 0.03], 0.042, cloth, 5).beam([x + s * pull, 1.35, 0.02 + (i % 2) * 0.03], [s * (0.72 - i * 0.06), 0.95, 0.02 + (i % 2) * 0.03], 0.04, cloth, 5); if (style === 0) for (let k = 0; k < 3; k++) b.ball(0.028, FLOWER[1 + ((i + k) % 3)]!, x + s * pull * (0.3 + k * 0.25), 1.85 - k * 0.2 - (i % 2) * 0.1, 0.09, [1, 1, 0.4], 0); }
    for (const s of [-1, 1]) b.box(0.26, 0.05, 0.12, style === 1 ? '#e8b4b0' : '#f0c23b', s * 0.65, 1.35, 0.04); for (let i = 0; i < 14; i++) b.box(0.1, 0.17 - (i % 2) * 0.03, 0.02, cloth, -0.65 + i * 0.1, 2.0, 0.06 + (i % 2) * 0.014, 0.05);
  },
};

const suitcases: Furnishing = {
  name: 'Malas de viagem', room: 'bedroom', width: 0.8, depth: 0.5, layer: 'floor', backed: true,
  draw: (b) => { for (const [y, w, h, d, c, t] of [[0.13, 0.74, 0.26, 0.44, '#8f5a35', 0], [0.35, 0.62, 0.18, 0.38, '#6f7a4c', 0.08], [0.51, 0.46, 0.14, 0.3, '#b8854a', -0.12]] as const) b.at(0, y, 0, t, () => { b.box(w, h, d, c, 0, 0, 0); for (const x of [-0.3, 0.3]) b.box(0.045, h + 0.012, d + 0.012, DARK_WOOD, x * w, 0, 0).box(0.05, 0.05, 0.02, BRASS, x * w, 0.02, d / 2 + 0.01); b.add(new THREE.TorusGeometry(0.05, 0.011, 4, 7, Math.PI).translate(0, 0, d / 2 + 0.01), DARK_WOOD); }); b.box(0.12, 0.008, 0.08, '#f0dca8', 0.15, 0.585, 0.05); },
};

const quiltStand: Furnishing = {
  name: 'Colchas dobradas', room: 'bedroom', width: 0.8, depth: 0.45, layer: 'floor', backed: true,
  draw: (b) => { boards(b, 0, 0.36, 0, 0.74, 0.38, WOOD); legs(b, 0.7, 0.34, 0.32, DARK_WOOD, 0.05); for (const [i, c] of ['#5f8fc0', LINEN, '#d8564a', '#efc44a'].entries()) { b.box(0.6 - i * 0.03, 0.075, 0.33, c, (i % 2) * 0.02, 0.4 + i * 0.08, 0, 0.03).add(new THREE.CylinderGeometry(0.0375, 0.0375, 0.6 - i * 0.03, 7).rotateZ(Math.PI / 2).translate((i % 2) * 0.02, 0.4 + i * 0.08, 0.165), c, 0.03); } for (let i = 0; i < 5; i++) b.box(0.1, 0.012, 0.1, CLOTH[i]!, -0.21 + i * 0.11, 0.683, 0.03); },
};

export const FURNITURE = {
  'coffee-corner': coffeeCorner, 'wall-shelf': wallShelf, braids, 'dry-herbs': dryHerbs, 'dough-trough': doughTrough, churn, 'pantry-bin': pantryBin, 'wood-box': woodBox, stool, 'small-table': smallTable, 'broom-corner': broomCorner, 'laundry-basket': laundryBasket,
  settee, armchair, 'long-bench': longBench, 'side-table': sideTable, 'wall-clock': wallClock, portraits, 'saint-picture': saints, viola, 'hat-rack': hatRack, bookcase, 'writing-desk': writingDesk, loom, 'spinning-wheel': spinningWheel, 'crochet-rug': rug, hide, 'plant-stand': plantStand, 'toy-horse': toyHorse,
  'canopy-bed': canopyBed, 'iron-bed': ironBed, wardrobe, dresser, nightstand, 'bath-tub': bathTub, screen, 'wall-mirror': wallMirror, curtain, suitcases, 'folded-quilts': quiltStand,
} as const satisfies Record<string, Furnishing>;
