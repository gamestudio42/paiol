import { VILLAGE } from './numbers';
import type { Family, Farm, Kin, Neighbour, Newcomer, Person, PieceId, Placed, Taste, Trade, WishId, Year } from './types';

/** Where each trade is done. */
export const TRADES: Readonly<Record<Trade, string>> = {
  carpenter: 'carpentry',
  potter: 'pottery',
  cheese: 'dairy',
  sweets: 'sweet-kitchen',
  coffee: 'coffee-yard',
  sausage: 'smokehouse',
  flour: 'monjolo',
  shopkeeper: 'store',
  blacksmith: 'smithy',
  butcher: 'butchery',
  tanner: 'tannery',
  shoemaker: 'shoe-shop',
};
/** These only make sense with someone who knows the trade, wherever they stand. */
export const WORKSHOPS: readonly string[] = ['carpentry', 'pottery', 'store', 'smithy', 'butchery', 'tannery', 'shoe-shop'];

/** Years old on the day they arrive. A negative one is still to be born. */
const aged = (kin: Kin, name: string, years: number): Person => ({ name, kin, born: Math.round(-years * 12) });
const grown = (kin: Kin, name: string): Person => ({ name, kin });
/** Who runs the trade, when it is not the first man of the house. */
const head = (kin: Kin, name: string): Person => ({ name, kin, head: true });

/** Who may come, in the order they hear about the place. A family not picked asks again later. No two houses are alike. */
export const NEWCOMERS: readonly Newcomer[] = [
  { name: 'Nogueira', trade: 'carpenter', taste: 'workshop', people: [grown('mother', 'Rosa'), grown('father', 'Joaquim'), aged('son', 'Tião', 11), aged('daughter', 'Zefa', 8), aged('son', 'Bento', 5), aged('daughter', 'Lia', 0.6)] },
  { name: 'Rezende', trade: 'cheese', taste: 'animals', people: [head('mother', 'Luzia'), aged('son', 'Antero', 17), aged('daughter', 'Cecília', 9)] },
  { name: 'Tavares', trade: 'shopkeeper', taste: 'comfort', people: [head('sister', 'Amélia'), grown('sister', 'Olívia'), aged('niece', 'Dora', 7)] },
  { name: 'Bianchi', trade: 'potter', taste: 'workshop', people: [grown('mother', 'Carmela'), grown('father', 'Pietro'), grown('grandfather', 'Giuseppe'), aged('son', 'Nino', 10)] },
  { name: 'Borges', trade: 'blacksmith', taste: 'workshop', people: [grown('mother', 'Inês'), grown('father', 'Jorge'), aged('daughter', 'Clara', -1.5)] },
  { name: 'Conceição', trade: 'sweets', taste: 'orchard', people: [grown('grandmother', 'Benedita'), head('mother', 'Jacinta'), aged('daughter', 'Rita', 10), aged('daughter', 'Nina', 6)] },
  { name: 'Assis', trade: 'shoemaker', taste: 'comfort', people: [grown('mother', 'Teresa'), grown('father', 'Raimundo'), grown('aunt', 'Celeste'), aged('daughter', 'Dalva', 9), aged('son', 'Tomé', 5)] },
  { name: 'Queiroz', trade: 'tanner', taste: 'animals', people: [grown('father', 'Anselmo'), grown('grandfather', 'Damião'), aged('son', 'Zé', 12), aged('daughter', 'Rosalina', 7)] },
  { name: 'Lopes', trade: 'coffee', taste: 'orchard', people: [grown('grandmother', 'Eulália'), grown('grandfather', 'Honório'), head('aunt', 'Carolina'), aged('grandson', 'Miguel', 8)] },
  { name: 'Barbosa', trade: 'butcher', taste: 'animals', people: [grown('mother', 'Matilde'), grown('father', 'Abílio'), aged('daughter', 'Elisa', 15), aged('daughter', 'Berta', 11), aged('son', 'Lúcio', 6)] },
  { name: 'Prado', trade: 'sausage', taste: 'animals', people: [grown('mother', 'Joana'), grown('father', 'Cosme'), aged('son', 'Vicente', 4), aged('daughter', 'Flora', 0.5)] },
  { name: 'Machado', trade: 'flour', taste: 'workshop', people: [head('mother', 'Firmina'), aged('daughter', 'Esperança', 17), aged('son', 'Elias', 11), aged('daughter', 'Cora', 8)] },
];

/** Places of everyone, not of one family. */
const SHARED: ReadonlySet<string> = new Set([
  'church', 'village-chapel', 'chapel', 'wayside-cross', 'nativity', 'food-stall', 'sweet-stall', 'drink-stall',
  'auction', 'music-stage', 'feast-mast', 'feast-bonfire', 'bonfire', 'big-tree', 'spout',
]);

/** What feeds or serves everyone: nobody asks for a second one because the first stands by another house. */
const FOR_ALL: ReadonlySet<string> = new Set([...Object.values(TRADES), 'jerky-rack', 'bakery']);
/** The place already has one of these, as far as the family of this farm cares. */
export const stands = (farm: Farm, type: string): boolean => ((FOR_ALL.has(type) && farm.all) || farm.pieces).some((p) => p.type === type);

export const isShared = (type: string): boolean => SHARED.has(type);

type People = Pick<Year, 'families'>;

/** One family with what it looks after. */
export interface Household {
  readonly family: Family;
  /** Null for the first family. */
  readonly neighbour: Neighbour | null;
  readonly farm: Farm;
}

function keeperOf(year: People, piece: Placed): PieceId | null {
  if (WORKSHOPS.includes(piece.type)) {
    const master = year.families.find((f) => f.house && TRADES[f.trade] === piece.type);
    if (master) return master.house;
  }
  return year.families.some((f) => f.house && f.house === piece.home) ? piece.home! : null;
}

/** The first family and every neighbour that already has a house. */
export function householdsOf(year: People & Pick<Year, 'family'>, farm: Farm): Household[] {
  const settled = year.families.filter((f) => f.house !== null);
  if (!settled.length) return [{ family: year.family, neighbour: null, farm }];
  const all = farm.all ?? farm.pieces;
  const kept = all.map((piece) => ({ piece, keeper: SHARED.has(piece.type) ? 'all' : keeperOf(year, piece) }));
  const of = (house: PieceId | null): Farm => ({
    ...farm,
    all,
    pieces: kept.flatMap(({ piece, keeper }) => (keeper === 'all' || keeper === house ? [piece] : [])),
  });
  return [
    { family: year.family, neighbour: null, farm: of(null) },
    ...settled.map((neighbour) => ({ family: neighbour, neighbour, farm: of(neighbour.house) })),
  ];
}

/** The year as one family lives it, for `routineOf`. */
export const yearFor = (year: Year, { family }: Household): Year => ({ ...year, family });

/** Someone here has this as their trade, so it gives plenty. */
export const isSpecialty = (year: People, type: string): boolean =>
  // Whoever knows sweets also has a hand for dough.
  year.families.some((f) => f.house !== null && (TRADES[f.trade] === type || (type === 'bakery' && f.trade === 'sweets')));

/** The trade is only at work once its place stands. */
export function hasTrade(year: People, farm: Farm, trade: Trade): boolean {
  return isSpecialty(year, TRADES[trade]) && (farm.all ?? farm.pieces).some((p) => p.type === TRADES[trade]);
}

/** Good carpentry lifts every paiol out of the damp, and a blacksmith puts a good edge on every hoe. */
export function improved(year: People, given: Farm): Farm {
  const farm = hasTrade(year, given, 'blacksmith') ? { ...given, goodTools: true } : given;
  if (!hasTrade(year, farm, 'carpenter')) return farm;
  return { ...farm, pieces: farm.pieces.map((p) => (p.type === 'paiol' ? { ...p, raised: true } : p)) };
}

/** Who asks to come now: two at a time, so there is a choice. */
export function newOffers(year: Year, tableIsGood: boolean): string[] {
  const { families, months, offers } = year;
  if (offers.length || families.filter((f) => !f.couple).length >= VILLAGE.most || families.some((f) => !f.house)) return [];
  if (!tableIsGood || !(year.neighbours || year.goodMonths >= VILLAGE.goodMonths)) return [];
  const last = Math.max(-Infinity, ...families.map((f) => f.since ?? months));
  if (months - last < VILLAGE.gap) return [];
  return NEWCOMERS.filter((n) => !families.some((f) => f.name === n.name)).slice(0, 2).map((n) => n.name);
}

/** Its trade comes first; then what makes a yard, one at a time. */
const YARD: readonly WishId[] = ['garden', 'coop', 'porch', 'clothesline', 'flowers', 'well', 'oven'];
/** Then what each one likes, and at last a bigger house. */
const LIKES: Readonly<Record<Taste, readonly WishId[]>> = {
  orchard: ['orange-tree', 'banana', 'mango-tree'],
  animals: ['pigsty', 'dovecote', 'orange-tree'],
  workshop: ['shed', 'paiol', 'banana'],
  comfort: ['orange-tree', 'banana', 'shed'],
};
/** Whoever lives on a clearing also wants to work the land. */
const LAND: readonly WishId[] = ['field', 'pasture', 'paiol'];
const wishesOf = ({ trade, taste, couple }: Neighbour, farm: Farm): WishId[] => {
  const land = farm.pieces.some((p) => p.type === 'house' && p.wide) ? LAND : [];
  // Only with someone grinding flour.
  const oven: readonly WishId[] = trade === 'sweets' && stands(farm, 'monjolo') ? ['bakery'] : [];
  return [...new Set<WishId>([...(couple ? [] : [TRADES[trade] as WishId, ...oven]), ...land, ...YARD, ...LIKES[taste], 'room', 'outdoor-kitchen'])];
};

/** How many clearings the village may have opened by now. */
export const clearingsFor = (year: People): number => {
  const homes = year.families.filter((f) => f.house !== null).length;
  return VILLAGE.clearings.filter((needed) => homes >= needed).length;
};

/** How many of the things a neighbour may wish for are already there. */
export function comfortsOf(neighbour: Neighbour, farm: Farm): number {
  const has = wishesOf(neighbour, farm).filter((wish) => neighbour.granted.includes(wish) || stands(farm, wish));
  return has.length + (farm.pieces.some((p) => p.type === 'house' && !p.straw) ? 1 : 0);
}

export function nextWish(year: People, neighbour: Neighbour, farm: Farm): WishId | null {
  const { wishes, granted } = neighbour;
  if (wishes.length) return null;
  const bare = farm.pieces.some((p) => p.type === 'house' && p.straw);
  if (granted.length && bare && hasTrade(year, farm, 'potter')) return 'tile-roof';
  return wishesOf(neighbour, farm).find((w) => !granted.includes(w) && !stands(farm, w)) ?? null;
}
