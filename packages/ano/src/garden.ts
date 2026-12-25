import { GARDEN, GARDEN_PER_AREA, PEPPERS } from './numbers';
import type { Food, GardenPlant, Month, PieceId, Year } from './types';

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

/** What grows in a garden: what the player chose, or a bit of everything. */
export const plantsOf = (year: Pick<Year, 'beds'>, garden: PieceId): readonly GardenPlant[] => year.beds[garden] ?? GARDEN_PLANTS;

/** What can be picked at that time, among those plants. */
export const ripeInGarden = (when: number, plants: readonly GardenPlant[] = GARDEN_PLANTS): GardenPlant[] => plants.filter((plant) => gardenLook(plant, when).ripe >= 1);

/** Months in which some of these plants is ripe, for at least part of the month. */
export const pickingMonths = (plants: readonly GardenPlant[]): Month[] =>
  ([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const).filter((month) => [0.1, 0.35, 0.65, 0.9].some((part) => ripeInGarden(month - 1 + part, plants).length > 0));

const isPepper = (plant: GardenPlant): boolean => plant === 'chili' || plant === 'goat-pepper';
/** Share of the beds with peppers when there is a bit of everything. */
const HOT = GARDEN_PLANTS.filter(isPepper).length / GARDEN_PLANTS.length;

/** What a garden gives in a day, shared among what is ripe. A garden of peppers alone gives more of them, up to a point. */
export function pickedIn(plants: readonly GardenPlant[], area: number, when: number): { food: Food; plant: GardenPlant; amount: number }[] {
  const ripe = ripeInGarden(when, plants);
  const hot = plants.filter(isPepper).length / plants.length;
  const share = (food: Food, from: readonly GardenPlant[], amount: number) => from.map((plant) => ({ food, plant, amount: amount / from.length }));
  return [
    ...share('greens', ripe.filter((plant) => !isPepper(plant)), area * GARDEN_PER_AREA * Math.min(1, (1 - hot) / (1 - HOT))),
    ...share('pepper', ripe.filter(isPepper), PEPPERS.garden * Math.min(PEPPERS.most, hot / HOT)),
  ];
}
