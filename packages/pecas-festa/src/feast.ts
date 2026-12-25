import * as THREE from 'three';
import { nativityImages } from '@paiol/gente-bichos';
import { BLUE, CHEESE, CLAY, CLOTH, CORN, DARK_WOOD, GOLD, GREEN, INSIDE, IRON, LEAF, OCHRE, OLD_WOOD, PINK, RED, SKIN, STONE, STRAW, SWEET, TEAL, WHITE, WOOD } from './colors';
import { basket, bench, bottle, bunting, cake, cross, disc, flames, FLOWERS, footing, lantern, pick, plate, posy, table } from './props';
import type { Brush, FeastPiece, FeastPieceType, Part, Post, Vec3 } from './types';

/** Draws the first ones of a list, as many as the year gave. */
function some(fill: number, things: readonly (() => void)[]): void {
  things.slice(0, Math.round(things.length * (0.15 + fill * 0.85))).forEach((draw) => draw());
}

const LAMPS = ['#ffd27a', '#ff9d5c', '#ffe6a6', '#ff8478'] as const;
const S = { w: 2.7, d: 1.9, eave: 2.45, peak: 3.2, counter: 0.98 } as const;

/** What every stall has: posts, a roof along x, a counter in front dressed in printed cloth. */
function stall(b: Brush, main: string, second: string, roof: 'straw' | 'cloth'): void {
  const { w, d, eave, peak, counter } = S;
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.post(0.065, eave + 0.05, DARK_WOOD, (x * w) / 2, -0.1, (z * d) / 2, 6);
  for (const z of [-1, 1]) {
    b.beam([-w / 2 - 0.15, eave, (z * d) / 2], [w / 2 + 0.15, eave, (z * d) / 2], 0.05, WOOD[1]);
    if (roof === 'straw') b.slope([-w / 2 - 0.3, peak, 0], [w + 0.6, 0, 0], [0, -(peak - eave) * 1.28, z * (d / 2 + 0.28)], STRAW, 'straw');
    else {
      const n = 9;
      const step = (w + 0.6) / n;
      for (let i = 0; i < n; i++) {
        const x = -w / 2 - 0.3 + i * step;
        const color = i % 2 ? WHITE : main;
        const [t, m, low] = [[peak, 0], [eave + 0.3, z * d * 0.27], [eave - 0.06, z * (d / 2 + 0.3)]] as const;
        for (const [[y0, z0], [y1, z1]] of [[t, m], [m, low]] as const) b.triangles([x, y0, z0, x + step, y0, z0, x + step, y1, z1, x, y0, z0, x + step, y1, z1, x, y1, z1], color, 0.02);
        b.triangles([x, low[0], low[1], x + step, low[0], low[1], x + step / 2, low[0] - 0.26, low[1] + z * 0.02], color, 0.02);
      }
    }
  }
  b.beam([-w / 2 - 0.2, peak - 0.06, 0], [w / 2 + 0.2, peak - 0.06, 0], 0.05, DARK_WOOD);
  for (const s of [-1, 1]) for (const z of [-1, 1]) b.beam([(s * w) / 2, eave, (z * d) / 2], [(s * w) / 2, peak - 0.06, 0], 0.045, WOOD[0]);

  // The counter and its cloth of little flowers, with a scalloped edge.
  const z = d / 2 + 0.06;
  b.box(w + 0.1, 0.07, 0.72, WOOD[2], 0, counter, z - 0.25).box(w, counter - 0.06, 0.05, main, 0, (counter - 0.06) / 2, z, 0.02);
  for (let i = 0; i < 9; i++) {
    const x = -w / 2 + (w / 9) * (i + 0.5);
    b.triangles([x - w / 18, counter + 0.03, z + 0.06, x + w / 18, counter + 0.03, z + 0.06, x, counter - 0.2, z + 0.06], i % 2 ? second : WHITE, 0.02);
    for (let j = 0; j < 3; j++) b.ball(0.05, (i + j) % 2 ? second : WHITE, x + (j % 2 ? 0.12 : -0.02), 0.16 + j * 0.24, z + 0.03, [1, 1, 0.35], 0);
  }
  for (const s of [-1, 1]) b.box(0.05, counter - 0.06, 0.66, main, (s * w) / 2, (counter - 0.06) / 2, z - 0.27, 0.02);
  table(b, 0, 0, -d / 2 + 0.25, w - 0.3, 0.45, 0.8, OLD_WOOD);
  for (const x of [-1.1, -0.55, 0.55, 1.1]) posy(b, x, eave - 0.02, d / 2 + 0.1, FLOWERS[Math.round((x + 1.1) / 0.55) % 4]!, 0.55);
}

const lampSpots: readonly Vec3[] = [[-0.85, S.eave - 0.02, 0.9], [0.85, S.eave - 0.02, 0.9]];
const lamps = (spots: readonly Vec3[]): Part => ({
  draw: (b) => spots.forEach(([x, y, z], i) => lantern(b, x, y, z, LAMPS[i % 4]!)),
  as: 'glow',
});
const below = (spots: readonly Vec3[]): Vec3[] => spots.map(([x, y, z]) => [x, y - 0.27, z]);

const row = (from: number, to: number, n: number, draw: (x: number, i: number) => void): (() => void)[] => Array.from({ length: n }, (_, i) => () => draw(from + ((to - from) * i) / Math.max(1, n - 1), i));

/** Corn on the cob, pamonha, chicken, sausages and corn cake. */
function savoury(b: Brush, fill: number): void {
  const y = S.counter + 0.04;
  const z = S.d / 2 - 0.2;
  some(fill, [
    () => { plate(b, -0.95, y, z, 0.25); for (let i = 0; i < 6; i++) b.beam([-1.12 + (i % 3) * 0.11, y + 0.07 + Math.floor(i / 3) * 0.08, z - 0.13], [-1.07 + (i % 3) * 0.11, y + 0.07 + Math.floor(i / 3) * 0.08, z + 0.15], 0.045, CORN[i % 3]!, 6); },
    () => cake(b, 0.1, y, z + 0.05, 0.19, CORN[1]),
    // Pamonha tied in its own husk.
    () => { for (let i = 0; i < 6; i++) b.at(-0.5 + (i % 3) * 0.13, y + 0.07 + Math.floor(i / 3) * 0.1, z, 0.2, () => { b.box(0.11, 0.1, 0.24, i % 2 ? '#c9d17a' : '#dbd98c', 0, 0, 0).box(0.12, 0.11, 0.03, STRAW[1], 0, 0, 0); }); },
    // A roast chicken.
    () => { plate(b, 0.62, y, z, 0.26); b.ball(0.16, '#c9803a', 0.62, y + 0.13, z, [1.25, 0.85, 0.95]); for (const s of [-1, 1]) b.beam([0.72, y + 0.12, z + s * 0.09], [0.88, y + 0.2, z + s * 0.12], 0.035, '#b56f2f').ball(0.03, WHITE, 0.89, y + 0.21, z + s * 0.12, [1, 1, 1], 0); },
    () => { basket(b, 1.1, y, z, 0.17); for (let i = 0; i < 6; i++) b.ball(0.075, '#e0a85a', 1.1 + Math.cos(i * 1.05) * 0.09, y + 0.2, z + Math.sin(i * 1.05) * 0.09, [1.3, 0.7, 0.9], 0); },
    ...row(-0.9, 0.9, 5, (x, i) => { for (let k = 0; k < 4; k++) b.beam([x, S.eave - 0.05 - k * 0.13, -S.d / 2], [x + (k % 2 ? 0.03 : -0.03), S.eave - 0.16 - k * 0.13, -S.d / 2], 0.05, i % 2 ? '#b9452f' : '#cc5238', 5); }),
  ]);
  disc(b, 0.28, 0.3, IRON, -0.6, 0.95, -0.7, 10, 0.2);
  disc(b, 0.25, 0.03, CORN[0], -0.6, 1.1, -0.7);
}

/** Pumpkin and coconut sweets, guava paste, cheese and jars. */
function sweets(b: Brush, fill: number): void {
  const y = S.counter + 0.04;
  const z = S.d / 2 - 0.2;
  const tray = (x: number, color: string, shape: 'cube' | 'ball'): void => {
    b.box(0.46, 0.04, 0.4, WOOD[0], x, y + 0.02, z);
    for (let i = 0; i < 9; i++) {
      const px = x - 0.14 + (i % 3) * 0.14;
      const pz = z - 0.12 + Math.floor(i / 3) * 0.12;
      if (shape === 'cube') b.box(0.095, 0.08, 0.085, color, px, y + 0.08, pz, 0.08);
      else b.ball(0.058, color, px, y + 0.09, pz, [1, 0.8, 1], 0, 0.08);
    }
  };
  some(fill, [
    () => tray(-1.02, SWEET[1], 'cube'),
    () => tray(0, SWEET[2], 'ball'),
    () => tray(-0.51, SWEET[3], 'ball'),
    () => tray(0.51, SWEET[0], 'cube'),
    () => { disc(b, 0.2, 0.13, CHEESE, 1.05, y + 0.07, z, 12); disc(b, 0.15, 0.1, '#e8b94e', 1.05, y + 0.19, z, 12); },
    ...row(-1, 1, 8, (x, i) => { disc(b, 0.09, 0.2, [SWEET[1], SWEET[3], '#f3cf5a', '#7d2f4d'][i % 4]!, x, 0.9, -S.d / 2 + 0.25, 8); disc(b, 0.095, 0.05, WHITE, x, 1.02, -S.d / 2 + 0.25, 8, 0.11); }),
  ]);
}

/** Hot ginger drink, coffee, cachaça and corn beer. */
function drinks(b: Brush, fill: number): void {
  const y = S.counter + 0.04;
  const z = S.d / 2 - 0.2;
  // The pot stays hot on a clay brazier.
  disc(b, 0.2, 0.16, CLAY, -0.8, y + 0.08, z, 9, 0.16);
  disc(b, 0.23, 0.26, '#d8794a', -0.8, y + 0.29, z, 11, 0.18);
  disc(b, 0.2, 0.03, '#7a2d1c', -0.8, y + 0.42, z, 11);
  b.beam([-0.75, y + 0.4, z], [-0.55, y + 0.68, z + 0.05], 0.018, WOOD[2], 4);
  some(fill, [
    ...row(-0.4, 0.05, 4, (x) => { disc(b, 0.05, 0.09, CLAY, x, y + 0.045, z + 0.13, 7); }),
    // The coffee pot.
    () => { disc(b, 0.08, 0.26, BLUE, 0.3, y + 0.13, z, 9, 0.12); disc(b, 0.03, 0.04, BLUE, 0.3, y + 0.28, z, 6); b.beam([0.38, y + 0.08, z], [0.5, y + 0.23, z], 0.02, BLUE, 5); },
    ...row(0.62, 1.15, 4, (x, i) => bottle(b, x, y, z - 0.05, i % 2 ? '#4f7f4a' : '#e6cf96', 1.15)),
    ...row(-0.4, 0, 3, (x) => { disc(b, 0.05, 0.09, WHITE, x, y + 0.045, z - 0.1, 7); }),
  ]);
  b.at(0.55, 1.08, -S.d / 2 + 0.25, 0, () => {
    b.add(new THREE.CylinderGeometry(0.26, 0.26, 0.62, 10).rotateZ(Math.PI / 2), OLD_WOOD[0], 0.08);
    for (const s of [-0.2, 0.2]) b.add(new THREE.CylinderGeometry(0.272, 0.272, 0.05, 10).rotateZ(Math.PI / 2).translate(s, 0, 0), IRON);
  });
  for (const x of [-0.7, -0.25]) { b.ball(0.17, CLAY, x, 0.95, -0.7, [1, 1.05, 1]); b.beam([x, 1.08, -0.7], [x, 1.25, -0.7], 0.055, CLAY, 7); }
}

const stallPiece = (type: FeastPieceType, name: string, keeper: Post['role'], main: string, second: string, roof: 'straw' | 'cloth', goods: (b: Brush, fill: number) => void): FeastPiece => ({
  type,
  name,
  width: 3.4,
  depth: 2.8,
  parts: (fill) => [{ draw: (b) => { stall(b, main, second, roof); goods(b, fill); } }, lamps(lampSpots)],
  posts: [{ x: 0.1, y: 0, z: -0.05, turn: 0, role: keeper, gesture: 'serve' }, { x: -0.5, y: 0, z: 1.75, turn: Math.PI, role: 'neighbour', gesture: 'stand' }],
  lights: below(lampSpots),
  entry: { x: 0, z: 1.8 },
});
export const foodStall = stallPiece('food-stall', 'Barraca de comida', 'cook', RED, GOLD, 'straw', savoury);
export const sweetStall = stallPiece('sweet-stall', 'Barraca de doces', 'stall-keeper', PINK, TEAL, 'cloth', sweets);
export const drinkStall = stallPiece('drink-stall', 'Barraca de quentão', 'stall-keeper', TEAL, GOLD, 'cloth', drinks);

const A = { w: 4.4, d: 2.2, h: 0.55, z: -0.75, eave: 3.25 } as const;
const auctionLamps: readonly Vec3[] = [[-1.5, A.eave - 0.05, 0.2], [0, A.eave - 0.05, 0.2], [1.5, A.eave - 0.05, 0.2]];

function platform(b: Brush, w: number, d: number, h: number, z: number): void {
  const n = Math.round(w / 0.3);
  for (let i = 0; i < n; i++) b.box(w / n - 0.02, 0.09, d, WOOD[i % 3]!, -w / 2 + (w / n) * (i + 0.5), h - 0.045, z, 0.06);
  for (const s of [-1, 1]) b.box(w, 0.14, 0.1, DARK_WOOD, 0, h - 0.16, z + s * (d / 2 - 0.08));
  for (const x of [-1, 0, 1]) for (const s of [-1, 1]) b.box(0.14, h, 0.14, DARK_WOOD, x * (w / 2 - 0.1), h / 2 - 0.05, z + s * (d / 2 - 0.1));
}

function auctionStand(b: Brush, fill: number): void {
  const { w, d, h, z, eave } = A;
  platform(b, w, d, h, z);
  b.box(1, 0.27, 0.4, WOOD[1], 1.6, 0.13, z + d / 2 + 0.2);
  for (const x of [-1, 1]) for (const s of [-1, 1]) b.post(0.07, eave - h + 0.1, DARK_WOOD, x * (w / 2 - 0.1), h, z + s * (d / 2 - 0.12), 6);
  for (const s of [-1, 1]) {
    b.beam([-w / 2, eave, z + s * (d / 2 - 0.12)], [w / 2, eave, z + s * (d / 2 - 0.12)], 0.055, WOOD[0]);
    b.slope([-w / 2 - 0.3, eave + 0.85, z], [w + 0.6, 0, 0], [0, -1.02, s * (d / 2 + 0.25)], STRAW, 'straw');
    // Palm leaves tied to the posts.
    for (let i = 0; i < 7; i++) {
      const a = -0.9 + i * 0.3;
      b.triangles([s * (w / 2 - 0.1), 2.2, z + d / 2, s * (w / 2 - 0.1) + Math.sin(a) * 0.62, 2.35 + Math.cos(a) * 0.55, z + d / 2 + 0.12, s * (w / 2 - 0.1) + Math.sin(a + 0.16) * 0.5, 2.28 + Math.cos(a + 0.16) * 0.5, z + d / 2 + 0.05], LEAF[i % 3]!, 0.1);
    }
  }
  // A long table in a white cloth, where the gifts wait.
  const y = h + 0.86;
  const t = z + 0.25;
  b.box(3, 0.06, 0.8, WHITE, -0.35, y - 0.03, t, 0.01).box(3.02, 0.42, 0.03, WHITE, -0.35, y - 0.24, t + 0.4, 0.02);
  for (let i = 0; i < 15; i++) b.triangles([-1.85 + i * 0.2, y - 0.4, t + 0.42, -1.65 + i * 0.2, y - 0.4, t + 0.42, -1.75 + i * 0.2, y - 0.53, t + 0.42], i % 2 ? RED : WHITE, 0.02);
  for (const x of [-1.7, 1]) for (const s of [-0.3, 0.3]) b.box(0.08, 0.8, 0.08, DARK_WOOD, x, h + 0.4, t + s);
  some(fill, [
    // A roast suckling pig with a lemon in its mouth.
    () => { b.box(0.85, 0.05, 0.42, WOOD[2], -0.35, y + 0.03, t).ball(0.17, '#c06f35', -0.4, y + 0.19, t, [1.8, 0.85, 0.95]).ball(0.115, '#c98042', -0.02, y + 0.21, t, [1.1, 1, 1]).ball(0.045, '#e8d84a', 0.12, y + 0.18, t, [1, 1, 1], 0); for (const s of [-1, 1]) b.ball(0.05, '#a85c2a', -0.06, y + 0.33, t + s * 0.07, [0.6, 1.1, 1], 0).ball(0.06, '#a85c2a', -0.12, y + 0.08, t + s * 0.14, [1.8, 0.7, 0.8], 0); },
    () => cake(b, 0.5, y, t + 0.05, 0.22, '#f0b8c4'),
    () => { basket(b, -1.2, y, t, 0.23); ([['#ee8d28', 0], ['#e0402c', 1.6], ['#f0c23b', 3.1], ['#7a9c3a', 4.6]] as const).forEach(([c, a]) => b.ball(0.1, c, -1.2 + Math.cos(a) * 0.11, y + 0.3, t + Math.sin(a) * 0.11)); },
    () => { for (const [x, s] of [[-1.62, 1.3], [0.88, 1.35]] as const) { bottle(b, x, y, t + 0.12, '#4f7f4a', s); b.add(new THREE.TorusGeometry(0.055, 0.02, 4, 7).rotateX(Math.PI / 2).translate(x, y + 0.32, t + 0.12), RED); } },
    () => { disc(b, 0.21, 0.13, CHEESE, 0.92, y + 0.07, t - 0.17, 12); disc(b, 0.17, 0.12, CHEESE, 0.92, y + 0.19, t - 0.17, 12); },
    // Hanging at the back: hams, a bunch of bananas, a quilt.
    () => { for (const x of [-1.5, -1.05]) b.beam([x, eave, z - 0.85], [x, eave - 0.3, z - 0.85], 0.02, STRAW[2], 3).ball(0.17, '#c07a42', x, eave - 0.5, z - 0.85, [0.85, 1.3, 0.75]); },
    () => { for (let i = 0; i < 24; i++) b.box(0.2, 0.2, 0.03, CLOTH[(i * 5 + Math.floor(i / 6)) % 6]!, 0.2 + (i % 6) * 0.2, eave - 0.3 - Math.floor(i / 6) * 0.2, z - 0.95, 0.03); },
    () => { b.beam([-0.45, eave, z - 0.85], [-0.45, eave - 0.75, z - 0.85], 0.035, LEAF[2], 5); for (let i = 0; i < 18; i++) { const a = i * 1.05; b.beam([-0.45, eave - 0.3 - Math.floor(i / 6) * 0.18, z - 0.85], [-0.45 + Math.cos(a) * 0.19, eave - 0.2 - Math.floor(i / 6) * 0.18, z - 0.85 + Math.sin(a) * 0.19], 0.04, CORN[i % 3]!, 5); } },
  ]);
}

export const auction: FeastPiece = {
  type: 'auction',
  name: 'Leilão de prendas',
  width: 5,
  depth: 6,
  parts: (fill) => [
    { draw: (b) => b.at(0, 0, -1, 0, () => auctionStand(b, fill)) },
    { draw: (b) => { bench(b, -1.1, 1.35, 1.7); bench(b, 1.1, 1.35, 1.7); bench(b, -1.1, 2.3, 1.7); bench(b, 1.1, 2.3, 1.7); } },
    lamps(auctionLamps.map(([x, y, z]) => [x, y, z - 1])),
  ],
  posts: [
    { x: 1.65, y: A.h, z: -1.2, turn: 0, role: 'auctioneer', gesture: 'call' },
    { x: -0.4, y: A.h, z: -2.1, turn: 0, role: 'stall-keeper', gesture: 'serve' },
    { x: 1.5, y: 0, z: 2.85, turn: Math.PI, role: 'farmer', gesture: 'clap' },
    { x: -1.4, y: 0, z: 2.85, turn: Math.PI, role: 'neighbour', gesture: 'stand' },
  ],
  lights: below(auctionLamps.map(([x, y, z]) => [x, y, z - 1])),
  entry: { x: 0, z: 3 },
};

const stageLamps: readonly Vec3[] = [[-1.6, 2.85, 0.75], [0, 2.62, 0.75], [1.6, 2.85, 0.75]];

/** "Tablado da viola": a low stage with a cloth behind it. */
export const musicStage: FeastPiece = {
  type: 'music-stage',
  name: 'Tablado da viola',
  width: 4.2,
  depth: 3.2,
  parts: (fill) => [
    { draw: (b) => {
      const h = 0.45;
      platform(b, 3.8, 2.3, h, -0.25);
      b.box(0.9, 0.22, 0.36, WOOD[1], 0, 0.11, 1.08);
      for (const s of [-1, 1]) {
        b.post(0.065, 2.75, DARK_WOOD, s * 1.8, h, -1.3, 6).post(0.06, 2.5, DARK_WOOD, s * 1.8, h, 0.75, 6);
        b.beam([s * 1.8, 3.1, -1.3], [s * 1.8, 2.88, 0.75], 0.04, WOOD[0]);
      }
      b.beam([-1.95, 3.1, -1.3], [1.95, 3.1, -1.3], 0.05, WOOD[0]);
      // Printed cotton behind them, in broad panels.
      const n = 9;
      for (let i = 0; i < n; i++) {
        const x = -1.7 + (3.4 / n) * (i + 0.5);
        b.box(3.4 / n + 0.01, 2.2, 0.05, i % 2 ? RED : '#c02c2a', x, 1.92, -1.28 + (i % 2) * 0.04, 0.01);
        for (let j = 0; j < 5; j++) posy(b, x, 1.1 + j * 0.42 + (i % 2) * 0.2, -1.22, j % 2 ? GOLD : WHITE, 0.42);
      }
      for (const x of [-0.95, 0, 0.95]) { disc(b, 0.17, 0.05, WOOD[2], x, h + 0.45, -0.75, 9); for (let i = 0; i < 3; i++) b.beam([x, h + 0.44, -0.75], [x + Math.cos(i * 2.1) * 0.18, h, -0.75 + Math.sin(i * 2.1) * 0.18], 0.025, DARK_WOOD); }
      for (const s of [-1, 1]) { disc(b, 0.16, 0.3, CLAY, s * 1.55, h + 0.15, 0.6, 8, 0.12); posy(b, s * 1.55, h + 0.4, 0.6, s < 0 ? GOLD : PINK, 0.9); }
    } },
    { draw: (b) => {
      bunting(b, [-1.8, 2.9, 0.78], [1.8, 2.9, 0.78], 0.3, 0.3, 0.22);
      if (fill > 0.4) for (const s of [-1, 1]) bunting(b, [s * 1.8, 3.08, -1.3], [s * 1.8, 2.9, 0.75], 0.22, 0.3, 0.22);
    }, as: 'hanging', sway: (x, _y, z) => (Math.abs(x) > 1.7 ? 0 : 0.7) + (z < 0.6 && z > -1.2 ? 0.4 : 0) },
    lamps(stageLamps),
  ],
  posts: [
    { x: -0.85, y: 0.45, z: -0.1, turn: 0.25, role: 'violeiro', gesture: 'play' },
    { x: 0, y: 0.45, z: -0.25, turn: 0, role: 'second-viola', gesture: 'play' },
    { x: 0.9, y: 0.45, z: -0.1, turn: -0.25, role: 'accordion', gesture: 'squeeze' },
  ],
  lights: below(stageLamps),
  entry: { x: 0, z: 1.6 },
};

/** The radius of the ring of posts around the mast. */
const RING = 5.6;
const RAYS = 8;
const ringPost = (i: number): Vec3 => [Math.cos(((i + 0.5) / RAYS) * Math.PI * 2) * RING, 2.95, Math.sin(((i + 0.5) / RAYS) * Math.PI * 2) * RING];
const mastLamps: readonly Vec3[] = Array.from({ length: RAYS }, (_, i) => { const [x, y, z] = ringPost(i); return [x * 0.93, y - 0.02, z * 0.93]; });

/** "Mastro da festa": the saint's banner on a pole and paper flags all around, high enough to walk under. */
export const feastMast: FeastPiece = {
  type: 'feast-mast',
  name: 'Mastro e bandeirinhas',
  width: 12,
  depth: 12,
  parts: (fill) => [
    { draw: (b) => {
      for (let i = 0; i < 9; i++) b.ball(0.2, STONE[i % 3]!, Math.cos(i * 0.7) * 0.4, 0.08, Math.sin(i * 0.7) * 0.4, [1, 0.8, 1], 0);
      const n = 14;
      for (let i = 0; i < n; i++) b.post(0.085, 6.4 / n, i % 2 ? WHITE : i % 4 ? RED : BLUE, 0, (i * 6.4) / n, 0, 7);
      // What the farms gave, tied to the mast so that next year gives again.
      for (let i = 0; i < 8; i++) b.beam([0, 2.3, 0], [Math.cos(i * 0.785) * 0.2, 1.98, Math.sin(i * 0.785) * 0.2], 0.05, CORN[i % 3]!, 5);
      for (let i = 0; i < 6; i++) b.ball(0.09, '#ee8d28', Math.cos(i * 1.05) * 0.14, 1.75 + (i % 2) * 0.12, Math.sin(i * 1.05) * 0.14, [1, 1, 1], 0);
      for (const y of [5.2, 5.75]) posy(b, 0, y, 0, y > 5.5 ? PINK : GOLD, 1.1);
      // The painted saint: a boy with a lamb, in a frame of flowers.
      b.box(1.1, 1.35, 0.06, WHITE, 0, 7.1, 0).box(0.94, 1.19, 0.09, '#8fc0e0', 0, 7.1, 0);
      for (const s of [-1, 1]) {
        b.box(0.36, 0.6, 0.03, RED, 0.02, 6.86, s * 0.06).box(0.18, 0.32, 0.03, '#a8683f', -0.02, 7, s * 0.075).ball(0.12, SKIN[2], 0, 7.33, s * 0.06, [1, 1.1, 0.4]).ball(0.14, '#5a3a24', 0, 7.38, s * 0.05, [1.05, 1, 0.35]);
        b.ball(0.12, WHITE, 0.22, 6.98, s * 0.09, [1.3, 0.9, 0.5]).add(new THREE.TorusGeometry(0.2, 0.025, 4, 12).translate(0, 7.36, s * 0.055), GOLD);
      }
      for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; b.ball(0.085, FLOWERS[i % 4]!, Math.max(-0.55, Math.min(0.55, Math.cos(a) * 0.8)), 7.1 + Math.max(-0.68, Math.min(0.68, Math.sin(a) * 0.95)), 0, [1, 1, 1], 0); }
      for (let i = 0; i < RAYS; i++) { const [x, y, z] = ringPost(i); b.post(0.06, y + 0.1, DARK_WOOD, x, 0, z, 6).ball(0.09, FLOWERS[i % 4]!, x, y + 0.14, z, [1, 1, 1], 0); }
    } },
    { draw: (b) => {
      for (let i = 0; i < RAYS; i++) {
        if (fill >= 0.5 || i % 2 === 0) bunting(b, [0, 5.4, 0], ringPost(i), 0.45, 0.36, 0.27);
        if (fill > 0.2) bunting(b, ringPost(i), ringPost(i + 1), 0.4, 0.36, 0.25);
      }
    }, as: 'hanging', sway: (x, _y, z) => Math.sin(Math.min(1, Math.hypot(x, z) / RING) * Math.PI) * 1.2 },
    lamps(mastLamps.filter((_, i) => fill >= 0.5 || i % 2 === 0)),
  ],
  posts: [],
  lights: [[0, 3.2, 0]],
  entry: { x: 0, z: 1 },
};

/** "Fogueira da festa": logs stacked in a square, taller than a man. */
export const feastBonfire: FeastPiece = {
  type: 'feast-bonfire',
  name: 'Fogueira da festa',
  width: 2.8,
  depth: 2.8,
  parts: (fill) => {
    const layers = 4 + Math.round(fill * 5);
    const top = layers * 0.2;
    return [
      { draw: (b) => {
        disc(b, 1.2, 0.05, '#4a3a30', 0, 0.02, 0, 14);
        for (let i = 0; i < 16; i++) b.ball(0.17, STONE[i % 3]!, Math.cos(i * 0.393) * 1.24, 0.08, Math.sin(i * 0.393) * 1.24, [1, 0.8, 1], 0);
        for (let i = 0; i < layers; i++) {
          const half = 0.78 - (i / 9) * 0.34;
          for (const s of [-1, 1]) {
            const a: Vec3 = i % 2 ? [-half - 0.16, 0.13 + i * 0.2, s * half] : [s * half, 0.13 + i * 0.2, -half - 0.16];
            const c: Vec3 = i % 2 ? [half + 0.16, 0.13 + i * 0.2, s * half] : [s * half, 0.13 + i * 0.2, half + 0.16];
            b.beam(a, c, 0.115, pick(b, OLD_WOOD), 6);
          }
        }
        for (let i = 0; i < 4; i++) b.beam([Math.cos(i * 1.57 + 0.4) * 0.4, 0.05, Math.sin(i * 1.57 + 0.4) * 0.4], [0, top + 0.35, 0], 0.07, '#5a4030');
      } },
      { draw: (b) => { flames(b, 0, 0.15, 0, 0.8, 1 + fill * 1.2); flames(b, 0, top * 0.8, 0, 0.52, 1.7); }, as: 'flame' },
    ];
  },
  posts: [],
  lights: [[0, 1.8, 0]],
  entry: { x: 0, z: 1.6 },
};

/** "Cruzeiro": the big cross of the square, with the things of the Passion. */
export const waysideCross: FeastPiece = {
  type: 'wayside-cross',
  name: 'Cruzeiro',
  width: 2.4,
  depth: 2.4,
  parts: (fill) => [
    { draw: (b) => {
      footing(b, 2, 2, 0.25);
      b.box(1.35, 0.32, 1.35, STONE[2], 0, 0.4, 0).box(0.85, 0.35, 0.85, STONE[0], 0, 0.72, 0);
      cross(b, 0, 0.85, 0, 4.2, DARK_WOOD, 0.2);
      // Ladder and lance, and the cloth over the arms.
      b.beam([-0.5, 0.88, 0.14], [-0.12, 3.5, 0.14], 0.03, WOOD[2], 4).beam([-0.24, 0.88, 0.14], [0.14, 3.5, 0.14], 0.03, WOOD[2], 4);
      for (let i = 0; i < 8; i++) b.beam([-0.45 + i * 0.048, 1.2 + i * 0.3, 0.14], [-0.19 + i * 0.048, 1.2 + i * 0.3, 0.14], 0.02, WOOD[0], 4);
      b.beam([0.52, 0.88, 0.14], [0.2, 3.6, 0.14], 0.025, WOOD[1], 4).add(new THREE.ConeGeometry(0.06, 0.24, 4).translate(0.19, 3.7, 0.14), '#aeb4b6');
      b.ball(0.12, GOLD, 0, 5.12, 0, [1.3, 0.8, 0.5], 0).add(new THREE.TorusGeometry(0.17, 0.03, 4, 9).translate(0, 3.7, 0.15), OLD_WOOD[1]);
      for (let i = 0; i < Math.round(4 + fill * 8); i++) posy(b, Math.cos(i * 0.9) * 0.62, 0.62, Math.sin(i * 0.9) * 0.62, FLOWERS[i % 4]!, 0.65);
    } },
    { draw: (b) => { for (const s of [-1, 1]) b.triangles([s * 1.05, 3.85, 0.13, s * 0.6, 3.85, 0.13, s * 0.98, 2.75, 0.17, s * 0.6, 3.85, 0.13, s * 0.72, 2.95, 0.17, s * 0.98, 2.75, 0.17], WHITE, 0.02); b.triangles([-0.6, 3.85, 0.13, 0.6, 3.85, 0.13, 0, 3.55, 0.16], WHITE, 0.02); }, as: 'hanging', sway: (_x, y) => Math.max(0, 3.85 - y) },
    { draw: (b) => { for (let i = 0; i < 5; i++) b.box(0.05, 0.16, 0.05, WHITE, -0.4 + i * 0.2, 0.64, 0.55).ball(0.035, '#ffc642', -0.4 + i * 0.2, 0.76, 0.55, [0.8, 1.5, 0.8], 0); }, as: 'glow' },
  ],
  posts: [],
  lights: [[0, 1.1, 0.9]],
  entry: { x: 0, z: 1.5 },
};

/** "Presépio": a straw hut with clay figures, where the folia sings and says goodbye. */
export const nativity: FeastPiece = {
  type: 'nativity',
  name: 'Presépio',
  width: 2.4,
  depth: 1.8,
  parts: () => [
    { shape: () => nativityImages().translate(0, 0.625, 0) },
    { draw: (b) => {
      b.box(2, 0.56, 1.3, OLD_WOOD[1], 0, 0.28, 0).box(2.04, 0.34, 1.34, WHITE, 0, 0.42, 0, 0.02).box(1.96, 0.05, 1.26, LEAF[1], 0, 0.6, 0, 0.1);
      for (const s of [-1, 1]) for (const [z, h] of [[-0.42, 0.92], [0.04, 1.12]] as const) b.post(0.035, h, DARK_WOOD, s * 0.62, 0.6, z);
      b.box(1.24, 0.75, 0.04, WOOD[1], 0, 0.98, -0.44);
      // Short in front, so that who looks from above sees the images.
      b.slope([-0.78, 1.92, -0.1], [1.56, 0, 0], [0, -0.2, 0.22], STRAW, 'straw').slope([-0.78, 1.92, -0.1], [1.56, 0, 0], [0, -0.48, -0.52], STRAW, 'straw');
      // The star, with its tail.
      for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + Math.PI / 2; b.triangles([Math.cos(a) * 0.24, 2.2 + Math.sin(a) * 0.24, 0.06, Math.cos(a + 0.63) * 0.1, 2.2 + Math.sin(a + 0.63) * 0.1, 0.06, 0, 2.2, 0.1, Math.cos(a) * 0.24, 2.2 + Math.sin(a) * 0.24, 0.06, 0, 2.2, 0.1, Math.cos(a - 0.63) * 0.1, 2.2 + Math.sin(a - 0.63) * 0.1, 0.06], GOLD, 0.05); }
      b.triangles([0.1, 2.25, 0.04, 0.08, 2.1, 0.04, 0.72, 2.42, 0], '#ffe27a').beam([0, 1.85, 0], [0, 2.2, 0.03], 0.012, DARK_WOOD);
      for (let i = 0; i < 9; i++) posy(b, -0.92 + i * 0.23, 0.64, 0.6, FLOWERS[i % 4]!, 0.42);
      for (const s of [-1, 1]) posy(b, s * 0.72, 1.62, 0.12, s < 0 ? PINK : GOLD, 0.7);
    } },
    { draw: (b) => { for (const s of [-1, 1]) b.box(0.045, 0.17, 0.045, WHITE, s * 0.93, 0.7, 0.44).ball(0.034, '#ffc642', s * 0.93, 0.83, 0.44, [0.8, 1.6, 0.8], 0); }, as: 'glow' },
  ],
  posts: [],
  lights: [[0, 1.05, 0.8]],
  entry: { x: 0, z: 1.2 },
};
