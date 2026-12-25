import * as THREE from 'three';
import { changesBetween, groupOf, hasInside, poseOf, toWorld } from '@paiol/sim';
import type { PieceId, PlacedPiece, Point, Pose, World } from '@paiol/sim';
import { monthOf, SECONDS_PER_MONTH } from '@paiol/ano';
import type { Year } from '@paiol/ano';
import { moveFood } from '@paiol/pecas-comida';
import { moveFeast } from '@paiol/pecas-festa';
import { isNewPiece, moveNewPiece } from '@paiol/pecas-novas';
import { AT_ITS_BEST, hasWindows, isFeastPiece, isFoodPiece } from '../year/stores';
import type { Dish, Stores, StoresOf, Treat } from '../year/stores';
import { FieldView, growingOf } from './crops';
import { tendGarden } from './garden';
import { Dust } from './dust';
import { height } from './land';
import { HomeView } from './interior';
import { lookOf, outlineOf } from './looks';
import type { Look } from './looks';

const FALL = 0.3;
const SETTLE = 0.26;
const GLIDE = 0.28;
const LEAVE = 0.2;

/** Red clay over everything that does not fit. */
export const refused = new THREE.MeshLambertMaterial({ color: '#d8503a', emissive: '#5a1408', transparent: true, opacity: 0.72 });

/** One piece on screen: `root` stands on the ground and `body` moves inside it. */
export class PieceView {
  readonly root = new THREE.Group();
  readonly body = new THREE.Group();
  private key = '';
  private wrong = false;

  constructor(private readonly looks: LookCache) {
    this.root.add(this.body);
  }

  stand(pose: Pose): void {
    this.root.position.set(pose.x, height(pose.x, pose.z), pose.z);
    this.root.rotation.y = pose.rotation;
  }

  /** Returns true when the shape changed. */
  wear(look: Look): boolean {
    if (look.key === this.key) return false;
    this.key = look.key;
    this.body.clear();
    this.body.add(...this.looks.get(look));
    this.paint();
    return true;
  }

  setWrong(wrong: boolean): void {
    if (wrong === this.wrong) return;
    this.wrong = wrong;
    this.paint();
  }

  private paint(): void {
    for (const child of this.body.children) {
      const mesh = child as THREE.Mesh;
      const own = (mesh.userData.own ??= mesh.material) as THREE.Material;
      mesh.material = this.wrong ? refused : own;
    }
  }
}

/** Shapes already built, so trying pieces out stays quick. */
export class LookCache {
  private readonly made = new Map<string, THREE.Object3D[]>();

  get(look: Look): THREE.Object3D[] {
    let parts = this.made.get(look.key);
    if (parts) this.made.delete(look.key); // Back to the end of the line.
    else parts = look.build();
    this.made.set(look.key, parts);
    for (const [key, old] of this.made) {
      if (this.made.size <= 160) break;
      this.made.delete(key);
      // Disposing only frees the copy in the graphics card; a piece still using it uploads it again.
      for (const part of old) (part as THREE.Mesh).geometry.dispose();
    }
    return parts.map((part) => part.clone());
  }
}

const down = new THREE.Raycaster();
const DOWN = new THREE.Vector3(0, -1, 0);
const DOWN_FROM = new THREE.Vector3();

interface Shown {
  view: PieceView;
  piece: PlacedPiece;
  pose: Pose;
  /** Seconds into the current movement, or null at rest. */
  fall: number | null;
  landed: boolean;
  glide: { from: Pose; age: number } | null;
}

const turnTo = (a: number, b: number, t: number): number => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;

/** Everything the player built, following the world that the rules keep. */
export class Property {
  readonly group = new THREE.Group();
  readonly looks = new LookCache();
  private readonly shown = new Map<PieceId, Shown>();
  private readonly leaving: { view: PieceView; age: number }[] = [];
  private readonly dust = new Dust();
  private world: World | null = null;
  /** The buildings seen from inside, while the house is open. */
  readonly homes = new Map<PieceId, HomeView>();
  private house: PieceId | null = null;
  private opened = 0;
  private turn = 0;
  private readonly fields = new Map<PieceId, FieldView>();
  private storesOf: StoresOf = () => AT_ITS_BEST;
  /** Months since the first of January, for the gardens. */
  private when: number | null = null;
  /** What is in the hands of the player keeps its look until it is let go. */
  private held = false;
  private time = 0;
  /** How lively the swings of a piece are, 0 to 1: children set them going. */
  readonly lively = new Map<PieceId, number>();
  /** Bells and lit windows of the church. */
  readonly mood = { ringing: 0, night: false };
  onLand: (piece: PlacedPiece) => void = () => {};

  constructor() {
    this.group.add(this.dust.mesh);
  }

  /** Shows `world`, animating what changed. `quiet` puts everything in place at once. */
  show(world: World, quiet = false): void {
    const before = this.world;
    this.world = world;
    this.held = false;
    const changes = before ? changesBetween(before, world) : { added: Object.keys(world.pieces), removed: [], moved: [] };
    for (const id of changes.removed) this.take(id, quiet);
    let delay = 0;
    for (const id of changes.added) {
      const piece = world.pieces[id]!;
      const pose = poseOf(world, id);
      const view = new PieceView(this.looks);
      view.stand(pose);
      if (!quiet) view.root.visible = false;
      this.group.add(view.root);
      this.shown.set(id, { view, piece, pose, fall: quiet ? null : -delay, landed: quiet, glide: null });
      delay += 0.09;
    }
    for (const id of changes.moved) {
      const shown = this.shown.get(id)!;
      const { position, rotation } = shown.view.root;
      if (!quiet) shown.glide = { from: { x: position.x, z: position.z, rotation: rotation.y }, age: 0 };
    }
    for (const [id, shown] of this.shown) {
      shown.piece = world.pieces[id]!;
      shown.pose = poseOf(world, id);
      if (!shown.glide) shown.view.stand(shown.pose);
      shown.view.setWrong(false);
      shown.view.wear(lookOf(world, shown.piece, shown.pose, this.storesOf(id, shown.piece.type)));
    }
    this.showFields();
    if (this.homes.size) this.buildHomes();
  }

  private showFields(): void {
    for (const [id, field] of this.fields) {
      const shown = this.shown.get(id);
      if (shown && field.group.parent === shown.view.root && JSON.stringify(outlineOf(shown.piece)) === JSON.stringify(field.outline)) continue;
      field.dispose();
      this.fields.delete(id);
    }
    for (const [id, { piece, view }] of this.shown) {
      if (piece.type !== 'field' || this.fields.has(id)) continue;
      const field = new FieldView(outlineOf(piece));
      this.fields.set(id, field);
      view.root.add(field.group);
    }
  }

  /** How full or how ripe a piece is now. */
  storesFor(id: PieceId): Stores {
    const piece = this.shown.get(id)?.piece;
    return piece ? this.storesOf(id, piece.type) : AT_ITS_BEST;
  }

  /** Shows how full the stores are and what the trees bear now. */
  stock(stores: StoresOf): void {
    this.storesOf = stores;
    if (!this.world || this.held) return;
    for (const [id, { view, piece, pose }] of this.shown) {
      if (piece.type === 'garden' || piece.type === 'paiol' || piece.type === 'store' || piece.type === 'mango-tree' || piece.type === 'orange-tree' || isNewPiece(piece.type) || hasWindows(piece.type) || isFoodPiece(piece.type) || isFeastPiece(piece.type)) view.wear(lookOf(this.world, piece, pose, stores(id, piece.type)));
    }
    if (this.homes.size) this.buildHomes();
  }

  /** Lets the plants follow the fields of the year. */
  grow(year: Year, atOnce = false): void {
    this.when = monthOf(year.months) - 1 + year.seconds / SECONDS_PER_MONTH;
    for (const [id, view] of this.fields) {
      const field = year.fields[id];
      if (field) view.aim(growingOf(field), atOnce);
    }
  }

  /** Lifts the roofs of a house and of what leans on it; null puts them back. */
  open(house: PieceId | null): void {
    this.house = house;
    if (house) this.buildHomes();
  }

  get isOpen(): boolean {
    return this.house !== null;
  }

  private buildHomes(): void {
    const extras = (id: PieceId): [boolean, boolean, readonly Treat[], readonly Dish[]] => { const { blooms, curtains, treats, dishes } = this.storesFor(id); return [blooms, curtains, treats, dishes]; };
    const { world } = this;
    const house = this.house && world?.pieces[this.house] ? this.house : null;
    const ids = world && house ? groupOf(world, house).filter((id) => hasInside(world.pieces[id]!) || world.pieces[id]!.type === 'porch') : [];
    for (const [id, home] of this.homes) {
      if (world && ids.includes(id) && home.key === HomeView.keyOf(world, id, ...extras(id))) continue;
      home.dispose();
      this.homes.delete(id);
    }
    for (const id of ids) {
      if (this.homes.has(id)) continue;
      const home = new HomeView(world!, id, ...extras(id));
      home.settleAt(this.opened, this.turn);
      this.homes.set(id, home);
      this.group.add(home.root);
    }
    for (const [id, { view }] of this.shown) view.root.visible = !this.homes.has(id);
  }

  private take(id: PieceId, quiet: boolean): void {
    const shown = this.shown.get(id);
    if (!shown) return;
    this.shown.delete(id);
    if (quiet) {
      shown.view.root.removeFromParent();
      return;
    }
    this.leaving.push({ view: shown.view, age: 0 });
    this.dust.raise(this.groundOf(shown), 0.6);
  }

  /** Dust over a stretch of ground. */
  puff(x: number, z: number, width: number, depth: number): void {
    const [w, d] = [width / 2, depth / 2];
    this.dust.raise([{ x: x - w, z: z - d }, { x: x + w, z: z - d }, { x: x + w, z: z + d }, { x: x - w, z: z + d }]);
  }

  /** Raises the dust around the pieces of a type, when something about them is new. */
  stir(type: PlacedPiece['type']): void {
    for (const shown of this.shown.values()) if (shown.piece.type === type) this.dust.raise(this.groundOf(shown));
  }

  private groundOf({ piece, pose }: { piece: PlacedPiece; pose: Pose }): Point[] {
    return outlineOf(piece).map((p) => toWorld(pose, p));
  }

  /** Holds pieces away from their place while the player carries them; the next `show` lets go. */
  hold(poses: readonly { id: PieceId; pose: Pose }[], wrong: boolean, lift: number): void {
    this.held = true;
    for (const { id, pose } of poses) {
      const shown = this.shown.get(id);
      if (!shown) continue;
      shown.glide = null;
      shown.view.stand(pose);
      shown.view.root.position.y += lift;
      shown.view.setWrong(wrong);
    }
  }

  /** Wears another look for as long as the piece is held. */
  dress(id: PieceId, look: Look): void {
    this.held = true;
    this.shown.get(id)?.view.wear(look);
  }

  /** Lays what grows in a field over the shape it is being pulled to. */
  refit(piece: PlacedPiece): void {
    const old = this.fields.get(piece.id);
    if (!old) return;
    old.dispose();
    const field = new FieldView(outlineOf(piece));
    this.fields.set(piece.id, field);
    this.shown.get(piece.id)!.view.root.add(field.group);
  }

  /** Puts back whatever was being held. */
  release(): void {
    if (!this.world) return;
    this.held = false;
    for (const [id, shown] of this.shown) {
      const { position, rotation } = shown.view.root;
      const pose = poseOf(this.world, id);
      if (Math.hypot(position.x - pose.x, position.z - pose.z) > 0.01 || rotation.y !== pose.rotation) {
        shown.glide = { from: { x: position.x, z: position.z, rotation: rotation.y }, age: 0 };
      }
      shown.view.setWrong(false);
      shown.view.wear(lookOf(this.world, shown.piece, pose, this.storesOf(id, shown.piece.type)));
    }
    this.showFields();
  }

  /** The piece under a ray and where the ray meets it. */
  pick(ray: THREE.Raycaster, except: readonly PieceId[] = []): { id: PieceId; point: THREE.Vector3 } | null {
    let best: { id: PieceId; point: THREE.Vector3; distance: number } | null = null;
    for (const [id, { view }] of this.shown) {
      if (except.includes(id)) continue;
      const hit = ray.intersectObject(view.body, true)[0];
      if (hit && (!best || hit.distance < best.distance)) best = { id, point: hit.point, distance: hit.distance };
    }
    return best;
  }

  /** The shapes of a piece on screen. */
  bodyOf(id: PieceId): THREE.Object3D | null {
    return this.shown.get(id)?.view.body ?? null;
  }

  /** How high a piece is over a point of the ground, or null where it is not. */
  topOf(id: PieceId, x: number, z: number): number | null {
    const shown = this.shown.get(id);
    if (!shown?.view.root.visible || shown.fall !== null || shown.glide) return null;
    down.set(DOWN_FROM.set(x, 60, z), DOWN);
    return down.intersectObject(shown.view.body, true)[0]?.point.y ?? null;
  }

  /** The time by which the parts of a piece move. */
  clockOf(id: PieceId): number {
    return this.time + (Number(id.slice(1)) || 0) * 1.7;
  }

  /** The space a piece takes where it belongs, whichever way it is turned, so what floats over it stays still. */
  boxOf(id: PieceId): THREE.Box3 {
    const box = new THREE.Box3();
    const shown = this.shown.get(id);
    if (!shown) return box;
    box.setFromObject(shown.view.body);
    const { x, z } = shown.pose;
    const reach = Math.max(...outlineOf(shown.piece).map((p) => Math.hypot(p.x, p.z)));
    box.min.set(x - reach, box.min.y, z - reach);
    box.max.set(x + reach, box.max.y, z + reach);
    return box;
  }

  update(dt: number, turn = 0): void {
    this.turn = turn;
    this.time += dt;
    for (const field of this.fields.values()) field.update(dt);
    if (this.homes.size) {
      this.opened = Math.min(1, Math.max(0, this.opened + (this.house ? dt : -dt) / 0.7));
      for (const home of this.homes.values()) home.update(this.opened, turn, dt);
      if (!this.house && this.opened === 0) this.buildHomes();
    }
    for (const [id, shown] of this.shown) {
      const { view, glide, pose } = shown;
      if (shown.piece.type === 'garden' && this.when !== null) tendGarden(view.body, this.when);
      if (isFoodPiece(shown.piece.type)) moveFood(view.body, this.time + (Number(id.slice(1)) || 0) * 1.7);
      if (isNewPiece(shown.piece.type)) moveNewPiece(view.body, this.clockOf(id), this.lively.get(id));
      if (isFeastPiece(shown.piece.type)) moveFeast(view.body, this.time, this.mood);
      if (shown.fall !== null) {
        shown.fall += dt;
        view.root.visible = shown.fall >= 0 && !this.homes.has(id);
        const t = Math.max(0, shown.fall);
        if (t < FALL) {
          view.body.position.y = 1.7 * (1 - (t / FALL) ** 2);
          view.body.scale.set(0.97, 1.04, 0.97);
        } else {
          view.body.position.y = 0;
          if (!shown.landed) {
            shown.landed = true;
            this.dust.raise(this.groundOf(shown));
            this.onLand(shown.piece);
          }
          const u = Math.min(1, (t - FALL) / SETTLE);
          const squash = Math.sin(u * Math.PI * 2) * (1 - u) * 0.07;
          view.body.scale.set(1 + squash * 0.5, 1 - squash, 1 + squash * 0.5);
          if (u >= 1) { view.body.scale.setScalar(1); shown.fall = null; }
        }
      }
      if (glide) {
        glide.age += dt;
        const u = Math.min(1, glide.age / GLIDE);
        const e = 1 - (1 - u) ** 3;
        view.stand({ x: glide.from.x + (pose.x - glide.from.x) * e, z: glide.from.z + (pose.z - glide.from.z) * e, rotation: turnTo(glide.from.rotation, pose.rotation, e) });
        view.root.position.y += Math.sin(u * Math.PI) * 0.22;
        if (u >= 1) { shown.glide = null; view.stand(pose); this.dust.raise(this.groundOf(shown), 0.35); }
      }
    }
    for (let i = this.leaving.length - 1; i >= 0; i--) {
      const gone = this.leaving[i]!;
      gone.age += dt;
      const u = gone.age / LEAVE;
      if (u >= 1) { gone.view.root.removeFromParent(); this.leaving.splice(i, 1); continue; }
      gone.view.body.scale.set(1 + u * 0.06, 1 - u, 1 + u * 0.06);
    }
    this.dust.update(dt);
  }
}
