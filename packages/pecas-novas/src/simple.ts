import * as THREE from 'three';
import { CLAY, CLOTH, CORN, DARK_WOOD, FLAME, FLOWER, INSIDE, IRON, LINEN, OLD_WOOD, STRAW, TIN } from './colors';
import { basket, boards, disc, heap, jar, ring, sack, stones, TAU } from './shapes';
import type { Brush, Furnishing, Vec3 } from './types';

const POLE = ['#8a6a45', '#7b5c3a', '#977651'] as const;
const GOURD = ['#c99a55', '#b8863f', '#d8b06c'] as const;
const LEATHER = '#8f5a35';
const SACKING = '#d9c49a';

/** A stool or bench made of one split log on round legs. */
function slab(b: Brush, w: number, d: number, h: number, color: string = OLD_WOOD[2]): void {
  b.box(w, 0.055, d, color, 0, h, 0, 0.08).box(w * 0.96, 0.03, d * 0.7, OLD_WOOD[1], 0, h - 0.04, 0);
  for (const s of [-1, 1]) for (const k of [-1, 1]) b.beam([s * (w / 2 - 0.05), 0, k * d * 0.42], [s * (w / 2 - 0.13), h - 0.03, k * d * 0.24], 0.022, POLE[1], 5);
}

/** Half a gourd, open upwards. */
function bowl(b: Brush, x: number, y: number, z: number, r: number, color: string, inside: string = INSIDE): void {
  b.add(new THREE.SphereGeometry(r, 9, 4, 0, TAU, Math.PI / 2, Math.PI / 2).translate(x, y + r, z), color, 0.06);
  disc(b, r * 0.95, 0.012, inside, x, y + r * 0.92, z, 9, 0.05);
}

function mug(b: Brush, x: number, y: number, z: number, color: string, r = 0.038): void {
  disc(b, r, r * 2, color, x, y + r, z, 8, 0.03).add(new THREE.TorusGeometry(r * 0.6, r * 0.18, 3, 7).translate(x + r * 1.3, y + r, z), color);
}

/** A garment on a nail: shoulders, body and sleeves. */
function shirt(b: Brush, x: number, y: number, z: number, w: number, h: number, color: string, sleeve = h * 0.55): void {
  b.ball(0.014, IRON, x, y + 0.03, z - 0.02, [1, 1, 1], 0);
  for (let i = 0; i < 4; i++) b.beam([x + (i - 1.5) * w * 0.16, y, z], [x + (i - 1.5) * w * 0.29, y - h, z + (i % 2) * 0.02], w * 0.15, color, 5);
  for (const s of [-1, 1]) b.beam([x + s * w * 0.3, y - h * 0.08, z], [x + s * w * 0.55, y - sleeve, z], w * 0.1, color, 5);
}

/** The small oil lamp cut from a tin. Its flame is 0.2 above `y`. */
function tinLamp(b: Brush, x: number, y: number, z: number): void {
  b.add(new THREE.CylinderGeometry(0.035, 0.06, 0.1, 9).translate(x, y + 0.05, z), TIN, 0.05).beam([x, y + 0.1, z], [x, y + 0.15, z], 0.014, '#8b918f', 6).add(new THREE.TorusGeometry(0.032, 0.007, 4, 8).translate(x + 0.07, y + 0.05, z), TIN);
  b.ball(0.02, FLAME, x, y + 0.19, z, [1, 1.9, 1], 0, 0);
}

function pan(b: Brush, x: number, y: number, z: number, r: number, color: string = IRON): void {
  b.add(new THREE.CylinderGeometry(r, r * 0.8, r, 10).translate(x, y + r / 2, z), color, 0.05);
  disc(b, r * 0.92, 0.012, '#7d4030', x, y + r * 0.96, z, 10);
  for (const s of [-1, 1]) b.add(new THREE.TorusGeometry(r * 0.2, r * 0.07, 3, 7).translate(x + s * r * 1.08, y + r * 0.72, z), color);
}

// ---- Kitchen

const groundFire: Furnishing = {
  name: 'Fogo de chão', room: 'kitchen', width: 0.95, depth: 0.95, layer: 'floor', simple: true,
  draw: (b) => {
    disc(b, 0.33, 0.025, '#5a514a', 0, 0.012, 0, 11, 0.1); stones(b, 0.38, 9, 0.095);
    for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.4; b.beam([Math.cos(a) * 0.36, 0.05, Math.sin(a) * 0.36], [Math.cos(a) * 0.04, 0.09, Math.sin(a) * 0.04], 0.035, i % 2 ? '#4a3a2c' : OLD_WOOD[1], 6); }
    for (let i = 0; i < 7; i++) b.add(new THREE.ConeGeometry(0.045, 0.16 + (i % 3) * 0.05, 5).translate(Math.cos(i * 2.4) * 0.09, 0.16, Math.sin(i * 2.4) * 0.09), i % 2 ? FLAME : '#ff7a2a', 0);
    // Three poles tied above, with the pot on a chain.
    for (let i = 0; i < 3; i++) b.beam([Math.cos(i * 2.094 + 0.5) * 0.43, 0, Math.sin(i * 2.094 + 0.5) * 0.43], [Math.cos(i * 2.094 + 0.5) * -0.03, 1.12, Math.sin(i * 2.094 + 0.5) * -0.03], 0.02, POLE[i]!, 5);
    ring(b, 0.045, 0.014, STRAW[1], 0, 1.04, 0, 8); b.beam([0, 1.04, 0], [0, 0.66, 0], 0.008, IRON, 4);
    b.add(new THREE.SphereGeometry(0.15, 10, 6, 0, TAU, Math.PI * 0.35, Math.PI * 0.65).translate(0, 0.46, 0), IRON, 0.05); disc(b, 0.13, 0.012, '#7d4030', 0, 0.52, 0, 10); b.add(new THREE.TorusGeometry(0.135, 0.009, 4, 9, Math.PI).translate(0, 0.53, 0), IRON);
  },
  lights: [[0, 0.35, 0.1]],
};

const crateShelf: Furnishing = {
  name: 'Prateleira de caixote', room: 'kitchen', width: 0.95, depth: 0.28, layer: 'hung', backed: true, simple: true,
  draw: (b) => {
    for (const [x, y] of [[-0.23, 1.52], [0.23, 1.36]] as const) {
      b.box(0.42, 0.36, 0.02, OLD_WOOD[1], x, y, -0.12); for (const s of [-1, 1]) b.box(0.44, 0.025, 0.24, OLD_WOOD[s > 0 ? 2 : 0]!, x, y + s * 0.18, 0, 0.08).box(0.025, 0.36, 0.24, OLD_WOOD[0], x + s * 0.21, y, 0, 0.08);
    }
    disc(b, 0.055, 0.14, '#c8433a', -0.34, 1.425, 0.01, 9).box(0.1, 0.06, 0.1, '#a86022', -0.2, 1.385, 0).box(0.1, 0.05, 0.09, '#b87434', -0.2, 1.44, 0); jar(b, -0.09, 1.353, 0, 0.042);
    mug(b, 0.12, 1.193, 0.02, TIN); mug(b, 0.23, 1.193, 0.02, '#5c7fa8'); jar(b, 0.35, 1.193, 0, 0.055, SACKING); bowl(b, 0.22, 1.553, 0, 0.075, GOURD[0]); disc(b, 0.05, 0.12, TIN, -0.28, 1.775, 0, 9); b.ball(0.055, '#c9803c', -0.14, 1.755, 0);
  },
};

const gourds: Furnishing = {
  name: 'Cuias e cabaças', room: 'kitchen', width: 0.9, depth: 0.26, layer: 'hung', backed: true, simple: true,
  draw: (b) => {
    b.beam([-0.43, 1.85, 0], [0.43, 1.82, 0], 0.02, POLE[0], 5); for (const x of [-0.38, 0.38]) b.beam([x, 1.84, 0], [x, 1.88, -0.13], 0.014, IRON, 4);
    for (const [i, x] of [-0.32, -0.1, 0.13, 0.33].entries()) {
      const y = 1.5 - (i % 2) * 0.09; b.beam([x, 1.83, 0], [x, y + 0.15, 0], 0.006, STRAW[2], 3);
      if (i % 2 === 0) b.ball(0.095, GOURD[i % 3]!, x, y, 0, [1, 1, 1], 1).ball(0.058, GOURD[i % 3]!, x, y + 0.13, 0, [1, 1.15, 1], 1).beam([x, y + 0.17, 0], [x + 0.02, y + 0.23, 0], 0.012, POLE[1], 4);
      else b.add(new THREE.SphereGeometry(0.105, 9, 4, 0, TAU, 0, Math.PI / 2).rotateX(Math.PI / 2).translate(x, y + 0.08, 0), GOURD[i % 3]!, 0.06);
    }
  },
};

const waterBench: Furnishing = {
  name: 'Banco de água', room: 'kitchen', width: 0.95, depth: 0.45, layer: 'floor', backed: true, simple: true,
  draw: (b) => {
    slab(b, 0.9, 0.36, 0.46); jar(b, -0.24, 0.49, 0, 0.15, CLAY, 1.15); disc(b, 0.09, 0.02, OLD_WOOD[2], -0.24, 0.85, 0, 10); mug(b, -0.24, 0.86, 0, TIN);
    b.add(new THREE.CylinderGeometry(0.17, 0.12, 0.09, 11).scale(1.25, 1, 0.85).translate(0.2, 0.535, 0.01), OLD_WOOD[0], 0.08).add(new THREE.CylinderGeometry(0.145, 0.145, 0.01, 11).scale(1.25, 1, 0.85).translate(0.2, 0.582, 0.01), '#8fc0d4', 0.02); b.beam([0.2, 0.6, 0.02], [0.42, 0.66, 0.06], 0.011, POLE[0], 4); bowl(b, 0.16, 0.565, 0.02, 0.05, GOURD[1], '#8fc0d4');
  },
};

const dishRack: Furnishing = {
  name: 'Jirau de louça', room: 'kitchen', width: 1.05, depth: 0.5, layer: 'floor', backed: true, simple: true,
  draw: (b) => {
    for (const x of [-0.46, 0.46]) for (const z of [-0.18, 0.18]) { b.beam([x, 0, z], [x * 0.98, 0.84, z], 0.024, POLE[1], 5); }
    for (const [y, n] of [[0.78, 9], [0.34, 9]] as const) { for (const z of [-0.18, 0.18]) b.beam([-0.5, y - 0.03, z], [0.5, y - 0.03, z], 0.02, POLE[0], 5); for (let i = 0; i < n; i++) b.beam([-0.46 + i * 0.115, y, -0.23], [-0.46 + i * 0.115, y, 0.23], 0.018, POLE[i % 3]!, 5); }
    pan(b, -0.32, 0.8, 0, 0.13); for (let i = 0; i < 4; i++) disc(b, 0.11, 0.014, i % 2 ? TIN : LINEN, 0.0, 0.81 + i * 0.018, 0.02, 11, 0.03); mug(b, 0.2, 0.8, -0.06, '#5c7fa8'); mug(b, 0.31, 0.8, 0.05, TIN); mug(b, 0.2, 0.8, 0.11, LINEN); bowl(b, 0.4, 0.8, -0.1, 0.07, GOURD[0]);
    basket(b, -0.26, 0.36, 0, 0.16); heap(b, -0.26, 0.52, 0, 0.1, 0.055, 7, ['#b98a5c', '#a87848', '#c99c6c'], [1.3, 0.9, 1]); jar(b, 0.2, 0.36, 0, 0.11);
  },
};

const mugNails: Furnishing = {
  name: 'Canecas no prego', room: 'kitchen', width: 0.8, depth: 0.16, layer: 'hung', backed: true, simple: true,
  draw: (b) => {
    b.box(0.74, 0.07, 0.025, OLD_WOOD[0], 0, 1.62, -0.06, 0.08);
    for (let i = 0; i < 5; i++) { const x = -0.28 + i * 0.14; const c = [TIN, '#5c7fa8', LINEN, '#c8433a', TIN][i]!; b.beam([x, 1.62, -0.06], [x, 1.635, 0.01], 0.007, IRON, 4).add(new THREE.TorusGeometry(0.026, 0.007, 3, 8).translate(x, 1.605, 0), c); disc(b, 0.038, 0.075, c, x, 1.545, 0, 8, 0.03); }
    b.beam([-0.33, 1.4, 0], [-0.02, 1.4, 0], 0.009, IRON, 4).ball(0.045, IRON, 0.02, 1.4, 0, [1, 1, 0.4]).beam([0.08, 1.33, 0], [0.3, 1.33, 0], 0.012, OLD_WOOD[2], 4).ball(0.04, OLD_WOOD[2], 0.33, 1.33, 0, [1.3, 0.9, 0.5]); for (const x of [-0.3, 0.1]) b.ball(0.012, IRON, x, x < 0 ? 1.41 : 1.34, -0.04, [1, 1, 1], 0);
  },
};

const sacksOnPoles: Furnishing = {
  name: 'Sacos no estrado', room: 'kitchen', width: 1.1, depth: 0.55, layer: 'floor', backed: true, simple: true,
  draw: (b) => { for (const x of [-0.42, 0, 0.42]) b.beam([x, 0.05, -0.24], [x, 0.05, 0.24], 0.045, POLE[1], 6); boards(b, 0, 0.13, 0, 1.04, 0.48, OLD_WOOD, 0.04); sack(b, -0.3, 0.15, 0, 0.72, CORN[0]); sack(b, 0.08, 0.15, -0.02, 0.8, '#7d4030'); b.at(0.39, 0.15, 0.02, 0, () => sack(b, 0, 0, 0, 0.6, LINEN)); bowl(b, 0.07, 0.63, 0, 0.055, GOURD[0]); },
};

const breadBasket: Furnishing = {
  name: 'Cesto no gancho', room: 'kitchen', width: 0.5, depth: 0.45, layer: 'hung', backed: true, simple: true,
  draw: (b) => {
    b.beam([0, 2, -0.21], [0, 2, 0.05], 0.022, POLE[1], 5).beam([0, 1.8, -0.21], [0, 1.99, -0.02], 0.016, POLE[0], 5); const top: Vec3 = [0, 1.98, 0.02];
    for (let i = 0; i < 3; i++) b.beam(top, [Math.cos(i * 2.1) * 0.17, 1.56, 0.02 + Math.sin(i * 2.1) * 0.17], 0.007, STRAW[2], 3);
    basket(b, 0, 1.4, 0.02, 0.18); heap(b, 0, 1.57, 0.02, 0.09, 0.055, 6, ['#d99a4e', '#c98a45', '#e2ab62'], [1.4, 0.8, 1]); b.box(0.16, 0.012, 0.12, LINEN, 0.1, 1.6, 0.08).box(0.14, 0.1, 0.012, LINEN, 0.12, 1.55, 0.2);
  },
};

const sieves: Furnishing = {
  name: 'Peneiras', room: 'kitchen', width: 1, depth: 0.12, layer: 'hung', backed: true, simple: true,
  draw: (b) => {
    for (const [x, y, r] of [[-0.27, 1.6, 0.2], [0.13, 1.7, 0.14], [0.3, 1.4, 0.17]] as const) {
      b.add(new THREE.CylinderGeometry(r, r, 0.012, 14).rotateX(Math.PI / 2).translate(x, y, -0.02), STRAW[2], 0.05).add(new THREE.TorusGeometry(r, 0.017, 4, 14).translate(x, y, -0.01), POLE[0], 0.08);
      for (let i = -2; i < 3; i++) { const half = Math.sqrt(1 - (i / 3) ** 2) * r; b.box(half * 2, 0.012, 0.008, STRAW[1], x, y + (i / 3) * r, -0.01).box(0.012, half * 2, 0.008, STRAW[1], x + (i / 3) * r, y, -0.007); }
    }
  },
};

const stump: Furnishing = {
  name: 'Toco de sentar', room: 'kitchen', width: 0.42, depth: 0.42, layer: 'floor', simple: true,
  draw: (b) => { disc(b, 0.17, 0.4, POLE[1], 0, 0.2, 0, 9, 0.1, 0.19); disc(b, 0.155, 0.02, '#d9b98a', 0, 0.405, 0, 9); ring(b, 0.09, 0.006, POLE[2], 0, 0.415, 0, 9); ring(b, 0.04, 0.005, POLE[2], 0, 0.415, 0, 8); },
};

const plankTable: Furnishing = {
  name: 'Mesa de tábua', room: 'kitchen', width: 1.25, depth: 0.75, layer: 'floor', simple: true, styles: ['Feijão', 'Café', 'Limpa'],
  draw: (b, style) => {
    boards(b, 0, 0.72, 0, 1.2, 0.68, OLD_WOOD, 0.045);
    for (const s of [-1, 1]) b.beam([s * 0.46, 0, 0.29], [s * 0.46, 0.7, -0.2], 0.028, POLE[0], 5).beam([s * 0.46, 0, -0.29], [s * 0.46, 0.7, 0.2], 0.028, POLE[1], 5); b.beam([-0.46, 0.36, 0], [0.46, 0.36, 0], 0.022, POLE[2], 5);
    if (style === 0) { pan(b, -0.08, 0.745, -0.08, 0.13, CLAY); for (const [x, z] of [[-0.38, 0.12], [0.24, 0.16], [0.4, -0.1]] as const) { disc(b, 0.105, 0.015, TIN, x, 0.755, z, 11); b.ball(0.05, '#7d4030', x - 0.02, 0.765, z, [1.1, 0.45, 1], 1).ball(0.042, LINEN, x + 0.035, 0.765, z, [1, 0.5, 1], 1); } }
    if (style === 1) { b.add(new THREE.CylinderGeometry(0.06, 0.085, 0.17, 9).translate(-0.1, 0.83, 0), '#5c7fa8').beam([-0.03, 0.82, 0], [0.05, 0.9, 0], 0.012, '#5c7fa8').add(new THREE.TorusGeometry(0.045, 0.01, 4, 8).translate(-0.19, 0.84, 0), '#5c7fa8'); for (const [x, z, c] of [[-0.35, 0.15, TIN], [0.2, 0.18, LINEN], [0.32, -0.08, TIN]] as const) mug(b, x, 0.745, z, c); disc(b, 0.12, 0.05, '#e2b03c', 0.08, 0.77, -0.16, 9).box(0.1, 0.055, 0.08, '#a86022', -0.38, 0.77, -0.12); }
  },
};

// ---- Parlour

const plankBench: Furnishing = {
  name: 'Banco de tábua', room: 'parlour', width: 1.4, depth: 0.36, layer: 'floor', simple: true,
  draw: (b) => slab(b, 1.35, 0.28, 0.44),
};

const hideStool: Furnishing = {
  name: 'Mocho de couro', room: 'parlour', width: 0.45, depth: 0.45, layer: 'floor', simple: true, styles: ['Malhado', 'Marrom'],
  draw: (b, style) => {
    for (const s of [-1, 1]) for (const z of [-0.15, 0.15]) b.beam([s * 0.17, 0, z], [s * -0.16, 0.4, z], 0.02, POLE[s > 0 ? 0 : 1]!, 5); for (const s of [-1, 1]) b.beam([s * 0.165, 0.4, -0.19], [s * 0.165, 0.4, 0.19], 0.02, POLE[2], 5);
    const hide = style ? LEATHER : '#f3e6d0'; for (const [x, y, t] of [[-0.11, 0.375, -0.35], [0, 0.355, 0], [0.11, 0.375, 0.35]] as const) b.add(new THREE.BoxGeometry(0.125, 0.014, 0.34).rotateZ(t).translate(x, y, 0), hide, 0.04); if (!style) for (const [x, z, r] of [[0, 0.07, 0.05], [0.02, -0.1, 0.04]] as const) disc(b, r, 0.012, LEATHER, x, 0.362, z, 7);
  },
};

const lampShelf: Furnishing = {
  name: 'Lamparina de lata', room: 'parlour', width: 0.35, depth: 0.22, layer: 'hung', backed: true, simple: true,
  draw: (b) => { b.box(0.28, 0.03, 0.18, OLD_WOOD[2], 0, 1.45, -0.01, 0.08).beam([0, 1.3, -0.1], [0, 1.44, 0.04], 0.014, POLE[1], 4); tinLamp(b, 0.02, 1.465, 0); b.box(0.06, 0.018, 0.035, '#c8433a', -0.09, 1.475, 0.03); },
  lights: [[0, 1.68, 0.12]],
};

const nailClothes: Furnishing = {
  name: 'Roupa no prego', room: 'bedroom', width: 1, depth: 0.2, layer: 'hung', backed: true, simple: true, styles: ['De trabalho', 'De missa', 'De criança'],
  draw: (b, style) => {
    if (style === 0) { shirt(b, -0.26, 1.72, 0, 0.36, 0.56, '#8fa6b8'); shirt(b, 0.14, 1.7, 0, 0.36, 0.5, '#c9a878'); b.add(new THREE.CylinderGeometry(0.17, 0.17, 0.015, 11).rotateX(1.3).translate(0.38, 1.7, 0.02), STRAW[1], 0.08).add(new THREE.CylinderGeometry(0.075, 0.095, 0.09, 9).rotateX(1.3).translate(0.38, 1.71, 0.06), STRAW[0], 0.08); }
    if (style === 1) { shirt(b, -0.24, 1.72, 0, 0.36, 0.55, LINEN); b.add(new THREE.CylinderGeometry(0.09, 0.24, 0.55, 9).scale(1, 1, 0.3).translate(0.24, 1.2, 0), '#7a4a6a', 0.06); shirt(b, 0.24, 1.74, 0, 0.3, 0.3, '#7a4a6a', 0.26); for (let i = 0; i < 5; i++) b.ball(0.016, LINEN, 0.24, 1.7 - i * 0.055, 0.055, [1, 1, 1], 0); }
    if (style === 2) for (const [i, x] of [-0.32, 0, 0.32].entries()) shirt(b, x, 1.68 - (i % 2) * 0.05, 0, 0.24, 0.32, ['#e8a0a8', '#a9cfe0', '#efc44a'][i]!);
  },
};

const saintPrint: Furnishing = {
  name: 'Santinho de papel', room: 'parlour', width: 0.45, depth: 0.12, layer: 'hung', backed: true, simple: true,
  draw: (b) => {
    b.box(0.24, 0.32, 0.01, '#f0e0bc', 0, 1.6, -0.045).box(0.19, 0.26, 0.012, '#a9cfe0', 0, 1.6, -0.042, 0.02).ball(0.065, '#c8433a', 0, 1.55, -0.035, [0.85, 1.2, 0.12], 1, 0.02).ball(0.027, '#c08a62', 0, 1.65, -0.032, [1, 1.1, 0.3], 1).add(new THREE.TorusGeometry(0.04, 0.005, 3, 10).translate(0, 1.655, -0.034), '#e6b04a'); for (const s of [-1, 1]) b.ball(0.008, IRON, s * 0.1, 1.745, -0.036, [1, 1, 1], 0);
    // A blessed palm leaf and paper flowers.
    for (let i = 0; i < 6; i++) b.beam([0.13, 1.44, -0.02], [0.13 + (i - 2.5) * 0.025, 1.72 - Math.abs(i - 2.5) * 0.035, -0.02], 0.007, i % 2 ? '#9aa85a' : '#b0b86a', 3); for (let i = 0; i < 5; i++) b.ball(0.03, FLOWER[i % 4]!, -0.1 + i * 0.05, 1.42 - (i % 2) * 0.015, -0.01, [1, 1, 0.6], 0);
  },
};

const almanac: Furnishing = {
  name: 'Folhinha', room: 'parlour', width: 0.4, depth: 0.1, layer: 'hung', backed: true, simple: true,
  draw: (b) => { b.box(0.27, 0.4, 0.008, '#efe0ba', 0, 1.6, -0.035).box(0.23, 0.17, 0.01, '#9cc3a0', 0, 1.69, -0.032, 0.02).ball(0.05, '#e6b04a', 0.05, 1.71, -0.027, [1, 1, 0.12], 1).box(0.23, 0.05, 0.012, '#6f9a48', 0, 1.63, -0.03).box(0.12, 0.13, 0.014, LINEN, 0, 1.5, -0.03).box(0.025, 0.07, 0.006, '#c8433a', -0.018, 1.5, -0.02).box(0.03, 0.07, 0.006, '#c8433a', 0.022, 1.5, -0.02); b.ball(0.01, IRON, 0, 1.82, -0.03, [1, 1, 1], 0).beam([0, 1.82, -0.03], [-0.08, 1.795, -0.03], 0.004, STRAW[1], 3).beam([0, 1.82, -0.03], [0.08, 1.795, -0.03], 0.004, STRAW[1], 3); },
};

const hoes: Furnishing = {
  name: 'Ferramentas no canto', room: 'parlour', width: 0.75, depth: 0.35, layer: 'floor', backed: true, simple: true,
  draw: (b) => {
    for (const [i, x] of [-0.25, -0.05, 0.16].entries()) { b.beam([x, 0.04, 0.1], [x + 0.03, 1.45 - i * 0.12, -0.14], 0.016, POLE[i]!, 5); if (i < 2) b.box(0.17, 0.15, 0.018, IRON, x, 0.1, 0.12).ball(0.03, IRON, x, 0.19, 0.08); else b.add(new THREE.TorusGeometry(0.13, 0.016, 4, 9, 2.3).rotateZ(1.2).translate(x + 0.05, 0.15, 0.1), IRON); }
    b.box(0.2, 0.035, 0.09, LEATHER, 0.26, 0.02, 0.1).box(0.07, 0.13, 0.09, LEATHER, 0.2, 0.08, 0.1).box(0.2, 0.035, 0.09, LEATHER, 0.27, 0.02, 0).box(0.07, 0.13, 0.09, LEATHER, 0.21, 0.08, 0);
  },
};

const saddle: Furnishing = {
  name: 'Arreio no cavalete', room: 'parlour', width: 0.75, depth: 0.8, layer: 'floor', simple: true,
  draw: (b) => {
    for (const z of [-0.3, 0.3]) for (const s of [-1, 1]) b.beam([s * 0.25, 0, z], [0, 0.62, z], 0.026, POLE[1], 5); b.beam([0, 0.62, -0.36], [0, 0.62, 0.36], 0.045, POLE[0], 6);
    const drape = (y: number, w: number, d: number, long: number, color: string): void => { for (const s of [-1, 1]) b.add(new THREE.BoxGeometry(long, 0.03, d).rotateZ(-s * 1.05).translate(s * w, y, 0), color, 0.05); }; drape(0.56, 0.13, 0.52, 0.34, '#c8433a'); drape(0.57, 0.135, 0.44, 0.3, '#e8dcc0'); drape(0.62, 0.125, 0.36, 0.28, LEATHER);
    b.ball(0.13, LEATHER, 0, 0.72, 0, [0.85, 0.42, 1.5], 1).beam([-0.09, 0.72, -0.18], [0.09, 0.72, -0.18], 0.045, DARK_WOOD).beam([0, 0.72, 0.17], [0, 0.85, 0.21], 0.03, DARK_WOOD); for (const s of [-1, 1]) b.beam([s * 0.17, 0.55, 0.04], [s * 0.25, 0.26, 0.04], 0.011, LEATHER, 4).add(new THREE.TorusGeometry(0.05, 0.011, 4, 8).rotateY(Math.PI / 2).translate(s * 0.255, 0.21, 0.04), IRON);
  },
};

const ragRug: Furnishing = {
  name: 'Tapete de retalho', room: 'parlour', width: 1.3, depth: 0.75, layer: 'flat', simple: true, styles: ['Misturado', 'Azulado', 'Avermelhado'],
  draw: (b, style) => {
    const colors = [CLOTH, ['#3f6fb0', '#a9cfe0', '#f6efe0', '#5c7fa8', '#8fa6b8'], ['#b8392e', '#e8a0a8', '#f6efe0', '#c96a4a', '#8a3444']][style]!;
    for (let i = 0; i < 16; i++) { const x = -0.55 + i * 0.0735; b.box(0.072, 0.016, 0.66 + (i % 3) * 0.02, colors[(i * 3 + (i >> 2)) % colors.length]!, x, 0.008, 0, 0.08); } for (const s of [-1, 1]) for (let i = 0; i < 9; i++) b.box(0.05, 0.008, 0.02, LINEN, s * 0.61, 0.005, -0.3 + i * 0.075);
  },
};

const cobToys: Furnishing = {
  name: 'Brinquedos de sabugo', room: 'parlour', width: 0.7, depth: 0.6, layer: 'floor', simple: true,
  draw: (b) => {
    // Oxen of corn cob with twig legs, a cart, and a rag doll.
    for (const [x, z, c] of [[-0.2, 0.12, '#c98a5a'], [-0.2, -0.02, '#e6cfa0']] as const) { b.add(new THREE.CapsuleGeometry(0.032, 0.1, 2, 7).rotateZ(Math.PI / 2).translate(x, 0.085, z), c, 0.1).ball(0.027, c, x - 0.1, 0.1, z); for (const s of [-1, 1]) { b.beam([x - 0.1, 0.12, z + s * 0.015], [x - 0.12, 0.15, z + s * 0.04], 0.005, LINEN, 3); for (const k of [-1, 1]) b.beam([x + k * 0.045, 0, z + s * 0.022], [x + k * 0.04, 0.07, z + s * 0.012], 0.007, POLE[1], 4); } }
    b.box(0.17, 0.02, 0.12, OLD_WOOD[2], 0.07, 0.075, 0.05).beam([-0.02, 0.075, 0.05], [-0.26, 0.09, 0.05], 0.008, POLE[0], 4); for (const s of [-1, 1]) b.add(new THREE.CylinderGeometry(0.055, 0.055, 0.02, 10).rotateX(Math.PI / 2).translate(0.07, 0.055, 0.05 + s * 0.075), OLD_WOOD[0]); heap(b, 0.07, 0.09, 0.05, 0.05, 0.02, 6, CORN);
    b.add(new THREE.ConeGeometry(0.07, 0.15, 8).translate(0.22, 0.075, -0.16), '#d8648f').ball(0.042, '#c08a62', 0.22, 0.19, -0.16).ball(0.045, INSIDE, 0.22, 0.2, -0.172, [1, 1, 0.8]).beam([0.15, 0.13, -0.15], [0.29, 0.13, -0.15], 0.012, LINEN, 4); b.ball(0.05, '#c8433a', -0.05, 0.05, -0.2);
  },
};

const crateTable: Furnishing = {
  name: 'Mesinha de caixote', room: 'parlour', width: 0.55, depth: 0.45, layer: 'floor', backed: true, simple: true, styles: ['Lamparina', 'Flores do mato'],
  draw: (b, style) => {
    for (const x of [-0.21, 0.21]) for (const z of [-0.15, 0.15]) b.box(0.035, 0.52, 0.035, OLD_WOOD[1], x, 0.26, z); for (let i = 0; i < 4; i++) { const y = 0.08 + i * 0.135; b.box(0.46, 0.1, 0.018, OLD_WOOD[i % 3]!, 0, y, 0.17, 0.08); for (const s of [-1, 1]) b.box(0.018, 0.1, 0.34, OLD_WOOD[(i + 1) % 3]!, s * 0.23, y, 0, 0.08); } boards(b, 0, 0.54, 0, 0.5, 0.38, OLD_WOOD, 0.03);
    b.add(new THREE.BoxGeometry(0.25, 0.006, 0.25).rotateY(0.78).translate(0, 0.562, 0), '#e8b4b0', 0.03);
    if (style === 0) tinLamp(b, 0, 0.565, 0); else { disc(b, 0.05, 0.13, TIN, 0, 0.63, 0, 9); for (let i = 0; i < 9; i++) { const a = i * 2.4; const at: Vec3 = [Math.cos(a) * 0.09, 0.86 + (i % 3) * 0.05, Math.sin(a) * 0.07]; b.beam([0, 0.69, 0], at, 0.006, '#5f9a38', 3).ball(0.03, [FLOWER[1], FLOWER[3], FLOWER[2]][i % 3]!, ...at, [1, 0.7, 1], 0); } }
  },
};

// ---- Bedroom

const poleBed: Furnishing = {
  name: 'Cama de vara', room: 'bedroom', width: 1.25, depth: 1.95, layer: 'floor', backed: true, simple: true, styles: ['Colcha de retalho', 'Cobertor cinza', 'Colcha azul'],
  draw: (b, style) => {
    for (const x of [-0.55, 0.55]) for (const z of [-0.9, 0.9]) b.beam([x, 0, z], [x, z < 0 ? 0.85 : 0.6, z], 0.036, POLE[1], 6); for (const x of [-0.55, 0.55]) b.beam([x, 0.36, -0.94], [x, 0.36, 0.94], 0.032, POLE[0], 6); for (const z of [-0.9, 0.9]) b.beam([-0.6, 0.38, z], [0.6, 0.38, z], 0.032, POLE[2], 6); b.beam([-0.6, 0.76, -0.9], [0.6, 0.76, -0.9], 0.026, POLE[0], 6); for (let i = 0; i < 9; i++) b.beam([-0.58, 0.39, -0.8 + i * 0.2], [0.58, 0.39, -0.8 + i * 0.2], 0.019, POLE[i % 3]!, 5);
    b.box(1.06, 0.13, 1.72, SACKING, 0, 0.47, 0, 0.06); for (let i = 0; i < 14; i++) b.beam([(b.rng() - 0.5) * 1.06, 0.42, 0.86], [(b.rng() - 0.5) * 1.06, 0.4 + b.rng() * 0.1, 0.94], 0.006, STRAW[i % 3]!, 3); b.ball(0.24, LINEN, 0, 0.57, -0.62, [1.45, 0.38, 0.72], 1, 0.04);
    if (style === 0) for (let i = 0; i < 6; i++) for (let k = 0; k < 6; k++) b.box(0.183, 0.03, 0.2, [...CLOTH, '#e8a0a8', '#a9cfe0'][(i * 5 + k * 3 + (i * k) % 4) % 8]!, -0.4575 + i * 0.183, 0.55, -0.23 + k * 0.2, 0.05);
    else { const c = style === 1 ? '#8f8a84' : '#5f8fc0'; b.box(1.1, 0.03, 1.2, c, 0, 0.55, 0.27, 0.05); for (const z of [-0.2, 0.7]) b.box(1.105, 0.032, 0.07, style === 1 ? '#c8433a' : LINEN, 0, 0.551, z); }
  },
};

const strawBed: Furnishing = {
  name: 'Colchão de palha', room: 'bedroom', width: 0.95, depth: 1.8, layer: 'floor', simple: true, styles: ['Listrado', 'De saco'],
  draw: (b, style) => {
    b.box(0.88, 0.02, 1.74, STRAW[1], 0, 0.01, 0, 0.1).add(new THREE.CapsuleGeometry(0.4, 0.95, 3, 10).rotateX(Math.PI / 2).scale(1.02, 0.24, 0.98).translate(0, 0.11, 0), style ? SACKING : LINEN, 0.05); if (!style) for (let i = 0; i < 5; i++) b.box(0.035, 0.012, 1.15, '#5c7fa8', -0.24 + i * 0.12, 0.205 - Math.abs(i - 2) * 0.008, 0.02); for (let i = 0; i < 16; i++) { const a = i * 2.4; b.beam([Math.cos(a) * 0.36, 0.05, Math.sin(a) * 0.76], [Math.cos(a) * 0.45, 0.03 + (i % 3) * 0.03, Math.sin(a) * 0.86], 0.006, STRAW[i % 3]!, 3); }
    b.ball(0.18, LINEN, 0, 0.24, -0.56, [1.4, 0.4, 0.75], 1, 0.04).box(0.56, 0.06, 0.26, '#b8574a', 0.02, 0.23, 0.6, 0.05).box(0.5, 0.045, 0.23, '#8f8a84', 0.02, 0.28, 0.6, 0.05);
  },
};

const clothesPole: Furnishing = {
  name: 'Vara de roupa', room: 'bedroom', width: 1.3, depth: 0.25, layer: 'hung', backed: true, simple: true,
  draw: (b) => {
    b.beam([-0.6, 1.86, 0.02], [0.6, 1.83, 0.02], 0.02, POLE[0], 5); for (const s of [-1, 1]) b.beam([s * 0.52, 1.85, 0.02], [s * 0.52, 2.02, -0.11], 0.008, STRAW[2], 3);
    for (const [x, w, h, c] of [[-0.41, 0.26, 0.55, '#a9cfe0'], [-0.09, 0.3, 0.72, LINEN], [0.2, 0.2, 0.42, '#c8433a'], [0.43, 0.2, 0.62, '#efc44a']] as const) b.box(w, h, 0.015, c, x, 1.85 - h / 2, 0.045, 0.04).box(w, h * 0.7, 0.015, c, x, 1.85 - h * 0.35, -0.005, 0.04).box(w, 0.015, 0.065, c, x, 1.862, 0.02, 0.04).box(w, 0.03, 0.017, LINEN, x, 1.9 - h, 0.046);
  },
};

const bundles: Furnishing = {
  name: 'Trouxas de roupa', room: 'bedroom', width: 0.85, depth: 0.55, layer: 'floor', backed: true, simple: true,
  draw: (b) => { for (const [x, z, r, c] of [[-0.2, -0.03, 0.2, '#e8dcc0'], [0.19, 0, 0.17, '#a9544a'], [-0.01, 0.13, 0.12, '#8fa6b8']] as const) { b.ball(r, c, x, r * 0.82, z, [1.1, 0.85, 1], 1, 0.05).ball(r * 0.22, c, x, r * 1.7, z, [1, 1, 1], 0); for (let i = 0; i < 4; i++) b.beam([x, r * 1.68, z], [x + Math.cos(i * 1.57 + 0.6) * r * 0.55, r * 1.95, z + Math.sin(i * 1.57 + 0.6) * r * 0.55], r * 0.12, c, 4); } },
};

const hideTrunk: Furnishing = {
  name: 'Canastra de couro', room: 'bedroom', width: 0.85, depth: 0.5, layer: 'floor', backed: true, simple: true,
  draw: (b) => { for (const x of [-0.3, 0.3]) b.beam([x, 0.04, -0.2], [x, 0.04, 0.2], 0.035, POLE[1], 5); b.box(0.78, 0.32, 0.42, '#a8703f', 0, 0.24, 0, 0.07).box(0.81, 0.11, 0.45, '#8f5a35', 0, 0.44, 0, 0.07); for (const x of [-0.24, 0.24]) b.box(0.05, 0.45, 0.46, DARK_WOOD, x, 0.27, 0).box(0.07, 0.06, 0.02, IRON, x, 0.36, 0.235); for (let i = 0; i < 9; i++) b.ball(0.012, '#d9b04a', -0.36 + i * 0.09, 0.415, 0.23, [1, 1, 1], 0); b.box(0.42, 0.05, 0.3, '#e8a0a8', 0.03, 0.52, 0).box(0.36, 0.04, 0.27, LINEN, 0.03, 0.565, 0); },
};

const washStool: Furnishing = {
  name: 'Bacia no mocho', room: 'bedroom', width: 0.5, depth: 0.5, layer: 'floor', simple: true,
  draw: (b) => { slab(b, 0.4, 0.34, 0.42); b.add(new THREE.CylinderGeometry(0.21, 0.13, 0.09, 13, 1, true).translate(0, 0.5, 0), LINEN, 0.03).add(new THREE.CylinderGeometry(0.19, 0.13, 0.06, 13).translate(0, 0.49, 0), '#8fc0d4', 0.02); ring(b, 0.21, 0.01, '#3f6fb0', 0, 0.545, 0, 13); b.box(0.13, 0.2, 0.015, '#e8b4b0', 0.02, 0.33, 0.19).box(0.07, 0.03, 0.045, '#d9b26a', -0.12, 0.465, 0.15); },
};

const sackCurtain: Furnishing = {
  name: 'Cortina de saco', room: 'bedroom', width: 1.1, depth: 0.16, layer: 'hung', backed: true, simple: true, styles: ['Crua', 'Bordada'],
  draw: (b, style) => {
    b.beam([-0.54, 1.96, 0], [0.54, 1.95, 0], 0.017, POLE[0], 5); for (let i = 0; i < 11; i++) b.beam([-0.46 + i * 0.092, 1.95, (i % 2) * 0.025], [-0.47 + i * 0.094, 1.08 + (i % 3) * 0.015, (i % 2) * 0.035], 0.052, SACKING, 5);
    if (style) for (let i = 0; i < 9; i++) b.ball(0.03, i % 2 ? '#c8433a' : '#3f6fb0', -0.42 + i * 0.105, 1.2 + (i % 2) * 0.04, 0.085, [1, 1, 0.4], 0); else b.box(0.17, 0.15, 0.012, '#b8574a', 0.2, 1.42, 0.085).box(0.13, 0.11, 0.012, '#8fa6b8', -0.24, 1.3, 0.085);
  },
};

export const SIMPLE = {
  'ground-fire': groundFire, 'plank-table': plankTable, stump, 'water-bench': waterBench, 'dish-rack': dishRack, 'sacks-on-poles': sacksOnPoles, 'crate-shelf': crateShelf, gourds, 'mug-nails': mugNails, sieves, 'bread-basket': breadBasket,
  'plank-bench': plankBench, 'hide-stool': hideStool, 'crate-table': crateTable, saddle, hoes, 'rag-rug': ragRug, 'cob-toys': cobToys, 'lamp-shelf': lampShelf, 'saint-print': saintPrint, almanac,
  'pole-bed': poleBed, 'straw-bed': strawBed, 'hide-trunk': hideTrunk, 'wash-stool': washStool, bundles, 'nail-clothes': nailClothes, 'clothes-pole': clothesPole, 'sack-curtain': sackCurtain,
} as const satisfies Record<string, Furnishing>;
