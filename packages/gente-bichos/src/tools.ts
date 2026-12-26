import * as THREE from 'three';
import { CLOTH, DARK_IRON, DARK_WOOD, IRON, OLD_WOOD, STRAW, WHITE, WOOD } from './colors';
import { Clay } from './clay';
import { FISHING_TOOLS } from './fishing';
import type { FishingTool } from './fishing';
import { PAMONHA_TOOLS } from './pamonhada';
import type { PamonhaTool } from './pamonhada';
import { RICE_TOOLS } from './rice';
import type { RiceTool } from './rice';

/** The tools of the game's routines, and a few more. */
export type Tool =
  | 'mattock' | 'hoe' | 'shovel' | 'basket' | 'watering-can' | 'axe' | 'hammer' | 'spoon'
  | 'eggs' | 'pail' | 'sickle' | 'broom' | 'sieve' | 'mug' | 'jug' | 'bundle' | 'sewing' | 'goad' | 'rosary' | 'tray' | 'cane' | 'book' | 'washing' | PamonhaTool | RiceTool | FishingTool;

interface ToolModel {
  /** Drawn with its working end at +z. The hand that rules it is at the origin. */
  draw(c: Clay): void;
  /** How it goes along: on the shoulder, against the hip, on the head or in the hand. */
  carried: 'shoulder' | 'hip' | 'head' | 'hand';
}

/** A bent, dark iron blade reads as worn steel with a bright edge. */
const EDGE = '#a9afb3';

export const TOOLS: Readonly<Record<Tool, ToolModel>> = {
  hoe: { carried: 'shoulder', draw: (c) => { c.beam([0, 0, -0.3], [0, 0, 1.1], 0.017, WOOD[0], 6, 0.015).beam([0, 0.02, 1.08], [0, -0.05, 1.12], 0.03, DARK_IRON, 6, 0.024).box(0.22, 0.13, 0.014, IRON, 0, -0.11, 1.115).box(0.225, 0.035, 0.01, EDGE, 0, -0.185, 1.112); } },
  // The mattock is heavier, with a long narrow blade.
  mattock: { carried: 'shoulder', draw: (c) => { c.beam([0, 0, -0.26], [0, 0, 1], 0.022, WOOD[1], 6, 0.019).box(0.07, 0.085, 0.075, DARK_IRON, 0, 0, 1.0).box(0.1, 0.22, 0.022, DARK_IRON, 0, -0.14, 1.015).box(0.105, 0.04, 0.014, EDGE, 0, -0.26, 1.012); } },
  shovel: { carried: 'shoulder', draw: (c) => { c.beam([0, 0, -0.3], [0, 0, 0.86], 0.017, WOOD[2], 6).beam([-0.055, 0, -0.3], [0.055, 0, -0.3], 0.017, WOOD[1], 6).loft([{ at: [0, 0, 0.8], w: 0.04, f: 0.024, tilt: 1.57 }, { at: [0, -0.012, 0.9], w: 0.12, f: 0.012, tilt: 1.57 }, { at: [0, -0.012, 1.07], w: 0.115, f: 0.01, tilt: 1.57 }, { at: [0, 0, 1.17], w: 0.03, f: 0.006, tilt: 1.57 }], 8, IRON); } },
  axe: { carried: 'shoulder', draw: (c) => { c.beam([0, 0, -0.1], [0, 0, 0.72], 0.016, WOOD[2], 6).box(0.034, 0.085, 0.08, DARK_IRON, 0, 0, 0.68).triangles([0.012, 0, 0.64, 0.012, 0, 0.72, 0, -0.16, 0.78, 0.012, 0, 0.64, 0, -0.16, 0.78, 0, -0.16, 0.6, -0.012, 0, 0.64, 0, -0.16, 0.78, -0.012, 0, 0.72, -0.012, 0, 0.64, 0, -0.16, 0.6, 0, -0.16, 0.78], IRON).box(0.008, 0.02, 0.19, EDGE, 0, -0.158, 0.69); } },
  hammer: { carried: 'hand', draw: (c) => { c.beam([0, 0, -0.07], [0, 0, 0.25], 0.014, WOOD[2], 6).box(0.05, 0.14, 0.055, DARK_IRON, 0, -0.01, 0.25); } },
  spoon: { carried: 'hand', draw: (c) => { c.beam([0, 0, -0.12], [0, 0, 0.42], 0.011, WOOD[2], 5).ball(0.04, WOOD[2], 0, 0, 0.45, [0.9, 0.45, 1.3], 0); } },
  sickle: { carried: 'hand', draw: (c) => { c.beam([0, 0, -0.08], [0, 0, 0.09], 0.017, WOOD[1], 6); for (let i = 0; i < 6; i++) { const a = i * 0.42; const b = a + 0.42; const p = (k: number, r: number): [number, number, number] => [-0.17 + Math.cos(k) * r, 0, 0.1 + Math.sin(k) * r]; c.triangles([...p(a, 0.17), ...p(b, 0.17), ...p(b, 0.14 + i * 0.004), ...p(a, 0.17), ...p(b, 0.14 + i * 0.004), ...p(a, 0.14 + i * 0.004)], i % 2 ? IRON : EDGE); } } },
  broom: { carried: 'shoulder', draw: (c) => { c.beam([0, 0, -0.3], [0, 0, 0.85], 0.014, OLD_WOOD[2], 5); for (let i = 0; i < 11; i++) { const a = (i / 11) * 6.28; c.beam([Math.sin(a) * 0.018, Math.cos(a) * 0.018, 0.8], [Math.sin(a) * 0.09, Math.cos(a) * 0.05, 1.2 + (i % 3) * 0.02], 0.012, i % 2 ? '#7a6a3c' : '#94824a', 3); } c.beam([0, 0, 0.82], [0, 0, 0.88], 0.036, STRAW[0], 7); } },
  goad: { carried: 'shoulder', draw: (c) => { c.beam([0, 0, -0.35], [0, 0, 1.7], 0.014, OLD_WOOD[0], 5, 0.01); } },
  // Woven, with a rim and what was picked.
  basket: { carried: 'hip', draw: (c) => {
    const weave = (_x: number, y: number, z: number): string => STRAW[Math.abs(Math.floor(y * 45) + Math.floor(z * 24)) % 3]!;
    c.loft([{ at: [0, -0.1, 0], w: 0.12, f: 0.12 }, { at: [0, -0.03, 0], w: 0.165, f: 0.165 }, { at: [0, 0.055, 0], w: 0.185, f: 0.185 }], 10, weave, { open: 'end', vary: 0.05 });
    c.loft([{ at: [0, 0.045, 0], w: 0.196, f: 0.196 }, { at: [0, 0.07, 0], w: 0.196, f: 0.196 }], 10, STRAW[1], { open: 'both' });
    c.loft([{ at: [0, 0.03, 0], w: 0.17, f: 0.17 }, { at: [0, 0.055, 0], w: 0.12, f: 0.12 }], 8, '#d9b445', { open: 'start', vary: 0.12 });
  } },
  // A small basket with a cloth, for what the hens left.
  eggs: { carried: 'hip', draw: (c) => {
    const weave = (_x: number, y: number, z: number): string => STRAW[Math.abs(Math.floor(y * 45) + Math.floor(z * 24)) % 3]!;
    c.loft([{ at: [0, -0.09, 0], w: 0.11, f: 0.1 }, { at: [0, 0.035, 0], w: 0.165, f: 0.15 }], 10, weave, { open: 'end', vary: 0.05 }).loft([{ at: [0, 0.02, 0], w: 0.155, f: 0.14 }, { at: [0, 0.03, 0], w: 0.1, f: 0.09 }], 9, WHITE, { open: 'start', vary: 0.04 });
    for (let i = 0; i < 9; i++) c.ball(0.038, ['#fbf1e0', '#e9c9a4', '#f4e2c8'][i % 3]!, Math.cos(i * 2.4) * 0.038 * Math.sqrt(i), 0.052 + (i < 4 ? 0.022 : 0), Math.sin(i * 2.4) * 0.036 * Math.sqrt(i), [1, 0.9, 1.25], 1);
  } },
  // Of staves, with milk almost to the rim.
  pail: { carried: 'hand', draw: (c) => {
    c.loft([{ at: [0, -0.33, 0], w: 0.105, f: 0.105 }, { at: [0, -0.1, 0], w: 0.135, f: 0.135 }], 10, (x, _y, z) => WOOD[Math.abs(Math.floor(Math.atan2(z, x) * 3)) % 3]!, { open: 'end', vary: 0.04 });
    for (const y of [-0.29, -0.15]) c.loft([{ at: [0, y, 0], w: 0.114 + (y + 0.33) * 0.13, f: 0.114 + (y + 0.33) * 0.13 }, { at: [0, y + 0.022, 0], w: 0.117 + (y + 0.33) * 0.13, f: 0.117 + (y + 0.33) * 0.13 }], 10, IRON, { open: 'both' });
    c.loft([{ at: [0, -0.135, 0], w: 0.126, f: 0.126 }, { at: [0, -0.128, 0], w: 0.02, f: 0.02 }], 10, '#fffaf0');
    for (let i = 0; i < 6; i++) { const p = (k: number): [number, number, number] => [Math.cos((k / 6) * 3.14) * 0.132, -0.11 + Math.sin((k / 6) * 3.14) * 0.11, 0]; c.beam(p(i), p(i + 1), 0.007, IRON, 4); }
  } },
  sieve: { carried: 'hip', draw: (c) => { c.loft([{ at: [0, -0.02, 0], w: 0.25, f: 0.25 }, { at: [0, 0.035, 0], w: 0.26, f: 0.26 }], 14, STRAW[0], { open: 'both', vary: 0.07 }).loft([{ at: [0, -0.018, 0], w: 0.25, f: 0.25 }, { at: [0, -0.01, 0], w: 0.02, f: 0.02 }], 14, STRAW[2], { vary: 0.1 }).loft([{ at: [0, -0.004, 0], w: 0.16, f: 0.15 }, { at: [0, 0.03, 0], w: 0.05, f: 0.05 }], 9, '#8a4a2c', { vary: 0.2 }); } },
  'watering-can': { carried: 'hand', draw: (c) => { c.loft([{ at: [0, -0.3, 0.02], w: 0.105, f: 0.105 }, { at: [0, -0.1, 0.02], w: 0.09, f: 0.09 }], 10, '#7f8a8c').beam([0, -0.25, 0.1], [0, -0.06, 0.34], 0.019, '#7f8a8c', 6, 0.015).beam([0, -0.07, 0.33], [0, -0.04, 0.37], 0.022, IRON, 7, 0.045); for (let i = 0; i < 5; i++) { const a = -0.5 + (i / 5) * 4.1; const p = (k: number): [number, number, number] => [0, -0.09 + Math.sin(k) * 0.095, -Math.cos(k) * 0.085 + 0.01]; c.beam(p(a), p(a + 0.82), 0.011, IRON, 4); } } },
  mug: { carried: 'hand', draw: (c) => { c.loft([{ at: [0, -0.035, 0.05], w: 0.034, f: 0.034 }, { at: [0, 0.04, 0.05], w: 0.04, f: 0.04 }], 8, '#e9e4da', { open: 'end' }).loft([{ at: [0, 0.025, 0.05], w: 0.036, f: 0.036 }, { at: [0, 0.027, 0.05], w: 0.01, f: 0.01 }], 8, '#3a2417').beam([0, 0.025, 0.012], [0, -0.02, 0.012], 0.008, BLUE_RIM, 4).loft([{ at: [0, 0.034, 0.05], w: 0.042, f: 0.042 }, { at: [0, 0.044, 0.05], w: 0.042, f: 0.042 }], 8, BLUE_RIM, { open: 'both' }); } },
  // Of clay, for water, on a coil of cloth.
  jug: { carried: 'head', draw: (c) => { c.loft([{ at: [0, 0, 0], w: 0.1, f: 0.1 }, { at: [0, 0.035, 0], w: 0.1, f: 0.1 }], 9, CLOTH[0]).loft([{ at: [0, 0.03, 0], w: 0.07, f: 0.07 }, { at: [0, 0.12, 0], w: 0.15, f: 0.15 }, { at: [0, 0.22, 0], w: 0.14, f: 0.14 }, { at: [0, 0.3, 0], w: 0.06, f: 0.06 }, { at: [0, 0.35, 0], w: 0.08, f: 0.08 }], 11, '#b0643f', { vary: 0.05 }); } },
  bundle: { carried: 'head', draw: (c) => { c.loft([{ at: [0, 0, 0], w: 0.12, f: 0.12 }, { at: [0, 0.08, 0], w: 0.25, f: 0.22 }, { at: [0, 0.18, 0], w: 0.22, f: 0.2 }, { at: [0, 0.26, 0], w: 0.05, f: 0.05 }], 9, WHITE, { vary: 0.05, rough: () => (c.rng() - 0.5) * 0.15 }); for (const s of [-1, 1]) c.triangles([0, 0.25, 0, s * 0.12, 0.34, 0.03, s * 0.1, 0.25, -0.05], CLOTH[4]); c.ball(0.05, CLOTH[4], 0, 0.265, 0, [1, 0.8, 1], 0).ball(0.07, CLOTH[0], 0.13, 0.16, 0.13, [1.3, 0.8, 1], 0); } },
  // A wet cloth, folded over itself on the stone.
  washing: { carried: 'hand', draw: (c) => { c.sheet((u, v) => [(u - 0.5) * 0.36, Math.sin(u * 9 + v * 4) * 0.018 - v * v * 0.1, -0.06 + v * 0.26], 7, 4, WHITE, 0.08).sheet((u, v) => [(u - 0.5) * 0.24 + 0.03, 0.022 + Math.sin(u * 8) * 0.014, -0.05 + v * 0.13], 5, 2, CLOTH[4]); } },
  sewing: { carried: 'hand', draw: (c) => { c.sheet((u, v) => [(u - 0.1) * 0.34, -0.02 - Math.sin(u * 3.1) * 0.03 - v * v * 0.16, 0.02 + v * 0.17], 4, 3, CLOTH[4], 0.1).sheet((u, v) => [(u - 0.1) * 0.2, -0.013 - Math.sin(u * 3.1) * 0.03 - v * 0.03, 0.02 + v * 0.07], 2, 1, CLOTH[1]); } },
  // The wooden tray of the women who sell in the street: a white cloth, rolls, a corn cake and squares of cocada.
  tray: { carried: 'head', draw: (c) => {
    c.loft([{ at: [0, 0, 0], w: 0.1, f: 0.1 }, { at: [0, 0.035, 0], w: 0.1, f: 0.1 }], 9, CLOTH[0]);
    c.loft([{ at: [0, 0.035, 0], w: 0.27, f: 0.2 }, { at: [0, 0.075, 0], w: 0.31, f: 0.235 }], 14, WOOD[1], { vary: 0.04 }).loft([{ at: [0, 0.07, 0], w: 0.29, f: 0.215 }, { at: [0, 0.082, 0], w: 0.02, f: 0.02 }], 14, WHITE);
    for (let i = 0; i < 6; i++) c.ball(0.042, ['#d49a4a', '#c98a45', '#e3b56a'][i % 3]!, -0.19 + (i % 3) * 0.075, 0.105 + (i > 2 ? 0.006 : 0), i > 2 ? 0.075 : -0.02, [1, 0.75, 1.25], 1);
    c.loft([{ at: [0.13, 0.08, 0.02], w: 0.09, f: 0.09 }, { at: [0.13, 0.15, 0.02], w: 0.085, f: 0.085 }], 12, '#e8b23f').loft([{ at: [0.13, 0.15, 0.02], w: 0.082, f: 0.082 }, { at: [0.13, 0.158, 0.02], w: 0.01, f: 0.01 }], 12, '#b9722f');
    for (let i = 0; i < 4; i++) c.box(0.05, 0.03, 0.04, i % 2 ? '#fffaf0' : '#d99a55', -0.09 + i * 0.062, 0.1, -0.13);
  } },
  // For who has walked a lot already.
  cane: { carried: 'hand', draw: (c) => { c.beam([0, 0.02, 0], [0, -0.8, 0.18], 0.013, OLD_WOOD[0], 6, 0.01).beam([0, 0.025, -0.05], [0, 0.03, 0.06], 0.016, OLD_WOOD[1], 6); } },
  ...PAMONHA_TOOLS,
  ...RICE_TOOLS,
  ...FISHING_TOOLS,
  // Open, with the hand under its spine.
  book: { carried: 'hand', draw: (c) => { for (const s of [-1, 1]) { c.triangles([0, 0, -0.1, s * 0.15, 0.035, -0.1, s * 0.15, 0.035, 0.1, 0, 0, -0.1, s * 0.15, 0.035, 0.1, 0, 0, 0.1], '#a3392c').triangles([0, 0.014, -0.09, s * 0.138, 0.047, -0.09, s * 0.138, 0.047, 0.09, 0, 0.014, -0.09, s * 0.138, 0.047, 0.09, 0, 0.014, 0.09], '#fffaf0'); for (let i = 0; i < 4; i++) c.box(0.085, 0.004, 0.008, '#8b7455', s * 0.07, 0.034, -0.055 + i * 0.035); } } },
  rosary: { carried: 'hand', draw: (c) => { for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.28; c.ball(0.0095, DARK_WOOD, Math.sin(a) * 0.035, -0.075 + Math.cos(a) * 0.075, 0.03, [1, 1, 1], 0); } c.box(0.009, 0.055, 0.007, DARK_WOOD, 0, -0.185, 0.03).box(0.032, 0.009, 0.007, DARK_WOOD, 0, -0.175, 0.03); } },
};
const BLUE_RIM = '#3f6fb0';

/** Everything that is held and does not bend. */
export const stuff = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });

const made = new Map<Tool, THREE.BufferGeometry>();
export function toolMesh(tool: Tool): THREE.Mesh {
  let geometry = made.get(tool);
  if (!geometry) {
    const c = new Clay(5);
    TOOLS[tool].draw(c);
    made.set(tool, (geometry = c.geometry()));
  }
  const mesh = new THREE.Mesh(geometry, stuff);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
