import { altarOf, parishOf, raise } from './church';
import type { Household } from './families';
import { DIAMOND, STREAM } from './numbers';
import { isMan, membersOf, type Member } from './people';
import { schoolAt } from './school';
import type { Farm, GemChoice, Gems, Person, Year } from './types';
import { weatherOf } from './weather';

export const NO_GEMS: Gems = { kept: 0, given: 0, fresh: false, last: null };

/** Who is at the stream: which of the homes, and which of its people. */
export interface AtStream { readonly home: number; readonly washes: Member; readonly plays: Member | null }

/** The clothes go to the stream on these days, by turns, and a child of the house goes along to play. Empty in the rain. */
export function washingAt(year: Year, homes: readonly Household[]): AtStream[] {
  if (!homes.length || !STREAM.washing.some(([from, to]) => year.days >= from && year.days < to) || weatherOf(year).rain > STREAM.rain) return [];
  const second = year.days >= STREAM.washing[1][0] ? 1 : 0;
  const school = schoolAt(year, homes[0]!.farm) !== null;
  const count = Math.min(STREAM.houses, homes.length);
  return Array.from({ length: count }, (_, i) => ((year.months * 2 + second) * count + i) % homes.length).flatMap((home): AtStream[] => {
    const people = membersOf(homes[home]!.family, year.months);
    const women = people.filter((m) => (m.who === 'mother' || m.who === 'grandmother') && !isMan(m.person));
    const washes = women[(year.months + second) % Math.max(1, women.length)];
    if (!washes) return [];
    const plays = school ? undefined : people.find((m) => m.who === 'child');
    return [{ home, washes, plays: plays ?? null }];
  });
}

/** The same land always has the same luck. 0 to 1. */
function luckOf({ seed, months }: Pick<Year, 'seed' | 'months'>): number {
  let n = (Math.imul(seed + 7919, 1597334677) ^ Math.imul(months + 104729, 3812015801)) >>> 0;
  n = Math.imul(n ^ (n >>> 15), 2246822519);
  n ^= n >>> 13;
  n = Math.imul(n, 3266489917);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

/** Whoever finds a diamond today among those at the stream; almost always nobody. */
export function findAt(year: Year, homes: readonly Household[]): { readonly family: string; readonly person: Person } | null {
  const { last, fresh } = year.gems;
  if (fresh || year.days !== DIAMOND.day || year.months < DIAMOND.from || (last !== null && year.months - last < DIAMOND.gap)) return null;
  const luck = luckOf(year);
  if (luck >= DIAMOND.chance) return null;
  const there = washingAt(year, homes);
  const lucky = there[year.months % Math.max(1, there.length)];
  if (!lucky) return null;
  const { person } = luck * 2 < DIAMOND.chance && lucky.plays ? lucky.plays : lucky.washes;
  return { family: homes[lucky.home]!.family.name, person };
}

/** A saint to give it to: in a church, in the chapel of the largo or in the one of the yard. */
export const hasSaint = (year: Year, farm: Farm): boolean =>
  altarOf(year, farm) !== null || parishOf(farm) !== null || farm.pieces.some((p) => p.type === 'chapel');

/** Null without a diamond. */
export function settleGem(year: Year, choice: GemChoice): Year | null {
  const { gems } = year;
  if (gems.kept < 1) return null;
  if (choice === 'keep') return { ...year, gems: { ...gems, fresh: false } };
  const left = { ...gems, kept: gems.kept - 1, fresh: false };
  if (choice === 'sell') return { ...year, gems: left, goods: { ...year.goods, coins: year.goods.coins + DIAMOND.coins } };
  // The saint helps to raise the house of the saint.
  return { ...year, gems: { ...left, given: gems.given + 1 }, church: raise(year.church, DIAMOND.church).church };
}
