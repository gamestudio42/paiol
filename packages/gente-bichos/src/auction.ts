import * as THREE from 'three';
import { Beast } from './beast';
import { Bird } from './bird';
import { Clay } from './clay';
import { DARK_WOOD, RED, STRAW, WOOD } from './colors';
import { FRAMES } from './beast-body';
import { stuff } from './tools';

let shape: THREE.BufferGeometry | null = null;
/** Where the calf stands, and how it is turned. */
const CALF = { x: -1.45, z: 0.25, turn: 1.25, size: 0.62 } as const;
const HEN = { x: 0.6, z: 0.3, turn: 0.2 } as const;

/** The post, the rope, the red ribbon around the neck and the crate. */
function things(): THREE.BufferGeometry {
  if (shape) return shape;
  const c = new Clay(8);
  const [ny, nz] = FRAMES.cow.neck;
  const reach = (nz + 0.13) * CALF.size;
  const neck = [CALF.x + Math.sin(CALF.turn) * reach, (ny + 0.02) * CALF.size, CALF.z + Math.cos(CALF.turn) * reach] as const;
  const post = [-0.2, 0.72, 0.55] as const;
  c.post(0.05, 0.9, DARK_WOOD, post[0], -0.05, post[2], 6).add(new THREE.TorusGeometry(0.052, 0.014, 4, 8).rotateX(Math.PI / 2).translate(...post), STRAW[2]);
  // The rope hangs between the post and the neck.
  const along = (u: number): [number, number, number] => [post[0] + (neck[0] - post[0]) * u, post[1] + (neck[1] - 0.12 - post[1]) * u - Math.sin(u * Math.PI) * 0.16, post[2] + (neck[2] - post[2]) * u];
  for (let i = 0; i < 6; i++) c.beam(along(i / 6), along((i + 1) / 6), 0.012, STRAW[2], 4);
  c.at(neck[0], neck[1], neck[2], CALF.turn, () => {
    c.add(new THREE.TorusGeometry(0.122, 0.018, 5, 12).scale(0.82, 1.08, 1).rotateX(-0.5), RED);
    // A bow on the side people see.
    for (const s of [-1, 1]) c.triangles([0.1, 0.03, 0, 0.13, 0.03 + s * 0.02 + 0.05, 0.07 * s, 0.13, 0.03 + s * 0.02 - 0.03, 0.09 * s], RED).triangles([0.1, 0.03, 0, 0.12, -0.12, 0.025 * s, 0.12, -0.1, 0.06 * s], RED);
  });
  c.at(HEN.x, 0, HEN.z, HEN.turn, () => {
    c.box(0.6, 0.03, 0.5, WOOD[1], 0, 0.03, 0);
    for (const y of [0.07, 0.24, 0.41]) for (const s of [-1, 1]) c.box(0.64, 0.035, 0.03, WOOD[0], 0, y, s * 0.25).box(0.03, 0.035, 0.5, WOOD[1], s * 0.305, y, 0);
    for (const x of [-1, 1]) for (const z of [-1, 1]) c.box(0.04, 0.48, 0.04, DARK_WOOD, x * 0.3, 0.24, z * 0.25);
    for (let i = 0; i < 14; i++) c.beam([(c.rng() - 0.5) * 0.5, 0.05, (c.rng() - 0.5) * 0.4], [(c.rng() - 0.5) * 0.56, 0.075, (c.rng() - 0.5) * 0.44], 0.009, STRAW[i % 3]!, 3);
  });
  shape = c.geometry();
  shape.deleteAttribute('skinIndex');
  shape.deleteAttribute('skinWeight');
  return shape;
}

/** What is bid for in front of the auction stand of `pecas-festa`: a calf on a rope and a hen in her crate. In the space of the stand. */
export class AuctionLot {
  readonly root = new THREE.Group();
  private readonly calf: Beast;
  private readonly hen: Bird;

  constructor(coat = 0) {
    this.calf = new Beast('cow', { coat, young: true, size: CALF.size }, 2);
    this.calf.root.position.set(CALF.x, 0, CALF.z);
    this.calf.root.rotation.y = CALF.turn;
    this.hen = new Bird('hen', coat + 1, 3);
    this.hen.root.position.set(HEN.x, 0.045, HEN.z);
    this.hen.root.rotation.y = HEN.turn + 1.25;
    const mesh = new THREE.Mesh(things(), stuff);
    mesh.castShadow = mesh.receiveShadow = true;
    this.root.add(this.calf.root, this.hen.root, mesh);
  }

  /** Call it on every frame. */
  pose(t: number): void {
    // Tied, the calf only looks around. The hen sits down, and gets up to look.
    this.calf.pose('stand', t);
    this.hen.pose(Math.sin(t * 0.23) > 0.2 ? 'stand' : 'roost', t);
  }

  /** Frees what is this one's own. The shapes stay, for they are shared. */
  dispose(): void {
    this.root.removeFromParent();
    this.calf.dispose();
    this.hen.dispose();
  }
}
