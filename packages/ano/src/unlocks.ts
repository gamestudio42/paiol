import type { Farm, Food, Trade, Year } from './types';

/**
 * What the village needs before a piece can be built. A piece that is not here can be built from the first day.
 * What opened stays open, even if what opened it is taken down or eaten. Amounts are all guesses, to tune by playing.
 */

/** Fruit of any tree counts together. */
export type Gathered = Food | 'fruit';
export type Need =
  /** A piece of this type stands somewhere in the village. */
  | { readonly piece: string }
  /** This much was gathered or made since the start. It counts what was eaten too, so it never goes down. */
  | { readonly food: Gathered; readonly amount: number }
  /** This many families, the first one too. */
  | { readonly homes: number }
  /** Someone who knows the trade lives here. */
  | { readonly trade: Trade };

export interface Unlock {
  readonly needs: readonly Need[];
  /** Whoever arrives with this trade already knows how to build it, and then nothing else is needed. */
  readonly or?: Trade;
}

const has = (piece: string): Need => ({ piece });
const some = (food: Gathered, amount: number): Need => ({ food, amount });
const homes = (n: number): Need => ({ homes: n });
const by = (trade: Trade): Unlock => ({ needs: [{ trade }] });
/** Small things that come along with something bigger. */
const along = (needs: readonly Need[], ...types: string[]): Record<string, Unlock> => Object.fromEntries(types.map((type) => [type, { needs }]));

/** The big pieces come first: the news names them before the small ones. */
export const UNLOCKS: Readonly<Record<string, Unlock>> = {
  // The house and the yard.
  paiol: { needs: [has('field')] },
  shed: { needs: [has('field')] },
  well: { needs: [has('garden')] },
  oven: { needs: [has('well'), some('eggs', 20)] },
  'outdoor-kitchen': { needs: [has('oven'), some('greens', 20)] },
  // Animals.
  pigsty: { needs: [has('coop'), some('greens', 15)], or: 'sausage' },
  dovecote: { needs: [has('coop')] },
  pasture: { needs: [has('coop'), some('eggs', 40)], or: 'cheese' },
  // Food.
  monjolo: { needs: [has('field'), some('corn', 60)], or: 'flour' },
  dairy: { needs: [has('pasture'), some('milk', 20)], or: 'cheese' },
  smokehouse: { needs: [has('pigsty'), some('corn', 100)], or: 'sausage' },
  'jerky-rack': { needs: [has('pasture'), some('milk', 40)], or: 'butcher' },
  'sweet-kitchen': { needs: [has('oven'), some('fruit', 25)], or: 'sweets' },
  'coffee-yard': { needs: [has('coffee-row'), has('shed')], or: 'coffee' },
  'cane-mill': { needs: [has('shed'), some('cane', 12)] },
  // Trades.
  store: by('shopkeeper'),
  carpentry: by('carpenter'),
  pottery: by('potter'),
  smithy: by('blacksmith'),
  butchery: by('butcher'),
  tannery: by('tanner'),
  'shoe-shop': by('shoemaker'),
  'lean-to': { needs: [homes(2)] },
  // The largo.
  'village-chapel': { needs: [homes(2)] },
  // The largo starts with a cross.
  church: { needs: [has('wayside-cross'), homes(3)] },
  'town-house': { needs: [homes(2)] },
  school: { needs: [homes(3)] },
  bakery: { needs: [has('monjolo'), some('flour', 20)] },
  haberdashery: { needs: [has('store'), homes(3)] },
  apothecary: { needs: [has('herb-bed'), homes(4)] },
  library: { needs: [has('school'), homes(4)] },
  bandstand: { needs: [homes(4)] },
  inn: { needs: [homes(5)] },
  'two-floor-house': { needs: [has('town-house'), homes(5)] },
  fountain: { needs: [has('hand-pump'), homes(5)] },
  'town-clock': { needs: [homes(6)] },
  ...along([has('school')], 'playground', 'ball-field'),
  ...along([homes(2)], 'street-lamp', 'notice-board', 'market-stall'),
  ...along([homes(3)], 'buggy'),
  ...along([has('dairy')], 'milk-cart'),
  // Feasts: what São João wants is there with the first bonfire.
  ...along([has('bonfire')], 'feast-bonfire', 'feast-mast'),
  ...along([homes(2)], 'food-stall', 'sweet-stall', 'drink-stall', 'auction', 'music-stage'),
  // Art.
  atelier: { needs: [has('yard-easel')] },
  kiln: { needs: [has('oven')], or: 'potter' },
  ...along([has('atelier')], 'potters-wheel', 'statue', 'dyed-thread', 'art-line'),
  // Planting.
  nursery: { needs: [some('fruit', 10)] },
  ...along([has('nursery')], 'tangerine', 'acerola', 'mulberry', 'pitanga', 'cashew', 'avocado', 'pomegranate', 'fig', 'peach', 'persimmon', 'jackfruit', 'grapevine', 'passionfruit'),
  ...along([has('garden')], 'chayote-vine', 'pumpkin-vine', 'herb-bed', 'compost'),
  ...along([has('field')], 'coffee-row', 'pineapple', 'scarecrow', 'drying-mat', 'haystack'),
  // Small things.
  ...along([has('coop')], 'nests'),
  ...along([has('pasture')], 'trough', 'salt-lick'),
  ...along([has('flowers')], 'beehives'),
  ...along([has('paiol')], 'harvest', 'pumpkins', 'sacks', 'barrels'),
  ...along([has('sweet-kitchen')], 'jars', 'jar-table'),
  ...along([has('oven')], 'bread-table', 'brick-path'),
  ...along([has('well')], 'pond', 'hand-pump'),
  ...along([has('pond')], 'footbridge'),
};
const TYPES = Object.keys(UNLOCKS);

type Known = Pick<Year, 'families' | 'gathered' | 'unlocked'>;

export const isOpen = (year: Pick<Year, 'unlocked'>, type: string): boolean => !Object.hasOwn(UNLOCKS, type) || year.unlocked.includes(type);

const FRUIT: ReadonlySet<Food> = new Set<Food>(['mango', 'orange', 'banana', 'guava', 'fig']);
/** Adds to what the village has gathered so far. */
export function gather(year: { gathered: Year['gathered'] }, food: Food, amount: number): void {
  if (!(amount > 0)) return;
  const kind: Gathered = FRUIT.has(food) ? 'fruit' : food;
  year.gathered = { ...year.gathered, [kind]: (year.gathered[kind] ?? 0) + amount };
}

/** How far one need is: what there is and what it takes. */
export interface Progress {
  readonly need: Need;
  readonly now: number;
  readonly of: number;
}

const standing = (farm: Farm): ReadonlySet<string> => new Set((farm.all ?? farm.pieces).map((p) => p.type));

function progressOf(need: Need, year: Known, types: ReadonlySet<string>): Progress {
  if ('piece' in need) return { need, now: types.has(need.piece) ? 1 : 0, of: 1 };
  if ('food' in need) return { need, now: Math.min(need.amount, year.gathered[need.food] ?? 0), of: need.amount };
  if ('homes' in need) return { need, now: Math.min(need.homes, 1 + year.families.filter((f) => f.house).length), of: need.homes };
  return { need, now: year.families.some((f) => f.house && !f.couple && f.trade === need.trade) ? 1 : 0, of: 1 };
}

const isMet = ({ now, of }: Progress): boolean => now >= of - 1e-6;

/** What a closed piece asks for, one by one. Empty for one that is open. */
export function needsOf(year: Known, farm: Farm, type: string): readonly Progress[] {
  if (isOpen(year, type)) return [];
  const types = standing(farm);
  return UNLOCKS[type]!.needs.map((need) => progressOf(need, year, types));
}

/** Closed pieces that may open now. One that already stands is open too, however it came. */
export function newlyOpen(year: Known, farm: Farm): string[] {
  const types = standing(farm);
  return TYPES.filter((type) => {
    if (year.unlocked.includes(type)) return false;
    const { needs, or } = UNLOCKS[type]!;
    return types.has(type) || (or !== undefined && isMet(progressOf({ trade: or }, year, types))) || needs.every((need) => isMet(progressOf(need, year, types)));
  });
}

/** What is closest to opening and depends only on what can be done now, the nearest first. */
export function nextUnlocks(year: Known, farm: Farm, count: number): string[] {
  const types = standing(farm);
  return TYPES.flatMap((type, at) => {
    if (year.unlocked.includes(type)) return [];
    const steps = UNLOCKS[type]!.needs.map((need) => progressOf(need, year, types));
    // Whoever knows the trade comes when they come, and a piece that is closed itself is the one to look at first.
    if (steps.some((step) => !isMet(step) && ('trade' in step.need || ('piece' in step.need && !isOpen(year, step.need.piece))))) return [];
    // As far as what is furthest behind. A missing piece can be put down right now, and the first family was there from the start.
    const share = Math.min(...steps.map(({ need, now, of }) => ('piece' in need ? Math.max(now, 0.9) : 'homes' in need ? (now - 1) / (of - 1) : now / of)));
    return [{ type, at, share }];
  }).sort((a, b) => b.share - a.share || a.at - b.at).slice(0, count).map(({ type }) => type);
}

/**
 * For a village from before pieces opened little by little: nobody counted what was gathered, so all of it counts as
 * done, and only pieces and families still have to be there.
 */
export function unlockOld<T extends Omit<Known, 'gathered' | 'unlocked'>>(year: T, farm: Farm): T & Known {
  const gathered: Record<string, number> = {};
  for (const { needs } of Object.values(UNLOCKS)) for (const need of needs) if ('food' in need) gathered[need.food] = Math.max(gathered[need.food] ?? 0, need.amount);
  const known = { ...year, gathered, unlocked: [] as readonly string[] };
  return { ...known, unlocked: newlyOpen(known, farm) };
}
