import { monthOf } from './calendar';
import { hasTrade, isSpecialty } from './families';
import { CRAFTS, LEATHER, VILLAGE } from './numbers';
import { potsOf } from './trader';
import { amountOf, store, type LotDraft } from './store';
import type { Farm, Food, MadeFood, Placed, Year } from './types';

/** Why a building where food is made stands idle, in the order the player would want to know. */
export type Idle = 'needs-piece' | 'needs-food' | 'off-season' | 'shelf-full';

type Now = Pick<Year, 'months' | 'days' | 'lots' | 'families' | 'goods'>;

const pieceCount = (farm: Farm, types: readonly string[]): number => (farm.all ?? farm.pieces).filter((p) => types.includes(p.type)).length;

const spare = (lots: Now['lots'], from: readonly Food[], leaves: number): number =>
  from.reduce((sum, food) => sum + Math.max(0, amountOf(lots, food) - leaves), 0);

/** How much of it the village keeps before calling the shelf full. */
const shelfOf = (now: Pick<Year, 'families' | 'goods'>, type: string): number =>
  CRAFTS[type]!.shelf * (isSpecialty(now, type) ? VILLAGE.shelf : 1) * ironOf(now, type);

/** Iron pots and hooks do nothing where water does the work. */
function ironOf(now: Pick<Year, 'families' | 'goods'>, type: string): number {
  return CRAFTS[type]!.alone ? 1 : potsOf(now);
}

const cutsOf = (now: Pick<Year, 'families'>, farm: Farm, food: MadeFood): number =>
  (food === 'sausage' || food === 'jerky') && hasTrade(now, farm, 'butcher') ? LEATHER.cuts : 1;

/** Null when there is work to do there today, or the piece makes no food. */
export function idleReason(now: Now, farm: Farm, type: string): Idle | null {
  const craft = CRAFTS[type];
  if (!craft) return null;
  if (craft.needs && !pieceCount(farm, craft.needs)) return 'needs-piece';
  if (craft.months && !craft.months.includes(monthOf(now.months))) return 'off-season';
  if (craft.days && (now.days < craft.days[0] || now.days >= craft.days[1])) return 'off-season';
  if (amountOf(now.lots, craft.makes) >= shelfOf(now, type)) return 'shelf-full';
  if (craft.from && spare(now.lots, craft.from, craft.leaves) < 0.05) return 'needs-food';
  return null;
}

/** The buildings that ask for hands today, and whether everyone is wanted there. */
export function craftsAtWork(year: Now, farm: Farm): { piece: Placed; together: boolean }[] {
  return farm.pieces.flatMap((piece) => {
    const craft = CRAFTS[piece.type];
    if (!craft || craft.alone || idleReason(year, farm, piece.type)) return [];
    return [{ piece, together: craft.days !== undefined }];
  });
}

/** One day of work in one building. Takes from the stock and puts back what was made. */
export function makeFood(now: Omit<Now, 'lots'> & { lots: LotDraft[] }, farm: Farm, type: string): MadeFood | null {
  const craft = CRAFTS[type];
  if (!craft || idleReason(now, farm, type)) return null;
  // Two sties, two pigs.
  const source = craft.days && craft.needs ? pieceCount(farm, craft.needs) : 1;
  const perDay = craft.perDay * (isSpecialty(now, type) ? VILLAGE.skill : 1) * ironOf(now, type) * cutsOf(now, farm, craft.makes);
  let used = perDay * source;
  if (craft.from) {
    used = 0;
    const usable = now.lots
      .filter((lot) => craft.from!.includes(lot.food))
      .sort((a, b) => b.used - a.used);
    const left = new Map(craft.from.map((food) => [food, amountOf(now.lots, food) - craft.leaves]));
    for (const lot of usable) {
      const take = Math.max(0, Math.min(lot.amount, perDay - used, left.get(lot.food)!));
      lot.amount -= take;
      used += take;
      left.set(lot.food, left.get(lot.food)! - take);
    }
  }
  if (used <= 0) return null;
  store(now.lots, farm, craft.makes, used * craft.gives);
  return craft.makes;
}

/** How stocked a building looks: what it has made and is still on the shelf, 0 to 1. */
export function craftLook(year: Year, farm: Farm, type: string): number {
  const craft = CRAFTS[type];
  if (!craft) return 0;
  // Half a shelf already looks plentiful.
  const kept = amountOf(year.lots, craft.makes) / (shelfOf(year, type) * 0.5);
  const busy = idleReason(year, farm, type) === null ? 0.5 : 0;
  return Math.min(1, Math.max(kept, busy));
}
