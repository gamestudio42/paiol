import * as THREE from 'three';
import { membersOf, poundingAt } from '@paiol/ano';
import type { Household, Member, Year } from '@paiol/ano';
import { MORTAR } from '@paiol/gente-bichos';
import { poseOf, sizeOf, toWorld } from '@paiol/sim';
import type { Point, Pose, World } from '@paiol/sim';
import { createRng } from '../core/random';
import { Builder } from './builder';
import { choppingSpot, wayIn } from './household';
import type { Chore, Post } from './household';
import { height } from './land';
import { DARK_WOOD, OLD_WOOD, STRAW, WOOD } from './palette';
import type { WalkMap } from './walk';

/** The name of the place in a `Post`. */
const RICE_YARD = 'rice-yard';
const HUSKED = '#fbf3df';
const GOLD = ['#e3bd58', '#d9b04a', '#ecca6c'] as const;

/* The place, around its own middle and with the front at +z. */
const CLOTH = { x: -0.75, z: 0, width: 2.3, depth: 1.7 } as const;
/** How high the cloth is. */
const RACK = 0.36;
const BOWL = { x: 1.15, z: -0.1 } as const;
interface Spot { readonly x: number; readonly z: number; readonly turn: number; readonly chore: Chore; readonly tool: Post['tool'] }
const POUNDS: Spot = { x: BOWL.x, z: BOWL.z + MORTAR.away, turn: Math.PI, chore: 'pound', tool: 'pestle' };
const SIFTS: Spot = { x: 0.35, z: 1.3, turn: 0.5, chore: 'sift', tool: 'winnow' };
const NEEDED: readonly Point[] = [-1.9, -0.75, 0.4, 1.2, 1.9].flatMap((x) => [-1.1, 0, 1.3].map((z) => ({ x, z })));

/** Rice spread on a cloth over a rack to dry, the sheaves still to thresh, the mortar and a bowl of white rice. */
function lay(b: Builder): void {
  const { x, z, width, depth } = CLOTH;
  // A low rack keeps the cloth above the grass and the damp.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.beam([x + sx * (width / 2 - 0.12), 0, z + sz * (depth / 2 - 0.12)], [x + sx * (width / 2 - 0.12), RACK, z + sz * (depth / 2 - 0.12)], 0.045, OLD_WOOD[1], 6);
  for (const sz of [-1, 1]) b.beam([x - width / 2 - 0.08, RACK, z + sz * (depth / 2 - 0.12)], [x + width / 2 + 0.08, RACK, z + sz * (depth / 2 - 0.12)], 0.04, OLD_WOOD[1], 6);
  b.at(0, RACK, 0, 0, () => {
    b.box(width, 0.025, depth, '#f6efe0', x, 0.045, z, 0.02);
    for (const s of [-1, 1]) b.box(width, 0.028, 0.06, '#3f6fb0', x, 0.046, z + s * (depth / 2 - 0.09), 0.02);
    b.box(width - 0.42, 0.04, depth - 0.4, GOLD[0], x, 0.07, z, 0.04);
    // The furrows of the rake, so that it dries evenly.
    for (let i = 0; i < 9; i++) b.beam([x - width / 2 + 0.3, 0.085, z - 0.56 + i * 0.14], [x + width / 2 - 0.3, 0.085, z - 0.56 + i * 0.14], 0.035, GOLD[i % 3]!, 5);
  });
  // Sheaves, tied in the middle, with the heads hanging out.
  for (const [sx, sz, turn, up] of [[1.0, -0.95, 0.2, 0], [1.42, -0.95, -0.15, 0], [1.2, -0.95, 0.05, 0.2]] as const) b.at(sx, 0.14 + up, sz, turn, () => {
    for (let i = 0; i < 9; i++) {
      const a = i * 0.7;
      const [ax, ay] = [Math.cos(a), Math.sin(a)];
      b.beam([ax * 0.11, ay * 0.09, -0.42], [ax * 0.05, ay * 0.05, 0], 0.024, STRAW[i % 3]!, 4).beam([ax * 0.05, ay * 0.05, 0], [ax * 0.15, ay * 0.1, 0.36], 0.026, GOLD[i % 3]!, 4);
    }
    b.beam([0, 0, -0.03], [0, 0, 0.04], 0.09, WOOD[1], 8);
  });
  // The mortar: a trunk with a waist, hollowed at the top.
  const trunk = [[0.27, 0], [0.28, 0.07], [0.17, 0.22], [0.18, 0.32], [0.27, 0.46], [0.28, 0.66], [0.21, 0.66], [0.1, 0.4]].map(([r, y]) => new THREE.Vector2(r!, y!));
  b.add(new THREE.LatheGeometry(trunk, 12).translate(BOWL.x, 0, BOWL.z), OLD_WOOD[1], 0.08);
  b.add(new THREE.CylinderGeometry(0.17, 0.17, 0.02, 10).translate(BOWL.x, 0.54, BOWL.z), GOLD[2], 0.08);
  // White rice, ready for the pot.
  b.add(new THREE.CylinderGeometry(0.27, 0.18, 0.13, 12, 1, true).translate(1.72, 0.09, 0.45), WOOD[1], 0.05).add(new THREE.CylinderGeometry(0.18, 0.18, 0.02, 12).translate(1.72, 0.035, 0.45), DARK_WOOD);
  b.ball(0.24, HUSKED, 1.72, 0.11, 0.45, [1, 0.42, 1], 2, 0.03);
  // Husks where they fall from the sieve.
  for (let i = 0; i < 34; i++) { const a = b.rng() * 6.28; const r = Math.sqrt(b.rng()) * 0.42; b.box(0.05, 0.012, 0.025, GOLD[i % 3]!, 0.72 + Math.sin(a) * r, 0.02, 1.72 + Math.cos(a) * r, 0.12); }
}

/** Where a house dries and pounds its rice for some days of the month. It is only for the eye: the work of the month goes on. */
export class RiceYard {
  readonly group = new THREE.Group();
  private readonly mesh: THREE.Mesh;
  private walk: WalkMap | null = null;
  private house: string | null = null;
  private pose: Pose | null = null;
  private free: (() => void) | null = null;

  constructor() {
    const b = new Builder(createRng(77));
    lay(b);
    this.mesh = b.mesh();
    this.group.add(this.mesh);
    this.group.visible = false;
  }

  /** Something was built: the old map went away with what was marked on it. */
  settle(walk: WalkMap): void {
    this.walk = walk;
    this.free = null;
    this.house = null;
  }

  /** What it asks of each family, in the order of `homes`. `busy` tells who already has something else to see to. */
  follow(year: Year, homes: readonly Household[], worlds: readonly World[], on: boolean, busy: (home: number, one: number) => boolean): Post[][] {
    const calls: Post[][] = homes.map(() => []);
    const at = on ? poundingAt(year, homes) : null;
    const k = at ? homes.findIndex((h) => (h.neighbour?.house ?? null) === at.house) : -1;
    if (k < 0) { this.end(); return calls; }
    const key = `${at!.house}`;
    if (key !== this.house) this.setUp(worlds[k]!, key);
    const { pose } = this;
    if (!pose) return calls;
    const free = membersOf(homes[k]!.family, year.months).filter((m) => !busy(k, m.one));
    const strong = (m: Member): number => ['mother', 'father', 'grandmother', 'child'].indexOf(m.who);
    const hands = free.filter((m) => m.who !== 'child').sort((a, b) => strong(a) - strong(b));
    const pounds = hands.find((m) => m.who !== 'grandmother');
    const sifts = hands.find((m) => m !== pounds && m.who === 'grandmother') ?? hands.find((m) => m !== pounds);
    for (const [member, spot] of [[pounds, POUNDS], [sifts, SIFTS]] as const) {
      if (!member) continue;
      const p = toWorld(pose, spot);
      calls[k]!.push({ who: member.who, one: member.one, chore: spot.chore, piece: RICE_YARD, access: p, at: { ...p, y: height(p.x, p.z), turn: pose.rotation + spot.turn }, taste: 1, tool: spot.tool, stay: 60 });
    }
    return calls;
  }

  private end(): void {
    this.free?.();
    this.free = null;
    this.house = null;
    this.pose = null;
    this.group.visible = false;
  }

  private setUp(world: World, key: string): void {
    const { walk } = this;
    if (!walk) return;
    this.free?.();
    this.free = null;
    this.house = key;
    const fits = (pose: Pose): boolean => NEEDED.every((p) => walk.isFree(toWorld(pose, p)));
    if (!this.pose || !fits(this.pose)) this.pose = search(world, walk, fits);
    const { pose } = this;
    this.group.visible = pose !== null;
    if (!pose) return;
    this.mesh.position.set(pose.x, height(pose.x, pose.z), pose.z);
    this.mesh.rotation.y = pose.rotation;
    this.free = walk.block([{ ...toWorld(pose, BOWL), r: 0.3 }, ...[-1.4, -0.75, -0.1].map((x) => ({ ...toWorld(pose, { x, z: 0 }), r: 0.7 }))]);
  }
}

/** The nearest open ground to the front of the house, away from its door and from where the wood is cut. */
function search(world: World, walk: WalkMap, fits: (pose: Pose) => boolean): Pose | null {
  const house = Object.values(world.pieces).find((p) => p.type === 'house');
  if (!house) return null;
  const home = poseOf(world, house.id);
  const [door, wood] = [wayIn(world, house), choppingSpot(world, walk)];
  const front = toWorld(home, { x: 0, z: sizeOf(house).depth / 2 + 3.4 });
  for (let far = 0; far <= 18; far += 1.2) {
    const around = Math.max(1, Math.round(far * 1.8));
    for (let i = 0; i < around; i++) {
      const a = home.rotation + ((i % 2 ? -1 : 1) * Math.ceil(i / 2) * Math.PI * 2) / around;
      const pose = { x: front.x + Math.sin(a) * far, z: front.z + Math.cos(a) * far, rotation: home.rotation };
      if ([door, wood].some((p) => p && Math.hypot(p.x - pose.x, p.z - pose.z) < 3.2) || !fits(pose)) continue;
      if (!door || walk.path(door, toWorld(pose, SIFTS))) return pose;
    }
  }
  return null;
}
