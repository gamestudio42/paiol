import { lightAt, monthOf } from './calendar';
import type { Batch } from './crafts';
import type { Household } from './families';
import { FISHING } from './numbers';
import { headOf, isMan, membersOf, type Member } from './people';
import { amountOf, store, type LotDraft } from './store';
import type { Farm, Year } from './types';
import { skiesOf, weatherOf } from './weather';

/** The weeks before Easter, when the old custom is fish instead of meat. */
export const isLent = (year: Pick<Year, 'months'>): boolean => FISHING.lent.includes(monthOf(year.months));

/** Who sits on the bank with a rod: which of the homes, the old one and the children. */
export interface AtBank { readonly home: number; readonly elder: Member; readonly children: readonly Member[] }

/** Someone who has a house with children and time: the grandfather, or the grandmother, or whoever leads the house. */
const elderOf = (people: readonly Member[]): Member | null =>
  people.find((m) => m.who === 'grandmother' && isMan(m.person)) ?? people.find((m) => m.who === 'grandmother') ?? headOf(people);
const hasGrandfather = ({ family }: Household, months: number): boolean => membersOf(family, months).some((m) => m.who === 'grandmother' && isMan(m.person));

/** The houses whose turn it is this month. */
function turnOf(year: Pick<Year, 'months'>, homes: readonly Household[]): AtBank[] {
  const all = homes.map((home, i) => ({ i, first: hasGrandfather(home, year.months), able: membersOf(home.family, year.months).some((m) => m.who === 'child') })).filter((h) => h.able || h.first);
  // One of them with a grandfather, whenever the village has any. The others take turns.
  const groups = [all.filter((h) => h.first), all.filter((h) => !h.first)].filter((g) => g.length);
  const picked = Array.from({ length: FISHING.houses }, (_, k) => { const group = groups[k % Math.max(1, groups.length)]; return group?.[(year.months + Math.floor(k / groups.length)) % group.length]?.i; });
  return [...new Set(picked)].flatMap((home): AtBank[] => {
    if (home === undefined) return [];
    const people = membersOf(homes[home]!.family, year.months);
    const elder = elderOf(people);
    return elder ? [{ home, elder, children: people.filter((m) => m.who === 'child' && m !== elder).slice(0, FISHING.children) }] : [];
  });
}

/** At the end of the month, from late in the day until supper, some houses go fishing. Nobody goes in the rain or during a feast. */
export function fishingAt(year: Year, homes: readonly Household[]): AtBank[] {
  const { light, through } = lightAt(year.seconds);
  const late = light === 'day' ? year.days >= FISHING.from : light === 'dusk' && through < FISHING.until;
  return late && !year.feast && weatherOf(year).rain <= FISHING.rain ? turnOf(year, homes) : [];
}

/** Some part of the late day is dry, so they will go, or already went. */
const willBeDry = ({ seed, months }: Pick<Year, 'seed' | 'months'>): boolean => skiesOf(seed, months).slice(3, 5).some((sky) => sky !== 'rain' && sky !== 'storm');

type Making = Omit<Year, 'lots'> & { lots: LotDraft[] };

/** What the river gives today, already fried. In Lent there is some every day. */
export function fishDay(year: Making, farm: Farm, homes: readonly Household[]): Batch[] {
  if (!farm.pieces.some((p) => p.type === 'house')) return [];
  const goes = year.days >= FISHING.from && willBeDry(year);
  const rods = (goes ? turnOf(year, homes) : []).reduce((sum, { children }) => sum + 1 + children.length, 0);
  const wanted = homes.reduce((sum, { family }) => sum + membersOf(family, year.months).length, 0) * FISHING.bite;
  const amount = Math.min(Math.max(rods * FISHING.perRod, isLent(year) ? wanted : 0), wanted * FISHING.ahead - amountOf(year.lots, 'fish'));
  if (amount <= 0) return [];
  store(year.lots, farm, 'fish', amount);
  return [{ food: 'fish', jars: [] }];
}
