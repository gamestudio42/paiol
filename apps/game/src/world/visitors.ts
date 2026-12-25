import * as THREE from 'three';
import type { Voice } from '@paiol/musica';
import type { PieceId, World } from '@paiol/sim';
import { marmosets } from './visits/marmosets';
import { seriemas } from './visits/seriemas';
import { treesOf } from './visits/trees';
import type { Tree } from './visits/trees';
import { between } from './visits/visit';
import type { Kind, Visit } from './visits/visit';

/** Who may come. */
const VISITS: readonly Kind[] = [marmosets, seriemas];
/** Seconds until the first visit, between two of them, and until trying again when there was no way through. A month has 300. */
const WAIT = { first: [50, 80], next: [130, 260], again: [12, 20] } as const;

/** Wild animals that pass by now and then, on their own. They change nothing in the place and are not saved. */
export class Visitors {
  readonly group = new THREE.Group();
  /** Who calls, and where from. */
  onSing: (voice: Voice, volume: number, at: THREE.Vector3) => void = () => {};
  /** What the player sees, so that they come where they are noticed. */
  sight: { readonly at: { readonly x: number; readonly z: number }; readonly camera: THREE.Camera } | null = null;
  private world: World | null = null;
  private readonly trees: readonly Tree[];
  private visit: Visit | null = null;
  private last: Kind | null = null;
  private wait = between(...WAIT.first);

  constructor(greenery: THREE.Object3D, private readonly topOf: (id: PieceId, x: number, z: number) => number | null) {
    this.trees = treesOf(greenery);
  }

  /** `swapped` when it is another place: whoever was here stays behind. */
  settle(world: World, swapped = false): void {
    this.world = world;
    if (!this.visit || (!swapped && (this.visit.stays?.(world) ?? true))) return;
    this.end();
    if (swapped) this.wait = between(...WAIT.first);
  }

  /** `quiet` at night, in the rain and while the player is busy: nobody new comes, and whoever is here goes on. */
  update(time: number, dt: number, quiet: boolean): void {
    if (this.visit) {
      if (this.visit.update(time, dt)) this.end();
      return;
    }
    if (quiet || (this.wait -= dt) > 0) return;
    // Not the same ones twice in a row, unless only they find a way.
    const others = VISITS.filter((k) => k !== this.last);
    this.wait = between(...WAIT.again);
    for (const kind of [...shuffled(others), ...VISITS.filter((k) => k === this.last)]) if (this.come(kind)) return;
  }

  /** Brings one kind now. False when there is no way for them. */
  come(kind: Kind): boolean {
    const { world, sight } = this;
    if (!world || !sight) return false;
    const { camera } = sight;
    const visit = kind.come({
      world,
      trees: this.trees,
      at: { x: sight.at.x, z: sight.at.z },
      eye: camera.position.clone(),
      sees: (at) => { const { x, y, z } = at.clone().project(camera); return Math.abs(x) < 0.92 && Math.abs(y) < 0.9 && z < 1; },
      topOf: this.topOf,
      say: (...call) => this.onSing(...call),
    });
    if (!visit) return false;
    this.end();
    this.last = kind;
    this.visit = visit;
    this.group.add(visit.group);
    return true;
  }

  /** The same by its name, to look at one while developing. */
  call(name: string): boolean {
    const kind = VISITS.find((k) => k.name === name);
    return kind !== undefined && this.come(kind);
  }

  private end(): void {
    this.visit?.dispose();
    this.visit = null;
    this.wait = between(...WAIT.next);
  }
}

/** The ones that come more often tend to be first. */
const shuffled = (kinds: readonly Kind[]): Kind[] => kinds.map((kind) => ({ kind, luck: Math.random() ** (1 / kind.often) })).sort((a, b) => b.luck - a.luck).map(({ kind }) => kind);
