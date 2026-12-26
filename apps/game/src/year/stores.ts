import { craftLook, feastMonth, hasBaked, hasGood, householdsOf, monthOf, paiolLook, plantsOf, raisedOf, standingOf, stockOf, treeLook } from '@paiol/ano';
import type { Farm, GardenPlant, Jar, Year } from '@paiol/ano';
import { FOOD_PIECES } from '@paiol/pecas-comida';
import type { FoodPieceType } from '@paiol/pecas-comida';
import { FEAST_PIECES } from '@paiol/pecas-festa';
import type { FeastPieceType } from '@paiol/pecas-festa';
import { NEW_LINES } from '@paiol/pecas-novas';
import type { NewLineType } from '@paiol/pecas-novas';
import type { PieceId, PieceType } from '@paiol/sim';

/** What the time of year changes in the look of a piece. Without it, a piece shows at its best. */
export interface Stores {
  fill: number;
  old: number;
  tree: 'leaves' | 'flowers' | 'fruit';
  /** Flowers on the window sills, once the family is settled. */
  blooms: boolean;
  /** Curtains, from the cloth of the muleteer. */
  curtains: boolean;
  /** Jars, a cheese or some butter on the kitchen window, now and then. */
  treats: readonly Treat[];
  /** What is on the plates inside, besides the usual. */
  dishes: readonly Dish[];
  /** A lamp by the door. */
  lamp: boolean;
  /** Parts of the church that are ready, 0 to 6. */
  raised: number;
  /** Month of the year, 1 to 12; null shows every plant at its best. */
  month: number | null;
  /** What grows in a garden; null is a bit of everything. */
  beds: readonly GardenPlant[] | null;
}
export const AT_ITS_BEST: Stores = { fill: 0.68, old: 0, tree: 'fruit', blooms: false, curtains: false, lamp: false, treats: [], dishes: [], raised: 6, month: null, beds: null };
/** What may stand on a window sill. */
export type Treat = Jar | 'cheese' | 'butter';
export type Dish = 'rice-and-beans' | 'rice-pudding' | 'fish';
export type StoresOf = (id: PieceId, type: PieceType) => Stores;

export const isNewLine = (type: string): type is NewLineType => Object.hasOwn(NEW_LINES, type);
/** A path to walk on, which stands in nobody's way. */
export const isPath = (type: string): boolean => isNewLine(type) && NEW_LINES[type].kind === 'path';

export const isFeastPiece = (type: string): type is FeastPieceType => type in FEAST_PIECES;
export const isFoodPiece = (type: string): type is FoodPieceType => type in FOOD_PIECES;

export const hasWindows = (type: string): boolean => type === 'house' || type === 'room' || type === 'outdoor-kitchen';

/** How much of a piece of the feast shows the rest of the year. */
const ORDINARY: Partial<Record<FeastPieceType, number>> = { church: 0, 'village-chapel': 0, 'feast-bonfire': 0.5 };

const step = (v: number, steps: number): number => Math.round(v * steps) / steps;

/** What a house shows on the sill of the kitchen this month: often nothing, sometimes what it keeps in jars, and a cheese where there is a cow. */
function treatsOf(year: Year, farm: Farm, id: PieceId): readonly Treat[] {
  const chance = (Number(id.slice(1)) * 7 + year.months * 5) % 6;
  const { cheese = 0, butter = 0, sweets = 0, preserves = 0 } = stockOf(year);
  const jars = sweets + preserves >= 1 ? year.jars : [];
  const from = year.months + Number(id.slice(1));
  const some = jars.length && chance % 2 === 0 ? [...new Set([0, 1, 2].map((i) => jars[(from + i) % jars.length]!))] : [];
  const cow = chance > 1 && householdsOf(year, farm).some((home) => home.farm.pieces.some((p) => p.id === id) && home.farm.pieces.some((p) => p.type === 'pasture'));
  return [...some, ...(cow && cheese >= 0.5 && chance !== 3 ? ['cheese' as const] : []), ...(cow && butter >= 0.5 && chance !== 4 ? ['butter' as const] : [])];
}

/** In few steps, so a shape is only rebuilt when it can be told from the last one. */
export function storesOf(year: Year, farm: Farm): StoresOf {
  const month = monthOf(year.months);
  const festive = month === 12 || month === 1 || month === 6 || month === feastMonth(year, farm);
  const { 'white-rice': rice = 0, beans = 0, 'rice-pudding': pudding = 0 } = stockOf(year);
  // Fish goes straight from the river to the plate: it is there from the first day someone fried it this month.
  const dishes: Dish[] = [...(rice >= 0.5 && beans >= 0.5 ? ['rice-and-beans' as const] : []), ...(pudding >= 0.5 ? ['rice-pudding' as const] : []), ...(year.meals.kinds.includes('fish') ? ['fish' as const] : [])];
  const homes = new Map(farm.pieces.map((p) => [p.id, p.home]));
  return (id, type) => {
    if (type === 'paiol') {
      const look = paiolLook(year, farm, id);
      // The first ears already show.
      return { ...AT_ITS_BEST, fill: look && look.amount > 1 ? Math.max(0.1, step(look.fill, 10)) : 0, old: look ? step(look.old, 4) : 0 };
    }
    if (type === 'garden') return { ...AT_ITS_BEST, beds: plantsOf(year, id) };
    if (isFoodPiece(type)) return { ...AT_ITS_BEST, fill: craftLook(year, farm, type) };
    // Bread or cake on the tables, when there is some.
    if (type === 'store') return { ...AT_ITS_BEST, fill: hasBaked(year) ? 1 : 0 };
    // Everything is out for the feasts of the month: Christmas and Reis, São João, the patron.
    if (isFeastPiece(type)) return { ...AT_ITS_BEST, fill: festive ? 1 : ORDINARY[type] ?? 0.25, raised: raisedOf(year) };
    if (hasWindows(type)) return { ...AT_ITS_BEST, blooms: standingOf(year, homes.get(id) ?? null) !== 'new', curtains: hasGood(year, 'cloth', homes.get(id) ?? null), lamp: hasGood(year, 'lamp', homes.get(id) ?? null), treats: type === 'house' ? treatsOf(year, farm, id) : [], dishes };
    return { ...AT_ITS_BEST, month, tree: treeLook(type, month) ?? 'fruit' };
  };
}
