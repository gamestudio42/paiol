import { BLUE, DARK_WOOD, INSIDE, LIME, OCHRE, OLD_WOOD, STONE, TILE, WHITE, WOOD } from './colors';
import { arch, footing } from './props';
import type { Brush, Vec3 } from './types';

/** Mud walls, before the lime. */
const RAW = ['#c79d70', '#bd9265', '#d0a87c'] as const;
const EARTH = '#a9835c';
const UNPAINTED: Readonly<Record<string, string>> = { [LIME]: RAW[0], [WHITE]: '#dcc39b', [BLUE]: WOOD[1], [OCHRE]: '#b48a5b' };

/** The same brush, for a building that nobody has painted yet. */
export function unpainted(b: Brush): Brush {
  const raw = (color: string): string => UNPAINTED[color] ?? color;
  const own: Brush = {
    rng: () => b.rng(),
    at: (x, y, z, turn, draw) => { b.at(x, y, z, turn, draw); return own; },
    add: (source, color, vary) => { b.add(source, raw(color), vary); return own; },
    box: (w, h, d, color, x, y, z, vary) => { b.box(w, h, d, raw(color), x, y, z, vary); return own; },
    post: (r, h, color, x, y, z, sides) => { b.post(r, h, raw(color), x, y, z, sides); return own; },
    beam: (from, to, r, color, sides) => { b.beam(from, to, r, raw(color), sides); return own; },
    ball: (r, color, x, y, z, scale, detail, vary) => { b.ball(r, raw(color), x, y, z, scale, detail, vary); return own; },
    triangles: (points, color, vary) => { b.triangles(points, raw(color), vary); return own; },
    slope: (corner, across, down, colors, kind) => { b.slope(corner, across, down, colors, kind); return own; },
    geometry: () => b.geometry(),
  };
  return own;
}

/** Poles and planks along x, `out` deep towards +z, with a ladder. */
export function scaffold(b: Brush, long: number, high: number, out = 0.75): void {
  const bays = Math.max(1, Math.round(long / 2.1));
  const floors = Math.max(1, Math.round(high / 1.9));
  for (let i = 0; i <= bays; i++) {
    const x = (i / bays - 0.5) * long;
    for (const z of [0, out]) b.beam([x, -0.1, z], [x + (b.rng() - 0.5) * 0.08, high + 0.75 + b.rng() * 0.3, z], 0.05, WOOD[i % 3]!, 5);
    for (let k = 1; k <= floors; k++) b.beam([x, (k / floors) * high - 0.1, -0.12], [x, (k / floors) * high - 0.1, out + 0.15], 0.04, WOOD[1], 5);
  }
  for (let k = 1; k <= floors; k++) {
    const y = (k / floors) * high;
    for (let i = 0; i < 3; i++) b.box(long + 0.35 - b.rng() * 0.3, 0.05, out / 3 - 0.03, OLD_WOOD[i]!, 0, y - 0.03, (out * (i + 0.5)) / 3);
    b.beam([-long / 2, y + 0.75, out], [long / 2, y + 0.75, out], 0.032, WOOD[2], 5);
  }
  const foot = long / 2 - 0.7;
  for (const s of [-0.2, 0.2]) b.beam([foot + s, 0, out + 0.75], [foot + s, high + 0.35, out + 0.05], 0.04, WOOD[2], 5);
  const rungs = Math.round(high / 0.36);
  for (let i = 1; i < rungs; i++) b.beam([foot - 0.2, (i / rungs) * high, out + 0.75 - (i / rungs) * 0.68], [foot + 0.2, (i / rungs) * high, out + 0.75 - (i / rungs) * 0.68], 0.025, WOOD[0], 4);
}

/** What waits beside the building for its turn. */
export function pile(b: Brush, what: 'stone' | 'timber' | 'tiles' | 'slabs' | 'lime', x: number, z: number): void {
  b.at(x, 0, z, 0.2, () => {
    if (what === 'stone') for (let i = 0; i < 13; i++) b.ball(0.2 + b.rng() * 0.09, STONE[i % 3]!, (b.rng() - 0.5) * 1.3 * (i > 8 ? 0.5 : 1), i > 8 ? 0.38 : 0.13, (b.rng() - 0.5) * 0.75 * (i > 8 ? 0.5 : 1), [1.2, 0.8, 1], 0);
    if (what === 'timber') for (let i = 0; i < 6; i++) b.beam([-0.95, i > 3 ? 0.33 : 0.12, (i > 3 ? i - 4.5 : i - 1.5) * 0.24], [0.95, i > 3 ? 0.33 : 0.12, (i > 3 ? i - 4.5 : i - 1.5) * 0.24], 0.11, WOOD[i % 3]!, 7);
    if (what === 'tiles') for (let i = 0; i < 12; i++) b.box(0.24, 0.3, 0.62, TILE[i % 5]!, (i % 6) * 0.27 - 0.68, 0.16 + Math.floor(i / 6) * 0.31, 0, 0.05);
    if (what === 'slabs') for (let i = 0; i < 8; i++) b.box(0.66, 0.09, 0.66, STONE[(i * 2) % 3]!, (i % 2) * 0.78 - 0.39, 0.05 + Math.floor(i / 2) * 0.095, b.rng() * 0.06);
    if (what === 'lime') {
      b.box(1.25, 0.26, 0.7, WOOD[1], 0, 0.13, 0).box(1.1, 0.06, 0.56, '#f7f1e2', 0, 0.25, 0);
      for (const [px, color] of [[-0.95, '#2f6fb0'], [0.95, '#e6b04a']] as const) b.post(0.17, 0.32, WOOD[2], px, 0, 0.1, 8).post(0.14, 0.03, color, px, 0.31, 0.1, 8);
    }
  });
}

export interface Hall { readonly w: number; readonly h: number; readonly rise: number; readonly back: number; readonly front: number }
const THICK = 0.45;

/** Four walls with a door in front and, at the back, a `gap` for what goes on from there. `up` is how much of them stands, and `frame` puts the timbers of the roof on. */
function shell(b: Brush, { w, h, rise, back, front }: Hall, floor: number, up: number, door: { w: number; h: number }, frame: boolean, gap = 0): void {
  const deep = front - back;
  const high = h * up;
  // Mud goes up in courses, and the last one is never even.
  const wall = (long: number, tall: number, x: number, y: number, z: number, alongX: boolean): void => {
    const rows = Math.max(1, Math.round(tall / 0.7));
    for (let i = 0; i < rows; i++) b.box(alongX ? long : THICK - (i % 2) * 0.03, tall / rows, alongX ? THICK - (i % 2) * 0.03 : long, RAW[i % 3]!, x, y + (tall * (i + 0.5)) / rows, z, 0.03);
    if (up >= 1) return;
    const bits = Math.floor(long / 1.4);
    for (let i = 0; i < bits; i++) if (b.rng() < 0.6) b.box(alongX ? 1.3 : THICK - 0.04, 0.12, alongX ? THICK - 0.04 : 1.3, RAW[1], alongX ? x + (i / bits - 0.4) * long : x, y + tall + 0.06, alongX ? z : z + (i / bits - 0.4) * long);
  };
  for (const s of [-1, 1]) {
    wall(deep, high, s * (w / 2 - THICK / 2), floor, (back + front) / 2, false);
    wall((w - gap) / 2, high, (s * (w + gap)) / 4, floor, back + THICK / 2, true);
    wall((w - door.w) / 2, high, s * (w + door.w) / 4, floor, front - THICK / 2, true);
  }
  if (high > door.h) {
    b.box(door.w + 0.8, 0.2, THICK + 0.06, DARK_WOOD, 0, floor + door.h + 0.1, front - THICK / 2);
    wall(door.w, high - door.h - 0.2, 0, floor + door.h + 0.2, front - THICK / 2, true);
  }
  if (!frame) return;
  const top = floor + h;
  for (const z of [back + THICK, front]) b.triangles([-w / 2, top, z, w / 2, top, z, 0, top + rise, z], RAW[1], 0.02).triangles([w / 2, top, z - THICK, -w / 2, top, z - THICK, 0, top + rise, z - THICK], RAW[1], 0.02);
  const peak: Vec3 = [0, top + rise + 0.05, 0];
  b.beam([0, peak[1], back - 0.3], [0, peak[1], front + 0.1], 0.11, WOOD[1], 6);
  const pairs = Math.round(deep / 1.1);
  for (let i = 0; i <= pairs; i++) {
    const z = back + 0.1 + (i / pairs) * (deep - 0.2);
    for (const s of [-1, 1]) b.beam([0, peak[1] + 0.06, z], [s * (w / 2 + 0.4), top - 0.12, z], 0.07, WOOD[(i + 1) % 3]!, 5);
    if (i % 3 === 0) b.beam([-w / 2, top + 0.05, z], [w / 2, top + 0.05, z], 0.09, WOOD[0], 6);
  }
  // The laths reach half way.
  for (let k = 1; k < 5; k++) b.beam([(-w / 2) * (k / 5) - 0.1, top + rise * (1 - k / 5) + 0.18, back - 0.2], [(-w / 2) * (k / 5) - 0.1, top + rise * (1 - k / 5) + 0.18, front], 0.035, WOOD[2], 4);
}

/** From the marked ground to the timbers of the roof: `raised` goes from 0 to just under 2. */
export function openChurch(b: Brush, nave: Hall, chancel: Hall, floor: number, towers: { x: number; z: number; w: number }, windows: (draw: (b: Brush, x: number, y: number, z: number, w: number, h: number) => void) => void, raised: number): void {
  const parts: readonly [number, number, number, number][] = [[nave.w + 0.7, nave.front - nave.back + 0.5, 0, (nave.back + nave.front) / 2], [chancel.w + 0.5, chancel.front - chancel.back + 0.2, 0, (chancel.back + chancel.front) / 2]];
  const low = raised < 0.5;
  for (const [w, d, x, z] of parts) {
    // At first there are only trenches with the first stones, and earth inside.
    footing(b, w, d, low ? 0.22 : floor, x, z);
    b.box(w - 0.5, 0.06, d - 0.5, EARTH, x, (low ? 0.33 : floor + 0.1) + 0.01, z, 0.05);
  }
  for (const s of [-1, 1]) footing(b, towers.w + 0.4, towers.w + 0.4, low ? 0.22 : floor, s * towers.x, towers.z);
  if (low) {
    // Stakes and string where the walls will go.
    const corners = [[-nave.w / 2 - 0.55, nave.back], [-nave.w / 2 - 0.55, nave.front + 0.75], [nave.w / 2 + 0.55, nave.front + 0.75], [nave.w / 2 + 0.55, nave.back], [chancel.w / 2 + 0.55, nave.back], [chancel.w / 2 + 0.55, chancel.back - 0.35], [-chancel.w / 2 - 0.55, chancel.back - 0.35], [-chancel.w / 2 - 0.55, nave.back]] as const;
    corners.forEach(([x, z], i) => {
      const next = corners[(i + 1) % corners.length]!;
      b.post(0.05, 0.95, WOOD[2], x, 0, z, 5).beam([x, 0.8, z], [next[0], 0.8, next[1]], 0.018, '#f3e6c8', 3);
    });
    // The cross where the altar will stand, as the custom was.
    b.box(0.14, 2.3, 0.14, DARK_WOOD, 0, 1.3, chancel.back + 1.6).box(1.25, 0.14, 0.14, DARK_WOOD, 0, 1.95, chancel.back + 1.6);
    pile(b, 'stone', -4.4, 8.9);
    pile(b, 'timber', 4.3, 8.9);
    pile(b, 'stone', 4.5, -6.5);
    return;
  }
  const up = raised < 1 ? 0.5 : 1;
  const frame = raised >= 1.5;
  shell(b, chancel, floor, up, { w: 2.8, h: 3.4 }, frame);
  shell(b, nave, floor, up, { w: 2.2, h: 3.3 }, frame, chancel.w - 2 * THICK);
  for (const s of [-1, 1]) {
    b.box(towers.w, up * 1.9, towers.w, RAW[1], s * towers.x, floor + up * 0.95, towers.z, 0.03);
    b.at((s * nave.w) / 2 + s * 0.45, 0, 1, (s * Math.PI) / 2, () => scaffold(b, 8.4, nave.h * up - 0.7));
  }
  if (up === 1) windows((own, x, y, z, w, h) => { arch(own, w, h, 0.04, INSIDE, x, y, z, 0); own.box(w + 0.5, 0.14, 0.12, DARK_WOOD, x, y + h + 0.05, z + 0.02); });
  pile(b, raised < 1 ? 'stone' : 'timber', -4.4, 9.3);
  pile(b, raised < 1 ? 'timber' : 'tiles', 4.3, 9.3);
}

/** Planks up to the door while there are no steps. */
export function ramp(b: Brush, floor: number, z: number): void {
  for (let i = 0; i < 5; i++) b.beam([(i - 2) * 0.3, 0.03, z + 1.7], [(i - 2) * 0.3, floor + 0.03, z - 0.05], 0.1, OLD_WOOD[i % 3]!, 4);
}

/** Two legs on each side and a bar, to lift something heavy. */
export function hoist(b: Brush, high: number): void {
  for (const x of [-1, 1]) for (const z of [-0.55, 0.55]) b.beam([x, 0, z], [x * 0.92, high, 0], 0.06, WOOD[1], 5);
  b.beam([-1.1, high, 0], [1.1, high, 0], 0.08, WOOD[2], 6);
}

