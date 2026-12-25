import * as THREE from 'three';
import { Seriema } from '@paiol/gente-bichos';
import type { SeriemaGesture } from '@paiol/gente-bichos';
import type { Voice } from '@paiol/musica';
import { footprintOf } from '@paiol/sim';
import type { Point } from '@paiol/sim';
import { height, woodsEdge } from '../land';
import { outlineDistance } from '../wear';
import { between } from './visit';
import type { Kind, Scene, Visit } from './visit';
import { blocks, escape } from './ways';
import type { Way } from './ways';

/** How close they come to what stands on the ground. */
const ROOM = 1.5;
const PACE = 1.25;
/** The songs, and how long each one is. */
const SONGS: readonly (readonly [Voice, number])[] = [['seriema-1', 9.5], ['seriema-2', 9]];

/** Through a pasture when there is one in view, or over the open grass. They stop to sing beside the pasture, for inside it the cattle walk about. */
function route(scene: Scene): { stop: Point; coming: Way; leaving: Way } | null {
  const { world, at, sees } = scene;
  const block = blocks(world, ROOM);
  const pastures = Object.entries(world.pieces).filter(([, p]) => p.type === 'pasture').map(([id]) => footprintOf(world, id))
    .map((area) => ({ area, x: area.reduce((s, p) => s + p.x, 0) / area.length, z: area.reduce((s, p) => s + p.z, 0) / area.length, size: (Math.max(...area.map((p) => p.x)) - Math.min(...area.map((p) => p.x))) * (Math.max(...area.map((p) => p.z)) - Math.min(...area.map((p) => p.z))) }))
    .filter((p) => Math.hypot(p.x - at.x, p.z - at.z) < 40).sort((a, b) => Math.hypot(a.x - at.x, a.z - at.z) - Math.hypot(b.x - at.x, b.z - at.z));
  // Looking all around from one place is what costs: ten of them at most.
  for (let i = 0, looks = 0; i < 60 && looks < 10; i++) {
    const pasture = looks < 6 ? pastures[i % Math.max(1, pastures.length)] : undefined;
    const [a, r] = [Math.random() * 6.28, pasture ? Math.sqrt(pasture.size) * 0.5 + Math.random() * 6 : 3 + Math.random() * (10 + i * 0.35)];
    const stop = { x: (pasture ?? at).x + Math.sin(a) * r, z: (pasture ?? at).z + Math.cos(a) * r };
    if (woodsEdge(stop.x, stop.z) > -4 || block(stop.x, stop.z) !== 'free' || !sees(new THREE.Vector3(stop.x, 0.6, stop.z)) || (pasture && outlineDistance(pasture.area, stop.x, stop.z) < 1.3)) continue;
    looks++;
    const from = Math.random() * 6.28;
    const ways: { turn: number; way: Way }[] = [];
    for (let k = 0; k < 24; k++) {
      const turn = from + (k / 24) * 6.28;
      const way = escape(stop, turn, block);
      if (way) ways.push({ turn, way });
    }
    // Across, and not back to where they came from.
    let best: { stop: Point; coming: Way; leaving: Way } | null = null;
    let most = 0;
    const crosses = ({ points: [a, b] }: Way): boolean => pasture !== undefined && [...Array(40).keys()].some((k) => outlineDistance(pasture.area, a.x + ((b.x - a.x) * k) / 40, a.z + ((b.z - a.z) * k) / 40) < -1.5);
    const through = new Map(ways.map(({ way }) => [way, crosses(way)]));
    for (const a of ways) for (const b of ways) {
      const turned = Math.abs(Math.atan2(Math.sin(a.turn - b.turn), Math.cos(a.turn - b.turn)));
      if (turned < 1.7) continue;
      const worth = turned + (through.get(a.way) || through.get(b.way) ? 4 : 0) + Math.random() * 0.5;
      if (worth > most) { most = worth; best = { stop, coming: a.way, leaving: b.way }; }
    }
    // The first tries look for a way through the pasture and take nothing less.
    if (best && (!pasture || looks > 4 || most > 4)) return Math.random() < 0.5 ? best : { stop, coming: best.leaving, leaving: best.coming };
  }
  return null;
}

type Act = { readonly do: 'go'; readonly from: number; readonly to: number } | { readonly do: SeriemaGesture; readonly seconds: number };
interface Walker { readonly body: Seriema; readonly side: number; readonly acts: readonly Act[]; act: number; since: number; along: number; turn: number | null; /** Where the way goes, evened out: it says on which side of the other one it walks. */ course: number }

class Pair implements Visit {
  readonly group = new THREE.Group();
  private readonly walkers: Walker[];
  private readonly line: readonly [Point, Point, Point];
  private readonly first: number;
  private readonly flights: readonly (readonly [number, number])[];
  private readonly long: number;
  private readonly song = SONGS[Math.floor(Math.random() * SONGS.length)]!;

  constructor(private readonly scene: Scene, { stop, coming, leaving }: NonNullable<ReturnType<typeof route>>) {
    this.line = [coming.points[1]!, stop, leaving.points[1]!];
    this.first = coming.long;
    this.long = coming.long + leaving.long;
    this.flights = [...coming.flights.map(([a, b]) => [coming.long - b, coming.long - a] as const), ...leaving.flights.map(([a, b]) => [coming.long + a, coming.long + b] as const)];
    this.walkers = [0, 1].map((i) => {
      const body = new Seriema(i * 2.3 + Math.random(), i ? 1.22 : 1.34);
      this.group.add(body.root);
      return { body, side: i ? -0.65 : 0.65, acts: this.actsFor(i), act: 0, since: 0, along: 0, turn: null, course: 0 };
    });
  }

  /** Walks, stops to eat, sings in the middle with the other one, and goes on. */
  private actsFor(i: number): Act[] {
    const acts: Act[] = [];
    // The second one comes a little after.
    if (i) acts.push({ do: 'stand', seconds: 1.5 });
    let at = 0;
    const go = (to: number): void => { if (to > at + 0.1) { acts.push({ do: 'go', from: at, to }); at = to; } };
    const free = (d: number): boolean => !this.flights.some(([a, b]) => d > a - 0.6 && d < b + 0.6);
    const wander = (until: number): void => {
      for (let next = at + between(6, 10); next < until - 3; next = at + between(6, 11)) {
        while (!free(next) && next < until) next += 0.5;
        if (next >= until - 1) break;
        go(next);
        acts.push(Math.random() < 0.6 ? { do: 'peck', seconds: between(2.5, 5) } : { do: 'stand', seconds: between(1.5, 3.5) });
      }
      go(until);
    };
    wander(this.first);
    acts.push({ do: 'stand', seconds: i ? 0.4 : 1.9 });
    // One starts and the other one answers over it.
    if (i) acts.push({ do: 'stand', seconds: 2.4 });
    acts.push({ do: 'sing', seconds: this.song[1] - (i ? 1.2 : 0) });
    acts.push({ do: 'stand', seconds: 1.6 }, { do: 'peck', seconds: between(4, 7) });
    if (Math.random() < 0.5) acts.push({ do: 'stand', seconds: 1 }, { do: 'sing', seconds: this.song[1] });
    wander(this.long);
    return acts;
  }

  /** Where the way is after `d` metres, and where it goes to. */
  private at(d: number): { x: number; z: number; turn: number } {
    const [a, b, c] = this.line;
    const [from, to, u] = d <= this.first ? [a, b, d / this.first] : [b, c, (d - this.first) / (this.long - this.first)];
    return { x: from.x + (to.x - from.x) * u, z: from.z + (to.z - from.z) * u, turn: Math.atan2(to.x - from.x, to.z - from.z) };
  }

  update(time: number, dt: number): boolean {
    let left = 0;
    for (const w of this.walkers) {
      const { body, acts } = w;
      const act = acts[w.act];
      body.root.visible = act !== undefined;
      if (!act) continue;
      left++;
      w.since += dt;
      let lift = 0;
      let gesture: SeriemaGesture;
      if (act.do === 'go') {
        const { from, to } = act as Extract<Act, { do: 'go' }>;
        const over = this.flights.find(([a, b]) => w.along > a && w.along < b);
        w.along = Math.min(to, Math.max(from, w.along) + dt * (over ? 2.9 : PACE));
        if (over) {
          const u = Math.min(1, Math.max(0, (w.along - over[0]) / (over[1] - over[0])));
          lift = Math.sin(u * Math.PI) ** 0.8 * 1.75;
        }
        gesture = over ? 'flutter' : 'walk';
        if (w.along >= to) { w.act++; w.since = 0; }
      } else {
        gesture = act.do;
        if (act.do === 'sing' && w.since - dt <= 0) this.scene.say(this.song[0], w.side > 0 ? 0.55 : 0.42, body.root.position);
        if (w.since >= (act as Extract<Act, { seconds: number }>).seconds) { w.act++; w.since = 0; }
      }
      const { x, z, turn } = this.at(w.along);
      // Side by side. When they stop to sing they show themselves, a little turned to each other.
      const { eye } = this.scene;
      const want = w.along === this.first ? Math.atan2(eye.x - x, eye.z - z) - w.side * 0.9 : turn;
      const toward = (now: number, goal: number, rate: number): number => now + Math.atan2(Math.sin(goal - now), Math.cos(goal - now)) * (1 - Math.exp(-dt * rate));
      w.course = w.turn === null ? turn : toward(w.course, turn, 1.6);
      w.turn = w.turn === null ? want : toward(w.turn, want, 3.2);
      const [px, pz] = [x + Math.cos(w.course) * w.side, z - Math.sin(w.course) * w.side];
      body.root.position.set(px, height(px, pz) + lift, pz);
      body.root.rotation.y = w.turn;
      body.pose(gesture, time, PACE);
    }
    return left === 0;
  }

  dispose(): void {
    this.group.removeFromParent();
    for (const { body } of this.walkers) body.dispose();
  }
}

/** A pair that comes out of the woods, crosses the pasture or the open grass, sings together and leaves on the other side. */
export const seriemas: Kind = {
  name: 'seriemas',
  often: 1,
  come(scene) {
    const way = route(scene);
    return way && new Pair(scene, way);
  },
};
