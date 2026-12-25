import * as THREE from 'three';
import { altarOf, householdsOf, isMan, lightAt, membersOf, placeAmong, stockOf, WEDDING_DAY } from '@paiol/ano';
import type { Betrothed, Farm, Year } from '@paiol/ano';
import { lookOf } from '@paiol/gente-bichos';
import { FEAST_PIECES, Figure } from '@paiol/pecas-festa';
import type { FeastPieceType, Gesture } from '@paiol/pecas-festa';
import { poseOf, toLocal, toWorld } from '@paiol/sim';
import type { Point, Pose, World } from '@paiol/sim';
import { createRng } from '../core/random';
import { Builder } from './builder';
import type { Chore, Post } from './household';
import { pudding } from './furniture';
import { height } from './land';
import { kit } from './looks';
import { CLAY, CLOTH, DARK_WOOD, OLD_WOOD } from './palette';
import { bench, Guest } from './pamonhada';
import type { WalkMap } from './walk';

/** The name of the place in a `Post`. */
const WEDDING_PLACE = 'wedding';

interface Spot { readonly x: number; readonly z: number; readonly turn: number; readonly chore: Chore; readonly tool?: Post['tool'] }

/* The feast in the largo, around the middle of the dance and with the front at +z. */
const TABLE = { x: 0, z: -4.3, width: 4.4, depth: 0.95, height: 0.82 } as const;
const BENCHES = [-1.5, 1.4] as const;
const SEATS: readonly Spot[] = BENCHES.flatMap((z) => [-0.85, 0, 0.85].map((d, i): Spot => ({ x: 4.9, z: z + d, turn: -Math.PI / 2, chore: 'sit', tool: i % 2 ? 'mug' : null })));
const POLES = [[-3.9, -3.5], [3.9, -3.5], [3.9, 3.6], [-3.9, 3.6]] as const;
const BAND = [['violeiro', -4.6, -1.7], ['accordion', -5, -0.4], ['tambourine', -4.6, 0.9]] as const;
const inwards = (x: number, z: number): number => Math.atan2(-x, -z);
/** Pairs in a ring, each one before the other. The first two of the list are the ones who married. */
const PAIRS: readonly (readonly [Spot, Spot])[] = [
  [{ x: -0.42, z: 0, turn: Math.PI / 2, chore: 'dance' }, { x: 0.42, z: 0, turn: -Math.PI / 2, chore: 'dance' }],
  ...Array.from({ length: 7 }, (_, i): readonly [Spot, Spot] => {
    const a = 0.45 + (i / 7) * Math.PI * 2;
    const [x, z] = [Math.sin(a) * 2.45, Math.cos(a) * 2.45];
    const [dx, dz] = [Math.cos(a) * 0.42, -Math.sin(a) * 0.42];
    return [{ x: x - dx, z: z - dz, turn: Math.atan2(dx, dz), chore: 'dance' }, { x: x + dx, z: z + dz, turn: Math.atan2(-dx, -dz), chore: 'dance' }];
  }),
];
/** Everyone else stands around, and in front of the table. */
const AROUND: readonly Spot[] = [
  ...[-1.8, -0.9, 0.9, 1.8].map((x, i): Spot => ({ x, z: TABLE.z + 0.85, turn: i % 2 ? 0.3 : Math.PI, chore: i % 2 ? 'rest' : 'eat', tool: i % 2 ? 'mug' : 'pamonha' })),
  ...[4.1, 5, 5.9].flatMap((r, k) => Array.from({ length: 9 + k * 2 }, (_, i): Spot => {
    const a = (i / (8 + k * 2) - 0.5) * 2.1;
    const [x, z] = [Math.sin(a) * r, Math.cos(a) * r];
    return { x, z, turn: inwards(x, z), chore: (['clap', 'talk', 'clap', 'rest'] as const)[(i + k) % 4]! };
  })),
];
const NEEDED: readonly Point[] = [
  { x: 0, z: 0 }, ...PAIRS.slice(1).map(([a]) => a), ...SEATS, ...BAND.map(([, x, z]) => ({ x, z })), ...POLES.map(([x, z]) => ({ x, z })),
  ...[-2.1, -1, 0, 1, 2.1].flatMap((x) => [{ x, z: TABLE.z }, { x, z: TABLE.z + 0.85 }]), ...[-0.8, 0, 0.8].map((a) => ({ x: Math.sin(a) * 4.1, z: Math.cos(a) * 4.1 })),
];
const FARTHEST = 26;
/** Room for the families at the door of the church, before the table. */
const ROWS = 6.4;

function table(b: Builder, sweet: boolean): void {
  const { x, z, width, depth, height: y } = TABLE;
  b.box(width, 0.05, depth, OLD_WOOD[1], x, y - 0.03, z);
  for (const s of [-1, 1]) for (const d of [-1, 1]) b.box(0.08, y - 0.05, 0.08, DARK_WOOD, x + s * (width / 2 - 0.15), y / 2 - 0.03, z + d * (depth / 2 - 0.12));
  b.box(width + 0.1, 0.02, depth + 0.08, '#fdf8ee', x, y + 0.01, z, 0.015);
  for (const s of [-1, 1]) b.box(width + 0.1, 0.32, 0.015, '#fdf8ee', x, y - 0.14, z + s * (depth / 2 + 0.04), 0.02).box(width + 0.1, 0.04, 0.02, CLOTH[4], x, y - 0.26, z + s * (depth / 2 + 0.042), 0.01);
  // The cake, with flowers.
  [[0.34, 0.2], [0.25, 0.17], [0.16, 0.15]].reduce((up, [r, h]) => {
    b.add(new THREE.CylinderGeometry(r, r, h, 18).translate(x, up + h! / 2, z), '#fffaf0', 0.02).add(new THREE.TorusGeometry(r, 0.022, 5, 18).rotateX(Math.PI / 2).translate(x, up + 0.02, z), '#f2c4cc');
    for (let i = 0; i < 6; i++) b.ball(0.035, i % 2 ? '#e2476a' : '#f6c234', x + Math.sin(i * 1.05 + r! * 9) * r! * 0.92, up + h!, z + Math.cos(i * 1.05 + r! * 9) * r! * 0.92, [1, 0.8, 1], 0);
    return up + h!;
  }, y + 0.03);
  // Sweets, bread, coffee and flowers on both sides, and rice pudding when there was rice for it.
  for (const s of [-1, 1]) {
    if (sweet) pudding(b, x + s * 1.05, y + 0.02, z + 0.33, 0.13);
    for (const [far, color] of [[0.75, '#8a4a2c'], [1.35, '#e0a84a']] as const) {
      b.add(new THREE.CylinderGeometry(0.24, 0.2, 0.03, 12).translate(x + s * far, y + 0.035, z + 0.08), CLAY);
      for (let i = 0; i < 12; i++) b.ball(0.055, color, x + s * far + Math.sin(i * 2.4) * 0.045 * Math.sqrt(i), y + 0.085 + (i < 4 ? 0.05 : 0), z + 0.08 + Math.cos(i * 2.4) * 0.045 * Math.sqrt(i), [1, 0.85, 1], 1);
    }
    b.add(new THREE.CylinderGeometry(0.06, 0.09, 0.22, 9).translate(x + s * 1.75, y + 0.13, z - 0.15), '#3f6fb0');
    b.add(new THREE.CylinderGeometry(0.065, 0.05, 0.14, 8).translate(x + s * 1.05, y + 0.09, z - 0.26), CLAY);
    for (let i = 0; i < 8; i++) b.ball(0.05, ['#fffaf0', '#e2476a', '#f6c234'][i % 3]!, x + s * 1.05 + Math.sin(i * 2.4) * 0.08, y + 0.21 + (i % 3) * 0.04, z - 0.26 + Math.cos(i * 2.4) * 0.08, [1, 1, 1], 0);
    for (let i = 0; i < 4; i++) b.add(new THREE.CylinderGeometry(0.036, 0.03, 0.08, 7).translate(x + s * (1.5 + i * 0.15), y + 0.06, z + 0.32), i % 2 ? '#e9e4da' : '#3f6fb0');
  }
}

/** Poles at the corners, and lines of little flags and paper lanterns from one to the next. */
function strings(poles: Builder, lights: Builder, ground: (x: number, z: number) => number): void {
  const top = ([x, z]: readonly [number, number] | (typeof POLES)[number]): readonly [number, number, number] => [x, ground(x, z) + 2.9, z];
  for (const p of POLES) { const [x, y, z] = top(p); poles.beam([x, y - 3, z], [x, y, z], 0.045, DARK_WOOD, 6).ball(0.08, '#e2476a', x, y + 0.03, z, [1, 1, 1], 0); }
  for (const [from, to] of [[0, 1], [1, 2], [2, 3], [3, 0]] as const) {
    const [a, b] = [top(POLES[from]), top(POLES[to])];
    const at = (u: number): [number, number, number] => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - Math.sin(u * Math.PI) * 0.4, a[2] + (b[2] - a[2]) * u];
    for (let i = 0; i < 12; i++) poles.beam(at(i / 12), at((i + 1) / 12), 0.009, '#efe6d2', 3);
    for (let i = 1; i < 24; i++) {
      const [x, y, z] = at(i / 24);
      const [dx, dz] = [(b[0] - a[0]) / 60, (b[2] - a[2]) / 60];
      if (i % 6 === 0) lights.ball(0.14, i % 12 ? '#ff9d5c' : '#ffd27a', x, y - 0.17, z, [1, 1.15, 1], 1, 0.06);
      else poles.triangles([x - dx, y, z - dz, x + dx, y, z + dz, x, y - 0.2, z], ['#fffaf0', '#f2c4cc', '#8fc0e0'][i % 3]!, 0.02);
    }
  }
}

type Phase = 'gathering' | 'altar' | 'party';

/** A wedding: everyone at the door of the church, and then the table, the band and the dance in the largo. */
export class WeddingPlace {
  readonly group = new THREE.Group();
  /** What it asks of each family, in the order of `householdsOf`. Empty when there is none. */
  posts: readonly (readonly Post[])[] = [];
  /** True while the bells call and the two say yes. */
  ringing = false;
  private readonly things = new THREE.Group();
  private figures: { figure: Figure; gesture: Gesture }[] = [];
  private guest: Guest | null = null;
  private world: World | null = null;
  private walk: WalkMap | null = null;
  private pose: Pose | null = null;
  private free: (() => void) | null = null;
  private told: string | null = null;
  private fresh = true;

  constructor() {
    this.group.add(this.things);
    this.group.userData.wedding = true;
  }

  /** Where the band is, or null when nobody plays. */
  get playersAt(): THREE.Vector3 | null {
    return this.figures.find((f) => f.gesture === 'play')?.figure.root.position ?? null;
  }

  settle(world: World, walk: WalkMap, atOnce: boolean): void {
    this.world = world;
    this.walk = walk;
    this.fresh ||= atOnce;
    // The old map went away with what was marked on it.
    this.free = null;
    this.told = null;
  }

  /** Where the table has just been laid; null the rest of the time. */
  follow(year: Year, farm: Farm): Pose | null {
    const { world, walk } = this;
    if (!world || !walk) return null;
    const { light, through } = lightAt(year.seconds);
    const { wedding } = year;
    const church = wedding?.at === year.months && year.days >= WEDDING_DAY ? world.pieces[altarOf(year, farm) ?? ''] : undefined;
    const phase: Phase = light === 'day' ? 'gathering' : light === 'dusk' && through < 0.5 ? 'altar' : 'party';
    const now = wedding && church ? `${church.id} ${phase} ${year.families.map((f) => f.house).join()}` : '';
    if (now === this.told) return null;
    const ground = this.told === null;
    this.told = now;
    if (!wedding || !church) { this.end(); this.fresh = false; return null; }

    const altar = poseOf(world, church.id);
    const { entry } = FEAST_PIECES[church.type as FeastPieceType];
    const before = this.pose;
    if (ground || !before) this.lay(altar, entry.z, (stockOf(year)['rice-pudding'] ?? 0) >= 0.5);
    this.ringing = phase !== 'party';
    const homes = householdsOf(year, farm);
    const pair = [wedding.bride, wedding.groom];
    const all = homes.flatMap(({ family }, k) => membersOf(family, year.months).map((m) => ({ ...m, k, part: pair.findIndex((b) => b.family === family.name && b.one === m.one), close: pair.some((b) => b.family === family.name) })));
    const others = all.filter((m) => m.part < 0).sort((a, b) => Number(b.close) - Number(a.close));
    const given = new Map<(typeof all)[number], Post>();
    let ours: readonly Post[] = [];
    if (phase === 'party' && this.pose) {
      const { pose } = this;
      const at = (spot: Spot): Post => this.postAt(spot, pose);
      ours = PAIRS[0]!.map(at);
      const ladies = PAIRS.slice(1).map(([a]) => a);
      const men = PAIRS.slice(1).map(([, b]) => b);
      const seats = [...SEATS];
      const around = AROUND.filter((s) => walk.isFree(toWorld(pose, s)));
      let left = 0;
      for (const m of others) {
        const spot = (m.who === 'grandmother' ? seats.shift() : isMan(m.person) ? men.shift() : ladies.shift()) ?? (around.length ? around[left++ % around.length]! : SEATS[0]!);
        given.set(m, at(spot));
      }
    } else {
      // Side by side before the door, with a way left open in the middle.
      const rows = Array.from({ length: 14 }, (_, r) => [-0.95, 0.95, -1.75, 1.75, -2.55, 2.55, -3.35, 3.35].map((x): Spot => ({ x, z: entry.z + 2.5 + r * 0.95 + Math.abs(x) * 0.08, turn: Math.PI + x * 0.08, chore: phase === 'altar' ? 'rest' : phase === 'party' ? 'clap' : (r + Math.round(x)) % 3 ? 'rest' : 'talk' }))).flat();
      const free = rows.filter((s) => walk.isFree(toWorld(altar, s)));
      others.forEach((m, i) => given.set(m, this.postAt((free.length ? free : rows)[i % (free.length || rows.length)]!, altar)));
      ours = [-1, 1].map((s) => this.postAt({ x: s * 0.4, z: entry.z + 1.35, turn: Math.PI + s * 0.3, chore: phase === 'party' ? 'dance' : 'rest' }, altar));
    }
    for (const m of all) if (m.part >= 0) given.set(m, ours[m.part]!);
    this.posts = homes.map((_, k) => all.filter((m) => m.k === k).map((m) => ({ ...given.get(m)!, who: m.who, one: m.one })));

    this.hire(phase, altar, entry.z);
    const stranger = pair.findIndex((b) => b.family === null);
    if (stranger >= 0) this.welcome(year, pair[stranger]!, ours[stranger]!, walk);
    this.fresh = false;
    return this.pose !== before ? this.pose : null;
  }

  private postAt({ x, z, turn, chore, tool = null }: Spot, pose: Pose): Post {
    const at = toWorld(pose, { x, z });
    return { who: 'mother', chore, piece: WEDDING_PLACE, access: at, at: { ...at, y: height(at.x, at.z), turn: pose.rotation + turn }, taste: 1, tool, stay: 90, errand: 'wedding' };
  }

  /** The nearest open ground of the largo to the front of the church. Where there is none, they dance at its door. */
  private lay(altar: Pose, front: number, sweet: boolean): void {
    const { walk } = this;
    if (!walk) return;
    this.free?.();
    this.free = null;
    const fits = (pose: Pose): boolean => toLocal(altar, toWorld(pose, TABLE)).z > front + ROWS && NEEDED.every((p) => walk.isFree(toWorld(pose, p)));
    if (!this.pose || !fits(this.pose)) this.pose = search(toWorld(altar, { x: 0, z: front + ROWS + 5 }), fits);
    this.clear();
    const { pose } = this;
    if (!pose) return;
    const y = height(pose.x, pose.z);
    const ground = (x: number, z: number): number => { const p = toWorld(pose, { x, z }); return height(p.x, p.z) - y; };
    const [still, lights] = [71, 72].map((seed) => new Builder(createRng(seed))) as [Builder, Builder];
    still.at(0, ground(TABLE.x, TABLE.z), 0, 0, () => table(still, sweet));
    for (const z of BENCHES) still.at(0, ground(SEATS[0]!.x, z), 0, 0, () => bench(still, SEATS[0]!.x, z, 2.7, Math.PI / 2));
    strings(still, lights, ground);
    this.things.add(still.mesh(), new THREE.Mesh(lights.geometry(), kit.glow ?? kit.paint));
    this.things.position.set(pose.x, y, pose.z);
    this.things.rotation.y = pose.rotation;
    this.free = walk.block([-1.6, -0.55, 0.55, 1.6].map((x) => ({ ...toWorld(pose, { x, z: TABLE.z }), r: 0.45 })));
  }

  /** The priest until they are married, and then the band. */
  private hire(phase: Phase, altar: Pose, front: number): void {
    this.dismiss();
    const add = (role: Figure['role'], gesture: Gesture, pose: Pose, x: number, z: number, turn: number): void => {
      const figure = new Figure(role, kit, 0);
      const at = toWorld(pose, { x, z });
      figure.root.position.set(at.x, height(at.x, at.z), at.z);
      figure.root.rotation.y = pose.rotation + turn;
      this.group.add(figure.root);
      this.figures.push({ figure, gesture });
    };
    if (phase !== 'party') add('priest', phase === 'altar' ? 'bless' : 'stand', altar, 0, front + 0.15, 0);
    else if (this.pose) for (const [role, x, z] of BAND) add(role, Figure.gestureOf(role), this.pose, x, z, inwards(x, z));
  }

  /** Whoever comes from a farm nearby walks in by the road. */
  private welcome(year: Year, who: Betrothed, post: Post, walk: WalkMap): void {
    if (!this.guest) {
      const man = isMan(who.person);
      const { family, nth } = placeAmong(year, who);
      this.guest = new Guest(family, man ? 'father' : 'mother', 0.4, lookOf(family, man ? 'lad' : 'lass', { nth, age: 20, feet: 'shoes', wedding: true }));
      this.group.add(this.guest.person.root);
    }
    this.guest.send([post], walk, this.fresh);
  }

  private dismiss(): void {
    for (const { figure } of this.figures) figure.dispose();
    this.figures = [];
  }

  private clear(): void {
    for (const mesh of [...this.things.children]) { mesh.removeFromParent(); (mesh as THREE.Mesh).geometry.dispose(); }
  }

  private end(): void {
    this.posts = [];
    this.ringing = false;
    this.pose = null;
    this.free?.();
    this.free = null;
    this.clear();
    this.dismiss();
    // From now on they are of the house, and `life.ts` has them.
    this.guest?.person.dispose();
    this.guest = null;
  }

  update(time: number, dt: number, haste: number): void {
    this.figures.forEach(({ figure, gesture }, i) => figure.pose(gesture, time + (gesture === 'play' || gesture === 'squeeze' ? 0 : i * 0.7), 0));
    if (this.walk) this.guest?.update(time, dt, haste, this.walk);
  }
}

function search(near: Point, fits: (pose: Pose) => boolean): Pose | null {
  for (let far = 0; far <= FARTHEST; far += 1.5) {
    const around = Math.max(1, Math.round(far * 1.4));
    for (let k = 0; k < around; k++) {
      const a = ((k % 2 ? -1 : 1) * Math.ceil(k / 2) * Math.PI * 2) / around;
      const at = { x: near.x + Math.sin(a) * far, z: near.z + Math.cos(a) * far };
      for (const rotation of [0, 0.4, -0.4, 0.8, -0.8]) if (fits({ ...at, rotation })) return { ...at, rotation };
    }
  }
  return null;
}
