import * as THREE from 'three';
import { clamp, lerp, noise, smoothstep } from '../core/random';
import { clearingEdge, CLEARINGS, distanceTo } from './clearings';
import type { Clearing } from './clearings';
import { WEAR, wearMap } from './wear';
import { DRY_GRASS, season } from './wind';

/** The yard the player builds in, centred on 0,0. +z is towards the gate. */
export const YARD = { width: 38, depth: 37 } as const;

/** The clearing by the road, beyond the gate, where the village starts: the church, its feasts and, one day, the neighbours. */
export const LARGO = { x: 2, z: 45, width: 46, depth: 35 } as const;

/** What the player does not move. */
export const PLACE = {
  corn: { x: 26, z: -4, w: 8, d: 15 },
  gate: { x: 0.8, z: 20.4 },
} as const;

/** How far the woods go, around the middle of the yard and the largo. */
export const WORLD = { x: 0, z: 22, radius: 128 } as const;

/** The road beyond the gate. Inside the yard the paths come from use, in `wear.ts`. */
export const ROAD: readonly (readonly [number, number])[] = [
  [0.8, 20.8], [1.2, 28], [4, 35], [10, 39.5], [20, 42], [31, 45], [44, 54], [58, 70], [70, 95],
];

/** The last answer, because the same point is asked about more than once in a row. */
const last = { x: NaN, z: NaN, away: 0 };
function pathDistance(x: number, z: number): number {
  if (x !== last.x || z !== last.z) { last.away = distanceTo(ROAD, x, z); last.x = x; last.z = z; }
  return last.away;
}

/** Gentle hills far away; almost flat where the family lives. */
export function height(x: number, z: number): number {
  const r = Math.hypot(x, z);
  const hills = (noise(x / 34 + 5, z / 34 + 9) - 0.42) * 7 + (noise(x / 13, z / 13) - 0.5) * 1.3;
  const village = Math.hypot(x - LARGO.x, (z - LARGO.z) * 1.2);
  // The places that may open are level too, before and after.
  let level = 1;
  for (const c of CLEARINGS) level *= smoothstep(22, 44, Math.hypot(x - c.x, z - c.z));
  return hills * level * smoothstep(22, 70, r) * smoothstep(25, 62, village) + (noise(x / 7 + 40, z / 7) - 0.5) * 0.16;
}

/** Negative inside the clearing, positive in the woods. `open` are the clearings that already are. */
export function woodsEdge(x: number, z: number, open: readonly Clearing[] = []): number {
  const a = Math.atan2(z, x);
  const radius = 32 + 6 * noise(Math.cos(a) * 2.3 + 8, Math.sin(a) * 2.3 + 3);
  const clearing = Math.hypot(x, z) - radius;
  // The largo is wider than deep.
  const square = Math.hypot(x - LARGO.x, (z - LARGO.z) * 1.22) - (27.5 + 5 * noise(Math.cos(a) * 3 + 20, z / 9 + 4));
  let edge = Math.min(clearing, square) - Math.max(0, 5.2 - pathDistance(x, z)) * 6;
  for (const c of open) edge = Math.min(edge, clearingEdge(c, x, z));
  return edge;
}

const inside = (x: number, z: number, p: { x: number; z: number; w: number; d: number }, soft: number): number =>
  1 - smoothstep(-soft, soft, Math.max(Math.abs(x - p.x) - p.w / 2, Math.abs(z - p.z) - p.d / 2));

/** Bare earth of the road, 0..1. The trails to the clearings come from use, in `wear.ts`. */
export function bare(x: number, z: number): number {
  if (pathDistance(x, z) > 3) return 0; // Past the reach of the noise below.
  const n = (noise(x / 1.7, z / 1.7) - 0.5) * 1.5 + (noise(x / 0.55 + 9, z / 0.55) - 0.5) * 0.5;
  return 1 - smoothstep(0.5, 1.7, pathDistance(x, z) + n * 0.45);
}

/** Tilled soil of the corn field, 0..1. */
export const tilled = (x: number, z: number): number => inside(x, z, PLACE.corn, 0.5);

/** How dark the earth is here, 0..1. */
const earthTint = (x: number, z: number): number => lerp(0.2, 0.9, noise(x / 2.4, z / 2.4 + 20));

const GRASS_A = new THREE.Color('#93ad52');
const GRASS_B = new THREE.Color('#719947');
const GRASS_DRY = new THREE.Color('#c2b768');
const EARTH_A = new THREE.Color('#d09a6c');
const EARTH_B = new THREE.Color('#bd8052');
const SOIL = new THREE.Color('#8a5538');
const WOODS = new THREE.Color('#48693a');

export function groundColor(x: number, z: number, out = new THREE.Color(), open: readonly Clearing[] = []): THREE.Color {
  const n = noise(x / 6, z / 6 + 50);
  const m = noise(x / 1.3 + 30, z / 1.3);
  out.copy(GRASS_A).lerp(GRASS_B, clamp(n * 1.3 - 0.1 + (m - 0.5) * 0.35, 0, 1));
  out.lerp(GRASS_DRY, smoothstep(0.6, 0.9, noise(x / 9 + 70, z / 9)) * 0.55);
  out.lerp(WOODS, smoothstep(-3, 3, woodsEdge(x, z, open)) * 0.9);
  const earth = bare(x, z);
  if (earth > 0) {
    const tint = earthTint(x, z);
    const r = lerp(EARTH_A.r, EARTH_B.r, tint);
    const g = lerp(EARTH_A.g, EARTH_B.g, tint);
    const b = lerp(EARTH_A.b, EARTH_B.b, tint);
    out.r = lerp(out.r, r, earth);
    out.g = lerp(out.g, g, earth);
    out.b = lerp(out.b, b, earth);
  }
  return out.lerp(SOIL, tilled(x, z) * 0.95);
}

const TEXTURE_SIZE = 1152;
const ROWS_A_FRAME = 24;
/** Cells of the map painted together the first time. */
const ROUGH = 6;
/** The square that the map covers, around the yard, the largo and the clearings. */
const MAP = { x: 0, z: 12, span: 172 } as const;

export interface Land {
  readonly mesh: THREE.Mesh;
  /** Paints the clearings that opened or closed since the last time. */
  clear(open: readonly Clearing[], atOnce: boolean): void;
  /** Paints a few rows more, so opening a clearing never stops the game. */
  update(): void;
}

/** The land: a soft faceted mesh, coloured by a map baked from the functions above. */
export function createLand(): Land {
  const data = new Uint8Array(TEXTURE_SIZE * TEXTURE_SIZE * 4);
  const map = new THREE.DataTexture(data, TEXTURE_SIZE, TEXTURE_SIZE);
  const c = new THREE.Color();
  let shown: readonly Clearing[] = [];
  /** Stretches still to paint, in cells of the map. */
  const waiting: { i0: number; i1: number; j0: number; j1: number }[] = [];
  const ask = (x0: number, x1: number, z0: number, z1: number): void => {
    const cell = (v: number, middle: number): number => clamp(Math.floor(((v - middle) / MAP.span + 0.5) * TEXTURE_SIZE), 0, TEXTURE_SIZE);
    waiting.push({ i0: cell(x0, MAP.x), i1: cell(x1, MAP.x), j0: cell(z0, MAP.z), j1: cell(z1, MAP.z) });
  };
  let first = true;
  /** The colour of one cell, asked `middle` cells into it. */
  const dot = (i: number, j: number, middle: number): void => {
    const x = MAP.x + ((i + middle) / TEXTURE_SIZE - 0.5) * MAP.span;
    const z = MAP.z + ((j + middle) / TEXTURE_SIZE - 0.5) * MAP.span;
    groundColor(x, z, c, shown);
    c.convertLinearToSRGB();
    const k = (j * TEXTURE_SIZE + i) * 4;
    data[k] = c.r * 255;
    data[k + 1] = c.g * 255;
    data[k + 2] = c.b * 255;
    data[k + 3] = earthTint(x, z) * 255; // Not opacity: the tint of the earth, if it shows.
  };
  const paint = (rows: number): void => {
    const box = waiting[0];
    if (!box) return;
    const { i0, i1, j0 } = box;
    const j1 = Math.min(box.j1, j0 + rows);
    for (let j = j0; j < j1; j++) {
      for (let i = i0; i < i1; i++) {
        dot(i, j, 0.5);
      }
    }
    box.j0 = j1;
    if (j1 < box.j1) return;
    waiting.shift();
    first = false;
    map.needsUpdate = true;
  };
  // First in big squares, to open quickly. The fine painting comes behind the opening, a few rows at a time.
  for (let j = 0; j < TEXTURE_SIZE; j += ROUGH) {
    for (let i = 0; i < TEXTURE_SIZE; i += ROUGH) {
      dot(i, j, ROUGH / 2);
      const k = (j * TEXTURE_SIZE + i) * 4;
      for (let e = 4; e < ROUGH * 4; e += 4) data.copyWithin(k + e, k, k + 4);
    }
    for (let row = 1; row < ROUGH; row++) data.copyWithin((j + row) * TEXTURE_SIZE * 4, j * TEXTURE_SIZE * 4, (j + 1) * TEXTURE_SIZE * 4);
  }
  map.needsUpdate = true;
  const half = MAP.span / 2;
  ask(MAP.x - half, MAP.x + half, MAP.z - half, MAP.z + half);
  map.colorSpace = THREE.SRGBColorSpace;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.anisotropy = 8;

  const span = WORLD.radius * 2 + 100;
  const n = 170;
  const g = new THREE.PlaneGeometry(span, span, n, n).rotateX(-Math.PI / 2);
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  const uv = g.getAttribute('uv') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    // Denser in the middle, where the camera comes close.
    const bend = (v: number): number => Math.sign(v) * (Math.abs(v) * 0.45 + (Math.abs(v) ** 2 / (span / 2)) * 0.55);
    const x = bend(p.getX(i));
    const z = bend(p.getZ(i));
    p.setXYZ(i, x, height(x, z), z);
    uv.setXY(i, (x - MAP.x) / MAP.span + 0.5, (z - MAP.z) / MAP.span + 0.5);
  }
  g.computeVertexNormals();
  const material = new THREE.MeshLambertMaterial({ map });
  const glsl = (color: THREE.Color): string => `vec3(${color.toArray().map((v) => v.toFixed(4)).join(', ')})`;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uWear = wearMap;
    shader.uniforms.uDry = season.dry;
    shader.uniforms.uWet = season.wet;
    shader.fragmentShader = `uniform sampler2D uWear;\nuniform float uDry;\nuniform float uWet;\n${DRY_GRASS}\n${shader.fragmentShader}`.replace(
      '#include <map_fragment>',
      `#include <map_fragment>
       diffuseColor.rgb = dryGrass(diffuseColor.rgb, uDry);
       vec2 yard = ((vMapUv - 0.5) * ${MAP.span.toFixed(1)} + vec2(${(MAP.x - WEAR.x).toFixed(1)}, ${(MAP.z - WEAR.z).toFixed(1)})) / vec2(${WEAR.width.toFixed(1)}, ${WEAR.depth.toFixed(1)}) + 0.5;
       vec4 wear = texture2D(uWear, yard);
       diffuseColor.rgb = mix(diffuseColor.rgb, mix(${glsl(EARTH_A)}, ${glsl(EARTH_B)}, diffuseColor.a), wear.r);
       diffuseColor.rgb = mix(diffuseColor.rgb, ${glsl(SOIL)}, wear.g * 0.95);
       diffuseColor.rgb *= 1.0 - uWet * (0.1 + 0.2 * clamp((diffuseColor.r - diffuseColor.g) * 6.0, 0.0, 1.0));
       diffuseColor.a = 1.0;`,
    );
  };
  const mesh = new THREE.Mesh(g, material);
  mesh.receiveShadow = true;
  return {
    mesh,
    clear(open, atOnce) {
      const changed = CLEARINGS.filter((one) => open.includes(one) !== shown.includes(one));
      shown = open;
      for (const { x, z, width, depth, trail } of changed) {
        const xs = [x - width / 2, x + width / 2, ...trail.map((p) => p[0])];
        const zs = [z - depth / 2, z + depth / 2, ...trail.map((p) => p[1])];
        ask(Math.min(...xs) - 11, Math.max(...xs) + 11, Math.min(...zs) - 11, Math.max(...zs) + 11);
      }
      // While the first painting still goes on, it takes these along.
      while (atOnce && !first && waiting.length) paint(TEXTURE_SIZE);
    },
    update: () => paint(ROWS_A_FRAME),
  };
}
