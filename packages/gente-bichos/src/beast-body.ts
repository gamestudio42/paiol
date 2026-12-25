import * as THREE from 'three';
import { shadeOf } from './body';
import { Clay, between, smooth } from './clay';
import type { Paint, Skin } from './clay';
import { hideOf } from './coats';
import type { BeastKind, Coat } from './coats';
import { CLOTH, DARK_WOOD, EYE, GOLD, STRAW, WOOD } from './colors';

/** Bones of a four legged animal. Legs: front right, front left, back right, back left. */
export const LIMB = { body: 0, neck: 1, head: 2, leg: 3, tail: 11, tuft: 12 } as const;
export const PARENTS = [-1, 0, 1, 0, 3, 0, 5, 0, 7, 0, 9, 0, 11] as const;

/** Where the joints of an animal are, in metres. */
export interface Frame {
  /** Height where the legs swing, and of the knees. */
  readonly hip: number;
  readonly knee: number;
  readonly front: number;
  readonly back: number;
  readonly legX: number;
  /** Height and distance forward. */
  readonly neck: readonly [y: number, z: number];
  readonly head: readonly [y: number, z: number];
  readonly tail: readonly [y: number, z: number];
  readonly tuft: readonly [y: number, z: number];
  /** How far neck and head go down to eat from the ground, in radians. */
  readonly graze: readonly [neck: number, head: number];
  /** How far the body goes down to lie. */
  readonly lie: number;
}

export const FRAMES: Readonly<Record<BeastKind, Frame>> = {
  cow: { hip: 0.74, knee: 0.37, front: 0.42, back: -0.5, legX: 0.17, neck: [1.1, 0.55], head: [1.3, 0.94], tail: [1.17, -0.77], tuft: [0.8, -0.86], graze: [1.7, -0.7], lie: 0.5 },
  ox: { hip: 0.78, knee: 0.39, front: 0.46, back: -0.54, legX: 0.19, neck: [1.18, 0.6], head: [1.38, 1.0], tail: [1.23, -0.83], tuft: [0.84, -0.92], graze: [1.7, -0.7], lie: 0.53 },
  pig: { hip: 0.3, knee: 0.15, front: 0.25, back: -0.27, legX: 0.115, neck: [0.45, 0.3], head: [0.45, 0.42], tail: [0.54, -0.44], tuft: [0.58, -0.5], graze: [0.55, 0.4], lie: 0.17 },
  horse: { hip: 0.84, knee: 0.43, front: 0.46, back: -0.52, legX: 0.15, neck: [1.24, 0.55], head: [1.72, 0.9], tail: [1.25, -0.77], tuft: [0.95, -0.92], graze: [2.05, -1.5], lie: 0.62 },
  mule: { hip: 0.8, knee: 0.41, front: 0.44, back: -0.5, legX: 0.145, neck: [1.18, 0.53], head: [1.6, 0.86], tail: [1.19, -0.74], tuft: [0.88, -0.84], graze: [2.05, -1.5], lie: 0.6 },
  donkey: { hip: 0.62, knee: 0.32, front: 0.35, back: -0.39, legX: 0.12, neck: [0.92, 0.42], head: [1.24, 0.68], tail: [0.92, -0.58], tuft: [0.66, -0.65], graze: [2.05, -1.5], lie: 0.45 },
  goat: { hip: 0.44, knee: 0.22, front: 0.24, back: -0.27, legX: 0.085, neck: [0.64, 0.3], head: [0.9, 0.46], tail: [0.72, -0.4], tuft: [0.76, -0.47], graze: [2.0, -1.2], lie: 0.32 },
  sheep: { hip: 0.4, knee: 0.2, front: 0.24, back: -0.26, legX: 0.1, neck: [0.62, 0.32], head: [0.78, 0.46], tail: [0.62, -0.42], tuft: [0.52, -0.47], graze: [1.85, -1.05], lie: 0.27 },
  dog: { hip: 0.34, knee: 0.17, front: 0.2, back: -0.21, legX: 0.066, neck: [0.46, 0.24], head: [0.6, 0.34], tail: [0.48, -0.3], tuft: [0.6, -0.44], graze: [1.0, 0.3], lie: 0.24 },
  cat: { hip: 0.17, knee: 0.085, front: 0.12, back: -0.13, legX: 0.04, neck: [0.24, 0.15], head: [0.3, 0.2], tail: [0.24, -0.18], tuft: [0.33, -0.3], graze: [0.9, 0.3], lie: 0.12 },
  capybara: { hip: 0.3, knee: 0.15, front: 0.24, back: -0.25, legX: 0.13, neck: [0.52, 0.3], head: [0.6, 0.42], tail: [0.4, -0.42], tuft: [0.38, -0.44], graze: [0.75, 0.3], lie: 0.17 },
};

export const jointsOfBeast = (f: Frame): THREE.Vector3[] => {
  const at = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);
  const legs = [[-1, f.front], [1, f.front], [-1, f.back], [1, f.back]] as const;
  return [at(0, f.hip, 0), at(0, ...f.neck), at(0, ...f.head), ...legs.flatMap(([s, z]) => [at(s * f.legX, f.hip, z), at(s * f.legX, f.knee, z)]), at(0, ...f.tail), at(0, ...f.tuft)];
};

/** What an animal carries or wears. */
export type Gear = 'baskets' | 'chests' | 'saddle' | 'bell' | 'madrinha' | 'yoke';

type Line = Parameters<Clay['tube']>[0];
interface LegShape { readonly w: readonly [thigh: number, knee: number, ankle: number]; readonly long?: number; readonly foot: number; readonly paw?: boolean; readonly thigh?: number }

/** Draws one animal around its bones. */
class Tamer {
  readonly f: Frame;
  readonly paint: Paint;
  constructor(readonly c: Clay, readonly kind: BeastKind, readonly coat: Coat, low: number) {
    this.f = FRAMES[kind];
    this.paint = hideOf(coat, low);
  }

  /** The trunk gives a little where the neck begins. */
  trunk(line: Line, sides: number, options?: Parameters<Clay['tube']>[3]): void {
    // Patches need smaller faces to look like patches.
    const finer = this.coat.patch && !this.c.plain ? line.flatMap((ring, i) => {
      const next = line[i + 1];
      if (!next || i === 0 || i === line.length - 2) return [ring];
      const [y, z, w, up, low = up] = ring;
      const [y2, z2, w2, up2, low2 = up2] = next;
      return [ring, [(y + y2) / 2, (z + z2) / 2, ((w + w2) / 2) * 1.015, (up + up2) / 2, (low + low2) / 2] as const];
    }) : line;
    this.c.skin(LIMB.body, () => this.c.tube(finer, this.coat.patch ? sides + 2 : sides, this.paint, options));
  }

  neck(line: Line, sides: number, paint: Paint = this.paint, options?: Parameters<Clay['tube']>[3]): void {
    const { neck: [y, z], head: [hy, hz] } = this.f;
    const far = Math.hypot(hy - y, hz - z);
    const along = (py: number, pz: number): number => ((py - y) * (hy - y) + (pz - z) * (hz - z)) / far;
    const bend: Skin = (_x, py, pz) => { const u = along(py, pz); return u < far * 0.6 ? between(LIMB.body, LIMB.neck, smooth(-0.35 * far, 0.35 * far, u)) : between(LIMB.neck, LIMB.head, smooth(far * 0.75, far * 1.25, u)); };
    this.bend = bend;
    this.c.skin(bend, () => this.c.tube(line, sides, paint, options));
  }

  private bend: Skin = () => [[LIMB.neck, 1]];
  /** What grows on the neck bends with it. */
  neckSkin(draw: () => void): void {
    this.c.skin(this.bend, draw);
  }

  /** Runs `draw` at the head, with the origin where it joins the neck. */
  head(draw: (c: Clay) => void): void {
    const { c, f } = this;
    c.skin(LIMB.head, () => c.at(0, f.head[0], f.head[1], 0, () => draw(c)));
  }

  pair(draw: (s: -1 | 1) => void): void {
    draw(-1);
    draw(1);
  }

  eyes(x: number, y: number, z: number, r: number): void {
    this.pair((s) => { this.c.ball(r, EYE, s * x, y, z, [0.6, 1.1, 1], 0, 0); this.c.fine(() => this.c.ball(r * 0.36, '#fbf4e4', s * (x + r * 0.45), y + r * 0.5, z + r * 0.35, [1, 1, 1], 0, 0)); });
  }

  legs({ w: [a, b, d], foot, paw = false, thigh = 1.35 }: LegShape): void {
    const { c, f, coat } = this;
    const { hip, knee } = f;
    const sock = coat.socks;
    for (let k = 0; k < 4; k++) {
      const s = k % 2 ? 1 : -1;
      const back = k > 1;
      const x = s * f.legX;
      const z = back ? f.back : f.front;
      const [upper, lower] = [LIMB.leg + k * 2, LIMB.leg + k * 2 + 1];
      const skin: Skin = (_x, y) => (y > hip - 0.02 ? between(upper, LIMB.body, smooth(hip - 0.02, hip + a * 2.2, y) * 0.8) : between(upper, lower, 1 - smooth(knee - b, knee + b, y)));
      const hock = back ? -b * 0.9 : b * 0.15;
      const skinOf = hideOf({ ...coat, belly: undefined } as unknown as Coat) as (x: number, y: number, z: number) => string;
      const colour: Paint = (px, py, pz) => (sock && py < knee * 1.05 ? sock : skinOf(px, py, pz));
      const wide = back ? thigh : 1.05;
      c.skin(skin, () => {
        c.tube([
          [hip + a * 1.6, z + (back ? a * 0.2 : 0), a * 0.55, a * wide * 0.8, undefined, x * 0.82],
          [hip, z + (back ? a * 0.15 : 0), a, a * wide * 1.15, undefined, x * 0.97],
          [knee + (hip - knee) * 0.4, z + hock * 0.45, (a + b) * 0.48, (a + b) * 0.5 * (back ? 1.12 : 1), undefined, x],
          [knee, z + hock, b, b * 1.12, undefined, x],
          [knee * 0.5, z + hock * 0.7, d, d * 1.1, undefined, x],
          [foot + d * 0.4, z + hock * 0.55, d * 1.12, d * 1.2, undefined, x],
        ], 7, colour);
        if (paw) c.tube([[foot * 0.52, z - d * 1.2 + hock * 0.5, d * 0.9, foot * 0.55, foot * 0.5, x], [foot * 0.5, z + d * 0.6 + hock * 0.5, d * 1.25, foot * 0.5, foot * 0.48, x], [foot * 0.34, z + d * 2.1 + hock * 0.5, d * 0.95, foot * 0.24, foot * 0.32, x]], 6, sock ?? coat.belly ?? shadeOf(coat.base, 0.05));
        else c.loft([{ at: [x, 0, z + hock * 0.5 + d * 0.25], w: d * 1.5, f: d * 1.75, b: d * 1.3 }, { at: [x, foot, z + hock * 0.5], w: d * 1.12, f: d * 1.2 }], 7, coat.hoof ?? '#3a2c22');
      });
    }
  }

  tail(r: number, tuft: { r: number; long: number; color?: string } | null, tip = 0.6): void {
    const { c, f, coat } = this;
    const [a, b] = [f.tail, f.tuft];
    c.skin((_x, y, z) => { const u = ((y - a[0]) * (b[0] - a[0]) + (z - a[1]) * (b[1] - a[1])) / ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2); return u < 0.2 ? [[LIMB.tail, 1]] : between(LIMB.tail, LIMB.tuft, smooth(0.65, 1.15, u)); }, () => {
      const dy = b[0] - a[0];
      const dz = b[1] - a[1];
      c.tube([[a[0] - dy * 0.1, a[1] - dz * 0.1, r * 1.3, r * 1.3], [a[0] + dy * 0.5, a[1] + dz * 0.6, r, r], [b[0], b[1], r * 0.9, r * 0.9], ...(tuft ? [] : [[b[0] + dy * tip, b[1] + dz * tip * 0.4, r * 0.55, r * 0.55] as const])], 5, this.paint);
      if (tuft) c.tube([[b[0] + 0.02, b[1], r * 0.8, r * 0.8], [b[0] - tuft.long * 0.35, b[1] - 0.01, tuft.r, tuft.r], [b[0] - tuft.long * 0.75, b[1] - 0.02, tuft.r * 0.8, tuft.r * 0.8], [b[0] - tuft.long, b[1] - 0.02, 0.004, 0.004]], 5, tuft.color ?? coat.trim ?? coat.base, { vary: 0.08 });
    });
  }

  /** A leaf shaped ear. */
  ear(s: -1 | 1, from: readonly [number, number, number], to: readonly [number, number, number], wide: number, color: string, inside: string): void {
    const { c } = this;
    const mid = from.map((v, i) => v + (to[i]! - v) * 0.45) as [number, number, number];
    const [x, y, z] = mid;
    const a = [s * from[0], from[1], from[2]] as const;
    const b = [s * to[0], to[1], to[2]] as const;
    c.triangles([...a, s * x, y + wide * 0.45, z - wide * 0.8, ...b, ...a, ...b, s * x, y - wide * 0.45, z + wide * 0.8], color);
    c.fine(() => c.triangles([...a, s * x, y + wide * 0.18, z - wide * 0.4 + 0.012, ...b, ...a, ...b, s * x, y - wide * 0.3, z + wide * 0.62 + 0.012], inside));
  }
}

function cattle(t: Tamer, ox: boolean, young: boolean): void {
  const { c, coat } = t;
  const k = ox ? 1.07 : 1;
  const up = ox ? 0.08 : 0;
  const L = (y: number, z: number, w: number, a: number, b = a): readonly [number, number, number, number, number] => [(y + up) * (ox ? 0.99 : 1), z * k, w * k * 1.12, a * k * 1.05, b * k * 1.08];
  t.trunk([L(1.1, -0.79, 0.1, 0.09, 0.14), L(1.04, -0.7, 0.23, 0.2, 0.25), L(1.01, -0.5, 0.296, 0.235, 0.31), L(0.985, -0.2, 0.28, 0.248, 0.385), L(0.985, 0.1, 0.285, 0.25, 0.38), L(1.0, 0.36, 0.272, ox ? 0.29 : 0.24, 0.32), L(1.02, 0.56, 0.19, 0.21, 0.28), L(1.04, 0.7, 0.11, 0.12, 0.17)], 12);
  const [ny, nz] = t.f.neck;
  const [hy, hz] = t.f.head;
  t.neck([[ny - 0.06, nz - 0.16, 0.17 * k, 0.21 * k, 0.27 * k], [ny + (hy - ny) * 0.45, nz + (hz - nz) * 0.4, 0.125 * k, 0.15 * k, 0.2 * k], [hy - 0.01, hz - 0.02, 0.1 * k, 0.115 * k, 0.13 * k]], 9);
  t.head(() => {
    const m = young ? 0.94 : k;
    c.tube([[0.045 * m, -0.07 * m, 0.085 * m, 0.07 * m], [0.02 * m, 0.02 * m, 0.118 * m, 0.095 * m, 0.105 * m], [-0.035 * m, 0.15 * m, 0.108 * m, 0.085 * m, 0.1 * m], [-0.095 * m, 0.255 * m, 0.088 * m, 0.074 * m, 0.084 * m], [-0.115 * m, 0.295 * m, 0.093 * m, 0.077 * m, 0.084 * m]], 9, coat.patch ? (x, y, z) => (Math.abs(x) < 0.035 && y > t.f.head[0] - 0.12 ? coat.base : typeof t.paint === 'string' ? t.paint : t.paint(x, y, z)) : t.paint);
    c.tube([[-0.113 * m, 0.288 * m, 0.098 * m, 0.08 * m, 0.088 * m], [-0.14 * m, 0.35 * m, 0.09 * m, 0.072 * m, 0.074 * m], [-0.148 * m, 0.374 * m, 0.05 * m, 0.042 * m]], 9, coat.nose ?? '#e8b0a0');
    c.fine(() => t.pair((s) => c.ball(0.014, '#5a3a34', s * 0.045 * m, -0.112 * m, 0.368 * m, [1, 0.8, 0.7], 0, 0)));
    t.eyes(0.103 * m, 0.035 * m, 0.115 * m, 0.022 * m);
    t.pair((s) => {
      t.ear(s, [0.095 * m, 0.06 * m, -0.02 * m], [0.29 * m, 0.045 * m, -0.05 * m], 0.085 * m, coat.patch?.color ?? shadeOf(coat.base, -0.05), coat.nose ?? '#e8b0a0');
      if (young) return;
      const horn = coat.horn ?? '#e9dcbc';
      const h = ox ? 1.35 : 0.72;
      const p = [[0.07, 0.1, -0.03], [0.1 + 0.13 * h, 0.12 + 0.02 * h, -0.02], [0.1 + 0.2 * h, 0.13 + 0.12 * h, 0.03], [0.1 + 0.185 * h, 0.14 + 0.22 * h, 0.05]].map(([x, y, z]) => [s * x!, y!, z!] as const);
      c.beam(p[0]!, p[1]!, 0.034 * (ox ? 1.1 : 0.9), horn, 6, 0.027).beam(p[1]!, p[2]!, 0.027, horn, 6, 0.016).beam(p[2]!, p[3]!, 0.016, '#6b5a48', 5, 0.003);
    });
    c.ball(0.055 * m, coat.trim ?? coat.base, 0, 0.105 * m, 0.0, [1, 0.6, 1], 0);
  });
  t.legs({ w: [0.112 * k, 0.062 * k, 0.045 * k], foot: 0.075 });
  t.tail(0.021, { r: 0.045, long: 0.26 });
  if (!ox && !young) c.skin(LIMB.body, () => { c.ball(0.145, coat.nose ?? '#e8b0a0', 0, 0.66, -0.33, [1, 0.75, 1.05], 1, 0.02); t.pair((s) => { for (const z of [-0.4, -0.26]) c.beam([s * 0.06, 0.6, z], [s * 0.066, 0.52, z], 0.018, shadeOf(coat.nose ?? '#e8b0a0', -0.05), 5, 0.012); }); });
}

function pig(t: Tamer): void {
  const { c, coat } = t;
  t.trunk([[0.47, -0.46, 0.06, 0.06, 0.08], [0.43, -0.39, 0.165, 0.16, 0.17], [0.41, -0.22, 0.215, 0.205, 0.22], [0.4, 0.02, 0.225, 0.205, 0.235], [0.41, 0.22, 0.2, 0.2, 0.215], [0.43, 0.36, 0.14, 0.15, 0.16]], 11);
  t.neck([[0.43, 0.2, 0.18, 0.18, 0.19], [0.44, 0.34, 0.158, 0.155, 0.165], [0.44, 0.44, 0.13, 0.12, 0.135]], 10);
  t.head(() => {
    c.tube([[0, -0.03, 0.135, 0.12, 0.13], [-0.02, 0.08, 0.12, 0.1, 0.115], [-0.055, 0.17, 0.075, 0.058, 0.072], [-0.068, 0.245, 0.058, 0.05, 0.052]], 9, t.paint);
    c.tube([[-0.066, 0.235, 0.063, 0.056, 0.058], [-0.072, 0.265, 0.064, 0.057, 0.058]], 9, coat.nose ?? '#dd8f86');
    c.fine(() => t.pair((s) => c.ball(0.0125, '#5a3a34', s * 0.022, -0.068, 0.267, [1, 1.3, 0.5], 0, 0)));
    t.eyes(0.094, 0.025, 0.115, 0.015);
    // Ears that fall over the eyes.
    t.pair((s) => { c.triangles([s * 0.035, 0.105, 0.03, s * 0.15, 0.08, 0.0, s * 0.125, 0.045, 0.16, s * 0.035, 0.105, 0.03, s * 0.125, 0.045, 0.16, s * 0.05, 0.085, 0.1], shadeOf(coat.patch?.color ?? coat.base, coat.patch ? 0.02 : -0.05)); });
  });
  t.legs({ w: [0.082, 0.05, 0.037], foot: 0.045, thigh: 1.45 });
  // A curl.
  c.skin(LIMB.tail, () => { for (let i = 0; i < 6; i++) { const p = (j: number): [number, number, number] => [Math.sin(j * 1.25) * 0.028, 0.53 + Math.cos(j * 1.25) * 0.028 + j * 0.004, -0.455 - j * 0.013]; c.beam(p(i), p(i + 1), 0.011, coat.base, 4); } });
}

function equine(t: Tamer): void {
  const { c, f, coat, kind } = t;
  const mule = kind !== 'horse';
  const k = f.hip / 0.84;
  const trim = coat.trim ?? '#2a201a';
  const L = (y: number, z: number, w: number, a: number, b = a): readonly [number, number, number, number, number] => [y * k, z * k, w * k, a * k, b * k];
  t.trunk([L(1.18, -0.8, 0.07, 0.07, 0.1), L(1.12, -0.72, 0.18, 0.19, 0.2), L(1.1, -0.52, 0.225, 0.23, 0.26), L(1.07, -0.22, 0.228, 0.23, 0.265), L(1.06, 0.08, 0.232, 0.236, 0.285), L(1.09, 0.34, 0.205, 0.225, 0.29), L(1.12, 0.54, 0.165, 0.2, 0.25), L(1.14, 0.66, 0.1, 0.12, 0.15)], 12);
  const [ny, nz] = f.neck;
  const [hy, hz] = f.head;
  const N = (u: number, w: number, a: number, b: number, bow = 0): readonly [number, number, number, number, number] => [ny + (hy - ny) * u + bow, nz + (hz - nz) * u, w * k, a * k, b * k];
  t.neck([N(-0.35, 0.15, 0.17, 0.25), N(0.15, 0.115, 0.155, 0.2, 0.02), N(0.6, 0.082, 0.115, 0.14, 0.025), N(1, 0.066, 0.085, 0.1)], 9);
  // The mane: long and to one side on a horse, short and standing on a mule.
  const far = Math.hypot(hy - ny, hz - nz);
  const crest = (u: number, high: number, x = 0): readonly [number, number, number] => {
    const over = (0.165 - 0.075 * u + high) * k;
    return [x * k, ny + (hy - ny) * u + (over * (hz - nz)) / far + 0.02, nz + (hz - nz) * u - (over * (hy - ny)) / far];
  };
  t.neckSkin(() => {
    for (const x of [-0.016, 0.016]) c.sheet((u, v) => crest(-0.12 + u * 1.2, (v - 0.35) * (mule ? 0.075 : 0.06) * (1 + Math.sin(u * 40) * 0.12), x), 7, 1, trim, 0.1);
    c.sheet((u, v) => crest(-0.12 + u * 1.2, (mule ? 0.047 : 0.037), (v - 0.5) * 0.034), 7, 1, trim, 0.1);
    if (!mule) c.sheet((u, v) => crest(-0.05 + u * 1.08, 0.03 - v * (0.16 - 0.05 * u + (Math.round(u * 8) % 2) * 0.03), 0.015 + Math.sin(v * 1.6) * (0.115 - 0.035 * u)), 8, 2, trim, 0.12);
  });
  t.head(() => {
    const m = k * (mule ? 1.06 : 1);
    c.tube([[0.02 * m, -0.05 * m, 0.06 * m, 0.055 * m, 0.08 * m], [-0.01 * m, 0.04 * m, 0.088 * m, 0.072 * m, 0.12 * m], [-0.1 * m, 0.15 * m, 0.08 * m, 0.062 * m, 0.105 * m], [-0.24 * m, 0.27 * m, 0.052 * m, 0.046 * m, 0.058 * m], [-0.3 * m, 0.325 * m, 0.055 * m, 0.046 * m, 0.055 * m]], 9, t.paint);
    c.tube([[-0.285 * m, 0.31 * m, 0.058 * m, 0.05 * m, 0.058 * m], [-0.355 * m, 0.37 * m, 0.05 * m, 0.045 * m, 0.045 * m], [-0.37 * m, 0.38 * m, 0.024 * m, 0.022 * m]], 9, coat.nose ?? '#d9c7ae');
    c.fine(() => t.pair((s) => c.ball(0.013 * m, '#33251f', s * 0.032 * m, -0.325 * m, 0.372 * m, [1, 1.2, 0.8], 0, 0)));
    t.eyes(0.08 * m, 0.0, 0.09 * m, 0.02 * m);
    t.pair((s) => t.ear(s, [0.045 * m, 0.045 * m, -0.02 * m], mule ? [0.1 * m, 0.34 * m, 0.0] : [0.062 * m, 0.185 * m, 0.0], (mule ? 0.062 : 0.045) * m, coat.base, mule ? '#e2cfb4' : shadeOf(coat.base, -0.1)));
    if (!mule) c.tube([[0.085, -0.02, 0.035, 0.03], [0.05, 0.075, 0.032, 0.018], [-0.03, 0.135, 0.012, 0.01]], 5, trim, { vary: 0.08 });
    // The white of the forehead.
    if (kind === 'horse' && coat.socks === '#efe2cf') c.triangles([-0.02, 0.028, 0.105, 0.02, 0.028, 0.105, 0, -0.16, 0.235], '#f3ead9');
  });
  t.legs({ w: [0.098 * k, 0.052 * k, 0.036 * k], foot: 0.08 * k, thigh: 1.5 });
  t.tail(0.03 * k, mule ? { r: 0.05 * k, long: 0.3 * k, color: trim } : { r: 0.072, long: 0.52, color: trim });
  if (!mule) c.skin(LIMB.tail, () => c.tube([[1.31, -0.77, 0.04, 0.04], [1.2, -0.86, 0.062, 0.05], [0.96, -0.9, 0.068, 0.05]], 6, trim, { vary: 0.08 }));
  // The dark cross of donkeys.
  if (kind === 'donkey') c.skin(LIMB.body, () => { c.box(0.03, 0.02, 0.95, coat.trim!, 0, 0.955, -0.02); t.pair((s) => c.beam([0, 0.985, 0.26], [s * 0.155, 0.8, 0.26], 0.014, coat.trim!, 4)); });
}

function smallRuminant(t: Tamer, woolly: boolean, young: boolean): void {
  const { c, f, coat } = t;
  const trim = coat.trim ?? coat.base;
  const fleece = woolly ? { vary: 0.06, rough: () => (c.rng() - 0.5) * 0.24 } : undefined;
  if (woolly) t.trunk([[0.56, -0.44, 0.1, 0.09, 0.1], [0.55, -0.36, 0.2, 0.19, 0.21], [0.54, -0.2, 0.25, 0.225, 0.25], [0.54, 0.0, 0.255, 0.23, 0.26], [0.54, 0.18, 0.24, 0.225, 0.24], [0.56, 0.32, 0.18, 0.18, 0.2], [0.57, 0.4, 0.1, 0.1, 0.11]], 12, fleece);
  else t.trunk([[0.64, -0.42, 0.05, 0.05, 0.07], [0.6, -0.35, 0.115, 0.115, 0.14], [0.58, -0.15, 0.15, 0.13, 0.19], [0.58, 0.08, 0.15, 0.134, 0.19], [0.6, 0.26, 0.115, 0.12, 0.16], [0.62, 0.36, 0.06, 0.07, 0.09]], 10);
  const [ny, nz] = f.neck;
  const [hy, hz] = f.head;
  t.neck([[ny - 0.03, nz - 0.09, woolly ? 0.14 : 0.085, woolly ? 0.14 : 0.1, woolly ? 0.16 : 0.12], [(ny + hy) / 2, (nz + hz) / 2, woolly ? 0.105 : 0.055, woolly ? 0.1 : 0.065, woolly ? 0.12 : 0.08], [hy, hz, 0.048, 0.05, 0.06]], 8, t.paint, fleece);
  t.head(() => {
    const face = woolly ? coat.nose! : t.paint;
    c.tube([[0.02, -0.035, 0.05, 0.045, 0.05], [0.0, 0.03, 0.062, 0.05, 0.065], [-0.05, 0.12, 0.045, 0.036, 0.048], [-0.085, 0.18, 0.03, 0.025, 0.028]], 8, face).ball(0.018, coat.nose ?? '#33271f', 0, -0.08, 0.183, [1.2, 0.8, 0.7], 0, 0);
    t.eyes(0.054, 0.012, 0.055, 0.0125);
    t.pair((s) => {
      t.ear(s, [0.05, 0.02, -0.01], woolly ? [0.14, 0.0, -0.02] : [0.15, -0.035, 0.0], 0.04, trim, coat.nose ?? '#d9a898');
      if (!woolly && !young) c.beam([s * 0.025, 0.05, -0.005], [s * 0.05, 0.16, -0.07], 0.015, '#a8977c', 5, 0.011).beam([s * 0.05, 0.16, -0.07], [s * 0.085, 0.2, -0.16], 0.011, '#8a7a62', 5, 0.003);
    });
    if (woolly) c.ball(0.075, coat.base, 0, 0.028, -0.035, [1, 0.85, 0.95], 1, 0.06);
    else if (!young) c.tube([[-0.09, 0.135, 0.02, 0.015], [-0.17, 0.125, 0.012, 0.01], [-0.2, 0.12, 0.002, 0.002]], 5, trim);
    // Moxotó goats have two dark lines on the face.
    if (coat.name === 'moxotó') t.pair((s) => c.triangles([s * 0.03, 0.045, 0.045, s * 0.052, 0.02, 0.075, s * 0.02, -0.045, 0.16], trim));
  });
  t.legs({ w: [woolly ? 0.07 : 0.062, 0.032, 0.022], foot: 0.045, thigh: 1.4 });
  t.tail(woolly ? 0.032 : 0.016, null, 0.4);
  if (coat.name === 'moxotó') c.skin(LIMB.body, () => c.box(0.03, 0.02, 0.6, trim, 0, 0.695, -0.05));
}

function dog(t: Tamer): void {
  const { c, f, coat } = t;
  const trim = coat.trim ?? coat.base;
  t.trunk([[0.445, -0.3, 0.045, 0.045, 0.05], [0.43, -0.25, 0.08, 0.075, 0.085], [0.425, -0.1, 0.078, 0.07, 0.085], [0.41, 0.06, 0.092, 0.085, 0.115], [0.415, 0.19, 0.088, 0.085, 0.11], [0.43, 0.27, 0.05, 0.055, 0.065]], 10);
  const [ny, nz] = f.neck;
  const [hy, hz] = f.head;
  t.neck([[ny - 0.03, nz - 0.07, 0.07, 0.075, 0.085], [(ny + hy) / 2, (nz + hz) / 2, 0.055, 0.056, 0.064], [hy, hz, 0.052, 0.05, 0.055]], 8);
  t.head(() => {
    c.tube([[0.015, -0.055, 0.048, 0.042, 0.05], [0.02, 0.0, 0.074, 0.062, 0.066], [0.01, 0.06, 0.066, 0.052, 0.058], [-0.012, 0.088, 0.042, 0.031, 0.038], [-0.022, 0.158, 0.031, 0.022, 0.027]], 9, t.paint);
    c.ball(0.019, coat.nose ?? '#33251f', 0, -0.009, 0.165, [1.1, 0.8, 0.8], 0, 0);
    c.fine(() => t.pair((s) => c.triangles([s * 0.006, -0.043, 0.162, s * 0.034, -0.034, 0.112, s * 0.006, -0.05, 0.12], coat.nose ?? '#33251f', 0)));
    t.eyes(0.045, 0.034, 0.083, 0.0125);
    // Ears that fold over.
    t.pair((s) => c.triangles([s * 0.03, 0.072, -0.01, s * 0.078, 0.052, -0.03, s * 0.082, 0.088, 0.0, s * 0.082, 0.088, 0, s * 0.078, 0.052, -0.03, s * 0.112, 0.012, 0.03, s * 0.03, 0.072, -0.01, s * 0.082, 0.088, 0, s * 0.055, 0.05, 0.035, s * 0.082, 0.088, 0, s * 0.112, 0.012, 0.03, s * 0.055, 0.05, 0.035], trim));
  });
  t.legs({ w: [0.05, 0.03, 0.022], foot: 0.034, paw: true, thigh: 1.45 });
  t.tail(0.018, null, 0.55);
}

function cat(t: Tamer): void {
  const { c, f, coat } = t;
  const [ny, nz] = f.neck;
  const [hy, hz] = f.head;
  const stripes: Paint = coat.name === 'rajado' || coat.name === 'laranja' ? (x, y, z) => (y > 0.2 && Math.abs((z * 16) % 1) < 0.32 ? coat.trim! : typeof t.paint === 'string' ? t.paint : t.paint(x, y, z)) : t.paint;
  c.skin(LIMB.body, () => c.tube([[0.225, -0.19, 0.03, 0.03, 0.035], [0.215, -0.15, 0.053, 0.048, 0.058], [0.21, -0.02, 0.055, 0.047, 0.062], [0.215, 0.1, 0.05, 0.046, 0.056], [0.225, 0.165, 0.028, 0.03, 0.034]], 9, stripes));
  t.neck([[ny - 0.015, nz - 0.03, 0.038, 0.038, 0.042], [hy, hz, 0.034, 0.034, 0.036]], 7);
  t.head(() => {
    c.tube([[0.012, -0.04, 0.03, 0.028], [0.018, 0.0, 0.054, 0.046, 0.044], [0.012, 0.042, 0.044, 0.036, 0.036], [0.0, 0.066, 0.02, 0.015, 0.018]], 9, stripes).ball(0.007, coat.nose ?? '#d99a8a', 0, 0.007, 0.068, [1.2, 0.8, 0.6], 0, 0);
    t.pair((s) => { c.ball(0.0095, '#9ab04a', s * 0.023, 0.026, 0.047, [1, 1, 0.5], 0, 0).ball(0.006, EYE, s * 0.0235, 0.026, 0.0515, [0.5, 1.2, 0.4], 0, 0); c.add(new THREE.ConeGeometry(0.02, 0.042, 4).translate(s * 0.031, 0.075, 0.002), coat.trim ?? coat.base); });
  });
  t.legs({ w: [0.026, 0.017, 0.013], foot: 0.018, paw: true, thigh: 1.5 });
  t.tail(0.012, null, 0.7);
}

function capybara(t: Tamer): void {
  const { c, coat } = t;
  t.trunk([[0.4, -0.44, 0.08, 0.08], [0.43, -0.37, 0.18, 0.17, 0.2], [0.45, -0.17, 0.23, 0.2, 0.25], [0.46, 0.08, 0.22, 0.19, 0.24], [0.48, 0.24, 0.175, 0.17, 0.2], [0.5, 0.33, 0.1, 0.1, 0.12]], 11, { vary: 0.07 });
  t.neck([[0.48, 0.2, 0.15, 0.155, 0.17], [0.55, 0.34, 0.125, 0.125, 0.135], [0.6, 0.44, 0.105, 0.1, 0.11]], 9);
  t.head(() => {
    c.tube([[0.0, -0.05, 0.1, 0.09, 0.1], [0.0, 0.06, 0.102, 0.095, 0.115], [-0.012, 0.15, 0.092, 0.095, 0.115], [-0.02, 0.215, 0.082, 0.092, 0.105]], 9, t.paint).tube([[-0.02, 0.208, 0.084, 0.094, 0.108], [-0.025, 0.24, 0.07, 0.078, 0.085]], 9, coat.nose!);
    t.eyes(0.088, 0.05, 0.08, 0.014);
    t.pair((s) => c.ball(0.03, coat.trim!, s * 0.075, 0.09, -0.01, [0.6, 1, 0.8], 0));
  });
  t.legs({ w: [0.09, 0.05, 0.036], foot: 0.035, paw: true, thigh: 1.4 });
}

/** Loads, a saddle, bells and the yoke. */
function harness(t: Tamer, gear: Gear): void {
  const { c, f } = t;
  const k = f.hip / 0.8;
  const top = (f.neck[0] + f.tail[0]) / 2;
  c.skin(LIMB.body, () => {
    if (gear === 'baskets' || gear === 'chests') {
      // The straw pad and the wooden pack saddle under the load.
      c.sheet((u, v) => { const a = (u - 0.5) * 2.6; return [Math.sin(a) * 0.27 * k, top - 0.23 * k + Math.cos(a) * 0.29 * k, (-0.42 + v * 0.8) * k]; }, 6, 1, STRAW[1], 0.08);
      for (const z of [-0.28, 0.2]) t.pair((s) => c.beam([0, top + 0.2 * k, z * k], [s * 0.26 * k, top - 0.05 * k, z * k], 0.03, DARK_WOOD, 5));
      t.pair((s) => {
        if (gear === 'baskets') {
          c.at(s * 0.47 * k, top - 0.44 * k, -0.04 * k, 0, () => {
            c.loft([{ at: [0, 0, 0], w: 0.15 * k, f: 0.2 * k }, { at: [0, 0.28 * k, 0], w: 0.2 * k, f: 0.26 * k }, { at: [0, 0.52 * k, 0], w: 0.215 * k, f: 0.28 * k }], 10, (_x, y, z) => STRAW[Math.abs(Math.floor(y * 22) + Math.floor(z * 12)) % 3]!, { vary: 0.05 });
            c.loft([{ at: [0, 0.5 * k, 0], w: 0.228 * k, f: 0.293 * k }, { at: [0, 0.545 * k, 0], w: 0.228 * k, f: 0.293 * k }], 10, STRAW[2], { open: 'both' });
            for (let i = 0; i < 4; i++) c.ball(0.105 * k, [CLOTH[3], CLOTH[0], CLOTH[4], CLOTH[1]][i]!, (i % 2 ? 0.08 : -0.08) * k, 0.55 * k, (i - 1.5) * 0.12 * k, [1, 0.7, 1.1], 1);
          });
        } else {
          c.box(0.27 * k, 0.4 * k, 0.72 * k, '#8a5a35', s * 0.44 * k, top - 0.2 * k, -0.04 * k, 0.05);
          for (const z of [-0.27, 0.19]) c.box(0.295 * k, 0.42 * k, 0.05 * k, DARK_WOOD, s * 0.44 * k, top - 0.2 * k, z * k);
        }
        c.beam([s * 0.05, top + 0.18 * k, 0.05 * k], [s * 0.46 * k, top + 0.03 * k, 0.05 * k], 0.013, '#d8c79a', 4);
      });
      if (gear === 'chests') c.beam([-0.34 * k, top + 0.15 * k, -0.02], [0.34 * k, top + 0.15 * k, -0.02], 0.12 * k, CLOTH[4], 8).beam([-0.3 * k, top + 0.13 * k, -0.22 * k], [0.3 * k, top + 0.13 * k, -0.22 * k], 0.1 * k, CLOTH[1], 8);
    }
    if (gear === 'saddle') {
      c.sheet((u, v) => { const a = (u - 0.5) * 3; return [Math.sin(a) * 0.24 * k, top - 0.22 * k + Math.cos(a) * 0.27 * k, (-0.32 + v * 0.55) * k]; }, 6, 1, CLOTH[0], 0.05);
      c.tube([[top + 0.13 * k, -0.3 * k, 0.13 * k, 0.03], [top + 0.06 * k, -0.16 * k, 0.14 * k, 0.03], [top + 0.06 * k, 0.04 * k, 0.11 * k, 0.03], [top + 0.16 * k, 0.15 * k, 0.05 * k, 0.03]], 8, '#6b3d22');
      t.pair((s) => c.beam([s * 0.2 * k, top - 0.02 * k, -0.03], [s * 0.27 * k, top - 0.42 * k, 0], 0.018, '#5a3420', 4).box(0.05, 0.015, 0.13, '#8a8f93', s * 0.27 * k, top - 0.45 * k, 0.01));
    }
  });
  if (gear === 'yoke') return;
  const [hy, hz] = f.head;
  const horse = t.kind === 'horse' || t.kind === 'mule' || t.kind === 'donkey';
  const m = k * 1.06;
  if (horse) c.skin(LIMB.head, () => {
    // The halter.
    const strap = gear === 'madrinha' ? CLOTH[0] : DARK_WOOD;
    c.loft([{ at: [0, hy - 0.2 * m, hz + 0.235 * m], w: 0.069 * m, f: 0.062 * m, b: 0.082 * m, tilt: 0.85 }, { at: [0, hy - 0.225 * m, hz + 0.255 * m], w: 0.066 * m, f: 0.06 * m, b: 0.076 * m, tilt: 0.85 }], 9, strap, { open: 'both' });
    t.pair((s) => c.beam([s * 0.066 * m, hy - 0.21 * m, hz + 0.24 * m], [s * 0.088 * m, hy + 0.03 * m, hz + 0.0], 0.011, strap, 4));
    if (gear === 'madrinha' || gear === 'baskets' || gear === 'chests') for (let i = 0; i < 5; i++) c.box(0.03 * m, 0.11 * m, 0.018, gear === 'madrinha' && i % 2 ? CLOTH[1] : gear === 'madrinha' ? CLOTH[0] : DARK_WOOD, (i - 2) * 0.034 * m, hy + 0.01 * m, hz + 0.11 * m);
    if (gear === 'madrinha') c.ball(0.045, CLOTH[0], 0, hy + 0.11 * m, hz, [1, 1.2, 1], 0);
  });
  if (gear === 'madrinha' || gear === 'bell') c.skin(LIMB.neck, () => {
    const [ny, nz] = f.neck;
    const [y, z] = [ny + (hy - ny) * 0.35, nz + (hz - nz) * 0.35];
    const tilt = Math.atan2(hz - nz, ny - hy);
    const wide = (horse ? 0.125 : 0.155) * k;
    c.loft([{ at: [0, y, z], w: wide, f: wide * 1.4, b: wide * 1.6, tilt }, { at: [0, y + 0.03, z + 0.02], w: wide * 0.97, f: wide * 1.36, b: wide * 1.55, tilt }], 9, gear === 'madrinha' ? CLOTH[0] : DARK_WOOD, { open: 'both' });
    const low = [y - wide * 1.6 * Math.sin(tilt), z - wide * 1.6 * Math.cos(tilt)] as const;
    c.loft([{ at: [0, low[0] - 0.12, low[1] + 0.02], w: 0.06, f: 0.045 }, { at: [0, low[0], low[1] + 0.02], w: 0.035, f: 0.03 }], 7, GOLD);
  });
}

/** Two oxen under one yoke, 1.1 m apart: the beam lies over both necks. */
/** Where the pole of a yoke ends, from the ground and from between the oxen. */
export const HITCH = { y: 0.86, z: -1.2 } as const;

export function drawYoke(c: Clay, apart: number): void {
  const { neck: [y, z] } = FRAMES.ox;
  c.loft([-1, -0.6, -0.42, 0, 0.42, 0.6, 1].map((u) => ({ at: [u * (apart / 2 + 0.32), y + 0.29 + (Math.abs(u) < 0.5 ? 0.03 : 0), z + 0.02] as const, w: 0.001, f: 0.05 })), 6, WOOD[1]);
  c.beam([-(apart / 2 + 0.34), y + 0.3, z + 0.02], [apart / 2 + 0.34, y + 0.3, z + 0.02], 0.055, WOOD[1], 7);
  for (const s of [-1, 1]) for (const d of [-0.19, 0.19]) c.beam([s * (apart / 2) + d, y + 0.36, z + 0.02], [s * (apart / 2) + d * 0.95, y - 0.22, z + 0.05], 0.016, WOOD[2], 5);
  c.beam([0, y + 0.24, z + 0.05], [0, HITCH.y, HITCH.z], 0.05, WOOD[0], 6, 0.06);
}

export function buildBeast(kind: BeastKind, coat: Coat, young: boolean, gear: readonly Gear[], plain: boolean): THREE.BufferGeometry {
  const c = new Clay(coat.name.length * 13 + kind.length, plain);
  const low = { cow: 0.72, ox: 0.76, pig: 0.27, horse: 0.86, mule: 0.86, donkey: 0.67, goat: 0.46, sheep: 0, dog: 0.36, cat: 0.18, capybara: 0.28 }[kind];
  const t = new Tamer(c, kind, coat, low);
  switch (kind) {
    case 'cow': cattle(t, false, young); break;
    case 'ox': cattle(t, true, false); break;
    case 'pig': pig(t); break;
    case 'horse': case 'mule': case 'donkey': equine(t); break;
    case 'goat': smallRuminant(t, false, young); break;
    case 'sheep': smallRuminant(t, true, young); break;
    case 'dog': dog(t); break;
    case 'cat': cat(t); break;
    case 'capybara': capybara(t); break;
  }
  for (const thing of gear) harness(t, thing);
  return c.geometry();
}
