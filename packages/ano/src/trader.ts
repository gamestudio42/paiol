import { DAYLIGHT, lightAt, monthOf } from './calendar';
import { COCONUT, LEATHER, SHOES, STORE, TRADER } from './numbers';
import { allShod } from './shoes';
import { amountOf, takeOut, type LotDraft } from './store';
import type { Barter, Food, Good, Month, Seller, Ware, Year } from './types';

/** The months of the muleteer. Good shoes bring him more often. */
export const traderMonths = ({ shoes }: Pick<Year, 'shoes'>): readonly Month[] =>
  shoes.famous ? [...TRADER.months, ...SHOES.fame].sort((a, b) => a - b) : TRADER.months;

/** The mules come along the road in the dry of the morning and leave when the sun goes down. */
export function traderIsHere(year: Pick<Year, 'months' | 'seconds' | 'shoes'>): boolean {
  if (!traderMonths(year).includes(monthOf(year.months))) return false;
  const { light, through } = lightAt(year.seconds);
  return year.seconds >= DAYLIGHT.from - 1e-6 && (light === 'day' || (light === 'dusk' && through < 0.5 - 1e-6));
}

export interface Sale {
  readonly food: Ware;
  readonly amount: number;
  readonly coins: number;
}
export interface Load {
  readonly good: Good;
  readonly coins: number;
}
export interface Deals {
  /** What the village has over, with what the family needs already set apart. */
  readonly sales: readonly Sale[];
  /** What is there to buy that is of use here. */
  readonly loads: readonly Load[];
}

/** Houses with people in them. */
const homes = (year: Pick<Year, 'families'>): number => 1 + year.families.filter((f) => f.house !== null).length;

function isUseful(year: Year, good: Good): boolean {
  if (good === 'salt') return year.goods.salt + TRADER.saltLasts <= TRADER.saltMost;
  if (good === 'coconut') return year.goods.coconut < COCONUT.most / 2;
  if (good === 'leather') return year.goods.leather + LEATHER.bale <= LEATHER.most && year.families.some((f) => f.house && f.trade === 'shoemaker');
  if (good === 'shoes') return year.shoes.pairs < SHOES.load && !allShod(year) && !year.families.some((f) => f.house && f.trade === 'shoemaker');
  return year.goods[good] < homes(year);
}

/** What can be traded now; null while there is no one to trade with. */
export function dealsOf(year: Year, seller: Seller): Deals | null {
  const counter = seller === 'store' ? year.store : year.trader;
  if (!counter) return null;
  const [most, goods] = seller === 'store' ? [STORE.packs, STORE.sells] : [TRADER.packs, TRADER.brings];
  const sales = (Object.keys(TRADER.buys) as Food[]).flatMap((food): Sale[] => {
    const { coins, keep, most: own = most } = TRADER.buys[food]!;
    if (counter.sold.includes(food)) return [];
    const packs = Math.min(seller === 'store' ? most : own, Math.floor((amountOf(year.lots, food) - keep) / TRADER.pack));
    return packs > 0 ? [{ food, amount: packs * TRADER.pack, coins: packs * coins }] : [];
  });
  const shoes = Math.min(most, Math.floor(year.shoes.pairs / SHOES.pack));
  // Shoes only go down the road once nobody here is without them.
  if (shoes && !counter.sold.includes('shoes') && allShod(year)) sales.unshift({ food: 'shoes', amount: shoes * SHOES.pack, coins: shoes * SHOES.coins });
  const loads = (Object.keys(goods) as Good[]).filter((good) => isUseful(year, good)).map((good) => ({ good, coins: goods[good]! }));
  return { sales, loads };
}

/** What is left in the box after a trade. Below zero the village is short of coins. */
export function coinsAfter(year: Year, { with: seller, gives, takes }: Barter): number {
  const deals = dealsOf(year, seller);
  const sold = deals?.sales.reduce((sum, s) => sum + (gives.includes(s.food) ? s.coins : 0), 0) ?? 0;
  const bought = deals?.loads.reduce((sum, l) => sum + (takes.includes(l.good) ? l.coins : 0), 0) ?? 0;
  return year.goods.coins + sold - bought;
}

/** Null when some of it is not on offer, or the coins do not reach. */
export function trade(year: Year, wanted: Barter): Year | null {
  const deals = dealsOf(year, wanted.with);
  const gives = [...new Set(wanted.gives)];
  const takes = [...new Set(wanted.takes)];
  if (!deals || !(gives.length || takes.length)) return null;
  const sales = deals.sales.filter((s) => gives.includes(s.food));
  if (sales.length !== gives.length || !takes.every((good) => deals.loads.some((l) => l.good === good))) return null;
  const coins = coinsAfter(year, { with: wanted.with, gives, takes });
  if (coins < 0) return null;
  const lots: LotDraft[] = year.lots.map((lot) => ({ ...lot }));
  let { shoes } = year;
  for (const { food, amount } of sales) {
    if (food === 'shoes') shoes = { ...shoes, pairs: shoes.pairs - amount, famous: true };
    else takeOut(lots, food, amount);
  }
  if (takes.includes('shoes')) shoes = { ...shoes, pairs: shoes.pairs + SHOES.load };
  const { goods } = year;
  const at = wanted.with === 'store' ? 'store' : 'trader';
  return {
    ...year,
    lots,
    shoes,
    goods: {
      coins,
      iron: goods.iron + (takes.includes('iron') ? 1 : 0),
      cloth: goods.cloth + (takes.includes('cloth') ? 1 : 0),
      lamp: goods.lamp + (takes.includes('lamp') ? 1 : 0),
      salt: goods.salt + (takes.includes('salt') ? TRADER.saltLasts : 0),
      leather: goods.leather + (takes.includes('leather') ? LEATHER.bale : 0),
      coconut: goods.coconut + (takes.includes('coconut') ? COCONUT.sack : 0),
    },
    [at]: { sold: [...year[at]!.sold, ...gives] },
  };
}

/** Iron pots and hooks: with one set in every house, the village makes more and keeps more ready. */
export const potsOf = (year: Pick<Year, 'families' | 'goods'>): number =>
  1 + (TRADER.pots - 1) * Math.min(1, year.goods.iron / homes(year));

/** The first one bought is for the first family, the next ones for whoever came first. */
export function hasGood(year: Pick<Year, 'families' | 'goods'>, good: 'cloth' | 'lamp', house: string | null): boolean {
  const settled = year.families.filter((f) => f.house !== null);
  const place = settled.findIndex((f) => f.house === house);
  return year.goods[good] > (place < 0 ? 0 : place + 1);
}
