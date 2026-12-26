import { isOpen, needsOf, nextUnlocks, UNLOCKS } from '@paiol/ano';
import type { Farm, Gathered, Progress, Trade, Year } from '@paiol/ano';
import type { PieceType } from '@paiol/sim';
import { NAMES } from '../build/words';

/** What closed pieces ask for, in words. */
const FOOD_WORDS: Partial<Record<Gathered, string>> = { fruit: 'frutas', eggs: 'ovos', milk: 'leite', greens: 'verdura', corn: 'milho', cane: 'cana', flour: 'farinha' };
/** What is counted one by one takes no "de". */
const COUNTED: readonly Gathered[] = ['fruit', 'eggs'];
const MASTERS: Partial<Record<Trade, string>> = { carpenter: 'carpinteiro', potter: 'oleiro', shopkeeper: 'vendeiro', blacksmith: 'ferreiro', butcher: 'açougueiro', tanner: 'curtidor', shoemaker: 'sapateiro' };

const foodName = (food: Gathered): string => `${COUNTED.includes(food) ? '' : 'de '}${FOOD_WORDS[food] ?? food}`;
const pieceName = (type: string): string => NAMES[type as PieceType].toLowerCase();
const isDone = ({ now, of }: Progress): boolean => now >= of - 1e-6;

/** For under the picture: the first thing that is missing. */
function shortOf(step: Progress): string {
  const { need, now, of } = step;
  if ('piece' in need) return `falta ${pieceName(need.piece)}`;
  if ('trade' in need) return `falta ${MASTERS[need.trade] ?? 'quem saiba'}`;
  if ('homes' in need) return `${now} de ${of} famílias`;
  return `${Math.floor(now)} de ${of} ${foodName(need.food)}`;
}
/** For the whole sentence: what it takes and how much there is. */
function longOf(step: Progress): string {
  const { need, now, of } = step;
  if ('trade' in need) return `um ${MASTERS[need.trade] ?? 'mestre'} morando na vila`;
  const done = isDone(step);
  if ('piece' in need) return `${pieceName(need.piece)}${done ? ' (já tem)' : ''}`;
  const what = 'homes' in need ? `${of} famílias na vila` : `${of} ${foodName(need.food)}`;
  return `${what} (${done ? 'pronto' : Math.floor(now) ? `já tem ${Math.floor(now)}` : 'ainda nada'})`;
}

export interface Closed {
  readonly short: string;
  readonly line: string;
  /** The piece that is missing, to go on from there. */
  readonly first: PieceType | null;
}
/** Why each closed piece is closed. */
export function closedNow(year: Year, farm: Farm): ReadonlyMap<string, Closed> {
  return new Map(Object.keys(UNLOCKS).filter((type) => !isOpen(year, type)).map((type) => [type, closedOf(year, farm, type)]));
}
function closedOf(year: Year, farm: Farm, type: string): Closed {
  const steps = needsOf(year, farm, type);
  const missing = steps.filter((step) => !isDone(step));
  const first = missing.find(({ need }) => 'piece' in need)?.need;
  const cane = missing.some(({ need }) => 'food' in need && need.food === 'cane') ? ' A cana se escolhe na roça, em O que plantar.' : '';
  return {
    short: missing[0] ? shortOf(missing[0]) : '',
    line: `Precisa de ${steps.map(longOf).join(' e ')}.${cane}`,
    first: first && 'piece' in first ? (first.piece as PieceType) : null,
  };
}

/** The few that are closest, each with what is missing. */
export const almostOpen = (year: Year, farm: Farm, count: number): readonly { type: PieceType; line: string }[] =>
  nextUnlocks(year, farm, count).map((type) => ({ type: type as PieceType, line: closedOf(year, farm, type).line }));

/** "Queijaria", "Poço e Rancho" or "Paiol e mais 6". */
export const namesOf = (types: readonly PieceType[]): string => (types.length === 2 ? types.map((t) => NAMES[t]).join(' e ') : `${NAMES[types[0]!]}${types.length > 1 ? ` e mais ${types.length - 1}` : ''}`);
