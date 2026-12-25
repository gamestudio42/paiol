import * as THREE from 'three';
import type { Point } from '@paiol/sim';
import { height } from './land';

const MOST = 160;
interface Puff { x: number; y: number; z: number; dx: number; dz: number; age: number; life: number; size: number }

/** The dust a piece raises when it lands or leaves. */
export class Dust {
  readonly mesh: THREE.InstancedMesh;
  private readonly puffs: Puff[] = [];
  private readonly matrix = new THREE.Matrix4();

  constructor() {
    const material = new THREE.MeshLambertMaterial({ color: '#e9cfa4', emissive: '#6e5a3f', transparent: true, opacity: 0.55, depthWrite: false });
    this.mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.3, 1), material, MOST);
    this.mesh.count = 0;
    this.mesh.frustumCulled = false;
  }

  /** Puffs roll outwards from an outline on the ground. */
  raise(outline: readonly Point[], force = 1): void {
    const cx = outline.reduce((sum, p) => sum + p.x, 0) / outline.length;
    const cz = outline.reduce((sum, p) => sum + p.z, 0) / outline.length;
    outline.forEach((a, i) => {
      const b = outline[(i + 1) % outline.length]!;
      const n = Math.max(1, Math.round((Math.hypot(b.x - a.x, b.z - a.z) / 0.75) * force));
      for (let k = 0; k < n && this.puffs.length < MOST; k++) {
        const t = (k + Math.random()) / n;
        const x = a.x + (b.x - a.x) * t;
        const z = a.z + (b.z - a.z) * t;
        const far = Math.hypot(x - cx, z - cz) || 1;
        const speed = 0.9 + Math.random() * 1.1;
        this.puffs.push({ x, y: height(x, z) + 0.12, z, dx: ((x - cx) / far) * speed, dz: ((z - cz) / far) * speed, age: -Math.random() * 0.08, life: 0.7 + Math.random() * 0.5, size: 0.7 + Math.random() * 0.9 });
      }
    });
  }

  update(dt: number): void {
    if (!this.puffs.length && !this.mesh.count) return;
    let n = 0;
    for (let i = this.puffs.length - 1; i >= 0; i--) {
      const p = this.puffs[i]!;
      p.age += dt;
      if (p.age >= p.life) { this.puffs.splice(i, 1); continue; }
      const u = Math.max(0, p.age / p.life);
      const slow = Math.exp(-dt * 3);
      p.x += p.dx * dt;
      p.z += p.dz * dt;
      p.dx *= slow;
      p.dz *= slow;
      p.y += dt * 0.35;
      const s = p.size * Math.sin(Math.min(1, u * 1.15 + 0.12) * Math.PI);
      this.matrix.makeScale(s, s * 0.7, s).setPosition(p.x, p.y, p.z);
      this.mesh.setMatrixAt(n++, this.matrix);
    }
    this.mesh.count = n;
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
