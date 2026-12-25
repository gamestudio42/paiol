import type * as THREE from 'three';

export type Vec3 = readonly [number, number, number];
export interface Point { readonly x: number; readonly z: number }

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

/** What the game lends to these models, so everything keeps one look. The same as in `pecas-comida`. */
export interface Kit {
  brush(seed: number): Brush;
  /** The material of everything built. */
  paint: THREE.Material;
  /** Reads the attributes `sway` and `leaf`, for what hangs. */
  hanging: THREE.Material;
  /** Same attributes, livelier, for fire. */
  flame: THREE.Material;
  /** Not touched by light, for lanterns and candles after dark. Without it they are painted like the rest. */
  glow?: THREE.Material;
}

export type FeastPieceType =
  | 'village-chapel' | 'church' | 'wayside-cross' | 'nativity'
  | 'food-stall' | 'sweet-stall' | 'drink-stall' | 'auction' | 'music-stage' | 'feast-mast' | 'feast-bonfire';

/** One mesh of a piece. */
export interface Part {
  draw?(b: Brush): void;
  /** A new shape that comes ready, already painted. Instead of `draw`. */
  shape?(): THREE.BufferGeometry;
  /** How it is painted. Still by default. */
  as?: 'hanging' | 'flame' | 'glow';
  /** Only there after dark. */
  night?: boolean;
  /** How far each point may sway, for `hanging`. */
  sway?(x: number, y: number, z: number): number;
  /** Swings around `pivot` when the bells ring; `draw` is then relative to it. */
  move?: 'bell' | 'bell-late';
  pivot?: Vec3;
}

export type Role =
  | 'flag-bearer' | 'master' | 'violeiro' | 'second-viola' | 'accordion' | 'drummer' | 'tambourine'
  | 'lantern-man' | 'red-clown' | 'green-clown' | 'yellow-clown'
  | 'priest' | 'auctioneer' | 'stall-keeper' | 'cook' | 'candle-woman' | 'candle-man' | 'candle-child' | 'bearer' | 'banner-woman' | 'neighbour' | 'farmer';

/** What the arms are doing. Whoever plays goes on playing while walking. */
export type Gesture =
  | 'stand' | 'play' | 'squeeze' | 'beat' | 'shake' | 'flag' | 'dance' | 'call' | 'clap' | 'sing' | 'bless' | 'serve' | 'candle' | 'carry';

/** Someone who belongs to a piece, in the piece's own space. */
export interface Post {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly turn: number;
  readonly role: Role;
  readonly gesture: Gesture;
}

export interface FeastPiece {
  readonly type: FeastPieceType;
  /** Name shown to the player. */
  readonly name: string;
  /** Ground it takes, front at +z, for the rules. Roofs may hang a little over it. */
  readonly width: number;
  readonly depth: number;
  /** `fill` (0..1): how plentiful the feast is, or how dressed up the church is. */
  /** `raised` (0..6): parts of the church that are ready, with a fraction for the one going up. Without it, all of them. */
  parts(fill: number, raised?: number): Part[];
  readonly posts: readonly Post[];
  /** Where light comes from after dark. */
  readonly lights: readonly Vec3[];
  /** Where feet meet it. */
  readonly entry: Point;
}
