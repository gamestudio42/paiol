import * as THREE from 'three';
import { Builder } from './builder';
import { createRng, lerp } from '../core/random';
import type { Reach } from './stream';

/** Where a school of lambari lives, all of them where people pass by. */
const HOMES = [-37, -23, -13, -6.5, 5.5, 11.5, 18.5, 29] as const;
const SCHOOL = 6;
/** Seconds between two leaps, how long one takes and how long its rings last. */
const LEAP = { every: 4.2, lasts: 0.72, high: 0.55, long: 0.8, rings: 1.5 } as const;

/** Silver, with a red tail, longer than the real ones so that they can be seen. Swims to +z. */
function lambari(): THREE.BufferGeometry {
  const b = new Builder(createRng(31));
  b.ball(0.05, '#dfe6dc', 0, 0, 0, [0.62, 0.8, 2.7], 1, 0.03).ball(0.04, '#66795c', 0, 0.02, -0.005, [0.5, 0.7, 3], 1, 0.03);
  const tail = new THREE.BufferGeometry();
  tail.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.012, -0.11, 0.055, 0.012, -0.2, 0, 0.012, -0.165, 0, 0.012, -0.11, 0, 0.012, -0.165, -0.055, 0.012, -0.2, 0, 0.012, -0.11, 0, 0.05, -0.2, 0, -0.03, -0.2], 3));
  tail.computeVertexNormals();
  b.add(tail, '#dd5328', 0);
  return b.mesh().geometry;
}

/** Schools that go round and round in the clear water, and now and then one that jumps. It all follows the clock, with nothing to remember. */
export class Shoals {
  readonly group = new THREE.Group();
  private readonly fish: THREE.InstancedMesh;
  private readonly rings: THREE.InstancedMesh;
  private readonly homes: readonly number[];
  private readonly m = new THREE.Matrix4();
  private readonly p = new THREE.Vector3();
  private readonly q = new THREE.Quaternion();
  private readonly s = new THREE.Vector3(1, 1, 1);
  private readonly turn = new THREE.Euler(0, 0, 0, 'YXZ');

  constructor(private readonly reaches: readonly Reach[]) {
    this.homes = HOMES.map((x) => reaches.findIndex((r) => r.x >= x));
    this.fish = new THREE.InstancedMesh(lambari(), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), HOMES.length * SCHOOL + 1);
    this.rings = new THREE.InstancedMesh(new THREE.RingGeometry(0.8, 1, 22).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#e9f6ee', transparent: true, opacity: 0.5, depthWrite: false }), 4);
    this.fish.frustumCulled = this.rings.frustumCulled = false;
    this.group.add(this.fish, this.rings);
  }

  /** A point of the stream: how far along, in steps of its bed, and how far to the side, from -1 to 1. */
  private at(along: number, side: number, up: number): THREE.Vector3 {
    const i = Math.max(0, Math.min(this.reaches.length - 2, Math.floor(along)));
    const [a, b] = [this.reaches[i]!, this.reaches[i + 1]!];
    const k = along - i;
    const long = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    const out = side * (lerp(a.half, b.half, k) - 0.3);
    return this.p.set(lerp(a.x, b.x, k) - ((b.z - a.z) / long) * out, lerp(a.level, b.level, k) + up, lerp(a.z, b.z, k) + ((b.x - a.x) / long) * out);
  }

  /** Which way the water runs there. */
  private course(along: number): number {
    const i = Math.max(0, Math.min(this.reaches.length - 2, Math.floor(along)));
    const [a, b] = [this.reaches[i]!, this.reaches[i + 1]!];
    return Math.atan2(b.x - a.x, b.z - a.z);
  }

  update(time: number): void {
    const { fish, rings, m, q, s, turn } = this;
    let n = 0;
    this.homes.forEach((home, k) => {
      const middle = home + Math.sin(time * 0.05 + k * 2.1) * 5;
      for (let i = 0; i < SCHOOL; i++) {
        // Round a long loop, close to each other, in small bursts.
        const a = time * 0.34 + Math.sin(time * 0.8 + k) * 0.35 + k * 1.7 + i * 0.3 + Math.sin(i * 7.3 + time * 0.5) * 0.09;
        const lane = 1 - ((i * 5) % 3) * 0.24;
        const along = middle + Math.cos(a) * (3.4 + (i % 2) * 0.5);
        turn.set(0, this.course(along) + Math.atan2(-Math.cos(a) * lane * 0.75, -Math.sin(a) * 1.7) + Math.sin(time * 9 + i * 2 + k) * 0.13, 0);
        this.at(along, Math.sin(a) * lane, 0.004);
        s.setScalar(0.82 + ((i * 3 + k) % 4) * 0.1);
        fish.setMatrixAt(n++, m.compose(this.p, q.setFromEuler(turn), s));
      }
    });
    const nth = Math.floor(time / LEAP.every);
    const since = time - nth * LEAP.every;
    const home = this.homes[(nth * 5 + (nth >> 3)) % this.homes.length]!;
    const from = home + ((nth * 7) % 9) - 4;
    const side = (((nth * 13) % 11) / 11 - 0.5) * 0.9;
    const way = nth % 2 ? 1 : -1;
    const u = since / LEAP.lasts;
    const inAir = u < 1;
    // Reaches are half a metre apart.
    const [start, end] = [from, from + (way * LEAP.long) / 0.5];
    turn.set(-Math.atan2(LEAP.high * 4 * (1 - 2 * u), LEAP.long), this.course(from) + (way < 0 ? Math.PI : 0), Math.sin(since * 22) * 0.25);
    this.at(lerp(start, end, Math.min(1, u)), side, LEAP.high * 4 * u * (1 - u));
    s.setScalar(inAir ? 1.15 : 0);
    fish.setMatrixAt(n, m.compose(this.p, q.setFromEuler(turn), s));
    // Two rings where it left the water, and two where it falls back.
    q.identity();
    [[start, 0], [start, 0.22], [end, LEAP.lasts], [end, LEAP.lasts + 0.22]].forEach(([along, when], i) => {
      const v = (since - when!) / LEAP.rings;
      const size = v > 0 && v < 1 ? 0.08 + v * 0.5 : 0;
      this.at(along!, side, 0.012);
      // The rings thin out as they grow, and are gone at the end.
      rings.setMatrixAt(i, m.compose(this.p, q, s.set(size, 1, size)));
    });
    (rings.material as THREE.MeshBasicMaterial).opacity = 0.55 * Math.max(0, 1 - since / (LEAP.lasts + LEAP.rings));
    fish.instanceMatrix.needsUpdate = rings.instanceMatrix.needsUpdate = true;
  }
}
