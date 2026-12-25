import * as THREE from 'three';
import type { Rng } from '../core/random';
import { lightPanes } from '../render/glow';

export type Vec3 = readonly [number, number, number];

/**
 * Joins many small painted solids into one mesh. It started as WAKALAKI's `Obra`
 * (estaleiro.js); here every solid goes through a stack of transforms, so a piece
 * can be built around its own origin and placed anywhere.
 */
export class Builder {
  private readonly position: number[] = [];
  private readonly normal: number[] = [];
  private readonly color: number[] = [];
  private matrix = new THREE.Matrix4();

  constructor(private dice: Rng) {}

  rng(): number { return this.dice(); }

  /** Runs `draw` with chance of its own, so it comes out the same whatever was drawn before. */
  seeded(dice: Rng, draw: () => void): this {
    const before = this.dice;
    this.dice = dice;
    draw();
    this.dice = before;
    return this;
  }

  /** Runs `draw` with the origin moved to x, y, z and turned by `turn` around Y. */
  at(x: number, y: number, z: number, turn: number, draw: () => void): this {
    const before = this.matrix;
    this.matrix = before.clone().multiply(new THREE.Matrix4().makeRotationY(turn).setPosition(x, y, z));
    draw();
    this.matrix = before;
    return this;
  }

  /** `vary` is how much each face's lightness may differ; the whole solid varies by as much again. */
  add(source: THREE.BufferGeometry, color: string, vary = 0.03): this {
    const g = source.index ? source.toNonIndexed() : source;
    g.applyMatrix4(this.matrix);
    const p = g.getAttribute('position') as THREE.BufferAttribute;
    const a = new THREE.Vector3();
    const b = new THREE.Vector3();
    const c = new THREE.Vector3();
    const tint = new THREE.Color();
    const whole = (this.rng() - 0.5) * vary;
    for (let i = 0; i < p.count; i += 3) {
      a.fromBufferAttribute(p, i);
      b.fromBufferAttribute(p, i + 1);
      c.fromBufferAttribute(p, i + 2);
      this.position.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
      b.sub(a);
      c.sub(a);
      b.cross(c).normalize();
      tint.set(color).offsetHSL(0, 0, whole + (this.rng() - 0.5) * vary);
      for (let k = 0; k < 3; k++) {
        this.normal.push(b.x, b.y, b.z);
        this.color.push(tint.r, tint.g, tint.b);
      }
    }
    return this;
  }

  /** A box centred on x, y, z. */
  box(w: number, h: number, d: number, color: string, x: number, y: number, z: number, vary?: number): this {
    return this.add(new THREE.BoxGeometry(w, h, d).translate(x, y, z), color, vary);
  }

  /** An upright post standing on y. */
  post(r: number, h: number, color: string, x: number, y: number, z: number, sides = 5): this {
    return this.add(new THREE.CylinderGeometry(r * 0.9, r, h, sides).translate(x, y + h / 2, z), color);
  }

  beam(from: Vec3, to: Vec3, r: number, color: string, sides = 5): this {
    const a = new THREE.Vector3(...from);
    const d = new THREE.Vector3(...to).sub(a);
    const length = d.length();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    return this.add(
      new THREE.CylinderGeometry(r, r, length, sides).translate(0, length / 2, 0).applyQuaternion(q).translate(...from),
      color,
    );
  }

  ball(r: number, color: string, x: number, y: number, z: number, scale: Vec3 = [1, 1, 1], detail = 1, vary = 0.05): this {
    return this.add(new THREE.IcosahedronGeometry(r, detail).scale(...scale).translate(x, y, z), color, vary);
  }

  triangles(points: readonly number[], color: string, vary = 0.05): this {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
    return this.add(g, color, vary);
  }

  /**
   * A slope of clay barrel tiles or straw. `corner` is the upper left corner,
   * `across` runs along the ridge and `down` from the ridge to the eaves.
   */
  slope(corner: Vec3, across: Vec3, down: Vec3, colors: readonly string[], kind: 'tile' | 'straw' = 'tile'): this {
    const o = new THREE.Vector3(...corner);
    const u = new THREE.Vector3(...across);
    const v = new THREE.Vector3(...down);
    const width = u.length();
    const length = v.length();
    u.normalize();
    v.normalize();
    const up = new THREE.Vector3().crossVectors(v, u).normalize();
    if (up.y < 0) up.negate();
    const place = (g: THREE.BufferGeometry, s: number, t: number, lift: number, tilt = 0): THREE.BufferGeometry => {
      // Local axes: x across, y up, z down the slope.
      const basis = new THREE.Matrix4().makeBasis(u, up, v);
      if (basis.determinant() < 0) basis.makeBasis(u.clone().negate(), up, v);
      return g
        .rotateX(tilt)
        .applyMatrix4(basis)
        .translate(
          o.x + u.x * s + v.x * t + up.x * lift,
          o.y + u.y * s + v.y * t + up.y * lift,
          o.z + u.z * s + v.z * t + up.z * lift,
        );
    };
    this.add(place(new THREE.BoxGeometry(width, 0.08, length), width / 2, length / 2, 0), kind === 'tile' ? '#8a3f2a' : colors[1]!);
    const cols = Math.round(width / (kind === 'tile' ? 0.3 : 0.15));
    const rows = Math.max(1, Math.round(length / (kind === 'tile' ? 0.62 : 0.58)));
    const cw = width / cols;
    const rl = length / rows;
    for (let i = 0; i < cols; i++) {
      for (let j = 0; j < rows; j++) {
        const color = colors[Math.floor(this.rng() * colors.length)]!;
        const s = cw * (i + 0.5);
        const t = rl * (j + 0.5);
        if (kind === 'tile') {
          const tile = new THREE.CylinderGeometry(cw * 0.5, cw * 0.56, rl * 1.12, 5, 1, true, -Math.PI / 2, Math.PI)
            .rotateX(-Math.PI / 2)
            .scale(1, 0.75, 1);
          this.add(place(tile, s, t, 0.04 + this.rng() * 0.015, 0.05), color, 0.05);
        } else {
          this.add(place(new THREE.BoxGeometry(cw * 1.06, 0.12, rl * (1.15 + this.rng() * 0.3)), s, t, 0.07 + this.rng() * 0.05, 0.11), color, 0.05);
        }
      }
    }
    return this;
  }

  geometry(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.position, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.normal, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.color, 3));
    return g;
  }

  mesh(material: THREE.Material = paint): THREE.Mesh {
    const m = new THREE.Mesh(this.geometry(), material);
    m.castShadow = m.receiveShadow = true;
    return m;
  }
}

/** The one material of everything built. */
export const paint = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
lightPanes(paint);
