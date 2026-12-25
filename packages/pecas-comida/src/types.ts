import type * as THREE from 'three';

export type Vec3 = readonly [number, number, number];

/** What these models need from the game's `Builder`, which fits it as it is. */
export interface Brush {
  readonly rng: () => number;
  at(x: number, y: number, z: number, turn: number, draw: () => void): this;
  add(source: THREE.BufferGeometry, color: string, vary?: number): this;
  box(w: number, h: number, d: number, color: string, x: number, y: number, z: number, vary?: number): this;
  post(r: number, h: number, color: string, x: number, y: number, z: number, sides?: number): this;
  beam(from: Vec3, to: Vec3, r: number, color: string, sides?: number): this;
  ball(r: number, color: string, x: number, y: number, z: number, scale?: Vec3, detail?: number, vary?: number): this;
  triangles(points: readonly number[], color: string, vary?: number): this;
  slope(corner: Vec3, across: Vec3, down: Vec3, colors: readonly string[], kind?: 'tile' | 'straw'): this;
  geometry(): THREE.BufferGeometry;
}

/** What the game lends to these models, so everything keeps one look. */
export interface Kit {
  brush(seed: number): Brush;
  /** The material of everything built. */
  paint: THREE.Material;
  /** Reads the attributes `sway` and `leaf`, for what hangs. */
  hanging: THREE.Material;
  /** Same attributes, livelier, for fire. */
  flame: THREE.Material;
}

export type FoodPieceType = 'smokehouse' | 'jerky-rack' | 'monjolo' | 'sweet-kitchen' | 'dairy' | 'coffee-yard';

/** One mesh of a piece. */
export interface Part {
  draw(b: Brush): void;
  /** How it is painted. Still by default. */
  as?: 'hanging' | 'flame';
  /** Height it hangs from, for `hanging`. */
  top?: number;
  /** Moves around `pivot`; `draw` is then relative to it. */
  move?: Move;
  pivot?: Vec3;
}

export type Move = 'monjolo' | 'monjolo-fall' | 'monjolo-spill' | 'stir' | 'stir-back' | 'roast';

/** Where someone works and which gesture of the game fits, in the piece's own space. */
export interface WorkSpot {
  readonly x: number;
  readonly z: number;
  readonly turn: number;
  readonly chore: 'reach' | 'rest' | 'feed' | 'hoe';
}

export interface FoodPiece {
  readonly type: FoodPieceType;
  /** Name shown to the player. */
  readonly name: string;
  /** Ground it takes, front at +z, for the rules. Roofs may hang a little over it. */
  readonly width: number;
  readonly depth: number;
  /** `fill` (0..1) is how much food is there to see. */
  parts(fill: number): Part[];
  readonly work: readonly WorkSpot[];
  /** Where feet meet it. */
  readonly entry: { readonly x: number; readonly z: number };
  /** Where smoke comes out. */
  readonly smoke: readonly Vec3[];
}
