import * as THREE from 'three';
import { LOG } from '@paiol/gente-bichos';
import type { Point } from '@paiol/sim';
import { clamp, createRng, lerp, noise, smoothstep } from '../core/random';
import { Builder } from './builder';
import { instanced } from './greenery';
import type { Spot } from './greenery';
import { Shoals } from './fish';
import { ground, height, naturalHeight } from './land';
import { DARK_WOOD, OLD_WOOD, STONE } from './palette';
import { Plant } from './plants';
import { plantMaterial, season, windTime } from './wind';

/**
 * The stream crosses the whole place, winding, from the woods of one side to those of the other. It has the meadow
 * between the yard and the largo to itself, and passes between the clearings, so nothing is ever built over it.
 */
const COURSE: readonly (readonly [number, number])[] = [
  [-108, 24], [-94, 19], [-80, 23.4], [-67, 19.6], [-56, 22.6], [-46, 20.2], [-38, 23], [-31, 21.6], [-24, 22.6], [-17.4, 26.8], [-10.5, 28.8], [-3.8, 28.2], [2.4, 26.6], [8.6, 24.5], [15, 24.5],
  [21.4, 27], [27.6, 26.2], [31.8, 20.6], [32, 14], [35, 8.2], [41.5, 5.6], [51, 7.4], [61, 3.8], [73, 7.4], [86, 2.5], [102, 5],
];
export interface Bridge extends Point {
  /** Which way one crosses it: 0 along z. */
  readonly turn: number;
  readonly width: number;
  readonly long: number;
  readonly rise: number;
}
/** Where the road goes over the stream, some steps after the gate. */
export const BRIDGE: Bridge = { x: 2.4, z: 26.6, turn: 0.29, width: 3.1, long: 4, rise: 0.3 };
/** Two planks on the trail to the clearing behind the yard, there once it is open. */
const FOOTBRIDGE: Bridge = { x: -30.9, z: 21.6, turn: 0.45, width: 2.1, long: 4.2, rise: 0.16 };
const BRIDGES = [BRIDGE, FOOTBRIDGE] as const;
/** A point as a bridge sees it: `u` across it and `v` along it. */
function onto({ x, z, turn }: Bridge, px: number, pz: number): { u: number; v: number } {
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  return { u: (px - x) * c - (pz - z) * s, v: (px - x) * s + (pz - z) * c };
}
/** The other way around. */
function off({ x, z, turn }: Bridge, u: number, v: number): Point {
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  return { x: x + u * c + v * s, z: z - u * s + v * c };
}
/** The pool where clothes are washed, on the side of the largo and clear of the big tree. */
export const POOL = { x: -10.5, z: 28.8 } as const;
/** The bank before it, kept open for whoever washes. */
const atPool = (x: number, z: number): boolean => Math.abs(x - POOL.x - 0.6) < 5.4 && z > POOL.z - 0.3 && z < POOL.z + 4;
const HALF = 1.08;
/** How far below the ground the water runs, and how far from the middle the banks begin. */
const BELOW = 0.24;
const BANK = 2.2;
/** A field is on the low ground when it comes this close to the middle of the water. */
const LOW_GROUND = 7;
/** Closer than this to the middle nobody walks, except over the bridge. */
const DEEP = 1.4;

export interface Reach extends Point { readonly level: number; readonly half: number; readonly along: number }

const CELL = 0.5;
const BOX = { x0: -118, z0: -8, cols: 462, rows: 84 } as const;
/** As far from the water as anyone needs to know. */
const FAR = 9;

interface Bed { readonly reaches: readonly Reach[]; readonly away: Float32Array; readonly level: Float32Array; readonly half: Float32Array }
let bed: Bed | null = null;

/** Made when first asked, because it follows the lie of the land. */
function bedOf(): Bed {
  if (bed) return bed;
  const curve = new THREE.CatmullRomCurve3(COURSE.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
  const count = Math.round(curve.getLength() / CELL);
  const points = curve.getSpacedPoints(count);
  const rough = points.map((p) => naturalHeight(p.x, p.z));
  const reaches = points.map((p, i): Reach => {
    let sum = 0;
    let many = 0;
    // Smooth water over uneven ground.
    for (let k = Math.max(0, i - 8); k <= Math.min(count, i + 8); k++) { sum += rough[k]!; many++; }
    const pool = 1 - smoothstep(1.5, 4.6, Math.hypot(p.x - POOL.x, p.z - POOL.z));
    const narrow = 1 - smoothstep(1.6, 3.4, Math.min(...BRIDGES.map((b) => Math.hypot(p.x - b.x, p.z - b.z))));
    const half = (HALF + (noise(i / 9, 3) - 0.5) * 0.42) * (1 - narrow * 0.16) + pool * 0.42;
    return { x: p.x, z: p.z, level: sum / many - BELOW, half, along: i * CELL };
  });
  const cells = BOX.cols * BOX.rows;
  const [away, level, half] = [new Float32Array(cells).fill(FAR), new Float32Array(cells), new Float32Array(cells).fill(HALF)];
  reaches.slice(1).forEach((b, k) => {
    const a = reaches[k]!;
    const [dx, dz] = [b.x - a.x, b.z - a.z];
    const long = dx * dx + dz * dz;
    const [i0, i1] = [Math.floor((Math.min(a.x, b.x) - FAR - BOX.x0) / CELL), Math.ceil((Math.max(a.x, b.x) + FAR - BOX.x0) / CELL)];
    const [j0, j1] = [Math.floor((Math.min(a.z, b.z) - FAR - BOX.z0) / CELL), Math.ceil((Math.max(a.z, b.z) + FAR - BOX.z0) / CELL)];
    for (let j = Math.max(0, j0); j <= Math.min(BOX.rows - 1, j1); j++) {
      for (let i = Math.max(0, i0); i <= Math.min(BOX.cols - 1, i1); i++) {
        const [x, z] = [BOX.x0 + i * CELL, BOX.z0 + j * CELL];
        const t = clamp(((x - a.x) * dx + (z - a.z) * dz) / long, 0, 1);
        const d = Math.hypot(x - a.x - dx * t, z - a.z - dz * t);
        const c = j * BOX.cols + i;
        if (d >= away[c]!) continue;
        away[c] = d;
        level[c] = lerp(a.level, b.level, t);
        half[c] = lerp(a.half, b.half, t);
      }
    }
  });
  bed = { reaches, away, level, half };
  return bed;
}

/** One of the maps, between its cells. */
function read(map: Float32Array, x: number, z: number, outside: number): number {
  const u = (x - BOX.x0) / CELL;
  const v = (z - BOX.z0) / CELL;
  const i = Math.floor(u);
  const j = Math.floor(v);
  if (i < 0 || j < 0 || i >= BOX.cols - 1 || j >= BOX.rows - 1) return outside;
  const k = j * BOX.cols + i;
  const f = u - i;
  const g = v - j;
  return (map[k]! * (1 - f) + map[k + 1]! * f) * (1 - g) + (map[k + BOX.cols]! * (1 - f) + map[k + BOX.cols + 1]! * f) * g;
}

/** Metres to the middle of the stream, up to `FAR`. */
export const streamAway = (x: number, z: number): number => read(bedOf().away, x, z, FAR);

/** The ground at a point, once the water has dug its bed. */
export function carve(x: number, z: number, natural: number): number {
  const away = streamAway(x, z);
  if (away >= FAR - 1) return natural;
  const { level, half } = bedOf();
  const water = read(level, x, z, natural);
  const wide = read(half, x, z, HALF);
  const dig = Math.max(0, natural - water);
  // Steeper by the water, and longer where the hill is high.
  const bank = BANK + Math.max(0, dig - 0.4) * 1.6;
  if (away >= bank) return natural;
  const shore = water + 0.05;
  if (away > wide) return lerp(shore, natural, smoothstep(wide, bank, away));
  return shore - 0.4 * (1 - smoothstep(wide * 0.35, wide, away));
}

/** How high the planks of a bridge are, `v` metres along it. */
function deck(bridge: Bridge, v: number): number {
  const t = clamp(v / (bridge.long / 2), -1, 1);
  const end = off(bridge, 0, (t < 0 ? -1 : 1) * (bridge.long / 2));
  return naturalHeight(end.x, end.z) + 0.04 + bridge.rise * (1 - t * t);
}

/** The planks of a bridge, for whoever walks there. Null anywhere else. */
export function deckAt(x: number, z: number): number | null {
  for (const bridge of BRIDGES) {
    const { u, v } = onto(bridge, x, z);
    if (Math.abs(u) <= bridge.width / 2 && Math.abs(v) <= bridge.long / 2) return deck(bridge, v);
  }
  return null;
}
/** Close to a bridge, with this much to spare. */
const nearBridge = (x: number, z: number, room: number): boolean =>
  BRIDGES.some((b) => { const { u, v } = onto(b, x, z); return Math.abs(u) < b.width / 2 + room && Math.abs(v) < b.long / 2 + room; });

/** Water in the way of whoever is on foot. */
export const isWater = (x: number, z: number): boolean =>
  streamAway(x, z) < DEEP && !BRIDGES.some((b) => { const { u, v } = onto(b, x, z); return Math.abs(u) < b.width / 2 - 0.35 && Math.abs(v) < b.long / 2 + 0.6; });

/** Both ends of each bridge, and places from where they are in sight. */
const TURNS: readonly Point[] = [...BRIDGES.flatMap((b) => [off(b, 0, -b.long / 2 - 0.4), off(b, 0, b.long / 2 + 0.4)]), { x: -19, z: 19 }, { x: 21, z: 19 }, { x: -17, z: 31.5 }, { x: 15, z: 29.5 }, { x: 29, z: 31 }, { x: -34, z: 25.5 }];
/** Straight from one to the other without wet feet. */
export const isDry = (a: Point, b: Point): boolean => {
  const steps = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.5);
  // Whoever starts or ends at the water's edge may.
  for (let k = 2; k < steps - 1; k++) if (isWater(lerp(a.x, b.x, k / steps), lerp(a.z, b.z, k / steps))) return false;
  return true;
};

/** For whoever has no way around what was built and goes straight on: at least they take the bridge. Without the start. */
export function dryWay(from: Point, to: Point): Point[] {
  if (isDry(from, to)) return [to];
  let ways: { at: Point; past: readonly Point[]; long: number }[] = [{ at: from, past: [], long: 0 }];
  let best: { past: readonly Point[]; long: number } | null = null;
  for (let leg = 0; leg < 4; leg++) {
    ways = ways.flatMap(({ at, past, long }) => TURNS.filter((t) => !past.includes(t) && isDry(at, t)).map((t) => ({ at: t, past: [...past, t], long: long + Math.hypot(t.x - at.x, t.z - at.z) })));
    for (const { at, past, long } of ways) {
      const whole = long + Math.hypot(to.x - at.x, to.z - at.z);
      if ((!best || whole < best.long) && isDry(at, to)) best = { past, long: whole };
    }
  }
  return best ? [...best.past, to] : [to];
}

/** A piece of land close enough to stay wet. */
export function isLowGround(outline: readonly Point[]): boolean {
  return outline.some((a, i) => {
    const b = outline[(i + 1) % outline.length]!;
    const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z)));
    return Array.from({ length: steps }, (_, k) => k / steps).some((t) => streamAway(lerp(a.x, b.x, t), lerp(a.z, b.z, t)) < LOW_GROUND);
  });
}

/** How near the ear is to the water: 0 far, 1 beside it. `distance` is that of the view. */
export function heardAt(x: number, z: number, distance: number): number {
  const { reaches } = bedOf();
  let best = 1e9;
  for (let i = 0; i < reaches.length; i += 4) best = Math.min(best, Math.hypot(reaches[i]!.x - x, reaches[i]!.z - z));
  return clamp(1 - (best + distance * 0.5 - 8) / 34, 0, 1);
}

// ---- What is seen.

/** Slow light over the water, all in one pass and without transparency, so that it costs as much as any other ground. */
export function waterMaterial(shallow: string, deep: string): THREE.MeshLambertMaterial {
  const material = new THREE.MeshLambertMaterial({ color: '#ffffff' });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uTime: windTime, uWet: season.wet, uShallow: { value: new THREE.Color(shallow) }, uDeep: { value: new THREE.Color(deep) } });
    shader.vertexShader = `attribute vec2 flow;\nvarying vec2 vFlow;\n${shader.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFlow = flow;');
    shader.fragmentShader = `uniform float uTime;\nuniform float uWet;\nuniform vec3 uShallow;\nuniform vec3 uDeep;\nvarying vec2 vFlow;\n${shader.fragmentShader}`.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
       float side = abs(vFlow.x);
       float bend = sin(vFlow.y * 0.9 + vFlow.x * 2.0) * 0.35;
       float run = vFlow.y * 2.1 - uTime * 1.5;
       float ripple = sin(run + bend * 4.0 + vFlow.x * 3.0) * sin(run * 0.43 + vFlow.x * 7.0 + 1.7);
       // Lights come and go in patches, longer than they are wide.
       float patches = smoothstep(0.1, 0.8, sin(vFlow.y * 0.37 - uTime * 0.21 + vFlow.x * 1.9) * sin(vFlow.y * 0.83 + uTime * 0.13));
       float glint = smoothstep(0.62, 0.98, sin(run * 1.13 + vFlow.x * 13.0 + bend * 9.0) * sin(run * 0.47 - vFlow.x * 6.0 + bend * 5.0)) * patches;
       vec3 water = mix(uDeep, uShallow, smoothstep(0.25, 0.95, side + ripple * 0.12));
       water = mix(water, vec3(0.36, 0.27, 0.16), uWet * 0.28);
       water += ripple * 0.022 + glint * (0.24 - uWet * 0.15);
       // Foam where it touches the bank.
       water = mix(water, vec3(0.86, 0.93, 0.88), smoothstep(0.86, 0.97, side + ripple * 0.05) * 0.4);
       diffuseColor.rgb = water;`,
    );
  };
  material.customProgramCacheKey = () => 'water';
  return material;
}

/** Joins the crosswise rows of points of a ribbon. */
function ribbon(rows: number, across: number, at: (row: number, i: number) => { p: readonly [number, number, number]; uv: readonly [number, number] }, name: 'uv' | 'flow'): THREE.BufferGeometry {
  const [position, uv, index]: number[][] = [[], [], []];
  for (let r = 0; r < rows; r++) {
    for (let i = 0; i < across; i++) {
      const v = at(r, i);
      position!.push(...v.p);
      uv!.push(...v.uv);
      if (!r || !i) continue;
      const d = r * across + i;
      const [a, b, c] = [d - across - 1, d - across, d - 1];
      index!.push(a, b, c, b, d, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position!, 3));
  g.setAttribute(name, new THREE.Float32BufferAttribute(uv!, 2));
  g.setIndex(index!);
  g.computeVertexNormals();
  // Whichever way the ribbon runs, it is seen from above.
  if (g.getAttribute('normal').getY(across + 1) < 0) { g.setIndex(index!.map((_, k) => index![k - (k % 3) + (2 - (k % 3))]!)); g.computeVertexNormals(); }
  return g;
}

/** Metres to each side of the middle, closer together where the bank bends. */
const ACROSS = [-6, -4.4, -3.3, -2.6, -2.1, -1.7, -1.35, -1, -0.5, 0, 0.5, 1, 1.35, 1.7, 2.1, 2.6, 3.3, 4.4, 6] as const;
/** Where the ground of the whole place goes under that of the banks. */
export const BURIED = 2.3;

function build(bridge: Bridge): THREE.Mesh {
  const b = new Builder(createRng(412));
  const { x, z, turn, width, long } = bridge;
  const y = (v: number): number => deck(bridge, v);
  const steps = 8;
  b.at(x, 0, z, turn, () => {
    // Trunks under the planks, following their bow.
    for (const side of width > 2.5 ? [-1, 0, 1] : [-1, 1]) for (let i = 0; i < steps; i++) {
      const [from, to] = [-long / 2 + (long * i) / steps, -long / 2 + (long * (i + 1)) / steps];
      b.beam([side * (width / 2 - 0.35), y(from) - 0.19, from], [side * (width / 2 - 0.35), y(to) - 0.19, to], 0.13, DARK_WOOD, 6);
    }
    const planks = Math.round(long * 3.6);
    for (let i = 0; i < planks; i++) {
      const v = (-0.5 + (i + 0.5) / planks) * (long - 0.04);
      const tilt = (y(Math.min(long / 2, v + 0.05)) - y(Math.max(-long / 2, v - 0.05))) / 0.1;
      b.add(new THREE.BoxGeometry(width + (b.rng() - 0.5) * 0.16, 0.07, long / planks - 0.035).rotateX(-Math.atan(tilt)).rotateY((b.rng() - 0.5) * 0.02).translate((b.rng() - 0.5) * 0.05, y(v) - 0.04, v), OLD_WOOD[Math.floor(b.rng() * 3)]!, 0.06);
    }
    // The small one has a rail on one side only.
    for (const side of width > 2.5 ? [-1, 1] : [1]) {
      const px = side * (width / 2 - 0.08);
      const posts = [-long / 2 + 0.2, -long / 6, long / 6, long / 2 - 0.2];
      for (const v of posts) b.post(0.065, 0.88, DARK_WOOD, px, y(v) - 0.1, v, 6);
      posts.slice(1).forEach((v, i) => { for (const up of width > 2.5 ? [0.42, 0.74] : [0.74]) b.beam([px, y(posts[i]!) + up, posts[i]!], [px, y(v) + up, v], up > 0.5 ? 0.05 : 0.036, OLD_WOOD[i % 3]!, 6); });
    }
  });
  return b.mesh();
}

/** Flat stones at the pool, one for each woman. The child plays further along. */
const WASHING = [{ x: POOL.x - 1.8, z: POOL.z + 1.3 }, { x: POOL.x, z: POOL.z + 1.65 }, { x: POOL.x + 1.8, z: POOL.z + 1.65 }] as const;

export interface BankSpot extends Point { readonly y: number; readonly turn: number }
/** Kneeling behind the stone, with the water ahead. */
export const washingSpots = (): BankSpot[] => WASHING.map(({ x, z }) => ({ x, z: z + 0.42, y: height(x, z + 0.42), turn: Math.PI }));
export const playingSpots = (): BankSpot[] => ([[3.8, 1.65, Math.PI], [-3.7, 1.35, Math.PI - 0.4], [5.1, 1.55, Math.PI + 0.4]] as const).map(([along, out, turn]) => { const [x, z] = [POOL.x + along, POOL.z + out]; return { x, z, y: height(x, z), turn }; });

/** Trunks to sit on with a rod, on the side of the yard: how far along the map each one is. */
const TRUNKS = [9.4, 14.6] as const;
const TRUNK = 3;
/** From the middle of the water to the trunk. */
const SEATED = 2.35;
interface Trunk extends Point { readonly turn: number }
function trunks(): Trunk[] {
  const { reaches } = bedOf();
  return TRUNKS.map((x) => {
    const i = reaches.findIndex((r) => r.x >= x);
    const [a, b] = [reaches[i - 2]!, reaches[i + 2]!];
    // Looking at the water, which runs from west to east here.
    const turn = Math.atan2(-(b.z - a.z), b.x - a.x);
    return { x: reaches[i]!.x - Math.sin(turn) * SEATED, z: reaches[i]!.z - Math.cos(turn) * SEATED, turn };
  });
}
/** For each trunk: the middle for the oldest and a side for each child. `behind` is where one comes from. */
export const fishingSpots = (): (BankSpot & { readonly behind: Point })[][] => trunks().map(({ x, z, turn }) => [0, -1.05, 1.05].map((side) => {
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  const at = { x: x + c * side + s * 0.06, z: z - s * side + c * 0.06 };
  return { ...at, y: height(x, z), turn, behind: { x: at.x - s * 0.75, z: at.z - c * 0.75 } };
}));
const nearTrunk = (x: number, z: number, room: number): boolean => trunks().some((t) => Math.hypot(t.x - x, t.z - z) < room);

function stones(): THREE.Mesh {
  const b = new Builder(createRng(87));
  for (const { x, z } of WASHING) {
    const y = ground(x, z);
    b.add(new THREE.CylinderGeometry(0.4, 0.5, 0.3, 9).scale(1.15, 1, 0.8).rotateX(-0.12).translate(x, y + 0.08, z - 0.12), STONE[2], 0.06);
  }
  for (const { x, z, turn } of trunks()) {
    const y = height(x, z) + LOG / 2;
    const [c, s] = [(Math.cos(turn) * TRUNK) / 2, (-Math.sin(turn) * TRUNK) / 2];
    b.beam([x - c, y, z - s], [x + c, y + 0.02, z + s], LOG / 2, OLD_WOOD[1]!, 9);
    for (const end of [-1, 1]) b.beam([x + c * end, y, z + s * end], [x + c * end * 1.012, y, z + s * end * 1.012], LOG / 2 - 0.025, '#d9b27a', 9);
  }
  const { reaches } = bedOf();
  reaches.forEach((r, i) => {
    const next = reaches[i + 1];
    if (!next || i % 3 || b.rng() < 0.42) return;
    const long = Math.hypot(next.x - r.x, next.z - r.z) || 1;
    const side = b.rng() < 0.5 ? -1 : 1;
    const out = r.half + (b.rng() - 0.35) * 0.55;
    const [x, z] = [r.x - ((next.z - r.z) / long) * out * side, r.z + ((next.x - r.x) / long) * out * side];
    if (nearBridge(x, z, 0.4)) return;
    if (WASHING.some((w) => Math.hypot(w.x - x, w.z - z) < 1.3) || atPool(x, z) || nearTrunk(x, z, 1.9)) return;
    const size = 0.14 + b.rng() ** 2 * 0.36;
    b.ball(size, STONE[Math.floor(b.rng() * 3)]!, x, ground(x, z) + size * 0.22, z, [1.2, 0.62, 1], 1, 0.06);
  });
  return b.mesh();
}

/** Taboa: tall blades with brown heads. */
function reed(): THREE.BufferGeometry {
  const plant = new Plant(93).fronds(9, 0, 0.34, 0.03, 1.5, 0.2, ['#6f9c3e', '#82b048', '#5f8c38']);
  for (const [x, z, h] of [[0.06, 0.03, 1.42], [-0.08, 0.06, 1.2], [0.01, -0.09, 1.55]] as const) plant.limb([x, 0, z], [x * 1.6, h, z * 1.6], 0.012, 0.01, 3, '#8fae4a', 1.6).limb([x * 1.45, h * 0.84, z * 1.45], [x * 1.62, h * 1.0, z * 1.62], 0.042, 0.038, 6, '#7a4a28', 1.6);
  return plant.geometry();
}
/** Broad leaves that like their feet wet. */
const lily = (): THREE.BufferGeometry => new Plant(94).fronds(8, 0.02, 0.62, 0.15, 0.62, 0.42, ['#5fa045', '#74b04e', '#4f8f3c']).fronds(3, 0.5, 0.16, 0.07, 0.22, 0.02, ['#fffaf0', '#fff3dc'], 0.05, 0.04).geometry();

function growing(): THREE.InstancedMesh[] {
  const R = createRng(141);
  const [reeds, lilies]: Spot[][] = [[], []];
  const { reaches } = bedOf();
  reaches.forEach((r, i) => {
    const next = reaches[i + 1];
    // Deep in the woods nobody sees them.
    if (!next || Math.abs(r.x) > 52) return;
    const long = Math.hypot(next.x - r.x, next.z - r.z) || 1;
    for (const side of [-1, 1]) {
      const [luck, out, size, turn, kind] = [R(), R(), R(), R(), R()];
      // In clumps, with open bank between them.
      if (luck > smoothstep(0.42, 0.72, noise(i / 7 + side * 40, 8)) * 0.95) continue;
      const d = r.half + 0.02 + out * 0.5;
      const [x, z] = [r.x - ((next.z - r.z) / long) * d * side, r.z + ((next.x - r.x) / long) * d * side];
      if (nearBridge(x, z, 0.9)) continue;
      // The way to the water stays open at the pool, and before who fishes.
      if (atPool(x, z) || nearTrunk(x, z, 2.4)) continue;
      const spot: Spot = { x, y: ground(x, z) - 0.05, z, r: 0.8 + size * 0.5, h: 0.75 + size * 0.45, turn: turn * 6.28, color: new THREE.Color().setScalar(0.9 + size * 0.2) };
      (kind < 0.62 ? reeds! : lilies!).push(spot);
    }
  });
  const material = plantMaterial(0.07);
  return [instanced(reed(), material, reeds!, false), instanced(lily(), material, lilies!, false)];
}

const WASHED = ['#fffaf0', '#c72d65', '#9fc4e8', '#f0c23b', '#fffaf0', '#1c8a7a'] as const;
/** Clothes spread on the grass to whiten in the sun, behind the stones. */
function spread(): THREE.Mesh {
  const b = new Builder(createRng(66));
  WASHED.forEach((color, i) => {
    const [x, z] = [POOL.x - 4 + i * 1.62, POOL.z + 3 + (i % 2 ? 0.05 : -0.12)];
    b.at(x, height(x, z) + 0.2, z, (b.rng() - 0.5) * 0.4, () => {
      b.box(i % 3 ? 0.8 : 1.25, 0.02, 0.7, color, 0, 0, 0, 0.03);
      if (i % 3 === 0) b.box(1.26, 0.022, 0.06, '#c72d65', 0, 0.002, 0.27, 0.02);
    });
  });
  return b.mesh();
}

/** The water, its banks, the bridge and what grows there. `land` paints the banks as it paints everything else. */
export class Stream {
  readonly group = new THREE.Group();
  private readonly clothes = spread();
  private readonly footbridge = build(FOOTBRIDGE);
  private readonly spark = new THREE.Mesh(new THREE.OctahedronGeometry(0.09), new THREE.MeshBasicMaterial({ color: '#f4fdff' }));

  private readonly shoals = new Shoals(bedOf().reaches);

  constructor(land: THREE.Material, uvOf: (x: number, z: number) => readonly [number, number]) {
    const all = bedOf().reaches;
    // A row every metre is enough for so soft a bend.
    const reaches = all.filter((_, i) => i % 2 === 0 || i === all.length - 1);
    /** The way across, at each point. */
    const side = reaches.map((_, i) => {
      const [a, b] = [reaches[Math.max(0, i - 1)]!, reaches[Math.min(reaches.length - 1, i + 1)]!];
      const long = Math.hypot(b.x - a.x, b.z - a.z) || 1;
      return { x: -(b.z - a.z) / long, z: (b.x - a.x) / long };
    });
    const banks = new THREE.Mesh(ribbon(reaches.length, ACROSS.length, (r, i) => {
      const [x, z] = [reaches[r]!.x + side[r]!.x * ACROSS[i]!, reaches[r]!.z + side[r]!.z * ACROSS[i]!];
      return { p: [x, ground(x, z) + (Math.abs(ACROSS[i]!) > 5 ? -0.02 : 0.012), z], uv: uvOf(x, z) };
    }, 'uv'), land);
    banks.receiveShadow = true;
    const lanes = [-1, -0.7, -0.35, 0, 0.35, 0.7, 1];
    const water = new THREE.Mesh(ribbon(reaches.length, lanes.length, (r, i) => {
      const { x, z, level, half, along } = reaches[r]!;
      const out = (half + 0.12) * lanes[i]!;
      return { p: [x + side[r]!.x * out, level, z + side[r]!.z * out], uv: [lanes[i]!, along] };
    }, 'flow'), waterMaterial('#a9bf8f', '#54897f'));
    water.receiveShadow = true;
    this.clothes.visible = this.spark.visible = false;
    this.clothes.castShadow = false;
    this.spark.position.set(POOL.x - 0.4, ground(POOL.x, POOL.z) + 0.52, POOL.z + 1);
    this.group.add(banks, water, build(BRIDGE), this.footbridge, stones(), ...growing(), this.clothes, this.spark, this.shoals.group);
  }

  /** The clearings that are open, by id: a trail brings its own bridge. */
  clear(open: readonly string[]): void {
    this.footbridge.visible = open.includes('banana');
  }

  /** `washing` while someone is there; `gem` while something shines in the gravel. */
  follow(washing: boolean, gem: boolean): void {
    this.clothes.visible = washing;
    this.spark.visible = gem;
  }

  update(time: number): void {
    this.shoals.update(time);
    if (!this.spark.visible) return;
    this.spark.rotation.y = time * 1.4;
    this.spark.scale.setScalar(0.55 + 0.6 * Math.max(0, Math.sin(time * 2.6)) ** 3);
  }
}
