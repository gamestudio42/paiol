import * as THREE from 'three';
import { dateOf, raisedOf } from '@paiol/ano';
import type { Year } from '@paiol/ano';
import { Cortege, FEAST_PIECES, Figure } from '@paiol/pecas-festa';
import type { FeastPieceType, Gesture } from '@paiol/pecas-festa';
import { AuctionLot } from '@paiol/gente-bichos';
import { DOOR_X, poseOf, sizeOf, toWorld } from '@paiol/sim';
import type { PlacedPiece, Point, World } from '@paiol/sim';
import { isFeastPiece } from '../year/stores';
import { height, PLACE, ROAD } from './land';
import { kit } from './looks';
import type { WalkMap } from './walk';

/** Each person is one mesh or two, so a feast may be full. */
const MOST_PEOPLE = 32;
const LAMPS = 3;

type FestivePiece = PlacedPiece & { readonly type: FeastPieceType };
interface Guest { figure: Figure; gesture: Gesture; phase: number }

/** The last metres of a road. */
function lastOf(road: readonly Point[], metres: number): Point[] {
  const kept: Point[] = [road.at(-1)!];
  for (let i = road.length - 2, left = metres; i >= 0 && left > 0; i--) {
    const [a, b] = [road[i]!, kept[0]!];
    const long = Math.hypot(a.x - b.x, a.z - b.z);
    const t = Math.min(1, left / Math.max(0.01, long));
    kept.unshift({ x: b.x + (a.x - b.x) * t, z: b.z + (a.z - b.z) * t });
    left -= long;
  }
  return kept;
}

/** Who comes for the feasts: the folia that sings at the door, the priest, the players, the stalls and the procession. */
export class Festival {
  readonly group = new THREE.Group();
  private world: World | null = null;
  private walk: WalkMap | null = null;
  private feast: Year['feast'] = null;
  private month = 0;
  /** Neighbours who live here and come on their own feet. */
  private homes = 0;
  private guests: Guest[] = [];
  private lots: AuctionLot[] = [];
  private folia: Cortege | null = null;
  private procession: Cortege | null = null;
  private leaving = false;
  private readonly lamps = Array.from({ length: LAMPS }, () => new THREE.PointLight('#ffc070', 0, 15, 1.6));
  private lights: THREE.Vector3[] = [];
  /** Parts of the church that are ready. */
  private raised = 0;
  /** How strongly the bells ring, 0..1. */
  ringing = 0;

  constructor() {
    this.group.add(...this.lamps);
  }

  /** Every lamp costs something at every point of the picture, lit or not. */
  setLamps(on: boolean): void {
    for (const lamp of this.lamps) lamp.visible = on;
  }

  /** True while the folia plays, on the road or at the door, or the players are on the stage. */
  get music(): boolean {
    return this.folia !== null || this.guests.some((g) => g.gesture === 'play');
  }

  /** Where the players are, or null when nobody plays. */
  get playersAt(): THREE.Vector3 | null {
    if (this.folia) return this.folia.group.children[0]?.position ?? null;
    return this.guests.find((g) => g.gesture === 'play')?.figure.root.position ?? null;
  }

  get hasBells(): boolean {
    return this.churches.some((p) => p.type === 'village-chapel' || this.raised >= 4);
  }

  private get pieces(): FestivePiece[] {
    return Object.values(this.world?.pieces ?? {}).filter((p): p is FestivePiece => isFeastPiece(p.type));
  }

  /** Where mass is said: the church only once it has a roof. */
  private get churches(): FestivePiece[] {
    return this.pieces.filter((p) => (p.type === 'church' && this.raised >= 2) || p.type === 'village-chapel').sort((a, b) => a.type.localeCompare(b.type));
  }

  settle(world: World, walk: WalkMap): void {
    this.world = world;
    this.walk = walk;
    // The church and the great fire first, then what is lit for the feast.
    const order: readonly FeastPieceType[] = ['feast-bonfire', 'church', 'feast-mast', 'village-chapel', 'music-stage', 'food-stall', 'sweet-stall', 'drink-stall', 'auction', 'nativity', 'wayside-cross'];
    this.lights = this.pieces.sort((a, b) => order.indexOf(a.type) - order.indexOf(b.type)).slice(0, LAMPS).map((p) => {
      const pose = poseOf(world, p.id);
      const [x, y, z] = FEAST_PIECES[p.type].lights[0] ?? [0, 2.5, 0];
      const at = toWorld(pose, { x, z: z + (p.type === 'church' || p.type === 'village-chapel' ? 1.4 : 0) });
      // Too close to the flames it washes them out.
      return new THREE.Vector3(at.x, height(pose.x, pose.z) + (p.type === 'feast-bonfire' ? 4.4 : y + 0.6), at.z);
    });
    this.gather();
  }

  follow(year: Year): void {
    const { month } = dateOf(year);
    this.raised = raisedOf(year);
    if (year.feast === this.feast && month === this.month) return;
    const before = this.feast;
    this.feast = year.feast;
    this.homes = year.families.filter((f) => f.house).length;
    this.month = month;
    if (year.feast === before) return;
    this.gather();
    if (year.feast === 'folia') this.callFolia();
    else if (before === 'folia') this.sendFoliaAway();
    if (year.feast === 'quermesse' || (year.feast === 'mass' && month === 4)) this.startProcession();
  }

  /** The people who belong to the pieces of this feast. */
  private gather(): void {
    for (const { figure } of this.guests) figure.dispose();
    for (const lot of this.lots) lot.dispose();
    this.guests = [];
    this.lots = [];
    const { feast, world } = this;
    if (!world || !feast || feast === 'folia' || feast === 'reis') return;
    const wanted = feast === 'mass' ? this.churches.slice(0, 1) : this.pieces;
    for (const piece of wanted) {
      const pose = poseOf(world, piece.id);
      const posts = FEAST_PIECES[piece.type].posts;
      posts.forEach((post, i) => {
        if (this.guests.length >= MOST_PEOPLE) return;
        this.invite(post.role, post.gesture, { ...toWorld(pose, post), y: post.y, turn: pose.rotation + post.turn }, i + (Number(piece.id.slice(1)) || 0));
      });
      if (piece.type === 'auction') {
        const lot = new AuctionLot(Number(piece.id.slice(1)) || 0);
        lot.root.position.set(pose.x, height(pose.x, pose.z), pose.z);
        lot.root.rotation.y = pose.rotation;
        this.group.add(lot.root);
        this.lots.push(lot);
      }
      if (feast !== 'mass') continue;
      // Neighbours come from around for the mass.
      const { entry } = FEAST_PIECES[piece.type];
      (['candle-woman', 'farmer', 'neighbour', 'candle-man', 'neighbour'] as const).slice(0, Math.max(0, 5 - this.homes * 2)).forEach((role, i) => {
        const x = (i % 2 ? 1 : -1) * (1.9 + Math.floor(i / 2) * 0.8);
        const at = toWorld(pose, { x, z: entry.z + 1.3 + (i % 3) * 0.75 });
        this.invite(role, 'stand', { ...at, y: 0, turn: pose.rotation + Math.PI + x * 0.12 }, i + 2);
      });
    }
  }

  private invite(role: Figure['role'], gesture: Gesture, at: Point & { y: number; turn: number }, variant: number): void {
    const figure = new Figure(role, kit, variant % 4);
    figure.root.position.set(at.x, height(at.x, at.z) + at.y, at.z);
    figure.root.rotation.y = at.turn;
    this.group.add(figure.root);
    this.guests.push({ figure, gesture, phase: variant * 0.7 });
  }

  /** From the road, through the gate and to the front of the house. */
  private wayToDoor(): { road: Point[]; stop: Point & { turn: number } } | null {
    const { world, walk } = this;
    const house = Object.values(world?.pieces ?? {}).find((p) => p.type === 'house');
    if (!world || !walk || !house) return null;
    const pose = poseOf(world, house.id);
    const porch = Object.values(world.pieces).some((p) => p.type === 'porch' && p.spot.on === 'wall' && p.spot.host === house.id && p.spot.socket === 'front');
    const stop = { ...toWorld(pose, { x: DOOR_X, z: sizeOf(house).depth / 2 + (porch ? 4.9 : 2.8) }), turn: pose.rotation + Math.PI };
    const gate = { x: PLACE.gate.x, z: PLACE.gate.z + 0.4 };
    const inside = walk.path(gate, stop);
    if (!inside) return null;
    const road = ROAD.slice(1, 4).map(([x, z]) => ({ x, z })).reverse();
    // Someone may have built on the road: then they go around.
    const clear = road.every((p, i) => {
      const q = road[i + 1] ?? gate;
      return Array.from({ length: 12 }, (_, k) => k / 12).every((t) => walk.isFree({ x: p.x + (q.x - p.x) * t, z: p.z + (q.z - p.z) * t }));
    });
    const outside = clear ? road : walk.path({ x: 24, z: 43.3 }, gate) ?? road;
    return { road: [...outside, ...inside], stop };
  }

  /** Time runs, so whoever comes from far would miss the feast. */
  private hurried = false;

  private callFolia(): void {
    const way = this.wayToDoor();
    if (!way) return;
    this.dismiss('folia');
    this.leaving = false;
    this.folia = new Cortege('folia', kit, height);
    this.folia.place(this.hurried ? lastOf(way.road, 9) : way.road, way.stop);
    this.group.add(this.folia.group);
  }

  private sendFoliaAway(): void {
    const way = this.wayToDoor();
    if (!this.folia) return;
    if (!way) return this.dismiss('folia');
    this.leaving = true;
    this.folia.go([...way.road].reverse());
  }

  /** Out of the church, around the open ground in front of it and back. */
  private startProcession(): void {
    const { world, walk } = this;
    const church = this.churches.find((p) => p.type === 'church') ?? this.churches[0] ?? this.pieces.find((p) => p.type === 'church');
    if (!world || !walk || !church) return;
    const pose = poseOf(world, church.id);
    const { entry } = FEAST_PIECES[church.type];
    const door = toWorld(pose, { x: 0, z: entry.z + 0.6 });
    const round = [[0, 0.6], [-4.5, 3], [-6, 8], [-2, 12.5], [4, 12], [6.5, 7], [4, 2.6], [0.6, 1.4]].map(([x, z]) => toWorld(pose, { x: x!, z: entry.z + z! }));
    const road: Point[] = [door];
    for (let i = 0; i + 1 < round.length; i++) {
      const leg = walk.path(round[i]!, round[i + 1]!);
      if (!leg) return;
      road.push(...leg.slice(1));
    }
    this.dismiss('procession');
    this.procession = new Cortege('procession', kit, height, 0.75);
    this.procession.place(road);
    this.group.add(this.procession.group);
  }

  private dismiss(which: 'folia' | 'procession'): void {
    const group = this[which]?.group;
    if (!group) return;
    group.removeFromParent();
    release(group);
    this[which] = null;
  }

  update(time: number, dt: number, haste: number, night: number): void {
    this.hurried = haste > 1;
    const pull = this.feast === 'mass' || (this.feast === 'quermesse' && this.procession !== null) ? 1 : 0;
    this.ringing += (pull - this.ringing) * Math.min(1, dt * 0.9);
    for (const { figure, gesture, phase } of this.guests) figure.pose(gesture, time + (gesture === 'play' || gesture === 'squeeze' ? 0 : phase), 0);
    for (const lot of this.lots) lot.pose(time);
    this.folia?.update(time, dt * haste);
    if (this.leaving && this.folia?.finished) this.dismiss('folia');
    this.procession?.update(time, dt * haste);
    if (this.procession?.finished) this.dismiss('procession');
    const lit = this.feast !== null || this.month === 12 || this.month === 1 ? 1 : 0.45;
    this.lamps.forEach((lamp, i) => {
      const at = this.lights[i];
      if (at) lamp.position.copy(at);
      lamp.intensity = at ? night * 24 * lit : 0;
    });
  }
}

/** Gives back what the graphics card holds. The materials belong to the game. */
/** Shapes of people are shared and stay; only their bones go. */
function release(root: THREE.Object3D): void {
  root.traverse((o) => {
    if (o instanceof THREE.SkinnedMesh) o.skeleton.dispose();
    else if (o instanceof THREE.Mesh) (o.geometry as THREE.BufferGeometry).dispose();
  });
}
