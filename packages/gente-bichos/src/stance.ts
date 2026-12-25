import * as THREE from 'three';
import { smooth } from './clay';
import { BONE } from './rig';
import type { Rig, Side } from './rig';

/** Where each number of a stance is. Feet are the ankles; hands, feet and tool are in the space of the whole person. */
const HIPS = 0;
const HIPS_TURN = 3;
const CHEST = 6;
const HEAD = 9;
const HAND = { [-1]: 12, 1: 16 } as Record<Side, number>;
const FOOT = { [-1]: 20, 1: 24 } as Record<Side, number>;
const KNEES = 28;
const TOOL = 29;
export const NUMBERS = 35;

const euler = new THREE.Euler();
const down = new THREE.Vector3(0, -1, 0);
const reach = new THREE.Vector3();
const bend = new THREE.Vector3();
const joint = new THREE.Vector3();
const inverse = new THREE.Quaternion();
const one = new THREE.Vector3(1, 1, 1);

/**
 * How a person stands, in a few numbers: hips, chest, head, hands, feet and tool. Going from one gesture to
 * another is then only going from some numbers to others, and arms and legs find their own way to the hands and feet.
 */
export class Stance {
  readonly now = new Float32Array(NUMBERS);
  private readonly hips = new THREE.Matrix4();
  private readonly chest = new THREE.Matrix4();
  private readonly tool = new THREE.Matrix4();
  private readonly back = new THREE.Matrix4();
  private readonly q = new THREE.Quaternion();
  private readonly foot = new THREE.Quaternion();
  private readonly v = new THREE.Vector3();
  /** How much taller or shorter than an adult the body is. */
  readonly low: number;
  readonly small: number;

  constructor(readonly rig: Rig) {
    this.low = rig.hip / 0.8;
    this.small = rig.shoulder.y / 0.42;
  }

  /** Upright, arms down, feet on the ground. */
  stand(spread = 0.02): this {
    const { rig, now } = this;
    now.fill(0);
    now[HIPS + 1] = rig.hip - 0.006;
    for (const s of [-1, 1] as const) this.step(s, rig.legX + spread, 0, 0);
    this.frame();
    this.near(-1, 0.232, -0.055, 0.035).near(1, 0.232, -0.055, 0.035);
    return this;
  }

  /** Moves the hips from where they stand. */
  sink(down: number, z = 0, x = 0): this {
    this.now[HIPS] = x;
    this.now[HIPS + 1] = this.rig.hip - down;
    this.now[HIPS + 2] = z;
    return this;
  }

  /** Leans hips and chest, in radians: forward, around and to the side. Call it before placing the hands. */
  lean(hips: readonly [number, number?, number?], chest: readonly [number, number?, number?] = [0], head: readonly [number, number?, number?] = [0]): this {
    ([[HIPS_TURN, hips], [CHEST, chest], [HEAD, head]] as const).forEach(([at, [x, y = 0, z = 0]]) => { this.now[at] = x; this.now[at + 1] = y; this.now[at + 2] = z; });
    this.frame();
    return this;
  }

  look(down: number, around = 0, tilt = 0): this {
    this.now[HEAD] = down;
    this.now[HEAD + 1] = around;
    this.now[HEAD + 2] = tilt;
    return this;
  }

  /** A foot: how far to its side, forward, up, and how much the toes point down. */
  step(side: Side, x: number, z: number, up = 0, toes = 0): this {
    this.now.set([side * x, this.rig.ankle + up, z, toes], FOOT[side]);
    return this;
  }

  knees(out: number): this {
    this.now[KNEES] = out;
    return this;
  }

  /** A hand measured on the chest: how far to its own side, above the hips and forward. It moves with the body. */
  near(side: Side, x: number, y: number, z: number, elbow = 0.35): this {
    const { v, small, rig } = this;
    v.set(side * x * (rig.shoulder.x / 0.186), y * small - rig.waist, z * small).applyMatrix4(this.chest);
    this.now.set([v.x, v.y, v.z, elbow], HAND[side]);
    return this;
  }

  /** A hand in the space of the person, whatever the body does. */
  hand(side: Side, x: number, y: number, z: number, elbow = 0.35): this {
    this.now.set([x, y, z, elbow], HAND[side]);
    return this;
  }

  /** The tool in the space of the person. `pitch` points its working end down. */
  hold(x: number, y: number, z: number, pitch = 0, yaw = 0, roll = 0): this {
    this.now.set([x, y, z, pitch, yaw, roll], TOOL);
    this.tool.compose(this.v.set(x, y, z), this.q.setFromEuler(euler.set(pitch, yaw, roll, 'YXZ')), one);
    return this;
  }

  /** The tool measured on the chest, as hands are in `near`; its turn still belongs to the person. */
  holdNear(x: number, y: number, z: number, pitch = 0, yaw = 0, roll = 0): this {
    const { v, small, rig } = this;
    v.set(x, y * small - rig.waist, z * small).applyMatrix4(this.chest);
    return this.hold(v.x, v.y, v.z, pitch, yaw, roll);
  }

  /** A hand on the tool, this far along it. */
  grip(side: Side, along: number, elbow = 0.5): this {
    const { v } = this;
    v.set(0, 0, along).applyMatrix4(this.tool);
    return this.hand(side, v.x, v.y, v.z, elbow);
  }

  /** The tool where a hand is. */
  inHand(side: Side, pitch = 0, yaw = 0, roll = 0): this {
    const at = HAND[side];
    return this.hold(this.now[at]!, this.now[at + 1]!, this.now[at + 2]!, pitch, yaw, roll);
  }

  private frame(): void {
    const { now, hips, chest, q, v, rig } = this;
    hips.compose(v.set(now[0]!, now[1]!, now[2]!), q.setFromEuler(euler.set(now[3]!, now[4]!, now[5]!, 'YXZ')), one);
    chest.compose(v.set(0, rig.waist, 0), q.setFromEuler(euler.set(now[6]!, now[7]!, now[8]!, 'YXZ')), one).premultiply(hips);
  }

  /** Puts the bones and the tool where the numbers say. */
  apply(bones: readonly THREE.Bone[], tool: THREE.Object3D | null): void {
    const { now, rig, v } = this;
    this.frame();
    bones[BONE.hips]!.position.set(now[0]!, now[1]!, now[2]!);
    bones[BONE.hips]!.rotation.set(now[3]!, now[4]!, now[5]!, 'YXZ');
    bones[BONE.chest]!.rotation.set(now[6]!, now[7]!, now[8]!, 'YXZ');
    bones[BONE.head]!.rotation.set(now[9]!, now[10]!, now[11]!, 'YXZ');
    if (tool) {
      tool.position.set(now[TOOL]!, now[TOOL + 1]!, now[TOOL + 2]!);
      tool.rotation.set(now[TOOL + 3]!, now[TOOL + 4]!, now[TOOL + 5]!, 'YXZ');
    }
    this.back.copy(this.chest).invert();
    for (const s of [-1, 1] as const) {
      const at = HAND[s];
      v.set(now[at]!, now[at + 1]!, now[at + 2]!).applyMatrix4(this.back);
      v.x -= s * rig.shoulder.x;
      v.y -= rig.shoulder.y - rig.waist;
      const [upper, lower] = s < 0 ? [BONE.armR, BONE.foreR] : [BONE.armL, BONE.foreL];
      limb(bones[upper]!, bones[lower]!, v, rig.arm, rig.fore, bend.set(s * now[at + 3]!, -0.8, -0.5));
    }
    this.back.copy(this.hips).invert();
    for (const s of [-1, 1] as const) {
      const at = FOOT[s];
      v.set(now[at]!, now[at + 1]!, now[at + 2]!).applyMatrix4(this.back);
      v.x -= s * rig.legX;
      const [upper, lower, foot] = s < 0 ? [BONE.thighR, BONE.shinR, BONE.footR] : [BONE.thighL, BONE.shinL, BONE.footL];
      limb(bones[upper]!, bones[lower]!, v, rig.thigh, rig.shin, bend.set(s * (0.12 + now[KNEES]!), 0.2, 1));
      // Cloth swings less than the leg under it, and hangs from the knee of who sits.
      v.set(0, -1, 0).applyQuaternion(bones[upper]!.quaternion);
      const lean = now[HIPS_TURN]!;
      const swing = lean - Math.atan2(v.z, -v.y);
      const spread = Math.atan2(v.x, Math.hypot(v.y, v.z));
      const lifted = smooth(0.55, 1.15, Math.abs(swing));
      const cloth = swing * (0.42 + lifted * 0.58);
      const [skirt, hem] = s < 0 ? [BONE.skirtR, BONE.hemR] : [BONE.skirtL, BONE.hemL];
      bones[skirt]!.rotation.set(cloth - lean, 0, spread * 0.8);
      bones[hem]!.rotation.set(-cloth * (0.35 + lifted * 0.55), 0, 0);
      // The sole keeps its own angle to the ground.
      this.foot.copy(bones[BONE.hips]!.quaternion).multiply(bones[upper]!.quaternion).multiply(bones[lower]!.quaternion).invert();
      bones[foot]!.quaternion.copy(this.foot).multiply(this.q.setFromEuler(euler.set(now[at + 3]!, s * (0.12 + now[KNEES]! * 0.6), 0, 'YXZ')));
    }
  }
}

/** Two bones that reach for a point. `towards` is where the elbow or the knee goes. */
function limb(upper: THREE.Bone, lower: THREE.Bone, to: THREE.Vector3, a: number, b: number, towards: THREE.Vector3): void {
  reach.copy(to);
  const far = Math.min(Math.max(reach.length(), Math.abs(a - b) + 0.02), a + b - 0.002);
  reach.normalize();
  towards.addScaledVector(reach, -towards.dot(reach)).normalize();
  const along = (a * a - b * b + far * far) / (2 * far);
  joint.copy(reach).multiplyScalar(along).addScaledVector(towards, Math.sqrt(Math.max(0, a * a - along * along)));
  reach.multiplyScalar(far).sub(joint).normalize();
  upper.quaternion.setFromUnitVectors(down, joint.normalize());
  lower.quaternion.setFromUnitVectors(down, reach.applyQuaternion(inverse.copy(upper.quaternion).invert()));
}
