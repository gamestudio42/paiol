import { monthOf } from './calendar';
import { hasTrade, isSpecialty, type Household } from './families';
import { CRAFTS, HOMEMADE, LEATHER, OVEN, PINCH, VILLAGE, type Recipe } from './numbers';
import { potsOf } from './trader';
import { amountOf, store, type LotDraft } from './store';
import type { Farm, Food, Jar, MadeFood, Placed, Year } from './types';

/** Why a building where food is made stands idle, in the order the player would want to know. */
export type Idle = 'needs-piece' | 'needs-food' | 'off-season' | 'shelf-full';

type Now = Pick<Year, 'months' | 'days' | 'lots' | 'families' | 'goods'>;
type Making = Omit<Now, 'lots' | 'goods'> & { lots: LotDraft[]; goods: Year['goods'] };

/** What came out of the pots in a day, and the jars it filled. */
export interface Batch {
  readonly food: MadeFood;
  readonly jars: readonly Jar[];
}
const IN_JARS: readonly MadeFood[] = ['sweets', 'preserves'];

const pieceCount = (farm: Farm, types: readonly string[]): number => (farm.all ?? farm.pieces).filter((p) => types.includes(p.type)).length;

const spare = (lots: Now['lots'], from: readonly Food[], leaves: number): number =>
  from.reduce((sum, food) => sum + Math.max(0, amountOf(lots, food) - leaves), 0);

/** How much of it the village keeps before calling the shelf full. */
const shelfOf = (now: Pick<Year, 'families' | 'goods'>, type: string, recipe: Recipe): number =>
  recipe.shelf * (isSpecialty(now, type) ? VILLAGE.shelf : 1) * ironOf(now, type);

/** Iron pots and hooks do nothing where water does the work. */
function ironOf(now: Pick<Year, 'families' | 'goods'>, type: string): number {
  return CRAFTS[type]!.alone ? 1 : potsOf(now);
}

const cutsOf = (now: Pick<Year, 'families'>, farm: Farm, food: MadeFood): number =>
  (food === 'sausage' || food === 'jerky') && hasTrade(now, farm, 'butcher') ? LEATHER.cuts : 1;

/** Null when this can be made there today. */
function lacking(now: Now, type: string, recipe: Recipe): Idle | null {
  if (amountOf(now.lots, recipe.makes) >= shelfOf(now, type, recipe)) return 'shelf-full';
  if (recipe.coconuts && now.goods.coconut < recipe.coconuts) return 'needs-food';
  if (recipe.from && spare(now.lots, recipe.from, recipe.leaves) < 0.05) return 'needs-food';
  if (recipe.with && spare(now.lots, recipe.with, 0) < PINCH) return 'needs-food';
  return null;
}

/** What is made there today: the one whose day it is, then the usual, then whatever can be. */
function recipeToday(now: Now, type: string): Recipe | null {
  const craft = CRAFTS[type]!;
  const also = craft.also ?? [];
  const order: Recipe[] = [...also.filter(({ every, on }) => now.days % every === on), craft, ...also];
  return order.find((recipe) => !lacking(now, type, recipe)) ?? null;
}

/** Null when there is work to do there today, or the piece makes no food. */
export function idleReason(now: Now, farm: Farm, type: string): Idle | null {
  const craft = CRAFTS[type];
  if (!craft) return null;
  if (craft.needs && !pieceCount(farm, craft.needs)) return 'needs-piece';
  if (craft.months && !craft.months.includes(monthOf(now.months))) return 'off-season';
  if (craft.days && (now.days < craft.days[0] || now.days >= craft.days[1])) return 'off-season';
  return recipeToday(now, type) ? null : lacking(now, type, craft);
}

/** The buildings that ask for hands today, and whether everyone is wanted there. */
export function craftsAtWork(year: Now, farm: Farm): { piece: Placed; together: boolean }[] {
  return farm.pieces.flatMap((piece) => {
    const craft = CRAFTS[piece.type];
    if (!craft || craft.alone || idleReason(year, farm, piece.type)) return [];
    return [{ piece, together: craft.days !== undefined }];
  });
}

/** Takes up to `wanted` of these foods from the stock, the oldest first. Tells how much of each one. */
function takeFrom(lots: LotDraft[], from: readonly Food[], leaves: number, wanted: number): Map<Food, number> {
  const taken = new Map<Food, number>();
  const left = new Map(from.map((food) => [food, amountOf(lots, food) - leaves]));
  let wants = wanted;
  for (const lot of lots.filter((l) => from.includes(l.food)).sort((a, b) => b.used - a.used)) {
    const take = Math.max(0, Math.min(lot.amount, wants, left.get(lot.food)!));
    if (take <= 0) continue;
    lot.amount -= take;
    wants -= take;
    left.set(lot.food, left.get(lot.food)! - take);
    taken.set(lot.food, (taken.get(lot.food) ?? 0) + take);
  }
  return taken;
}

/** One day of work in one building. Takes from the stock and puts back what was made. */
export function makeFood(now: Making, farm: Farm, type: string): Batch | null {
  const craft = CRAFTS[type];
  if (!craft || idleReason(now, farm, type)) return null;
  const recipe = recipeToday(now, type);
  if (!recipe) return null;
  // Two sties, two pigs.
  const source = craft.days && craft.needs ? pieceCount(farm, craft.needs) : 1;
  const perDay = recipe.perDay * (isSpecialty(now, type) ? VILLAGE.skill : 1) * ironOf(now, type) * cutsOf(now, farm, recipe.makes);
  const taken = recipe.from ? takeFrom(now.lots, recipe.from, recipe.leaves, perDay) : null;
  const used = taken ? [...taken.values()].reduce((sum, amount) => sum + amount, 0) : perDay * source;
  if (used <= 0) return null;
  if (recipe.with) takeFrom(now.lots, recipe.with, 0, PINCH);
  if (recipe.coconuts) now.goods = { ...now.goods, coconut: now.goods.coconut - recipe.coconuts };
  store(now.lots, farm, recipe.makes, used * recipe.gives);
  return { food: recipe.makes, jars: taken && IN_JARS.includes(recipe.makes) ? ([...taken.keys()] as Jar[]) : [] };
}

/** A cheese, a bit of butter, a plate of cocada or something from the oven, now and then, in the houses. */
export function makeAtHome(now: Making, farm: Farm, homes: readonly Household[]): Batch[] {
  const batches: Batch[] = [];
  const done = (food: MadeFood, amount: number): void => {
    store(now.lots, farm, food, amount);
    batches.push({ food, jars: [] });
  };
  for (const food of ['cheese', 'butter'] as const) {
    const { days, milk, leaves, gives, most } = HOMEMADE[food];
    if (!(days as readonly number[]).includes(now.days)) continue;
    for (const home of homes) {
      if (!home.farm.pieces.some((p) => p.type === 'pasture') || amountOf(now.lots, food) >= most) continue;
      const used = takeFrom(now.lots, ['milk'], leaves, milk).get('milk') ?? 0;
      if (used > 0.2) done(food, used * gives);
    }
  }
  for (const { makes, days, with: also } of OVEN.bakes) {
    if (!days.includes(now.days)) continue;
    for (const home of homes) {
      if (!home.farm.pieces.some((p) => p.type === 'oven') || amountOf(now.lots, makes) >= OVEN.most) continue;
      if (also && spare(now.lots, also, 0) < PINCH) continue;
      const used = takeFrom(now.lots, ['flour'], OVEN.leaves, OVEN.flour).get('flour') ?? 0;
      if (used <= 0.2) continue;
      if (also) takeFrom(now.lots, also, 0, PINCH);
      done(makes, used * OVEN.gives);
    }
  }
  const { days, coconuts, gives, most } = HOMEMADE.cocada;
  const kitchen = farm.pieces.some((p) => p.type === 'house');
  if (kitchen && (days as readonly number[]).includes(now.days) && now.goods.coconut >= coconuts && amountOf(now.lots, 'cocada') < most) {
    now.goods = { ...now.goods, coconut: now.goods.coconut - coconuts };
    done('cocada', gives);
  }
  return batches;
}

/** How stocked a building looks: what it has made and is still on the shelf, 0 to 1. */
export function craftLook(year: Year, farm: Farm, type: string): number {
  const craft = CRAFTS[type];
  if (!craft) return 0;
  // Half a shelf already looks plentiful.
  const kept = amountOf(year.lots, craft.makes) / (shelfOf(year, type, craft) * 0.5);
  const busy = idleReason(year, farm, type) === null ? 0.5 : 0;
  return Math.min(1, Math.max(kept, busy));
}

/** What goes on the tray of the woman who sells in the largo. */
const TRAY: readonly Food[] = ['bread', 'cake', 'pie', 'cocada', 'rice-pudding'];
/** The family that sweetens the village also takes a tray to the largo and to the feasts, when there is something to put on it. */
export const trayOf = (year: Pick<Year, 'families' | 'lots'>): string | null =>
  (spare(year.lots, TRAY, 0) >= 1 && year.families.find((f) => f.house !== null && f.trade === 'sweets')?.name) || null;
/** Something baked is in the house, for the tables of the store. */
export const hasBaked = (year: Pick<Year, 'lots'>): boolean => spare(year.lots, ['bread', 'cake', 'pie'], 0) >= 0.5;
