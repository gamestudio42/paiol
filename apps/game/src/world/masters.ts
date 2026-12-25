import * as THREE from 'three';
import type { Builder } from './builder';
import { shelter, table } from './shop-kit';
import { BLUE, DARK_WOOD, INSIDE, OLD_WOOD, PAINT, PANE, STONE, TILE, WOOD } from './palette';

const IRON = '#565b60';
const STEEL = '#8a9296';
const HIDES = ['#b9804f', '#9a6238', '#cfa071', '#7d4a2b'] as const;
const LEATHERS = ['#7a4526', '#5a3420', '#9a5c32', '#3b2a20'] as const;
const MEAT = '#b8413a';
const FAT = '#f3ddc4';

/** A board hung from the front of the roof, with the thing they make drawn on it: few people read. */
function sign(b: Builder, x: number, y: number, z: number, draw: () => void): void {
  for (const s of [-0.32, 0.32]) b.beam([x + s, y + 0.3, z], [x + s, y + 0.62, z], 0.014, IRON, 4);
  b.box(0.98, 0.66, 0.06, '#8f3b2c', x, y, z, 0.01).box(0.86, 0.54, 0.08, '#fbf4e4', x, y, z, 0.01);
  b.at(x, y, z + 0.05, 0, draw);
}

/** A room with walls on three sides and a counter's width of a fourth. */
function room(b: Builder, [w, back, front, h]: readonly [number, number, number, number], wall: string, band: string, side: number): void {
  const deep = front - back;
  b.box(w, h, 0.18, wall, 0, h / 2, back, 0.015).box(w + 0.02, 0.5, 0.2, band, 0, 0.25, back - 0.01);
  for (const s of [-1, 1]) {
    b.box(0.18, h, deep, wall, s * (w / 2), h / 2, (front + back) / 2, 0.015).box(0.2, 0.5, deep + 0.02, band, s * (w / 2 + 0.005), 0.25, (front + back) / 2);
    b.box(side, h, 0.18, wall, s * (w / 2 - side / 2), h / 2, front, 0.015).box(side + 0.02, 0.5, 0.22, band, s * (w / 2 - side / 2), 0.25, front);
    b.box(0.13, h, 0.25, band, s * (w / 2 - side), h / 2, front);
  }
  b.box(w - side * 2 + 0.1, 0.15, 0.25, band, 0, h - 0.1, front).box(w - 0.1, 0.05, deep - 0.1, WOOD[1], 0, 0.03, (front + back) / 2);
  shelter(b, 0, (front + back) / 2, w, deep + 0.1, 'tile');
}

export function smithy(b: Builder): void {
  shelter(b, 0, -0.75, 5, 2.8, 'tile');
  // A wall of stone behind the fire, and the forge with its hood and chimney.
  for (let y = 0; y < 5; y++) for (let i = 0; i < 9; i++) b.box(0.54, 0.4, 0.3, STONE[(i * 2 + y) % 3]!, -2.2 + i * 0.55 + (y % 2) * 0.12 - 0.06, 0.2 + y * 0.4, -2.05, 0.06);
  b.at(-1.75, 0, -1.35, 0, () => {
    b.box(1.35, 0.8, 1.05, STONE[1], 0, 0.4, 0, 0.05).box(1.45, 0.1, 1.15, STONE[2], 0, 0.84, 0).box(0.55, 0.35, 0.06, INSIDE, 0, 0.35, 0.53, 0);
    b.box(0.85, 0.08, 0.65, '#1f120c', 0, 0.9, 0.05, 0).box(0.62, 0.09, 0.45, '#f0702a', 0, 0.95, 0.05, 0.1).box(0.34, 0.09, 0.24, '#ffb32e', 0.03, 1, 0.07, 0.1);
    for (let i = 0; i < 9; i++) b.ball(0.07, i % 3 ? '#33251f' : '#d8512a', -0.38 + (i % 5) * 0.19, 0.96, i < 5 ? -0.24 : 0.32, [1, 0.8, 1], 0);
    b.add(new THREE.CylinderGeometry(0.32, 0.86, 0.75, 4).rotateY(Math.PI / 4).translate(0, 2, -0.12), '#a35c3a').box(0.5, 1.9, 0.5, TILE[1], 0, 3.05, -0.12, 0.05).box(0.62, 0.12, 0.62, TILE[4], 0, 4, -0.12);
    b.box(0.08, 0.8, 0.08, IRON, 0.56, 1.3, 0.4).box(0.08, 0.8, 0.08, IRON, -0.56, 1.3, 0.4);
  });
  // The bellows, with the pole that works them.
  b.at(-0.62, 0.95, -1.4, 0, () => {
    b.add(new THREE.CylinderGeometry(0.34, 0.34, 0.34, 9).scale(1.25, 1, 0.75), LEATHERS[0]);
    for (const y of [-0.18, 0, 0.18]) b.add(new THREE.CylinderGeometry(0.37, 0.37, 0.05, 9).scale(1.25, 1, 0.75).translate(0, y, 0), WOOD[1]);
    b.beam([-0.4, -0.05, 0], [-0.62, -0.05, 0.1], 0.05, IRON).beam([0.35, 0.2, 0], [0.35, 1.05, 0.1], 0.02, DARK_WOOD, 4).beam([-0.35, 1.05, 0.1], [0.75, 1.05, 0.1], 0.035, WOOD[0]);
    for (const s of [-0.3, 0.3]) b.box(0.08, 0.78, 0.4, DARK_WOOD, s, -0.56, 0);
  });
  // The anvil on its stump, with a plough blade still red.
  b.post(0.32, 0.55, OLD_WOOD[1], 0.35, 0, -0.75, 9);
  b.box(0.3, 0.12, 0.24, IRON, 0.35, 0.61, -0.75).box(0.2, 0.12, 0.15, IRON, 0.35, 0.72, -0.75).box(0.55, 0.14, 0.24, '#6b7074', 0.35, 0.84, -0.75);
  b.add(new THREE.ConeGeometry(0.1, 0.34, 7).rotateZ(Math.PI / 2).translate(-0.08, 0.85, -0.75), '#6b7074').box(0.32, 0.05, 0.12, '#f0702a', 0.42, 0.935, -0.72, 0.08);
  // Water to cool the iron, and coal.
  b.box(1, 0.4, 0.45, WOOD[0], 1.55, 0.22, -0.35).box(0.86, 0.06, 0.32, '#5f8fa3', 1.55, 0.41, -0.35, 0.02);
  for (let i = 0; i < 16; i++) b.ball(0.13, '#2c2724', 2 - (i % 4) * 0.2, 0.1 + Math.floor(i / 8) * 0.15, -1.75 + Math.floor((i % 8) / 4) * 0.22, [1, 0.8, 1], 0);
  // Good tools on the wall: hoes, sickles and tongs.
  b.box(2.9, 0.1, 0.08, DARK_WOOD, 0.85, 1.92, -1.86);
  for (let i = 0; i < 8; i++) {
    const x = -0.42 + i * 0.36;
    b.beam([x, 1.88, -1.82], [x, 0.98, -1.82], 0.022, WOOD[i % 3]!, 4);
    if (i % 3 === 0) b.box(0.24, 0.2, 0.04, STEEL, x, 1, -1.8);
    else if (i % 3 === 1) b.add(new THREE.TorusGeometry(0.15, 0.022, 4, 9, 3.6).translate(x + 0.1, 1.02, -1.8), STEEL);
    else b.box(0.1, 0.3, 0.05, IRON, x, 0.98, -1.8).box(0.2, 0.07, 0.05, IRON, x, 1.1, -1.8);
  }
  // Outside: a cart wheel getting its iron ring, a plough and horseshoes along the beam.
  b.at(-2.05, 0.1, 1.45, 0, () => {
    b.add(new THREE.TorusGeometry(0.68, 0.055, 5, 18).rotateX(Math.PI / 2), IRON).add(new THREE.TorusGeometry(0.6, 0.06, 5, 18).rotateX(Math.PI / 2), WOOD[0]).add(new THREE.CylinderGeometry(0.13, 0.13, 0.2, 9), DARK_WOOD);
    for (let i = 0; i < 4; i++) b.add(new THREE.BoxGeometry(1.15, 0.06, 0.08).rotateY((i * Math.PI) / 4), WOOD[2]);
  });
  b.at(2.05, 0, 1.45, -0.5, () => {
    b.beam([-0.75, 0.42, 0], [0.55, 0.5, 0], 0.06, WOOD[1]).beam([0.35, 0.48, 0], [0.9, 0.95, 0.16], 0.035, WOOD[2]).beam([0.35, 0.48, 0], [0.9, 0.95, -0.16], 0.035, WOOD[2]).beam([0.15, 0.48, 0], [0, 0.12, 0], 0.045, DARK_WOOD);
    b.add(new THREE.ConeGeometry(0.17, 0.55, 4).rotateZ(Math.PI / 2 + 0.35).translate(-0.22, 0.14, 0), STEEL);
  });
  for (let i = 0; i < 5; i++) b.add(new THREE.TorusGeometry(0.09, 0.024, 4, 9, 4.6).rotateZ(-0.75).translate(-1.7 + i * 0.3, 2.28, 0.74), STEEL);
  sign(b, 1.45, 1.93, 0.86, () => b.add(new THREE.TorusGeometry(0.16, 0.045, 5, 12, 4.7).rotateZ(-0.78), IRON));
}

/** A cut on its hook. Kept simple and round: it is a shop, and nothing else. */
function ham(b: Builder, x: number, y: number, z: number, size: number): void {
  b.beam([x, y, z], [x, y - 0.14, z], 0.013, IRON, 4);
  b.ball(0.17 * size, MEAT, x, y - 0.42 * size, z, [0.85, 1.3, 0.7], 1, 0.04).ball(0.13 * size, FAT, x + 0.05, y - 0.36 * size, z + 0.05, [0.8, 1.25, 0.6], 1, 0.03).beam([x, y - 0.12, z], [x, y - 0.27 * size, z], 0.03, FAT);
}
function links(b: Builder, x: number, y: number, z: number, n: number): void {
  for (let i = 0; i < n; i++) b.ball(0.055, i % 2 ? '#a3412f' : '#b8543a', x + Math.sin(i * 1.25) * 0.035, y - 0.07 - i * 0.115, z, [0.85, 1.25, 0.85], 1);
}

export function butchery(b: Builder): void {
  const front = 0.4;
  room(b, [4.6, -1.9, front, 2.42], '#f7f1e6', '#b23a30', 0.62);
  // Tiles behind, a rail with hooks, and the block in the middle of the room.
  for (let y = 0; y < 3; y++) for (let i = 0; i < 14; i++) b.box(0.29, 0.29, 0.02, (i + y) % 2 ? '#fbf8f0' : '#a9cfe0', -1.98 + i * 0.305, 0.72 + y * 0.305, -1.79, 0.02);
  b.beam([-2, 2.12, -1.4], [2, 2.12, -1.4], 0.03, IRON);
  [-1.6, -0.95, 1.05, 1.6].forEach((x, i) => ham(b, x, 2.1, -1.4, i % 2 ? 1 : 1.25));
  for (const [i, x] of [-0.4, -0.12, 0.2, 0.5].entries()) links(b, x, 2.1, -1.4, 5 + (i % 2) * 2);
  b.post(0.36, 0.75, OLD_WOOD[2], -0.8, 0, -1.4, 10).add(new THREE.CylinderGeometry(0.37, 0.37, 0.06, 10).translate(-0.8, 0.78, -1.4), '#e3bd86').box(0.26, 0.17, 0.02, STEEL, -0.72, 0.9, -1.4).box(0.05, 0.05, 0.22, DARK_WOOD, -0.9, 0.95, -1.4);
  // The counter in marble, with cuts on a tray, a scale and paper to wrap.
  b.box(3, 0.88, 0.5, '#f7f1e6', 0, 0.44, front - 0.08, 0.02).box(3.02, 0.2, 0.52, '#b23a30', 0, 0.12, front - 0.08).box(3.2, 0.09, 0.66, '#dfe3e0', 0, 0.93, front - 0.06, 0.03);
  b.box(0.85, 0.04, 0.4, WOOD[2], -0.85, 1, front - 0.05);
  for (let i = 0; i < 4; i++) b.ball(0.1, i % 2 ? MEAT : '#c9594d', -1.15 + i * 0.2, 1.07, front - 0.05, [0.9, 0.6, 1.3], 1).ball(0.05, FAT, -1.12 + i * 0.2, 1.12, front + 0.02, [1, 0.5, 1.6], 0);
  b.box(0.36, 0.2, 0.26, '#c9a56a', 1.15, 1.08, front - 0.05).add(new THREE.CylinderGeometry(0.09, 0.09, 0.4, 8).rotateZ(Math.PI / 2).translate(1.15, 1.24, front - 0.05), '#e8d3a5');
  b.beam([0.35, 2.3, front - 0.25], [0.35, 1.75, front - 0.25], 0.012, IRON, 3).add(new THREE.CylinderGeometry(0.13, 0.13, 0.06, 12).rotateX(Math.PI / 2).translate(0.35, 1.72, front - 0.25), '#d9ad45').add(new THREE.CylinderGeometry(0.19, 0.1, 0.07, 12).translate(0.35, 1.42, front - 0.25), '#d9ad45');
  for (const s of [-1, 1]) b.beam([0.35, 1.66, front - 0.25], [0.35 + s * 0.17, 1.45, front - 0.25], 0.007, '#c9992f', 3);
  b.box(0.16, 0.24, 0.16, PANE, -1.2, 1.95, front - 0.3, 0).add(new THREE.ConeGeometry(0.2, 0.13, 8).translate(-1.2, 2.13, front - 0.3), '#b08a3a');
  // A striped cloth over the front, and under it the sign.
  for (let i = 0; i < 12; i++) b.at(-1.76 + i * 0.32, 2.3, front + 0.62, 0, () => { b.add(new THREE.BoxGeometry(0.32, 0.03, 0.92).rotateX(0.36), i % 2 ? '#fbf4e4' : '#c8433a').box(0.32, 0.16, 0.025, i % 2 ? '#fbf4e4' : '#c8433a', 0, -0.24, 0.43); });
  for (const s of [-1, 1]) b.post(0.045, 2.1, DARK_WOOD, s * 1.86, 0, front + 1.02);
  sign(b, 0, 2.62, front + 0.75, () => {
    b.ball(0.13, '#8a4a2c', 0, -0.02, 0, [0.85, 1.2, 0.3], 1).ball(0.09, '#e2b894', 0, -0.14, 0.02, [1, 0.6, 0.3], 1);
    for (const s of [-1, 1]) b.beam([s * 0.08, 0.1, 0], [s * 0.22, 0.12, 0], 0.025, FAT).beam([s * 0.22, 0.12, 0], [s * 0.26, 0.2, 0], 0.018, FAT).ball(0.05, '#6d3a22', s * 0.15, 0.03, 0, [1.4, 0.6, 0.3], 0);
  });
  // A bench for whoever waits, and a clean bucket.
  b.box(1.1, 0.07, 0.32, WOOD[2], 1.75, 0.42, 1.7);
  for (const s of [-1, 1]) b.box(0.08, 0.42, 0.28, DARK_WOOD, 1.75 + s * 0.42, 0.21, 1.7);
  b.add(new THREE.CylinderGeometry(0.2, 0.15, 0.32, 9).translate(-2, 0.16, 1.4), WOOD[1]).add(new THREE.CylinderGeometry(0.17, 0.17, 0.02, 9).translate(-2, 0.3, 1.4), '#5f8fa3');
}

/** A hide laced in its frame to dry. */
function frame(b: Builder, color: string): void {
  for (const s of [-1, 1]) b.beam([s * 0.72, 0, 0], [s * 0.72, 1.85, 0], 0.045, WOOD[0]).beam([s * 0.72, 1.2, 0], [s * 0.72, 0, -0.5], 0.03, DARK_WOOD);
  for (const y of [0.32, 1.76]) b.beam([-0.82, y, 0], [0.82, y, 0], 0.04, WOOD[1]);
  const shape = new THREE.Shape();
  const edge: readonly (readonly [number, number])[] = [[-0.5, 0.45], [-0.36, 0.66], [-0.42, 1.1], [-0.55, 1.5], [-0.3, 1.5], [0, 1.64], [0.3, 1.5], [0.55, 1.5], [0.42, 1.1], [0.36, 0.66], [0.5, 0.45], [0.2, 0.56], [0, 0.46], [-0.2, 0.56]];
  edge.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
  b.add(new THREE.ExtrudeGeometry(shape, { depth: 0.035, bevelEnabled: false }).translate(0, 0, -0.02), color, 0.04);
  b.ball(0.2, FAT, 0.12, 1.12, 0.012, [1, 1.3, 0.08], 1, 0.02);
  for (const [x, y] of edge) b.beam([x, y, 0], [Math.abs(x) > 0.4 ? Math.sign(x) * 0.7 : x, Math.abs(x) > 0.4 ? y : y > 1 ? 1.74 : 0.34, 0], 0.008, '#e8d3a5', 3);
}

export function tannery(b: Builder): void {
  // The shelter with the beam where a hide is scraped, and leather ready on the rail.
  shelter(b, 1.6, -1, 3, 2.4, 'straw');
  b.beam([1.55, 0.95, -0.85], [1.55, 0.3, 0.05], 0.2, WOOD[0], 10);
  for (const s of [-1, 1]) b.beam([1.55, 0.85, -0.75], [1.55 + s * 0.3, 0, -0.85], 0.045, DARK_WOOD);
  b.add(new THREE.CylinderGeometry(0.235, 0.235, 0.8, 10, 1, true, Math.PI * 0.45, Math.PI * 1.1).rotateX(0.95).rotateY(Math.PI).translate(1.55, 0.66, -0.42), HIDES[2], 0.04);
  b.beam([0.35, 1.75, -1.75], [2.85, 1.75, -1.75], 0.04, DARK_WOOD);
  for (let i = 0; i < 5; i++) b.box(0.42, 0.95 + (i % 2) * 0.15, 0.05, LEATHERS[i % 3]!, 0.6 + i * 0.5, 1.24 - (i % 2) * 0.07, -1.75, 0.03);
  for (let i = 0; i < 4; i++) b.add(new THREE.CylinderGeometry(0.1, 0.1, 0.75, 8).rotateZ(Math.PI / 2).translate(2.45, 0.1 + (i === 3 ? 0.17 : 0), -0.35 + (i % 3) * 0.2 + (i === 3 ? 0.1 : 0)), LEATHERS[i % 3]!);
  // Three vats in the ground, each one darker, with a pole to stir.
  ([['#c79a5a', 0], ['#96602f', 1], ['#5d3419', 2]] as const).forEach(([color, i]) => {
    b.at(-2.55 + i * 1.32, 0, 0.75, 0, () => {
      b.add(new THREE.CylinderGeometry(0.6, 0.6, 0.42, 14, 1, true).translate(0, 0.21, 0), OLD_WOOD[i]!).add(new THREE.CylinderGeometry(0.54, 0.54, 0.02, 14).translate(0, 0.34, 0), color, 0.03);
      b.add(new THREE.TorusGeometry(0.59, 0.05, 4, 14).rotateX(Math.PI / 2).translate(0, 0.42, 0), WOOD[i]!).add(new THREE.TorusGeometry(0.615, 0.022, 4, 14).rotateX(Math.PI / 2).translate(0, 0.16, 0), IRON);
      b.ball(0.24, HIDES[i]!, 0.1, 0.34, -0.1, [1.2, 0.25, 0.8], 1);
    });
  });
  b.beam([-1.2, 0.3, 0.65], [-0.9, 1.5, 0.35], 0.028, WOOD[2]);
  // Bark of the barbatimão: the logs, and what was already ground.
  b.at(-2.2, 0, -0.55, 0, () => {
    for (let i = 0; i < 9; i++) b.add(new THREE.CylinderGeometry(0.13, 0.13, 0.95, 6, 1, true, 0, 3.6).rotateX(Math.PI / 2).rotateY(b.rng() * 0.3).translate(-0.35 + (i % 4) * 0.25, 0.13 + Math.floor(i / 4) * 0.17, 0), i % 2 ? '#8b4a30' : '#6f3b28');
    b.add(new THREE.ConeGeometry(0.42, 0.4, 9).translate(1.05, 0.2, 0.15), '#8f4a2e', 0.08);
  });
  b.at(-2.5, 0, -1.7, 0.1, () => frame(b, HIDES[2]));
  b.at(2.55, 0, 1.55, -0.28, () => frame(b, HIDES[0]));
  b.at(-0.8, 0, -1.7, -0.08, () => frame(b, HIDES[1]));
}

/** One shoe or boot with its toe to z. */
function shoe(b: Builder, x: number, y: number, z: number, color: string, boot: boolean, size = 1): void {
  b.box(0.095 * size, 0.03, 0.25 * size, '#3a2618', x, y + 0.015, z).ball(0.056 * size, color, x, y + 0.055 * size, z + 0.06 * size, [0.85, 0.75, 1.35], 1, 0.02);
  b.box(0.085 * size, (boot ? 0.25 : 0.09) * size, 0.1 * size, color, x, y + (boot ? 0.145 : 0.07) * size, z - 0.065 * size, 0.02);
}

export function shoeShop(b: Builder): void {
  const front = 0.15;
  room(b, [4.4, -1.95, front, 2.42], PAINT.sky, PAINT.brown, 0.55);
  // Shelves full of pairs: shoes, small ones and boots.
  for (const y of [1, 1.45, 1.9]) b.box(3.9, 0.05, 0.34, WOOD[2], 0, y, -1.68);
  for (let k = 0; k < 3; k++) {
    for (let i = 0; i < 9; i++) {
      const x = -1.7 + i * 0.425;
      for (const s of [-0.062, 0.062]) shoe(b, x + s, 1.025 + k * 0.45, -1.63, LEATHERS[(i + k) % 4]!, (i + k) % 3 === 0, k === 1 && i % 2 ? 0.78 : 1);
    }
  }
  for (let i = 0; i < 6; i++) b.add(new THREE.CylinderGeometry(0.085, 0.085, 0.55, 8).rotateX(Math.PI / 2).translate(-1.55 + i * 0.24, 0.16, -1.6), LEATHERS[i % 3]!);
  // The low bench of the master: last, awl, thread and a boot half made.
  table(b, -0.75, -0.18, 1.15, 0.5, 0.56);
  b.box(0.42, 0.05, 0.36, LEATHERS[0], -0.75, 0.42, -0.78).post(0.17, 0.4, DARK_WOOD, -0.75, 0, -0.78, 7);
  shoe(b, -0.72, 0.61, -0.16, LEATHERS[2], true, 1.15);
  b.ball(0.05, '#e3bd86', -1.12, 0.66, -0.2, [0.9, 0.8, 2.1], 1).ball(0.05, '#e3bd86', -1, 0.66, -0.12, [0.9, 0.8, 2.1], 1).add(new THREE.CylinderGeometry(0.045, 0.045, 0.1, 7).translate(-0.4, 0.66, -0.25), '#f6efe0').beam([-0.45, 0.63, -0.02], [-0.3, 0.63, 0.02], 0.014, IRON, 4);
  table(b, 0.95, -1.35, 0.95, 0.4, 0.8);
  b.box(0.6, 0.03, 0.3, LEATHERS[2], 0.95, 0.87, -1.33).box(0.16, 0.02, 0.05, STEEL, 1.2, 0.9, -1.25);
  // Lasts in all sizes on the side wall, and a lamp.
  for (let i = 0; i < 8; i++) b.ball(0.055, WOOD[i % 3]!, 2.06, 1.2 + Math.floor(i / 4) * 0.32, -1.3 + (i % 4) * 0.28, [0.7, 2, 0.9], 1);
  b.box(0.16, 0.24, 0.16, PANE, 0.1, 1.95, front - 0.45, 0).add(new THREE.ConeGeometry(0.2, 0.13, 8).translate(0.1, 2.13, front - 0.45), '#b08a3a');
  // Two benches under the eaves, where the first pair is tried on.
  for (const [x, w] of [[1.15, 1.6], [-1.65, 0.85]] as const) {
    b.box(w, 0.07, 0.36, WOOD[2], x, 0.45, 0.66);
    for (const s of [-1, 1]) b.box(0.08, 0.45, 0.32, DARK_WOOD, x + s * (w / 2 - 0.12), 0.22, 0.66);
  }
  b.box(0.42, 0.14, 0.3, WOOD[0], 0.85, 0.08, 1.45).box(0.5, 0.05, 0.34, BLUE, 0.85, 0.17, 1.45);
  for (const s of [-0.09, 0.09]) shoe(b, 0.85 + s, 0.195, 1.45, LEATHERS[0], false);
  sign(b, 0, 2.02, front + 0.52, () => {
    b.box(0.13, 0.28, 0.04, LEATHERS[1], -0.07, 0.06, 0).box(0.32, 0.11, 0.04, LEATHERS[1], 0.02, -0.1, 0).ball(0.06, LEATHERS[1], 0.17, -0.1, 0, [1, 0.95, 0.35], 1).box(0.35, 0.03, 0.05, INSIDE, 0.03, -0.17, 0);
  });
}
