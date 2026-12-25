import * as THREE from 'three';
import { Beast } from '@paiol/gente-bichos';
import type { BeastGesture } from '@paiol/gente-bichos';
import type { Voice } from '@paiol/musica';
import { poseOf, sizeOf, toWorld } from '@paiol/sim';
import type { PieceId, PieceType, PlacedPiece, Point, World } from '@paiol/sim';
import { FLOOR, porchSeat } from './buildings';
import { wayIn } from './household';
import { height } from './land';
import { outlineOf, porchDoor } from './looks';
import { outlineDistance } from './wear';
import type { WalkMap } from './walk';

type Kind = 'dog' | 'cat';
type TopOf = (id: PieceId, x: number, z: number) => number | null;
/** A step of a way. `leap` when it is jumped to instead of walked. */
interface Step { readonly x: number; readonly y: number; readonly z: number; readonly leap?: boolean; /** On a roof: which way is up. */ readonly slope?: THREE.Vector3 }
/** Somewhere to lie: the way over the ground ends at `from`, and `up` goes on from there. */
interface Nook { readonly from: Point; readonly up: readonly Step[]; readonly piece: PieceId | null; readonly roof?: boolean; readonly turn?: number }
interface Act { readonly gesture: BeastGesture; left: number }

/** Roofs and seats where a cat goes up to sleep. */
const ROOFS: readonly PieceType[] = ['house', 'room', 'shed', 'coop', 'outdoor-kitchen', 'pigsty'];
const UNDER_TREES: readonly PieceType[] = ['mango-tree', 'big-tree', 'orange-tree'];
/** How far from its house a cat goes to sleep, and how high it jumps, in metres. */
const REACH = 17;
const LEAP = 3.3;
const PACE: Readonly<Record<Kind, number>> = { dog: 1.25, cat: 0.8 };
/** Seconds of sleep. A month has 300. */
const NAP: Readonly<Record<Kind, readonly [number, number]>> = { dog: [35, 70], cat: [45, 85] };
/** Seconds between one time a dog barks and the next, and the least between two dogs. */
const BARKS = { every: [40, 95], apart: 9 } as const;
/** What it says, and when each bark of it starts, in seconds. */
const SAYS: readonly { readonly voice: Voice; readonly at: readonly number[] }[] = [
  { voice: 'latido-1', at: [0.03] },
  { voice: 'latido-2', at: [0.03] },
  { voice: 'latido-3', at: [0.03, 0.53] },
  { voice: 'latido-4', at: [0.03, 0.53, 1.04] },
];
/** How long the body follows one bark. */
const HOP = 0.3;

const between = ([a, b]: readonly [number, number]): number => a + Math.random() * (b - a);
const oneOf = <T>(list: readonly T[]): T | undefined => list[Math.floor(Math.random() * list.length)];
const UP = new THREE.Vector3(0, 1, 0);

/** What the pets may know about the place. */
interface Yard { readonly world: World; readonly walk: WalkMap; readonly topOf: TopOf }

/** The dog or the cat of one house. */
class Pet {
  readonly beast: Beast;
  x = 0;
  z = 0;
  private y = 0;
  private turn = Math.random() * 6.28;
  private way: Step[] = [];
  /** Seconds into a leap, and where it began. */
  private leap: { from: Step; t: number } | null = null;
  private acts: Act[] = [];
  /** Where it is going to or lying; null in the open. */
  private nook: Nook | null = null;
  /** The last places where it slept, so that the next is another. */
  private readonly slept: Point[] = [];
  /** Indoors while it rains. */
  private indoors = false;
  private wet = false;
  private night = false;
  private quiet = between([12, 40]);
  private bark: { readonly at: readonly number[]; t: number } | null = null;
  /** The slope of the roof under it, if any. */
  private stands: THREE.Vector3 | null = null;
  private readonly slope = new THREE.Vector3(0, 1, 0);
  private readonly lean = new THREE.Quaternion();
  private readonly around = new THREE.Quaternion();

  constructor(readonly house: PieceId, readonly kind: Kind, coat: number, readonly say: (pet: Pet) => (typeof SAYS)[number] | null) {
    // A little bigger than a real cat, to be found from afar.
    this.beast = new Beast(kind, { coat, size: kind === 'cat' ? 1.2 : 1 }, coat);
  }

  /** For tests: what it does and where. */
  get doing(): string {
    const what = this.indoors ? 'indoors' : this.leap ? 'leap' : this.way.length ? 'walk' : this.acts[0]?.gesture ?? 'stand';
    return `${this.kind} ${this.house} ${what} ${this.nook?.piece ?? 'ground'} (${this.x.toFixed(1)}, ${this.y.toFixed(1)}, ${this.z.toFixed(1)})`;
  }

  /** Already there and asleep, as when a place opens. */
  begin(yard: Yard): void {
    const at = this.openSpot(yard) ?? wayIn(yard.world, yard.world.pieces[this.house]!)!;
    Object.assign(this, { x: at.x, z: at.z, y: height(at.x, at.z), way: [], leap: null, nook: null, stands: null, indoors: false, wet: false });
    this.acts = [{ gesture: 'sleep', left: between([8, 30]) }];
  }

  /** The player changed the place: whoever lost what it lay on comes down, and nobody stays inside a new wall. */
  settle(yard: Yard): void {
    const { nook } = this;
    if (this.indoors) {
      const { x, z } = wayIn(yard.world, yard.world.pieces[this.house]!)!;
      Object.assign(this, { x, z, y: height(x, z) });
      return;
    }
    // On the ground, the way there was made for the place as it was.
    if (this.way.length && !this.high) { this.drop(); return; }
    if (nook?.piece) {
      const piece = yard.world.pieces[nook.piece];
      const last = nook.up.at(-1)!;
      const top = piece && nook.roof ? yard.topOf(nook.piece, last.x, last.z) : null;
      const same = nook.roof ? top !== null && Math.abs(top - last.y) < 0.15 : piece !== undefined && this.samePlace(yard, nook);
      if (same) return;
      this.drop();
    } else if (this.way.length || !yard.walk.isFree(this)) this.drop();
  }

  private samePlace(yard: Yard, nook: Nook): boolean {
    const now = yard.world.pieces[nook.piece!]!.type === 'bench' ? this.onBench(yard, yard.world.pieces[nook.piece!]!) : this.onPorch(yard, yard.world.pieces[nook.piece!]!);
    const [a, b] = [now?.up.at(-1), nook.up.at(-1)];
    return !!a && !!b && Math.hypot(a.x - b.x, a.z - b.z) < 0.05;
  }

  /** Lets go of everything and thinks again, from the ground. */
  private drop(): void {
    const under: Point = this.nook?.up.length ? this.nook.from : this.way.find((p) => p.y < height(p.x, p.z) + 0.05) ?? this;
    const high = this.high;
    this.leap = null;
    this.nook = null;
    this.acts = [];
    this.way = high ? [{ x: under.x, y: height(under.x, under.z), z: under.z, leap: true }] : [];
  }

  /** Free ground around the house, wide enough to lie on. */
  private openSpot({ world, walk }: Yard): Point | null {
    const pose = poseOf(world, this.house);
    const door = wayIn(world, world.pieces[this.house]!)!;
    const far = this.kind === 'dog' ? 11 : 9;
    for (let i = 0; i < 24; i++) {
      const [a, r] = [Math.random() * 6.28, 4 + Math.random() * far];
      // More often in front of the house, where it is seen.
      const p = toWorld(pose, { x: Math.sin(a) * r, z: Math.abs(Math.cos(a)) * r * (Math.random() < 0.8 ? 1 : -1) });
      if (roomy(walk, p) && outlineDistance([door, door], p.x, p.z) > 1.4 && this.isNew(p)) return p;
    }
    return null;
  }

  private isNew(p: Point): boolean { return this.slept.every((s) => Math.hypot(s.x - p.x, s.z - p.z) > 2); }

  /** In the shade, by the trunk. */
  private underTree({ world, walk }: Yard, piece: PlacedPiece): Nook | null {
    const { x, z } = poseOf(world, piece.id);
    for (let i = 0; i < 8; i++) {
      const a = Math.random() * 6.28;
      const r = (piece.type === 'big-tree' ? 2.1 : 0.9) + Math.random() * 0.5;
      const p = { x: x + Math.sin(a) * r, z: z + Math.cos(a) * r };
      if (roomy(walk, p)) return { from: p, up: [], piece: null };
    }
    return null;
  }

  private onBench({ world, walk, topOf }: Yard, piece: PlacedPiece): Nook | null {
    const pose = poseOf(world, piece.id);
    const p = toWorld(pose, { x: 0.55, z: 0 });
    const from = toWorld(pose, { x: 0.55, z: 0.85 });
    const y = topOf(piece.id, p.x, p.z);
    return y === null || y - height(p.x, p.z) > 0.9 || !walk.isFree(from) ? null : { from, up: [{ ...p, y, leap: true }], piece: piece.id, turn: pose.rotation + Math.PI / 2 };
  }

  /** The cat on the bench of the porch, beside whoever sits there; the dog on the boards. */
  private onPorch({ world }: Yard, piece: PlacedPiece): Nook | null {
    const from = wayIn(world, piece);
    if (!from) return null;
    const pose = poseOf(world, piece.id);
    const { width } = sizeOf(piece);
    const door = porchDoor(world, piece);
    const floor = height(pose.x, pose.z) + FLOOR + 0.01;
    const step = { ...toWorld(pose, { x: door, z: 0.55 }), y: floor, leap: true };
    const left = door - 0.7 + width / 2 > 1.2;
    if (this.kind === 'cat' && left) {
      const x = porchSeat(width);
      const z = -sizeOf(piece).depth / 2 + 0.36;
      return { from, up: [step, { ...toWorld(pose, { x: x + 0.5, z: 0.25 }), y: floor }, { ...toWorld(pose, { x: x + 0.52, z }), y: floor + 0.5, leap: true }], piece: piece.id, turn: pose.rotation + Math.PI / 2 };
    }
    const x = left ? Math.max(-width / 2 + 0.6, door - 1.5) : Math.min(width / 2 - 0.6, door + 1.5);
    return { from, up: [step, { ...toWorld(pose, { x, z: 0.4 }), y: floor }], piece: piece.id, turn: pose.rotation + Math.PI / 2 };
  }

  /** A flat enough stretch of a roof, reached by a leap to its lowest edge. */
  private onRoof({ world, walk, topOf }: Yard, piece: PlacedPiece): Nook | null {
    const pose = poseOf(world, piece.id);
    const corners = outlineOf(piece);
    const [hx, hz] = [Math.max(...corners.map((c) => Math.abs(c.x))), Math.max(...corners.map((c) => Math.abs(c.z)))];
    const top = (x: number, z: number): Step | null => { const p = toWorld(pose, { x, z }); const y = topOf(piece.id, p.x, p.z); return y === null ? null : { ...p, y: y + 0.01 }; };
    for (let i = 0; i < 3; i++) {
      // Nearer to the front than to the back, for the view is from there.
      const [x, z] = [(Math.random() * 1.5 - 0.75) * hx, (Math.random() * 1.3 - 0.4) * hz];
      const bed = top(x, z);
      if (!bed || !this.isNew(bed)) continue;
      const about = [[0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]].map(([dx, dz]) => top(x + dx!, z + dz!));
      // Not on a chimney, nor over the ridge.
      if (about.some((p) => p === null || Math.abs(p.y - bed.y) > 0.28)) continue;
      const sides = [{ x: 0, z: 1, far: hz - z }, { x: 1, z: 0, far: hx - x }, { x: -1, z: 0, far: hx + x }, { x: 0, z: -1, far: hz + z }];
      for (const side of sides) {
        // Each point of a roof takes a while to measure, so what is plain to see goes first.
        const out = toWorld({ ...pose, x: 0, z: 0 }, side);
        if (!walk.isFree({ x: bed.x + out.x * (side.far + 1.5), z: bed.z + out.z * (side.far + 1.5) })) continue;
        const brim = top(x + side.x * (side.far - 0.1), z + side.z * (side.far - 0.1));
        if (!brim || brim.y - height(brim.x, brim.z) > LEAP + 0.9) continue;
        const line: Step[] = [bed];
        for (let d = 0.6; d < side.far + 1.6; d += 0.6) {
          const p = top(x + side.x * d, z + side.z * d);
          if (!p || Math.abs(p.y - line.at(-1)!.y) > 0.7) break;
          line.push(p);
        }
        const edge = line.at(-1)!;
        const from = { x: edge.x + out.x * 1.3, z: edge.z + out.z * 1.3 };
        if (line.length < 2 || edge.y - height(from.x, from.z) > LEAP || !walk.isFree(from)) continue;
        const up = line.reverse().map((p, k, all): Step => {
          const [a, b] = k ? [all[k - 1]!, p] : [p, all[1]!];
          const rise = (b.y - a.y) / 0.6;
          return { ...p, leap: !k, slope: new THREE.Vector3(rise * out.x, 1, rise * out.z).normalize() };
        });
        return { from, up, piece: piece.id, roof: true };
      }
    }
    return null;
  }

  /** Somewhere else to sleep. */
  private find(yard: Yard): Nook | null {
    const { world } = yard;
    const home = poseOf(world, this.house);
    const near = Object.values(world.pieces).filter((p) => { const { x, z } = poseOf(world, p.id); return Math.hypot(x - home.x, z - home.z) < REACH; });
    const open = (): Nook | null => { const from = this.openSpot(yard); return from && { from, up: [], piece: null }; };
    const shade = (): Nook | null => { const tree = oneOf(near.filter((p) => UNDER_TREES.includes(p.type))); return tree ? this.underTree(yard, tree) : null; };
    const porch = (): Nook | null => { const p = oneOf(near.filter((o) => o.type === 'porch' && o.spot.on === 'wall' && o.spot.host === this.house)); return p ? this.onPorch(yard, p) : null; };
    const roof = (): Nook | null => { const p = oneOf(near.filter((o) => ROOFS.includes(o.type))); return p ? this.onRoof(yard, p) : null; };
    const bench = (): Nook | null => { const p = oneOf(near.filter((o) => o.type === 'bench')); return p ? this.onBench(yard, p) : null; };
    const ways = this.kind === 'cat' ? [roof, roof, roof, bench, porch, shade, open] : [open, open, shade, porch];
    for (let i = 0; i < 7; i++) {
      const nook = oneOf(ways)!();
      const bed = nook && (nook.up.at(-1) ?? nook.from);
      if (nook && bed && this.isNew(bed)) return nook;
    }
    return open();
  }

  /** Sets off. False when there is no way. */
  private goTo(nook: Nook, { walk }: Yard, acts: Act[]): boolean {
    const down = this.wayDown();
    const start: Point = down.at(-1) ?? this;
    const path = walk.path({ x: start.x, z: start.z }, nook.from);
    if (!path) return false;
    this.way = [...down, ...path.map((p) => ({ ...p, y: height(p.x, p.z) })), ...nook.up];
    this.nook = nook;
    this.acts = acts;
    return true;
  }

  /** From where it lies back to the ground, the way it came. */
  private wayDown(): Step[] {
    const { nook } = this;
    if (!nook?.up.length) return [];
    const up = nook.up;
    const back: Step[] = [];
    for (let i = up.length - 1; i > 0; i--) back.push({ ...up[i - 1]!, leap: up[i]!.leap });
    return [...back, { ...nook.from, y: height(nook.from.x, nook.from.z), leap: up[0]!.leap }];
  }

  /** What comes after the last thing it did. */
  private next(yard: Yard): void {
    const { kind, night, wet } = this;
    if (wet) { this.shelter(yard); return; }
    if (night) {
      // The dog keeps the door, and the cat goes for one walk before the long sleep.
      const door = wayIn(yard.world, yard.world.pieces[this.house]!)!;
      const beside = kind === 'dog' ? [1.6, -1.6, 2.2, -2.2].map((side) => { const { rotation } = poseOf(yard.world, this.house); return { x: door.x + Math.cos(rotation) * side, z: door.z - Math.sin(rotation) * side }; }).find((p) => yard.walk.isFree(p)) : undefined;
      const nook = beside ? { from: beside, up: [], piece: null } : this.find(yard);
      this.asleep = true;
      if (nook && this.goTo(nook, yard, [{ gesture: 'sit', left: 4 }, { gesture: 'sleep', left: 1e4 }])) return;
      this.acts = [{ gesture: 'sleep', left: 1e4 }];
      return;
    }
    const sleeps = this.awake <= 0;
    if (sleeps) {
      const nook = this.find(yard);
      if (nook && this.goTo(nook, yard, [{ gesture: kind === 'cat' ? 'sit' : 'stand', left: 2 + Math.random() * 3 }, { gesture: 'sleep', left: between(NAP[kind]) }, { gesture: 'stretch', left: 2.4 }])) {
        const { x, z } = nook.up.at(-1) ?? nook.from;
        this.slept.push({ x, z });
        if (this.slept.length > 4) this.slept.shift();
        this.awake = kind === 'dog' ? 2 + Math.floor(Math.random() * 3) : 1 + Math.floor(Math.random() * 2);
        return;
      }
    }
    this.awake--;
    const spot = this.openSpot(yard);
    const rest: Act = { gesture: Math.random() < 0.6 ? 'sit' : 'stand', left: 5 + Math.random() * 9 };
    if (!spot || !this.goTo({ from: spot, up: [], piece: null }, yard, [rest])) this.acts = [rest];
  }
  /** Walks still to take before the next nap. */
  private awake = 1;
  private asleep = false;

  /** Out of the rain: on the porch, or in at the door. */
  private shelter(yard: Yard): void {
    const { world } = yard;
    const porch = Object.values(world.pieces).find((p) => p.type === 'porch' && p.spot.on === 'wall' && p.spot.host === this.house);
    const nook = porch ? this.onPorch(yard, porch) : { from: wayIn(world, world.pieces[this.house]!)!, up: [], piece: null };
    const stay: Act[] = [{ gesture: 'sit', left: 5 }, { gesture: 'sleep', left: 1e4 }];
    if (nook && this.goTo(nook, yard, porch ? stay : [])) { this.enters = !porch; return; }
    this.acts = [{ gesture: 'lie', left: 20 }];
  }
  private enters = false;

  update(t: number, dt: number, yard: Yard, night: boolean, wet: boolean, open: boolean): void {
    const { beast, kind } = this;
    if (wet !== this.wet || night !== this.night) {
      const woken = this.asleep || this.wet || wet;
      Object.assign(this, { wet, night });
      this.asleep = false;
      this.enters = false;
      if (this.indoors) this.indoors = false;
      // It finishes a leap or a nap of the day first, but rain and the morning get everyone up.
      if (!this.leap && (woken || (night && kind === 'dog'))) { this.acts = woken && !wet ? [{ gesture: 'stretch', left: 2.4 }] : []; if (!this.high) { this.way = []; this.nook = null; } }
    }
    let pace = PACE[kind] * (this.wet ? 1.8 : 1);
    if (this.leap) this.fly(dt);
    else if (this.way.length) this.go(dt, pace);
    else if (this.enters) this.indoors = true;
    else {
      const act = this.acts[0];
      if (!act || (act.left -= dt) <= 0) {
        this.acts.shift();
        if (!this.acts.length) this.next(yard);
      }
      if (this.nook?.turn !== undefined) this.face(this.nook.turn, dt * 4);
    }
    this.speak(dt);
    const { root } = beast;
    // With the roof off, there is nothing under it.
    root.visible = !this.indoors && !(open && this.stands);
    if (!root.visible) return;
    root.position.set(this.x, this.y, this.z);
    this.tilt(dt);
    const gesture = this.leap ? 'leap' : this.way.length ? 'walk' : this.acts[0]?.gesture ?? 'stand';
    if (this.leap) pace = 0;
    beast.pose(gesture, t, pace);
  }

  /** Off the ground, so the way cannot be cut short. */
  private get high(): boolean { return this.y > height(this.x, this.z) + 0.1; }

  private face(want: number, k: number): void {
    this.turn += Math.atan2(Math.sin(want - this.turn), Math.cos(want - this.turn)) * Math.min(1, k);
  }

  private go(dt: number, pace: number): void {
    let left = pace * dt;
    while (this.way.length && left > 0) {
      const next = this.way[0]!;
      if (next.leap) { this.leap = { from: { x: this.x, y: this.y, z: this.z }, t: 0 }; return; }
      const [dx, dy, dz] = [next.x - this.x, next.y - this.y, next.z - this.z];
      const flat = Math.hypot(dx, dz);
      const far = Math.hypot(flat, this.high ? dy : 0);
      if (flat > 0.02) this.face(Math.atan2(dx, dz), dt * 7);
      if (far <= left) {
        ({ x: this.x, y: this.y, z: this.z } = next);
        left -= far;
        this.stands = next.slope ?? null;
        this.way.shift();
        continue;
      }
      const k = left / far;
      const high = this.high;
      this.x += dx * k;
      this.z += dz * k;
      // Over boards and roofs it follows the way, and on the ground, the ground.
      this.y = high ? this.y + dy * k : height(this.x, this.z);
      left = 0;
    }
  }

  private fly(dt: number): void {
    const leap = this.leap!;
    const to = this.way[0]!;
    const { from } = leap;
    const long = Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z);
    const lasts = 0.32 + 0.13 * long;
    // It looks up before it goes.
    this.face(Math.atan2(to.x - from.x, to.z - from.z), dt * 12);
    leap.t += dt;
    const u = Math.min(1, Math.max(0, (leap.t - 0.25) / lasts));
    this.x = from.x + (to.x - from.x) * u;
    this.z = from.z + (to.z - from.z) * u;
    this.y = from.y + (to.y - from.y) * u + Math.sin(Math.PI * u) * (0.12 + long * 0.14);
    if (u < 1) return;
    this.leap = null;
    this.stands = to.slope ?? null;
    this.way.shift();
  }

  /** On a roof the body follows the slope. */
  private tilt(dt: number): void {
    const { slope } = this;
    slope.lerp(this.leap ? UP : this.stands ?? UP, Math.min(1, dt * 8)).normalize();
    this.lean.setFromUnitVectors(UP, slope);
    this.beast.root.quaternion.copy(this.lean).multiply(this.around.setFromAxisAngle(UP, this.turn));
  }

  /** A few barks now and then, awake and on its feet. */
  private speak(dt: number): void {
    if (this.kind !== 'dog') return;
    const { bark, beast } = this;
    if (bark) {
      bark.t += dt;
      beast.voice = bark.at.reduce((most, at) => { const u = (bark.t - at) / HOP; return u > 0 && u < 1 ? Math.max(most, Math.sin(Math.PI * Math.sqrt(u))) : most; }, 0);
      if (bark.t > bark.at.at(-1)! + HOP) { this.bark = null; beast.voice = 0; }
      return;
    }
    this.quiet -= dt;
    const act = this.acts[0];
    if (this.quiet > 0 || this.indoors || this.leap || this.way.length || (act?.gesture !== 'sit' && act?.gesture !== 'stand')) return;
    const said = this.say(this);
    if (!said) return;
    this.bark = { at: said.at, t: 0 };
    // Sometimes it goes on after a breath.
    this.quiet = Math.random() < 0.3 ? 2.5 + Math.random() * 2 : between(BARKS.every);
    act.left = Math.max(act.left, 4.5);
  }

  dispose(): void { this.beast.dispose(); }
}

/** Free ground with room around it for a body. */
const roomy = (walk: WalkMap, { x, z }: Point): boolean => [[0, 0], [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]].every(([a, b]) => walk.isFree({ x: x + a!, z: z + b! }));

/** The dogs and cats of the houses. They change nothing in the place and are not saved. */
export class Pets {
  readonly group = new THREE.Group();
  /** Who barks, and where from. */
  onSing: (voice: Voice, volume: number, at: THREE.Vector3) => void = () => {};
  private pets: Pet[] = [];
  private yard: Yard | null = null;
  /** Seconds until another dog may bark. */
  private hush = 0;
  private lastSaid: Voice | null = null;

  constructor(private readonly topOf: TopOf) {}

  /** What each one is up to, for tests. */
  get doings(): string[] { return this.pets.map((p) => p.doing); }

  /** `swapped` when it is another place. */
  settle(world: World, walk: WalkMap, swapped: boolean): void {
    const yard = (this.yard = { world, walk, topOf: this.topOf });
    const houses = Object.values(world.pieces).filter((p) => p.type === 'house').map((p) => p.id);
    this.pets = this.pets.filter((pet) => {
      if (houses.includes(pet.house)) return true;
      pet.dispose();
      return false;
    });
    for (const pet of this.pets) if (swapped) pet.begin(yard); else pet.settle(yard);
    houses.forEach((id, k) => {
      if (this.pets.some((pet) => pet.house === id)) return;
      // The first house has both; the others, one or the other.
      for (const kind of k ? [k % 2 ? 'cat' as const : 'dog' as const] : ['dog' as const, 'cat' as const]) {
        const pet = new Pet(id, kind, k, this.say);
        pet.begin(yard);
        this.group.add(pet.beast.root);
        this.pets.push(pet);
      }
    });
  }

  private readonly say = (pet: Pet): (typeof SAYS)[number] | null => {
    if (this.hush > 0) return null;
    this.hush = BARKS.apart;
    const said = oneOf(SAYS.filter((s) => s.voice !== this.lastSaid))!;
    this.lastSaid = said.voice;
    this.onSing(said.voice, 0.42 + Math.random() * 0.13, pet.beast.root.position);
    return said;
  };

  /** `open` while a house has its roof off. */
  update(time: number, dt: number, night: boolean, wet: boolean, open: boolean): void {
    if (!this.yard) return;
    this.hush -= dt;
    for (const pet of this.pets) pet.update(time, dt, this.yard, night, wet, open);
  }
}
