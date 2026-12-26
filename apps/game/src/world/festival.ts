import * as THREE from 'three';
import { dateOf, FOLIA_LASTS, foliaLeft, raisedOf, SECONDS_PER_MONTH } from '@paiol/ano';
import type { Year } from '@paiol/ano';
import { Cortege, FEAST_PIECES, Figure } from '@paiol/pecas-festa';
import type { FeastPieceType, Gesture } from '@paiol/pecas-festa';
import { AuctionLot } from '@paiol/gente-bichos';
import { poseOf, toWorld } from '@paiol/sim';
import type { PlacedPiece, Point, World } from '@paiol/sim';
import { isFeastPiece } from '../year/stores';
import { Folia, FoliaWays } from './folia';
import { height } from './land';
import { isDry } from './stream';
import { kit } from './looks';
import type { WalkMap } from './walk';

/** Each person is one mesh or two, so a feast may be full. */
const MOST_PEOPLE = 32;
const LAMPS = 3;
/** No speed of the game is faster than this. */
const MOST_RATE = 4;

type FestivePiece = PlacedPiece & { readonly type: FeastPieceType };
interface Guest { figure: Figure; gesture: Gesture; phase: number }

/** Who comes for the feasts: the folia that sings from door to door, the priest, the players, the stalls and the procession. */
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
  private folia: Folia | null = null;
  private procession: Cortege | null = null;
  /** Another place is shown, and the folia of the last one stayed there. */
  private recall = false;
  /** Seconds since the first year began, when last looked, and how many go by in one of the clock. */
  private clock = 0;
  private looked = NaN;
  private rate = 1;
  private foliaLeft = 0;
  /** Between the doors, for the next folia. */
  private ways: FoliaWays | null = null;
  private readonly lamps = Array.from({ length: LAMPS }, () => new THREE.PointLight('#ffc070', 0, 15, 1.6));
  private lights: THREE.Vector3[] = [];
  /** Parts of the church that are ready. */
  private raised = 0;
  /** How strongly the bells ring, 0..1. */
  ringing = 0;
  /** A wedding has its own band and asks for the bells. */
  band: THREE.Vector3 | null = null;
  bells = false;

  constructor() {
    this.group.add(...this.lamps);
  }

  /** Every lamp costs something at every point of the picture, lit or not. */
  setLamps(on: boolean): void {
    for (const lamp of this.lamps) lamp.visible = on;
  }

  /** For tests. */
  get foliaNow(): Folia['now'] | null { return this.folia?.now ?? null; }

  /** True while the folia plays, on the road or at the door, or the players are on the stage. */
  get music(): boolean {
    return this.folia !== null || this.band !== null || this.guests.some((g) => g.gesture === 'play');
  }

  /** Where the players are, or null when nobody plays. */
  get playersAt(): THREE.Vector3 | null {
    if (this.folia) return this.folia.group.children[0]?.position ?? null;
    return this.guests.find((g) => g.gesture === 'play')?.figure.root.position ?? this.band;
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

  /** `swap` when it is another place, and not this one with something new. */
  settle(world: World, walk: WalkMap, swap = false): void {
    this.ways = null;
    this.world = world;
    this.walk = walk;
    if (swap) { this.dismiss('folia'); this.recall = true; this.looked = NaN; } else this.folia?.settle(world, walk);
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
    this.clock = year.months * SECONDS_PER_MONTH + year.seconds;
    this.foliaLeft = foliaLeft(year);
    // Measured on the last days before it, a house in each picture.
    if (month === 12 && year.days >= 28 && !year.feast) (this.ways ??= this.waysOf(year))?.prepare();
    if (this.recall && year.feast === 'folia' && this.feast === 'folia') this.callFolia(year);
    if (year.feast === this.feast && month === this.month) return;
    const before = this.feast;
    this.feast = year.feast;
    this.homes = year.families.filter((f) => f.house).length;
    this.month = month;
    if (year.feast === before) return;
    this.gather();
    if (year.feast === 'folia') this.callFolia(year);
    // The day is for work and the supper is another feast.
    else if (before === 'folia') this.dismiss('folia');
    if (year.feast === 'quermesse' || (year.feast === 'mass' && month === 4)) this.startProcession();
  }

  /** The people who belong to the pieces of this feast. */
  private gather(): void {
    for (const { figure } of this.guests) figure.dispose();
    for (const lot of this.lots) lot.dispose();
    this.guests = [];
    this.lots = [];
    const { feast, world } = this;
    if (!world || !feast || feast === 'folia' || feast === 'reis' || feast === 'wedding') return;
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

  private callFolia(year: Year): void {
    const { world, walk } = this;
    this.recall = false;
    this.dismiss('folia');
    if (!world || !walk) return;
    this.ways ??= this.waysOf(year);
    this.folia = new Folia(world, walk, this.ways!, year.months, FOLIA_LASTS, foliaLeft(year));
    if (this.folia.gone) return this.dismiss('folia');
    this.group.add(this.folia.group);
  }

  /** The first house and every neighbour that lives here. */
  private waysOf({ families }: Year): FoliaWays | null {
    const { world, walk } = this;
    if (!world || !walk) return null;
    const first = Object.values(world.pieces).find((p) => p.type === 'house')?.id;
    return new FoliaWays(world, walk, [...new Set([first, ...families.map((f) => f.house)])].filter((id) => id != null));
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
    // A church by the stream has less ground in front of it.
    const dry = round.filter((p) => isDry(door, p));
    for (let i = 0; i + 1 < dry.length; i++) {
      const leg = walk.path(dry[i]!, dry[i + 1]!);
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
    if (dt > 0) {
      if (this.looked <= this.clock) this.rate = Math.min(MOST_RATE, (this.clock - this.looked) / dt);
      this.looked = this.clock;
    }
    const pull = this.bells || this.feast === 'mass' || (this.feast === 'quermesse' && this.procession !== null) ? 1 : 0;
    this.ringing += (pull - this.ringing) * Math.min(1, dt * 0.9);
    for (const { figure, gesture, phase } of this.guests) figure.pose(gesture, time + (gesture === 'play' || gesture === 'squeeze' ? 0 : phase), 0);
    for (const lot of this.lots) lot.pose(time);
    this.folia?.update(time, dt, this.foliaLeft, this.rate);
    if (this.folia?.gone) this.dismiss('folia');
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
