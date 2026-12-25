import * as THREE from 'three';
import { buildBeast, drawYoke, FRAMES, HITCH, jointsOfBeast, LIMB, PARENTS } from './beast-body';
import type { Gear } from './beast-body';
import { Clay } from './clay';
import { COATS } from './coats';
import type { BeastKind, Coat } from './coats';
import { curled } from './curl';
import { hide, living, skeletonOf } from './rig';
import { stuff } from './tools';

export type BeastGesture = 'stand' | 'walk' | 'graze' | 'lie' | 'sleep' | 'sit' | 'drink' | 'stretch' | 'leap';

const shapes = new Map<string, THREE.BufferGeometry>();
function shapeOf(kind: BeastKind, coat: Coat, young: boolean, gear: readonly Gear[], plain: boolean): THREE.BufferGeometry {
  const key = `${kind} ${coat.name} ${young} ${gear.join()} ${plain}`;
  let shape = shapes.get(key);
  if (!shape) shapes.set(key, (shape = buildBeast(kind, coat, young, gear, plain)));
  return shape;
}

const balls = new Map<string, THREE.BufferGeometry>();
function ballOf(coat: Coat): THREE.BufferGeometry {
  let ball = balls.get(coat.name);
  if (!ball) balls.set(coat.name, (ball = curled(shapeOf('cat', coat, false, [], false))));
  return ball;
}

export interface BeastOptions {
  /** Which of `COATS[kind]`; any whole number. */
  readonly coat?: number;
  readonly young?: boolean;
  readonly gear?: readonly Gear[];
  readonly size?: number;
}

/** Numbers of a pose: body height, pitch and roll; neck; head; four legs, thigh and shin; tail. */
const N = 19;
const { sin, max, abs, PI } = Math;

/** Any four legged animal. One mesh. The front is +z and the origin is on the ground. */
export class Beast {
  readonly root = new THREE.Group();
  readonly body: THREE.SkinnedMesh;
  readonly bones: readonly THREE.Bone[];
  readonly size: number;
  private readonly now = new Float32Array(N);
  private readonly goal = new Float32Array(N);
  private readonly coat: Coat;
  private readonly young: boolean;
  private readonly gear: readonly Gear[];
  private last: number | null = null;
  private stride: number;
  private distant = false;
  /** A cat in a ball, from its first sleep on, and for how many seconds it has slept. */
  private ball: THREE.Mesh | null = null;
  private slept = 0;
  /** From 0 to 1 while it barks: the head goes up and the chest pushes, over any gesture. */
  voice = 0;

  /** `mood` tells animals apart in time, so that a herd does not chew in step. */
  constructor(readonly kind: BeastKind, { coat = 0, young = false, gear = [], size }: BeastOptions = {}, readonly mood = 0) {
    const coats: readonly Coat[] = COATS[kind];
    this.coat = coats[((coat % coats.length) + coats.length) % coats.length]!;
    this.young = young;
    this.gear = gear;
    this.size = size ?? (young ? 0.6 : 1);
    const frame = skeletonOf(jointsOfBeast(FRAMES[kind]), PARENTS);
    this.bones = frame.bones;
    this.body = living(shapeOf(kind, this.coat, young, gear, false), frame, FRAMES[kind].hip * 2.6, FRAMES[kind].hip * 1.2);
    this.root.add(this.body);
    this.root.scale.setScalar(this.size);
    this.stride = mood * 2.1;
    // The young have big heads and long legs.
    if (young) this.bones[LIMB.head]!.scale.setScalar(1.22);
  }

  /** Frees what is this one's own. The shapes stay, for they are shared. */
  dispose(): void {
    this.root.removeFromParent();
    this.body.skeleton.dispose();
  }

  set far(far: boolean) {
    if (far === this.distant) return;
    this.distant = far;
    this.body.geometry = shapeOf(this.kind, this.coat, this.young, this.gear, far);
  }

  /** Call it on every frame. `pace` is in metres per second. */
  pose(gesture: BeastGesture, t: number, pace = 0.5): void {
    const { goal, now, kind, mood } = this;
    const f = FRAMES[kind];
    const jump = this.last === null || t < this.last || t - this.last > 0.5;
    const dt = jump ? 0 : t - this.last!;
    this.last = t;
    const m = t + mood * 3.7;
    goal.fill(0);
    // Breath, ears of flies and the tail are never quite still.
    goal[0] = sin(m * 1.6) * 0.004 * f.hip;
    goal[4] = sin(m * 0.43) * 0.3 * max(0, sin(m * 0.21));
    goal[6] = sin(m * 0.61) * 0.22;
    goal[5] = 0.06;
    const flick = max(0, sin(m * 0.7)) ** 3;
    goal[16] = kind === 'dog' ? 0 : 0.05;
    goal[17] = sin(m * 3.1) * 0.45 * flick;
    goal[18] = sin(m * 3.1 - 0.9) * 0.6 * flick;
    if (kind === 'dog') { goal[17] = sin(m * 9) * 0.45 * (0.35 + flick); goal[18] = sin(m * 9 - 0.8) * 0.4; }
    if (kind === 'cat') { goal[17] = sin(m * 1.1) * 0.5; goal[18] = sin(m * 1.1 - 1) * 0.7; }
    switch (gesture) {
      case 'walk': {
        const long = 0.36;
        // As far as four feet cover in one turn.
        this.stride += (dt * pace * PI * 2) / (f.hip * this.size * 1.32);
        if (jump) this.stride = t * 5;
        [0.25, 0.75, 0, 0.5].forEach((phase, k) => {
          const u = ((((this.stride / (PI * 2) + phase) % 1) + 1) % 1);
          const ground = u < 0.62;
          const v = ground ? u / 0.62 : (u - 0.62) / 0.38;
          // A leg on the ground goes from front to back; in the air it folds and comes back.
          goal[8 + k * 2] = ground ? -long + 2 * long * v : long - 2 * long * v * v * (3 - 2 * v);
          goal[9 + k * 2] = ground ? 0 : sin(v * PI) * (k < 2 ? 0.95 : 0.7);
          if (k > 1) goal[8 + k * 2]! -= ground ? 0 : sin(v * PI) * 0.18;
        });
        goal[0]! += abs(sin(this.stride)) * 0.012 * f.hip;
        goal[2] = sin(this.stride) * 0.02;
        goal[3] = 0.1 + sin(this.stride * 2) * 0.045;
        goal[6] = 0;
        goal[4] = 0;
        break;
      }
      case 'graze':
      case 'drink': {
        const [neck, head] = f.graze;
        // Eats for a while, and lifts the head to look around while it chews.
        const up = gesture === 'graze' && sin(m * 0.33) > 0.72;
        goal[3] = up ? 0.12 : neck;
        goal[5] = up ? 0.05 + sin(m * 6) * 0.018 : head + sin(m * 3.2) * 0.05;
        goal[4] = up ? sin(m * 0.5) * 0.4 : sin(m * 0.45) * 0.16;
        goal[6] = up ? sin(m * 0.7) * 0.3 : 0;
        goal[1] = up ? 0 : 0.06;
        goal[8] = up ? 0 : -0.2;
        goal[10] = up ? 0 : 0.16;
        break;
      }
      case 'sleep':
      case 'lie': {
        const asleep = gesture === 'sleep';
        goal[0]! -= f.lie;
        for (const k of [0, 1]) { goal[8 + k * 2] = -1.38; goal[9 + k * 2] = kind === 'dog' ? 0.1 : 2.75; }
        for (const k of [2, 3]) { goal[8 + k * 2] = -1.15; goal[9 + k * 2] = 2.35; }
        if (kind === 'dog' || kind === 'cat') { goal[17] = asleep ? 0.9 : goal[17]!; goal[16] = -0.75; }
        if (asleep) { goal[3] = kind === 'dog' ? 1.15 : kind === 'cat' ? 1 : 0.75; goal[4] = 0.55; goal[5] = kind === 'dog' || kind === 'cat' ? -0.75 : -0.15; goal[6] = 0.2; } else goal[5] = 0.05 + (kind === 'cow' || kind === 'ox' ? sin(m * 5) * 0.02 : 0);
        if (asleep && kind === 'dog') {
          // On its side, in the sun.
          goal[0] = 0.1 - f.hip + sin(m * 1.6) * 0.004;
          goal[2] = 1.42;
          for (let k = 0; k < 4; k++) { goal[8 + k * 2] = k < 2 ? -0.35 - k * 0.25 : 0.1 + (k - 2) * 0.3; goal[9 + k * 2] = k < 2 ? 0.5 : 0.35; }
          goal[3] = 0.35; goal[4] = 0; goal[5] = 0.1; goal[6] = 0; goal[16] = -0.5; goal[17] = 0; goal[18] = max(0, sin(m * 0.4) - 0.9) * 5 * sin(m * 14);
        }
        break;
      }
      case 'sit': {
        const lift = kind === 'cat' ? 0.95 : 0.72;
        goal[1] = -lift;
        goal[0]! -= f.hip * 0.3;
        for (const k of [0, 1]) { goal[8 + k * 2] = lift; goal[9 + k * 2] = 0; }
        for (const k of [2, 3]) { goal[8 + k * 2] = -0.72; goal[9 + k * 2] = 1.55; }
        goal[3] = lift * 0.45;
        goal[5] = lift * 0.5;
        goal[16] = -0.7 + lift * 0.4;
        break;
      }
      case 'stretch': {
        // Hands forward and rump up, then back to its feet.
        goal[1] = 0.42;
        goal[0]! -= f.hip * 0.22;
        for (const k of [0, 1]) { goal[8 + k * 2] = -1.25; goal[9 + k * 2] = 0.1; }
        for (const k of [2, 3]) { goal[8 + k * 2] = -0.38; goal[9 + k * 2] = 0; }
        goal[3] = -0.55;
        goal[5] = -0.15;
        goal[4] = goal[6] = 0;
        goal[16] = 0.7;
        break;
      }
      case 'leap': {
        goal[1] = -0.3;
        for (const k of [0, 1]) { goal[8 + k * 2] = -0.95; goal[9 + k * 2] = 0.35; }
        for (const k of [2, 3]) { goal[8 + k * 2] = 0.8; goal[9 + k * 2] = 0.25; }
        goal[4] = goal[6] = 0;
        goal[3] = 0.1;
        goal[16] = 0.35;
        break;
      }
      default:
    }
    const ease = jump ? 1 : 1 - Math.exp(-dt * (gesture === 'walk' ? 11 : gesture === 'leap' ? 14 : 4));
    for (let i = 0; i < N; i++) now[i]! += (goal[i]! - now[i]!) * (i > 7 && i < 16 && gesture === 'walk' && !jump ? 1 - Math.exp(-dt * 20) : ease);
    const { bones } = this;
    const [y, pitch, roll, neckX, neckY, headX, headY] = now;
    bones[0]!.position.y = f.hip + y!;
    bones[0]!.rotation.set(pitch!, 0, roll!);
    bones[LIMB.neck]!.rotation.set(neckX!, neckY!, 0, 'YXZ');
    bones[LIMB.head]!.rotation.set(headX!, headY!, 0, 'YXZ');
    if (kind === 'cat') this.curl(gesture === 'sleep', jump ? 1 : dt, m);
    if (this.voice) {
      const v = this.voice;
      bones[0]!.position.y += v * 0.05 * f.hip;
      bones[0]!.rotation.x -= v * 0.07;
      bones[LIMB.neck]!.rotation.x -= v * 0.3;
      bones[LIMB.head]!.rotation.x -= v * 0.42;
    }
    // The neck stretches a little to reach the grass.
    const reach = 1 + 0.24 * Math.min(1, max(0, neckX! / f.graze[0])) * (f.graze[0] > 1.6 ? 1 : 0);
    bones[LIMB.head]!.position.set(0, (f.head[0] - f.neck[0]) * reach, (f.head[1] - f.neck[1]) * reach);
    for (let k = 0; k < 4; k++) {
      bones[LIMB.leg + k * 2]!.rotation.set(now[8 + k * 2]!, 0, 0);
      bones[LIMB.leg + k * 2 + 1]!.rotation.set(now[9 + k * 2]!, 0, 0);
    }
    bones[LIMB.tail]!.rotation.set(now[16]!, now[17]!, now[17]! * 0.6);
    bones[LIMB.tuft]!.rotation.set(0, now[18]! * 0.5, now[18]!);
  }

  /** Lies down first, and then closes into a ball that breathes slowly. */
  private curl(asleep: boolean, dt: number, m: number): void {
    this.slept = asleep ? this.slept + dt : 0;
    const round = this.slept > 0.7;
    if (round && !this.ball) {
      this.ball = new THREE.Mesh(ballOf(this.coat), hide);
      this.ball.castShadow = this.ball.receiveShadow = true;
      this.root.add(this.ball);
    }
    if (!this.ball) return;
    this.ball.visible = round;
    this.body.visible = !round;
    const close = Math.min(1, (this.slept - 0.7) * 4);
    this.ball.scale.set(1.12 - 0.12 * close, 1 + sin(m * 1.3) * 0.035, 1.25 - 0.25 * close);
  }
}

/** How far the pole goes down when nobody holds it up. */
const FALL = 0.42;
const yokes = new Map<number, THREE.BufferGeometry>();
function yokeShape(apart: number): THREE.BufferGeometry {
  let shape = yokes.get(apart);
  if (!shape) {
    const c = new Clay(3);
    drawYoke(c, apart);
    // It turns around the end of the pole.
    yokes.set(apart, (shape = c.geometry().translate(0, -HITCH.y, -HITCH.z)));
  }
  return shape;
}

/** Two oxen and their yoke, for the ox cart. The front of the cart goes at `HITCH`. */
export class OxTeam {
  static readonly HITCH = HITCH;
  readonly root = new THREE.Group();
  readonly oxen: readonly [Beast, Beast];
  private readonly yoke: THREE.Mesh;

  constructor(coats: readonly [number, number] = [0, 1], apart = 1.05) {
    this.oxen = [new Beast('ox', { coat: coats[0], gear: ['yoke'] }, 1), new Beast('ox', { coat: coats[1], gear: ['yoke'] }, 4)];
    this.oxen.forEach((ox, i) => { ox.root.position.x = (i ? 1 : -1) * (apart / 2); this.root.add(ox.root); });
    this.yoke = new THREE.Mesh(yokeShape(apart), stuff);
    this.yoke.position.set(0, HITCH.y, HITCH.z);
    this.yoke.castShadow = this.yoke.receiveShadow = true;
    this.root.add(this.yoke);
  }

  /** False sends the oxen away and leaves the pole on the ground, as after work. */
  set yoked(yoked: boolean) {
    for (const ox of this.oxen) ox.root.visible = yoked;
    this.yoke.rotation.x = yoked ? 0 : FALL;
  }

  /** They stand or walk together: under the yoke they cannot graze or lie down. */
  pose(walking: boolean, t: number, pace = 0.8): void {
    if (!this.oxen[0].root.visible) return;
    for (const ox of this.oxen) ox.pose(walking ? 'walk' : 'stand', t, pace);
  }

  /** Frees what is this one's own. The shapes stay, for they are shared. */
  dispose(): void {
    this.root.removeFromParent();
    for (const ox of this.oxen) ox.dispose();
  }
}
