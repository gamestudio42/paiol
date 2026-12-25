import { craftLook, feastMonth, hasGood, monthOf, paiolLook, raisedOf, standingOf, treeLook } from '@paiol/ano';
import type { Farm, Year } from '@paiol/ano';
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
  /** A lamp by the door. */
  lamp: boolean;
  /** Parts of the church that are ready, 0 to 6. */
  raised: number;
  /** Month of the year, 1 to 12; null shows every plant at its best. */
  month: number | null;
}
export const AT_ITS_BEST: Stores = { fill: 0.68, old: 0, tree: 'fruit', blooms: false, curtains: false, lamp: false, raised: 6, month: null };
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

/** In few steps, so a shape is only rebuilt when it can be told from the last one. */
export function storesOf(year: Year, farm: Farm): StoresOf {
  const month = monthOf(year.months);
  const festive = month === 12 || month === 1 || month === 6 || month === feastMonth(year, farm);
  const homes = new Map(farm.pieces.map((p) => [p.id, p.home]));
  return (id, type) => {
    if (type === 'paiol') {
      const look = paiolLook(year, farm, id);
      // The first ears already show.
      return { ...AT_ITS_BEST, fill: look && look.amount > 1 ? Math.max(0.1, step(look.fill, 10)) : 0, old: look ? step(look.old, 4) : 0 };
    }
    if (isFoodPiece(type)) return { ...AT_ITS_BEST, fill: craftLook(year, farm, type) };
    // Everything is out for the feasts of the month: Christmas and Reis, São João, the patron.
    if (isFeastPiece(type)) return { ...AT_ITS_BEST, fill: festive ? 1 : ORDINARY[type] ?? 0.25, raised: raisedOf(year) };
    if (hasWindows(type)) return { ...AT_ITS_BEST, blooms: standingOf(year, homes.get(id) ?? null) !== 'new', curtains: hasGood(year, 'cloth', homes.get(id) ?? null), lamp: hasGood(year, 'lamp', homes.get(id) ?? null) };
    return { ...AT_ITS_BEST, month, tree: treeLook(type, month) ?? 'fruit' };
  };
}
