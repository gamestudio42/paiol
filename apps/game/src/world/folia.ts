import { FOLIA, foliaRound, keepUp, songAt, wayAfter } from '@paiol/ano';
import type { Ways } from '@paiol/ano';
import { Cortege } from '@paiol/pecas-festa';
import type { Stop } from '@paiol/pecas-festa';
import { DOOR_X, poseOf, sizeOf, toWorld } from '@paiol/sim';
import type { PieceId, Point, World } from '@paiol/sim';
import { clearingAt, clearingsOf } from './clearings';
import type { Clearing } from './clearings';
import { ENTRANCE, height, PLACE, woodsEdge } from './land';
import { isDry } from './stream';
import { kit } from './looks';
import type { WalkMap } from './walk';

/** Metres per second, a good walking pace. They keep up with the year when it runs, or they would never get home in time. */
const PACE = 1.8;
/** Seconds of the year that a metre takes. */
const PER_METRE = 1 / PACE;
/** The shortest way to see them coming, when there is no time for all of it. */
const COMING = 9;
/** The road at the edge of the largo, and on into the woods. */
const ROAD_IN: readonly Point[] = [ENTRANCE, { x: 39, z: 50.2 }];
/** How far off a trail they are out of sight, to the last one. */
const OFF_TRAIL = 12;

const metres = (line: readonly Point[]): number => line.slice(1).reduce((sum, p, i) => sum + Math.hypot(p.x - line[i]!.x, p.z - line[i]!.z), 0);

/** The last metres of a road. */
function lastOf(road: readonly Point[], long: number): Point[] {
  const kept: Point[] = [road.at(-1)!];
  for (let i = road.length - 2, left = long; i >= 0 && left > 0; i--) {
    const [a, b] = [road[i]!, kept[0]!];
    const far = Math.hypot(a.x - b.x, a.z - b.z);
    const t = Math.min(1, left / Math.max(0.01, far));
    kept.unshift({ x: b.x + (a.x - b.x) * t, z: b.z + (a.z - b.z) * t });
    left -= far;
  }
  return kept;
}

/** Where they come out of the woods or go in: a point where people walk, and the way on from there. */
interface Edge { readonly clearing: Clearing | null; readonly from: Point; readonly into: readonly Point[] }

function edgesOf(open: readonly Clearing[]): Edge[] {
  return [
    { clearing: null, from: ROAD_IN[0]!, into: ROAD_IN.slice(1) },
    ...open.map((clearing): Edge => {
      const [[ax, az], [bx, bz], [cx, cz]] = clearing.trail as unknown as [[number, number], [number, number], [number, number]];
      const long = Math.hypot(cx - ax, cz - az);
      const aside = [1, -1].map((s) => ({ x: bx - (s * OFF_TRAIL * (cz - az)) / long, z: bz + (s * OFF_TRAIL * (cx - ax)) / long }));
      // On this side of the stream, and as deep in the woods as may be.
      const deep = (p: Point): number => woodsEdge(p.x, p.z, open) - (isDry({ x: bx, z: bz }, p) ? 0 : 100);
      return { clearing, from: { x: bx, z: bz }, into: [deep(aside[0]!) > deep(aside[1]!) ? aside[0]! : aside[1]!] };
    }),
  ];
}

/** In front of the door of a house, looking at it. */
function stopAt(world: World, id: PieceId): Stop | null {
  const house = world.pieces[id];
  if (house?.type !== 'house') return null;
  const pose = poseOf(world, id);
  const porch = Object.values(world.pieces).some((p) => p.type === 'porch' && p.spot.on === 'wall' && p.spot.host === id && p.spot.socket === 'front');
  return { ...toWorld(pose, { x: DOOR_X, z: sizeOf(house).depth / 2 + (porch ? 4.9 : 2.8) }), turn: pose.rotation + Math.PI };
}

/** The ways between the doors, as they are walked. It looks at one house at a time, so the game never stops to think. */
export class FoliaWays implements Ways {
  private readonly stops = new Map<PieceId, Point>();
  private readonly edges: Edge[];
  private readonly from = new Map<PieceId, (to: Point) => number>();

  constructor(private readonly world: World, private readonly walk: WalkMap, houses: readonly PieceId[]) {
    for (const id of houses) { const stop = stopAt(world, id); if (stop) this.stops.set(id, stop); }
    this.edges = edgesOf(clearingsOf(world));
  }

  /** Looks at one more house. */
  prepare(): void {
    for (const id of this.stops.keys()) if (!this.from.has(id)) { this.to(id, this.stops.get(id)!); return; }
  }

  /** The houses where they can go and leave again. */
  get doors(): PieceId[] {
    return [...this.stops.keys()].filter((id) => this.in(id) < Infinity && this.out(id) < Infinity);
  }

  private to(id: PieceId, at: Point): number {
    let from = this.from.get(id);
    if (!from) this.from.set(id, (from = this.walk.distances(this.stops.get(id)!)));
    return from(at);
  }

  private toEdge(id: PieceId, { from, into }: Edge): number { return this.to(id, from) + metres([from, ...into]); }

  readonly in = (id: PieceId): number => this.toEdge(id, this.entry(id));
  readonly out = (id: PieceId): number => Math.min(...this.edges.map((edge) => this.toEdge(id, edge)));
  readonly between = (a: PieceId, b: PieceId): number => this.to(a, this.stops.get(b)!);

  /** By the road, or straight from the trail to a house in a clearing. */
  private entry(id: PieceId): Edge {
    const { x, z } = this.stops.get(id)!;
    const home = clearingAt(clearingsOf(this.world), x, z);
    return this.edges.find((e) => home && e.clearing === home) ?? this.edges[0]!;
  }

  wayIn(id: PieceId): Point[] | null {
    const { from, into } = this.entry(id);
    const way = this.walk.path(from, this.stops.get(id)!);
    return way && [...[...into].reverse(), ...way];
  }
}

/**
 * The folia de reis on its round: it comes from the road or out of a trail, sings from door to door and is gone when
 * its time is over. The time is the one of the year, so it holds at any speed, and with a village of any size.
 */
export class Folia {
  private readonly cortege = new Cortege('folia', kit, height, PACE);
  private doing: 'walk' | 'sing' | 'leave' | 'gone' = 'gone';
  /** The doors still to come, the present one included. */
  private round: PieceId[] = [];
  private stop: Stop | null = null;
  /** They sing until this much time is left. */
  private until = 0;

  /** `left` and `whole` are seconds of the year: what the folia has now and what a full one has. */
  constructor(private world: World, private walk: WalkMap, private readonly ways: FoliaWays, months: number, whole: number, left: number) {
    const { doors } = ways;
    if (!doors.length) return;
    const round = foliaRound(doors, ways, months, PER_METRE, whole, left);
    const spare = left - FOLIA.spare - FOLIA.song * round.length - wayAfter(round, ways) * PER_METRE;
    // Too late to come and go: this time they do not come.
    if (spare < COMING * PER_METRE) return;
    const stop = stopAt(world, round[0]!)!;
    const road = ways.wayIn(round[0]!);
    if (!road) return;
    this.round = round;
    this.stop = stop;
    this.doing = 'walk';
    this.cortege.place(lastOf(road, spare / PER_METRE), stop);
  }

  get group(): Cortege['group'] { return this.cortege.group; }
  /** Out of sight, with nothing more to do. */
  get gone(): boolean { return this.doing === 'gone'; }
  /** For tests: what they are up to and the doors still to come. */
  get now(): { doing: string; round: readonly PieceId[] } { return { doing: this.doing, round: this.round }; }

  private wayOut(from: Point): Point[] | null {
    const ways = edgesOf(clearingsOf(this.world)).flatMap((edge) => {
      const way = this.walk.path(from, edge.from);
      return way ? [[...way, ...edge.into]] : [];
    });
    return ways.sort((a, b) => metres(a) - metres(b))[0] ?? null;
  }

  /** The place changed around them. */
  settle(world: World, walk: WalkMap): void {
    this.world = world;
    this.walk = walk;
    if (this.gone) return;
    const present = this.round[0];
    this.round = this.round.filter((id) => stopAt(world, id));
    if (this.doing === 'leave') {
      const road = this.wayOut(this.cortege.front);
      if (road) this.cortege.go(road);
      return;
    }
    if (this.round[0] !== present) return this.goOn();
    const stop = stopAt(world, present!)!;
    const { x, z, turn } = this.stop!;
    if (this.doing === 'walk' || Math.hypot(stop.x - x, stop.z - z) > 0.05 || stop.turn !== turn) this.goOn();
  }

  /** To the next door, or away when there is none. */
  private goOn(): void {
    while (this.round.length) {
      const stop = stopAt(this.world, this.round[0]!)!;
      const road = this.walk.path(this.cortege.front, stop);
      if (road) {
        this.stop = stop;
        this.doing = 'walk';
        this.cortege.go(road, stop);
        return;
      }
      this.round.shift();
    }
    this.leave();
  }

  private leave(): void {
    this.round = [];
    this.stop = null;
    const road = this.wayOut(this.cortege.front);
    this.doing = road ? 'leave' : 'gone';
    if (road) this.cortege.go(road);
  }

  /** `left` is what is left of the folia, in seconds of the year, and `rate` how many go by in one of the clock. */
  update(time: number, dt: number, left: number, rate: number): void {
    if (this.gone) return;
    if (left <= 0) { this.doing = 'gone'; return; }
    const { cortege } = this;
    // With the year paused they go on at their own pace.
    let haste = Math.max(1, rate);
    if (this.doing !== 'leave') {
      const { ways, round } = this;
      const out = ways.out(round[0]!) * PER_METRE;
      if (this.doing === 'walk' && cortege.finished) {
        this.doing = 'sing';
        this.round = keepUp(round, ways, PER_METRE, left - FOLIA.spare);
        this.until = left - songAt(this.round, ways, PER_METRE, left);
      } else if (this.doing === 'walk' && cortege.ahead * PER_METRE + out > left) {
        // The year went faster on the way: they turn back.
        this.leave();
      } else if (this.doing === 'sing' && (left <= this.until || left <= out + FOLIA.spare)) {
        const here = round[0]!;
        const next = round.slice(1);
        const long = (): number => (ways.between(here, next[0]!) + wayAfter(next, ways)) * PER_METRE + next.length * FOLIA.song + FOLIA.spare / 2;
        while (next.length && long() > left) next.pop();
        this.round = next;
        this.goOn();
      }
    }
    // Late for the end, they walk faster.
    if (this.doing === 'leave') haste *= Math.min(2, Math.max(1, (cortege.ahead * PER_METRE) / Math.max(0.5, left - 1)));
    cortege.update(time, dt * haste);
    if (this.doing === 'leave' && cortege.finished) this.doing = 'gone';
  }
}
