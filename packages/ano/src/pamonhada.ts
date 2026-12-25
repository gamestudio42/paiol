import { monthOf } from './calendar';
import { yieldOf } from './field';
import { CROPS, PAMONHADA } from './numbers';
import type { Farm, Field, PieceId, Year } from './types';

export interface Pamonhada {
  /** Whose corn it is, and the house that everyone goes to. */
  readonly house: PieceId;
  readonly field: PieceId;
}

type Now = Pick<Year, 'months' | 'days' | 'fields'>;

/** Green corn on the first day of it, so the ears that ripen meanwhile change nothing. */
function isGreen(field: Field | undefined, days: number): boolean {
  if (field?.stage !== 'growing' || field.crop !== 'corn') return false;
  const since = Math.max(0, days - PAMONHADA.days[0]);
  return field.growth - since / CROPS.corn.growsFor >= PAMONHADA.green - 1e-9;
}

/**
 * The one time in the year when the neighbours get together to husk and grate green corn. It goes on from these
 * days of February into the evening, when everyone eats. Null at any other time, and when no corn is green.
 */
export function pamonhadaAt(year: Now, farm: Farm): Pamonhada | null {
  if (monthOf(year.months) !== PAMONHADA.month || year.days < PAMONHADA.days[0]) return null;
  const all = farm.all ?? farm.pieces;
  const houses = all.filter((p) => p.type === 'house');
  const fields = all.filter((p) => p.type === 'field' && isGreen(year.fields[p.id], year.days));
  if (!houses.length || !fields.length) return null;
  // Another house each year, among the ones with corn.
  const field = fields[Math.floor(year.months / 12) % fields.length]!;
  const house = houses.find((h) => h.id === field.home) ?? houses[0]!;
  return { house: house.id, field: field.id };
}

/** Portions of corn that this many people pick and grate in a day. The field keeps nearly all of it for the paiol. */
export const greenEars = (field: Field, hands: number): number => Math.min(hands * PAMONHADA.hand, yieldOf(field) * PAMONHADA.share);
