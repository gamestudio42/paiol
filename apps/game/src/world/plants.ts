import * as THREE from 'three';
import { createRng, smoothstep } from '../core/random';
import type { Rng } from '../core/random';

/** Centre x, y, z, radius and flattening of one bump of a crown. */
export type Lobe = readonly [number, number, number, number, number];

/**
 * A plant made of leaf scales around a dark core. The way of laying the leaves
 * comes from Retomada's `mata2.js` (class Peca), rewritten to give plain vertex
 * colours plus two attributes: `sway` (how much the wind moves it) and `leaf`.
 */
export class Plant {
  private readonly p: number[] = [];
  private readonly n: number[] = [];
  private readonly c: number[] = [];
  private readonly s: number[] = [];
  private readonly l: number[] = [];
  private readonly rng: Rng;
  private readonly tint = new THREE.Color();

  constructor(seed: number) {
    this.rng = createRng(seed);
  }

  triangle(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, normal: THREE.Vector3 | null, color: string, light: number, leaf: 0 | 1, sway: (y: number) => number): void {
    const n = normal ?? b.clone().sub(a).cross(c.clone().sub(a)).normalize();
    this.tint.set(color).multiplyScalar(light);
    for (const v of [a, b, c]) {
      this.p.push(v.x, v.y, v.z);
      this.n.push(n.x, n.y, n.z);
      this.c.push(this.tint.r, this.tint.g, this.tint.b);
      this.s.push(sway(v.y));
      this.l.push(leaf);
    }
  }

  leaves(lobes: readonly Lobe[], density: number, size: number, colors: readonly string[], low: number, high: number): this {
    const R = this.rng;
    const sway = (y: number): number => Math.max(0, y / high) ** 2;
    for (const [x, y, z, r, flat] of lobes) {
      const centre = new THREE.Vector3(x, y, z);
      const count = Math.max(5, Math.round(density * r * r));
      for (let i = 0; i < count; i++) {
        const h = 1 - (1.42 * (i + 0.5)) / count;
        const around = i * 2.39996 + R() * 0.7;
        const q = Math.sqrt(1 - h * h);
        const out = new THREE.Vector3(Math.cos(around) * q, h, Math.sin(around) * q);
        const at = centre.clone().add(new THREE.Vector3(out.x * r, out.y * r * flat, out.z * r));
        const buried = lobes.some((o) => (o[0] !== x || o[1] !== y || o[2] !== z) && ((at.x - o[0]) / o[3]) ** 2 + ((at.y - o[1]) / (o[3] * o[4])) ** 2 + ((at.z - o[2]) / o[3]) ** 2 < 0.7);
        if (buried) continue;
        const fall = new THREE.Vector3(out.x * (h + 0.25), -q - 0.1, out.z * (h + 0.25)).normalize();
        const side = new THREE.Vector3().crossVectors(out, fall).normalize();
        const turn = (R() - 0.5) * 2.2;
        const s = size * (0.7 + R() * 0.6);
        const along = fall.clone().multiplyScalar(Math.cos(turn)).addScaledVector(side, Math.sin(turn));
        const cross = new THREE.Vector3().crossVectors(out, along).normalize();
        const lift = s * (0.1 + R() * 0.3);
        const A = at.clone().addScaledVector(along, -s * 0.62).addScaledVector(out, s * 0.1);
        const B = at.clone().addScaledVector(along, s * 0.75).addScaledVector(out, lift);
        const C = at.clone().addScaledVector(cross, s * 0.6).addScaledVector(out, -s * 0.16);
        const D = at.clone().addScaledVector(cross, -s * 0.6).addScaledVector(out, -s * 0.16);
        const depth = 0.68 + 0.32 * smoothstep(low, high, at.y);
        const light = (0.74 + 0.26 * smoothstep(-0.5, 0.8, h)) * (0.86 + R() * 0.32) * depth;
        const color = colors[Math.floor(R() * colors.length)]!;
        for (const [a, b, c] of [[A, B, C], [A, D, B]] as const) {
          const n = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
          if (n.dot(out) < 0) n.negate();
          n.multiplyScalar(0.62).addScaledVector(out, 0.6).normalize();
          this.triangle(a, b, c, n, color, light, 1, sway);
        }
      }
    }
    return this;
  }

  core(lobes: readonly Lobe[], detail: number, color: string, light: number, high: number, scale = 0.86): this {
    const v = new THREE.Vector3();
    for (const [x, y, z, r, flat] of lobes) {
      const pos = new THREE.IcosahedronGeometry(1, detail).getAttribute('position');
      const points: THREE.Vector3[] = [];
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i);
        const k = (0.92 + 0.1 * Math.sin(v.x * 5.1 + v.y * 7.3 + v.z * 3.7)) * r * scale;
        points.push(new THREE.Vector3(x + v.x * k, y + v.y * k * flat, z + v.z * k));
      }
      for (let i = 0; i < points.length; i += 3) {
        this.triangle(points[i]!, points[i + 1]!, points[i + 2]!, null, color, light, 1, (h) => Math.max(0, h / high) ** 2);
      }
    }
    return this;
  }

  limb(from: readonly [number, number, number], to: readonly [number, number, number], r0: number, r1: number, sides: number, color: string, high = 1e9): this {
    const a = new THREE.Vector3(...from);
    const b = new THREE.Vector3(...to);
    const d = b.clone().sub(a).normalize();
    const u = new THREE.Vector3(1, 0, 0).addScaledVector(d, -d.x).normalize();
    const w = new THREE.Vector3().crossVectors(d, u);
    const ring = (o: THREE.Vector3, r: number, k: number): THREE.Vector3 => {
      const t = (k / sides) * Math.PI * 2;
      return o.clone().addScaledVector(u, Math.cos(t) * r).addScaledVector(w, Math.sin(t) * r);
    };
    const sway = (y: number): number => Math.max(0, y / high) ** 2;
    for (let k = 0; k < sides; k++) {
      const light = 0.85 + this.rng() * 0.3;
      const mid = ring(new THREE.Vector3(), 1, k + 0.5);
      this.triangle(ring(a, r0, k), ring(a, r0, k + 1), ring(b, r1, k), mid, color, light, 0, sway);
      this.triangle(ring(a, r0, k + 1), ring(b, r1, k + 1), ring(b, r1, k), mid, color, light, 0, sway);
    }
    return this;
  }

  /** Long arching leaves from one point: palms, banana plants, corn. */
  fronds(count: number, y: number, length: number, width: number, rise: number, droop: number, colors: readonly string[], x = 0, z = 0): this {
    const R = this.rng;
    const steps = 4;
    for (let i = 0; i < count; i++) {
      const a = i * 2.4 + R() * 0.5;
      const c = Math.cos(a);
      const s = Math.sin(a);
      const up = rise * (0.7 + R() * 0.6);
      const color = colors[i % colors.length]!;
      const point = (t: number, side: number): THREE.Vector3 => {
        const r = length * t;
        const half = width * Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.14)) * side;
        return new THREE.Vector3(x + c * r - s * half, y + up * t - droop * t * t - Math.abs(side) * width * 0.35, z + s * r + c * half);
      };
      for (let k = 0; k < steps; k++) {
        const t0 = k / steps;
        const t1 = (k + 1) / steps;
        for (const side of [-1, 1]) {
          const light = (side > 0 ? 1.06 : 0.88) * (0.82 + 0.25 * t1);
          const n = new THREE.Vector3(c * t0 * 0.7 - s * side * 0.4, 1, s * t0 * 0.7 + c * side * 0.4).normalize();
          const sway = (): number => 0.35 + t1 * 0.65;
          this.triangle(point(t0, 0), point(t1, 0), point(t0, side), n, color, light, 1, sway);
          if (k < steps - 1) this.triangle(point(t1, 0), point(t1, side), point(t0, side), n, color, light, 1, sway);
        }
      }
    }
    return this;
  }

  fruit(points: readonly (readonly [number, number, number])[], r: number, colors: readonly string[], high: number): this {
    points.forEach(([x, y, z], i) => {
      const pos = new THREE.IcosahedronGeometry(r, 0).scale(0.85, 1.2, 0.85).translate(x, y, z).getAttribute('position');
      for (let k = 0; k < pos.count; k += 3) {
        const v = [0, 1, 2].map((j) => new THREE.Vector3().fromBufferAttribute(pos, k + j)) as [THREE.Vector3, THREE.Vector3, THREE.Vector3];
        this.triangle(...v, null, colors[i % colors.length]!, 1, 0, (h) => Math.max(0, h / high) ** 2);
      }
    });
    return this;
  }

  geometry(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('sway', new THREE.Float32BufferAttribute(this.s, 1));
    g.setAttribute('leaf', new THREE.Float32BufferAttribute(this.l, 1));
    return g;
  }
}
