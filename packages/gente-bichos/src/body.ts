import * as THREE from 'three';
import { BOOT, CLOTH, EYE, FLOWERS, GOLD, INSIDE, LEATHER, OCHRE, PINK, RED, STRAW, WHITE } from './colors';
import { between, Clay, smooth } from './clay';
import type { Paint, Pull, Ring, Skin, Vec3 } from './clay';
import type { Look } from './looks';
import { BONE, RIGS } from './rig';
import type { Rig, Side } from './rig';

/** The trunk from the hips up: height, half width, front and back. */
type Outline = readonly (readonly [y: number, w: number, f: number, b: number])[];
const TRUNKS: Record<'man' | 'woman' | 'child', Outline> = {
  man: [[-0.1, 0.135, 0.1, 0.115], [0, 0.148, 0.108, 0.118], [0.1, 0.143, 0.108, 0.1], [0.22, 0.16, 0.12, 0.105], [0.34, 0.182, 0.125, 0.112], [0.42, 0.186, 0.108, 0.105], [0.465, 0.135, 0.08, 0.085], [0.5, 0.066, 0.062, 0.066]],
  woman: [[-0.1, 0.145, 0.105, 0.125], [0, 0.152, 0.11, 0.124], [0.1, 0.124, 0.1, 0.096], [0.2, 0.134, 0.112, 0.098], [0.3, 0.152, 0.148, 0.102], [0.36, 0.158, 0.13, 0.1], [0.42, 0.16, 0.098, 0.096], [0.465, 0.115, 0.074, 0.08], [0.5, 0.06, 0.056, 0.062]],
  child: [[-0.1, 0.125, 0.1, 0.11], [0, 0.135, 0.108, 0.112], [0.1, 0.134, 0.114, 0.1], [0.2, 0.14, 0.114, 0.1], [0.32, 0.153, 0.108, 0.102], [0.39, 0.153, 0.096, 0.094], [0.435, 0.11, 0.074, 0.076], [0.465, 0.058, 0.056, 0.058]],
};

const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
export const shadeOf = (color: string, light: number): string => `#${new THREE.Color(color).offsetHSL(0, 0, light).getHexString()}`;

/** Draws one person. It holds the measures that clothes need to lie on the body. */
class Tailor {
  private readonly rig: Rig;
  private readonly trunk: Outline;
  private readonly girth: number;
  /** The spine bends softly between the hips and the chest. */
  private readonly spine: Skin;

  constructor(private readonly c: Clay, private readonly look: Look) {
    this.rig = RIGS[look.body];
    this.trunk = TRUNKS[look.body];
    this.girth = look.girth ?? 1;
    this.spine = (_x, y) => between(BONE.hips, BONE.chest, smooth(0.02, 0.2, y - this.rig.hip));
  }

  draw(): void {
    const { c, look } = this;
    c.skin(this.spine, () => this.dressTrunk());
    if (look.skirt) this.dressSkirt(look.skirt);
    for (const s of [-1, 1] as const) {
      this.leg(s);
      this.arm(s);
    }
    c.skin(BONE.head, () => c.at(0, this.rig.hip + this.rig.neck, 0, 0, () => this.head()));
  }

  /** Half width, front and back of the trunk at a height above the hips. */
  private size(y: number): readonly [number, number, number] {
    const { trunk, girth } = this;
    const i = Math.max(1, trunk.findIndex((r) => r[0] >= y));
    const a = trunk[i - 1]!;
    const b = trunk[i] ?? trunk.at(-1)!;
    const t = Math.min(1, Math.max(0, (y - a[0]) / (b[0] - a[0] || 1)));
    const wide = 1 + (girth - 1) * (1 - smooth(0.36, 0.5, y));
    // Whoever is stout is so at the belly first.
    const belly = Math.max(0, girth - 1) * 0.32 * smooth(-0.1, 0.08, y) * (1 - smooth(0.16, 0.36, y));
    const child = this.look.expecting ? 0.115 * smooth(-0.1, 0.1, y) * (1 - smooth(0.16, 0.34, y)) : 0;
    return [mix(a[1], b[1], t) * wide + child * 0.12, mix(a[2], b[2], t) * wide + belly + child, mix(a[3], b[3], t) * wide];
  }

  /** A point on the clothes. `a` turns from the front to the left side. */
  private on(a: number, y: number, lift = 0): Vec3 {
    const [w, f, b] = this.size(y);
    return [Math.sin(a) * (w + lift), this.rig.hip + y, Math.cos(a) * ((Math.cos(a) > 0 ? f : b) + lift)];
  }

  private rings(heights: readonly number[], lift = 0): Ring[] {
    return heights.map((y) => { const [w, f, b] = this.size(y); return { at: [0, this.rig.hip + y, 0], w: w + lift, f: f + lift, b: b + lift }; });
  }

  /** A strip of cloth through some places of the body. */
  private strap(from: readonly [a: number, y: number], to: readonly [a: number, y: number], wide: number, color: string, lift: number, pieces = 4): void {
    this.c.sheet((u, v) => {
      const y = mix(from[1], to[1], u);
      return this.on(mix(from[0], to[0], u) + ((v - 0.5) * wide) / 0.13, y, lift);
    }, pieces, 1, color);
  }

  /** Small flowers here and there, as on chita. */
  private printed(cloth: string, flower: string | undefined): Paint {
    return flower ? () => (this.c.rng() < 0.2 ? flower : cloth) : cloth;
  }

  private dressTrunk(): void {
    const { c, look, rig } = this;
    const { hip } = rig;
    const top = look.jacket ?? look.top;
    const neck = this.trunk.at(-1)![0];
    const waist = look.skirt ? 0.09 : 0.05;
    if (!look.skirt) c.loft(this.rings([-0.13, -0.08, 0, waist + 0.01], 0.004), 10, look.bottom);
    const print = look.skirt ? undefined : look.print;
    const heights = look.body === 'woman' ? [waist, 0.13, 0.21, 0.3, 0.36, 0.42, 0.465, neck] : [waist, 0.12, 0.22, 0.33, neck - 0.085, neck - 0.038, neck];
    // The shirt is loose over the belt.
    c.loft(this.rings(heights, look.priest ? 0.018 : 0.005), 10, this.printed(look.top, print));
    c.loft([{ at: [0, hip + neck - 0.025, -0.002], w: 0.05, f: 0.048 }, { at: [0, hip + neck + 0.075, 0.008], w: 0.046, f: 0.045 }], 7, look.skin);

    // Collars.
    const collar = look.kerchief ? 'round' : look.collar ?? (look.body === 'man' ? 'open' : 'round');
    if (collar === 'open') {
      c.sheet((u, v) => this.on((u - 0.5) * 1.7 * (1 - v), mix(neck - 0.002, neck - 0.15, v), 0.011), 4, 3, look.skin);
      for (const s of [-1, 1]) this.strap([s * 1.25, neck - 0.004], [s * 0.1, neck - 0.155], 0.034, shadeOf(look.top, 0.045), 0.02, 3);
    } else if (collar === 'ruffle') {
      c.loft([{ at: [0, hip + neck - 0.03, 0], w: 0.1, f: 0.092 }, { at: [0, hip + neck + 0.012, 0.002], w: 0.07, f: 0.07 }], 10, WHITE, { rough: (r, i) => (r ? 0 : i % 2 ? 0.16 : -0.05), open: 'both' });
    } else if (collar === 'closed') c.loft([{ at: [0, hip + neck - 0.03, 0], w: 0.07, f: 0.066 }, { at: [0, hip + neck + 0.022, 0.004], w: 0.054, f: 0.053 }], 8, shadeOf(look.top, 0.03));
    if (!look.jacket && !look.priest && look.body !== 'woman') c.fine(() => { for (let i = 0; i < 3; i++) { const [x, y, z] = this.on(0, 0.13 + i * 0.085, 0.009); c.box(0.014, 0.014, 0.008, shadeOf(look.top, -0.25), x, y, z, 0); } });

    if (look.belt) c.loft(this.rings([0.025, 0.072], 0.012), 10, look.belt, { open: 'both' }).fine(() => { if (!look.skirt) { const [, y, z] = this.on(0, 0.05, 0.016); c.box(0.045, 0.04, 0.012, look.belt === STRAW[0] ? STRAW[2] : GOLD, 0, y, z); } });
    if (look.braces) for (const s of [-1, 1]) { this.strap([s * 0.62, 0.05], [s * 0.72, 0.44], 0.03, look.braces, 0.011); this.strap([Math.PI - s * 0.3, 0.05], [Math.PI - s * 0.75, 0.44], 0.03, look.braces, 0.011); }
    if (look.vest) {
      // Open at the front, with the shirt showing.
      const open = 0.34;
      c.sheet((u, v) => this.on(open + u * (Math.PI * 2 - open * 2) + (v > 0.7 ? 0 : 0), mix(-0.01, 0.44 - 0.03 * Math.cos(u * Math.PI * 2), v), 0.017), 12, 4, look.vest);
      c.fine(() => { for (const s of [-1, 1]) this.strap([s * 0.4, 0.42], [s * 0.36, 0], 0.03, shadeOf(look.vest!, 0.07), 0.021, 3); const [x, y, z] = this.on(0.6, 0.12, 0.024); c.box(0.05, 0.009, 0.006, GOLD, x, y, z, 0); });
    }
    if (look.jacket) {
      const open = 0.24;
      c.sheet((u, v) => {
        const y = mix(-0.17, 0.445 - 0.02 * Math.cos(u * Math.PI * 2), v);
        return this.on(open + u * (Math.PI * 2 - open * 2), Math.max(y, -0.1), 0.02 + Math.max(0, 0.05 - v * 0.2)).map((k, i) => (i === 1 ? hip + y : k)) as unknown as Vec3;
      }, 12, 5, top);
      for (const s of [-1, 1]) c.triangles([...this.on(s * 0.95, neck - 0.012, 0.024), ...this.on(s * 0.2, 0.17, 0.028), ...this.on(s * 0.72, 0.34, 0.034)], shadeOf(top, 0.09));
      c.fine(() => { const [x, y, z] = this.on(0.62, 0.33, 0.034); c.box(0.035, 0.02, 0.008, WHITE, x, y, z, 0); });
    }
    if (look.kerchief) {
      c.loft([{ at: [0, hip + neck - 0.055, 0], w: 0.118, f: 0.102 }, { at: [0, hip + neck + 0.012, 0.004], w: 0.062, f: 0.062 }], 9, look.kerchief, { open: 'both' });
      c.triangles([...this.on(-0.24, neck - 0.045, 0.026), ...this.on(0.24, neck - 0.045, 0.026), ...this.on(0.05, neck - 0.17, 0.02)], look.kerchief);
    }
    if (look.shawl) {
      // A triangle of wool: its point falls down the back and its ends cross at the chest.
      const { shoulder } = rig;
      const wool = this.striped(look.shawl);
      const loose: Skin = (x, y, z) => (Math.abs(x) < shoulder.x * 0.75 ? this.spine(x, y, z) : between(BONE.chest, x < 0 ? BONE.armR : BONE.armL, 0.45));
      c.skin(loose, () => c.sheet((u, v) => {
        const a = 0.12 + u * (Math.PI * 2 - 0.24);
        const low = 0.27 - 0.2 * Math.max(0, -Math.cos(a)) ** 2 + 0.03 * Math.cos(a);
        const y = mix(neck - 0.015, low, v);
        const [x, , z] = this.on(a, Math.min(y, neck - 0.03), 0.024 + v * 0.03 + Math.sin(a) ** 2 * 0.026 * Math.min(1, v * 3));
        return [x * (1 + v * 0.14), hip + y, z];
      }, 14, 3, wool));
    }
    if (look.sash) {
      this.strap([-0.95, neck - 0.045], [0.75, 0.07], 0.06, look.sash, 0.014, 6);
      this.strap([Math.PI + 0.95, neck - 0.045], [Math.PI - 0.75, 0.07], 0.06, look.sash, 0.014, 6);
      c.loft(this.rings([0.02, 0.08], 0.013), 10, look.sash, { open: 'both' }).ball(0.045, GOLD, ...this.on(0.55, neck - 0.16, 0.02), [1, 1, 0.5], 0);
    }
    if (look.patches) c.fine(() => { this.strap([2.5, 0.22], [2.55, 0.32], 0.08, look.patches![0], 0.01, 1); this.strap([0.75, 0.12], [0.72, 0.2], 0.06, look.patches![1], 0.01, 1); });
    if (look.priest) {
      for (const s of [-1, 1]) this.strap([s * 0.5, 0.05], [s * 0.6, neck - 0.04], 0.055, OCHRE, 0.026, 4);
      c.box(0.05, 0.085, 0.012, GOLD, 0, hip + 0.27, this.size(0.27)[1] + 0.03).box(0.08, 0.024, 0.013, GOLD, 0, hip + 0.285, this.size(0.28)[1] + 0.03);
    }
    if (look.clown) this.costume();
    if (look.baby) this.baby(look.baby);
  }

  private striped(color: string): Paint {
    const { hip } = this.rig;
    return (_x, y) => (Math.abs(((y - hip) * 14) % 1) < 0.3 ? shadeOf(color, 0.12) : color);
  }

  private costume(): void {
    const { c, look, rig } = this;
    const { second } = look.clown!;
    for (let i = 0; i < 14; i++) { const [x, y, z] = this.on(i * 0.9, 0.05 + (i % 4) * 0.11, 0.012); c.ball(0.055, i % 2 ? second : WHITE, x, y, z, [1, 1, 1], 0, 0.02); }
    c.loft([{ at: [0, rig.hip - 0.17, 0], w: 0.33, f: 0.3 }, { at: [0, rig.hip + 0.08, 0], w: 0.18, f: 0.15 }], 12, second, { open: 'start', rough: (r, i) => (r ? 0 : i % 2 ? 0.08 : -0.08) });
    c.loft([{ at: [0, rig.hip + 0.45, 0], w: 0.19, f: 0.18 }, { at: [0, rig.hip + 0.52, 0], w: 0.08, f: 0.08 }], 12, WHITE, { rough: (r, i) => (r ? 0 : i % 2 ? 0.14 : -0.06) });
  }

  private baby({ skin, hair, cloth }: NonNullable<Look['baby']>): void {
    const { c, rig } = this;
    const { hip } = rig;
    c.loft([{ at: [0, hip + 0.1, -0.12], w: 0.07, f: 0.05, b: 0.05 }, { at: [0, hip + 0.18, -0.16], w: 0.125, f: 0.06, b: 0.1 }, { at: [0, hip + 0.3, -0.16], w: 0.115, f: 0.05, b: 0.08 }, { at: [0, hip + 0.38, -0.13], w: 0.08, f: 0.04, b: 0.05 }], 9, this.striped(cloth));
    this.strap([-0.9, 0.44], [0.9, 0.2], 0.09, cloth, 0.016, 6);
    this.strap([0.9, 0.44], [1.6, 0.4], 0.07, cloth, 0.016, 2);
    c.ball(0.075, skin, 0.03, hip + 0.44, -0.19, [0.95, 1, 1], 1, 0.02).ball(0.077, hair, 0.035, hip + 0.462, -0.205, [0.97, 0.85, 0.95], 1);
    for (const s of [-1, 1]) c.beam([s * 0.13, hip + 0.15, -0.08], [s * 0.175, hip + 0.1, 0.03], 0.025, skin, 5, 0.02);
  }

  /** The skirt has bones of its own, which follow the legs: loosely when they walk, and over the knees when they sit. */
  private dressSkirt(long: number): void {
    const { c, look, rig } = this;
    const { hip, thigh } = rig;
    const carried: Skin = (x, y) => {
      const down = hip - y;
      const loose = smooth(0, 0.22, down) * 0.94;
      const left = smooth(-0.11, 0.11, x);
      const low = smooth(thigh - 0.1, thigh + 0.1, down) * 0.92;
      const pull: [number, number][] = [[BONE.hips, 1 - loose]];
      // Four bones at most: the leg that is nearer goes first.
      const legs: [number, number][] = [[BONE.skirtL, loose * left * (1 - low)], [BONE.skirtR, loose * (1 - left) * (1 - low)], [BONE.hemL, loose * left * low], [BONE.hemR, loose * (1 - left) * low]];
      legs.sort((a, b) => b[1] - a[1]);
      pull.push(...legs.slice(0, 3));
      const sum = pull.reduce((s, [, v]) => s + v, 0);
      return pull.map(([b, v]) => [b, v / sum] as const) as Pull;
    };
    const wide = (d: number): number => mix(0, look.priest ? 0.085 : 0.15, (d / 0.62) ** 0.85);
    const ring = (d: number, lift = 0): Ring => {
      const [w, f, b] = this.size(Math.max(-0.1, -d));
      const more = d <= 0 ? 0 : wide(d);
      return { at: [0, hip - d, 0], w: w + more + lift, f: f + more * 0.9 + lift, b: b + more + lift };
    };
    const pleat = (r: number, i: number): number => (r < 2 ? 0 : (i % 2 ? 1 : -1) * 0.012 * r);
    c.skin(carried, () => {
      const steps = [-0.1, -0.03, 0.08, 0.22, long * 0.6, long * 0.82, long];
      c.loft(steps.map((d) => ring(d, 0.007)), 14, look.bottom, { rough: pleat, open: 'end', vary: 0.05 });
      if (look.print) c.fine(() => {
        // Little flowers all over, as on chita.
        for (let i = 0; i < 34; i++) {
          const a = i * 0.7549 * Math.PI * 2;
          const r = ring(0.1 + ((i * 0.5698) % 1) * (long - 0.17), 0.016);
          const p = (da: number, dy: number): Vec3 => [Math.sin(a + da) * r.w, r.at[1] + dy, Math.cos(a + da) * (Math.cos(a + da) > 0 ? r.f : r.b!)];
          const size = 0.02 + (i % 3) * 0.004;
          const wideAt = size / r.w;
          c.sheet((u, v) => (u + v === 0 ? p(0, -size) : u + v === 2 ? p(0, size) : u ? p(wideAt, 0) : p(-wideAt, 0)), 1, 1, i % 4 ? look.print! : shadeOf(look.bottom, 0.16), 0);
        }
      });
      if (look.hem) c.loft([ring(long * 0.88, 0.014), ring(long + 0.012, 0.016)], 14, look.hem, { rough: (_r, i) => pleat(5, i), open: 'both' });
      if (look.priest) c.loft([ring(-0.08, 0.022), ring(0.12, 0.024), ring(0.34, 0.03)], 14, WHITE, { open: 'end', rough: pleat });
      if (look.patches) c.fine(() => c.sheet((u, v) => { const r = ring(mix(0.3, 0.42, v), 0.02); const a = 0.5 + u * 0.42; return [Math.sin(a) * r.w, r.at[1], Math.cos(a) * r.f]; }, 1, 1, look.patches![0]));
      if (!look.apron) return;
      const end = Math.min(long * 0.8, 0.46);
      c.sheet((u, v) => { const r = ring(mix(-0.08, end, v), 0.024 + v * 0.018); const a = (u - 0.5) * mix(1.7, 1.25, v); return [Math.sin(a) * r.w, r.at[1], Math.cos(a) * r.f]; }, 5, 4, look.apron);
      c.fine(() => c.sheet((u, v) => { const r = ring(mix(end * 0.42, end * 0.68, v), 0.036); const a = 0.12 + u * 0.32; return [Math.sin(a) * r.w, r.at[1], Math.cos(a) * r.f]; }, 1, 1, shadeOf(look.apron!, -0.08)));
      c.loft([ring(-0.1, 0.016), ring(-0.055, 0.018)], 10, look.apron, { open: 'both' });
      c.fine(() => { for (const s of [-1, 1]) c.triangles([0, hip + 0.09, -0.13, s * 0.075, hip + 0.125, -0.17, s * 0.07, hip + 0.045, -0.17, 0, hip + 0.08, -0.13, s * 0.045, hip - 0.1, -0.185, s * 0.012, hip - 0.1, -0.185], look.apron!); });
    });
    if (look.skirt && look.apron && look.body !== 'man' && look.vest === undefined && look.apron === WHITE) c.skin(this.spine, () => c.sheet((u, v) => this.on((u - 0.5) * 1.05, mix(0.09, 0.33, v), 0.016), 3, 2, look.apron!));
  }

  private leg(s: Side): void {
    const { c, look, rig } = this;
    const { hip, thigh, legX } = rig;
    const x = s * legX;
    const knee = hip - thigh;
    const [upper, lower, foot] = s < 0 ? [BONE.thighR, BONE.shinR, BONE.footR] : [BONE.thighL, BONE.shinL, BONE.footL];
    const skin: Skin = (_x, y) => (y > hip - 0.09 ? between(upper, BONE.hips, smooth(hip - 0.09, hip + 0.03, y) * 0.6) : y > knee ? between(upper, lower, 1 - smooth(knee - 0.055, knee + 0.055, y)) : between(upper, lower, 1 - smooth(knee - 0.055, knee + 0.055, y)));
    const g = 1 + ((look.girth ?? 1) - 1) * 0.6;
    const at = (y: number, w: number, f: number, b = f, z = 0): Ring => ({ at: [x, y, z], w: w * g, f: f * g, b: b * g });
    const bare = look.feet !== 'boots' && look.feet !== 'shoes';
    const flesh = [at(knee + 0.12, 0.056, 0.056), at(knee + 0.02, 0.044, 0.05, 0.044), at(knee - 0.1, 0.043, 0.036, 0.056, -0.004), at(rig.ankle + 0.05, 0.028, 0.03), at(rig.ankle - 0.02, 0.031, 0.034)];
    c.skin(skin, () => {
      if (look.skirt) {
        c.loft(flesh, 7, look.skin);
        return;
      }
      const cut = look.legs ?? 'long';
      const end = cut === 'knee' ? knee - 0.05 : cut === 'rolled' ? knee - 0.15 : look.feet === 'boots' ? knee - 0.13 : 0.055;
      const cloth = [at(hip + 0.02, 0.078, 0.088, 0.1), at(hip - 0.1, 0.08, 0.09, 0.098), at(knee + 0.12, 0.068, 0.074), at(knee, 0.058, 0.064), at(Math.max(end + 0.01, knee - 0.12), 0.058, 0.056, 0.064)];
      if (cut === 'long' && look.feet !== 'boots') cloth.push(at(end, 0.052, 0.056, 0.06));
      else cloth.push(at(end, 0.056, 0.057, 0.062));
      c.loft(cloth, 8, look.clown && s > 0 ? look.clown.second : look.bottom);
      if (cut !== 'long') { c.loft([at(end - 0.012, 0.064, 0.066, 0.07), at(end + 0.035, 0.065, 0.067, 0.071)], 8, shadeOf(look.bottom, 0.08)); c.loft(flesh.slice(1), 7, look.skin); }
      if (look.patches && s > 0) c.fine(() => c.sheet((u, v) => { const a = (u - 0.5) * 1.5; return [x + Math.sin(a) * 0.069, knee + mix(-0.045, 0.06, v), Math.cos(a) * 0.075]; }, 2, 2, look.patches![1]));
    });
    const sole = (y: number, z: number, w: number, up: number): Ring => ({ at: [x + s * 0.006, y, z], w, f: up, b: y, tilt: Math.PI / 2 });
    c.skin(foot, () => {
      if (bare) {
        c.loft([sole(0.028, -0.052, 0.026, 0.03), sole(0.03, -0.02, 0.036, 0.055), sole(0.026, 0.055, 0.042, 0.036), sole(0.018, 0.12, 0.05, 0.018), sole(0.014, 0.158, 0.034, 0.012)], 8, look.skin);
        // Toes.
        c.fine(() => { for (let i = 0; i < 4; i++) c.ball(0.0145 - i * 0.0015, look.skin, x + s * 0.006 - s * (0.03 - i * 0.019), 0.014, 0.158 - i * 0.008, [1, 0.9, 1.3], 0); });
        return;
      }
      const leather = look.feet === 'boots' ? BOOT : LEATHER;
      c.loft([sole(0.045, -0.066, 0.034, 0.03), sole(0.045, -0.02, 0.045, 0.06), sole(0.04, 0.06, 0.05, 0.045), sole(0.034, 0.125, 0.055, 0.026), sole(0.03, 0.178, 0.036, 0.014)], 8, leather);
      c.box(0.098, 0.018, 0.2, shadeOf(leather, -0.08), x + s * 0.006, 0.009, 0.068).box(0.08, 0.03, 0.055, shadeOf(leather, -0.08), x + s * 0.006, 0.015, -0.038);
      c.fine(() => { for (let i = 0; i < 2; i++) c.box(0.05, 0.007, 0.01, look.feet === 'boots' ? shadeOf(BOOT, 0.14) : '#d9c39a', x + s * 0.006, 0.098 - i * 0.012, 0.03 + i * 0.026, 0); });
    });
    if (look.feet === 'boots') c.skin(lower, () => { c.loft([at(0.05, 0.05, 0.054), at(0.13, 0.048, 0.05, 0.054), at(knee - 0.13, 0.066, 0.064, 0.074), at(knee - 0.09, 0.068, 0.066, 0.076)], 8, BOOT, { open: 'end' }); });
    else if (!bare) c.skin(lower, () => { c.loft([at(0.05, 0.042, 0.046), at(0.115, 0.04, 0.043)], 8, LEATHER); });
  }

  private arm(s: Side): void {
    const { c, look, rig } = this;
    const { hip, shoulder, arm, fore } = rig;
    const [x, y] = [s * shoulder.x, hip + shoulder.y];
    const elbow = y - arm;
    const wrist = elbow - fore + 0.045;
    const [upper, lower] = s < 0 ? [BONE.armR, BONE.foreR] : [BONE.armL, BONE.foreL];
    const skin: Skin = (_x, py) => (py > y - 0.05 ? between(upper, BONE.chest, smooth(y - 0.06, y + 0.035, py) * 0.75) : between(upper, lower, 1 - smooth(elbow - 0.045, elbow + 0.045, py)));
    const g = 1 + ((look.girth ?? 1) - 1) * 0.5;
    const ring = (py: number, w: number, f = w, dx = 0): Ring => ({ at: [x + s * dx, py, 0], w: w * g, f: f * g });
    const sleeves = look.jacket || look.clown || look.priest ? 'long' : look.sleeves ?? 'long';
    const cloth = look.clown && s > 0 ? look.clown.second : look.jacket ?? look.top;
    c.skin(skin, () => {
      const end = sleeves === 'long' ? wrist + 0.02 : sleeves === 'rolled' ? elbow - 0.03 : elbow + 0.09;
      const puff = look.body === 'woman' || look.clown ? 0.008 : 0;
      c.loft([ring(y + 0.034, 0.018, 0.026, -0.03), ring(y + 0.018, 0.043, 0.05, -0.014), ring(y - 0.02, 0.056 + puff, 0.06, -0.002), ring(y - 0.09, 0.053 + puff, 0.057), ring(Math.max(elbow + 0.02, end + 0.02), 0.046 + puff, 0.05), ...(sleeves === 'long' ? [ring(elbow - 0.07, 0.044 + puff, 0.046)] : []), ring(end, sleeves === 'long' ? 0.036 : 0.048, sleeves === 'long' ? 0.04 : 0.052)], 7, this.printed(cloth, look.jacket || look.skirt ? undefined : look.print));
      if (sleeves === 'rolled') c.loft([ring(end - 0.012, 0.053, 0.056), ring(end + 0.034, 0.053, 0.056)], 7, shadeOf(cloth, 0.05));
      if (look.jacket) c.fine(() => c.loft([ring(wrist + 0.004, 0.033, 0.036), ring(wrist + 0.03, 0.033, 0.036)], 7, WHITE));
      c.loft([ring(Math.min(end + 0.03, elbow + 0.1), 0.037, 0.039), ring(elbow - 0.05, 0.036, 0.038), ring(wrist, 0.026, 0.029)], 6, look.skin);
    });
    // A mitten with a thumb reads better from above than five fingers.
    c.skin(lower, () => {
      const palm = shadeOf(look.skin, 0.03);
      c.loft([ring(wrist + 0.008, 0.026, 0.028), ring(wrist - 0.025, 0.026, 0.042), ring(wrist - 0.065, 0.024, 0.042), ring(wrist - 0.1, 0.014, 0.026)], 6, look.skin);
      c.fine(() => c.beam([x, wrist - 0.015, 0.03], [x - s * 0.012, wrist - 0.06, 0.062], 0.014, palm, 5, 0.01));
    });
  }

  private head(): void {
    const { c, look, rig } = this;
    const k = rig.head;
    c.at(0, 0, 0, 0, () => {
      const r = (y: number, w: number, f: number, b: number, z = 0): Ring => ({ at: [0, y * k, z * k], w: w * k, f: f * k, b: b * k });
      const jaw = look.body === 'man' ? 1 : look.body === 'woman' ? 0.9 : 0.94;
      if (look.clown) { this.mask(k); return; }
      c.loft([r(0.004, 0.05 * jaw, 0.055 * jaw, 0.03, 0.03), r(0.032, 0.086 * jaw, 0.088 * jaw, 0.06, 0.02), r(0.085, 0.108, 0.114, 0.1), r(0.15, 0.12, 0.12, 0.125), r(0.215, 0.118, 0.115, 0.13), r(0.27, 0.095, 0.09, 0.105), r(0.302, 0.05, 0.045, 0.055)], 12, look.skin, { vary: 0.018, twist: 0.5 });
      this.face(k);
      this.hair(k);
      if (look.scarf) this.scarf(k);
      if (look.hat) this.hat(k);
      if (look.veil) this.veil(k, look.veil);
    });
  }

  /** From the crown of the head to the middle of the back, wider as it falls. */
  private veil(k: number, color: string): void {
    const { c } = this;
    c.sheet((u, v) => {
      const a = Math.PI + (u - 0.5) * mix(2.9, 2.2, v);
      const out = mix(0.142, 0.235, v ** 0.8) + (Math.round(u * 10) % 2 ? 0.012 * v : 0);
      return [Math.sin(a) * out * k, mix(0.27, -0.52, v) * k, (Math.cos(a) * out * (1 + v * 0.1) - 0.02) * k];
    }, 10, 5, color, 0.02);
    for (let i = 0; i < 9; i++) { const a = -1.9 + i * 0.475; c.ball(0.027 * k, i % 3 ? WHITE : FLOWERS[i % 4]!, Math.sin(a) * 0.135 * k, (0.262 + Math.cos(a) * 0.02) * k, Math.cos(a) * 0.118 * k, [1, 0.9, 1], 0); }
  }

  private face(k: number): void {
    const { c, look } = this;
    const dark = new THREE.Color(look.skin).getHSL({ h: 0, s: 0, l: 0 }).l;
    const line = shadeOf(look.skin, dark < 0.36 ? -0.11 : -0.16);
    const at = (x: number, y: number, z: number): Vec3 => [x * k, y * k, z * k];
    const child = look.body === 'child';
    // The nose is what gives a face from above.
    const [nw, nl] = look.nose === 'broad' ? [0.026, 0.024] : look.nose === 'long' ? [0.017, 0.038] : [0.019, 0.03];
    const small = child ? 0.75 : 1;
    c.triangles([
      ...at(0, 0.168, 0.117), ...at(-nw * small, 0.102, 0.114), ...at(0, 0.108, 0.117 + nl * small),
      ...at(0, 0.168, 0.117), ...at(0, 0.108, 0.117 + nl * small), ...at(nw * small, 0.102, 0.114),
      ...at(-nw * small, 0.102, 0.114), ...at(nw * small, 0.102, 0.114), ...at(0, 0.108, 0.117 + nl * small),
    ], shadeOf(look.skin, 0.035), 0.02);
    for (const s of [-1, 1]) {
      c.fine(() => c.ball(0.021 * k, '#efe3d2', s * 0.0465 * k, 0.15 * k, 0.1035 * k, [1.05, child ? 1.05 : 0.85, 0.5], 1, 0));
      c.ball(0.0145 * k, EYE, s * 0.044 * k, 0.15 * k, 0.1115 * k, [0.85, child ? 1.35 : 1.15, 0.45], 0, 0);
      c.fine(() => {
        c.at(s * 0.046 * k, 0.186 * k, 0.11 * k, s * 0.32, () => c.box(0.042 * k, (look.old ? 0.014 : 0.01) * k, 0.012 * k, look.old ? look.hair : shadeOf(look.hair, 0.02), 0, 0, 0, 0), 0, -s * 0.12);
        c.ball(0.03 * k, look.skin, s * 0.12 * k, 0.135 * k, -0.005 * k, [0.45, 1, 0.75], 0, 0.02);
        // A light smile.
        if (look.beard !== 'full') c.triangles([...at(0, 0.058, 0.113), ...at(s * 0.03, 0.068, 0.108), ...at(0, 0.067, 0.114)], line, 0);
        if (look.old) c.triangles([...at(s * 0.036, 0.1, 0.112), ...at(s * 0.052, 0.066, 0.104), ...at(s * 0.045, 0.068, 0.108)], line, 0);
      });
      if (look.earrings) c.ball(0.014 * k, look.earrings, s * 0.124 * k, 0.092 * k, 0, [1, 1, 1], 0, 0);
    }
    if (look.beard === 'moustache' || look.beard === 'full') for (const s of [-1, 1]) c.triangles([...at(0, 0.099, 0.124), ...at(s * 0.056, 0.074, 0.11), ...at(0, 0.076, 0.13), ...at(0, 0.099, 0.124), ...at(s * 0.052, 0.09, 0.115), ...at(s * 0.056, 0.074, 0.11)], look.hair);
    if (look.beard === 'full') {
      const r = (y: number, w: number, f: number, z: number): Ring => ({ at: at(0, y, z), w: w * k, f: f * k, b: 0.03 * k });
      c.loft([r(-0.062, 0.03, 0.03, 0.06), r(-0.03, 0.068, 0.062, 0.05), r(0.03, 0.098, 0.092, 0.03), r(0.07, 0.112, 0.1, 0.018)], 10, look.hair, { rough: () => (c.rng() - 0.5) * 0.12 });
    } else if (look.beard === 'goatee') c.loft([{ at: at(0, -0.032, 0.088), w: 0.012 * k, f: 0.012 * k }, { at: at(0, 0.024, 0.09), w: 0.036 * k, f: 0.03 * k }], 6, look.hair);
  }

  /** Hair, or cloth, over the skull: high at the forehead and low at the nape. */
  private shell(k: number, color: Paint, { more = 0, front = 0.235, back = 0.07, bumps = 0, tall = 1 }): void {
    const tilt = Math.atan2(front - back, 0.25);
    const ring = (y: number, z: number, w: number, f: number, b: number, t: number): Ring => ({ at: [0, y * k, z * k], w: (w + more) * k, f: (f + more * 0.8) * k, b: (b + more) * k, tilt: t });
    const middle = (front + back) / 2;
    this.c.loft([
      ring(middle, -0.004, 0.126, 0.14, 0.145, tilt),
      ring(mix(middle, 0.3, 0.5), -0.006, 0.129, 0.126, 0.142, tilt * 0.6),
      ring(0.272 + more * 0.6 * tall, -0.008, 0.106, 0.098, 0.115, tilt * 0.25),
      ring(0.316 + more * 0.95 * tall, -0.008, 0.055, 0.05, 0.06, 0),
    ], 12, color, { vary: 0.05, rough: () => (this.c.rng() - 0.5) * bumps });
  }

  private hair(k: number): void {
    const { c, look } = this;
    const { hair, cut, scarf } = look;
    if (scarf && scarf.kind !== 'back') return;
    const curly = cut === 'crop' || cut === 'round';
    if (cut === 'bald') {
      // Only around the head.
      c.loft([{ at: [0, 0.07 * k, -0.02 * k], w: 0.112 * k, f: 0.02 * k, b: 0.108 * k }, { at: [0, 0.14 * k, -0.02 * k], w: 0.129 * k, f: 0.03 * k, b: 0.12 * k }, { at: [0, 0.2 * k, -0.025 * k], w: 0.122 * k, f: 0.01 * k, b: 0.112 * k }], 10, hair, { rough: () => (c.rng() - 0.5) * 0.08 });
      return;
    }
    if (scarf) return;
    this.shell(k, hair, curly ? { more: cut === 'round' ? 0.034 : 0.008, bumps: cut === 'round' ? 0.13 : 0.07, back: cut === 'round' ? 0.06 : 0.09, front: 0.232 } : { more: 0.006, bumps: 0.03, back: cut === 'side' ? 0.08 : 0.055, front: 0.23 });
    if (cut === 'side') {
      // Combed to one side.
      c.loft([{ at: [0.045 * k, 0.232 * k, 0.095 * k], w: 0.07 * k, f: 0.03 * k, b: 0.05 * k }, { at: [0.025 * k, 0.285 * k, 0.05 * k], w: 0.078 * k, f: 0.05 * k, b: 0.06 * k }, { at: [0, 0.322 * k, 0], w: 0.04 * k, f: 0.03 * k }], 8, hair);
    } else if (cut === 'bun') {
      c.ball(0.066 * k, hair, 0, 0.215 * k, -0.165 * k, [1, 0.95, 0.9], 1).fine(() => c.loft([{ at: [0, 0.205 * k, -0.125 * k], w: 0.04 * k, f: 0.045 * k, tilt: 1.4 }, { at: [0, 0.206 * k, -0.137 * k], w: 0.042 * k, f: 0.047 * k, tilt: 1.4 }], 8, look.flower ?? shadeOf(hair, 0.12)));
    } else if (cut === 'braids' || cut === 'tail') {
      for (const s of cut === 'tail' ? [0] : [-1, 1]) {
        const x = s * 0.112;
        const z = s ? -0.04 : -0.14;
        for (let i = 0; i < 5; i++) c.ball((0.029 - i * 0.003) * k, hair, (x + s * i * 0.004) * k, (0.09 - i * 0.04) * k, (z - (s ? 0.008 * i : 0)) * k, [1, 1.05, 1], 0);
        c.ball(0.022 * k, look.flower ?? RED, (x + s * 0.02) * k, -0.105 * k, (z - (s ? 0.04 : 0)) * k, [1.3, 0.7, 1], 0);
      }
    } else if (cut === 'crown') {
      for (let i = 0; i < 11; i++) { const a = -2.35 + i * 0.47; c.ball(0.03 * k, hair, Math.sin(a) * 0.118 * k, (0.262 + Math.cos(a) * 0.025) * k, Math.cos(a) * 0.104 * k, [1, 0.95, 1.1], 0); }
    }
    if (look.flower && cut !== 'braids') { c.ball(0.033 * k, look.flower, 0.112 * k, 0.225 * k, 0.05 * k, [0.8, 1, 1], 0).ball(0.024 * k, FLOWERS[1], 0.128 * k, 0.186 * k, 0.04 * k, [0.8, 1, 1], 0); }
  }

  private scarf(k: number): void {
    const { c, look } = this;
    const { color, kind } = look.scarf!;
    const fold = shadeOf(color, 0.06);
    if (kind === 'turban') {
      // Wound high, with the knot at the front.
      this.shell(k, (_x, y) => (Math.floor(y * 42) % 2 ? color : fold), { more: 0.024, bumps: 0.05, front: 0.232, back: 0.1, tall: 1.5 });
      c.ball(0.038 * k, fold, 0.01 * k, 0.29 * k, 0.108 * k, [1.2, 0.95, 0.9], 0);
      for (const s of [-1, 1]) c.loft([{ at: [s * 0.015 * k, 0.3 * k, 0.1 * k], w: 0.012 * k, f: 0.012 * k }, { at: [s * 0.05 * k, 0.34 * k, 0.105 * k], w: 0.03 * k, f: 0.012 * k }, { at: [s * 0.075 * k, 0.375 * k, 0.09 * k], w: 0.01 * k, f: 0.006 * k }], 5, color);
      c.fine(() => c.loft([{ at: [0, 0.16 * k, -0.004 * k], w: 0.153 * k, f: 0.166 * k, b: 0.172 * k, tilt: 0.5 }, { at: [0, 0.185 * k, -0.004 * k], w: 0.154 * k, f: 0.163 * k, b: 0.172 * k, tilt: 0.5 }], 12, fold, { open: 'both' }));
      return;
    }
    const low = kind === 'chin';
    if (!low) this.shell(k, look.hair, { more: 0.004, bumps: 0.04, back: 0.06, front: 0.23 });
    this.shell(k, color, { more: 0.014, bumps: 0.02, front: 0.246, back: low ? 0.02 : 0.1 });
    // The point falls on the nape.
    c.triangles([-0.105 * k, 0.12 * k, -0.115 * k, 0.105 * k, 0.12 * k, -0.115 * k, 0, -0.03 * k, -0.16 * k], color);
    if (low) {
      for (const s of [-1, 1]) c.triangles([s * 0.132 * k, 0.17 * k, 0.03 * k, s * 0.128 * k, 0.09 * k, -0.06 * k, s * 0.03 * k, -0.018 * k, 0.085 * k], color).triangles([0, -0.012 * k, 0.09 * k, s * 0.045 * k, -0.075 * k, 0.11 * k, s * 0.01 * k, -0.08 * k, 0.11 * k], fold);
      c.ball(0.018 * k, fold, 0, -0.014 * k, 0.09 * k, [1.2, 1, 1], 0);
    } else for (const s of [-1, 1]) c.triangles([0, 0.105 * k, -0.15 * k, s * 0.075 * k, 0.075 * k, -0.185 * k, s * 0.045 * k, 0.035 * k, -0.18 * k], fold);
    if (look.flower) c.ball(0.032 * k, look.flower, 0.13 * k, 0.2 * k, 0.03 * k, [0.8, 1, 1], 0);
  }

  private hat(k: number): void {
    const { c, look } = this;
    const { color, kind, band = '#a3392c' } = look.hat!;
    const brim = kind === 'felt' ? 0.235 : 0.285;
    const flat = (y: number, w: number, f = w * 1.05, z = 0): Ring => ({ at: [0, y * k, z * k], w: w * k, f: f * k });
    // Pushed back a little, so the face shows from above.
    c.at(0, 0.232 * k, -0.012 * k, 0, () => {
      const weave: Paint = kind === 'felt' ? color : () => (c.rng() < 0.28 ? shadeOf(color, -0.06) : color);
      const worn = (r: number): number => (r !== 1 ? 0 : kind === 'worn' ? (c.rng() - 0.5) * 0.17 : kind === 'straw' ? (c.rng() - 0.5) * 0.045 : 0);
      // The brim curls up at the sides.
      const edge = Array.from({ length: 16 }, () => 1 + worn(1));
      const curl = kind === 'felt' ? 0.04 : 0.022;
      const rim = (i: number, t: number, lift: number): Vec3 => { const a = ((i + 0.5) / 16) * Math.PI * 2; const r = mix(0.135, brim * edge[i % 16]!, t); return [Math.sin(a) * r * k, (lift + (Math.sin(a) ** 2 * curl - Math.cos(a) ** 2 * 0.014) * t) * k, Math.cos(a) * r * 1.06 * k]; };
      const n = c.plain ? 8 : 16;
      for (const lift of [0.012, 0]) c.sheet((u, v) => rim(Math.round(u * n) * (16 / n), v, lift * (1 - v * 0.6)), n, 1, lift ? weave : shadeOf(color, -0.12), 0.05);
      c.loft(kind === 'felt' ? [flat(0, 0.14), flat(0.07, 0.133), flat(0.125, 0.115), flat(0.108, 0.05)] : [flat(0, 0.14), flat(0.07, 0.13), flat(0.112, 0.1), flat(0.124, 0.05)], 10, weave, { rough: (r) => (kind === 'worn' && r > 1 ? (c.rng() - 0.5) * 0.12 : 0) });
      c.loft([flat(0.012, 0.142), flat(0.042, 0.1385)], 10, band, { open: 'both', vary: 0.02 });
      if (!look.ribbons) return;
      for (let i = 0; i < 9; i++) c.ball(0.047 * k, FLOWERS[i % 4]!, Math.sin(i * 0.698) * 0.18 * k, 0.045 * k, Math.cos(i * 0.698) * 0.19 * k, [1, 0.85, 1], 0);
      for (let i = 0; i < 6; i++) { const x = (i - 2.5) * 0.07; const low = -0.5 - (i % 2) * 0.09; c.triangles([x - 0.026, 0.01, -0.27, x + 0.026, 0.01, -0.27, x + 0.032, low, -0.2, x - 0.026, 0.01, -0.27, x + 0.032, low, -0.2, x - 0.022, low, -0.2], CLOTH[(i * 5) % 6]!, 0.02); }
    }, -0.13);
  }

  private mask(k: number): void {
    const { c, look } = this;
    const { mask, beard, second } = look.clown!;
    c.ball(0.165 * k, mask, 0, 0.14, 0.02, [0.95, 1.12, 0.92], 2, 0.03);
    for (const s of [-1, 1]) c.ball(0.032, INSIDE, s * 0.062, 0.175, 0.158, [1, 1.1, 0.5], 0, 0).box(0.085, 0.024, 0.03, INSIDE, s * 0.066, 0.23, 0.152).ball(0.035, RED, s * 0.1, 0.1, 0.138, [1, 1, 0.5], 0, 0);
    c.add(new THREE.ConeGeometry(0.036, 0.15, 5).rotateX(Math.PI / 2 + 0.25).translate(0, 0.13, 0.22), RED).box(0.1, 0.024, 0.03, PINK, 0, 0.052, 0.16);
    for (let i = 0; i < 9; i++) { const a = -1.3 + i * 0.325; c.add(new THREE.ConeGeometry(0.05, 0.3 - Math.abs(a) * 0.06, 4).rotateX(Math.PI).translate(Math.sin(a) * 0.135, -0.06 + Math.abs(a) * 0.04, Math.cos(a) * 0.12 + 0.025), beard, 0.08); }
    for (let i = 0; i < 5; i++) c.add(new THREE.CylinderGeometry(0.17 * (1 - (i + 1) / 5.6), 0.17 * (1 - i / 5.6), 0.125, 8).translate(0, 0.31 + i * 0.125, -0.01), i % 2 ? second : look.top, 0.03);
    c.ball(0.07, WHITE, 0, 0.93, -0.01, [1, 1, 1], 0, 0.06);
    for (let i = 0; i < 6; i++) c.ball(0.042, i % 2 ? WHITE : second, Math.cos(i * 1.05) * 0.175, 0.27, Math.sin(i * 1.05) * 0.175, [1, 1, 1], 0);
  }
}

/** The shape of a person. `more` draws what is tied to the body, such as a viola. */
export function buildBody(look: Look, plain: boolean, more?: (c: Clay, rig: Rig) => void): THREE.BufferGeometry {
  const c = new Clay(lookSeed(look), plain);
  new Tailor(c, look).draw();
  more?.(c, RIGS[look.body]);
  return c.geometry();
}

const lookSeed = ({ top, bottom, skin }: Look): number => [...`${top}${bottom}${skin}`].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) >>> 0, 7);
