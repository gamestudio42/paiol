import * as THREE from 'three';
import type { Point } from '@paiol/sim';
import { createRng } from '../core/random';
import { Builder } from './builder';
import { pot } from './buildings';
import { CORN_GAP, cornStalk, instanced, orangeTree } from './greenery';
import type { Spot, TreeLook } from './greenery';
import { BLUE, CLAY, DARK_WOOD, INSIDE, LIME, OLD_WOOD, STONE, STRAW, TILE, WOOD } from './palette';
import { Plant } from './plants';
import { outlineDistance } from './wear';
import { plantMaterial } from './wind';

const LEAVES = plantMaterial(0.07);
const FLAME = plantMaterial(0.3);

const planted = (plant: Plant): THREE.Mesh => {
  const mesh = new THREE.Mesh(plant.geometry(), LEAVES);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
};
const built = (draw: (b: Builder) => void, seed = 2025): THREE.Mesh => {
  const b = new Builder(createRng(seed));
  draw(b);
  return b.mesh();
};

export const buildOrange = (seed: number, look: TreeLook = 'fruit'): THREE.Object3D[] => [
  planted(orangeTree(12 + (seed % 3), look)),
  ...(look === 'fruit' ? [built((b) => { for (const [x, z] of [[0.7, 0.5], [-0.5, 0.9], [0.9, -0.6]] as const) b.ball(0.12, '#f0851c', x, 0.08, z); })] : []),
];

/** An open work shed under a straw roof: bench, tools, wheel, barrel and firewood. */
export function buildShed(): THREE.Object3D[] {
  const w = 4;
  const d = 3;
  return [built((b) => {
    for (const x of [-w / 2, 0, w / 2]) for (const z of [-d / 2, d / 2]) if (x || z < 0) b.post(0.11, 2.45, DARK_WOOD, x, -0.1, z, 6);
    for (const z of [-d / 2, d / 2]) b.beam([-w / 2 - 0.3, 2.34, z], [w / 2 + 0.3, 2.34, z], 0.09, DARK_WOOD, 6);
    for (let i = 0; i < 15; i++) b.box(w / 15 - 0.02, 1.5 + b.rng() * 0.12, 0.06, (i % 4 ? WOOD : OLD_WOOD)[i % 3]!, -w / 2 + (w / 15) * (i + 0.5), 0.8, -d / 2, 0.08);
    for (const s of [-1, 1]) {
      b.triangles([(s * w) / 2, 2.4, -d / 2, (s * w) / 2, 2.4, d / 2, (s * w) / 2, 3.6, 0], OLD_WOOD[1], 0.08);
      b.slope([-w / 2 - 0.5, 3.85, 0], [w + 1, 0, 0], [0, -1.75, s * (d / 2 + 0.6)], STRAW, 'straw');
    }
    b.add(new THREE.CylinderGeometry(0.22, 0.24, w + 1.1, 6).rotateZ(Math.PI / 2).translate(0, 3.92, 0), STRAW[2], 0.08);
    // Work bench with a vice, a saw and shavings.
    b.box(1.9, 0.1, 0.65, WOOD[2], -0.85, 0.86, -0.95);
    for (const x of [-1.65, -0.05]) for (const z of [-1.2, -0.7]) b.box(0.1, 0.84, 0.1, DARK_WOOD, x, 0.42, z);
    b.box(0.7, 0.03, 0.16, '#8a9296', -0.9, 0.94, -0.9).box(0.16, 0.05, 0.18, DARK_WOOD, -0.48, 0.95, -0.9).box(0.2, 0.2, 0.2, WOOD[0], -1.5, 1.02, -0.95);
    for (let i = 0; i < 9; i++) b.box(0.13, 0.03, 0.06, STRAW[i % 3]!, -1.3 + b.rng() * 1.3, 0.03, -0.3 + b.rng() * 0.6);
    // Tools on the wall.
    for (let i = 0; i < 4; i++) {
      const x = 0.4 + i * 0.4;
      b.beam([x, 0.1, -d / 2 + 0.16], [x + 0.04, 1.75, -d / 2 + 0.1], 0.025, WOOD[i % 3]!, 4).box(i % 2 ? 0.3 : 0.16, 0.2, 0.05, '#6b7074', x + 0.04, 1.78, -d / 2 + 0.12);
    }
    // A cart wheel, a barrel and an anvil on its block.
    b.at(1.75, 0.62, 0.95, -0.5, () => {
      b.add(new THREE.TorusGeometry(0.55, 0.06, 5, 14).rotateX(-0.25), WOOD[0]);
      for (let i = 0; i < 4; i++) b.add(new THREE.BoxGeometry(1.06, 0.07, 0.05).rotateZ((i * Math.PI) / 4).rotateX(-0.25), WOOD[2]);
    });
    b.add(new THREE.CylinderGeometry(0.3, 0.27, 0.8, 9).translate(1.4, 0.4, -0.75), OLD_WOOD[0]);
    for (const y of [0.2, 0.62]) b.add(new THREE.CylinderGeometry(0.31, 0.31, 0.06, 9).translate(1.4, y, -0.75), '#4b4540');
    b.post(0.25, 0.5, OLD_WOOD[2], 0.4, 0, 0.35, 8).box(0.5, 0.14, 0.2, '#565c60', 0.4, 0.6, 0.35).box(0.22, 0.12, 0.16, '#565c60', 0.4, 0.5, 0.35);
  })];
}

/** A pole pen with a low roof, mud and a trough. The pigs come from `life.ts`. */
export function buildPigsty(): THREE.Object3D[] {
  const w = 4.3;
  const d = 3.7;
  return [built((b) => {
    b.add(new THREE.CylinderGeometry(1.5, 1.6, 0.06, 13).scale(1.1, 1, 0.8).translate(0.2, 0.02, 0.45), '#7a5236').add(new THREE.CylinderGeometry(0.75, 0.8, 0.05, 11).translate(0.9, 0.05, 0.7), '#6a4a35');
    const rails = (ax: number, az: number, bx: number, bz: number): void => {
      const n = Math.round(Math.hypot(bx - ax, bz - az) / 1.05);
      for (let i = 0; i <= n; i++) b.post(0.08, 1.12 + b.rng() * 0.12, OLD_WOOD[i % 3]!, ax + ((bx - ax) * i) / n, -0.1, az + ((bz - az) * i) / n);
      for (const y of [0.25, 0.56, 0.87]) b.beam([ax, y + b.rng() * 0.05, az], [bx, y + b.rng() * 0.05, bz], 0.06, (y > 0.5 ? WOOD : OLD_WOOD)[b.rng() < 0.5 ? 0 : 1]!, 5);
    };
    rails(-w / 2, d / 2, w / 2, d / 2);
    rails(w / 2, d / 2, w / 2, -d / 2);
    rails(-w / 2, -d / 2, -w / 2, d / 2);
    rails(-w / 2, -d / 2, w / 2, -d / 2);
    // The shelter in the back corner, over straw.
    for (const x of [-w / 2 + 0.1, 0.1]) for (const z of [-d / 2 + 0.05, -0.35]) b.post(0.08, z < -1 ? 1.75 : 1.45, DARK_WOOD, x, 0, z);
    for (let i = 0; i < 9; i++) b.box(0.22, 1.35, 0.05, WOOD[i % 3]!, -w / 2 + 0.2 + i * 0.235, 0.72, -d / 2 + 0.1, 0.08);
    b.slope([-w / 2 - 0.25, 2, -d / 2 - 0.25], [2.65, 0, 0], [0, -0.55, 2.1], STRAW, 'straw');
    b.add(new THREE.CylinderGeometry(0.85, 0.95, 0.12, 10).scale(1.05, 1, 0.75).translate(-1.05, 0.06, -1), STRAW[0], 0.12);
    // Trough with corn, and pumpkins waiting outside.
    b.box(1.3, 0.24, 0.42, OLD_WOOD[1], -0.9, 0.14, 1.35).box(1.14, 0.04, 0.3, '#e0b23a', -0.9, 0.265, 1.35, 0.1);
    b.ball(0.2, '#e88f2e', w / 2 - 0.5, 0.14, d / 2 + 0.12, [1, 0.72, 1]).ball(0.16, '#d9762a', w / 2 - 0.9, 0.11, d / 2 + 0.14, [1, 0.72, 1]);
  })];
}

/** Split rails around any outline, with a gate, a trough and a salt block. The sides in `open` are closed by another fence. */
export function buildPasture(outline: readonly Point[], gate: number, open: readonly number[] = []): THREE.Object3D[] {
  return [built((b) => {
    outline.forEach((from, side) => {
      if (open.includes(side)) return;
      const to = outline[(side + 1) % outline.length]!;
      const length = Math.hypot(to.x - from.x, to.z - from.z);
      const gap = side === gate ? Math.min(0.95, length * 0.35) / length : 0;
      const at = (t: number): [number, number] => [from.x + (to.x - from.x) * t, from.z + (to.z - from.z) * t];
      for (const [t0, t1] of gap ? [[0, 0.5 - gap], [0.5 + gap, 1]] as const : [[0, 1]] as const) {
        const n = Math.max(1, Math.round(((t1 - t0) * length) / 1.8));
        for (let i = 0; i <= n; i++) {
          const [x, z] = at(t0 + ((t1 - t0) * i) / n);
          b.beam([x, -0.2, z], [x + (b.rng() - 0.5) * 0.1, 1.3 + b.rng() * 0.12, z], 0.085, OLD_WOOD[i % 3]!, 5);
          if (i === n) continue;
          const [nx, nz] = at(t0 + ((t1 - t0) * (i + 1)) / n);
          for (const y of [0.4, 0.78, 1.14]) b.beam([x, y + (b.rng() - 0.5) * 0.08, z], [nx, y + (b.rng() - 0.5) * 0.08, nz], 0.05, OLD_WOOD[(i + (y > 0.7 ? 1 : 0)) % 3]!, 4);
        }
      }
      if (!gap) return;
      const [ax, az] = at(0.5 - gap);
      const [bx, bz] = at(0.5 + gap);
      const wide = Math.hypot(bx - ax, bz - az);
      // The gate leaf rests a little open, outwards.
      b.at(ax, 0, az, Math.atan2(-(bz - az), bx - ax) + 0.5, () => {
        for (let i = 0; i < 4; i++) b.box(wide - 0.12, 0.1, 0.05, WOOD[i % 3]!, wide / 2, 0.34 + i * 0.26, 0);
        for (const x of [0.08, wide - 0.1]) b.box(0.1, 1.05, 0.08, DARK_WOOD, x, 0.72, 0);
        b.beam([0.1, 0.34, 0.04], [wide - 0.12, 1.1, 0.04], 0.035, DARK_WOOD);
      });
    });
    const spot = roomiest(outline);
    b.box(1.5, 0.34, 0.55, OLD_WOOD[1], spot.x, 0.2, spot.z).box(1.3, 0.04, 0.4, '#6fb3c4', spot.x, 0.37, spot.z);
  })];
}

/** The point of an outline farthest from its sides, on a coarse grid. */
export function roomiest(outline: readonly Point[]): Point {
  const xs = outline.map((p) => p.x);
  const zs = outline.map((p) => p.z);
  let best: Point = { x: 0, z: 0 };
  let deepest = 1e9;
  for (let i = 1; i < 14; i++) {
    for (let j = 1; j < 14; j++) {
      const p = { x: Math.min(...xs) + ((Math.max(...xs) - Math.min(...xs)) * i) / 14, z: Math.min(...zs) + ((Math.max(...zs) - Math.min(...zs)) * j) / 14 };
      const d = outlineDistance(outline, p.x, p.z);
      if (d < deepest) { deepest = d; best = p; }
    }
  }
  return best;
}

let stalk: THREE.BufferGeometry | null = null;
/** A corn field that fills any outline, in rows along x. */
/** A field at its best, for its picture on the panel. */
export function buildField(outline: readonly Point[]): THREE.Object3D[] {
  const R = createRng(31);
  const xs = outline.map((p) => p.x);
  const zs = outline.map((p) => p.z);
  const spots: Spot[] = [];
  for (let z = Math.min(...zs) + 0.45; z < Math.max(...zs); z += CORN_GAP.rows) {
    for (let x = Math.min(...xs) + 0.3; x < Math.max(...xs); x += CORN_GAP.plants) {
      const px = x + (R() - 0.5) * 0.18;
      const pz = z + (R() - 0.5) * 0.14;
      if (outlineDistance(outline, px, pz) > -0.28) continue;
      const s = 0.82 + R() * 0.32;
      spots.push({ x: px, y: 0, z: pz, r: s, h: s, turn: R() * 6.28, color: new THREE.Color().setScalar(0.88 + R() * 0.24) });
    }
  }
  stalk ??= cornStalk();
  return [instanced(stalk, LEAVES, spots, true)];
}

/** The middle line of a fence, from the outline that goes up one side and back the other. */
export const middleLine = (outline: readonly Point[]): Point[] => {
  const n = outline.length;
  return outline.slice(0, n / 2).map((p, i) => ({ x: (p.x + outline[n - 1 - i]!.x) / 2, z: (p.z + outline[n - 1 - i]!.z) / 2 }));
};

export function buildFenceLine(line: readonly Point[]): THREE.Object3D[] {
  return [built((b) => {
    line.forEach((from, k) => {
      const to = line[k + 1];
      if (!to) return;
      const n = Math.max(1, Math.round(Math.hypot(to.x - from.x, to.z - from.z) / 1.9));
      const at = (i: number): [number, number] => [from.x + ((to.x - from.x) * i) / n, from.z + ((to.z - from.z) * i) / n];
      for (let i = 0; i <= n; i++) {
        const [x, z] = at(i);
        if (i || !k) b.beam([x, -0.25, z], [x + (b.rng() - 0.5) * 0.14, 1.18 + b.rng() * 0.18, z + (b.rng() - 0.5) * 0.12], 0.085, OLD_WOOD[(i + k) % 3]!, 5);
        if (i === n) continue;
        const [nx, nz] = at(i + 1);
        for (const y of [0.45, 0.9]) b.beam([x, y + (b.rng() - 0.5) * 0.12, z], [nx, y + (b.rng() - 0.5) * 0.12, nz], 0.055, OLD_WOOD[(i + (y > 0.5 ? 1 : 2)) % 3]!, 4);
      }
    });
  })];
}

/** A painted pigeon house on a pole. */
export function buildDovecote(): THREE.Object3D[] {
  return [built((b) => {
    b.post(0.11, 2.7, DARK_WOOD, 0, -0.1, 0, 7);
    for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) b.beam([0, 2, 0], [x * 0.42, 2.55, z * 0.42], 0.04, DARK_WOOD, 4);
    b.box(1.05, 0.07, 1.05, WOOD[0], 0, 2.6, 0).box(0.78, 0.95, 0.78, LIME, 0, 3.1, 0, 0.02).box(0.82, 0.12, 0.82, BLUE, 0, 2.72, 0);
    for (let s = 0; s < 4; s++) {
      b.at(0, 0, 0, (s * Math.PI) / 2, () => {
        for (const [x, y] of [[-0.18, 2.98], [0.18, 2.98], [0, 3.34]] as const) b.add(new THREE.CylinderGeometry(0.095, 0.095, 0.03, 9).rotateX(Math.PI / 2).translate(x, y, 0.4), INSIDE, 0);
        b.box(0.6, 0.035, 0.1, WOOD[2], 0, 2.86, 0.43);
        b.triangles([-0.66, 3.55, 0.66, 0.66, 3.55, 0.66, 0, 4.25, 0], TILE[s % 5]!, 0.06);
      });
    }
    b.ball(0.08, '#f6c234', 0, 4.28, 0);
  })];
}

/** A bed edged with stones, full of flowers. */
export function buildFlowers(seed: number): THREE.Object3D[] {
  const R = createRng(200 + seed);
  const bed = built((b) => {
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      b.ball(0.13, STONE[i % 3]!, Math.cos(a) * 0.82, 0.05, Math.sin(a) * 0.4, [1.1, 0.8, 1], 0);
    }
    b.add(new THREE.CylinderGeometry(0.76, 0.8, 0.12, 14).scale(1, 1, 0.46).translate(0, 0.05, 0), '#7c4429');
  });
  const plant = new Plant(210 + seed);
  const color = [['#e2476a', '#f08aa4'], ['#f6c234', '#f2962b'], ['#8f63c7', '#b98ad6'], ['#fff6e6', '#f3c9d3']][seed % 4]!;
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4;
    const r = Math.sqrt((i + 0.5) / 26);
    const x = Math.cos(a) * r * 0.66;
    const z = Math.sin(a) * r * 0.27;
    const h = 0.32 + R() * 0.26;
    plant.limb([x, 0.05, z], [x + (R() - 0.5) * 0.12, h, z + (R() - 0.5) * 0.08], 0.013, 0.01, 3, '#5f9a38', 1);
    plant.fruit([[x, h + 0.04, z]], 0.085, [color[i % 2]!], 1);
    if (i % 2) plant.fronds(4, 0.08, 0.17, 0.05, 0.22, 0.1, ['#5f9a38', '#74ae3b'], x, z);
  }
  return [bed, planted(plant)];
}

/** Logs, stones and a flame that the breeze moves. */
export function buildBonfire(): THREE.Object3D[] {
  const logs = built((b) => {
    for (let i = 0; i < 11; i++) b.ball(0.15, STONE[i % 3]!, Math.cos(i * 0.571) * 0.66, 0.08, Math.sin(i * 0.571) * 0.66, [1, 0.8, 1], 0);
    b.add(new THREE.CylinderGeometry(0.55, 0.58, 0.05, 12).translate(0, 0.03, 0), '#4a3a30');
    for (let i = 0; i < 6; i++) b.beam([Math.cos(i * 1.05) * 0.5, 0.06, Math.sin(i * 1.05) * 0.5], [Math.cos(i * 1.05 + 3) * 0.08, 0.72, Math.sin(i * 1.05 + 3) * 0.08], 0.06, OLD_WOOD[i % 3]!, 5);
  });
  const fire = new Plant(77);
  const colors = ['#ff7a1f', '#ffb32e', '#ffe27a'];
  colors.forEach((color, ring) => {
    for (let i = 0; i < 6 - ring; i++) {
      const a = i * 1.3 + ring;
      const r = 0.26 - ring * 0.09;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      const top = 0.95 + ring * 0.14 - (i % 3) * 0.17;
      const tip = new THREE.Vector3(x * 0.4, top, z * 0.4);
      for (let k = 0; k < 4; k++) {
        const p = (j: number): THREE.Vector3 => new THREE.Vector3(x + Math.cos(j * 1.571) * 0.13, 0.18, z + Math.sin(j * 1.571) * 0.13);
        fire.triangle(p(k), p(k + 1), tip, new THREE.Vector3(0, 1, 0), color, 2.1, 0, (y) => Math.max(0, y - 0.15));
      }
    }
  });
  const flame = new THREE.Mesh(fire.geometry(), FLAME);
  return [logs, flame];
}

/** A little roadside chapel: one niche, a candle and a cross. */
export function buildChapel(): THREE.Object3D[] {
  return [built((b) => {
    b.box(1.6, 0.3, 1.6, STONE[1], 0, 0.1, 0).box(1.2, 1.55, 1.15, LIME, 0, 1, -0.1, 0.02).box(1.24, 0.24, 1.19, BLUE, 0, 0.36, -0.1);
    b.triangles([-0.6, 1.77, 0.48, 0.6, 1.77, 0.48, 0, 2.4, 0.48], LIME, 0.02).triangles([-0.6, 1.77, -0.68, 0.6, 1.77, -0.68, 0, 2.4, -0.68], LIME, 0.02);
    for (const s of [-1, 1]) b.slope([0, 2.5, -0.85], [0, 0, 1.55], [s * 0.85, -0.85, 0], TILE);
    b.box(0.66, 0.95, 0.06, BLUE, 0, 0.98, 0.48).box(0.52, 0.82, 0.07, INSIDE, 0, 0.98, 0.49);
    b.add(new THREE.CylinderGeometry(0.33, 0.33, 0.06, 10, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2).translate(0, 1.45, 0.48), BLUE);
    b.ball(0.1, '#4a86c5', 0, 1, 0.5, [0.8, 1.9, 0.5], 1).ball(0.055, '#c08a62', 0, 1.22, 0.51).box(0.05, 0.14, 0.05, '#fff6e6', 0.17, 0.66, 0.51).ball(0.03, '#ffc642', 0.17, 0.76, 0.51);
    b.box(0.07, 0.62, 0.07, DARK_WOOD, 0, 2.82, 0.5).box(0.36, 0.07, 0.07, DARK_WOOD, 0, 2.93, 0.5);
    pot(b, -0.58, 0.25, 0.62, '#e2476a', 0.75);
    pot(b, 0.58, 0.25, 0.62, '#f6c234', 0.75);
  })];
}

/** The little house at the back of the yard: boards, a moon on the door and a path worn to it. */
export function buildPrivy(): THREE.Object3D[] {
  return [built((b) => {
    const w = 1.2;
    const h = 2.05;
    b.box(w + 0.16, 0.2, w + 0.16, STONE[1], 0, 0.02, 0);
    b.box(w - 0.08, h, w - 0.08, OLD_WOOD[1], 0, 0.1 + h / 2, 0);
    for (let i = 0; i < 6; i++) {
      const s = -w / 2 + (w / 6) * (i + 0.5);
      for (const side of [-1, 1]) b.box(0.05, h - 0.02, w / 6 - 0.02, OLD_WOOD[i % 3]!, (side * w) / 2, 0.1 + h / 2, s, 0.09);
      b.box(w / 6 - 0.02, h, 0.05, OLD_WOOD[(i + 1) % 3]!, s, 0.1 + h / 2, -w / 2, 0.09);
    }
    for (const x of [-w / 2, w / 2]) for (const z of [-w / 2, w / 2]) b.box(0.13, h + 0.05, 0.13, DARK_WOOD, x, 0.1 + h / 2, z);
    for (let i = 0; i < 4; i++) b.box(0.2, 1.8, 0.05, WOOD[i % 3]!, -0.33 + i * 0.22, 1.02, w / 2 + 0.01, 0.07);
    for (const y of [0.45, 1.55]) b.box(0.86, 0.1, 0.05, DARK_WOOD, 0, y, w / 2 + 0.05);
    b.ball(0.1, INSIDE, 0, 1.24, w / 2 + 0.05, [1, 1, 0.3], 1, 0).ball(0.085, WOOD[1], 0.05, 1.27, w / 2 + 0.07, [1, 1, 0.3], 1, 0);
    b.box(0.05, 0.16, 0.06, '#5a5f63', 0.36, 1, w / 2 + 0.07);
    b.slope([-w / 2 - 0.25, h + 0.52, w / 2 + 0.3], [w + 0.5, 0, 0], [0, -0.42, -w - 0.55], TILE);
    b.box(w, 0.36, 0.06, OLD_WOOD[2], 0, h + 0.22, w / 2);
  })];
}

/** Water from the hill: a wooden chute through a stone wall, over a stone basin. */
export function buildSpout(b: Builder): void {
  for (let y = 0; y < 4; y++) for (let i = 0; i < 5 - (y % 2); i++) b.ball(0.24, STONE[(i + y) % 3]!, -0.92 + i * 0.46 + (y % 2) * 0.23, 0.16 + y * 0.3, -0.5, [1.15, 0.8, 0.85], 0);
  b.box(2.2, 0.12, 0.5, STONE[2], 0, 1.34, -0.5);
  b.beam([0, 1.06, -0.75], [0, 0.98, 0.1], 0.09, WOOD[1], 7).box(0.1, 0.03, 0.8, WATER, 0, 1.1, -0.3, 0);
  b.box(0.07, 0.62, 0.06, WATER, 0, 0.7, 0.14, 0).ball(0.11, '#e6f4f6', 0, 0.41, 0.16, [1.2, 0.3, 1.1], 0);
  b.box(1.5, 0.42, 0.12, STONE[0], 0, 0.21, 0.62).box(0.12, 0.42, 0.95, STONE[1], -0.72, 0.21, 0.16).box(0.12, 0.42, 0.95, STONE[1], 0.72, 0.21, 0.16);
  b.box(1.34, 0.36, 0.85, WATER, 0, 0.19, 0.16, 0);
  // A jar left to fill and moss where it stays wet.
  b.ball(0.17, CLAY, 0.98, 0.16, 0.5, [1, 1.05, 1]).add(new THREE.CylinderGeometry(0.09, 0.11, 0.1, 8).translate(0.98, 0.36, 0.5), CLAY);
  for (const [x, y, z] of [[-0.6, 0.5, -0.28], [0.35, 0.8, -0.28], [-0.95, 0.1, 0.3], [0.7, 1.42, -0.45]] as const) b.ball(0.12, '#6f9a48', x, y, z, [1.4, 0.6, 0.7], 0);
}
const WATER = '#8fc7d6';
