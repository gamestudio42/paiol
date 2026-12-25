import type { Paint } from './clay';

const hash = (x: number, y: number, z: number): number => {
  const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return n - Math.floor(n);
};
/** Soft noise, 0..1, that gives a hide its patches. */
export function patchy(x: number, y: number, z: number): number {
  const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)];
  const ease = (t: number): number => t * t * (3 - 2 * t);
  const [u, v, w] = [ease(x - i), ease(y - j), ease(z - k)];
  const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
  const row = (dy: number, dz: number): number => mix(hash(i, j + dy, k + dz), hash(i + 1, j + dy, k + dz), u);
  return mix(mix(row(0, 0), row(1, 0), v), mix(row(0, 1), row(1, 1), v), w);
}

/** The colours of one animal. */
export interface Coat {
  readonly name: string;
  readonly base: string;
  /** Patches over the base: how big, and what share of the hide they take. */
  readonly patch?: { readonly color: string; readonly size: number; readonly share: number; readonly seed?: number };
  readonly belly?: string;
  /** Muzzle, inside of the ears and udder. */
  readonly nose?: string;
  /** Mane, tail tip, comb of feathers. */
  readonly trim?: string;
  /** Lower legs. */
  readonly socks?: string;
  readonly hoof?: string;
  readonly horn?: string;
}

/** `low` is the height under which the belly colour shows. */
export function hideOf({ base, patch, belly }: Coat, low = -1): Paint {
  return (x, y, z) => {
    if (belly && y < low) return belly;
    if (!patch) return base;
    const { color, size, share, seed = 0 } = patch;
    return patchy(x / size + seed, y / size + seed * 1.7, z / size) < 0.5 + (share - 0.5) * 0.62 ? color : base;
  };
}

export const COATS = {
  cow: [
    { name: 'malhada', base: '#f3ead9', patch: { color: '#8d5a34', size: 0.42, share: 0.42, seed: 3 }, nose: '#e8b0a0', trim: '#6b4226' },
    { name: 'caracu', base: '#d29a5c', belly: '#e6c08c', nose: '#d99a86', trim: '#b57a40' },
    { name: 'preta', base: '#3d322c', patch: { color: '#efe6d8', size: 0.5, share: 0.24, seed: 8 }, nose: '#7a6660', trim: '#efe6d8' },
    { name: 'laranja', base: '#b5642f', patch: { color: '#f3e6cf', size: 0.36, share: 0.3, seed: 5 }, nose: '#e0a894', trim: '#f3e6cf' },
    { name: 'fumaça', base: '#a79b8e', belly: '#cfc6ba', nose: '#5a4d48', trim: '#4b4038', socks: '#5f554d' },
  ],
  ox: [
    { name: 'castanho', base: '#8a4f2c', belly: '#a86d44', nose: '#4b3a34', trim: '#3b2a20', horn: '#efe2c4' },
    { name: 'malhado', base: '#ede0c8', patch: { color: '#7a3f22', size: 0.46, share: 0.48, seed: 12 }, nose: '#d99a86', trim: '#7a3f22' },
    { name: 'baio', base: '#cfa56a', belly: '#e2c493', nose: '#5a4438', trim: '#5a3f28', socks: '#a87f4c' },
  ],
  pig: [
    { name: 'piau', base: '#e4c9a8', patch: { color: '#3f3430', size: 0.17, share: 0.36, seed: 2 }, nose: '#dd9a8a' },
    { name: 'canastra', base: '#4a3f3c', belly: '#5f514c', nose: '#8a6f68' },
    { name: 'caruncho', base: '#c98a5a', patch: { color: '#6b4430', size: 0.13, share: 0.3, seed: 6 }, nose: '#d98f7c' },
    { name: 'rosado', base: '#e9a99c', nose: '#dd8f86' },
  ],
  horse: [
    { name: 'alazão', base: '#a8592c', trim: '#c98a4a', nose: '#5a3a28', socks: '#efe2cf' },
    { name: 'baio', base: '#c08a4e', trim: '#2a201a', nose: '#3a2c24', socks: '#3a2a20' },
    { name: 'tordilho', base: '#c9c2b6', patch: { color: '#aaa297', size: 0.16, share: 0.4 }, trim: '#6f675d', nose: '#5f5650', socks: '#8a8176' },
  ],
  mule: [
    { name: 'parda', base: '#7a5a42', belly: '#c2a688', trim: '#2f231b', nose: '#d9c7ae' },
    { name: 'baia', base: '#a98258', belly: '#d9bf98', trim: '#5a4230', nose: '#e6d6ba' },
    { name: 'preta', base: '#4d3d33', belly: '#7a6252', trim: '#241b16', nose: '#b8a48c' },
    { name: 'rosilha', base: '#93796a', belly: '#c9b5a2', trim: '#46362b', nose: '#d9c7ae' },
  ],
  donkey: [{ name: 'cinza', base: '#9a9088', belly: '#e2d9cc', trim: '#4b4038', nose: '#efe6d8' }],
  goat: [
    { name: 'branca', base: '#efe6d6', nose: '#d9a898', trim: '#d9cdb8' },
    { name: 'moxotó', base: '#d9c09a', trim: '#33271f', nose: '#33271f', socks: '#33271f' },
    { name: 'malhada', base: '#8a5a3a', patch: { color: '#f0e6d4', size: 0.26, share: 0.45, seed: 4 }, nose: '#5a4034', trim: '#4a3222' },
  ],
  sheep: [{ name: 'branca', base: '#efe7d8', nose: '#6b5a50', trim: '#6b5a50', socks: '#6b5a50' }, { name: 'morena', base: '#7a5f4c', nose: '#4a3a30', trim: '#4a3a30', socks: '#4a3a30' }],
  dog: [
    { name: 'caramelo', base: '#cf9450', belly: '#ecca98', nose: '#33251f', trim: '#a86c34' },
    { name: 'malhado', base: '#efe4d0', patch: { color: '#4a3a30', size: 0.2, share: 0.4, seed: 9 }, nose: '#2a201c', trim: '#4a3a30' },
    { name: 'preto', base: '#3a302b', belly: '#b07a48', nose: '#1f1815', trim: '#2a211d' },
  ],
  cat: [
    { name: 'rajado', base: '#a08a6e', nose: '#d99a8a', trim: '#5f4c3a', belly: '#e2d3ba' },
    { name: 'laranja', base: '#dc9048', nose: '#e6a898', trim: '#b8692a', belly: '#f3dfc0' },
    { name: 'preto', base: '#342d2b', nose: '#4a3f3c', trim: '#342d2b' },
    { name: 'tricolor', base: '#f3ead9', patch: { color: '#c9763a', size: 0.12, share: 0.4, seed: 7 }, nose: '#e6a898', trim: '#3a302c' },
  ],
  capybara: [{ name: 'parda', base: '#9a6a3e', belly: '#b58752', nose: '#5a3d28', trim: '#6b4526' }],
} as const satisfies Record<string, readonly Coat[]>;
export type BeastKind = Exclude<keyof typeof COATS, never>;
