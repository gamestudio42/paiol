import * as THREE from 'three';
import { poseOf, toWorld } from '@paiol/sim';
import type { PieceId, Point, World } from '@paiol/sim';
import { createRng } from '../core/random';
import { Builder } from './builder';
import { Herd } from './herd';
import { Beast, Bird, lookOf, Person } from '@paiol/gente-bichos';
import type { Feet } from '@paiol/gente-bichos';
import type { Farm, Standing, Year } from '@paiol/ano';
import { householdsOf, isShod, lightAt, yearFor } from '@paiol/ano';
import type { Household } from '@paiol/ano';
import { behind, chimneys, choppingSpot, dutiesOf, postsOf, wayIn } from './household';
import type { Chore, Post, Who } from './household';
import { height } from './land';
import { isFeastPiece } from '../year/stores';
import { DARK_WOOD, WOOD } from './palette';
import { outlineDistance } from './wear';
import { haltOf } from './troop';
import type { Halt } from './troop';
import { WalkMap } from './walk';
import { grownBy, STORE_FRONT, WORKSHOPS } from './workshops';

/** Metres per second, and a different moment for each one. */
const PACES: Readonly<Record<Who, number>> = { mother: 1.45, father: 1.5, grandmother: 0.95, child: 2.2 };
/** Name of the family that is here from the start. */
const FIRST = 'Silva';

interface Hen { bird: Bird; coop: PieceId; x: number; z: number; goalX: number; goalZ: number; wait: number; phase: number }

/** Someone of the family: walks from one thing to do to the next. */
class Villager {
  readonly group = new THREE.Group();
  private readonly person: Person;
  private post: Post | null = null;
  private way: (Point & { y?: number })[] = [];
  private stay = 0;
  private x = 0;
  private y = 0;
  private z = 0;
  private turn = 0;

  constructor(readonly who: Who, private readonly family: string, private readonly pace: number, private readonly offset: number) {
    this.person = new Person(lookOf(family, who), Math.round(offset * 10));
    this.group.add(this.person.root);
  }

  /** Changes shoes and clothes. Whoever dresses alike shares one shape. */
  wear(standing: Standing, feet: Feet, feast: boolean): void {
    const key = `${standing} ${feet} ${feast}`;
    if (key === this.worn) return;
    this.worn = key;
    this.person.wear(lookOf(this.family, this.who, { standing, feet, feast }));
  }
  private worn = '';

  leave(): void {
    this.group.removeFromParent();
    this.person.dispose();
  }

  get now(): Doing {
    const { post } = this;
    return { who: this.who, chore: post?.chore ?? null, piece: post?.piece ?? null, onWay: this.way.length > 0 };
  }

  get doing(): string {
    const { post } = this;
    return `${this.who} ${this.way.length ? 'to' : 'at'} ${post?.piece} ${post?.chore} ${post?.tool} (${this.x.toFixed(1)}, ${this.z.toFixed(1)})`;
  }

  /** A long way, as to church, is walked at a good pace. */
  private get hurry(): number {
    const last = this.way.at(-1);
    return last && Math.hypot(last.x - this.x, last.z - this.z) > 14 ? 1.75 : 1;
  }

  /** What they are busy with once there; null on the way. */
  get arrived(): Post | null {
    return this.way.length ? null : this.post;
  }

  /** Comes from here, on foot. */
  appear({ x, z }: Point): void {
    this.post = null;
    this.way = [];
    Object.assign(this, { x, z, y: height(x, z) });
  }

  /** The month asks for something. It is `duties` most of the time and `free` for a little change. */
  work(duties: readonly Post[], free: readonly Post[], walk: WalkMap, key: string, atOnce: boolean): void {
    const mine = duties.filter((p) => p.who === this.who);
    this.duties = mine;
    this.free = free;
    if (!mine.length) { this.key = key; if (atOnce || !this.post || this.post.when || this.post.chore === 'away') this.go(this.choose(free.filter((p) => !p.when)), walk, atOnce); return; }
    const changed = key !== this.key;
    this.key = key;
    const { post } = this;
    if (changed || atOnce) {
      this.go(this.pick(mine), walk, atOnce);
      return;
    }
    // The same work, a little further on.
    const next = mine.find((p) => p.piece === post?.piece && p.chore === post.chore);
    if (next && post && !this.way.length && Math.hypot(next.at.x - post.at.x, next.at.z - post.at.z) > 0.25 && !next.inside) this.go(next, walk);
  }

  private duties: readonly Post[] = [];
  private free: readonly Post[] = [];
  private key = '';

  private pick(from: readonly Post[]): Post | null {
    let luck = Math.random() * from.reduce((sum, p) => sum + p.taste, 0);
    return from.find((p) => (luck -= p.taste) <= 0) ?? from[0] ?? null;
  }

  /** Time to do something else. */
  private next(): Post | null {
    const { duties, post } = this;
    if (!duties.length) return this.choose(this.free.filter((p) => !p.when));
    // Work in the fields and the night leave no room for a stroll.
    const strict = duties.some((p) => p.when || p.stay || p.chore === 'away');
    if (!strict && duties.some((p) => p.piece === post?.piece) && Math.random() < 0.45) return this.choose(this.free.filter((p) => !p.when));
    const others = duties.filter((p) => p !== post && (p.piece !== post?.piece || p.chore !== post.chore || Math.hypot(p.at.x - post.at.x, p.at.z - post.at.z) > 0.1));
    return this.pick(others.length ? others : duties);
  }

  private choose(posts: readonly Post[]): Post | null {
    const mine = posts.filter((p) => p.who === this.who);
    const others = mine.filter((p) => p.piece !== this.post?.piece);
    const from = others.length ? others : mine;
    let luck = Math.random() * from.reduce((sum, p) => sum + p.taste, 0);
    return from.find((p) => (luck -= p.taste) <= 0) ?? from[0] ?? null;
  }

  /** The place changed: go and see what is new, or keep to the same post if it is still there. */
  settle(posts: readonly Post[], walk: WalkMap, fresh: readonly PieceId[], atOnce: boolean): void {
    const mine = posts.filter((p) => p.who === this.who && !p.when);
    const news = mine.find((p) => fresh.includes(p.piece));
    const same = mine.find((p) => p.piece === this.post?.piece);
    const best = mine.reduce<Post | null>((b, p) => (!b || p.taste > b.taste ? p : b), null);
    this.go(atOnce ? best : news ?? same ?? best, walk, atOnce);
    // A quick look at what is new, and back to work.
    if (news && !atOnce && this.duties.length) this.stay = 7;
  }

  private go(post: Post | null, walk: WalkMap, atOnce = false): void {
    const old = this.post;
    // Already on the way there.
    if (!atOnce && old && post && this.way.length && old.piece === post.piece && old.chore === post.chore && Math.hypot(old.at.x - post.at.x, old.at.z - post.at.z) < 0.05) return;
    this.post = post;
    this.stay = post?.stay ?? 22 + Math.random() * 25;
    if (!post) return;
    const still = !this.way.length && old && old.piece === post.piece && Math.hypot(post.at.x - this.x, post.at.z - this.z) < 0.05;
    if (atOnce || still) {
      ({ x: this.x, y: this.y, z: this.z, turn: this.turn } = post.at);
      this.way = [];
      return;
    }
    const start = old && !this.way.length ? old.access : { x: this.x, z: this.z };
    // Out through the rooms, across the yard and in again.
    const out = old && !this.way.length && old.inside ? [...old.inside].reverse() : [];
    const same = old && !this.way.length && old.inside && post.inside && old.access.x === post.access.x && old.access.z === post.access.z;
    if (same) {
      const [a, b] = [old.inside!, post.inside!];
      let shared = 0;
      while (shared < Math.min(a.length, b.length) && Math.hypot(a[shared]!.x - b[shared]!.x, a[shared]!.z - b[shared]!.z) < 0.01) shared++;
      this.way = [...a.slice(Math.max(0, shared - 1)).reverse(), ...b.slice(shared), post.at];
      return;
    }
    this.way = [...out, ...(walk.path(start, post.access) ?? [post.access]), ...(post.inside ?? []), post.inside ? post.at : { x: post.at.x, z: post.at.z }];
  }

  update(t: number, dt: number, walk: WalkMap, haste: number): void {
    const { post } = this;
    if (!post) return;
    let left = this.pace * dt * haste * this.hurry;
    while (this.way.length && left > 0) {
      const next = this.way[0]!;
      const dx = next.x - this.x;
      const dz = next.z - this.z;
      const far = Math.hypot(dx, dz);
      if (far > 0.05) {
        const want = Math.atan2(dx, dz);
        this.turn += Math.atan2(Math.sin(want - this.turn), Math.cos(want - this.turn)) * Math.min(1, dt * 9);
      }
      if (far <= left) { this.x = next.x; this.z = next.z; left -= far; this.way.shift(); }
      else { this.x += (dx / far) * left; this.z += (dz / far) * left; left = 0; }
    }
    const there = !this.way.length;
    // Steps up to the porch, or down from it, happen near the ends.
    const near = Math.hypot(post.at.x - this.x, post.at.z - this.z);
    const ground = height(this.x, this.z);
    const step = this.way[0]?.y;
    const goalY = step !== undefined ? step : there || (this.way.length === 1 && near < 1.6) ? post.at.y : ground;
    this.y += (goalY - this.y) * Math.min(1, dt * 7);
    if (there) this.turn += Math.atan2(Math.sin(post.at.turn - this.turn), Math.cos(post.at.turn - this.turn)) * Math.min(1, dt * 6);
    const lying = there && post.chore === 'lie';
    const { person } = this;
    person.root.visible = !(there && (post.chore === 'swing' || post.chore === 'away'));
    person.root.position.set(this.x, this.y, this.z);
    person.root.rotation.set(lying ? -Math.PI / 2 : 0, this.turn, 0, 'YXZ');
    if (lying) person.root.position.set(this.x + Math.sin(this.turn) * 0.72, this.y + 0.58, this.z + Math.cos(this.turn) * 0.72);
    person.hold(post.tool);
    // Feet keep up with the ground, but never run like in an old film.
    person.pose(there ? post.chore : 'walk', t + this.offset, { pace: Math.min(3.2, this.pace * haste * this.hurry) });
    if (there && (this.stay -= dt * haste) <= 0) this.go(this.next(), walk);
  }
}

/** The same place at a tree, further round it for each family. */
function around(post: Post, { x, z }: Point, crew: number): Post {
  const a = crew * 2.36;
  const turned = (p: Point): Point => ({ x: x + (p.x - x) * Math.cos(a) + (p.z - z) * Math.sin(a), z: z + (p.z - z) * Math.cos(a) - (p.x - x) * Math.sin(a) });
  const at = turned(post.at);
  return { ...post, access: turned(post.access), at: { ...at, y: height(at.x, at.z), turn: post.at.turn + a } };
}

/** One of each house goes to see what the muleteer brought: whoever has the most time for it. */
function customersOf(homes: readonly Household[], halt: Halt | null): Post[][] {
  if (!halt) return homes.map(() => []);
  return homes.map(({ family }, k) => {
    const who = (['grandmother', 'child', 'mother'] as const).find((w) => family.people.includes(w)) ?? 'mother';
    const side = [0.2, -0.9, 1.3][k % 3]!;
    const out = 2.35 + Math.floor(k / 3) * 0.9;
    const at = { x: halt.x + Math.sin(halt.turn) * out + Math.cos(halt.turn) * side, z: halt.z + Math.cos(halt.turn) * out - Math.sin(halt.turn) * side };
    return [{ who, chore: 'rest', piece: 'troop', access: at, at: { ...at, y: height(at.x, at.z), turn: halt.turn + Math.PI }, taste: 1, tool: null, stay: 60 }];
  });
}
/** Days of the month when someone goes shopping, one house a month. */
const SHOPPING = [11, 18] as const;

/** In front of the counter: the fathers of some houses for the evening talk, or someone with a basket by day. */
function atTheStore(homes: readonly Household[], world: World, year: Year, evening: boolean): Post[][] {
  const store = Object.values(world.pieces).find((p) => p.type === 'store');
  const access = store && year.store && wayIn(world, store);
  if (!store || !access) return homes.map(() => []);
  const pose = poseOf(world, store.id);
  let place = 0;
  return homes.map(({ family, neighbour }, k) => {
    if (neighbour?.trade === 'shopkeeper') {
      // Who keeps the store stays behind the counter while there is talk.
      const [spot] = WORKSHOPS.store.work;
      const at = toWorld(pose, { x: spot.x - grownBy(store) / 2, z: spot.z });
      return evening ? [{ who: 'father', chore: spot.chore, piece: store.id, access, at: { ...at, y: height(at.x, at.z), turn: pose.rotation + spot.turn }, taste: 1, tool: null, stay: 60 }] : [];
    }
    if ((evening ? (k + year.months) % 2 && k : (year.months % homes.length) !== k)) return [];
    const who = evening ? 'father' : 'mother';
    const spot = STORE_FRONT[place++];
    if (!spot || !family.people.includes(who)) return [];
    const at = toWorld(pose, { x: spot.x - grownBy(store) / 2, z: spot.z });
    return [{ who, chore: spot.chore, piece: store.id, access, at: { ...at, y: height(at.x, at.z), turn: pose.rotation + spot.turn }, taste: 1, tool: evening ? null : 'basket', stay: 60 }];
  });
}

/** Days of the month when they are there. */
const MARKET = [5, 22] as const;

/** In the evening a thriving family with a porch has company: a couple from another house. Posts by family. */
function visitsOf(homes: readonly Household[], crews: readonly Crew[], year: Year): Post[][] {
  const calls: Post[][] = homes.map(() => []);
  homes.forEach((host, i) => {
    const { standing } = host.neighbour ?? year;
    const { world } = crews[i]!;
    const porch = Object.values(world.pieces).find((p) => p.type === 'porch');
    const access = porch && wayIn(world, porch);
    if (standing !== 'thriving' || !porch || !access) return;
    // Another house each month, unless that one has company or is already out.
    const k = (i + 1 + (year.months % (homes.length - 1 || 1))) % homes.length;
    if (k === i || calls[k]!.length) return;
    const { rotation } = poseOf(world, porch.id);
    const seat = host.family.people.includes('grandmother') ? undefined : crews[i]!.posts.find((p) => p.piece === porch.id && p.chore === 'sit');
    calls[k] = (['mother', 'father'] as const).map((who, n): Post => {
      if (seat && !n) return { ...seat, who, taste: 1 };
      const side = n ? 0.6 : -0.6;
      const at = { x: access.x + Math.cos(rotation) * side, z: access.z - Math.sin(rotation) * side };
      return { who, chore: 'rest', piece: porch.id, access, at: { ...at, y: height(at.x, at.z), turn: rotation + Math.PI }, taste: 1, tool: null };
    });
  });
  return calls;
}

/** Where the road comes into the largo: new families walk in from there. */
const ARRIVAL: Point = { x: 24, z: 43.3 };

/** One family on the ground: who they are, what they look after and what there is to do with it. */
interface Crew {
  readonly people: Villager[];
  readonly woodpile: THREE.Object3D;
  home: Household;
  world: World;
  posts: Post[];
}

const peopleOf = (name: string, home: Household, order: number): Villager[] => home.family.people.map((who, i) => new Villager(who, name, PACES[who], order * 1.3 + i * 0.7));

/** A dog or a cat of one house. It sleeps, sits, and every now and then goes to see something else. */
class Pet {
  readonly beast: Beast;
  private x: number;
  private z: number;
  private way: Point[] = [];
  private wait = 4 + Math.random() * 30;
  private rests: 'sleep' | 'sit' | 'stand' = 'sleep';

  constructor(readonly house: PieceId, kind: 'dog' | 'cat', coat: number, at: Point) {
    this.beast = new Beast(kind, { coat }, coat);
    ({ x: this.x, z: this.z } = at);
    this.beast.root.rotation.y = Math.random() * 6.28;
  }

  update(t: number, dt: number, walk: WalkMap, spots: readonly Point[], night: boolean): void {
    const { beast } = this;
    const { root } = beast;
    const pace = beast.kind === 'dog' ? 1.1 : 0.7;
    const next = this.way[0];
    if (next) {
      const [dx, dz] = [next.x - this.x, next.z - this.z];
      const far = Math.hypot(dx, dz);
      const step = Math.min(far, pace * dt);
      if (far > 0.05) {
        const want = Math.atan2(dx, dz);
        root.rotation.y += Math.atan2(Math.sin(want - root.rotation.y), Math.cos(want - root.rotation.y)) * Math.min(1, dt * 6);
        this.x += (dx / far) * step;
        this.z += (dz / far) * step;
      }
      if (far <= step + 0.02) this.way.shift();
    } else if ((this.wait -= dt) <= 0) {
      this.wait = 15 + Math.random() * 40;
      this.rests = night ? 'sleep' : (['sleep', 'sit', 'stand', 'sleep'] as const)[Math.floor(Math.random() * 4)]!;
      const to = spots[Math.floor(Math.random() * spots.length)];
      if (to && !night) this.way = walk.path({ x: this.x, z: this.z }, { x: to.x + Math.random() * 0.8, z: to.z + Math.random() * 0.8 }) ?? [];
    }
    root.position.set(this.x, height(this.x, this.z), this.z);
    beast.pose(this.way.length ? 'walk' : this.rests, t, pace);
  }
}

/** What someone is up to, and where. The troop and the woodpile are places too, not pieces. */
export interface Doing { who: Who; chore: Chore | null; piece: PieceId | null; onWay: boolean }

export interface Life {
  /** What each one is up to, for tests. */
  busy(): string[];
  /** What each one of a family is up to; the first family has no name here. */
  doings(name: string): readonly Doing[];
  group: THREE.Group;
  /** The house has no roof now, so no smoke comes out of it. */
  open: boolean;
  /** Tells everyone what the place is like now. */
  settle(world: World, walk: WalkMap, fresh: readonly PieceId[], atOnce: boolean): void;
  /** What the month asks of the family. Cheap to call on every frame. */
  /** `called` is what a gathering asks of each family, in the order of `householdsOf`: it goes before anything else. */
  work(year: Year, farm: Farm, called?: readonly (readonly Post[])[], steam?: ReturnType<typeof chimneys>[number] | null): void;
  /** `haste` is how much faster everyone goes while the year runs. */
  update(time: number, dt: number, haste: number, night: boolean): void;
}

const HENS = 9;
/** In every coop after the first. */
const FEW_HENS = 5;
const MOST_CHIMNEYS = 16;

/** Everyone who lives here: the family, the hens, the dog and the smoke. */
export function createLife(): Life {
  const group = new THREE.Group();
  const herd = new Herd();
  group.add(herd.group);
  const rng = createRng(101);
  const family = [new Villager('mother', FIRST, 1.5, 0), new Villager('father', FIRST, 1.55, 0.4), new Villager('grandmother', FIRST, 0.95, 2), new Villager('child', FIRST, 2.3, 0)];
  for (const villager of family) group.add(villager.group);

  // The swing hangs from the first mango tree.
  const swing = new THREE.Group();
  const ropes = new Builder(rng);
  for (const s of [-0.26, 0.26]) ropes.beam([s, 0.3, 0], [s, -3.25, 0], 0.016, '#d8c79a', 3);
  ropes.box(0.66, 0.05, 0.26, WOOD[2], 0, -3.25, 0);
  swing.add(ropes.mesh());
  const rider = new Person(lookOf(FIRST, 'child'));
  rider.root.position.set(0, -3.57, -0.06);
  swing.add(rider.root);
  group.add(swing);

  // Hens, a rooster and chicks for each coop. After the first one, each coop also has a bird of another kind.
  let hens: Hen[] = [];
  const hatch = (coop: PieceId, i: number, k: number, x: number, z: number): Hen => {
    const other = (['guinea', 'duck', 'turkey'] as const)[(k - 1) % 3];
    const kind = i === 0 ? 'rooster' : k && other && i > 2 ? other : i > 5 ? 'chick' : 'hen';
    const bird = new Bird(kind, i + k * 2, i + k);
    bird.root.rotation.y = rng() * 6.28;
    group.add(bird.root);
    return { bird, coop, x, z, goalX: x, goalZ: z, wait: rng() * 3, phase: rng() * 6 };
  };

  // A dog in the sun near the door, a cat, and those of the neighbours.
  let pets: Pet[] = [];
  const haunts = new Map<PieceId, readonly Point[]>();

  // Smoke: small puffs that grow and shrink away.
  const PUFFS = 9;
  const puffMaterial = new THREE.MeshLambertMaterial({ color: '#fdf6ea', emissive: '#8a7f74', transparent: true, opacity: 0.42, depthWrite: false });
  // Thin at the rim, so a puff reads as smoke and not as a ball.
  puffMaterial.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', 'diffuseColor.a *= pow(clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0.0, 1.0), 1.8);\n#include <opaque_fragment>');
  };
  const smoke = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.3, 3), puffMaterial, PUFFS * MOST_CHIMNEYS);
  smoke.frustumCulled = false;
  smoke.count = 0;
  group.add(smoke);
  const matrix = new THREE.Matrix4();

  // A stump and split logs, in the months when firewood is cut.
  const wood = new Builder(createRng(23));
  wood.post(0.3, 0.42, DARK_WOOD, 0, 0, 0, 9).add(new THREE.CylinderGeometry(0.27, 0.27, 0.02, 9).translate(0, 0.43, 0), WOOD[2]).post(0.1, 0.3, WOOD[0], 0, 0.43, 0, 5);
  for (let i = 0; i < 13; i++) wood.beam([0.55 + (i % 5) * 0.21, 0.1 + Math.floor(i / 5) * 0.19, -0.35], [0.55 + (i % 5) * 0.21, 0.1 + Math.floor(i / 5) * 0.19, 0.3], 0.1, WOOD[i % 3]!, 5);
  for (let i = 0; i < 6; i++) wood.beam([-0.5 + wood.rng() * 0.9, 0.05, 0.45 + wood.rng() * 0.3], [-0.3 + wood.rng() * 0.9, 0.05, 0.6 + wood.rng() * 0.4], 0.05, WOOD[i % 3]!, 4);
  const woodpile = wood.mesh();
  woodpile.visible = false;
  group.add(woodpile);

  let world: World | null = null;
  let walk: WalkMap | null = null;
  const crews = new Map<string, Crew>();
  /** Set when the place or the families change, until everyone knows. */
  let stale: { fresh: readonly PieceId[] } | null = null;
  let roster = '';
  let mouths: ReturnType<typeof chimneys> = [];
  /** Steam from a pot that is only there for a while. */
  let extra: ReturnType<typeof chimneys>[number] | null = null;
  let swingAt: Post['at'] | null = null;
  /** What the family was last told to do, and whether they are to be there already. */
  let told = '';
  let atOnceNext = false;

  /** Somewhere free in front of the coop. */
  const scratch = (coop: PieceId): Point => {
    const pose = poseOf(world!, coop);
    for (let i = 0; i < 12; i++) {
      const a = Math.random() * 6.28;
      const r = Math.sqrt(Math.random()) * 2.8;
      const p = toWorld(pose, { x: Math.cos(a) * r, z: 3.1 + Math.sin(a) * r });
      if (walk!.isFree(p)) return p;
    }
    return toWorld(pose, { x: 0, z: 2.2 });
  };

  /** Tells each family what is theirs now. Crews follow the order of `homes`. */
  const gather = (homes: readonly Household[], fresh: readonly PieceId[]): void => {
    const names = homes.map((h) => h.neighbour?.name ?? '');
    for (const [name, crew] of crews) {
      if (names.includes(name)) continue;
      for (const villager of crew.people) villager.leave();
      crew.woodpile.removeFromParent();
      crews.delete(name);
    }
    homes.forEach((home, k) => {
      const name = names[k]!;
      const own = Object.fromEntries(home.farm.pieces.flatMap(({ id }) => { const piece = world!.pieces[id]; return piece ? [[id, piece]] : []; }));
      const known = crews.get(name);
      // Nothing of theirs changed: they go on as they were, whatever was built elsewhere.
      const same = known && Object.keys(own).length === Object.keys(known.world.pieces).length && Object.entries(own).every(([id, piece]) => known.world.pieces[id] === piece);
      if (same && !atOnceNext) {
        known.home = home;
        return;
      }
      const land: World = { ...world!, pieces: own };
      let posts = postsOf(land);
      if (k) {
        // The common places are for the feasts; the swing belongs to the first family.
        posts = posts.filter((p) => p.chore !== 'swing' && (p.when || !(isFeastPiece(own[p.piece]?.type ?? '') || own[p.piece]?.type === 'bonfire')));
      } else {
        const first = posts.find((p) => p.chore === 'swing');
        swingAt = first?.at ?? null;
        // One swing, one tree.
        posts = posts.filter((p) => p.chore !== 'swing' || p === first);
      }
      // What belongs to everyone has a place for each family: around the fig, or in line at the spout.
      posts = posts.map((p) => (own[p.piece]?.type === 'big-tree' ? around(p, poseOf(land, p.piece), k) : own[p.piece]?.type === 'spout' ? behind(p, k) : p));
      const crew: Crew = known ?? { people: k ? peopleOf(name, home, k) : family, woodpile: k ? woodpile.clone() : woodpile, home, world: land, posts };
      Object.assign(crew, { home, world: land, posts });
      if (!known) {
        group.add(...crew.people.map((v) => v.group), crew.woodpile);
        if (k) crew.people.forEach((v, i) => v.appear({ x: ARRIVAL.x - (i % 2) * 0.9, z: ARRIVAL.z + i * 0.8 }));
        crews.set(name, crew);
      }
      for (const villager of crew.people) villager.settle(posts, walk!, fresh, atOnceNext);
    });
    // The first family leads, and the others keep the order of their arrival.
    const order = names.map((name) => [name, crews.get(name)!] as const);
    crews.clear();
    for (const [name, crew] of order) crews.set(name, crew);
  };

  return {
    group,
    open: false,
    doings: (name) => crews.get(name)?.people.map((v) => v.now) ?? [],
    busy: () => [...crews].flatMap(([name, crew]) => crew.people.map((v) => `${name} ${v.doing}`.trim())),
    settle(nextWorld, nextWalk, fresh, atOnce) {
      world = nextWorld;
      walk = nextWalk;
      herd.settle(world);
      mouths = chimneys(world).slice(0, MOST_CHIMNEYS);
      stale = { fresh: [...(stale?.fresh ?? []), ...fresh] };
      told = '';
      atOnceNext ||= atOnce;

      const coops = Object.values(world.pieces).filter((p) => p.type === 'coop').map((p) => p.id);
      hens = hens.filter((hen) => {
        if (coops.includes(hen.coop)) return true;
        hen.bird.dispose();
        return false;
      });
      for (const [k, coop] of coops.entries()) {
        const flock = hens.filter((hen) => hen.coop === coop);
        for (let i = flock.length; i < (k ? FEW_HENS : HENS); i++) {
          const from = atOnce ? scratch(coop) : toWorld(poseOf(world, coop), { x: -0.7, z: 1.2 });
          const hen = hatch(coop, i, k, from.x, from.z);
          hen.wait = atOnce ? rng() * 4 : 0.5 + i * 0.25;
          hens.push(hen);
        }
        for (const hen of flock) ({ x: hen.goalX, z: hen.goalZ } = scratch(coop));
      }

      const houses = Object.values(world.pieces).filter((p) => p.type === 'house');
      haunts.clear();
      for (const house of houses) {
        const pose = poseOf(world, house.id);
        const door = wayIn(world, house)!;
        const spots = [[4.6, 5.8], [-3, 6], [3, 7.4], [-5, 5], [5.4, 2]].map(([x, z]) => toWorld(pose, { x: x!, z: z! }));
        const free = spots.filter((p) => walk!.isFree(p) && outlineDistance([door, door], p.x, p.z) > 1.4);
        haunts.set(house.id, free.length ? free : [door]);
      }
      pets = pets.filter((pet) => {
        if (haunts.has(pet.house)) return true;
        pet.beast.dispose();
        return false;
      });
      houses.forEach(({ id }, k) => {
        if (pets.some((pet) => pet.house === id)) return;
        // The first house has both; the others, one or the other.
        for (const kind of k ? [k % 2 ? 'cat' as const : 'dog' as const] : ['dog' as const, 'cat' as const]) {
          const spots = haunts.get(id)!;
          const pet = new Pet(id, kind, k, spots[(kind === 'cat' ? 1 : 0) % spots.length]!);
          group.add(pet.beast.root);
          pets.push(pet);
        }
      });
    },
    work(year, farm, called = [], steam = null) {
      extra = steam;
      if (!world || !walk) return;
      const { light, through } = lightAt(year.seconds);
      const market = year.trader !== null && year.days >= MARKET[0] && year.days < MARKET[1];
      const now = `${year.months} ${year.days} ${light} ${light === 'dusk' && through >= 0.5} ${year.feast} ${year.store !== null} ${year.store !== null && year.days >= SHOPPING[0] && year.days < SHOPPING[1]} ${Object.keys(year.fields).length} ${year.shoes.fitting?.family} ${year.shoes.shod.length}`;
      const names = year.families.map((f) => `${f.name}${f.house}`).join();
      if (names !== roster) { roster = names; stale ??= { fresh: [] }; told = ''; }
      if (now === told) return;
      told = now;
      const homes = householdsOf(year, farm);
      if (stale) gather(homes, stale.fresh);
      stale = null;
      const shopping = year.store !== null && light === 'day' && year.days >= SHOPPING[0] && year.days < SHOPPING[1];
      const visits = called.length ? [] : light === 'dusk' && through >= 0.5 && !year.feast ? visitsOf(homes, [...crews.values()], year) : market ? customersOf(homes, haltOf(walk)) : [];
      // The way to the largo is long: whoever goes to the store leaves before supper.
      const outings = !called.length && !year.feast && (light === 'dusk' || shopping) ? atTheStore(homes, world, year, light === 'dusk') : [];
      const calls = homes.map((_, i) => (called[i]?.length ? called[i]! : visits[i]?.length ? visits[i] : outings[i] ?? []));
      const chopping = year.months % 12 >= 7 && year.months % 12 <= 10;
      let k = 0;
      const milked: PieceId[] = [];
      for (const crew of crews.values()) {
        const home = homes[k]!;
        const call = calls[k] ?? [];
        const duties = [...dutiesOf(crew.world, walk, yearFor(year, home), home.farm, crew.posts, world, k).filter((p) => !call.some((c) => c.who === p.who)), ...call];
        for (const p of duties) if (p.chore === 'milk') milked.push(p.piece);
        const standing = home.neighbour ? home.neighbour.standing : year.standing;
        const shod = isShod(year, home.family.name);
        const feast = year.feast !== null && year.feast !== 'folia';
        const asleep = light === 'night' && !feast;
        for (const villager of crew.people) {
          const boots = villager.who === 'father' && !feast;
          villager.wear(standing, asleep || !shod ? 'bare' : boots ? 'boots' : 'shoes', feast);
        }
        for (const villager of crew.people) villager.work(duties, crew.posts, walk, routine(duties, villager.who), atOnceNext);
        const spot = chopping ? choppingSpot(crew.world, walk) : null;
        crew.woodpile.visible = spot !== null;
        if (spot) {
          crew.woodpile.position.set(spot.x, height(spot.x, spot.z), spot.z);
          crew.woodpile.rotation.y = spot.turn;
        }
        k++;
      }
      herd.milk(milked);
      atOnceNext = false;
    },
    update(time, dt, haste, night) {
      if (!world || !walk) return;
      herd.update(time, dt, night);
      for (const crew of crews.values()) for (const villager of crew.people) villager.update(time, dt, walk, haste);
      swing.visible = swingAt !== null;
      if (swingAt) {
        const riding = family.some((v) => v.arrived?.chore === 'swing');
        rider.root.visible = riding;
        if (riding) rider.pose('swing', time);
        swing.position.set(swingAt.x, swingAt.y + 3.75, swingAt.z);
        swing.rotation.set(Math.sin(time * 1.75) * (riding ? 0.42 : 0.05), swingAt.turn, 0, 'YXZ');
      }
      for (const pet of pets) pet.update(time, dt, walk, haunts.get(pet.house) ?? [], night);
      for (const hen of hens) {
        const { root } = hen.bird;
        // They go up to roost at dusk and come out with the sun.
        const pose = world.pieces[hen.coop] ? poseOf(world, hen.coop) : null;
        if (night && pose) ({ x: hen.goalX, z: hen.goalZ } = toWorld(pose, { x: -0.7, z: 1.1 }));
        else if (!root.visible) hen.wait = 0;
        root.visible = !night || Math.hypot(hen.goalX - hen.x, hen.goalZ - hen.z) > 0.12;
        const dx = hen.goalX - hen.x;
        const dz = hen.goalZ - hen.z;
        const far = Math.hypot(dx, dz);
        if (far > 0.08) {
          const step = Math.min(far, dt * (far > 4 ? 2.4 : 0.85));
          hen.x += (dx / far) * step;
          hen.z += (dz / far) * step;
          const want = Math.atan2(dx, dz);
          const turn = Math.atan2(Math.sin(want - root.rotation.y), Math.cos(want - root.rotation.y));
          root.rotation.y += turn * Math.min(1, dt * 7);
        } else {
          hen.wait -= dt;
          if (hen.wait <= 0) {
            hen.wait = 1.5 + Math.random() * 5;
            ({ x: hen.goalX, z: hen.goalZ } = scratch(hen.coop));
          }
        }
        root.position.set(hen.x, height(hen.x, hen.z), hen.z);
        const pecks = Math.sin(time * 0.35 + hen.phase) > -0.2;
        hen.bird.pose(far > 0.08 ? 'walk' : pecks ? 'peck' : 'stand', time, far > 4 ? 2.4 : 0.85);
      }
      const smoking = extra ? [extra, ...mouths].slice(0, MOST_CHIMNEYS) : mouths;
      smoke.count = smoking.length * PUFFS;
      smoking.forEach((c, k) => {
        for (let i = 0; i < PUFFS; i++) {
          const u = (time * 0.11 + i / PUFFS + k * 0.37) % 1;
          const s = this.open && c !== extra && world!.pieces[c.piece]?.type !== 'bonfire' ? 0 : Math.sin(Math.min(1, u * 1.25) * Math.PI) * (0.35 + u * 1.9);
          matrix.makeScale(s, s * 0.85, s);
          matrix.setPosition(c.x + u * u * 2.6 + Math.sin(u * 9 + i) * 0.16, c.y + u * 5.2, c.z - u * 0.9 + Math.cos(u * 7 + i * 2) * 0.14);
          smoke.setMatrixAt(k * PUFFS + i, matrix);
        }
      });
      smoke.instanceMatrix.needsUpdate = true;
    },
  };
}

/** The same key while someone keeps to the same work, even as it moves along the rows. */
const routine = (duties: readonly Post[], who: Who): string => duties.filter((p) => p.who === who).map((p) => `${p.piece} ${p.chore} ${p.when ?? ''}`).join('|');
