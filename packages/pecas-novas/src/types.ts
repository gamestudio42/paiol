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

/** Centre x, y, z, radius and flattening of one bump of a crown. */
export type Lobe = readonly [number, number, number, number, number];

/** What these models need from the game's `Plant`, which fits it as it is. */
export interface Sprout {
  triangle(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, normal: THREE.Vector3 | null, color: string, light: number, leaf: 0 | 1, sway: (y: number) => number): void;
  leaves(lobes: readonly Lobe[], density: number, size: number, colors: readonly string[], low: number, high: number): this;
  core(lobes: readonly Lobe[], detail: number, color: string, light: number, high: number, scale?: number): this;
  limb(from: Vec3, to: Vec3, r0: number, r1: number, sides: number, color: string, high?: number): this;
  fronds(count: number, y: number, length: number, width: number, rise: number, droop: number, colors: readonly string[], x?: number, z?: number): this;
  fruit(points: readonly Vec3[], r: number, colors: readonly string[], high: number): this;
  geometry(): THREE.BufferGeometry;
}

/** What the game lends to these models, so everything keeps one look. */
export interface Kit {
  brush(seed: number): Brush;
  sprout(seed: number): Sprout;
  /** The material of everything built. */
  paint: THREE.Material;
  /** The material of plants: reads the attributes `sway` and `leaf`. */
  leaves: THREE.Material;
  /** Same attributes, for cloth and what hangs. */
  hanging: THREE.Material;
  /** Same attributes, livelier, for fire. */
  flame: THREE.Material;
}

/** How a plant looks along the year. */
export type Season = 'leaves' | 'flowers' | 'fruit' | 'bare';

/** What may change from one piece to another of the same type. */
export interface Look {
  readonly season: Season;
  /** Index in `styles`. */
  readonly style: number;
  /** Small differences of shape, so two trees side by side are not twins. */
  readonly seed: number;
}

/** One mesh of a piece: `draw` for what is built and `grow` for what is planted. */
export interface Part {
  draw?(b: Brush): void;
  grow?(p: Sprout): void;
  /** How a drawn part is painted. Still by default. */
  as?: 'hanging' | 'flame';
  /** Height it hangs from, for `hanging`. */
  top?: number;
  /** Moves around `pivot`; the drawing is then relative to it. */
  move?: Move;
  pivot?: Vec3;
}

export type Move = 'swing' | 'seesaw' | 'wheel' | 'spin' | 'vane';

export type Group = 'orchard' | 'garden' | 'yard' | 'fences' | 'village' | 'art';

/** Where someone works or rests and which gesture of the game fits, in the piece's own space. */
export interface Spot {
  readonly x: number;
  readonly z: number;
  readonly turn: number;
  readonly chore: 'reach' | 'rest' | 'feed' | 'hoe';
}

export interface Piece {
  /** Name shown to the player. */
  readonly name: string;
  readonly group: Group;
  /** Same meaning as in the rules. */
  readonly kind: 'yard' | 'charm';
  /** Ground it takes, front at +z. Crowns and roofs may hang over it. */
  readonly width: number;
  readonly depth: number;
  /** Names of its variations. Without it there is only one. */
  readonly styles?: readonly string[];
  /** Months in flower, in fruit and without leaves. Only plants that change have it. */
  readonly year?: { readonly flowers: readonly number[]; readonly bears: readonly number[]; readonly bare?: readonly number[] };
  parts(look: Look): Part[];
  readonly spots?: readonly Spot[];
  /** Where a lamp shines at night. */
  readonly lights?: readonly Vec3[];
  /** Where smoke comes out. */
  readonly smoke?: readonly Vec3[];
  readonly source?: Source;
}

/** Where a design comes from, to be told to the player with its people named. */
export interface Source { readonly text: string; readonly links: readonly string[] }

/** Furniture. The back is -z, as in the game's `THINGS`. */
export interface Furnishing {
  readonly name: string;
  readonly room: 'kitchen' | 'parlour' | 'bedroom' | 'studio';
  readonly width: number;
  readonly depth: number;
  readonly layer: 'floor' | 'flat' | 'hung';
  readonly backed?: true;
  /** Made at home, for the houses of who has little. */
  readonly simple?: true;
  readonly source?: Source;
  readonly styles?: readonly string[];
  draw(b: Brush, style: number): void;
  readonly lights?: readonly Vec3[];
}
