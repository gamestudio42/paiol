import { monthOf } from './calendar';
import { feastMonth } from './church';
import type { Batch } from './crafts';
import type { Household } from './families';
import { PINCH, RICE } from './numbers';
import { amountOf, store, takeOut, type LotDraft } from './store';
import type { Farm, MadeFood, Month, PieceId, Year } from './types';

type Making = Omit<Year, 'lots'> & { lots: LotDraft[] };

const grewRice = (year: Year, farm: Farm): boolean =>
  farm.pieces.some(({ id }) => { const f = year.fields[id]; return f !== undefined && (f.crop === 'rice' || f.grew === 'rice' || f.before === 'rice'); });

/**
 * The house where rice dries in the yard and is pounded these days; `house` is null for the first family's. Another one
 * each month, among those that planted it. Null at any other time, and with no rice in its husk.
 */
export function poundingAt(year: Year, homes: readonly Household[]): { readonly house: PieceId | null } | null {
  const [from, to] = RICE.days;
  if (year.days < from || year.days >= to || !homes.length || amountOf(year.lots, 'rice') < 0.5) return null;
  const growers = homes.filter((h) => grewRice(year, h.farm));
  const yards = growers.length ? growers : homes.slice(0, 1);
  return { house: yards[year.months % yards.length]!.neighbour?.house ?? null };
}

/** Months with a supper or a dance in the evening. */
const FESTIVE: readonly Month[] = [12, 1, 6];
const isFestive = (year: Year, farm: Farm): boolean =>
  FESTIVE.includes(monthOf(year.months)) || feastMonth(year, farm) === monthOf(year.months) || year.wedding?.at === year.months;

/** A day of the pestle, and the rice pudding of the feasts. Nobody leaves the field for it. */
export function riceDay(year: Making, farm: Farm, homes: readonly Household[]): Batch[] {
  const batches: Batch[] = [];
  const done = (food: MadeFood, amount: number): void => {
    store(year.lots, farm, food, amount);
    batches.push({ food, jars: [] });
  };
  if (poundingAt(year, homes)) {
    const amount = Math.min(RICE.perDay, amountOf(year.lots, 'rice'), RICE.most - amountOf(year.lots, 'white-rice'));
    if (amount > 0) {
      takeOut(year.lots, 'rice', amount);
      done('white-rice', amount);
    }
  }
  const { day, rice, gives, most } = RICE.pudding;
  if (year.days === day && isFestive(year, farm) && amountOf(year.lots, 'milk') >= PINCH) {
    const amount = Math.min(rice * homes.length, most / gives, amountOf(year.lots, 'white-rice'));
    if (amount >= 0.5) {
      takeOut(year.lots, 'white-rice', amount);
      takeOut(year.lots, 'milk', PINCH);
      done('rice-pudding', amount * gives);
    }
  }
  return batches;
}
