import * as THREE from 'three';
import { shadeOf } from './body';
import { between, Clay, smooth } from './clay';
import type { Paint, Skin } from './clay';
import { EYE } from './colors';
import { living, skeletonOf } from './rig';

export type BirdKind = 'hen' | 'rooster' | 'chick' | 'duck' | 'guinea' | 'turkey' | 'dove' | 'finch' | 'kiskadee';
export type BirdGesture = 'stand' | 'walk' | 'peck' | 'roost' | 'flap' | 'fly' | 'sing';

interface Feathers { readonly name: string; readonly body: string; readonly wing: string; readonly neck?: string; readonly tail?: string; readonly breast?: string; /** Bars or dots of this colour. */ readonly marks?: string; readonly beak?: string; readonly leg?: string }
export const FEATHERS: Readonly<Record<BirdKind, readonly Feathers[]>> = {
  hen: [
    { name: 'branca', body: '#f4ead8', wing: '#e6d8bc', tail: '#e0cfae' },
    { name: 'vermelha', body: '#b5532c', wing: '#9a4422', tail: '#4a2a1c', neck: '#c96a38' },
    { name: 'carijó', body: '#d9d4c8', wing: '#cfc9bc', marks: '#4a4643', tail: '#5a5552' },
    { name: 'preta', body: '#3d3430', wing: '#2f2825', tail: '#231d1b', neck: '#5a4636' },
    { name: 'amarela', body: '#d99f4a', wing: '#c08536', tail: '#6b4422', neck: '#e6b566' },
    { name: 'pescoço pelado', body: '#a8492a', wing: '#8a3a20', neck: '#dd7a66', tail: '#3a2620' },
  ],
  rooster: [{ name: 'índio', body: '#7a3218', wing: '#c4502a', neck: '#e8932e', tail: '#1f5a4a', breast: '#33261f' }, { name: 'carijó', body: '#d2ccc0', wing: '#c2bbae', neck: '#e9e3d6', marks: '#4a4643', tail: '#3a3634' }],
  chick: [{ name: 'amarelo', body: '#f8d755', wing: '#efc63d' }, { name: 'pintado', body: '#e2b45a', wing: '#8a5a34' }],
  duck: [{ name: 'branco', body: '#f6f0e2', wing: '#e9e0cd', beak: '#eba03a', leg: '#eb8f2e' }, { name: 'do mato', body: '#3a3b38', wing: '#f1ece0', neck: '#2b3b36', beak: '#c98a72', leg: '#4a433c' }],
  guinea: [{ name: "d'angola", body: '#56565f', wing: '#494952', marks: '#e6e2da', neck: '#8fa9b8', leg: '#6b5a50', beak: '#c98a5a' }],
  turkey: [{ name: 'bronze', body: '#4a372c', wing: '#6b4c36', neck: '#a8605a', tail: '#5a4030', breast: '#5f4636', leg: '#b07a6a', beak: '#d9b98a' }],
  dove: [{ name: 'branca', body: '#fbf7f0', wing: '#f2ece2', leg: '#d9706a', beak: '#6b5a54' }, { name: 'rola', body: '#c9b2a0', wing: '#a98f7c', neck: '#b9a9b0', leg: '#c9706a', beak: '#5a4c46' }],
  finch: [{ name: 'canário-da-terra', body: '#f2c62e', wing: '#c9a02e', neck: '#f0922e', leg: '#a8846a', beak: '#8a7458' }, { name: 'joão-de-barro', body: '#b0703e', wing: '#96582c', breast: '#e6c69c', leg: '#8a6a52', beak: '#6b5644' }, { name: 'anu', body: '#2a2a33', wing: '#22222b', leg: '#33302f', beak: '#1f1d1f' }],
  kiskadee: [{ name: 'bem-te-vi', body: '#8a6238', wing: '#7a5230', tail: '#7f5531', breast: '#f7cf1e', leg: '#2f2a28', beak: '#221e1d' }],
};

/** How big each one is next to a hen, and its shape. */
interface Shape { readonly size: number; readonly long: number; readonly neck: number; readonly leg: number; readonly fat: number }
const SHAPES: Readonly<Record<BirdKind, Shape>> = {
  hen: { size: 1.12, long: 1, neck: 1, leg: 1, fat: 1 },
  rooster: { size: 1.32, long: 1, neck: 1.2, leg: 1.18, fat: 0.94 },
  chick: { size: 0.44, long: 0.72, neck: 0.62, leg: 0.9, fat: 1.08 },
  duck: { size: 1.12, long: 1.18, neck: 1.12, leg: 0.62, fat: 1 },
  guinea: { size: 1.08, long: 1.05, neck: 0.95, leg: 1.05, fat: 1.12 },
  turkey: { size: 1.7, long: 1, neck: 1.25, leg: 1.12, fat: 1.12 },
  dove: { size: 0.62, long: 1.1, neck: 0.62, leg: 0.6, fat: 0.82 },
  finch: { size: 0.34, long: 1, neck: 0.5, leg: 0.8, fat: 0.85 },
  kiskadee: { size: 0.52, long: 1.02, neck: 0.5, leg: 0.72, fat: 0.86 },
};

const B = { body: 0, neck: 1, legR: 2, legL: 3, wingR: 4, wingL: 5, tail: 6 } as const;
const PARENTS = [-1, 0, 0, 0, 0, 0, 0] as const;
const HIP = 0.17;
const jointsOf = ({ leg, neck, long, fat }: Shape): THREE.Vector3[] => {
  const y = HIP * leg;
  const at = (x: number, dy: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y + dy, z);
  void neck;
  return [at(0, 0, 0), at(0, 0.13, 0.115 * long), at(-0.055, 0.0, 0.0), at(0.055, 0.0, 0.0), at(-0.095 * fat, 0.16, 0.07 * long), at(0.095 * fat, 0.16, 0.07 * long), at(0, 0.13, -0.15 * long)];
};

function build(kind: BirdKind, f: Feathers, plain: boolean): THREE.BufferGeometry {
  const c = new Clay(kind.length * 5 + f.name.length, plain);
  const s = SHAPES[kind];
  const y0 = HIP * s.leg;
  const { long: l, fat: w } = s;
  const young = kind === 'chick';
  const marked = (color: string): Paint => (!f.marks ? color : (_x, y, z) => ((kind === 'guinea' ? c.rng() < 0.3 : Math.abs(((y * 0.7 + z) * 22) % 1) < 0.45) ? f.marks! : color));
  const neckColor = f.neck ?? f.body;
  const breast = f.breast ?? f.body;
  const tyrant = kind === 'kiskadee';
  // Yellow all along the belly.
  const body: Paint = tyrant ? (_x, y) => (y < y0 + 0.118 ? breast : f.body) : f.breast ? (_x, y, z) => (z > 0.06 && y < y0 + 0.14 ? breast : f.body) : marked(f.body);
  // The body is a boat: breast up front, tail high.
  c.skin(B.body, () => {
    c.tube([[y0 + 0.17, -0.2 * l, 0.03, 0.03, 0.03], [y0 + 0.125, -0.13 * l, 0.088 * w, 0.072, 0.075], [y0 + 0.095, -0.02 * l, 0.118 * w, 0.092, 0.092], [y0 + 0.1, 0.075 * l, 0.108 * w, 0.09, 0.092], [y0 + 0.125, 0.14 * l, 0.068 * w, 0.06, 0.07], [y0 + 0.15, 0.17 * l, 0.03, 0.03, 0.035]], 9, body);
  });
  // Folded wings, that open around the shoulder.
  for (const side of [-1, 1] as const) {
    c.skin(side < 0 ? B.wingR : B.wingL, () => {
      const x = side * 0.1 * w;
      const flying = kind === 'dove' || kind === 'finch' || tyrant ? 1.25 : 1;
      c.loft([
        { at: [x * 0.98, y0 + 0.15, 0.1 * l], w: 0.012, f: 0.02, tilt: Math.PI / 2 },
        { at: [x * 1.12, y0 + 0.13, 0.03 * l], w: 0.026, f: 0.052, b: 0.06, tilt: Math.PI / 2 },
        { at: [x * 1.08, y0 + 0.125, -0.07 * l * flying], w: 0.02, f: 0.044, b: 0.045, tilt: Math.PI / 2 },
        { at: [x * 0.86, y0 + 0.135, -0.19 * l * flying], w: 0.008, f: 0.014, b: 0.012, tilt: Math.PI / 2 },
      ], 6, marked(f.wing), { vary: 0.07 });
    });
  }
  const tail = f.tail ?? f.wing;
  c.skin(B.tail, () => {
    if (young) return;
    const back = -0.15 * l;
    if (kind === 'rooster') {
      // Long feathers that rise and fall in an arch.
      for (let i = 0; i < 7; i++) {
        const x = (i - 3) * 0.016;
        const h = 0.21 - Math.abs(i - 3) * 0.022;
        const p = (u: number, d: number): [number, number, number] => [x * (1 + u), y0 + 0.14 + Math.sin(u * 2.35) * h + d * (1 - u * 0.6), back - u * (0.2 + h * 0.35)];
        for (let k = 0; k < 4; k++) { const [a, b] = [k / 4, (k + 1) / 4]; c.triangles([...p(a, 0.022), ...p(b, 0.022), ...p(b, -0.02), ...p(a, 0.022), ...p(b, -0.02), ...p(a, -0.02)], i % 2 ? tail : shadeOf(tail, 0.06)); }
      }
    } else if (kind === 'turkey') {
      // The fan.
      for (let i = 0; i < 11; i++) { const a = (i - 5) * 0.235; const p = (r: number, d: number): [number, number, number] => [Math.sin(a + d) * r, y0 + 0.13 + Math.cos(a + d) * r, back - 0.02 - r * 0.22]; c.triangles([...p(0.03, 0), ...p(0.22, -0.11), ...p(0.22, 0.11)], i % 2 ? tail : shadeOf(tail, 0.05)).triangles([...p(0.215, -0.11), ...p(0.262, -0.08), ...p(0.262, 0.08), ...p(0.215, -0.11), ...p(0.262, 0.08), ...p(0.215, 0.11)], '#d9c09a'); }
    } else {
      const flat = kind === 'duck' || kind === 'dove' || kind === 'finch' || tyrant || kind === 'guinea';
      const up = kind === 'guinea' ? -0.05 : flat ? 0.02 : 0.15;
      const out = kind === 'dove' || kind === 'finch' || tyrant ? 0.2 : flat ? 0.1 : 0.11;
      for (let i = 0; i < 5; i++) { const x = (i - 2) * (flat ? 0.024 : 0.016); c.triangles([x * 0.5 - 0.014, y0 + 0.125, back + 0.02, x * 0.5 + 0.014, y0 + 0.13, back + 0.02, x * 1.5 + 0.01, y0 + 0.14 + up - Math.abs(i - 2) * 0.012, back - out, x * 0.5 - 0.014, y0 + 0.125, back + 0.02, x * 1.5 + 0.01, y0 + 0.14 + up - Math.abs(i - 2) * 0.012, back - out, x * 1.5 - 0.018, y0 + 0.13 + up - Math.abs(i - 2) * 0.012, back - out], i % 2 ? tail : shadeOf(tail, 0.05)); }
      if (!flat) c.tube([[y0 + 0.13, back + 0.03, 0.045, 0.045], [y0 + 0.2, back - 0.055, 0.022, 0.045], [y0 + 0.27, back - 0.1, 0.006, 0.03]], 5, tail);
    }
  });
  // Neck and head.
  const [ny, nz] = [y0 + 0.13, 0.115 * l];
  const top = ny + 0.17 * s.neck;
  const fore = nz + (kind === 'duck' ? 0.055 : 0.045);
  const bend: Skin = (_x, y, z) => between(B.body, B.neck, smooth(-0.03, 0.06, y - ny + (z - nz) * 0.4));
  c.skin(bend, () => {
    const thin = kind === 'turkey' || kind === 'guinea' || f.name === 'pescoço pelado' ? 0.72 : kind === 'duck' ? 0.85 : 1;
    c.tube([[ny - 0.05, nz - 0.045, 0.07 * w, 0.07, 0.07], [ny + 0.05 * s.neck, nz + 0.015, 0.05 * thin, 0.05 * thin, 0.055 * thin], [top - 0.02, fore - 0.012, 0.034 * thin, 0.035 * thin, 0.036 * thin]], 8, tyrant ? (_x, y, z) => (z < nz - 0.012 + (y - ny) * 0.45 ? f.body : y > ny + 0.04 ? '#fbf6ea' : breast) : neckColor === f.body ? body : neckColor, { rough: kind === "rooster" ? (r: number, i: number) => (r === 1 ? (i % 2 ? 0.16 : -0.04) : 0) : undefined });
  });
  c.skin(B.neck, () => {
    const head = kind === 'turkey' ? '#c9706a' : kind === 'guinea' ? '#cfe0e6' : f.name === 'pescoço pelado' ? '#b5532c' : f.neck ?? f.body;
    const r = young ? 0.056 : 0.043;
    if (tyrant) {
      // White, with a black mask over the eyes and a black cap. Between the two, the white brow that tells who it is.
      c.ball(0.052, '#fbf6ea', 0, top + 0.012, fore, [0.92, 0.95, 1.12], 2, 0.03);
      c.ball(0.052, '#1f1b1a', 0, top + 0.011, fore + 0.002, [0.97, 0.3, 1.17], 2, 0.02);
      c.ball(0.044, '#1f1b1a', 0, top + 0.044, fore - 0.004, [0.86, 0.52, 1.1], 1, 0.02);
      c.ball(0.016, '#f7cf1e', 0, top + 0.064, fore - 0.006, [0.7, 0.4, 1.7], 0, 0.02);
    } else c.ball(r, head, 0, top + 0.012, fore + 0.004, [0.88, 0.95, 1.08], 1, 0.04);
    const beak = f.beak ?? '#efb13b';
    if (kind === 'duck') c.tube([[top + 0.012, fore + 0.03, 0.02, 0.014], [top - 0.002, fore + 0.07, 0.022, 0.007], [top - 0.004, fore + 0.105, 0.019, 0.005]], 6, beak);
    else if (tyrant) c.add(new THREE.ConeGeometry(0.017, 0.075, 5).rotateX(Math.PI / 2 + 0.06).translate(0, top + 0.008, fore + 0.088), beak);
    else c.add(new THREE.ConeGeometry(young ? 0.013 : 0.016, young ? 0.032 : 0.048, 4).rotateX(Math.PI / 2 + 0.12).translate(0, top + 0.006, fore + r + 0.014), beak);
    for (const side of [-1, 1]) if (tyrant) c.ball(0.009, '#f4ecd8', side * 0.047, top + 0.013, fore + 0.022, [0.4, 0.8, 0.8], 0, 0);
    else c.ball(young ? 0.0105 : 0.0085, EYE, side * r * 0.8, top + 0.02, fore + 0.02, [0.5, 1, 1], 0, 0);
    const red = '#d8332a';
    if (kind === 'hen' || kind === 'rooster') {
      const g = kind === 'rooster' ? 1.75 : 1;
      for (let i = 0; i < 4; i++) c.triangles([0, top + 0.035, fore + 0.045 - i * 0.022, 0, top + (0.075 - Math.abs(i - 1.3) * 0.009) * (0.6 + g * 0.4) + (g - 1) * 0.012, fore + 0.03 - i * 0.024, 0, top + 0.035, fore + 0.02 - i * 0.022].flatMap((v, k) => (k % 3 ? [v] : [v])), red, 0);
      c.box(0.007, 0.02 * g, 0.075, red, 0, top + 0.042, fore + 0.002);
      for (const side of [-1, 1]) c.ball(0.015 * g, red, side * 0.012, top - 0.032, fore + 0.036, [0.5, 1.3, 0.7], 0, 0);
    } else if (kind === 'turkey') c.tube([[top + 0.02, fore + 0.055, 0.008, 0.008], [top - 0.02, fore + 0.068, 0.012, 0.01], [top - 0.07, fore + 0.045, 0.012, 0.012], [top - 0.1, fore + 0.03, 0.004, 0.004]], 5, red);
    else if (kind === 'guinea') c.add(new THREE.ConeGeometry(0.018, 0.045, 5).rotateX(-0.35).translate(0, top + 0.062, fore - 0.008), '#a8744a').ball(0.013, red, 0, top - 0.026, fore + 0.034, [1.3, 1, 0.8], 0, 0);
  });
  const leg = f.leg ?? '#e6a23a';
  for (const side of [-1, 1] as const) c.skin(side < 0 ? B.legR : B.legL, () => {
    const x = side * 0.055;
    c.tube([[y0 + 0.06, 0, 0.042, 0.05, undefined, x], [y0 - 0.02, 0.004, 0.021, 0.024, undefined, x]], 6, kind === 'rooster' ? breast : f.body);
    c.beam([x, y0 - 0.015, 0.004], [x, 0.012, -0.004], 0.0095, leg, 4);
    if (kind === 'duck') c.triangles([x, 0.012, -0.02, x - 0.034, 0.007, 0.062, x + 0.034, 0.007, 0.062], leg);
    else for (const a of [-0.55, 0, 0.55]) c.beam([x, 0.01, -0.004], [x + Math.sin(a) * 0.052, 0.006, Math.cos(a) * 0.056], 0.0075, leg, 3, 0.004);
    c.beam([x, 0.01, 0], [x, 0.006, -0.032], 0.006, leg, 3, 0.003);
  });
  return c.geometry();
}

const shapes = new Map<string, THREE.BufferGeometry>();
const N = 10;
const { sin, max, abs, PI } = Math;

const ALONG = new THREE.Vector3(0, 0, 1);
const UP = new THREE.Vector3(0, 1, 0);
const turned = new THREE.Quaternion();

/** Any bird. One mesh. The front is +z and the origin is on the ground. */
export class Bird {
  readonly root = new THREE.Group();
  readonly body: THREE.SkinnedMesh;
  readonly size: number;
  private readonly bones: readonly THREE.Bone[];
  private readonly now = new Float32Array(N);
  private readonly goal = new Float32Array(N);
  private readonly shape: Shape;
  private readonly feathers: Feathers;
  private last: number | null = null;
  private stride: number;

  constructor(readonly kind: BirdKind, feathers = 0, readonly mood = 0) {
    const all = FEATHERS[kind];
    this.feathers = all[((feathers % all.length) + all.length) % all.length]!;
    this.shape = SHAPES[kind];
    this.size = this.shape.size;
    const frame = skeletonOf(jointsOf(this.shape), PARENTS);
    this.bones = frame.bones;
    this.body = living(this.geometry(false), frame, 0.75, 0.25);
    this.root.add(this.body);
    this.root.scale.setScalar(this.size);
    this.stride = mood;
  }

  /** Frees what is this one's own. The shapes stay, for they are shared. */
  dispose(): void {
    this.root.removeFromParent();
    this.body.skeleton.dispose();
  }

  private geometry(plain: boolean): THREE.BufferGeometry {
    const key = `${this.kind} ${this.feathers.name} ${plain}`;
    let shape = shapes.get(key);
    if (!shape) shapes.set(key, (shape = build(this.kind, this.feathers, plain)));
    return shape;
  }

  set far(far: boolean) {
    this.body.geometry = this.geometry(far);
  }

  /** One moment of the flight, for `Flock`: `beat` goes around once for each beat of the wings, `reach` high. */
  wings(beat: number, reach = 0.8): void {
    const { bones, shape } = this;
    bones[B.body]!.position.y = HIP * shape.leg;
    bones[B.body]!.rotation.set(0, 0, 0);
    bones[B.neck]!.rotation.set(0.75, 0, 0);
    bones[B.neck]!.position.set(0, 0.13, 0.115 * shape.long);
    for (const leg of [B.legR, B.legL]) bones[leg]!.rotation.set(1.5, 0, 0);
    this.spread(1, 0.15 + Math.cos(beat) * reach);
    this.last = null;
  }

  /** Wings fold flat against the body at 0. At 1 they lie open to the sides, `lift` radians above the level. */
  private spread(open: number, lift: number): void {
    for (const s of [-1, 1] as const) {
      const wing = this.bones[s < 0 ? B.wingR : B.wingL]!;
      wing.quaternion.setFromAxisAngle(ALONG, s * lift * Math.min(1, open * 1.3)).multiply(turned.setFromAxisAngle(UP, -s * open * 1.32)).multiply(turned.setFromAxisAngle(ALONG, -s * open * 1.45));
      wing.scale.setScalar(1 + open * 0.75);
    }
  }

  /** Call it on every frame. `pace` is in metres per second. Whoever flies is carried by whoever calls. */
  pose(gesture: BirdGesture, t: number, pace = 0.85): void {
    const { goal, now, shape, bones, mood } = this;
    const jump = this.last === null || t < this.last || t - this.last > 0.5;
    const dt = jump ? 0 : t - this.last!;
    this.last = t;
    const m = t + mood * 2.3;
    const y0 = HIP * shape.leg;
    // Body height and pitch; neck forward, around and pushed; legs; wings; tail.
    goal.fill(0);
    let quick = 9;
    switch (gesture) {
      case 'walk': {
        this.stride += (dt * pace * PI * 2) / (0.3 * shape.leg * this.size + 0.06);
        if (jump) this.stride = t * 13;
        const swing = sin(this.stride);
        goal[5] = swing * 0.6;
        goal[6] = -swing * 0.6;
        goal[0] = abs(swing) * 0.012;
        // The head stays behind and then catches up, step by step.
        goal[4] = sin(this.stride * 2) * 0.022;
        goal[2] = sin(this.stride * 2) * 0.12;
        if (this.kind === 'duck') goal[9] = swing * 0.22;
        quick = 26;
        break;
      }
      case 'peck': {
        const bout = sin(m * 1.9);
        const down = bout > -0.1 ? 0.62 + 0.38 * max(0, sin(m * 8)) : 0;
        goal[1] = down * 0.55;
        goal[2] = down * 1.35;
        goal[3] = down ? 0 : sin(m * 1.3) * 0.8;
        quick = 16;
        break;
      }
      case 'roost':
        goal[0] = -y0 * 0.72;
        goal[2] = -0.1;
        goal[3] = 0.5;
        goal[5] = goal[6] = -1.2;
        break;
      case 'flap':
        goal[1] = -0.35;
        goal[7] = 0.85;
        goal[8] = 0.35 + sin(m * 26) * 0.6;
        quick = 30;
        break;
      case 'sing':
        // Beak up, the whole body in it.
        goal[1] = -0.22 + sin(m * 13) * 0.05;
        goal[2] = -0.5 + sin(m * 13) * 0.14;
        goal[4] = 0.008;
        goal[7] = 0.1;
        quick = 22;
        break;
      case 'fly':
        goal[0] = 0;
        goal[2] = 0.75;
        goal[5] = goal[6] = 1.5;
        goal[7] = 1;
        goal[8] = 0.15 + sin(m * 15) * 0.8;
        quick = 40;
        break;
      default:
        // Looks around in small jumps.
        goal[3] = Math.round(sin(m * 0.9) * 2) * 0.4;
        goal[2] = Math.round(sin(m * 0.7 + 1)) * 0.12;
        quick = 14;
    }
    const ease = jump ? 1 : 1 - Math.exp(-dt * quick);
    for (let i = 0; i < N; i++) now[i]! += (goal[i]! - now[i]!) * ease;
    bones[B.body]!.position.y = y0 + now[0]!;
    bones[B.body]!.rotation.set(now[1]!, 0, now[9]!);
    bones[B.neck]!.rotation.set(now[2]!, now[3]!, 0, 'YXZ');
    bones[B.neck]!.position.set(0, 0.13, 0.115 * shape.long + now[4]!);
    // Legs keep to the ground when the body tips.
    bones[B.legR]!.rotation.set(now[5]! - now[1]!, 0, -now[9]!);
    bones[B.legL]!.rotation.set(now[6]! - now[1]!, 0, -now[9]!);
    this.spread(now[7]!, now[8]!);
  }
}
