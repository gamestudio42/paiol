import * as THREE from 'three';
import { createRng } from '../core/random';
import { Builder } from './builder';
import { buildFence, buildGate } from './buildings';
import type { Clearing } from './clearings';
import { height } from './land';
import { DARK_WOOD, WOOD } from './palette';

const SECONDS = 1.9;

/** One stretch of the woods: the trees that leave when it opens, the ones that stay around it and what appears in their place. */
export interface ClearingParts {
  readonly clearing: Clearing;
  /** Trees and bushes that stand where the clearing will be. */
  readonly inner: readonly THREE.InstancedMesh[];
  /** Trees around it: simple while nobody comes near, detailed after. */
  readonly border: readonly { readonly mesh: THREE.InstancedMesh; readonly rough: THREE.BufferGeometry; readonly fine: THREE.BufferGeometry }[];
  /** Grass, flowers and bushes at its edge. Made only when it opens. */
  sow(): THREE.InstancedMesh[];
}

/** Opens and closes one clearing. While it is closed nothing of it costs more than any other piece of the woods. */
export class ClearingView {
  readonly group = new THREE.Group();
  /** What is drawn only while it is open. */
  sown: THREE.InstancedMesh[] = [];
  open = false;
  private entrance: THREE.Mesh | null = null;
  private shadows = true;
  private plain = false;
  /** 0 woods, 1 clearing. */
  private share = 0;

  constructor(private readonly parts: ClearingParts) {
    this.group.add(...parts.inner, ...parts.border.map((b) => b.mesh));
  }

  get clearing(): Clearing {
    return this.parts.clearing;
  }

  set treeShadows(on: boolean) {
    this.shadows = on;
    for (const { mesh } of this.parts.border) mesh.castShadow = on && this.open;
  }

  /** Keeps the simple trees around it even while it is open. */
  set simple(on: boolean) {
    this.plain = on;
    for (const { mesh, rough, fine } of this.parts.border) mesh.geometry = this.open && !on ? fine : rough;
  }

  turn(open: boolean, atOnce: boolean): void {
    if (open !== this.open) {
      this.open = open;
      if (open && !this.entrance) {
        this.sown = this.parts.sow();
        this.entrance = entranceOf(this.parts.clearing);
        this.group.add(...this.sown, this.entrance);
      }
      for (const { mesh, rough, fine } of this.parts.border) {
        mesh.geometry = open && !this.plain ? fine : rough;
        mesh.castShadow = mesh.receiveShadow = open && this.shadows;
      }
      this.draw();
    }
    if (atOnce) { this.share = open ? 1 : 0; this.draw(); }
  }

  update(dt: number): void {
    const goal = this.open ? 1 : 0;
    if (this.share === goal) return;
    this.share = this.open ? Math.min(1, this.share + dt / SECONDS) : Math.max(0, this.share - dt / SECONDS);
    this.draw();
  }

  private draw(): void {
    const woods = 1 - this.share ** 2;
    for (const mesh of this.parts.inner) {
      mesh.visible = woods > 0.02;
      mesh.scale.y = Math.max(0.02, woods);
    }
    for (const mesh of [...this.sown, ...(this.entrance ? [this.entrance] : [])]) {
      mesh.visible = this.share > 0.02;
      mesh.scale.y = Math.max(0.02, this.share);
    }
  }
}

/** The fence around it, the gate and what was left of the trees that were cut. */
function entranceOf({ x, z, width, depth, gate, fence }: Clearing): THREE.Mesh {
  const rng = createRng(Math.round(Math.abs(x) * 13 + z));
  const b = new Builder(rng);
  buildFence(b, fence, height);
  b.at(gate.x, height(gate.x, gate.z), gate.z, gate.turn, () => buildGate(b));
  // Between the fence and the trees, never where the player builds.
  const side = gate.x < x ? -1 : 1;
  const stump = (px: number, pz: number): void => {
    const r = 0.24 + rng() * 0.16;
    b.at(px, height(px, pz), pz, rng() * 6, () => {
      b.beam([0, -0.2, 0], [0.02, 0.3 + rng() * 0.22, 0], r, DARK_WOOD, 8);
      for (let i = 0; i < 4; i++) { const a = i * 1.6 + rng(); b.beam([Math.cos(a) * r * 0.7, 0.16, Math.sin(a) * r * 0.7], [Math.cos(a) * r * 2, -0.06, Math.sin(a) * r * 2], 0.07, DARK_WOOD, 4); }
    });
  };
  for (let i = 0; i < 11; i++) {
    const t = (rng() - 0.5) * 0.92;
    const out = 3.4 + rng() * 1.1;
    if (i % 3 === 0) stump(x - side * (width / 2 + out), z + t * depth);
    else stump(x + t * width, z + (i % 3 === 1 ? 1 : -1) * (depth / 2 + out));
  }
  // The logs, stacked beside the gate.
  const far = depth / 2 - Math.abs(gate.z - z) > 8 ? 1 : Math.sign(z - gate.z);
  const [lx, lz] = [gate.x + side * 1.7, gate.z + far * 4.6];
  b.at(lx, height(lx, lz), lz, 0.08, () => {
    for (const [ox, oy] of [[-0.42, 0.2], [0, 0.2], [0.42, 0.2], [-0.2, 0.56], [0.22, 0.56]] as const) b.beam([ox, oy, -1.5 - rng() * 0.3], [ox, oy, 1.5 + rng() * 0.3], 0.2, WOOD[Math.floor(rng() * 3)]!, 7);
  });
  return b.mesh();
}
