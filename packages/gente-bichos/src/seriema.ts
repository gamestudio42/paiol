import * as THREE from 'three';
import { shadeOf } from './body';
import { between, Clay, smooth } from './clay';
import type { Paint } from './clay';
import { living, skeletonOf } from './rig';

/** `flutter` is the short flight that takes it over a fence. */
export type SeriemaGesture = 'stand' | 'walk' | 'peck' | 'sing' | 'flutter';

const COAT = '#b39a7c';
const BARS = '#94795c';
const BREAST = '#d9c5a4';
const BELLY = '#f1e6d0';
const LEG = '#e2705a';
const BILL = '#d8452f';
const SKIN = '#7fa9c4';
const DARK = '#3f332b';
const PUPIL = '#1c1512';

const B = { body: 0, neck: 1, nape: 2, head: 3, jaw: 4, legR: 5, shinR: 6, footR: 7, legL: 8, shinL: 9, footL: 10, wingR: 11, wingL: 12, tail: 13, crest: 14 } as const;
const PARENTS = [-1, 0, 1, 2, 3, 0, 5, 6, 0, 8, 9, 0, 0, 0, 3] as const;
const HIP = 0.52;
const v = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);
const leg = (x: number): THREE.Vector3[] => [v(x, 0.5, 0), v(x, 0.27, -0.025), v(x, 0.022, 0.0)];
const JOINTS: readonly THREE.Vector3[] = [v(0, HIP, 0), v(0, 0.585, 0.125), v(0, 0.735, 0.165), v(0, 0.885, 0.18), v(0, 0.886, 0.212), ...leg(-0.05), ...leg(0.05), v(-0.088, 0.6, 0.085), v(0.088, 0.6, 0.085), v(0, 0.565, -0.17), v(0, 0.912, 0.212)];

/** The seriema: long red legs, a red bill with a crest of thin feathers over it, blue around the eye. */
function build(plain: boolean): THREE.BufferGeometry {
  const c = new Clay(71, plain);
  const barred = (_x: number, y: number, z: number) => (Math.abs(((z * 0.9 + y) * 27) % 1) < 0.34 ? BARS : COAT);
  const body: Paint = (x, y, z) => (y < 0.485 ? BELLY : z > 0.1 && y < 0.57 ? BREAST : barred(x, y, z));
  c.skin(B.body, () => {
    c.tube([[0.575, -0.22, 0.03, 0.028], [0.555, -0.15, 0.068, 0.058, 0.055], [0.535, -0.04, 0.094, 0.078, 0.085], [0.54, 0.06, 0.09, 0.076, 0.085], [0.565, 0.125, 0.062, 0.056, 0.062], [0.59, 0.155, 0.036, 0.036, 0.04]], 10, body, { vary: 0.05 });
  });
  for (const s of [-1, 1] as const) {
    c.skin(s < 0 ? B.wingR : B.wingL, () => {
      const x = s * 0.09;
      const up = Math.PI / 2;
      c.loft([{ at: [x * 0.92, 0.585, 0.105], w: 0.012, f: 0.02, tilt: up }, { at: [x * 1.12, 0.57, 0.04], w: 0.024, f: 0.052, b: 0.058, tilt: up }, { at: [x * 1.1, 0.562, -0.07], w: 0.019, f: 0.048, b: 0.05, tilt: up }, { at: [x * 0.8, 0.568, -0.2], w: 0.008, f: 0.02, b: 0.018, tilt: up }], 7, barred, { vary: 0.05 });
      // The end of the long feathers, seen when it opens them.
      c.loft([{ at: [x * 1.0, 0.552, -0.1], w: 0.008, f: 0.02, b: 0.034, tilt: up }, { at: [x * 0.76, 0.555, -0.235], w: 0.005, f: 0.012, b: 0.016, tilt: up }], 5, DARK);
    });
  }
  c.skin(B.tail, () => {
    // Long feathers with a dark band and a white tip.
    for (let i = 0; i < 7; i++) {
      const a = (i - 3) * 0.075;
      const low = Math.abs(i - 3) * 0.008;
      const p = (u: number, d: number): [number, number, number] => [Math.sin(a) * u + d, 0.578 - low - u * 0.2, -0.17 - Math.cos(a) * u];
      const long = 0.34 - Math.abs(i - 3) * 0.022;
      for (const [from, to, paint] of [[0, 0.6, i % 2 ? COAT : shadeOf(COAT, -0.05)], [0.6, 0.88, DARK], [0.88, 1, BELLY]] as const) {
        const [w0, w1] = [0.02 + from * 0.008, 0.02 + to * 0.008];
        const [q, r, k, l] = [p(from * long, -w0), p(from * long, w0), p(to * long, w1), p(to * long, -w1)];
        c.triangles([...q, ...r, ...k, ...q, ...k, ...l], paint, 0.03);
      }
    }
  });
  c.skin((_x, y) => (y < 0.735 ? between(B.body, B.neck, smooth(0.55, 0.64, y)) : between(B.neck, B.nape, smooth(0.7, 0.8, y))), () => {
    c.tube([[0.545, 0.1, 0.06, 0.058], [0.61, 0.142, 0.043, 0.046], [0.68, 0.16, 0.032, 0.036], [0.76, 0.17, 0.027, 0.03], [0.83, 0.176, 0.026, 0.028], [0.89, 0.18, 0.026, 0.028]], 8, (_x, y, z) => (z > 0.165 && y > 0.56 ? BREAST : y > 0.6 && Math.abs((y * 30) % 1) < 0.25 ? shadeOf(COAT, -0.04) : COAT), { vary: 0.05 });
    // Loose feathers hang in front of the neck.
    c.fine(() => { for (let i = 0; i < 7; i++) { const [x, y] = [((i % 3) - 1) * 0.02, 0.63 + i * 0.022]; c.triangles([x - 0.011, y + 0.02, 0.19 - i * 0.0006, x + 0.011, y + 0.02, 0.19, x, y - 0.045, 0.211], shadeOf(BREAST, i % 2 ? -0.05 : 0.03)); } });
  });
  c.skin(B.head, () => {
    c.ball(0.038, COAT, 0, 0.9, 0.19, [0.84, 0.88, 1.15], 2, 0.04);
    for (const s of [-1, 1]) {
      c.ball(0.017, SKIN, s * 0.023, 0.904, 0.206, [0.55, 0.8, 1.15], 1, 0);
      c.ball(0.0085, PUPIL, s * 0.032, 0.905, 0.207, [0.5, 1, 1], 1, 0);
    }
    c.tube([[0.9, 0.215, 0.015, 0.012], [0.898, 0.245, 0.011, 0.01], [0.889, 0.272, 0.004, 0.005]], 6, BILL);
  });
  c.skin(B.jaw, () => { c.tube([[0.886, 0.21, 0.012, 0.006], [0.885, 0.24, 0.009, 0.005], [0.884, 0.262, 0.003, 0.003]], 5, shadeOf(BILL, -0.06)); });
  c.skin(B.crest, () => {
    for (let i = 0; i < 9; i++) {
      const a = (i - 4) * 0.17;
      const long = 0.105 - Math.abs(i - 4) * 0.004 + (i % 2) * 0.012;
      const lean = 0.012 + (i % 3) * 0.012;
      c.triangles([-0.007 + Math.sin(a) * 0.01, 0.905, 0.219, 0.007 + Math.sin(a) * 0.01, 0.905, 0.213, Math.sin(a) * long, 0.91 + Math.cos(a) * long, 0.212 - lean], i % 2 ? DARK : BARS, 0.03);
    }
  });
  for (const s of [-1, 1] as const) {
    const [hip, shin, foot] = s < 0 ? [B.legR, B.shinR, B.footR] : [B.legL, B.shinL, B.footL];
    const x = s * 0.05;
    c.skin((_x, y) => between(hip, shin, smooth(0.29, 0.255, y)), () => {
      c.tube([[0.53, 0, 0.044, 0.056, undefined, x], [0.45, -0.008, 0.03, 0.036, undefined, x], [0.375, -0.017, 0.014, 0.016, undefined, x]], 7, (_x, y) => (y > 0.46 ? BREAST : BELLY));
      c.beam([x, 0.4, -0.014], [x, 0.27, -0.025], 0.0105, LEG, 5);
      c.ball(0.0155, shadeOf(LEG, -0.05), x, 0.27, -0.025, [0.9, 1.1, 1], 0);
      c.beam([x, 0.27, -0.025], [x, 0.02, 0], 0.0095, LEG, 5);
    });
    c.skin(foot, () => {
      for (const a of [-0.5, 0, 0.5]) c.beam([x, 0.012, 0], [x + Math.sin(a) * 0.075, 0.007, Math.cos(a) * 0.08], 0.009, LEG, 4, 0.005);
      c.beam([x, 0.014, 0], [x, 0.01, -0.03], 0.007, LEG, 3, 0.004);
    });
  }
  return c.geometry();
}

const shapes: [THREE.BufferGeometry | null, THREE.BufferGeometry | null] = [null, null];
const shapeOf = (plain: boolean): THREE.BufferGeometry => (shapes[plain ? 1 : 0] ??= build(plain));

/** Body height, pitch and roll; neck, nape and head; head around; bill; two legs with thigh and shin; wings open and lifted; tail; crest. */
const N = 16;
const { sin, max, abs, PI } = Math;
const ALONG = new THREE.Vector3(0, 0, 1);
const UP = new THREE.Vector3(0, 1, 0);
const turned = new THREE.Quaternion();
/** Yelps in a second, as in the recording. */
const YELPS = 3;

/** The seriema. One mesh. The front is +z and the origin is on the ground. */
export class Seriema {
  readonly root = new THREE.Group();
  readonly body: THREE.SkinnedMesh;
  private readonly bones: readonly THREE.Bone[];
  private readonly now = new Float32Array(N);
  private readonly goal = new Float32Array(N);
  private last: number | null = null;
  private stride: number;

  constructor(readonly mood = 0, readonly size = 1.3) {
    const frame = skeletonOf(JOINTS, PARENTS);
    this.bones = frame.bones;
    this.body = living(shapeOf(false), frame, 0.95, 0.5);
    this.root.add(this.body);
    this.root.scale.setScalar(size);
    this.stride = mood * 1.9;
  }

  set far(far: boolean) { this.body.geometry = shapeOf(far); }

  /** Frees what is this one's own. The shape stays, for it is shared. */
  dispose(): void {
    this.root.removeFromParent();
    this.body.skeleton.dispose();
  }

  private spread(open: number, lift: number): void {
    for (const s of [-1, 1] as const) {
      const wing = this.bones[s < 0 ? B.wingR : B.wingL]!;
      wing.quaternion.setFromAxisAngle(ALONG, s * lift * Math.min(1, open * 1.3)).multiply(turned.setFromAxisAngle(UP, -s * open * 1.32)).multiply(turned.setFromAxisAngle(ALONG, -s * open * 1.45));
      wing.scale.setScalar(1 + open * 0.8);
    }
  }

  /** Call it on every frame. `pace` is in metres per second. */
  pose(gesture: SeriemaGesture, t: number, pace = 1.1): void {
    const { goal, now, bones, mood } = this;
    const jump = this.last === null || t < this.last || t - this.last > 0.5;
    const dt = jump ? 0 : t - this.last!;
    this.last = t;
    const m = t + mood * 2.7;
    goal.fill(0);
    let quick = 8;
    switch (gesture) {
      case 'walk': {
        const long = 0.52;
        this.stride = jump ? t * 6 : this.stride + (dt * pace * PI * 2) / (HIP * this.size * 1.75);
        for (const [k, phase] of [[8, 0], [10, 0.5]] as const) {
          const u = (((this.stride / (PI * 2) + phase) % 1) + 1) % 1;
          const ground = u < 0.58;
          const w = ground ? u / 0.58 : (u - 0.58) / 0.42;
          // In the air the knee goes up high and the toes hang: it walks as if the grass were wet.
          goal[k] = ground ? -long * 0.85 + 1.6 * long * w : long * 0.75 - 1.6 * long * w * w * (3 - 2 * w) - sin(w * PI) * 0.45;
          goal[k + 1] = ground ? 0 : sin(w * PI) * 1.15;
        }
        goal[0] = abs(sin(this.stride)) * 0.012;
        goal[2] = sin(this.stride) * 0.025;
        // The head stays behind and catches up.
        goal[3] = 0.1 + sin(this.stride * 2) * 0.09;
        goal[4] = -0.06 - sin(this.stride * 2) * 0.09;
        goal[14] = sin(this.stride * 2 + 1) * 0.04;
        quick = 24;
        break;
      }
      case 'peck': {
        const down = sin(m * 1.4) > -0.35 ? 1 : 0;
        goal[1] = down * 0.62;
        goal[3] = down * 1.15;
        goal[4] = down * 0.62;
        goal[5] = down * (-0.35 + max(0, sin(m * 7)) * 0.3);
        goal[6] = down ? 0 : Math.round(sin(m * 1.1) * 2) * 0.4;
        goal[14] = down * 0.25;
        quick = 7;
        break;
      }
      case 'sing': {
        // The head goes back until the bill points at the sky, and every yelp shakes it whole.
        const yelp = max(0, sin(m * PI * 2 * YELPS));
        goal[1] = -0.14;
        goal[3] = -0.2 - yelp * 0.05;
        goal[4] = -0.42 - yelp * 0.06;
        goal[5] = -0.72 + yelp * 0.1;
        goal[6] = sin(m * 0.8) * 0.16;
        goal[7] = 0.12 + yelp * 0.5;
        goal[12] = 0.05 + yelp * 0.05;
        goal[14] = -0.1 + yelp * 0.08;
        goal[15] = -0.35;
        quick = 20;
        break;
      }
      case 'flutter':
        goal[1] = -0.25;
        goal[3] = 0.35;
        goal[4] = 0.1;
        goal[8] = goal[10] = 0.55;
        goal[9] = goal[11] = 0.5;
        goal[12] = 1;
        goal[13] = 0.15 + sin(m * 24) * 0.8;
        goal[14] = 0.2;
        quick = 28;
        break;
      default:
        goal[0] = sin(m * 1.5) * 0.003;
        goal[3] = 0.04;
        goal[4] = -0.05;
        goal[5] = Math.round(sin(m * 0.7 + 1)) * 0.1;
        goal[6] = Math.round(sin(m * 0.85) * 2) * 0.45;
        goal[15] = sin(m * 0.6) * 0.15;
        quick = 11;
    }
    const ease = jump ? 1 : 1 - Math.exp(-dt * quick);
    // The neck takes its time even when the legs or the bill are quick.
    const slow = jump ? 1 : 1 - Math.exp(-dt * Math.min(quick, 9));
    for (let i = 0; i < N; i++) now[i]! += (goal[i]! - now[i]!) * (gesture === 'sing' && (i === 1 || (i > 2 && i < 7)) ? slow : ease);
    const at = (i: number): THREE.Bone => bones[i]!;
    const pitch = now[1]!;
    at(B.body).position.y = HIP + now[0]!;
    at(B.body).rotation.set(pitch, 0, now[2]!);
    at(B.neck).rotation.set(now[3]!, now[6]! * 0.25, 0, 'YXZ');
    at(B.nape).rotation.set(now[4]!, now[6]! * 0.25, 0, 'YXZ');
    at(B.head).rotation.set(now[5]!, now[6]! * 0.5, 0, 'YXZ');
    at(B.jaw).rotation.set(now[7]!, 0, 0);
    // Legs keep to the ground when the body tips.
    for (const [thigh, shin, foot, k] of [[B.legR, B.shinR, B.footR, 8], [B.legL, B.shinL, B.footL, 10]] as const) {
      at(thigh).rotation.set(now[k]! - pitch, 0, -now[2]!);
      at(shin).rotation.set(now[k + 1]!, 0, 0);
      at(foot).rotation.set(-now[k]! - now[k + 1]! * 0.6, 0, 0);
    }
    this.spread(max(0, now[12]!), now[13]!);
    at(B.tail).rotation.set(now[14]!, 0, 0);
    at(B.crest).rotation.set(now[15]!, 0, 0);
  }
}
