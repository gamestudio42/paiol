import { DAYLIGHT, lightAt, monthOf } from './calendar';
import { LIGHT, MASS_AT_CHAPEL, SECONDS_PER_MONTH } from './numbers';
import { altarOf, feastMonth, roofedChurch } from './church';
import type { Farm, Feast, Year } from './types';

/** These only see a visiting priest. */
const CHAPELS = ['chapel', 'village-chapel'] as const;

const has = (farm: Farm, type: string): boolean => farm.pieces.some((p) => p.type === type);

/** Seconds of the month when a feast may start or end, besides the turn of the month. */
const TURNS: readonly number[] = [
  DAYLIGHT.from / 2,
  DAYLIGHT.from,
  DAYLIGHT.to,
  DAYLIGHT.to + (LIGHT.dusk * SECONDS_PER_MONTH) / 2,
  DAYLIGHT.to + LIGHT.dusk * SECONDS_PER_MONTH,
];

export function nextTurn(seconds: number, slack: number): number {
  return TURNS.find((turn) => turn > seconds + slack) ?? Infinity;
}

/**
 * The feast going on now. The folia sings from Christmas Eve through the night and into the
 * dawn of January, and the flag rests at the Reis supper. All of it happens outside daylight,
 * so no work stops. The quermesse takes the evening of the patron's month and leaves the other feasts
 * of that month their part of it.
 */
export function feastAt(year: Pick<Year, 'months' | 'seconds' | 'church'> & Partial<Pick<Year, 'wedding'>>, farm: Farm): Feast | null {
  const { light, through } = lightAt(year.seconds);
  if (light === 'day') return null;
  const month = monthOf(year.months);
  const late = through >= 0.5 - 1e-6;
  const evening = light === 'dusk' || light === 'night';
  const church = roofedChurch(year, farm) !== null;
  const chapel = CHAPELS.some((type) => has(farm, type));

  if (evening && year.wedding?.at === year.months && altarOf(year, farm)) return 'wedding';

  const patronal = feastMonth(year, farm) === month;

  if (month === 12 && evening) {
    if (patronal && light === 'dusk') return 'quermesse';
    if (light === 'dusk' && !late) return church || chapel ? 'mass' : null;
    return 'folia';
  }
  // The first game month is October, so a January always comes after a folia.
  if (month === 1 && light === 'dawn') return 'folia';
  if (month === 1 && light === 'dusk') return 'reis';
  if (month === 6 && evening) return patronal && light === 'dusk' ? 'quermesse' : 'sao-joao';
  if (patronal && evening) return 'quermesse';
  // With a church, the bells call as soon as the sun is up: the way there may be long.
  if ((month !== 12 || patronal) && light === 'dawn' && (late || church)) {
    if (church || (chapel && MASS_AT_CHAPEL.includes(month))) return 'mass';
  }
  return null;
}
