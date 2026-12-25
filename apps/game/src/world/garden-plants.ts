import type * as THREE from 'three';
import type { GardenPlant } from '@paiol/ano';
import { createRng } from '../core/random';
import { Plant } from './plants';

/** One shape of a garden plant and what it follows along the year. */
export interface GardenShape {
  readonly geometry: THREE.BufferGeometry;
  /** `size` grows with the plant, `ripe` comes with the harvest, `there` stands from sowing to the last day. */
  readonly follows: 'size' | 'ripe' | 'there';
}
export interface GardenKind {
  /** Metres between plants. */
  readonly gap: number;
  /** One line in the middle of the bed, or two. */
  readonly lines: 1 | 2;
  readonly shapes: readonly GardenShape[];
}

const STAKE = '#c49a66';
const size = (plant: Plant): GardenShape => ({ geometry: plant.geometry(), follows: 'size' });
const ripe = (plant: Plant): GardenShape => ({ geometry: plant.geometry(), follows: 'ripe' });

/** A plant tied to its cane, with the fruit hanging on it. */
function onCane(seed: number, colors: readonly string[], fruit: Plant, thick: number): GardenShape[] {
  const plant = new Plant(seed);
  for (const [y, long] of [[0.16, 0.36], [0.48, 0.38], [0.8, 0.32], [1.08, 0.22]] as const) plant.fronds(thick, y, long, 0.1, 0.3, 0.36, colors);
  plant.limb([0.02, 0, 0], [0.02, 1.1, 0], 0.018, 0.012, 4, '#6f9a48');
  return [size(plant), ripe(fruit), { geometry: new Plant(1).limb([0, -0.1, 0], [0, 1.4, 0], 0.022, 0.018, 4, STAKE).geometry(), follows: 'there' }];
}

/** Bunches of fruit around a cane. */
function bunches(count: number, each: number, r: number, colors: readonly string[], reach: number): Plant {
  const R = createRng(count * 7 + each);
  const plant = new Plant(9);
  for (let i = 0; i < count; i++) {
    const a = i * 2.4;
    const at = [Math.cos(a) * reach, 0.3 + (i / count) * 0.72, Math.sin(a) * reach] as const;
    const points = Array.from({ length: each }, (_, k): [number, number, number] => [at[0] + (R() - 0.5) * r * 2, at[1] - k * r * 1.1, at[2] + (R() - 0.5) * r * 2]);
    plant.fruit(points, r, i % 4 === 3 ? [colors.at(-1)!] : colors.slice(0, -1), 2);
  }
  return plant;
}

function eggplant(): GardenShape[] {
  const bush = [[0, 0.42, 0, 0.27, 0.85], [0.14, 0.34, 0.08, 0.18, 0.9], [-0.13, 0.35, -0.08, 0.18, 0.9]] as const;
  const plant = new Plant(61).limb([0, -0.05, 0], [0, 0.4, 0], 0.028, 0.022, 5, '#6a4a5c');
  plant.core(bush, 0, '#4a7a40', 0.85, 1).leaves(bush, 170, 0.15, ['#6f9d58', '#5c8b4b', '#82ad66'], 0, 0.7);
  const fruit = new Plant(62);
  for (const [a, y] of [[0.3, 0.27], [1.9, 0.34], [3.3, 0.25], [4.7, 0.34], [5.6, 0.24]] as const) {
    const [x, z] = [Math.cos(a) * 0.31, Math.sin(a) * 0.31];
    fruit.limb([x * 0.9, y + 0.17, z * 0.9], [x, y + 0.09, z], 0.05, 0.05, 5, '#5f8a45', 2);
    fruit.fruit([[x, y + 0.02, z], [x * 1.03, y - 0.06, z * 1.03]], 0.082, ['#4d2465', '#5b2b78'], 2);
  }
  return [size(plant), ripe(fruit)];
}

/** A pepper bush: small leaves, and the fruit standing up or hanging among them. */
export function pepperBush(seed: number, leaves: readonly string[], fruit: Plant): GardenShape[] {
  const bush = [[0, 0.44, 0, 0.24, 0.8], [0.13, 0.36, 0.09, 0.16, 0.85], [-0.12, 0.37, -0.09, 0.16, 0.85]] as const;
  const plant = new Plant(seed).limb([0, -0.05, 0], [0, 0.4, 0], 0.022, 0.016, 5, '#6b8a48');
  plant.core(bush, 0, '#3f7a34', 0.7, 1).leaves(bush, 800, 0.13, leaves, 0, 0.5);
  return [size(plant), ripe(fruit)];
}
function chilies(): Plant {
  const fruit = new Plant(72);
  for (let i = 0; i < 13; i++) {
    const [a, y] = [i * 2.4, 0.3 + (i % 5) * 0.06];
    const [x, z] = [Math.cos(a) * 0.27, Math.sin(a) * 0.27];
    const red = i % 5 === 4 ? '#e8752c' : i % 2 ? '#d9271f' : '#e63a26';
    fruit.limb([x, y + 0.05, z], [x * 1.12, y - 0.13, z * 1.12], 0.026, 0.005, 5, red, 1);
  }
  return fruit;
}
function goatPeppers(): Plant {
  const points = (from: number): [number, number, number][] => Array.from({ length: 9 }, (_, i) => [Math.cos((i + from) * 2.4) * 0.27, 0.28 + ((i + from) % 6) * 0.055, Math.sin((i + from) * 2.4) * 0.27]);
  return new Plant(73).fruit(points(0), 0.042, ['#f7c62e', '#ffd84e'], 1).fruit(points(9), 0.04, ['#f2a02c', '#f7c62e'], 1);
}

function herb(seed: number, lobes: readonly (readonly [number, number, number, number, number])[], leaf: number, colors: readonly string[], dark: string): Plant {
  return new Plant(seed).core(lobes, 0, dark, 0.85, 0.6, 0.75).leaves(lobes, 420, leaf, colors, 0, 0.35);
}

function carrot(): GardenShape[] {
  const plant = new Plant(10).fronds(9, 0.02, 0.2, 0.03, 0.46, 0.17, ['#5fa53a', '#73b545']).fronds(7, 0.14, 0.17, 0.045, 0.28, 0.16, ['#7cc04c', '#69ad3f']);
  // The shoulder of the root, showing when it is time to pull it.
  return [size(plant), ripe(new Plant(11).limb([0, -0.05, 0], [0, 0.075, 0], 0.062, 0.05, 7, '#f0842a').limb([0, 0.075, 0], [0, 0.09, 0], 0.05, 0.02, 7, '#e27320'))];
}

function kale(): GardenShape[] {
  const plant = new Plant(64).limb([0, -0.05, 0], [0, 0.42, 0], 0.03, 0.026, 5, '#9db07c');
  plant.fronds(6, 0.2, 0.32, 0.11, 0.3, 0.34, ['#3f8a48', '#4b9850']).fronds(6, 0.36, 0.28, 0.1, 0.38, 0.26, ['#5aa857', '#4b9850']).fronds(4, 0.42, 0.18, 0.08, 0.34, 0.08, ['#7fc06e']);
  return [size(plant)];
}

const MAKE: Readonly<Record<GardenPlant, () => GardenKind>> = {
  lettuce: () => ({ gap: 0.38, lines: 2, shapes: [size(new Plant(9).fronds(9, 0.02, 0.24, 0.12, 0.26, 0.2, ['#a5d24d', '#b9df5e']).fronds(6, 0.05, 0.13, 0.08, 0.25, 0.07, ['#cdea7c']))] }),
  kale: () => ({ gap: 0.5, lines: 2, shapes: kale() }),
  carrot: () => ({ gap: 0.24, lines: 2, shapes: carrot() }),
  tomato: () => ({ gap: 0.6, lines: 1, shapes: onCane(8, ['#4f9238', '#5a9d3d'], bunches(9, 1, 0.09, ['#e0402c', '#d8342b', '#e85a30', '#9db848'], 0.17), 5) }),
  eggplant: () => ({ gap: 0.66, lines: 1, shapes: eggplant() }),
  'cherry-tomato': () => ({ gap: 0.55, lines: 1, shapes: onCane(18, ['#62a548', '#73b355'], bunches(11, 5, 0.036, ['#ee4a2c', '#f2662e', '#f59a2e'], 0.2), 4) }),
  chili: () => ({ gap: 0.6, lines: 1, shapes: pepperBush(70, ['#5a9d3d', '#6cb048', '#4a8a3a'], chilies()) }),
  'goat-pepper': () => ({ gap: 0.6, lines: 1, shapes: pepperBush(71, ['#6cae44', '#7fbe50', '#5a9d3d'], goatPeppers()) }),
  oregano: () => ({ gap: 0.36, lines: 2, shapes: [size(herb(65, [[0, 0.1, 0, 0.16, 0.8], [0.1, 0.08, 0.05, 0.11, 0.8], [-0.09, 0.09, -0.06, 0.11, 0.9]], 0.06, ['#7f9f5c', '#8fae6a', '#6d8f4e'], '#5c7a42')), ripe(new Plant(66).fruit(Array.from({ length: 9 }, (_, i): [number, number, number] => [Math.cos(i * 2.4) * 0.045 * Math.sqrt(i), 0.25 - i * 0.008, Math.sin(i * 2.4) * 0.045 * Math.sqrt(i)]), 0.02, ['#ead0e4', '#f3e4ee'], 1))] }),
  coriander: () => ({ gap: 0.27, lines: 2, shapes: [size(new Plant(67).fronds(7, 0, 0.13, 0.018, 0.4, 0.1, ['#6db23f']).leaves([[0, 0.25, 0, 0.13, 0.6], [0.07, 0.18, 0.05, 0.09, 0.6]], 700, 0.07, ['#7ec64a', '#93d45c', '#6db23f'], 0, 0.4))] }),
};

const made = new Map<GardenPlant, GardenKind>();
export function gardenKind(plant: GardenPlant): GardenKind {
  let kind = made.get(plant);
  if (!kind) made.set(plant, (kind = MAKE[plant]()));
  return kind;
}
