import * as THREE from 'three';
import type { Year } from '@paiol/ano';
import { Beast, Figure } from '@paiol/gente-bichos';
import type { Point } from '@paiol/sim';
import { createRng } from '../core/random';
import { Builder } from './builder';
import { height, ROAD } from './land';
import { kit } from './looks';
import { CLOTH, DARK_WOOD, STRAW, WOOD } from './palette';
import type { WalkMap } from './walk';

/** Where the road comes into the largo. */
const ENTRY: Point = { x: 24, z: 43.3 };
const PACE = 1.25;
/** Places to halt, the best first: in the open, by the road and the fig tree. */
const HALTS: readonly Point[] = [{ x: 7, z: 41 }, { x: 9, z: 44 }, { x: 4, z: 44 }, { x: 12, z: 46 }, { x: 0, z: 41 }, { x: -4, z: 45 }, { x: 5, z: 49 }, { x: 16, z: 44 }];

export interface Halt extends Point { readonly turn: number }

/** Where the muleteer lays out what he brought. Null when the whole largo is taken. */
export function haltOf(walk: WalkMap): Halt | null {
  const clear = (p: Point): boolean => Array.from({ length: 8 }, (_, i) => (i * Math.PI) / 4).every((a) => walk.isFree({ x: p.x + Math.sin(a) * 1.9, z: p.z + Math.cos(a) * 1.9 }));
  const at = HALTS.find(clear) ?? HALTS.find((p) => walk.isFree(p));
  return at ? { ...at, turn: -Math.PI / 2 } : null;
}

/** What he sells, on a cloth over low trestles: iron pots, rolls of cloth and sacks of salt. */
function createWares(): THREE.Mesh {
  const b = new Builder(createRng(34));
  for (const x of [-1, 0, 1]) for (const z of [-0.4, 0.4]) b.box(0.08, TABLE, 0.08, DARK_WOOD, x, TABLE / 2, z);
  b.at(0, TABLE, 0, 0, () => layOut(b));
  const mesh = b.mesh();
  mesh.visible = false;
  return mesh;
}
const TABLE = 0.42;

function layOut(b: Builder): void {
  b.box(2.5, 0.03, 1.15, '#e9d3a2', 0, 0.03, 0).box(2.5, 0.035, 0.09, CLOTH[0], 0, 0.03, 0.5).box(2.5, 0.035, 0.09, CLOTH[0], 0, 0.03, -0.5);
  for (const [x, z, r] of [[-0.95, 0.12, 0.2], [-0.6, -0.2, 0.15], [-0.5, 0.25, 0.12]] as const) {
    b.ball(r, '#3a3a40', x, 0.05 + r * 0.8, z, [1, 0.8, 1], 1, 0.02).add(new THREE.CylinderGeometry(r * 0.95, r * 0.95, 0.04, 10).translate(x, 0.07 + r * 1.4, z), '#55555c');
  }
  for (let i = 0; i < 4; i++) b.beam([-0.12 + i * 0.19, 0.13, -0.32], [-0.12 + i * 0.19, 0.13, 0.3], 0.09, CLOTH[[0, 4, 1, 2][i]!]!, 8);
  for (const [x, z] of [[0.82, -0.15], [1.05, 0.18]] as const) b.ball(0.2, '#efe6d2', x, 0.22, z, [0.9, 1.15, 0.9], 1, 0.03).ball(0.07, '#ffffff', x, 0.46, z, [1, 0.6, 1], 0).box(0.05, 0.03, 0.05, WOOD[1], x, 0.44, z);
}

/** Metres behind the muleteer: four mules, and the boy who minds the last ones. */
const MULES = [1.9, 4.1, 6.3, 9.6] as const;
const BOY = 8;
type Stage = 'away' | 'coming' | 'here' | 'leaving';

/** The muleteer and his mules: along the road in the morning, in the largo all day, and gone before dark. */
export class Troop {
  readonly group = new THREE.Group();
  private readonly man = new Figure('farmer', kit, 1);
  private readonly boy = new Figure('farmer', kit, 3);
  /** The first one, the madrinha, wears a red fringe and the bell. */
  private readonly mules = [new Beast('mule', { coat: 0, gear: ['baskets', 'madrinha'] }, 0), new Beast('mule', { coat: 1, gear: ['chests'] }, 1), new Beast('mule', { coat: 2, gear: ['baskets'] }, 2), new Beast('mule', { coat: 3, gear: ['chests'] }, 3)];
  private readonly wares = createWares();
  private walk: WalkMap | null = null;
  private halt: Halt | null = null;
  private stage: Stage = 'away';
  private road: Point[] = [];
  private miles: number[] = [];
  private done = 0;
  private step = 0;

  constructor() {
    this.group.add(this.man.root, this.boy.root, this.wares, ...this.mules.map((m) => m.root));
    this.group.visible = false;
  }

  /** True while the bell of the madrinha swings along the road. */
  get moving(): boolean {
    return this.group.visible && this.step > 0.5;
  }

  settle(walk: WalkMap, atOnce: boolean): void {
    const before = this.halt;
    this.walk = walk;
    this.halt = haltOf(walk);
    if (atOnce) this.stage = 'away';
    // Someone built where he was: he moves over.
    if (this.stage !== 'coming' && this.stage !== 'here') return;
    if (before?.x === this.halt?.x && before?.z === this.halt?.z) return;
    this.stage = 'away';
  }

  /** `year.seconds` says how long ago he arrived: a place opened later finds him already there. */
  follow(year: Year): void {
    const here = year.trader !== null;
    if (here && (this.stage === 'away' || this.stage === 'leaving')) this.come(year.seconds > 60);
    if (!here && (this.stage === 'coming' || this.stage === 'here')) this.leave();
  }

  private come(already: boolean): void {
    const { walk, halt } = this;
    const way = halt && walk?.path(ENTRY, halt);
    if (!way) return;
    const road = ROAD.filter(([x]) => x > 26).map(([x, z]) => ({ x, z })).reverse().slice(1);
    this.take([...road, ...way]);
    this.done = already ? this.miles.at(-1)! : BOY;
    this.stage = 'coming';
    this.step = 0;
  }

  private leave(): void {
    const { walk, halt } = this;
    // A wide turn beside the mules, and back to the road.
    const turn = halt && [{ x: halt.x - 2.5, z: halt.z - 3.6 }, { x: halt.x - 2.5, z: halt.z + 3.6 }].find((p) => walk?.isFree(p));
    const [out, back] = halt && turn ? [walk?.path(halt, turn), walk?.path(turn, ENTRY)] : [];
    if (!out || !back) { this.stage = 'away'; return; }
    const walked = this.road.filter((_, i) => this.miles[i]! > this.done - 14 && this.miles[i]! < this.done);
    const from = this.along(this.done);
    this.take([...walked, from, ...out, ...back.slice(1), ...ROAD.filter(([x]) => x > 26).map(([x, z]) => ({ x, z }))]);
    this.done = this.miles[walked.length] ?? 0;
    this.stage = 'leaving';
  }

  private take(road: readonly Point[]): void {
    this.road = road.filter((p, i) => !i || Math.hypot(p.x - road[i - 1]!.x, p.z - road[i - 1]!.z) > 0.05);
    this.miles = [0];
    for (let i = 1; i < this.road.length; i++) this.miles.push(this.miles[i - 1]! + Math.hypot(this.road[i]!.x - this.road[i - 1]!.x, this.road[i]!.z - this.road[i - 1]!.z));
  }

  private along(mile: number): Halt {
    const { road, miles } = this;
    let i = 0;
    while (i < road.length - 2 && miles[i + 1]! < mile) i++;
    const a = road[i]!;
    const c = road[i + 1]!;
    const u = Math.min(1, Math.max(0, (mile - miles[i]!) / (miles[i + 1]! - miles[i]!)));
    return { x: a.x + (c.x - a.x) * u, z: a.z + (c.z - a.z) * u, turn: Math.atan2(c.x - a.x, c.z - a.z) };
  }

  update(time: number, dt: number, haste: number): void {
    this.group.visible = this.stage !== 'away';
    if (this.stage === 'away') return;
    const end = this.miles.at(-1)!;
    const walking = this.stage !== 'here' && this.done < end;
    if (walking) this.done = Math.min(end, this.done + PACE * haste * dt);
    else if (this.stage === 'coming') this.stage = 'here';
    else if (this.stage === 'leaving') { this.stage = 'away'; this.group.visible = false; return; }
    this.step += ((walking ? 1 : 0) - this.step) * Math.min(1, dt * 5);
    const { step, halt } = this;
    const here = this.stage === 'here';
    const stand = (root: THREE.Object3D, p: Point, turn: number): void => {
      root.position.set(p.x, height(p.x, p.z), p.z);
      const off = Math.atan2(Math.sin(turn - root.rotation.y), Math.cos(turn - root.rotation.y));
      root.rotation.y += off * (dt ? Math.min(1, dt * 6) : 1);
    };
    const lead = this.along(this.done);
    stand(this.man.root, lead, here ? halt!.turn : lead.turn);
    this.man.pose('stand', time, step);
    const last = this.along(this.done - BOY);
    const side = here ? 1.15 : 0;
    stand(this.boy.root, { x: last.x + Math.cos(last.turn) * side, z: last.z - Math.sin(last.turn) * side }, last.turn);
    this.boy.pose('stand', time + 0.5, step);
    this.mules.forEach((mule, i) => {
      const at = this.along(this.done - MULES[i]!);
      // The turn of a long animal is the way from its tail to its head.
      const tail = this.along(this.done - MULES[i]! - 0.7);
      stand(mule.root, at, Math.hypot(at.x - tail.x, at.z - tail.z) > 0.1 ? Math.atan2(at.x - tail.x, at.z - tail.z) : at.turn);
      const grazes = here && Math.sin(time * 0.3 + i * 2.1) > 0.1;
      mule.pose(step > 0.4 ? 'walk' : grazes ? 'graze' : 'stand', time, PACE * haste);
    });
    this.wares.visible = here;
    if (here) {
      const x = halt!.x + Math.sin(halt!.turn) * 1.05;
      const z = halt!.z + Math.cos(halt!.turn) * 1.05;
      this.wares.position.set(x, height(x, z), z);
      this.wares.rotation.y = halt!.turn;
    }
  }
}
