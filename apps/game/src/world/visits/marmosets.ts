import * as THREE from 'three';
import { Marmoset } from '@paiol/gente-bichos';
import type { Voice } from '@paiol/musica';
import type { PlacedPiece, World } from '@paiol/sim';
import { clamp, lerp } from '../../core/random';
import { height, woodsEdge } from '../land';
import { Top } from './tops';
import type { Tree } from './trees';
import { between } from './visit';
import type { Kind, Scene, Visit } from './visit';
import { blocks, escape } from './ways';
import type { Way } from './ways';

/** How many trees they cross, and how wide a gap they jump, in metres between the leaves. */
const TREES = { least: 4, most: 8 } as const;
const JUMP = 3.4;
/** They run and rest over the leaves, not in them. */
const OVER = 0.16;
const PACE = 2.9;
/** How far from the middle of the picture they go to climb something, and how often they do when there is another way. */
const NEARBY = 30;
const RAIDS = 0.75;
const UP = new THREE.Vector3(0, 1, 0);
const RESTS: readonly Rest['do'][] = ['sit', 'eat', 'look', 'look', 'eat', 'call'];

/** `ups` is the way out of what is under them at each point, and `tree` a tree of the woods, that may bow. */
interface Run { readonly do: 'run'; readonly tree?: Tree; readonly line: readonly THREE.Vector3[]; readonly ups: readonly THREE.Vector3[]; readonly ends: readonly number[]; readonly pace: number }
interface Leap { readonly do: 'leap'; readonly tree?: Tree; readonly to?: Tree; readonly a: THREE.Vector3; readonly b: THREE.Vector3; readonly seconds: number }
interface Rest { readonly do: 'sit' | 'eat' | 'look' | 'call'; readonly tree?: Tree; readonly at: THREE.Vector3; readonly seconds: number; readonly face: number }
type Step = Run | Leap | Rest;
const lengthOf = (step: Step): number => (step.do === 'run' ? step.ends.at(-1)! / step.pace : step.seconds);

function running(line: readonly THREE.Vector3[], ups: readonly THREE.Vector3[], pace: number, tree?: Tree): Run[] {
  let sum = 0;
  const ends = line.map((p, i) => (sum += i ? p.distanceTo(line[i - 1]!) : 0));
  return sum > 0.05 ? [{ do: 'run', tree, line, ups, ends, pace }] : [];
}
const leaping = (a: THREE.Vector3, b: THREE.Vector3, tree?: Tree, to?: Tree): Leap => ({ do: 'leap', tree, to, a, b, seconds: 0.36 + a.distanceTo(b) * 0.1 });

const aim = (from: { x: number; z: number }, to: { x: number; z: number }): number => Math.atan2(to.x - from.x, to.z - from.z);
const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
const apart = (a: Tree, b: Tree): number => Math.hypot(a.x - b.x, a.z - b.z);
const gap = (a: Tree, b: Tree): number => apart(a, b) - (a.wide + b.wide) * 0.92;

/** A row of trees along the edge of the woods, on the far side of what the player looks at. Null when none of it would be seen. */
function route({ trees, at, eye, sees }: Scene): Tree[] | null {
  const back = Math.hypot(at.x - eye.x, at.z - eye.z) || 1;
  const [dx, dz] = [(at.x - eye.x) / back, (at.z - eye.z) / back];
  // Only the ones with nothing in front.
  const edge = trees.filter((t) => { const e = woodsEdge(t.x, t.z); return e > -1.5 && e < 4.5; });
  const ahead = edge.filter((t) => (t.x - at.x) * dx + (t.z - at.z) * dz > 2);
  // Close to the middle of the picture, and with some chance.
  const worth = (t: Tree): number => { const deep = (t.x - at.x) * dx + (t.z - at.z) * dz; return Math.abs((t.x - at.x) * dz - (t.z - at.z) * dx) * 1.3 + deep + Math.random() * 9; };
  const starts = ahead.filter((t) => sees(t.heart)).map((t) => ({ t, w: worth(t) })).sort((a, b) => a.w - b.w).slice(0, 6);
  let best: Tree[] = [];
  for (const { t } of starts) {
    const way = [t];
    for (const end of [0, 1]) {
      while (way.length < (end ? TREES.most : TREES.most / 2 + 1)) {
        const last = end ? way.at(-1)! : way[0]!;
        const before = end ? way.at(-2) : way[1];
        const next = edge.filter((o) => !way.includes(o) && gap(last, o) < JUMP && (!before || Math.abs(wrap(aim(last, o) - aim(before, last))) < 1.35))
          .sort((a, b) => gap(last, a) + woodsEdge(a.x, a.z) * 0.5 - gap(last, b) - woodsEdge(b.x, b.z) * 0.5)[0];
        if (!next) break;
        if (end) way.push(next); else way.unshift(next);
      }
    }
    if (way.length > best.length) best = way;
    if (best.length >= TREES.most) break;
  }
  if (best.length < TREES.least) return null;
  return Math.random() < 0.5 ? best : best.reverse();
}

/** Everything one of them does along the trees. Each one goes its own way over the leaves. */
function stepsFor(way: readonly Tree[], eye: THREE.Vector3, late: number, stops: ReadonlySet<number>): Step[] {
  const steps: Step[] = [];
  const own = between(-0.16, 0.16);
  const high = between(0.7, 1.05);
  const pace = PACE * between(0.9, 1.12);
  const over = (tree: Tree, p: THREE.Vector3): THREE.Vector3 => p.addScaledVector(tree.lean(p), OVER);
  const run = (tree: Tree, line: readonly THREE.Vector3[]): void => { steps.push(...running(line, line.map((p) => tree.lean(p)), pace, tree)); };
  let landing: THREE.Vector3 | null = null;
  way.forEach((tree, i) => {
    const front = aim(tree, eye);
    const side = (o: Tree | undefined, other: Tree | undefined): number => (o ? clamp(wrap(aim(tree, o) - front), -2.2, 2.2) : other ? -clamp(wrap(aim(tree, other) - front), -2, 2) : 0);
    const [from, to] = [side(way[i - 1], way[i + 1]), side(way[i + 1], way[i - 1])];
    const spot = (u: number): THREE.Vector3 => {
      // It comes up from one side, goes over the front of the crown and down to the other side.
      const lift = 0.42 + Math.sin(u * Math.PI) * (high - 0.42);
      return over(tree, tree.skin(front + lerp(from, to, u) + own, lift));
    };
    const n = 14;
    const line = Array.from({ length: n + 1 }, (_, k) => spot(k / n));
    // Leaves make a bumpy way: this evens it.
    for (let pass = 0; pass < 2; pass++) for (let k = 1; k < n; k++) line[k]!.lerp(line[k - 1]!.clone().add(line[k + 1]!).multiplyScalar(0.5), 0.5);
    if (landing) line[0]!.copy(landing);
    const middle = Math.round(n * between(0.36, 0.64));
    // Out from among the leaves at the start, and back in at the end.
    if (i === 0) line.splice(0, middle, tree.heart);
    if (i === way.length - 1) line.splice(-middle, middle, tree.heart);
    const rest = stops.has(i) && i > 0 && i < way.length - 1;
    if (!rest) run(tree, line);
    else {
      run(tree, line.slice(0, middle + 1));
      const what = RESTS[Math.floor(Math.random() * RESTS.length)]!;
      steps.push({ do: what, tree, at: line[middle]!, seconds: between(3, 7), face: front + between(-0.7, 0.7) });
      if (Math.random() < 0.45) steps.push({ do: what === 'eat' ? 'look' : 'eat', tree, at: line[middle]!, seconds: between(2, 4), face: front + between(-0.9, 0.9) });
      run(tree, line.slice(middle));
    }
    const next = way[i + 1];
    if (!next) return;
    const nextFront = aim(next, eye);
    const back = clamp(wrap(aim(next, tree) - nextFront), -2.2, 2.2);
    landing = over(next, next.skin(nextFront + back + own, 0.42));
    const a = line.at(-1)!;
    steps.push(leaping(a, landing, tree, next));
  });
  return waiting(steps, late);
}

/** The ones that come later wait where nobody sees them. */
const waiting = (steps: Step[], seconds: number): Step[] => [{ do: 'sit', at: new THREE.Vector3(), seconds, face: 0 }, ...steps];

/** Down from the woods to a tree or a roof of the player, and back. */
interface Raid { readonly top: Top; readonly coming: { readonly turn: number; readonly way: Way }; readonly leaving: { readonly turn: number; readonly way: Way }; readonly spots: readonly THREE.Vector3[] }

function raidOn({ world, at, eye, sees, topOf }: Scene): Raid | null {
  for (const top of Top.around(world, topOf, at, NEARBY)) {
    if (!sees(new THREE.Vector3(top.x, top.y, top.z))) continue;
    const block = blocks(world, 0.55, top.id);
    const from = Math.random() * 6.28;
    const ways = Array.from({ length: 18 }, (_, k) => from + (k / 18) * 6.28).flatMap((turn) => {
      // From the foot of the trunk, or from where they jump down.
      const out = top.tree ? 0.75 : top.foot(turn) + 1.9;
      const start = { x: top.x + Math.sin(turn) * out, z: top.z + Math.cos(turn) * out };
      const way = escape(start, turn, block);
      return way ? [{ turn, way }] : [];
    }).sort((a, b) => a.way.long - b.way.long);
    const coming = ways[0];
    if (!coming) continue;
    // Seen from where the player is: on the near side, or high up.
    const front = aim(top, eye);
    const spots: THREE.Vector3[] = [];
    for (let i = 0; i < 40 && spots.length < 8; i++) {
      const [a, r] = [front + between(-1.9, 1.9), Math.sqrt(Math.random()) * top.reach];
      const [x, z] = [top.x + Math.sin(a) * r, top.z + Math.cos(a) * r];
      const y = top.at(x, z);
      if (y !== null && y > height(x, z) + 1.6 && spots.every((s) => Math.hypot(s.x - x, s.z - z) > 0.8)) spots.push(new THREE.Vector3(x, y + 0.05, z));
    }
    if (spots.length < 4) continue;
    return { top, coming, leaving: ways[Math.floor(Math.random() * Math.min(4, ways.length))]!, spots };
  }
  return null;
}

function raidSteps({ top, coming, leaving, spots }: Raid, order: number, late: number): Step[] {
  const pace = PACE * between(0.92, 1.12);
  /** Over the ground from the foot of the top into the woods, jumping the fences. */
  const ground = ({ turn, way }: Raid['coming'], back: boolean): Step[] => {
    const side = between(-0.35, 0.35);
    const [from, to] = way.points;
    const point = (d: number): THREE.Vector3 => {
      const u = d / way.long;
      // Each one a little to its side, but all of them at the foot.
      const off = side * Math.min(1, d) + Math.sin(d * 0.9 + order) * 0.12 * Math.min(1, d);
      const [x, z] = [from.x + (to.x - from.x) * u + Math.cos(turn) * off, from.z + (to.z - from.z) * u - Math.sin(turn) * off];
      return new THREE.Vector3(x, height(x, z), z);
    };
    const parts: Step[] = [];
    let start = 0;
    const stretch = (end: number): void => {
      const n = Math.max(2, Math.ceil((end - start) / 0.6));
      const line = Array.from({ length: n + 1 }, (_, i) => point(start + ((end - start) * i) / n));
      if (back) line.reverse();
      parts.push(...running(line, line.map(() => UP), pace));
    };
    for (const [a, b] of way.flights) { stretch(a); parts.push(back ? leaping(point(b), point(a)) : leaping(point(a), point(b))); start = b; }
    stretch(way.long);
    return back ? parts.reverse() : parts;
  };
  /** Between two points of the top. */
  const across = (a: THREE.Vector3, b: THREE.Vector3): Step[] => {
    const n = Math.max(2, Math.ceil(Math.hypot(a.x - b.x, a.z - b.z) / 0.3));
    const line = Array.from({ length: n + 1 }, (_, i) => {
      const p = a.clone().lerp(b, i / n);
      const y = i && i < n ? top.at(p.x, p.z) : null;
      // Not down through a gap between the leaves.
      return y !== null && y > p.y - 1 ? p.setY(y + 0.05) : p;
    });
    for (let k = 1; k < n; k++) line[k]!.y = (line[k - 1]!.y + line[k]!.y * 2 + line[k + 1]!.y) / 4;
    return running(line, line.map((p) => top.lean(p.x, p.z)), pace * 0.85);
  };
  /** Up from the ground to a point of the top: along the trunk, or with a jump to the edge of the roof. */
  const climb = ({ turn, way: { points: [foot] } }: Raid['coming'], to: THREE.Vector3): Step[] => {
    const base = new THREE.Vector3(foot.x, height(foot.x, foot.z), foot.z);
    if (!top.tree) { const edge = top.edge(turn); return [leaping(base, edge), ...across(edge, to)]; }
    const out = new THREE.Vector3(Math.sin(turn), 0, Math.cos(turn));
    const trunk = base.clone().addScaledVector(out, -0.3);
    const fork = trunk.clone().setY(base.y + (top.y - base.y) * 0.62);
    return [...running([base, trunk.setY(base.y + 0.35), fork], [UP, out, out], pace * 0.8), ...running([fork, to], [out, UP], pace * 0.7)];
  };
  const reversed = (steps: Step[]): Step[] => steps.reverse().map((s) => (s.do === 'leap' ? leaping(s.b, s.a) : s.do === 'run' ? running([...s.line].reverse(), [...s.ups].reverse(), s.pace)[0]! : s));
  const mine = spots.map((_, i) => spots[(i * 2 + order) % spots.length]!).filter((s, i, all) => all.indexOf(s) === i).slice(0, 3 + Math.floor(Math.random() * 3));
  const steps: Step[] = [...ground(coming, true), ...climb(coming, mine[0]!)];
  mine.forEach((spot, i) => {
    if (i) steps.push(...across(mine[i - 1]!, spot));
    const what = top.tree && Math.random() < 0.6 ? 'eat' : RESTS[Math.floor(Math.random() * RESTS.length)]!;
    steps.push({ do: what, at: spot, seconds: between(3.5, 8), face: Math.random() * 1.6 - 0.8 + aim(top, spot) });
  });
  steps.push(...reversed(climb(leaving, mine.at(-1)!)), ...ground(leaving, false));
  return waiting(steps, late);
}

const TWITTERS: readonly Voice[] = ['sagui-1', 'sagui-2', 'sagui-3'];
const CHATTER: readonly Voice[] = ['sagui-4', 'sagui-5', 'sagui-6'];
/** The long one, for whoever is far. */
const WHISTLE: readonly Voice[] = ['sagui-7'];

/** `plan` finds the way. It takes a moment, so only one of them does it in each frame. */
interface Climber { readonly body: Marmoset; readonly little: Marmoset | null; readonly plan: () => Step[]; steps: readonly Step[] | null; step: number; since: number; turned: boolean }

class Troop implements Visit {
  readonly group = new THREE.Group();
  private readonly climbers: Climber[];
  private quiet = 2.5;
  /** Who still has something to say, and in how long. */
  private answers: { after: number; voices: readonly Voice[]; who: Climber }[] = [];
  private readonly basis = new THREE.Matrix4();
  private readonly want = new THREE.Quaternion();
  /** The piece they climb. */
  private readonly target: PlacedPiece | null;

  constructor(private readonly scene: Scene, going: { readonly way: readonly Tree[] } | { readonly raid: Raid }) {
    const { eye } = scene;
    const way = 'way' in going ? going.way : [];
    const count = 5 + Math.floor(Math.random() * 3);
    const carrier = 1 + Math.floor(Math.random() * (count - 1));
    // They stop together, more or less, as a band does.
    const stops = way.map((_, i) => i).filter((i) => i > 0 && i < way.length - 1 && Math.random() < 0.55);
    if (!stops.length) stops.push(Math.floor(way.length / 2));
    this.target = 'raid' in going ? scene.world.pieces[going.raid.top.id]! : null;
    let late = 0;
    this.climbers = Array.from({ length: count }, (_, i) => {
      const body = new Marmoset(i + Math.random(), i === count - 1 ? 1.5 : between(1.95, 2.15));
      const little = i === carrier ? new Marmoset(9.3, 1.05) : null;
      if (little) body.carry(little);
      if (i) late += between(0.8, 2);
      const mine = new Set(stops.filter(() => Math.random() < 0.85));
      this.group.add(body.root);
      const wait = late;
      body.root.visible = false;
      return { body, little, plan: () => ('raid' in going ? raidSteps(going.raid, i, wait) : stepsFor(way, eye, wait, mine)), steps: null, step: 0, since: 0, turned: false };
    });
  }

  update(time: number, dt: number): boolean {
    let left = 0;
    let planned = false;
    for (const c of this.climbers) {
      c.since += dt;
      if (!c.steps) {
        left++;
        if (planned) continue;
        planned = true;
        c.steps = c.plan();
      }
      const { steps } = c;
      let step = steps[c.step];
      while (step && c.since >= lengthOf(step)) { c.since -= lengthOf(step); step = steps[++c.step]; }
      c.body.root.visible = step !== undefined && c.step > 0;
      if (!step) continue;
      left++;
      if (!c.body.root.visible) continue;
      this.move(c, step, time, dt);
      c.little?.pose('ride', time);
    }
    if (left) this.talk(dt);
    return left === 0;
  }

  /** One calls and the others answer, each from its own place. */
  private talk(dt: number): void {
    const due = this.answers.filter((a) => (a.after -= dt) <= 0);
    this.answers = this.answers.filter((a) => a.after > 0);
    for (const { voices, who } of due) {
      if (who.body.root.visible) this.scene.say(voices[Math.floor(Math.random() * voices.length)]!, between(0.2, 0.32), who.body.root.position);
    }
    if ((this.quiet -= dt) > 0) return;
    const seen = this.climbers.filter((c) => c.body.root.visible).sort(() => Math.random() - 0.5);
    if (!seen.length) return;
    const caller = seen.find((c) => c.steps?.[c.step]?.do === 'call') ?? seen[0]!;
    const others = seen.filter((c) => c !== caller).slice(0, 1 + Math.floor(Math.random() * 3));
    let after = 0;
    this.answers.push({ after, voices: Math.random() < 0.2 ? WHISTLE : TWITTERS, who: caller });
    for (const who of others) {
      after += between(0.9, 2);
      this.answers.push({ after, voices: Math.random() < 0.3 ? TWITTERS : CHATTER, who });
    }
    this.quiet = after + between(4, 9);
  }

  stays(world: World): boolean { return this.target === null || world.pieces[this.target.id] === this.target; }

  private move(c: Climber, step: Step, time: number, dt: number): void {
    const { root } = c.body;
    const at = new THREE.Vector3();
    const ahead = new THREE.Vector3();
    let up: THREE.Vector3;
    let bow = step.tree?.share ?? 1;
    if (step.do === 'run') {
      const { line, ups, ends, pace } = step;
      const along = c.since * pace;
      const k = Math.max(1, ends.findIndex((e) => e >= along));
      const [a, b] = [line[k - 1]!, line[k]!];
      const u = clamp((along - ends[k - 1]!) / (ends[k]! - ends[k - 1]! || 1), 0, 1);
      at.lerpVectors(a, b, u);
      ahead.subVectors(b, a);
      up = ups[k - 1]!.clone().lerp(ups[k]!, u);
      c.body.pose('run', time, pace);
    } else if (step.do === 'leap') {
      const u = clamp(c.since / step.seconds, 0, 1);
      const rise = 0.35 + step.a.distanceTo(step.b) * 0.16;
      at.lerpVectors(step.a, step.b, u);
      at.y += 4 * rise * u * (1 - u);
      ahead.subVectors(step.b, step.a);
      ahead.y += 4 * rise * (1 - 2 * u) * 0.8;
      up = UP.clone();
      bow = lerp(bow, step.to?.share ?? 1, u);
      c.body.pose('leap', time);
    } else {
      at.copy(step.at);
      ahead.set(Math.sin(step.face), 0, Math.cos(step.face));
      up = UP.clone();
      c.body.pose(step.do, time);
    }
    // They go down with a tree that bows.
    if (step.tree && bow < 0.999) at.y = step.tree.y + (at.y - step.tree.y) * bow;
    root.position.copy(at);
    if (ahead.lengthSq() < 1e-8) return;
    // Front along the way, and the back away from the leaves.
    const z = ahead.normalize();
    const x = up.cross(z).normalize();
    const y = new THREE.Vector3().crossVectors(z, x);
    this.want.setFromRotationMatrix(this.basis.makeBasis(x, y, z));
    root.quaternion.slerp(this.want, c.turned ? 1 - Math.exp(-dt * 11) : 1);
    c.turned = true;
  }

  dispose(): void {
    this.group.removeFromParent();
    for (const { body, little } of this.climbers) { little?.dispose(); body.dispose(); }
  }
}

/** A band of `saguis`, one of them with a little one on its back. They go by along the edge of the woods, or come down to eat in a tree of the yard or to play on a roof. */
export const marmosets: Kind = {
  name: 'marmosets',
  often: 1,
  come(scene) {
    const row = (): Troop | null => { const way = route(scene); return way && new Troop(scene, { way }); };
    const raid = (): Troop | null => { const to = raidOn(scene); return to && new Troop(scene, { raid: to }); };
    return Math.random() < RAIDS ? raid() ?? row() : row() ?? raid();
  },
};
