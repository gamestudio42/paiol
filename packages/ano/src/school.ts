import { monthOf } from './calendar';
import { AGES, ageOf } from './people';
import type { Farm, Month, Person, PieceId, Year } from './types';

/** From which age children go to school; at `AGES.youth` they work beside the grown ones. */
const STARTS = 6;
/** Days of the month in class, and the one when the bell rings for recess. The rest of the month is for the hens and for home. */
const DAYS = { from: 2, recess: 10, to: 18 } as const;
/** The great heat and the feasts are holidays. */
export const HOLIDAYS: readonly Month[] = [12, 1];

export interface SchoolDay {
  readonly school: PieceId;
  readonly part: 'lesson' | 'recess';
}

export function goesToSchool(person: Person, months: number): boolean {
  const age = ageOf(person, months);
  return age !== null && age >= STARTS && age < AGES.youth;
}

/** The first school of the village. Any other is only for show. */
export const schoolIn = (farm: Farm): PieceId | null => (farm.all ?? farm.pieces).find((p) => p.type === 'school')?.id ?? null;

/** What goes on at school now. Null out of hours, in the holidays and without a school. */
export function schoolAt(year: Pick<Year, 'months' | 'days'>, farm: Farm): SchoolDay | null {
  const school = schoolIn(farm);
  if (!school || HOLIDAYS.includes(monthOf(year.months)) || year.days < DAYS.from || year.days >= DAYS.to) return null;
  return { school, part: year.days < DAYS.recess ? 'lesson' : 'recess' };
}
