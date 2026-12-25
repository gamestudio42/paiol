import * as THREE from 'three';
import type { Lobe } from '../plants';

const UP = new THREE.Vector3(0, 1, 0);

/** A tree of the edge of the woods, as something to climb. */
export class Tree {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** How far the crown goes to the sides. */
  readonly wide: number;
  private readonly tall: number;
  private readonly lobes: readonly { readonly middle: THREE.Vector3; readonly r: number; readonly h: number }[];
  private readonly now = new THREE.Matrix4();

  constructor(private readonly mesh: THREE.InstancedMesh, private readonly index: number, crown: readonly Lobe[]) {
    const [at, turn, size] = [new THREE.Vector3(), new THREE.Quaternion(), new THREE.Vector3()];
    mesh.getMatrixAt(index, this.now);
    this.now.decompose(at, turn, size);
    ({ x: this.x, y: this.y, z: this.z } = at);
    this.tall = size.y;
    this.lobes = crown.map(([x, y, z, r, flat]) => ({ middle: new THREE.Vector3(x * size.x, y * size.y, z * size.z).applyQuaternion(turn).add(at), r: r * size.x, h: r * flat * size.y }));
    this.wide = size.x;
  }

  /** The middle of the crown, among the leaves. */
  get heart(): THREE.Vector3 { return this.lobes[0]!.middle.clone(); }

  /** How tall it stands now, next to its own height: it bows while the player builds behind it. */
  get share(): number {
    this.mesh.getMatrixAt(this.index, this.now);
    return this.now.elements[5]! / this.tall;
  }

  /** Where the leaves end, going from the heart to the side `around` (0 is +z) and `up` from the level, in radians. */
  skin(around: number, up: number): THREE.Vector3 {
    const from = this.heart;
    const way = new THREE.Vector3(Math.sin(around) * Math.cos(up), Math.sin(up), Math.cos(around) * Math.cos(up));
    let far = 0;
    for (const { middle, r, h } of this.lobes) {
      // The ellipsoid as a ball of radius 1.
      const [px, py, pz] = [(from.x - middle.x) / r, (from.y - middle.y) / h, (from.z - middle.z) / r];
      const [dx, dy, dz] = [way.x / r, way.y / h, way.z / r];
      const a = dx * dx + dy * dy + dz * dz;
      const b = px * dx + py * dy + pz * dz;
      const inside = b * b - a * (px * px + py * py + pz * pz - 1);
      if (inside > 0) far = Math.max(far, (Math.sqrt(inside) - b) / a);
    }
    return from.addScaledVector(way, far);
  }

  /** Straight up from the skin at a point: half the way out, half to the sky. */
  lean(at: THREE.Vector3): THREE.Vector3 {
    return at.clone().sub(this.heart).normalize().add(UP).normalize();
  }
}

/** The trees around the clearing. `greenery.ts` marks the meshes that can be climbed with the shape of their crown. */
export function treesOf(greenery: THREE.Object3D): Tree[] {
  const trees: Tree[] = [];
  greenery.traverse((o) => {
    const crown = o.userData.crown as readonly Lobe[] | undefined;
    if (crown && o instanceof THREE.InstancedMesh) for (let i = 0; i < o.count; i++) trees.push(new Tree(o, i, crown));
  });
  return trees;
}
