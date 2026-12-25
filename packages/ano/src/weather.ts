import { monthOf } from './calendar';
import { CLIMATE, LIGHT, SECONDS_PER_MONTH, WEATHER_BLEND } from './numbers';
import type { Month, Year } from './types';

export type Sky = 'clear' | 'cloudy' | 'rain' | 'storm' | 'mist';

export interface Weather {
  readonly sky: Sky;
  /** 0 to 1, already blended between one sky and the next. */
  readonly rain: number;
  readonly cloud: number;
  readonly mist: number;
}

/** The typical day in pieces, each with one sky. Shares of the month. */
const SPELLS = [
  { part: 'dawn', lasts: LIGHT.dawn },
  { part: 'morning', lasts: LIGHT.day / 3 },
  { part: 'noon', lasts: LIGHT.day / 3 },
  { part: 'afternoon', lasts: LIGHT.day / 3 },
  { part: 'dusk', lasts: LIGHT.dusk },
  { part: 'night', lasts: LIGHT.night },
] as const;

type Part = (typeof SPELLS)[number]['part'];

/** Summer rain comes late in the day. */
const RAINS_AT: Readonly<Record<Part, number>> = {
  dawn: 0.3,
  morning: 0.4,
  noon: 0.9,
  afternoon: 1.6,
  dusk: 1,
  night: 0.8,
};

/** It never rains on a feast: Christmas Eve, Reis, São João and the quermesse of any patron, nor on the green corn of February. */
const FEAST_SKIES: Readonly<Partial<Record<Month, readonly Part[]>>> = {
  12: ['dusk', 'night'],
  1: ['dawn', 'dusk', 'night'],
  2: ['afternoon', 'dusk'],
  6: ['dusk', 'night'],
  7: ['dusk', 'night'],
  8: ['dusk', 'night'],
};

const LOOKS: Readonly<Record<Sky, Omit<Weather, 'sky'>>> = {
  clear: { rain: 0, cloud: 0.1, mist: 0 },
  cloudy: { rain: 0, cloud: 0.7, mist: 0 },
  rain: { rain: 0.5, cloud: 0.85, mist: 0 },
  storm: { rain: 1, cloud: 1, mist: 0 },
  mist: { rain: 0, cloud: 0.3, mist: 1 },
};

/** 0 to 1, always the same for the same three numbers. */
function draw(seed: number, months: number, spell: number): number {
  let n = (Math.imul(seed ^ 0x9e3779b9, 1597334677) ^ Math.imul(months * 8 + spell + 1, 3812015801)) >>> 0;
  n = Math.imul(n ^ (n >>> 15), 2246822519);
  n ^= n >>> 13;
  n = Math.imul(n, 3266489917);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

/** The skies of a month, from dawn to night. */
export function skiesOf(seed: number, months: number): Sky[] {
  const month: Month = monthOf(months);
  const climate = CLIMATE[month];
  const skies = SPELLS.map(({ part }, i): Sky => {
    if (FEAST_SKIES[month]?.includes(part)) return 'clear';
    // The family arrives in the sun; the first rains come in the afternoon.
    if (months === 0 && i < 3) return 'clear';
    const luck = draw(seed, months, i);
    if (part === 'dawn' && luck < climate.mist) return 'mist';
    const wet = Math.min(0.95, climate.rain * RAINS_AT[part]);
    if (luck < wet * climate.storm) return 'storm';
    if (luck < wet) return 'rain';
    return luck < wet + climate.cloud ? 'cloudy' : 'clear';
  });
  const isWet = (sky: Sky): boolean => sky === 'rain' || sky === 'storm';
  // The months of the rains always show some rain, and every month some sun.
  const giveSun = (): void => {
    if (!skies.slice(1, 4).includes('clear')) skies[1] = 'clear';
  };
  giveSun();
  if (climate.rain >= 0.3 && !skies.some(isWet)) {
    skies[FEAST_SKIES[month]?.includes('afternoon') ? 2 : 3] = 'rain';
    giveSun();
  }
  return skies;
}

/** The weather right now. It only depends on the season, and it never harms a crop. */
export function weatherOf(year: Pick<Year, 'seed' | 'months' | 'seconds'>): Weather {
  const skies = skiesOf(year.seed, year.months);
  let index = 0;
  let from = 0;
  while (index < SPELLS.length - 1) {
    const lasts = SPELLS[index]!.lasts * SECONDS_PER_MONTH;
    if (year.seconds < from + lasts) break;
    from += lasts;
    index += 1;
  }
  const sky = skies[index]!;
  const before =
    index > 0
      ? skies[index - 1]!
      : year.months > 0
        ? skiesOf(year.seed, year.months - 1)[SPELLS.length - 1]!
        : sky;
  const t = Math.min(1, Math.max(0, (year.seconds - from) / (WEATHER_BLEND * SECONDS_PER_MONTH)));
  const blend = (key: 'rain' | 'cloud' | 'mist'): number =>
    LOOKS[before][key] + (LOOKS[sky][key] - LOOKS[before][key]) * t;
  return { sky, rain: blend('rain'), cloud: blend('cloud'), mist: blend('mist') };
}
