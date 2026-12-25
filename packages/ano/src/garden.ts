import { GARDEN } from './numbers';
import type { GardenPlant } from './types';

export const GARDEN_PLANTS = Object.keys(GARDEN) as GardenPlant[];

export interface GardenLook {
  /** 0 is bare earth, 1 is full grown. */
  readonly size: number;
  /** How ripe it is, from 0 on: 1 and over is being picked. */
  readonly ripe: number;
}
const BARE: GardenLook = { size: 0, ripe: 0 };

/** How a garden plant stands at a time of the year, in months: 0 is the first of January and 11.5 the middle of December. */
export function gardenLook(plant: GardenPlant, when: number): GardenLook {
  const { sow, grows, lasts } = GARDEN[plant];
  // The last sowing is the one in the ground.
  const age = Math.min(...sow.map((m) => (((when - (m - 1)) % 12) + 12) % 12));
  if (age >= grows + lasts) return BARE;
  return { size: Math.min(1, age / grows), ripe: Math.max(0, Math.min(1, (age / grows - 0.7) / 0.3)) };
}

/** What can be picked in the garden at that time. */
export const ripeInGarden = (when: number): GardenPlant[] => GARDEN_PLANTS.filter((plant) => gardenLook(plant, when).ripe >= 1);
