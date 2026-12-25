import * as THREE from 'three';
import { LARGO, YARD } from './land';
import type { Clearing } from './clearings';

/** Where the camera is. */
export interface Sight { readonly x: number; readonly y: number; readonly z: number }

interface Rooted { readonly x: number; readonly y: number; readonly z: number; readonly r: number; readonly h: number; readonly turn: number }
interface Ground { readonly x: number; readonly z: number; readonly width: number; readonly depth: number }

/** How short a tree gets when it hides the ground where the player builds. */
const LOW = 0.3;
const UP = new THREE.Vector3(0, 1, 0);

/** Trees that get out of the way while the player has a piece in the hand, and stand up again after. */
export class BowingTrees {
  private readonly rows: { mesh: THREE.InstancedMesh; spots: readonly Rooted[]; tall: number; share: Float32Array }[] = [];
  private resting = true;

  /** `tall` is the height of the geometry before each tree is scaled. */
  add(mesh: THREE.InstancedMesh, spots: readonly Rooted[], tall: number): void {
    this.rows.push({ mesh, spots, tall, share: new Float32Array(spots.length).fill(1) });
  }

  update(dt: number, sight: Sight | null, open: readonly Clearing[]): void {
    if (!sight && this.resting) return;
    const grounds: Ground[] = [{ x: 0, z: 0, ...YARD }, LARGO, ...open];
    const ease = 1 - Math.exp(-dt * 6);
    const [m, q, at, size] = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Vector3(), new THREE.Vector3()];
    this.resting = true;
    for (const { mesh, spots, tall, share } of this.rows) {
      let moved = false;
      spots.forEach((s, i) => {
        const goal = sight && hides(s, tall * s.h, sight, grounds) ? LOW : 1;
        if (goal !== 1) this.resting = false;
        const now = share[i]!;
        if (now === goal) return;
        const next = Math.abs(goal - now) < 0.004 ? goal : now + (goal - now) * ease;
        share[i] = next;
        if (next !== 1) this.resting = false;
        mesh.setMatrixAt(i, m.compose(at.set(s.x, s.y, s.z), q.setFromAxisAngle(UP, s.turn), size.set(s.r, s.h * next, s.r)));
        moved = true;
      });
      if (moved) mesh.instanceMatrix.needsUpdate = true;
    }
  }
}

/** The ground behind a tree, as the camera sees it, falls inside a place to build on. */
function hides(tree: Rooted, height: number, eye: Sight, grounds: readonly Ground[]): boolean {
  const far = Math.min(4, height / Math.max(1, eye.y - height));
  for (const part of [0.45, 0.75, 1]) {
    const x = tree.x + (tree.x - eye.x) * far * part;
    const z = tree.z + (tree.z - eye.z) * far * part;
    if (grounds.some((g) => Math.abs(x - g.x) < g.width / 2 && Math.abs(z - g.z) < g.depth / 2)) return true;
  }
  return false;
}
