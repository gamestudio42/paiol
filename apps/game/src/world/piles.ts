import * as THREE from 'three';
import type { Builder } from './builder';
import { CLAY, CORN, DARK_WOOD, OLD_WOOD, TILE, WOOD } from './palette';
import { clayPot, sack } from './shop-kit';

// What waits under a roof, each pile about a metre wide around its own origin.
const IRON = '#565b60';
const HIDES = ['#7a4526', '#9a5c32', '#5a3420'] as const;

export function sacks(b: Builder): void {
  sack(b, -0.28, 0, 0.26, CORN[0]);
  sack(b, 0.28, 0.06, 0.24, '#f3ead6');
  sack(b, 0, 0.42, 0.22, '#7a3b28');
}

export function barrel(b: Builder): void {
  for (const [x, z, h] of [[-0.3, 0, 0.82], [0.32, 0.05, 0.7]] as const) {
    b.add(new THREE.CylinderGeometry(0.27, 0.27, h, 10).translate(x, h / 2, z), WOOD[0]).add(new THREE.CylinderGeometry(0.235, 0.235, 0.03, 10).translate(x, h, z), OLD_WOOD[2]);
    for (const y of [0.16, h - 0.14]) b.add(new THREE.CylinderGeometry(0.288, 0.288, 0.055, 10).translate(x, y, z), IRON);
  }
}

export function crates(b: Builder): void {
  b.box(0.62, 0.45, 0.5, WOOD[2], -0.22, 0.23, 0).box(0.5, 0.4, 0.45, WOOD[0], 0.4, 0.2, 0.06).box(0.5, 0.38, 0.42, OLD_WOOD[2], -0.12, 0.65, 0);
  for (const [x, y, w] of [[-0.22, 0.12, 0.64], [-0.22, 0.34, 0.64], [0.4, 0.2, 0.52]] as const) b.box(w, 0.05, 0.03, DARK_WOOD, x, y, x > 0 ? 0.3 : 0.26);
}

export function boards(b: Builder): void {
  for (let i = 0; i < 6; i++) b.at(-0.42 + i * 0.17, 0, -0.18, 0, () => { b.add(new THREE.BoxGeometry(0.15, 1.65 + (i % 3) * 0.12, 0.05).rotateX(-0.16).translate(0, 0.85, 0), ['#e3bd86', WOOD[2], WOOD[0]][i % 3]!, 0.06); });
  for (let i = 0; i < 5; i++) b.beam([-0.5, 0.1 + (i > 2 ? 0.17 : 0), 0.2 + (i % 3) * 0.2 + (i > 2 ? 0.1 : 0)], [0.5, 0.1 + (i > 2 ? 0.17 : 0), 0.2 + (i % 3) * 0.2 + (i > 2 ? 0.1 : 0)], 0.1, OLD_WOOD[i % 3]!, 7);
}

export function wheel(b: Builder): void {
  for (const [x, z, r] of [[-0.12, -0.2, 0.58], [0.25, 0.08, 0.48]] as const) {
    b.at(x, r + 0.03, z, 0, () => {
      b.add(new THREE.TorusGeometry(r, 0.05, 5, 14), WOOD[0]).add(new THREE.TorusGeometry(r + 0.045, 0.02, 4, 14), IRON).ball(0.1, DARK_WOOD, 0, 0, 0);
      for (let i = 0; i < 4; i++) b.add(new THREE.BoxGeometry(r * 1.9, 0.065, 0.045).rotateZ((i * Math.PI) / 4), WOOD[2]);
    });
  }
}

export function bars(b: Builder): void {
  for (const s of [-0.42, 0.42]) b.box(0.08, 0.95, 0.4, DARK_WOOD, s, 0.48, 0);
  for (const y of [0.35, 0.8]) for (let i = 0; i < 5; i++) b.beam([-0.6, y + 0.03, -0.14 + i * 0.07], [0.6, y + 0.03, -0.14 + i * 0.07], 0.026, i % 2 ? IRON : '#7a8086', 5);
  for (const y of [0.3, 0.75]) b.box(0.9, 0.05, 0.4, WOOD[1], 0, y, 0);
}

export function rolls(b: Builder): void {
  for (let i = 0; i < 6; i++) b.add(new THREE.CylinderGeometry(0.12, 0.12, 1, 9).rotateZ(Math.PI / 2).translate(0, 0.13 + Math.floor(i / 3) * 0.22, -0.25 + (i % 3) * 0.25 + (i > 2 ? 0.06 : 0)), HIDES[i % 3]!);
}

export function bark(b: Builder): void {
  for (let i = 0; i < 10; i++) b.add(new THREE.CylinderGeometry(0.12, 0.12, 0.9, 6, 1, true, 0, 3.6).rotateX(Math.PI / 2).rotateY(b.rng() * 0.3).translate(-0.4 + (i % 4) * 0.26, 0.12 + Math.floor(i / 4) * 0.17, 0), i % 2 ? '#8b4a30' : '#6f3b28');
}

export function pots(b: Builder): void {
  for (const y of [0.4, 1]) b.box(1.05, 0.05, 0.36, WOOD[1], 0, y, -0.1);
  for (const s of [-0.5, 0.5]) b.box(0.07, 1.05, 0.34, DARK_WOOD, s, 0.52, -0.1);
  for (let k = 0; k < 2; k++) for (let i = 0; i < 3; i++) clayPot(b, -0.3 + i * 0.3, 0.42 + k * 0.6, -0.1, 0.12 + ((i + k) % 2) * 0.02, (i + k) % 2 ? CLAY : '#c98a62');
}

export function bricks(b: Builder): void {
  for (let y = 0; y < 5; y++) for (let i = 0; i < 4 - (y > 3 ? 1 : 0); i++) b.box(0.25, 0.13, 0.5, TILE[(y + i) % 5]!, -0.4 + i * 0.27, 0.07 + y * 0.14, 0, 0.07);
}

export function bench(b: Builder): void {
  b.box(1.1, 0.07, 0.36, WOOD[2], 0, 0.45, 0);
  for (const s of [-0.42, 0.42]) b.box(0.08, 0.45, 0.32, DARK_WOOD, s, 0.22, 0);
}
