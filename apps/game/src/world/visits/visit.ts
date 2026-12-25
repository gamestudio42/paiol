import type * as THREE from 'three';
import type { Voice } from '@paiol/musica';
import type { PieceId, World } from '@paiol/sim';
import type { Tree } from './trees';

/** What a visitor may know about the place when it comes. */
export interface Scene {
  readonly world: World;
  readonly trees: readonly Tree[];
  /** What the player looks at, and from where. */
  readonly at: { readonly x: number; readonly z: number };
  readonly eye: THREE.Vector3;
  /** Whether a point is in the picture. */
  readonly sees: (at: THREE.Vector3) => boolean;
  /** How high a piece is over a point of the ground, or null where it is not. */
  readonly topOf: (id: PieceId, x: number, z: number) => number | null;
  readonly say: (voice: Voice, volume: number, at: THREE.Vector3) => void;
}

/** Wild animals passing by, from the moment they show up until they are gone. */
export interface Visit {
  readonly group: THREE.Group;
  /** Call it on every frame. True once nobody is left. */
  update(time: number, dt: number): boolean;
  /** The player changed the place. False when they can no longer go on. */
  stays?(world: World): boolean;
  dispose(): void;
}

/** One kind of visit. To add another one, write its `come` and put it in `VISITS`, in `visitors.ts`. */
export interface Kind {
  readonly name: string;
  /** How often it comes next to the others. */
  readonly often: number;
  /** Null when there is no way for them through this place right now. */
  come(scene: Scene): Visit | null;
}

export const between = (a: number, b: number): number => a + Math.random() * (b - a);
