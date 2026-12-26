import { monthOf } from './calendar';
import { roofedChurch } from './church';
import { stands } from './families';
import { OPEN_WISHES, SHADE, TABLE } from './numbers';
import { paiolLook } from './store';
import { isOpen } from './unlocks';
import type { Farm, Meals, Month, TableLevel, Taste, WishId, Year } from './types';

export function tableLevel(meals: Meals | null): TableLevel {
  if (!meals || meals.wanted === 0) return 'simple';
  const share = meals.eaten / meals.wanted;
  // The river is for everyone: a varied table comes from what the family grows and raises.
  const grown = meals.kinds.filter((food) => food !== 'fish').length;
  const reaches = (level: { kinds: number; share: number }): boolean =>
    grown >= level.kinds && share >= level.share;
  if (reaches(TABLE.plenty)) return 'plenty';
  return reaches(TABLE.good) ? 'good' : 'simple';
}

interface WishDefinition {
  readonly id: WishId;
  /** Months since the start before anyone thinks of it. */
  readonly after: number;
  /** Goes ahead of the others: it opens a part of the first year. */
  readonly opens?: true;
  /** Only comes up in these months. Once asked, it stays. */
  readonly months?: readonly Month[];
  readonly taste?: Taste;
  /** The piece that grants it, unless `met` says otherwise. */
  readonly met?: (year: Year, farm: Farm) => boolean;
  /** Pieces that must exist for the wish to make sense. */
  readonly needs?: string;
}

const WISHES: readonly WishDefinition[] = [
  { id: 'garden', after: 0, opens: true },
  { id: 'coop', after: 0, opens: true },
  { id: 'field', after: 0, opens: true },
  { id: 'porch', after: 2, opens: true },
  { id: 'paiol', after: 3, opens: true },
  {
    id: 'bonfire',
    after: 1,
    opens: true,
    months: [5, 6],
    met: (_, farm) => stands(farm, 'bonfire') || stands(farm, 'feast-bonfire'),
  },
  { id: 'mango-tree', after: 1, taste: 'orchard' },
  {
    id: 'shady-bench',
    after: 2,
    taste: 'comfort',
    needs: 'mango-tree',
    met: (_, farm) =>
      farm.pieces.some(
        (tree) =>
          tree.type === 'mango-tree' &&
          farm.pieces.some(
            (b) => b.type === 'bench' && Math.hypot(b.x - tree.x, b.z - tree.z) <= SHADE,
          ),
      ),
  },
  { id: 'pigsty', after: 2, taste: 'animals' },
  { id: 'shed', after: 2, taste: 'workshop' },
  { id: 'clothesline', after: 2, taste: 'comfort' },
  { id: 'orange-tree', after: 3, taste: 'orchard' },
  { id: 'well', after: 3, taste: 'workshop' },
  { id: 'pasture', after: 4, taste: 'animals' },
  { id: 'flowers', after: 4, taste: 'comfort' },
  { id: 'banana', after: 5, taste: 'orchard' },
  { id: 'oven', after: 5, taste: 'workshop' },
  { id: 'dovecote', after: 6, taste: 'animals' },
  {
    id: 'full-paiol',
    after: 6,
    needs: 'paiol',
    met: (year, farm) =>
      farm.pieces.some((p) => (paiolLook(year, farm, p.id)?.fill ?? 0) >= 0.9),
  },
  {
    id: 'plentiful-table',
    after: 7,
    met: (year) => tableLevel(year.lastMeals) === 'plenty',
  },
  { id: 'monjolo', after: 5, taste: 'workshop', needs: 'field' },
  { id: 'smokehouse', after: 6, taste: 'animals', needs: 'pigsty' },
  { id: 'dairy', after: 7, taste: 'animals', needs: 'pasture' },
  { id: 'sweet-kitchen', after: 7, taste: 'orchard', needs: 'orange-tree' },
  { id: 'coffee-yard', after: 7, taste: 'comfort' },
  { id: 'bakery', after: 9, taste: 'comfort', needs: 'monjolo' },
  { id: 'jerky-rack', after: 9, needs: 'pasture' },
  {
    id: 'chapel',
    after: 9,
    taste: 'comfort',
    met: (_, farm) => ['chapel', 'village-chapel', 'church'].some((type) => stands(farm, type)),
  },
  { id: 'church', after: 12, needs: 'chapel', met: (year, farm) => roofedChurch(year, farm) !== null },
];

const byId = new Map(WISHES.map((wish) => [wish.id, wish]));

export function isGranted(id: WishId, year: Year, farm: Farm): boolean {
  // Only neighbours wish for tiles, about the one house in their farm.
  if (id === 'tile-roof') return !farm.pieces.some((p) => p.type === 'house' && p.straw);
  const met = byId.get(id)?.met;
  return met ? met(year, farm) : stands(farm, id);
}

/** How many of the things the first family may wish for are already there. */
export const comforts = (year: Year, farm: Farm): number =>
  WISHES.filter(({ id }) => year.granted.includes(id) || isGranted(id, year, farm)).length;

/** Something to do while nobody asks for anything: what would be asked later. Null once everything is there. */
export function ideaOf(year: Year, farm: Farm): WishId | null {
  const known = new Set([...year.wishes, ...year.granted]);
  const possible = WISHES.filter((wish) => !known.has(wish.id) && !NOT_PIECES.has(wish.id) && isOpen(year, wish.id) && (!wish.needs || stands(farm, wish.needs)) && !isGranted(wish.id, year, farm));
  return (possible.find((wish) => wish.opens) ?? possible.find((wish) => wish.taste === year.family.taste) ?? possible[0])?.id ?? null;
}
/** These come with time, not from the player's hands. */
const NOT_PIECES: ReadonlySet<WishId> = new Set<WishId>(['full-paiol', 'plentiful-table']);

/** What the family thinks of next, one or more a month, never more than a few open at once. */
export function newWishes(year: Year, farm: Farm): WishId[] {
  const { months } = year;
  const month = monthOf(months);
  const known = new Set([...year.wishes, ...year.granted]);
  const possible = WISHES.filter(
    (wish) =>
      !known.has(wish.id) &&
      wish.after <= months &&
      // Nobody wishes for what cannot be built yet.
      isOpen(year, wish.id) &&
      (!wish.months || wish.months.includes(month)) &&
      (!wish.needs || stands(farm, wish.needs)) &&
      !isGranted(wish.id, year, farm),
  );
  const opening = possible.filter((wish) => wish.opens);
  // These always get asked, so the first year unfolds even if the player leaves wishes open.
  if (opening.length > 0) return opening.map((wish) => wish.id);
  if (year.wishes.length >= OPEN_WISHES) return [];
  const liked = possible.find((wish) => wish.taste === year.family.taste);
  const next = liked ?? possible[0];
  return next ? [next.id] : [];
}
