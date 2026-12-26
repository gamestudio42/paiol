import * as THREE from 'three';
import type { Jar } from '@paiol/ano';
import type { Treat } from '../year/stores';
import { DOOR_X } from '@paiol/sim';
import { Builder } from './builder';
import { createRng } from '../core/random';
import type { Rng } from '../core/random';
import { BLUE, CLAY, CORN, DARK_WOOD, INSIDE, OLD_CORN, OLD_WOOD, PAINT, PANE, STONE, STRAW, TILE, WOOD } from './palette';

const WHITE = '#fbf4e4';

/** A wooden window with two open shutters, on a wall that faces +z. */
function windowPiece(b: Builder, x: number, y: number, z: number, color: string, w = 0.95, h = 1.05): void {
  b.box(w + 0.2, h + 0.2, 0.08, color, x, y, z + 0.02).box(w, h, 0.1, PANE, x, y, z + 0.03, 0);
  b.box(0.06, h, 0.12, color, x, y, z + 0.03).box(w, 0.06, 0.12, color, x, y + h * 0.12, z + 0.03);
  for (const side of [-1, 1]) {
    b.at(x + side * (w / 2 + 0.08), y, z + 0.06, -side * 0.35, () => {
      b.box(w / 2, h + 0.08, 0.06, color, side * (w / 4), 0, 0);
      for (const k of [-0.3, 0.3]) b.box(w / 2 - 0.06, 0.07, 0.09, WHITE, side * (w / 4), h * k, 0);
    });
  }
  b.box(w + 0.35, 0.09, 0.26, DARK_WOOD, x, y - h / 2 - 0.12, z + 0.08);
}

function doorPiece(b: Builder, x: number, y: number, z: number, color: string, open = true): void {
  b.box(1.2, 2.15, 0.08, color, x, y + 1.07, z + 0.02).box(0.98, 2, 0.1, PANE, x, y + 1, z + 0.03, 0);
  if (open) {
    b.at(x - 0.5, y, z + 0.06, -1.15, () => {
      b.box(0.94, 1.95, 0.07, color, 0.47, 1, 0);
      for (const k of [0.4, 1, 1.6]) b.box(0.84, 0.09, 0.1, WHITE, 0.47, k, 0);
    });
  } else {
    b.box(0.98, 1.98, 0.12, color, x, y + 1, z + 0.03);
    for (const k of [0.4, 1, 1.6]) b.box(0.86, 0.09, 0.15, WHITE, x, y + k, z + 0.03);
  }
}

export function pot(b: Builder, x: number, y: number, z: number, flower: string, s = 1): void {
  b.add(new THREE.CylinderGeometry(0.2 * s, 0.14 * s, 0.32 * s, 7).translate(x, y + 0.16 * s, z), CLAY);
  b.ball(0.24 * s, '#5f9a38', x, y + 0.42 * s, z, [1, 0.75, 1], 0, 0.1);
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05 + x;
    b.ball(0.07 * s, flower, x + Math.cos(a) * 0.17 * s, y + (0.5 + (i % 2) * 0.1) * s, z + Math.sin(a) * 0.17 * s, [1, 1, 1], 0);
  }
}

/** What leans on one wall. `from` and `to` run along the wall, seen from outside. */
export interface Span { from: number; to: number; porch: boolean }
export type Faces = Readonly<Record<string, readonly Span[]>>;

export const FLOOR = 0.45;
/** Wall heights and how steep the roofs are, which hold for any size. */
export const HOUSE = { h: 2.75, pitch: 0.73 } as const;
export const ROOM = { h: 2.4, pitch: 0.715 } as const;

/** A door or window, on a wall seen from outside. `y` is the middle of a window or the foot of a door. */
export interface Opening { kind: 'door' | 'window'; x: number; y: number; w: number; h: number; open?: boolean }

/**
 * Doors and windows of a wall. They keep out of the way of what leans there and
 * of the partitions behind (`cuts`), and a porch gets a door of its own.
 */
export function planOpenings(length: number, spans: readonly Span[], cuts: readonly number[], doorX?: number): Opening[] {
  const out: Opening[] = [];
  const taken: (readonly [number, number])[] = spans.filter((s) => !s.porch).map((s) => [s.from - 0.1, s.to + 0.1] as const);
  const doors = doorX === undefined ? spans.filter((s) => s.porch).map((s) => (s.from + s.to) / 2) : [doorX];
  for (const x of doors) {
    out.push({ kind: 'door', x, y: FLOOR, w: 0.98, h: 2, open: x === doorX });
    taken.push([x - 0.85, x + 0.85]);
  }
  for (const x of cuts) taken.push([x - 0.05, x + 0.05]);
  taken.sort((p, q) => p[0] - q[0]);
  let from = -length / 2;
  for (const [a, c] of [...taken, [length / 2, length / 2] as const]) {
    const free = a - from;
    const count = free < 1.45 ? 0 : Math.max(1, Math.floor(free / 2.9));
    for (let i = 0; i < count; i++) out.push({ kind: 'window', x: from + (free / count) * (i + 0.5), y: FLOOR + 1.55, w: free < 2 ? 0.7 : 0.95, h: 1.05 });
    from = Math.max(from, c);
  }
  return out;
}

/** The kitchen has its own small set, with the door on the side `side`. */
export const kitchenOpenings = (side: 1 | -1, wall: 'front' | 'door'): Opening[] => (wall === 'front'
  ? [{ kind: 'window', x: side * 0.3, y: FLOOR + 1.25, w: 0.9, h: 0.8 }]
  : [{ kind: 'door', x: side * 0.55, y: FLOOR, w: 0.98, h: 2, open: false }, { kind: 'window', x: side * -0.8, y: FLOOR + 1.3, w: 0.55, h: 0.7 }]);

/** Geraniums in a wooden box, on the sill. */
function sillFlowers(b: Builder, o: Opening, z: number, seed: number): void {
  const y = o.y - o.h / 2 - 0.02;
  b.box(o.w + 0.1, 0.16, 0.2, WOOD[1], o.x, y, z + 0.17);
  for (let i = 0; i < 4; i++) {
    const x = o.x + ((i + 0.5) / 4 - 0.5) * o.w;
    b.ball(0.12, '#4f8a3a', x, y + 0.12, z + 0.18, [1.1, 0.8, 0.9], 0);
    b.ball(0.085, BLOOMS[(i + seed) % BLOOMS.length]!, x + 0.03, y + 0.22 + (i % 2) * 0.04, z + 0.23, [1, 0.9, 1], 0);
  }
}
/** What is inside a jar, seen through the glass. */
const IN_JAR: Record<Jar, readonly [string, string]> = {
  pumpkin: ['#e8842a', '#f0a04a'], fig: ['#6f8f3a', '#5a3a5c'], guava: ['#b83246', '#cf4a58'], orange: ['#f0a02c', '#f7c05a'], banana: ['#a5622c', '#c07c3c'], mango: ['#f2b32e', '#e8952a'], peanut: ['#a8642e', '#d9a566'], cane: ['#6a3a1c', '#8a5228'],
  pepper: ['#d9271f', '#f2b32e'], chayote: ['#b9dc7c', '#8fbf57'], greens: ['#7fae4a', '#f0842a'],
};
/** Cloth over the lids. */
const LIDS = ['#d8463b', '#2f6fb0', '#f0c23b', '#1c8a7a'] as const;
/** A jar with its little cap of cotton. */
function preserve(b: Builder, x: number, y: number, z: number, kind: Jar, i: number): void {
  const [dark, light] = IN_JAR[kind];
  const add = (r: number, foot: number, h: number, color: string, up: number): Builder => b.add(new THREE.CylinderGeometry(r, foot, h, 9).translate(x, y + up, z), color, 0.03);
  add(0.075, 0.075, 0.09, dark, 0.045);
  add(0.075, 0.075, 0.06, light, 0.12);
  add(0.05, 0.075, 0.02, '#e8f0ec', 0.16);
  add(0.045, 0.092, 0.05, LIDS[i % LIDS.length]!, 0.19);
}
/** Jars left on the sill, a cheese on its board or butter in a bowl. */
function sillTreats(b: Builder, o: Opening, z: number, treats: readonly Treat[]): void {
  const y = o.y - o.h / 2 + 0.03;
  b.box(o.w + 0.16, 0.06, 0.26, WOOD[2]!, o.x, y - 0.03, z + 0.2);
  treats.slice(0, 4).forEach((treat, i, all) => {
    const x = o.x + ((i + 0.5) / all.length - 0.5) * Math.min(o.w, all.length * 0.26);
    if (treat === 'cheese') b.add(new THREE.CylinderGeometry(0.115, 0.115, 0.09, 12).translate(x, y + 0.055, z + 0.2), '#f6e3a6', 0.03).add(new THREE.CylinderGeometry(0.1, 0.1, 0.012, 12).translate(x, y + 0.104, z + 0.2), '#fbf0c8', 0.03);
    else if (treat === 'butter') b.add(new THREE.CylinderGeometry(0.1, 0.065, 0.07, 10).translate(x, y + 0.035, z + 0.2), '#b0643f').ball(0.085, '#f7dc6a', x, y + 0.075, z + 0.2, [1, 0.6, 1], 1);
    else preserve(b, x, y, z + 0.2, treat, i);
  });
}
/** A kerosene lamp on an iron arm. The glass has the colour of the panes, so it lights up with them. */
function doorLamp(b: Builder, x: number, y: number, z: number): void {
  b.box(0.05, 0.3, 0.05, INSIDE, x, y + 0.1, z + 0.05).beam([x, y + 0.2, z + 0.04], [x, y + 0.24, z + 0.34], 0.018, INSIDE, 4);
  b.add(new THREE.ConeGeometry(0.13, 0.11, 8).translate(x, y + 0.14, z + 0.34), '#b08a3a').box(0.13, 0.2, 0.13, PANE, x, y, z + 0.34, 0).add(new THREE.CylinderGeometry(0.09, 0.1, 0.07, 8).translate(x, y - 0.13, z + 0.34), '#b08a3a');
}

/** Two halves of printed cotton, tied to the sides. */
function curtain(b: Builder, o: Opening, z: number, trim: string): void {
  const print = trim === PAINT.red ? '#f0c23b' : '#d8463b';
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const wide = o.w * (0.3 - i * 0.06);
      b.box(wide, o.h / 3, 0.03, i % 2 ? '#fbf4e4' : print, o.x + s * (o.w / 2 - wide / 2), o.y + o.h * (1 / 3 - i / 3), z + 0.115);
    }
  }
}
const BLOOMS = ['#e2476a', '#fbf4e4', '#d8342b', '#f6c234'];

export function drawOpenings(b: Builder, z: number, openings: readonly Opening[], color: string, { blooms, curtains, treats = [] }: Pick<Dress, 'blooms' | 'curtains' | 'treats'> = {}): void {
  // The window furthest from the door is the one of the kitchen.
  const cool = treats.length ? openings.filter((o) => o.kind === 'window').at(-1) : undefined;
  for (const o of openings) {
    if (o.kind === 'door') doorPiece(b, o.x, o.y, z, color, o.open);
    else {
      windowPiece(b, o.x, o.y, z, color, o.w, o.h);
      if (curtains) curtain(b, o, z, color);
      if (o === cool) sillTreats(b, o, z, treats);
      else if (blooms) sillFlowers(b, o, z, Math.round(o.x * 3 + 60));
    }
  }
}

/** The colours of a building and where its stoves are. */
export type Cover = 'tile' | 'straw';
const coverOf = (cover: Cover): readonly [readonly string[], Cover] => [cover === 'straw' ? STRAW : TILE, cover];
export interface Dress { roof: Cover; wall: string; trim: string; stoves: readonly { x: number; z: number }[]; cuts: readonly number[]; blooms?: boolean; curtains?: boolean; lamp?: boolean; /** What stands on the sill of a front window. */ treats?: readonly Treat[] }

/** Height of the roof over a point, for chimneys to come out of it. */
export type RoofAt = (x: number, z: number) => number;
export const CHIMNEY = 0.95;
function chimneysOn(b: Builder, dress: Dress, roof: RoofAt): void {
  for (const { x, z } of dress.stoves) {
    const y = roof(x, z);
    b.box(0.62, CHIMNEY + 0.6, 0.62, '#efe2c8', x, y + (CHIMNEY - 0.6) / 2, z).box(0.8, 0.13, 0.8, CLAY, x, y + CHIMNEY - 0.05, z);
    b.box(0.6, 0.22, 0.6, CLAY, x, y + CHIMNEY + 0.1, z).box(0.36, 0.06, 0.36, INSIDE, x, y + CHIMNEY + 0.22, z);
  }
}

export function footing(b: Builder, w: number, d: number): void {
  b.box(w + 0.1, FLOOR + 0.3, d + 0.1, STONE[1], 0, FLOOR / 2 - 0.15, 0);
  const each = Math.round((w + d) * 0.95);
  for (let i = 0; i < each * 4; i++) {
    const alongX = i % 4 < 2;
    const side = i % 2 ? 1 : -1;
    const along = (Math.floor(i / 4) / (each - 1) - 0.5) * (alongX ? w : d);
    const [x, z] = alongX ? [along, side * (d / 2 + 0.05)] : [side * (w / 2 + 0.05), along];
    b.ball(0.22 + b.rng() * 0.08, STONE[i % 3]!, x, 0.18 + b.rng() * 0.14, z, [1.25, 0.8, alongX ? 0.5 : 1.2], 0);
  }
}

function ridgeTiles(b: Builder, length: number, y: number, x: number, z: number, turn: number, cover: Cover): void {
  const n = Math.round(length / 0.39);
  b.at(x, y, z, turn, () => {
    for (let i = 0; i < n; i++) {
      const g = new THREE.CylinderGeometry(0.19, 0.21, (length / n) * 1.1, 6, 1, false).rotateZ(Math.PI / 2);
      b.add(g.translate(-length / 2 + (length / n) * (i + 0.5), 0, 0), cover === 'straw' ? STRAW[i % 3]! : TILE[i % 5]!, 0.05);
    }
  });
}

const lowest = (stoves: Dress['stoves']): string => stoves.map((p) => `${p.x.toFixed(2)},${p.z.toFixed(2)}`).join(' ');
export const dressKey = (d: Dress): string => `${d.roof} ${d.wall} ${d.trim} ${lowest(d.stoves)} ${d.cuts.map((c) => c.toFixed(2)).join()}${d.blooms ? ' blooms' : ''}${d.curtains ? ' curtains' : ''}${d.lamp ? ' lamp' : ''}${d.treats?.length ? ` ${d.treats.join()}` : ''}`;

export const houseRoofAt = (d: number): RoofAt => (_, z) => FLOOR + HOUSE.h + 0.12 + (d / 2 - Math.abs(z)) * HOUSE.pitch;

/** Limewashed wattle and daub with a coloured band. Front is +z, the floor at `FLOOR`. */
export function buildHouse(b: Builder, w: number, d: number, faces: Faces, dress: Dress): void {
  const { h } = HOUSE;
  const top = FLOOR + h;
  const half = d / 2;
  const { trim } = dress;
  footing(b, w, d);
  b.box(w, h, d, dress.wall, 0, FLOOR + h / 2, 0, 0.02);
  b.box(w + 0.05, 0.46, d + 0.05, trim, 0, FLOOR + 0.23, 0, 0.02);
  for (const x of [-w / 2, w / 2]) for (const z of [-half, half]) b.box(0.24, h, 0.24, DARK_WOOD, x, FLOOR + h / 2, z);
  b.box(w + 0.1, 0.18, 0.14, DARK_WOOD, 0, top - 0.09, half).box(w + 0.1, 0.18, 0.14, DARK_WOOD, 0, top - 0.09, -half);
  drawOpenings(b, half, planOpenings(w, faces.front ?? [], dress.cuts, DOOR_X), trim, dress);
  if (!faces.front?.some((s) => s.porch)) doorStep(b, half);
  if (dress.lamp) doorLamp(b, DOOR_X + 0.74, FLOOR + 1.85, half);
  b.at(0, 0, 0, Math.PI / 2, () => drawOpenings(b, w / 2, planOpenings(d, faces.right ?? [], []), trim, dress));
  b.at(0, 0, 0, Math.PI, () => drawOpenings(b, half, planOpenings(w, faces.back ?? [], dress.cuts.map((x) => -x)), trim, dress));
  b.at(0, 0, 0, -Math.PI / 2, () => drawOpenings(b, w / 2, planOpenings(d, faces.left ?? [], []), trim, dress));
  houseRoof(b, w, d, dress);
}

export function doorStep(b: Builder, half: number): void {
  b.box(1.7, 0.3, 0.42, STONE[2], DOOR_X, 0.13, half + 0.25).box(1.9, 0.16, 0.45, STONE[0], DOOR_X, 0.04, half + 0.6);
}

/** Everything above the walls: gables, slopes, ridge and chimneys. */
export function houseRoof(b: Builder, w: number, d: number, dress: Dress): void {
  const half = d / 2;
  const rise = half * HOUSE.pitch;
  const top = FLOOR + HOUSE.h;
  b.seeded(createRng(71), () => {
    for (const s of [-1, 1]) {
      const x = (s * w) / 2;
      b.triangles([x, top, -half, x, top, half, x, top + rise, 0], dress.wall, 0.02);
      b.ball(0.2, INSIDE, x + s * 0.02, top + rise * 0.55, 0, [0.2, 1, 1], 1, 0);
      for (const side of [-1, 1]) b.beam([x + s * 0.06, top - 0.02, side * half], [x + s * 0.06, top + rise, 0], 0.07, DARK_WOOD);
    }
    // Both slopes hang over the wall; a porch roof slips over the eaves.
    const ridge = top + rise + 0.12;
    const over = 0.55;
    for (const s of [-1, 1]) b.slope([-w / 2 - over, ridge, 0], [w + over * 2, 0, 0], [0, -rise - 0.38, s * (half + 0.6)], ...coverOf(dress.roof));
    ridgeTiles(b, w + over * 2, ridge + 0.05, 0, 0, 0, dress.roof);
    chimneysOn(b, dress, houseRoofAt(d));
  });
}

export const roomRoofAt = (w: number, rise: number): RoofAt => (x) => FLOOR + ROOM.h + 0.1 + rise * (1 - Math.abs(x) / (w / 2));

/**
 * A room leaning with its back (-z) on a wall. Its ridge, `rise` above the walls,
 * goes on for `reach` metres until it dies in the host's roof.
 */
export function buildRoom(b: Builder, w: number, d: number, faces: Faces, rise: number, reach: number, dress: Dress): void {
  const { h } = ROOM;
  const half = d / 2;
  const { trim } = dress;
  footing(b, w, d);
  b.box(w, h, d, dress.wall, 0, FLOOR + h / 2, 0, 0.02);
  b.box(w + 0.05, 0.46, d + 0.04, trim, 0, FLOOR + 0.23, 0, 0.02);
  for (const x of [-w / 2, w / 2]) b.box(0.22, h, 0.22, DARK_WOOD, x, FLOOR + h / 2, half).box(0.14, 0.18, d + 0.1, DARK_WOOD, x, FLOOR + h - 0.09, 0);
  drawOpenings(b, half, planOpenings(w, faces.front ?? [], dress.cuts), trim, dress);
  b.at(0, 0, 0, Math.PI / 2, () => drawOpenings(b, w / 2, planOpenings(d, faces.right ?? [], []), trim, dress));
  b.at(0, 0, 0, -Math.PI / 2, () => drawOpenings(b, w / 2, planOpenings(d, faces.left ?? [], []), trim, dress));
  roomRoof(b, w, d, rise, reach, dress);
}

export function roomRoof(b: Builder, w: number, d: number, rise: number, reach: number, dress: Dress): void {
  const top = FLOOR + ROOM.h;
  const half = d / 2;
  b.seeded(createRng(72), () => {
    b.triangles([-w / 2, top, half, w / 2, top, half, 0, top + rise, half], dress.wall, 0.02);
    b.ball(0.17, INSIDE, 0, top + rise * 0.5, half + 0.02, [1, 1, 0.2], 1, 0);
    for (const s of [-1, 1]) b.beam([(s * w) / 2, top - 0.02, half + 0.06], [0, top + rise, half + 0.06], 0.07, DARK_WOOD);

    const ridge = top + rise + (reach ? 0.1 : 0.02);
    const over = 0.45;
    const fall = (rise + 0.3) / (w / 2 + over);
    const front = half + over;
    for (const s of [-1, 1]) {
      b.slope([0, ridge, -half + 0.02], [0, 0, front + half], [s * (w / 2 + over), -rise - 0.3, 0], ...coverOf(dress.roof));
      if (reach) b.slope([0, ridge, -half - reach], [0, 0, reach + 0.05], [s * (w / 2 - 0.12), -fall * (w / 2 - 0.12), 0], ...coverOf(dress.roof));
    }
    const back = -half - Math.max(0, reach - 0.15);
    ridgeTiles(b, front - back, ridge + 0.05, 0, (front + back) / 2, Math.PI / 2, dress.roof);
    chimneysOn(b, dress, roomRoofAt(w, rise));
  });
}

/** A porch leaning with -z on a wall that ends at `wallTop`. The steps go down in front of `door`. */
export function buildPorch(b: Builder, w: number, wallTop: number, door: number, trim: string, cover: Cover | null): void {
  const depth = 2.1;
  const back = -depth / 2;
  const edge = depth / 2 - 0.16;
  const n = Math.round(w / 0.285);
  for (let i = 0; i < n; i++) b.box((w / n) * 0.93, 0.1, depth, WOOD[i % 3]!, -w / 2 + (w / n) * (i + 0.5), FLOOR - 0.05, 0);
  b.box(w, 0.36, 0.12, STONE[0], 0, 0.18, depth / 2 - 0.1).box(w - 0.1, 0.3, depth - 0.2, INSIDE, 0, 0.12, 0);
  if (cover) porchRoof(b, w, wallTop, cover);

  const ends = [-w / 2 + 0.14, w / 2 - 0.14] as const;
  const bay = 1.1;
  const inner = [door - bay, door + bay].filter((x) => x - ends[0] > 0.7 && ends[1] - x > 0.7);
  const posts = [ends[0], ...inner, ends[1]];
  const beamY = wallTop - 0.42;
  for (const x of posts) {
    b.box(0.17, beamY - FLOOR, 0.17, trim, x, (beamY + FLOOR) / 2, edge);
    for (const s of [-1, 1]) if (Math.abs(x + s * 0.42) < w / 2) b.beam([x, beamY - 0.5, edge], [x + s * 0.42, beamY - 0.04, edge], 0.045, trim);
  }
  b.box(w + 0.3, 0.16, 0.18, DARK_WOOD, 0, beamY + 0.02, edge);
  for (let p = 0; p < posts.length - 1; p++) {
    const a = posts[p]!;
    const c = posts[p + 1]!;
    if (door > a && door < c) continue;
    b.box(c - a, 0.07, 0.1, trim, (a + c) / 2, FLOOR + 0.86, edge);
    const k = Math.max(2, Math.round((c - a) / 0.24));
    for (let i = 1; i < k; i++) b.box(0.055, 0.82, 0.055, WHITE, a + ((c - a) / k) * i, FLOOR + 0.43, edge);
  }
  b.box(1.7, 0.3, 0.42, STONE[2], door, 0.13, depth / 2 + 0.2).box(1.9, 0.16, 0.45, STONE[0], door, 0.04, depth / 2 + 0.55);

  // A bench on the left and, where there is room, a hammock on the right.
  const left = door - 0.7 + w / 2;
  if (left > 1.2) {
    const x = porchSeat(w);
    b.box(1.5, 0.09, 0.42, WOOD[2], x, FLOOR + 0.46, back + 0.36);
    for (const s of [-0.6, 0.6]) b.box(0.1, 0.42, 0.36, WOOD[1], x + s, FLOOR + 0.22, back + 0.36);
  }
  pot(b, w / 2 - 0.35, FLOOR, back + 0.35, '#e2476a', 1.1);
  if (w < 6) return;
  pot(b, door + 1.05, FLOOR, back + 0.32, '#f6c234', 0.9);
  const cloth: number[] = [];
  for (let i = 0; i < 8; i++) {
    const p = (t: number): readonly [number, number, number] => [lerpN(w / 2 - 2.45, w / 2 - 0.2, t), FLOOR + 1.5 - Math.sin(Math.PI * t) * 0.85, 0.04 + 0.36 * Math.sin(Math.PI * t)];
    const [ax, ay, aw] = p(i / 8);
    const [bx, by, bw] = p((i + 1) / 8);
    const hz = 0.2;
    cloth.push(ax, ay, hz - aw, ax, ay, hz + aw, bx, by, hz + bw, ax, ay, hz - aw, bx, by, hz + bw, bx, by, hz - bw);
  }
  b.triangles(cloth, '#d8463b', 0.12);
}

export function porchRoof(b: Builder, w: number, wallTop: number, cover: Cover): void {
  b.seeded(createRng(73), () => b.slope([-w / 2 - 0.4, wallTop + 0.12, -1.1], [w + 0.8, 0, 0], [0, -0.52, 2.5], ...coverOf(cover)));
}

/** Middle of the porch bench, along the wall. */
export const porchSeat = (w: number): number => -w / 2 + 1.05;

export const KITCHEN = { w: 3.8, d: 3.1, h: 2.15 } as const;
export const kitchenRoofAt: RoofAt = (_, z) => FLOOR + KITCHEN.h + 0.72 - ((z + KITCHEN.d / 2) / (KITCHEN.d + 0.55)) * 0.84;

/** The ochre "puxadinho": a kitchen under a lean-to roof. `side` is where its door looks, along the wall. */
export function buildKitchen(b: Builder, side: 1 | -1, dress: Dress): void {
  const { w, d, h } = KITCHEN;
  const { trim } = dress;
  kitchenBase(b, side);
  b.box(w, h, d, dress.wall, 0, FLOOR + h / 2, 0, 0.03).box(w + 0.05, 0.5, d + 0.05, '#a8512f', 0, FLOOR + 0.25, 0, 0.03);
  for (const x of [-w / 2, w / 2]) b.box(0.2, h, 0.2, DARK_WOOD, x, FLOOR + h / 2, d / 2);
  b.at(0, 0, 0, (side * Math.PI) / 2, () => drawOpenings(b, w / 2, kitchenOpenings(side, 'door'), trim, dress));
  drawOpenings(b, d / 2, kitchenOpenings(side, 'front'), trim, dress);
  kitchenRoof(b, dress);
}

/** The base, the step and the firewood stacked against the wall. */
export function kitchenBase(b: Builder, side: 1 | -1): void {
  const { w, d } = KITCHEN;
  b.box(w + 0.1, FLOOR + 0.2, d + 0.1, STONE[1], 0, FLOOR / 2 - 0.1, 0);
  b.at(0, 0, 0, (side * Math.PI) / 2, () => b.box(1.3, 0.28, 0.6, STONE[2], side * 0.55, 0.14, w / 2 + 0.3));
  b.seeded(createRng(74), () => {
    for (let row = 0; row < 5; row++) {
      for (let i = 0; i < 9 - (row % 2); i++) {
        const x = -w / 2 + 0.8 + (i + (row % 2) * 0.5) * 0.24;
        const g = new THREE.CylinderGeometry(0.115, 0.115, 0.7 + b.rng() * 0.12, 6).rotateX(Math.PI / 2);
        b.add(g.translate(x, 0.13 + row * 0.2, d / 2 + 0.42), OLD_WOOD[(i + row) % 3]!, 0.1);
      }
    }
  });
}

export function kitchenRoof(b: Builder, dress: Dress): void {
  const { w, d, h } = KITCHEN;
  b.seeded(createRng(75), () => {
    for (const x of [-w / 2, w / 2]) b.triangles([x, FLOOR + h, -d / 2, x, FLOOR + h, d / 2, x, FLOOR + h + 0.62, -d / 2], dress.wall, 0.03);
    b.slope([-w / 2 - 0.4, FLOOR + h + 0.72, -d / 2 - 0.02], [w + 0.8, 0, 0], [0, -0.84, d + 0.55], ...coverOf(dress.roof));
    chimneysOn(b, dress, kitchenRoofAt);
  });
}

const lerpN = (a: number, b: number, t: number): number => a + (b - a) * t;

/**
 * The paiol: raised from the ground, with gaps between the slats so the corn
 * inside can be seen. `fill` (0..1) is how high the corn is. Front is +z.
 */
/** `fill` is how high the ears reach, and `old` the share of them that went dark. */
export function buildBarn(b: Builder, w: number, d: number, fill: number, old = 0): void {
  const base = 0.95;
  const h = 2.35;

  // Stilts with the wide stone collar that keeps mice out.
  const stilts = Math.max(2, Math.round(w / 2.1));
  for (let i = 0; i <= stilts; i++) {
    const x = -w / 2 + 0.2 + ((w - 0.4) / stilts) * i;
    for (const z of [-d / 2 + 0.2, d / 2 - 0.2]) {
      b.post(0.17, base - 0.1, DARK_WOOD, x, -0.1, z, 6);
      b.add(new THREE.CylinderGeometry(0.36, 0.42, 0.13, 8).translate(x, base - 0.22, z), STONE[2]);
    }
  }
  for (const z of [-d / 2 + 0.2, d / 2 - 0.2]) b.box(w + 0.3, 0.18, 0.2, DARK_WOOD, 0, base - 0.07, z);
  const boards = Math.round((w + 0.2) / 0.31);
  for (let i = 0; i < boards; i++) b.box((w + 0.2) / boards - 0.02, 0.1, d + 0.2, WOOD[i % 3]!, -w / 2 - 0.1 + ((w + 0.2) / boards) * (i + 0.5), base + 0.06, 0);

  // Frame.
  const y0 = base + 0.1;
  for (const x of [-w / 2, w / 2]) for (const z of [-d / 2, d / 2]) b.box(0.2, h, 0.2, DARK_WOOD, x, y0 + h / 2, z);
  for (const y of [y0 + 0.08, y0 + h * 0.52, y0 + h - 0.06]) {
    b.box(w, 0.13, 0.1, DARK_WOOD, 0, y, -d / 2 + 0.03);
    for (const x of [-w / 2 + 0.03, w / 2 - 0.03]) b.box(0.1, 0.13, d, DARK_WOOD, x, y, 0);
    for (const s of [-1, 1]) b.box(w / 2 - 0.6, 0.13, 0.1, DARK_WOOD, s * (w / 4 + 0.3), y, d / 2 - 0.03);
  }

  // Slats: old wood, uneven, with gaps.
  const slats = (length: number, place: (s: number, i: number) => void): void => {
    const n = Math.round(length / 0.26);
    for (let i = 0; i < n; i++) place(-length / 2 + (length / n) * (i + 0.5), i);
  };
  const slat = (x: number, z: number, i: number, alongX: boolean, height = h): void => {
    const top = height - b.rng() * 0.05;
    const wide = 0.115 + b.rng() * 0.03;
    b.box(alongX ? wide : 0.05, top, alongX ? 0.05 : wide, (i % 4 === 1 ? OLD_WOOD : WOOD)[i % 3]!, x, y0 + top / 2, z, 0.08);
  };
  slats(w - 0.2, (s, i) => slat(s, -d / 2, i, true));
  slats(w - 0.2, (s, i) => { if (Math.abs(s) > 0.62) slat(s, d / 2, i, true); });
  slats(d - 0.2, (s, i) => { slat(-w / 2, s, i, false); slat(w / 2, s, i, false); });

  // Corn: a dark core, then ears lying one on another behind the slats.
  const level = fill * (h - 0.25);
  if (fill > 0) b.box(w - 0.75, level, d - 0.75, '#b97a1c', 0, y0 + level / 2, 0);
  const ear = (x: number, y: number, z: number, turn: number, tilt: number): void => {
    const husk = b.rng() < 0.2;
    const g = new THREE.CylinderGeometry(0.045, 0.085, 0.34, 6).rotateZ(Math.PI / 2 + tilt).rotateY(turn);
    b.add(g.translate(x, y, z), b.rng() < old ? OLD_CORN[Math.floor(b.rng() * 2)]! : husk ? '#e9dba6' : CORN[Math.floor(b.rng() * 3)]!, 0.08);
  };
  for (let y = 0.09; y < level; y += 0.145) {
    for (let s = -w / 2 + 0.25; s < w / 2 - 0.1; s += 0.29) {
      const j = b.rng() * 0.1;
      ear(s + j, y0 + y, -d / 2 + 0.17, b.rng() * 0.5 - 0.25, b.rng() * 0.3 - 0.15);
      ear(s + j, y0 + y, d / 2 - 0.17 - (Math.abs(s) < 0.62 ? 0.12 + y * 0.35 : 0), b.rng() * 0.5 - 0.25, b.rng() * 0.3 - 0.15);
    }
    for (let s = -d / 2 + 0.3; s < d / 2 - 0.1; s += 0.29) {
      ear(-w / 2 + 0.17, y0 + y, s, Math.PI / 2 + b.rng() * 0.5 - 0.25, b.rng() * 0.3 - 0.15);
      ear(w / 2 - 0.17, y0 + y, s, Math.PI / 2 + b.rng() * 0.5 - 0.25, b.rng() * 0.3 - 0.15);
    }
  }
  for (let i = 0; fill > 0 && i < w * d * 8.4; i++) ear((b.rng() - 0.5) * (w - 0.6), y0 + level + b.rng() * 0.12, (b.rng() - 0.5) * (d - 0.7), b.rng() * 6, b.rng() * 0.5 - 0.25);

  // Doorway: low planks hold the corn, the door leans open.
  for (const s of [-1, 1]) b.box(0.13, h, 0.16, DARK_WOOD, s * 0.62, y0 + h / 2, d / 2);
  for (let i = 0; i < 3; i++) b.box(1.16, 0.2, 0.06, WOOD[i]!, 0, y0 + 0.12 + i * 0.22, d / 2 + 0.02);
  b.at(0.68, y0, d / 2 + 0.05, -0.55, () => {
    for (let i = 0; i < 4; i++) b.box(0.27, h - 0.25, 0.05, WOOD[i % 3]!, 0.16 + i * 0.29, h / 2, 0.03);
    for (const y of [0.4, h - 0.5]) b.box(1.18, 0.12, 0.08, DARK_WOOD, 0.6, y, 0.07);
  });

  // Ladder.
  for (const s of [-0.34, 0.34]) b.beam([s, -0.05, d / 2 + 1], [s, y0 + 0.05, d / 2 + 0.12], 0.05, DARK_WOOD);
  for (let i = 1; i < 5; i++) b.beam([-0.42, y0 * (i / 5), d / 2 + 1 - 0.88 * (i / 5)], [0.42, y0 * (i / 5), d / 2 + 1 - 0.88 * (i / 5)], 0.04, WOOD[i % 3]!);

  // Straw roof with a deep overhang.
  const top = y0 + h;
  const rise = d * 0.515;
  for (const s of [-1, 1]) {
    b.triangles([(s * w) / 2, top, -d / 2, (s * w) / 2, top, d / 2, (s * w) / 2, top + rise * 0.86, 0], OLD_WOOD[1], 0.08);
    b.slope([-w / 2 - 0.65, top + rise, 0], [w + 1.3, 0, 0], [0, -rise - 0.35, s * (d / 2 + 0.75)], STRAW, 'straw');
  }
  const caps = Math.round((w + 1.4) / 0.47);
  for (let i = 0; i < caps; i++) {
    const g = new THREE.CylinderGeometry(0.26, 0.28, ((w + 1.4) / caps) * 1.09, 6).rotateZ(Math.PI / 2);
    b.add(g.translate(-w / 2 - 0.7 + ((w + 1.4) / caps) * (i + 0.5), top + rise + 0.1, 0), STRAW[(i + 1) % 3]!, 0.08);
  }
  for (const x of [-w / 2 - 0.2, 0, w / 2 + 0.2]) for (const s of [-1, 1]) b.beam([x, top + rise + 0.42, -s * 0.12], [x, top + rise - 0.38, s * 0.72], 0.045, DARK_WOOD);

  // A little spilt corn, a basket and sacks at the foot.
  for (let i = 0; i < 16; i++) ear(0.9 + b.rng() * 0.9, 0.06 + b.rng() * 0.05, d / 2 + 0.7 + b.rng() * 0.8, b.rng() * 6, 0);
  basket(b, w / 2 - 0.2, 0, d / 2 + 0.5, true);
  for (const [x, y, z] of [[0.75, 0.24, d / 2 + 0.55], [0.2, 0.24, d / 2 + 0.45], [0.5, 0.62, d / 2 + 0.5]].map(([x, y, z]) => [x! - w / 2, y!, z!] as const)) b.ball(0.34, '#e7d9b6', x, y, z, [0.95, 0.72, 0.75], 1, 0.07);
}

export function basket(b: Builder, x: number, y: number, z: number, corn: boolean): void {
  b.add(new THREE.CylinderGeometry(0.4, 0.29, 0.44, 9, 1, false).translate(x, y + 0.22, z), STRAW[1], 0.12);
  b.add(new THREE.TorusGeometry(0.4, 0.04, 4, 9).rotateX(Math.PI / 2).translate(x, y + 0.44, z), STRAW[2], 0.1);
  if (!corn) return;
  for (let i = 0; i < 12; i++) {
    const g = new THREE.CylinderGeometry(0.04, 0.075, 0.3, 6).rotateZ(1.2 + b.rng()).rotateY(b.rng() * 6);
    b.add(g.translate(x + (b.rng() - 0.5) * 0.4, y + 0.47 + b.rng() * 0.12, z + (b.rng() - 0.5) * 0.4), CORN[i % 3]!, 0.08);
  }
}

/** The hen house: a small box on legs with a straw roof, a ramp and a wattle run. */
export function buildCoop(b: Builder): void {
  for (const x of [-0.95, 0.95]) for (const z of [-0.65, 0.65]) b.post(0.08, 2.1, DARK_WOOD, x, -0.1, z);
  for (let i = 0; i < 9; i++) {
    const x = -0.95 + (1.9 / 9) * (i + 0.5);
    for (const z of [-0.68, 0.68]) if (z < 0 || Math.abs(x + 0.35) > 0.3) b.box(0.19, 1.1, 0.05, WOOD[i % 3]!, x, 1.25, z, 0.08);
  }
  for (let i = 0; i < 6; i++) for (const x of [-0.98, 0.98]) b.box(0.05, 1.1, 0.2, WOOD[(i + 1) % 3]!, x, 1.25, -0.65 + (1.3 / 6) * (i + 0.5), 0.08);
  b.box(2.1, 0.1, 1.5, OLD_WOOD[0], 0, 0.7, 0).box(1.7, 0.9, 1.1, INSIDE, 0, 1.2, 0);
  b.box(0.62, 0.08, 0.1, '#c23b2f', -0.35, 1.36 + 0.36, 0.72);
  for (const x of [-0.67, -0.03]) b.box(0.07, 0.95, 0.1, '#c23b2f', x, 1.2, 0.72);
  b.beam([-0.35, 0.7, 0.75], [-0.35, 0.02, 1.95], 0.02, WOOD[1]);
  b.at(-0.35, 0.37, 1.35, 0, () => {
    b.add(new THREE.BoxGeometry(0.46, 0.05, 1.42).rotateX(0.52), WOOD[1]);
    for (let i = 0; i < 5; i++) b.add(new THREE.BoxGeometry(0.46, 0.05, 0.06).translate(0, 0.05, -0.55 + i * 0.27).rotateX(0.52), DARK_WOOD);
  });
  for (const s of [-1, 1]) b.slope([-1.4, 2.6, 0], [2.8, 0, 0], [0, -0.78, s * 1.2], STRAW, 'straw');
  b.add(new THREE.CylinderGeometry(0.15, 0.16, 2.8, 6).rotateZ(Math.PI / 2).translate(0, 2.7, 0), STRAW[2], 0.08);
  // Nest boxes with eggs on the side.
  b.box(0.5, 0.42, 1.1, WOOD[2], 1.25, 0.96, 0).box(0.4, 0.1, 0.98, STRAW[2], 1.25, 1.16, 0);
  for (const [x, z] of [[1.2, -0.3], [1.32, -0.2], [1.22, 0.25], [1.3, 0.36], [1.2, 0.4]] as const) b.ball(0.055, '#fbf1e0', x, 1.24, z, [1, 1.25, 1], 0, 0);
  // Water trough.
  b.box(0.9, 0.2, 0.36, OLD_WOOD[1], 1.6, 0.12, 2.2).box(0.78, 0.03, 0.25, '#6fb3c4', 1.6, 0.225, 2.2);
}

/** A roofed well. */
export function buildWell(b: Builder): void {
  for (let r = 0; r < 4; r++) {
    for (let i = 0; i < 11; i++) {
      const a = ((i + (r % 2) * 0.5) / 11) * Math.PI * 2;
      const g = new THREE.BoxGeometry(0.46, 0.23, 0.26).rotateY(-a + Math.PI / 2);
      b.add(g.translate(Math.cos(a) * 0.74, 0.1 + r * 0.22, Math.sin(a) * 0.74), STONE[(i + r) % 3]!, 0.08);
    }
  }
  b.add(new THREE.CylinderGeometry(0.66, 0.66, 0.05, 11).translate(0, 0.55, 0), '#2d5b6b');
  for (const s of [-0.85, 0.85]) b.box(0.13, 2.1, 0.13, DARK_WOOD, s, 1.05, 0);
  b.beam([-1.05, 1.55, 0], [1.05, 1.55, 0], 0.08, WOOD[1], 7).beam([0.1, 1.5, 0], [0.1, 1.05, 0], 0.015, '#d8c79a', 3);
  b.add(new THREE.CylinderGeometry(0.17, 0.13, 0.3, 8).translate(0.1, 0.96, 0), OLD_WOOD[0]);
  b.beam([1.05, 1.55, 0], [1.05, 1.3, 0.1], 0.03, DARK_WOOD).beam([1.05, 1.3, 0.1], [1.25, 1.3, 0.1], 0.03, DARK_WOOD);
  for (const s of [-1, 1]) b.slope([-1.2, 2.72, 0], [2.4, 0, 0], [0, -0.62, s * 0.95], TILE);
}

/** The outdoor clay oven. Returns nothing; its mouth faces +z. */
export function buildOven(b: Builder): void {
  b.box(1.9, 0.75, 1.9, STONE[1], 0, 0.37, 0);
  for (let i = 0; i < 28; i++) {
    const s = i % 4;
    const t = (Math.floor(i / 4) / 6 - 0.5) * 1.7;
    const [x, z] = s === 0 ? [t, 0.95] : s === 1 ? [t, -0.95] : s === 2 ? [0.95, t] : [-0.95, t];
    b.ball(0.2, STONE[i % 3]!, x, 0.18 + b.rng() * 0.42, z, [s < 2 ? 1.1 : 0.4, 0.8, s < 2 ? 0.4 : 1.1], 0);
  }
  b.ball(0.9, CLAY, 0, 0.78, 0, [1, 0.92, 1], 2, 0.05);
  b.box(0.62, 0.52, 0.3, '#8a4a2c', 0, 1, 0.8).box(0.42, 0.4, 0.34, '#241610', 0, 0.96, 0.82).box(0.3, 0.08, 0.3, '#f0702a', 0, 0.82, 0.85, 0.1);
  for (const x of [-1.25, 1.25]) for (const z of [-1.25, 1.25]) b.post(0.08, z < 0 ? 2.3 : 2.6, DARK_WOOD, x, 0, z);
  b.slope([-1.6, 2.72, 1.6], [3.2, 0, 0], [0, -0.42, -3.2], TILE);
}

/** An ox cart at rest, with its two solid wheels. */
export function buildCart(b: Builder): void {
  for (const s of [-1, 1]) {
    b.add(new THREE.CylinderGeometry(0.72, 0.72, 0.14, 14).rotateZ(Math.PI / 2).translate(s * 0.82, 0.72, 0), WOOD[1], 0.09);
    b.add(new THREE.TorusGeometry(0.71, 0.05, 4, 14).rotateY(Math.PI / 2).translate(s * 0.84, 0.72, 0), '#4b4540');
    b.box(0.17, 1.36, 0.2, DARK_WOOD, s * 0.84, 0.72, 0);
  }
  b.beam([-1, 0.72, 0], [1, 0.72, 0], 0.09, DARK_WOOD);
  for (let i = 0; i < 6; i++) b.box(0.2, 0.09, 2.7, WOOD[i % 3]!, -0.52 + i * 0.21, 0.95, 0, 0.07);
  // The pole that goes on from here belongs to the oxen, for they lift it.
  b.beam([0, 0.86, 0.2], [0, 0.86, 1.42], 0.085, DARK_WOOD);
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) b.beam([s * 0.6, 0.98, -1.2 + i * 0.48], [s * 0.72, 1.75, -1.24 + i * 0.5], 0.035, WOOD[(i + 1) % 3]!);
  for (const s of [-1, 1]) b.beam([s * 0.7, 1.55, -1.3], [s * 0.7, 1.55, 1.35], 0.03, DARK_WOOD);
  for (let i = 0; i < 16; i++) b.ball(0.23, i % 3 ? '#e88f2e' : '#d9762a', (b.rng() - 0.5) * 0.85, 1.12 + b.rng() * 0.22, -1 + b.rng() * 2, [1, 0.72, 1], 1, 0.05);
}

/** The little shared things of a yard. */
export function buildBench(b: Builder, w = 1.6): void {
  b.box(w, 0.1, 0.42, WOOD[2], 0, 0.46, 0);
  for (const s of [-1, 1]) b.box(0.12, 0.46, 0.38, DARK_WOOD, s * (w / 2 - 0.16), 0.23, 0);
}

/** A crooked split rail fence along a line of points. */
export function buildFence(b: Builder, line: readonly (readonly [number, number])[], ground: (x: number, z: number) => number): void {
  const spots: [number, number][] = [];
  for (let i = 0; i < line.length - 1; i++) {
    const [ax, az] = line[i]!;
    const [bx, bz] = line[i + 1]!;
    const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 2.1));
    for (let k = i ? 1 : 0; k <= n; k++) spots.push([ax + ((bx - ax) * k) / n + (b.rng() - 0.5) * 0.3, az + ((bz - az) * k) / n + (b.rng() - 0.5) * 0.3]);
  }
  spots.forEach(([x, z], i) => {
    const y = ground(x, z);
    const lean = (b.rng() - 0.5) * 0.2;
    b.beam([x, y - 0.25, z], [x + lean, y + 1.2 + b.rng() * 0.2, z + (b.rng() - 0.5) * 0.18], 0.085, OLD_WOOD[i % 3]!, 5);
    const next = spots[i + 1];
    if (!next) return;
    const yn = ground(...next);
    for (const r of [0.45, 0.92]) {
      const j = (): number => (b.rng() - 0.5) * 0.14;
      b.beam([x, y + r + j(), z], [next[0], yn + r + j(), next[1]], 0.052 + b.rng() * 0.015, OLD_WOOD[(i + (r > 0.5 ? 1 : 2)) % 3]!, 4);
    }
  });
}

/** The gate, half open. Its opening runs along x. */
export function buildGate(b: Builder): void {
  const w = 3.3;
  for (const s of [-1, 1]) b.box(0.24, 2.7, 0.24, DARK_WOOD, (s * w) / 2, 1.2, 0);
  b.box(w + 1, 0.2, 0.22, DARK_WOOD, 0, 2.62, 0);
  for (const s of [-1, 1]) b.slope([-w / 2 - 0.65, 3.12, 0], [w + 1.3, 0, 0], [0, -0.3, s * 0.55], TILE);
  // Open to the inside, so that the way out to the bridge stays clear.
  b.at(-w / 2 + 0.16, 0, 0, 0.62, () => {
    for (let i = 0; i < 5; i++) b.box(2.9, 0.12, 0.05, WOOD[i % 3]!, 1.48, 0.35 + i * 0.26, 0);
    for (const x of [0.08, 1.48, 2.88]) b.box(0.12, 1.35, 0.09, DARK_WOOD, x, 0.85, 0);
    b.beam([0.1, 0.35, 0.05], [2.85, 1.4, 0.05], 0.045, DARK_WOOD);
  });
}

export type { Rng };
