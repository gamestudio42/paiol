import { DAYS_PER_MONTH, LIGHT, SECONDS_PER_MONTH, TREES } from './numbers';
import type { Light, Month, Season, Year } from './types';

const FIRST_MONTH = 10;

/** `months` counts from the first October. */
export function monthOf(months: number): Month {
  return (((FIRST_MONTH - 1 + months) % 12) + 1) as Month;
}

export function nextMonth(month: Month): Month {
  return ((month % 12) + 1) as Month;
}

/** Farm years turn in October, with the planting. The first is 0. */
export function farmYearOf(months: number): number {
  return Math.floor(months / 12);
}

export function seasonOf(month: Month): Season {
  return month >= 4 && month <= 9 ? 'dry' : 'rains';
}

/** What is new to see each month, besides the crops. The screen decides how to show it. */
export const SIGHTS: Readonly<Record<Month, readonly string[]>> = {
  10: ['first-rains', 'orange-blossom'],
  11: ['ripe-mangoes', 'flamboyant-bloom'],
  12: ['summer-storms', 'folia-de-reis'],
  1: ['tall-grass', 'folia-de-reis'],
  2: ['quaresmeira-bloom'],
  3: ['golden-corn'],
  4: ['paineira-bloom', 'clear-sky'],
  5: ['ripe-oranges', 'morning-mist'],
  6: ['sao-joao', 'long-light'],
  7: ['purple-ipe-bloom', 'mango-blossom'],
  8: ['yellow-ipe-bloom', 'dry-grass'],
  9: ['orange-blossom', 'hazy-sunset'],
};

/** When the daylight starts and ends, in seconds of the month. */
export const DAYLIGHT = {
  from: LIGHT.dawn * SECONDS_PER_MONTH,
  to: (LIGHT.dawn + LIGHT.day) * SECONDS_PER_MONTH,
} as const;

/** The part of the typical day, and how far it is, 0 to 1. */
export function lightAt(seconds: number): { readonly light: Light; readonly through: number } {
  let from = 0;
  for (const light of ['dawn', 'day', 'dusk'] as const) {
    const lasts = LIGHT[light] * SECONDS_PER_MONTH;
    if (seconds < from + lasts - 1e-6) return { light, through: Math.max(0, seconds - from) / lasts };
    from += lasts;
  }
  const through = (seconds - from) / (LIGHT.night * SECONDS_PER_MONTH);
  return { light: 'night', through: Math.min(1, Math.max(0, through)) };
}

export interface CalendarDate {
  readonly month: Month;
  /** 1 to 30. Stays at 30 from dusk to the end of the month. */
  readonly dayOfMonth: number;
  /** 0 to 1 within the month, smooth, for colours that change over the year. */
  readonly through: number;
  readonly light: Light;
  /** 0 to 1 within `light`, for the sun. */
  readonly lightThrough: number;
  readonly season: Season;
  /** 1 for the first October to September. */
  readonly year: number;
  readonly sights: readonly string[];
}

export function dateOf(year: Pick<Year, 'months' | 'days' | 'seconds'>): CalendarDate {
  const month = monthOf(year.months);
  const { light, through } = lightAt(year.seconds);
  return {
    month,
    dayOfMonth: Math.min(DAYS_PER_MONTH, year.days + 1),
    through: year.seconds / SECONDS_PER_MONTH,
    light,
    lightThrough: through,
    season: seasonOf(month),
    year: farmYearOf(year.months) + 1,
    sights: SIGHTS[month],
  };
}

/** How a fruit tree looks. Null for any other piece. */
export function treeLook(type: string, month: Month): 'leaves' | 'flowers' | 'fruit' | null {
  const tree = TREES[type];
  if (!tree) return null;
  if (tree.bears.includes(month)) return 'fruit';
  return tree.flowers.includes(month) ? 'flowers' : 'leaves';
}
