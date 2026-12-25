import * as THREE from 'three';

export type Vec3 = readonly [number, number, number];
/** Which bones move a point, and how much each one does. */
export type Pull = readonly (readonly [bone: number, share: number])[];
export type Skin = (x: number, y: number, z: number) => Pull;
/** One colour, or a colour for each face by where its middle is. */
export type Paint = string | ((x: number, y: number, z: number) => string);

/** A section of a loft. It lies flat (its front is +z) unless `tilt` lifts its front up, in radians. */
export interface Ring {
  readonly at: Vec3;
  /** Half of the width, along x. */
  readonly w: number;
  /** From the middle to the front, or to the top of a ring that stands up. */
  readonly f: number;
  /** From the middle to the back, or to the bottom. The same as the front by default. */
  readonly b?: number;
  readonly tilt?: number;
}

interface LoftOptions {
  readonly vary?: number;
  /** Turns the corners, in shares of a side. */
  readonly twist?: number;
  /** Which ends stay open. */
  readonly open?: 'start' | 'end' | 'both';
  /** Moves each corner in or out, as a share of the radius. */
  readonly rough?: (ring: number, side: number) => number;
}

const smooth = (a: number, b: number, v: number): number => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export { smooth };

/** From one bone to another across a joint. */
export const between = (a: number, b: number, share: number): Pull => (share <= 0 ? [[a, 1]] : share >= 1 ? [[b, 1]] : [[a, 1 - share], [b, share]]);

/** Chance that always comes out the same. */
export function dice(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Models one body as a single mesh: many small painted solids, like the `Builder` of the game, but every point
 * knows the bones that carry it. That is what lets a whole person be one draw call.
 */
export class Clay {
  private readonly position: number[] = [];
  private readonly normal: number[] = [];
  private readonly color: number[] = [];
  private readonly bones: number[] = [];
  private readonly shares: number[] = [];
  private matrix = new THREE.Matrix4();
  private pull: Skin = () => [[0, 1]];
  readonly rng: () => number;

  /** With `plain`, `fine` details are left out and round things get fewer sides: for whoever is far away. */
  constructor(seed: number, readonly plain = false) {
    this.rng = dice(seed);
  }

  /** Runs `draw` with every point carried by a bone, or by what `skin` answers for that point. */
  skin(skin: Skin | number, draw: () => void): this {
    const before = this.pull;
    this.pull = typeof skin === 'number' ? () => [[skin, 1]] : skin;
    draw();
    this.pull = before;
    return this;
  }

  /** Runs `draw` with the origin at x, y, z, turned around Y and then tipped around X and Z. */
  at(x: number, y: number, z: number, turn: number, draw: () => void, tip = 0, lean = 0): this {
    const before = this.matrix;
    this.matrix = before.clone().multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(tip, turn, lean, 'YXZ')).setPosition(x, y, z));
    draw();
    this.matrix = before;
    return this;
  }

  /** Small things nobody sees from afar. */
  fine(draw: () => void): this {
    if (!this.plain) draw();
    return this;
  }

  private corner(v: THREE.Vector3, n: THREE.Vector3, c: THREE.Color): void {
    this.position.push(v.x, v.y, v.z);
    this.normal.push(n.x, n.y, n.z);
    this.color.push(c.r, c.g, c.b);
    const pull = this.pull(v.x, v.y, v.z);
    for (let i = 0; i < 4; i++) {
      this.bones.push(pull[i]?.[0] ?? 0);
      this.shares.push(pull[i]?.[1] ?? 0);
    }
  }

  private face(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, paint: Paint, tone: number): void {
    const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
    if (n.lengthSq() < 1e-14) return;
    n.normalize();
    const tint = new THREE.Color(typeof paint === 'string' ? paint : paint((a.x + b.x + c.x) / 3, (a.y + b.y + c.y) / 3, (a.z + b.z + c.z) / 3)).offsetHSL(0, 0, tone);
    for (const v of [a, b, c]) this.corner(v, n, tint);
  }

  /** `vary` is how much each face's lightness may differ. */
  add(source: THREE.BufferGeometry, paint: Paint, vary = 0.03): this {
    const g = source.index ? source.toNonIndexed() : source;
    g.applyMatrix4(this.matrix);
    const p = g.getAttribute('position') as THREE.BufferAttribute;
    const whole = (this.rng() - 0.5) * vary;
    const v = [0, 1, 2].map(() => new THREE.Vector3()) as [THREE.Vector3, THREE.Vector3, THREE.Vector3];
    for (let i = 0; i < p.count; i += 3) {
      v.forEach((q, k) => q.fromBufferAttribute(p, i + k));
      this.face(...v, paint, whole + (this.rng() - 0.5) * vary);
    }
    return this;
  }

  triangles(points: readonly number[], paint: Paint, vary = 0.04): this {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
    return this.add(g, paint, vary);
  }

  box(w: number, h: number, d: number, paint: Paint, x: number, y: number, z: number, vary?: number): this {
    return this.add(new THREE.BoxGeometry(w, h, d).translate(x, y, z), paint, vary);
  }

  post(r: number, h: number, paint: Paint, x: number, y: number, z: number, sides = 5): this {
    return this.add(new THREE.CylinderGeometry(r * 0.9, r, h, sides).translate(x, y + h / 2, z), paint);
  }

  /** `r2` is the radius at the far end. */
  beam(from: Vec3, to: Vec3, r: number, paint: Paint, sides = 5, r2 = r): this {
    const d = new THREE.Vector3(...to).sub(new THREE.Vector3(...from));
    const length = d.length();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    return this.add(new THREE.CylinderGeometry(r2, r, length, sides).translate(0, length / 2, 0).applyQuaternion(q).translate(...from), paint);
  }

  ball(r: number, paint: Paint, x: number, y: number, z: number, scale: Vec3 = [1, 1, 1], detail = 1, vary = 0.05): this {
    return this.add(new THREE.IcosahedronGeometry(r, this.plain ? 0 : detail).scale(...scale).translate(x, y, z), paint, vary);
  }

  /** Skin stretched over rings, one after the other. This is what makes limbs, bodies, heads and skirts. */
  loft(rings: readonly Ring[], sides: number, paint: Paint, { vary = 0.03, twist = 0.5, open, rough }: LoftOptions = {}): this {
    const n = this.plain ? Math.max(5, Math.round(sides * 0.6)) : sides;
    const hoops = rings.map(({ at, w, f, b = f, tilt = 0 }, r) => Array.from({ length: n }, (_, i) => {
      const a = ((i + twist) / n) * Math.PI * 2;
      const swell = 1 + (rough?.(r, i) ?? 0);
      const u = Math.sin(a) * w * swell;
      const v = Math.cos(a) * (Math.cos(a) > 0 ? f : b) * swell;
      return new THREE.Vector3(at[0] + u, at[1] + v * Math.sin(tilt), at[2] + v * Math.cos(tilt)).applyMatrix4(this.matrix);
    }));
    const middles = rings.map(({ at }) => new THREE.Vector3(...at).applyMatrix4(this.matrix));
    const whole = (this.rng() - 0.5) * vary;
    const outward = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, from: THREE.Vector3): void => {
      const normal = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
      const out = new THREE.Vector3().addVectors(a, b).add(c).divideScalar(3).sub(from);
      const tone = whole + (this.rng() - 0.5) * vary;
      if (normal.dot(out) < 0) this.face(a, c, b, paint, tone);
      else this.face(a, b, c, paint, tone);
    };
    for (let r = 0; r + 1 < hoops.length; r++) {
      const [low, high] = [hoops[r]!, hoops[r + 1]!];
      const from = middles[r]!.clone().add(middles[r + 1]!).multiplyScalar(0.5);
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        outward(low[i]!, low[j]!, high[j]!, from);
        outward(low[i]!, high[j]!, high[i]!, from);
      }
    }
    for (const end of ['start', 'end'] as const) {
      if (open === end || open === 'both') continue;
      const hoop = end === 'start' ? hoops[0]! : hoops.at(-1)!;
      const middle = end === 'start' ? middles[0]! : middles.at(-1)!;
      const next = end === 'start' ? middles[1]! : middles.at(-2)!;
      for (let i = 0; i < n; i++) outward(hoop[i]!, hoop[(i + 1) % n]!, middle, next);
    }
    return this;
  }

  /** A loft along a line of places, each with its half width, and how much it goes up and down from there. */
  tube(line: readonly (readonly [y: number, z: number, w: number, up: number, down?: number, x?: number])[], sides: number, paint: Paint, options?: LoftOptions): this {
    return this.loft(line.map(([y, z, w, up, low = up, x = 0], i): Ring => {
      const a = line[Math.max(0, i - 1)]!;
      const b = line[Math.min(line.length - 1, i + 1)]!;
      return { at: [x, y, z], w, f: up, b: low, tilt: Math.atan2(b[1] - a[1], a[0] - b[0]) };
    }), sides, paint, options);
  }

  /** Cloth: a sheet of `nu` by `nv` pieces through the points that `point` gives, u and v from 0 to 1. */
  sheet(point: (u: number, v: number) => Vec3, nu: number, nv: number, paint: Paint, vary = 0.03): this {
    const corners: number[] = [];
    // Its right side is the one away from the middle of the body.
    const push = (a: Vec3, b: Vec3, c: Vec3): void => {
      const nx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]);
      const nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      if (nx * (a[0] + b[0] + c[0]) + nz * (a[2] + b[2] + c[2]) < 0) corners.push(...a, ...c, ...b);
      else corners.push(...a, ...b, ...c);
    };
    for (let i = 0; i < nu; i++) {
      for (let j = 0; j < nv; j++) {
        const [a, b, c, d] = [point(i / nu, j / nv), point((i + 1) / nu, j / nv), point((i + 1) / nu, (j + 1) / nv), point(i / nu, (j + 1) / nv)];
        push(a, b, c);
        push(a, c, d);
      }
    }
    return this.triangles(corners, paint, vary);
  }

  geometry(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.position, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.normal, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.color, 3));
    g.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(this.bones, 4));
    g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.shares, 4));
    return g;
  }
}
