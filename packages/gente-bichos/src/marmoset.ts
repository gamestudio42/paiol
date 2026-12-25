import * as THREE from 'three';
import { shadeOf } from './body';
import { between, Clay, smooth } from './clay';
import type { Paint, Skin } from './clay';
import { EYE } from './colors';
import { living, skeletonOf } from './rig';

/** `ride` is for the little one on the back of a grown one. */
export type MarmosetGesture = 'run' | 'leap' | 'sit' | 'eat' | 'look' | 'call' | 'ride';

const FUR = '#b0a28e';
const BACK = '#94866f';
const BELLY = '#d6c7ad';
const HEAD = '#5b4a3e';
const FACE = '#d8b99a';
const TUFT = '#231e1c';
const WHITE = '#f6efe2';
const RING = ['#453d38', '#cfc4b2'] as const;
const HAND = '#6e5c4e';
const FRUIT = '#f2a02b';

const B = { hips: 0, chest: 1, head: 2, armR: 3, foreR: 4, armL: 5, foreL: 6, thighR: 7, shinR: 8, thighL: 9, shinL: 10, tail: 11, fruit: 16 } as const;
const TAIL = 5;
const PARENTS = [-1, 0, 1, 1, 3, 1, 5, 0, 7, 0, 9, 0, 11, 12, 13, 14, 4] as const;
/** Height of the hips, and the length of one piece of the tail. */
const HIP = 0.155;
const LINK = 0.105;
const v = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);
const JOINTS: readonly THREE.Vector3[] = [
  v(0, HIP, -0.09), v(0, 0.165, 0.03), v(0, 0.2, 0.125),
  v(-0.052, 0.15, 0.075), v(-0.056, 0.078, 0.07), v(0.052, 0.15, 0.075), v(0.056, 0.078, 0.07),
  v(-0.052, 0.145, -0.1), v(-0.06, 0.08, -0.07), v(0.052, 0.145, -0.1), v(0.06, 0.08, -0.07),
  ...Array.from({ length: TAIL }, (_, i) => v(0, 0.165, -0.15 - i * LINK)),
  v(-0.045, 0.012, 0.09),
];

/** The marmoset of the inland woods: dark head, black tufts, a white star on the forehead and rings along the tail. */
function build(plain: boolean): THREE.BufferGeometry {
  const c = new Clay(43, plain);
  const spine: Skin = (_x, _y, z) => between(B.hips, B.chest, smooth(-0.06, 0.06, z));
  // Thin pale bars across a grey back.
  const coat: Paint = (_x, y, z) => (y < 0.135 ? BELLY : z > 0.08 ? HEAD : Math.abs((z * 21) % 1) < 0.36 ? BELLY : y > 0.19 ? BACK : FUR);
  c.skin(spine, () => c.tube([[0.165, -0.165, 0.028, 0.026], [0.165, -0.12, 0.06, 0.05, 0.052], [0.165, -0.06, 0.062, 0.052, 0.058], [0.17, 0, 0.056, 0.05, 0.054], [0.172, 0.055, 0.06, 0.054, 0.058], [0.185, 0.1, 0.046, 0.044, 0.046], [0.198, 0.13, 0.036, 0.034]], 9, coat, { vary: 0.06 }));
  c.skin((_x, _y, z) => {
    const along = (-0.15 - z) / LINK - 0.5;
    const i = Math.max(0, Math.min(TAIL - 1, Math.floor(along)));
    return i >= TAIL - 1 ? [[B.tail + TAIL - 1, 1]] : between(B.tail + i, B.tail + i + 1, smooth(0, 1, along - i));
  }, () => {
    const rings = plain ? 9 : 17;
    for (let i = 0; i < rings; i++) {
      const at = (k: number): number => -0.14 - (k / rings) * TAIL * LINK * 1.04;
      const wide = (k: number): number => 0.021 + Math.sin(Math.min(1, k / rings + 0.12) * Math.PI) * 0.014;
      c.tube([[0.165, at(i), wide(i), wide(i)], [0.165, at(i + 1), wide(i + 1), wide(i + 1)]], 6, RING[i % 2]!, { vary: 0.05, open: i === rings - 1 ? 'start' : 'both' });
    }
  });
  c.skin(B.head, () => {
    c.ball(0.066, HEAD, 0, 0.222, 0.155, [0.95, 0.94, 1], 2, 0.05);
    c.ball(0.041, FACE, 0, 0.207, 0.196, [1, 0.86, 0.72], 1, 0.03);
    c.ball(0.019, shadeOf(FACE, -0.1), 0, 0.194, 0.222, [1.1, 0.8, 0.8], 1, 0.02);
    c.ball(0.0085, '#4a3630', 0, 0.2, 0.236, [1.2, 0.8, 0.7], 0, 0);
    c.ball(0.019, WHITE, 0, 0.247, 0.206, [1.15, 0.85, 0.6], 1, 0);
    for (const s of [-1, 1]) {
      c.ball(0.0135, EYE, s * 0.0215, 0.215, 0.2155, [0.9, 1.05, 0.7], 1, 0);
      c.fine(() => c.ball(0.004, WHITE, s * 0.0185, 0.22, 0.2255, [1, 1, 0.6], 0, 0));
      // The tuft opens like a fan in front of the ear.
      for (let i = 0; i < 7; i++) {
        const a = -0.55 + i * 0.27;
        const long = 0.068 - Math.abs(i - 3.4) * 0.006;
        const [ox, oy, oz] = [s * 0.054, 0.225, 0.152 - i * 0.003];
        const tip = [ox + s * Math.cos(a) * long, oy + Math.sin(a) * long + 0.01, oz - 0.018] as const;
        const [dx, dy] = [-Math.sin(a) * 0.014, Math.cos(a) * 0.014];
        c.triangles([ox + dx * s, oy - dy, oz + 0.008, ox - dx * s, oy + dy, oz + 0.008, ...tip, ox + dx * s, oy - dy, oz - 0.012, ox - dx * s, oy + dy, oz - 0.012, ...tip], TUFT, 0.03);
      }
    }
  });
  for (const s of [-1, 1] as const) {
    c.skin((_x, y) => between(s < 0 ? B.armR : B.armL, s < 0 ? B.foreR : B.foreL, smooth(0.095, 0.06, y)), () => {
      c.loft([{ at: [s * 0.046, 0.172, 0.072], w: 0.022, f: 0.028 }, { at: [s * 0.054, 0.12, 0.074], w: 0.018, f: 0.021 }, { at: [s * 0.056, 0.076, 0.07], w: 0.0145, f: 0.016 }, { at: [s * 0.056, 0.022, 0.08], w: 0.011, f: 0.012 }], 6, FUR);
      c.ball(0.016, HAND, s * 0.056, 0.011, 0.091, [0.9, 0.6, 1.35], 1);
    });
    c.skin((_x, y) => between(s < 0 ? B.thighR : B.thighL, s < 0 ? B.shinR : B.shinL, smooth(0.1, 0.062, y)), () => {
      c.loft([{ at: [s * 0.044, 0.175, -0.108], w: 0.027, f: 0.036 }, { at: [s * 0.056, 0.125, -0.09], w: 0.024, f: 0.031 }, { at: [s * 0.06, 0.08, -0.072], w: 0.0165, f: 0.019 }, { at: [s * 0.06, 0.022, -0.102], w: 0.0115, f: 0.013 }], 6, FUR);
      c.ball(0.018, HAND, s * 0.06, 0.011, -0.086, [0.85, 0.55, 1.6], 1);
    });
  }
  // Kept inside the hand, and big only while it eats.
  c.skin(B.fruit, () => { c.ball(0.03, FRUIT, -0.045, 0.012, 0.09, [1, 0.95, 1], 1); });
  return c.geometry();
}

const shapes: [THREE.BufferGeometry | null, THREE.BufferGeometry | null] = [null, null];
const shapeOf = (plain: boolean): THREE.BufferGeometry => (shapes[plain ? 1 : 0] ??= build(plain));

/** Hips: height, pitch and roll; chest; head around x, y and z; arms and forearms; thighs and shins; tail up, sideways and curl; limbs outwards. */
const N = 19;
const { sin, max, PI } = Math;

/** A marmoset, the sagui. One mesh. The front is +z and the origin is on what it stands on. */
export class Marmoset {
  readonly root = new THREE.Group();
  readonly body: THREE.SkinnedMesh;
  private readonly bones: readonly THREE.Bone[];
  private readonly now = new Float32Array(N);
  private readonly goal = new Float32Array(N);
  private last: number | null = null;
  private stride: number;

  /** `mood` tells them apart in time. Bigger than in nature, or nobody would see it from up there. */
  constructor(readonly mood = 0, readonly size = 1.75) {
    const frame = skeletonOf(JOINTS, PARENTS);
    this.bones = frame.bones;
    this.body = living(shapeOf(false), frame, 0.85, 0.15);
    this.root.add(this.body);
    this.root.scale.setScalar(size);
    this.stride = mood * 1.7;
    // The young have bigger heads.
    if (size < 1.2) this.bones[B.head]!.scale.setScalar(1.25);
  }

  /** Puts a little one on its back. Pose it as `ride`. */
  carry(little: Marmoset): void {
    little.root.scale.setScalar(little.size / this.size);
    little.root.position.set(0, 0.028, 0.045);
    this.bones[B.hips]!.add(little.root);
  }

  set far(far: boolean) { this.body.geometry = shapeOf(far); }

  /** Frees what is this one's own. The shape stays, for it is shared. */
  dispose(): void {
    this.root.removeFromParent();
    this.body.skeleton.dispose();
  }

  /** Call it on every frame. `pace` is in metres per second. */
  pose(gesture: MarmosetGesture, t: number, pace = 2.4): void {
    const { goal, now, bones, mood } = this;
    const jump = this.last === null || t < this.last || t - this.last > 0.5;
    const dt = jump ? 0 : t - this.last!;
    this.last = t;
    const m = t + mood * 2.9;
    goal.fill(0);
    let quick = 10;
    let fruit = 0;
    // The head turns in small jumps, as of whoever minds everything.
    const glance = (rate: number): number => Math.round(sin(m * rate) * 1.6 + sin(m * rate * 0.37 + 1)) * 0.42;
    switch (gesture) {
      case 'run': {
        // It gallops: hands together, then feet together, and the back opens and closes.
        this.stride = jump ? t * 13 : this.stride + (dt * pace * PI * 2) / (0.52 * this.size);
        const a = this.stride;
        goal[0] = max(0, sin(a + 0.6)) * 0.03;
        goal[1] = sin(a) * 0.14;
        goal[3] = -sin(a + 0.4) * 0.26;
        goal[4] = -0.1 + sin(a) * 0.1;
        for (const [k, late] of [[7, 0], [9, 0.35]] as const) { goal[k] = -0.1 + sin(a + late) * 0.95; goal[k + 1] = -max(0, sin(a + late + 1.7)) * 0.9; }
        for (const [k, late] of [[11, 0], [13, 0.35]] as const) { goal[k] = -0.15 - sin(a + late + 0.5) * 0.85; goal[k + 1] = 0.25 + max(0, -sin(a + late + 1.9)) * 0.9; }
        goal[15] = 0.16 + sin(a - 0.8) * 0.1;
        goal[17] = 0.12;
        quick = 30;
        break;
      }
      case 'leap':
        goal[1] = -0.06;
        goal[3] = -0.12;
        goal[4] = -0.28;
        goal[7] = goal[9] = -1.45;
        goal[8] = goal[10] = 0.12;
        goal[11] = goal[13] = 1.25;
        goal[12] = goal[14] = 0.35;
        goal[15] = 0.22;
        goal[17] = 0.1;
        goal[18] = 0.24;
        quick = 16;
        break;
      case 'ride':
        goal[0] = -0.075;
        goal[4] = 0.05 + sin(m * 0.8) * 0.08;
        goal[5] = glance(0.7);
        goal[7] = goal[9] = -0.5;
        goal[11] = goal[13] = -0.3;
        goal[18] = 1;
        goal[15] = 0.1;
        goal[16] = 0.5;
        goal[17] = 0.4;
        break;
      default: {
        // Sitting: the body upright, and the feet in front.
        const eats = gesture === 'eat';
        const calls = gesture === 'call';
        goal[0] = -0.105;
        goal[1] = -0.92;
        goal[3] = eats ? 0.18 : calls ? -0.12 : 0.08;
        goal[4] = 0.74 + (eats ? 0.12 + sin(m * 11) * 0.05 : calls ? -0.34 : sin(m * 0.8) * 0.1);
        goal[5] = eats ? glance(0.6) * 0.35 : calls ? sin(m * 0.9) * 0.3 : glance(1.15);
        goal[6] = gesture === 'look' ? Math.round(sin(m * 0.8 + 2)) * 0.24 : 0;
        goal[7] = goal[9] = eats ? -0.32 : 0.42;
        goal[8] = goal[10] = eats ? -1.75 : -0.25;
        goal[11] = goal[13] = -0.62;
        goal[12] = goal[14] = 1.35;
        // The tail lies behind, curls a little to one side, and swings.
        goal[15] = 0.98;
        goal[16] = sin(m * 0.9) * 0.1 + (mood % 2 > 1 ? 0.2 : -0.2);
        goal[17] = 0.05;
        // Both hands to the mouth.
        goal[18] = eats ? -0.6 : 0;
        fruit = eats ? 1 : 0;
      }
    }
    const ease = jump ? 1 : 1 - Math.exp(-dt * quick);
    for (let i = 0; i < N; i++) now[i]! += (goal[i]! - now[i]!) * ease;
    const at = (i: number): THREE.Bone => bones[i]!;
    at(B.hips).position.y = HIP + now[0]!;
    at(B.hips).rotation.set(now[1]!, 0, now[2]!);
    at(B.chest).rotation.set(now[3]!, 0, 0);
    at(B.head).rotation.set(now[4]!, now[5]!, now[6]!, 'YXZ');
    const out = now[18]! * 0.8;
    at(B.armR).rotation.set(now[7]!, 0, -out);
    at(B.foreR).rotation.set(now[8]!, 0, 0);
    at(B.armL).rotation.set(now[9]!, 0, out);
    at(B.foreL).rotation.set(now[10]!, 0, 0);
    const wide = max(0, out);
    at(B.thighR).rotation.set(now[11]!, 0, -wide);
    at(B.shinR).rotation.set(now[12]!, 0, 0);
    at(B.thighL).rotation.set(now[13]!, 0, wide);
    at(B.shinL).rotation.set(now[14]!, 0, 0);
    // A wave goes down the tail.
    for (let i = 0; i < TAIL; i++) {
      const wave = sin((gesture === 'run' ? this.stride * 0.5 : m * 1.3) - i * 0.75) * 0.09;
      at(B.tail + i).rotation.set((i ? now[17]! : now[15]!) + (gesture === 'run' ? wave : 0), now[16]! * (i ? 1 : 0.6) + wave, 0);
    }
    at(B.fruit).scale.setScalar(max(0.01, fruit));
  }
}
