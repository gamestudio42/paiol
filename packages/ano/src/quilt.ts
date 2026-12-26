import { CHURCH_PARTS, raisedOf } from './church';
import { QUILT } from './numbers';
import { schoolIn } from './school';
import type { Deed, Family, Farm, Mutable, Patch, Year, YearEvent } from './types';
import { tableLevel } from './wishes';

type Done = (year: Year, farm: Farm) => boolean;
const made = (food: Year['made'][number]): Done => (year) => year.made.includes(food);
const stands = (farm: Farm, type: string): boolean => (farm.all ?? farm.pieces).some((p) => p.type === type);
const settled = (year: Year): Year['families'] => year.families.filter((f) => f.since !== null);
const everyone = (year: Year): (Family & { since: number })[] => [{ ...year.family, since: 0 }, ...settled(year).map((f) => ({ ...f, since: f.since! }))];

/**
 * Every deed that becomes a patch, in its place on the quilt: five to a row. Each one is read from how things are,
 * so a village from before the quilt gets the patches of what it can still show.
 */
const DEEDS: readonly (readonly [Deed, Done])[] = [
  ['harvest', (year) => Object.values(year.fields).some((f) => f.before !== null || (f.grew !== null && !f.crop))],
  ['bread', made('bread')],
  ['fish', made('fish')],
  ['neighbour', (year) => settled(year).length > 0],
  // The neighbours hear of the place on that night.
  ['sao-joao', (year) => year.feast === 'sao-joao' || year.neighbours],
  ['shoes', (year) => year.shoes.shod.length > 0],
  ['cheese', made('cheese')],
  ['wedding', (year) => year.feast === 'wedding' || everyone(year).some((f) => f.people.some((p) => p.wed !== undefined && p.wed <= year.months))],
  ['full-paiol', (year) => year.full.length > 0 || year.granted.includes('full-paiol')],
  ['coffee', made('coffee')],
  ['folia', (year) => year.feast === 'folia'],
  ['school', (year, farm) => schoolIn(farm) !== null],
  // In the middle: a bit of every other cloth.
  ['whole', (year) => QUILT_DEEDS.every((deed) => deed === 'whole' || deed === 'secret' || has(year, deed))],
  ['church', (year) => raisedOf(year) >= CHURCH_PARTS.length],
  ['sweets', made('sweets')],
  ['pamonha', made('pamonha')],
  ['trade', ({ goods, trader, store }) => goods.iron + goods.cloth + goods.lamp + goods.salt > 0 || !!trader?.sold.length || !!store?.sold.length],
  ['baby', (year) => everyone(year).some((f) => f.people.some((p) => p.born !== undefined && p.born > f.since && p.born <= year.months && !p.from))],
  ['plenty', (year) => year.plentyMonths > 0 || year.granted.includes('plentiful-table') || tableLevel(year.lastMeals) === 'plenty'],
  ['store', (year) => year.store !== null],
  // Found by luck, and nobody is told how.
  ['secret', ({ gems }) => gems.last !== null || gems.kept + gems.given > 0],
  ['five', (year) => settled(year).length >= QUILT.families],
  ['quermesse', (year) => year.feast === 'quermesse' || year.church.gave !== null],
  ['atelier', (_, farm) => stands(farm, 'atelier')],
  ['thriving', (year) => year.standing === 'thriving' || year.families.some((f) => f.standing === 'thriving')],
];

export const QUILT_DEEDS: readonly Deed[] = DEEDS.map(([deed]) => deed);

const has = (year: Pick<Year, 'quilt'>, deed: Deed): boolean => !!year.quilt?.some((p) => p.deed === deed);

const due = (year: Year, farm: Farm): Deed[] => DEEDS.flatMap(([deed, done]) => (!has(year, deed) && done(year, farm) ? [deed] : []));

/** Something was done that is not on the quilt yet, or nobody ever looked at this village. */
export const toSew = (year: Year, farm: Farm): boolean => year.quilt === null || due(year, farm).length > 0;

/** A patch for each deed, once and for good. */
export function sew(year: Mutable<Year>, farm: Farm, events: YearEvent[]): void {
  const at = year.quilt === null ? null : year.months;
  year.quilt ??= [];
  // The last patch of all may be due as soon as the others are there.
  for (let deeds = due(year, farm); deeds.length; deeds = due(year, farm)) {
    year.quilt = [...year.quilt, ...deeds.map((deed): Patch => ({ deed, at, fresh: true }))];
    for (const deed of deeds) events.push({ kind: 'patch', deed });
  }
}

/** The player saw the new patches. */
export const admire = (year: Year): Year => (year.quilt?.some((p) => p.fresh) ? { ...year, quilt: year.quilt.map(({ deed, at }) => ({ deed, at })) } : year);
