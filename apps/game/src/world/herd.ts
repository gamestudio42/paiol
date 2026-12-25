import * as THREE from 'three';
import { poseOf, toWorld } from '@paiol/sim';
import type { PieceId, PlacedPiece, Point, World } from '@paiol/sim';
import { Beast, Flock, OxTeam } from '@paiol/gente-bichos';
import { createRng } from '../core/random';
import { Builder } from './builder';
import { height } from './land';
import { milkingSpot } from './household';
import { outlineOf } from './looks';
import { DARK_WOOD, WOOD } from './palette';
import { outlineDistance } from './wear';

interface Animal { beast: Beast; root: THREE.Group; home: PieceId; x: number; z: number; goal: Point; wait: number; pace: number; phase: number; margin: number; milks: boolean }

/** Every cart has its oxen, up to here. */
const MOST_TEAMS = 3;
/** Where the bed of the cart ends, in the space of its piece. */
const CART_FRONT = 0.2;

const areaOf = (outline: readonly Point[]): number => Math.abs(outline.reduce((sum, a, i) => {
  const b = outline[(i + 1) % outline.length]!;
  return sum + a.x * b.z - b.x * a.z;
}, 0)) / 2;

/** Three legs, low enough for the hands to reach the udder. */
function stoolModel(): THREE.Object3D {
  const b = new Builder(createRng(31));
  b.add(new THREE.CylinderGeometry(0.17, 0.16, 0.05, 9).translate(0, 0.31, 0), WOOD[2]);
  for (let i = 0; i < 3; i++) b.beam([Math.cos(i * 2.1) * 0.09, 0.29, Math.sin(i * 2.1) * 0.09], [Math.cos(i * 2.1) * 0.16, 0, Math.sin(i * 2.1) * 0.16], 0.02, DARK_WOOD, 5);
  return b.mesh();
}

/** Cows in the pastures, pigs in the sties, oxen at their cart and doves around their house. */
export class Herd {
  readonly group = new THREE.Group();
  private animals: Animal[] = [];
  private world: World | null = null;
  private readonly flock = new Flock();
  private readonly teams = new Map<PieceId, OxTeam>();
  /** Pastures where someone is milking, with the place of the cow and its stool. */
  private milking = new Map<PieceId, { cow: Point & { turn: number }; stool: THREE.Object3D }>();

  constructor() {
    this.group.add(this.flock.group);
  }

  /** The first cow of each of these pastures comes to the gate and waits there. */
  milk(pastures: readonly PieceId[]): void {
    const known = this.milking;
    if (known.size === pastures.length && pastures.every((id) => known.has(id))) return;
    for (const { stool } of known.values()) stool.removeFromParent();
    this.milking = new Map(pastures.flatMap((id) => {
      const piece = this.world?.pieces[id];
      if (!piece) return [];
      const { cow, stool: at } = milkingSpot(this.world!, piece);
      const stool = stoolModel();
      stool.position.set(at.x, at.y, at.z);
      this.group.add(stool);
      return [[id, { cow, stool }] as const];
    }));
  }

  private born(home: PieceId, beast: Beast, pace: number, margin: number, at: Point): Animal {
    const { root } = beast;
    root.rotation.y = Math.random() * 6.28;
    this.group.add(root);
    return { beast, root, home, x: at.x, z: at.z, goal: at, wait: Math.random() * 6, pace, phase: Math.random() * 6, margin, milks: false };
  }

  /** A free place inside the pen, in world space. */
  private inside(piece: PlacedPiece, margin: number, from?: Point): Point {
    const pose = poseOf(this.world!, piece.id);
    const outline = outlineOf(piece);
    const xs = outline.map((p) => p.x);
    const zs = outline.map((p) => p.z);
    let best: Point = { x: 0, z: 0 };
    let depth = 1e9;
    for (let i = 0; i < 26; i++) {
      const p = { x: Math.min(...xs) + Math.random() * (Math.max(...xs) - Math.min(...xs)), z: Math.min(...zs) + Math.random() * (Math.max(...zs) - Math.min(...zs)) };
      const d = outlineDistance(outline, p.x, p.z);
      if (d < depth) { depth = d; best = p; }
      if (d > -margin) continue;
      const place = toWorld(pose, p);
      if (!from) return place;
      // In a pen with corners, do not cut across the outside.
      const local = { x: (place.x + from.x) / 2, z: (place.z + from.z) / 2 };
      const world = outline.map((o) => toWorld(pose, o));
      if (outlineDistance(world, local.x, local.z) < -margin * 0.8) return place;
    }
    return from ?? toWorld(pose, best);
  }

  settle(world: World): void {
    this.world = world;
    const milked = [...this.milking.keys()];
    this.milk([]);
    this.milk(milked);
    const pens = Object.values(world.pieces).filter((p) => p.type === 'pasture' || p.type === 'pigsty');
    this.animals = this.animals.filter((a) => {
      if (world.pieces[a.home]) return true;
      a.beast.dispose();
      return false;
    });
    const carts = Object.values(world.pieces).filter((p) => p.type === 'cart').slice(0, MOST_TEAMS);
    const hasCart = carts.length > 0;
    for (const [id, team] of this.teams) {
      if (carts.some((c) => c.id === id)) continue;
      team.dispose();
      this.teams.delete(id);
    }
    carts.forEach(({ id }, i) => {
      let team = this.teams.get(id);
      if (!team) {
        this.teams.set(id, (team = new OxTeam([i * 2, i * 2 + 1])));
        this.group.add(team.root);
      }
      const pose = poseOf(world, id);
      const at = toWorld(pose, { x: 0, z: CART_FRONT - OxTeam.HITCH.z });
      team.root.position.set(at.x, height(pose.x, pose.z), at.z);
      team.root.rotation.y = pose.rotation;
    });
    for (const pen of pens) {
      const here = this.animals.filter((a) => a.home === pen.id);
      const cows = pen.type === 'pasture';
      const wanted = cows ? Math.min(6, Math.max(1, Math.round(areaOf(outlineOf(pen)) / 24))) : 3;
      const margin = cows ? 1.1 : 0.65;
      for (let i = here.length; i < wanted; i++) {
        // The last one is always a young one.
        const young = i === wanted - 1 && wanted > 1;
        const n = i + Number(pen.id.slice(1));
        // In a big pasture there is room for a horse, and where there is an ox cart, for the pair that pulls it.
        const kind = !cows ? 'pig' : hasCart && i < 2 && wanted > 3 ? 'ox' : wanted > 4 && i === wanted - 2 ? 'horse' : 'cow';
        const milks = kind === 'cow' && !young && !here.some((a) => a.milks) && !this.animals.some((a) => a.home === pen.id && a.milks);
        this.animals.push(Object.assign(this.born(pen.id, new Beast(kind, { coat: kind === 'pig' ? i + Number(pen.id.slice(1)) : n, young }, n), cows ? 0.5 : 0.6, margin, this.inside(pen, margin)), { milks }));
      }
      for (const a of here.slice(wanted)) { a.beast.dispose(); this.animals.splice(this.animals.indexOf(a), 1); }
      const pose = poseOf(world, pen.id);
      const outline = outlineOf(pen).map((p) => toWorld(pose, p));
      for (const a of here) {
        if (outlineDistance(outline, a.x, a.z) < -0.3) continue;
        ({ x: a.x, z: a.z } = this.inside(pen, margin)); // The pen moved: they go with it.
        a.goal = { x: a.x, z: a.z };
      }
    }
    this.flock.settle(Object.values(world.pieces).filter((p) => p.type === 'dovecote').map((p) => {
      const { x, z, rotation } = poseOf(world, p.id);
      return { x, y: height(x, z), z, turn: rotation };
    }), height);
  }

  update(time: number, dt: number, night: boolean): void {
    const { world } = this;
    if (!world) return;
    for (const a of this.animals) {
      // By day the oxen of the pasture are at the cart.
      a.root.visible = night || a.beast.kind !== 'ox' || this.teams.size === 0;
      const called = a.milks ? this.milking.get(a.home)?.cow : undefined;
      if (called) { a.goal = called; a.wait = 2; }
      const pace = called ? 1.15 : a.pace;
      const dx = a.goal.x - a.x;
      const dz = a.goal.z - a.z;
      const far = Math.hypot(dx, dz);
      const walking = far > 0.1;
      if (walking) {
        const want = Math.atan2(dx, dz);
        const off = Math.atan2(Math.sin(want - a.root.rotation.y), Math.cos(want - a.root.rotation.y));
        a.root.rotation.y += off * Math.min(1, dt * 2.6);
        const step = Math.min(far, dt * pace) * Math.max(0, Math.cos(off));
        a.x += (dx / far) * step;
        a.z += (dz / far) * step;
      } else if (called) {
        const off = called.turn - a.root.rotation.y;
        a.root.rotation.y += Math.atan2(Math.sin(off), Math.cos(off)) * Math.min(1, dt * 1.6);
      } else {
        if ((a.wait -= dt) <= 0) {
          a.wait = 5 + Math.random() * 11;
          a.goal = this.inside(world.pieces[a.home]!, a.margin, a);
        }
      }
      a.root.position.set(a.x, height(a.x, a.z), a.z);
      // They eat most of the time, and lie down to chew or to sleep in the sun.
      const rests = Math.sin(time * 0.05 + a.phase * 2) > 0.6;
      a.beast.pose(walking ? 'walk' : called ? 'stand' : rests && a.wait > 2 ? (a.beast.kind === 'pig' ? 'sleep' : a.beast.kind === 'horse' ? 'stand' : 'lie') : 'graze', time, pace);
    }
    for (const team of this.teams.values()) {
      team.yoked = !night;
      team.pose(false, time);
    }
    this.flock.update(time, night);
  }
}
