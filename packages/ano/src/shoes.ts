import { hasTrade, householdsOf, type Household } from './families';
import { DAYS_PER_MONTH, LEATHER, SHOES } from './numbers';
import { membersOf } from './people';
import type { Family, Farm, Mutable, PieceId, Shoes, Trade, Year, YearEvent } from './types';

type People = Pick<Year, 'families' | 'shoes'>;

export const BAREFOOT: Shoes = { pairs: 0, shod: [], fitting: null, famous: false };

/** The master of the trade walks into the village with shoes on, and so does the family. */
export const isShod = ({ families, shoes }: People, name: string): boolean =>
  shoes.shod.includes(name) || families.some((f) => f.name === name && f.trade === 'shoemaker');

/** Everyone who lives here has a pair, so the next ones may go down the road. */
export const allShod = (year: People & Pick<Year, 'family'>): boolean =>
  [year.family.name, ...year.families.filter((f) => f.house).map((f) => f.name)].every((name) => isShod(year, name));

export const shopOf = (farm: Farm): PieceId | null => (farm.all ?? farm.pieces).find((p) => p.type === 'shoe-shop')?.id ?? null;
const stands = (farm: Farm, ...types: string[]): boolean => (farm.all ?? farm.pieces).some((p) => types.includes(p.type));

/** Where this family gets its first shoes today, all together. */
export const fittingOf = ({ family, shoes }: { family: Family } & Pick<Year, 'shoes'>, farm: Farm): PieceId | null =>
  shoes.fitting?.family === family.name ? shopOf(farm) : null;

/** Why there is little to do in the tannery or at the shoemaker's. They mend and talk while they wait. */
export function leatherIdle(year: Pick<Year, 'families' | 'goods' | 'shoes'>, farm: Farm, type: string): 'needs-hides' | 'needs-leather' | 'shelf-full' | null {
  if (type === 'tannery') {
    if (!stands(farm, 'pasture', 'pigsty')) return 'needs-hides';
    return year.goods.leather >= LEATHER.most ? 'shelf-full' : null;
  }
  if (type !== 'shoe-shop') return null;
  if (year.shoes.pairs >= SHOES.most) return 'shelf-full';
  return year.goods.leather <= 0 ? 'needs-leather' : null;
}

type Draft = Mutable<Pick<Year, 'families' | 'family' | 'goods' | 'shoes' | 'days' | 'months'>>;

/** One day of hides, leather and shoes. `hands` are the places where someone worked, and `isFree` says who has no field work. */
export function leatherDay(draft: Draft, farm: Farm, hands: ReadonlySet<PieceId>, isFree: (home: Household) => boolean, events: YearEvent[]): void {
  const atWork = (type: string, trade: Trade): boolean => hasTrade(draft, farm, trade) && farm.pieces.some((p) => p.type === type && hands.has(p.id));
  if (atWork('tannery', 'tanner') && !leatherIdle(draft, farm, 'tannery')) {
    const made = LEATHER.perDay * (stands(farm, 'butchery') ? LEATHER.butcher : 1);
    draft.goods = { ...draft.goods, leather: Math.min(LEATHER.most, draft.goods.leather + made) };
  }
  if (atWork('shoe-shop', 'shoemaker') && !leatherIdle(draft, farm, 'shoe-shop')) {
    const made = Math.min(draft.goods.leather, SHOES.perDay, SHOES.most - draft.shoes.pairs);
    draft.goods = { ...draft.goods, leather: draft.goods.leather - made };
    draft.shoes = { ...draft.shoes, pairs: draft.shoes.pairs + made };
  }
  const { fitting, shod, pairs } = draft.shoes;
  if (fitting) {
    if (draft.days < fitting.until) return;
    draft.shoes = { ...draft.shoes, fitting: null, shod: [...shod, fitting.family] };
    events.push({ kind: 'shod', family: fitting.family });
    return;
  }
  if (draft.days + SHOES.fitting >= DAYS_PER_MONTH) return;
  // A baby has no use for shoes, and later gets the ones that no longer fit the others.
  const feet = (family: Family): number => membersOf(family, draft.months).length;
  const next = householdsOf(draft, farm).find((home) => !isShod(draft, home.family.name) && feet(home.family) <= pairs + 1e-6 && isFree(home));
  if (!next) return;
  const { name } = next.family;
  const left = Math.max(0, pairs - feet(next.family));
  if (shopOf(farm)) {
    draft.shoes = { ...draft.shoes, pairs: left, fitting: { family: name, until: draft.days + SHOES.fitting } };
    events.push({ kind: 'fitting', family: name });
    return;
  }
  // From the muleteer's pack there is nobody to take measures.
  draft.shoes = { ...draft.shoes, pairs: left, shod: [...shod, name] };
  events.push({ kind: 'shod', family: name });
}
