import * as THREE from 'three';
import { BLUE, DARK_WOOD, GOLD, OLD_WOOD, SKIN, WHITE, WOOD } from './colors';
import { Figure, SHOULDERS } from '@paiol/gente-bichos';
import { FLOWERS, posy } from './props';
import type { Brush, Gesture, Kit, Point, Role } from './types';

export type CortegeKind = 'folia' | 'procession';

/** Where the front of the group halts, and the way it looks from there: to a house door, a nativity, an altar. */
export interface Stop extends Point { readonly turn: number }

interface Place {
  role: Role;
  /** On the road: metres behind the first one, and to the side. */
  back: number;
  side: number;
  /** Halted: to the side, and metres behind the stop. */
  x: number;
  z: number;
}

/** The flag goes first, then the players in two files, and the clowns run around. */
const FOLIA: readonly Place[] = [
  { role: 'flag-bearer', back: 0, side: 0, x: 0, z: 0 },
  { role: 'master', back: 1.3, side: -0.45, x: -0.95, z: 0.55 },
  { role: 'violeiro', back: 1.3, side: 0.45, x: 0.95, z: 0.55 },
  { role: 'second-viola', back: 2.5, side: -0.45, x: -1.75, z: 1.25 },
  { role: 'accordion', back: 2.5, side: 0.45, x: 1.75, z: 1.25 },
  { role: 'tambourine', back: 3.7, side: -0.45, x: -0.62, z: 1.6 },
  { role: 'drummer', back: 3.7, side: 0.45, x: 0.62, z: 1.65 },
  { role: 'lantern-man', back: 0.75, side: -1.15, x: -1.95, z: 0.05 },
  { role: 'lantern-man', back: 4.9, side: 0.3, x: 1.95, z: 0.05 },
  { role: 'red-clown', back: 2, side: 1.6, x: -1.9, z: 3.3 },
  { role: 'green-clown', back: 3.4, side: -1.6, x: 0, z: 3.9 },
  { role: 'yellow-clown', back: 5.4, side: -0.6, x: 1.9, z: 3.3 },
];

const LITTER = { back: 4.1, long: 0.95, side: 0.42 } as const;
const PROCESSION: readonly Place[] = [
  { role: 'banner-woman', back: 0, side: 0, x: 0, z: 0 },
  { role: 'candle-child', back: 1.1, side: -0.6, x: -1.1, z: 0.5 },
  { role: 'candle-child', back: 1.1, side: 0.6, x: 1.1, z: 0.5 },
  { role: 'priest', back: 2.1, side: 0, x: -1.5, z: 1.5 },
  ...[-1, 1].flatMap((end) => [-1, 1].map((s): Place => ({ role: 'bearer', back: LITTER.back + end * LITTER.long, side: s * (LITTER.side + 0.15), x: s * (LITTER.side + 0.15), z: 2.3 + end * LITTER.long }))),
  ...Array.from({ length: 8 }, (_, i): Place => {
    const s = i % 2 ? 1 : -1;
    const r = Math.floor(i / 2);
    return { role: (['candle-woman', 'candle-man', 'neighbour', 'candle-woman', 'farmer', 'candle-child', 'candle-man', 'candle-woman'] as const)[i]!, back: 6.3 + r * 1.15, side: s * 0.6, x: s * (1.3 + (r % 2) * 0.8), z: 2.6 + r * 0.8 };
  }),
];

/** A litter with the saint among flowers and candles, carried on four shoulders. */
function litter(b: Brush): void {
  for (const s of [-1, 1]) b.beam([s * LITTER.side, 0.04, -1.35], [s * LITTER.side, 0.04, 1.35], 0.045, WOOD[0], 6);
  b.box(1.02, 0.1, 1.1, OLD_WOOD[1], 0, 0.12, 0).box(1.06, 0.22, 1.14, WHITE, 0, 0.1, 0, 0.02).box(0.5, 0.2, 0.5, GOLD, 0, 0.28, 0);
  for (let i = 0; i < 16; i++) { const a = i * 0.3927; posy(b, Math.max(-0.45, Math.min(0.45, Math.cos(a) * 0.62)), 0.26, Math.max(-0.48, Math.min(0.48, Math.sin(a) * 0.66)), FLOWERS[i % 4]!, 0.6); }
  // The lady in blue, with a crown.
  b.add(new THREE.ConeGeometry(0.21, 0.72, 9).translate(0, 0.72, 0), WHITE).add(new THREE.ConeGeometry(0.25, 0.76, 9, 1, true, 1.0, 4.3).translate(0, 0.73, -0.015), BLUE);
  b.ball(0.085, SKIN[2], 0, 1.08, 0.02).ball(0.1, BLUE, 0, 1.1, -0.02, [1, 1.05, 0.9]);
  for (let i = 0; i < 6; i++) b.add(new THREE.ConeGeometry(0.022, 0.1, 3).translate(Math.cos(i * 1.05) * 0.065, 1.23, Math.sin(i * 1.05) * 0.065), GOLD);
  for (const x of [-0.42, 0.42]) for (const z of [-0.46, 0.46]) b.beam([x, 0.2, z], [x, 1.45, z], 0.022, DARK_WOOD);
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const u = i / 5; b.ball(0.055, FLOWERS[i % 4]!, s * 0.42, 1.45 + Math.sin(u * Math.PI) * 0.22, -0.46 + u * 0.92, [1, 1, 1], 0).ball(0.055, FLOWERS[(i + 2) % 4]!, -0.42 + u * 0.84, 1.45 + Math.sin(u * Math.PI) * 0.22, s * 0.46, [1, 1, 1], 0); }
}

interface Member extends Place { figure: Figure; at: THREE.Vector3; turn: number; step: number; pace: number; phase: number }

const angleTo = (from: number, to: number): number => Math.atan2(Math.sin(to - from), Math.cos(to - from));

/**
 * People who go together from place to place: the folia de reis or a procession.
 * Give it a road with `go`; it walks there, halts in front of the stop and stays until the next `go`.
 */
export class Cortege {
  readonly group = new THREE.Group();
  private readonly members: Member[];
  private readonly litter: THREE.Group | null = null;
  /** The road behind and ahead, and how far along it is at each point. */
  private road: Point[] = [];
  private miles: number[] = [];
  private done = 0;
  private stop: Stop | null = null;

  /** `height` is the ground of the game. Metres per second in `pace`. */
  constructor(readonly kind: CortegeKind, kit: Kit, private readonly height: (x: number, z: number) => number = () => 0, private readonly pace = kind === 'folia' ? 1 : 0.6) {
    this.members = (kind === 'folia' ? FOLIA : PROCESSION).map((place, i) => {
      const figure = new Figure(place.role, kit, kind === 'procession' ? i % 4 : 0);
      figure.carries = place.side > 0 ? -1 : 1;
      this.group.add(figure.root);
      return { ...place, figure, at: new THREE.Vector3(), turn: 0, step: 0, pace: 1.2, phase: i * 0.13 };
    });
    if (kind === 'procession') {
      this.litter = new THREE.Group();
      const b = kit.brush(41);
      litter(b);
      const saint = new THREE.Mesh(b.geometry(), kit.paint);
      saint.castShadow = saint.receiveShadow = true;
      const c = kit.brush(42);
      for (const x of [-0.3, 0.3]) for (const z of [-0.36, 0.36]) c.box(0.045, 0.24, 0.045, WHITE, x, 0.4, z).ball(0.036, '#ffc642', x, 0.57, z, [0.8, 1.6, 0.8], 0);
      this.litter.add(saint, new THREE.Mesh(c.geometry(), kit.glow ?? kit.paint));
      this.group.add(this.litter);
    }
  }

  /** True while halted at the stop, with everybody in place: time to sing. */
  get arrived(): boolean {
    return this.road.length > 0 && this.done >= this.miles.at(-1)! && this.members.every((m) => m.step < 0.3 || m.figure.role.endsWith('clown'));
  }

  /** True when the first one has no more road ahead. */
  get finished(): boolean {
    return this.done >= (this.miles.at(-1) ?? 0) - 0.01;
  }

  /** Metres still to walk. */
  get ahead(): number {
    return Math.max(0, (this.miles.at(-1) ?? 0) - this.done);
  }

  /** Where the first one is on the road. */
  get front(): Point {
    return this.along(this.done);
  }

  /** Puts the group at the start of a road, already in line. */
  place(road: readonly Point[], stop: Stop | null = null): void {
    this.road = [];
    this.go(road, stop);
    for (const m of this.members) {
      const p = this.along(this.done - m.back);
      m.at.set(p.x + Math.cos(p.turn) * m.side, 0, p.z - Math.sin(p.turn) * m.side);
      m.turn = p.turn;
    }
  }

  /** Walks a road, at least two points, that ends at `stop` or, without one, in line at its end. */
  go(road: readonly Point[], stop: Stop | null = null): void {
    const walked = this.walked(24);
    this.road = [...walked, ...road, ...(stop ? [{ x: stop.x, z: stop.z }] : [])].filter((p, i, all) => !i || Math.hypot(p.x - all[i - 1]!.x, p.z - all[i - 1]!.z) > 0.05);
    this.miles = [0];
    for (let i = 1; i < this.road.length; i++) this.miles.push(this.miles[i - 1]! + Math.hypot(this.road[i]!.x - this.road[i - 1]!.x, this.road[i]!.z - this.road[i - 1]!.z));
    this.done = walked.length ? this.miles[Math.min(walked.length, this.miles.length) - 1]! : 0;
    this.stop = stop;
  }

  /** The last metres already walked, for those who come behind. */
  private walked(metres: number): Point[] {
    if (!this.road.length) return [];
    const points = this.road.filter((_, i) => this.miles[i]! < this.done && this.miles[i]! > this.done - metres);
    return [...points, this.along(this.done)];
  }

  private along(mile: number): Stop {
    const { road, miles } = this;
    if (road.length < 2) return { x: road[0]?.x ?? 0, z: road[0]?.z ?? 0, turn: this.stop?.turn ?? 0 };
    let i = 0;
    while (i < road.length - 2 && miles[i + 1]! < mile) i++;
    const a = road[i]!;
    const c = road[i + 1]!;
    // Before the start the line goes straight back.
    const u = Math.min(1, (mile - miles[i]!) / (miles[i + 1]! - miles[i]!));
    return { x: a.x + (c.x - a.x) * u, z: a.z + (c.z - a.z) * u, turn: Math.atan2(c.x - a.x, c.z - a.z) };
  }

  update(time: number, dt: number): void {
    if (!this.road.length) return;
    const end = this.miles.at(-1)!;
    const halted = this.done >= end && this.stop !== null;
    let late = 0;
    for (const m of this.members) {
      const clown = m.role.endsWith('clown');
      let x: number;
      let z: number;
      let turn: number;
      if (halted) {
        const { stop } = this;
        // Clowns never stand still: each one dances in a small ring.
        const side = m.x + (clown ? Math.cos(time * 0.9 + m.phase * 9) * 0.55 : 0);
        const back = m.z + (clown ? Math.sin(time * 0.9 + m.phase * 9) * 0.55 : 0);
        const c = Math.cos(stop!.turn);
        const s = Math.sin(stop!.turn);
        x = stop!.x + c * side - s * back;
        z = stop!.z - s * side - c * back;
        turn = stop!.turn + (clown ? Math.sin(time * 0.7 + m.phase * 5) * 1.6 : -m.x * 0.22);
      } else {
        const p = this.along(this.done - m.back + (clown ? Math.sin(time * 0.5 + m.phase * 7) * 0.7 : 0));
        const side = m.side + (clown ? Math.sin(time * 0.8 + m.phase * 9) * 0.4 : 0);
        x = p.x + Math.cos(p.turn) * side;
        z = p.z - Math.sin(p.turn) * side;
        turn = p.turn;
      }
      const dx = x - m.at.x;
      const dz = z - m.at.z;
      const far = Math.hypot(dx, dz);
      if (!clown) late = Math.max(late, far);
      const move = Math.min(far, this.pace * (1 + Math.min(1.1, far)) * dt);
      if (far > 1e-4) { m.at.x += (dx / far) * move; m.at.z += (dz / far) * move; }
      if (halted && far > 0.35 && !clown) turn = Math.atan2(dx, dz);
      m.turn += angleTo(m.turn, turn) * Math.min(1, dt * 6);
      if (dt > 0) m.pace += (Math.min(3.2, Math.max(1.2, move / dt)) - m.pace) * Math.min(1, dt * 4);
      m.step += ((dt > 0 && move / dt > 0.12 ? 1 : 0) - m.step) * Math.min(1, dt * 8);
      const { root } = m.figure;
      root.position.set(m.at.x, this.height(m.at.x, m.at.z), m.at.z);
      root.rotation.y = m.turn;
      const gesture: Gesture = halted && m.role === 'priest' ? 'bless' : Figure.gestureOf(m.role);
      // Everybody plays the same beat; only their steps differ.
      m.figure.pose(gesture, time + (clown ? m.phase : 0), clown ? 0 : m.step, m.pace);
    }
    // The first one waits for whoever falls behind.
    if (this.done < end) this.done = Math.min(end, this.done + this.pace * dt * Math.max(0.15, 1 - Math.max(0, late - 0.8) * 0.6));
    if (this.litter) {
      const [a, c, d, e] = this.members.filter((m) => m.role === 'bearer').map((m) => m.at) as [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3];
      const x = (a.x + c.x + d.x + e.x) / 4;
      const z = (a.z + c.z + d.z + e.z) / 4;
      this.litter.position.set(x, this.height(x, z) + SHOULDERS, z);
      this.litter.rotation.set(0, Math.atan2(a.x + c.x - d.x - e.x, a.z + c.z - d.z - e.z), Math.sin(time * 3.6) * 0.012);
    }
  }
}
