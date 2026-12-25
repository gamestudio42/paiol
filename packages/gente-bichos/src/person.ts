import * as THREE from 'three';
import { buildBody } from './body';
import type { Clay } from './clay';
import { GESTURES } from './gestures';
import type { Gesture, Moment } from './gestures';
import { lookKey } from './looks';
import type { Look } from './looks';
import { living, personSkeleton, RIGS } from './rig';
import type { Rig } from './rig';
import { NUMBERS, Stance } from './stance';
import { toolMesh } from './tools';
import type { Tool } from './tools';

/** The whole body is this much bigger than its measures, as in the game. */
const SIZE = 1.06;
/** Seconds from one gesture to another. */
const TURN = 0.38;
/** Hips of someone sitting on a bench or a chair of the game, in metres. */
const SEAT = 0.55;

const shapes = new Map<string, THREE.BufferGeometry>();
/** Something modelled onto the body, that only some looks have. */
export interface Extra { readonly key: string; draw(c: Clay, rig: Rig): void }

function shapeOf(look: Look, plain: boolean, extra?: Extra): THREE.BufferGeometry {
  // Size belongs to the whole person, so who only grew keeps the same shape.
  const key = `${plain} ${extra?.key ?? ''} ${lookKey({ ...look, scale: 1 })}`;
  let shape = shapes.get(key);
  if (!shape) shapes.set(key, (shape = buildBody(look, plain, extra?.draw)));
  return shape;
}

export interface Way {
  /** How much they walk, 0..1. `walk` is always 1. */
  step?: number;
  /** Metres per second, so that the feet do not slide. */
  pace?: number;
  /** Height of the hips when sitting, in metres. */
  seat?: number;
}

/** Someone. One mesh for the body and one for what is in the hand. The front is +z and the origin is on the ground. */
export class Person {
  readonly root = new THREE.Group();
  readonly body: THREE.SkinnedMesh;
  readonly bones: readonly THREE.Bone[];
  readonly rig: Rig;
  /** The shoulder that carries: -1 is the right one. */
  carries: -1 | 1 = -1;
  private readonly stance: Stance;
  private readonly before = new Float32Array(NUMBERS);
  private readonly shown = new Float32Array(NUMBERS);
  private readonly tools = new Map<Tool, THREE.Mesh>();
  private tool: Tool | null = null;
  private gesture: Gesture | null = null;
  private changed = 1;
  private last: number | null = null;
  private stride: number;
  private distant = false;

  /** `mood` is any whole number: it tells apart how people rest. */
  constructor(private look: Look, readonly mood = 0, private readonly extra?: Extra) {
    this.rig = RIGS[look.body];
    this.stance = new Stance(this.rig);
    const frame = personSkeleton(this.rig);
    this.bones = frame.bones;
    this.body = living(shapeOf(look, false, extra), frame, 1.5, 0.85);
    this.root.add(this.body);
    this.root.scale.setScalar(this.scale);
    this.stride = mood * 1.7;
  }

  /** Frees what is this one's own. The shapes stay, for they are shared. */
  dispose(): void {
    this.root.removeFromParent();
    this.body.skeleton.dispose();
  }

  get scale(): number {
    return (this.look.scale ?? 1) * SIZE;
  }

  get clothes(): Look { return this.look; }

  /** Changes clothes. The body has to be the same. Clothes already worn by anyone cost nothing. */
  wear(look: Look): void {
    if (look === this.look) return;
    this.look = look;
    this.body.geometry = shapeOf(look, this.distant, this.extra);
    this.root.scale.setScalar(this.scale);
  }

  /** Far away, a third of the triangles is enough. */
  set far(far: boolean) {
    if (far === this.distant) return;
    this.distant = far;
    this.body.geometry = shapeOf(this.look, far, this.extra);
  }

  /** Takes a tool in hand, or puts down the one it has. */
  hold(tool: Tool | null): void {
    if (tool === this.tool) return;
    if (this.tool) this.tools.get(this.tool)!.visible = false;
    this.tool = tool;
    // The hands go to the new tool in the same easy way as to a new gesture.
    this.ease();
    if (!tool) return;
    let mesh = this.tools.get(tool);
    if (!mesh) {
      mesh = toolMesh(tool);
      this.root.add(mesh);
      this.tools.set(tool, mesh);
    }
    mesh.visible = true;
  }

  private ease(): void {
    this.before.set(this.shown);
    this.changed = 0;
  }

  /** Call it on every frame. Going from one gesture to another takes a moment; the first one, and a jump in time, do not. */
  pose(gesture: Gesture, t: number, { step = gesture === 'walk' ? 1 : 0, pace = 1.5, seat = SEAT }: Way = {}): void {
    const dt = this.last === null ? 0 : t - this.last;
    const jump = this.last === null || dt < 0 || dt > 0.5;
    this.last = t;
    if (gesture !== this.gesture) {
      this.gesture = gesture;
      this.ease();
    }
    this.changed = jump ? 1 : Math.min(1, this.changed + dt / TURN);
    const { stance, look, scale } = this;
    // Two steps cover what a foot goes back over on the ground.
    this.stride += (Math.max(0, dt) * pace * Math.PI * 2) / (0.89 * stance.low * scale);
    const moment: Moment = { t, stride: jump ? t * 8.5 : this.stride, step, tool: this.tool, mood: this.mood, skirt: look.skirt !== undefined, seat: seat / scale, scale, carries: this.carries };
    if (jump) this.stride = moment.stride;
    stance.now[29] = -0.2;
    GESTURES[gesture](stance, moment);
    if (this.changed < 1) {
      const k = this.changed * this.changed * (3 - 2 * this.changed);
      for (let i = 0; i < NUMBERS; i++) stance.now[i] = this.before[i]! + (stance.now[i]! - this.before[i]!) * k;
    }
    this.shown.set(stance.now);
    stance.apply(this.bones, this.tool ? this.tools.get(this.tool)! : null);
  }
}
