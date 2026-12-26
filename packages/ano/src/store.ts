import { DAYS_PER_MONTH, LIFE, LOOKS_OLD, PAIOL_PER_AREA, TRADER } from './numbers';
import type { Farm, Food, Lot, Mutable, Picked, PieceId, Placed, Year } from './types';

export type LotDraft = Mutable<Lot>;

const CRUMB = 1e-6;
/** Food this close in age goes into the same pile. */
const SAME_AGE = 0.05;

const paiols = (farm: Farm): Placed[] => farm.pieces.filter((p) => p.type === 'paiol');
export const capacityOf = (paiol: Placed): number => paiol.area * PAIOL_PER_AREA;

export function amountOf(lots: readonly Lot[], food?: Food, at?: Lot['at']): number {
  return lots.reduce(
    (sum, lot) =>
      (food && lot.food !== food) || (at && lot.at !== at) ? sum : sum + lot.amount,
    0,
  );
}

function pile(lots: LotDraft[], lot: Lot): void {
  if (lot.amount < CRUMB) return;
  const like = lots.find(
    (l) => l.food === lot.food && l.plant === lot.plant && l.at === lot.at && Math.abs(l.used - lot.used) <= SAME_AGE,
  );
  if (!like) {
    lots.push({ ...lot });
    return;
  }
  const amount = like.amount + lot.amount;
  like.used = (like.used * like.amount + lot.used * lot.amount) / amount;
  like.amount = amount;
}

/** Puts food in the best place with room. The house always has room. */
export function store(lots: LotDraft[], farm: Farm, food: Food, amount: number, used = 0, plant?: Picked): void {
  let left = amount;
  if (LIFE[food].paiol !== undefined) {
    const best = paiols(farm).sort((a, b) => Number(b.raised ?? false) - Number(a.raised ?? false));
    for (const paiol of best) {
      const fits = Math.min(left, capacityOf(paiol) - amountOf(lots, undefined, paiol.id));
      if (fits <= CRUMB) continue;
      pile(lots, { food, amount: fits, used, at: paiol.id, ...(plant ? { plant } : {}) });
      left -= fits;
    }
  }
  pile(lots, { food, amount: left, used, at: 'house', ...(plant ? { plant } : {}) });
}

/** A paiol came, went or changed size: the family carries things over, and nothing is lost. */
export function rearrange(lots: LotDraft[], farm: Farm): void {
  const room = new Map(paiols(farm).map((p) => [p.id, capacityOf(p)]));
  const homeless: Lot[] = [];
  for (const lot of lots) {
    if (lot.at === 'house') {
      if (LIFE[lot.food].paiol === undefined) continue;
      homeless.push({ ...lot });
      lot.amount = 0;
      continue;
    }
    const free = room.get(lot.at) ?? 0;
    const stays = Math.min(free, lot.amount);
    room.set(lot.at, free - stays);
    if (stays < lot.amount) homeless.push({ ...lot, amount: lot.amount - stays });
    lot.amount = stays;
  }
  sweep(lots);
  for (const lot of homeless) store(lots, farm, lot.food, lot.amount, lot.used, lot.plant);
}

function sweep(lots: LotDraft[]): void {
  const kept = lots.filter((lot) => lot.amount >= CRUMB);
  lots.splice(0, lots.length, ...kept);
}

/** What salt keeps. */
const SALTED: readonly Food[] = ['sausage', 'jerky', 'cheese'];

/** One more day on the shelf. Returns the portions past their time. */
export function age(lots: LotDraft[], farm: Farm, salted = false): number {
  let old = 0;
  for (const lot of lots) {
    const life = LIFE[lot.food];
    const paiol = farm.pieces.find((p) => p.id === lot.at);
    const months = !paiol
      ? life.house
      : ((paiol.raised ? life.raised : undefined) ?? life.paiol ?? life.house);
    lot.used += (salted && SALTED.includes(lot.food) ? TRADER.salted : 1) / (months * DAYS_PER_MONTH);
    if (lot.used < 1 - 1e-9) continue;
    old += lot.amount;
    lot.amount = 0;
  }
  sweep(lots);
  return old;
}

/** Hands over food of one kind, oldest first. */
export function takeOut(lots: LotDraft[], food: Food, amount: number): void {
  let left = amount;
  for (const lot of lots.filter((l) => l.food === food).sort((a, b) => b.used - a.used)) {
    const part = Math.min(left, lot.amount);
    lot.amount -= part;
    left -= part;
  }
  sweep(lots);
}

/** Goes into the pot, but nobody makes a meal of it. */
const SPICES: readonly Food[] = ['pepper'];
/** Goes beside what fills the plate, and is served apart. */
const ASIDE: readonly Food[] = ['fish'];
/** Not food yet. */
const IN_HUSK: readonly Food[] = ['rice'];

/** A bit of everything there is, oldest first. */
export function eat(lots: LotDraft[], wanted: number): { eaten: number; kinds: Food[] } {
  const kinds = new Set<Food>();
  let left = wanted;
  for (;;) {
    const foods = [...new Set(lots.map((lot) => lot.food))].filter((food) => !SPICES.includes(food) && !IN_HUSK.includes(food) && !ASIDE.includes(food));
    if (left <= CRUMB || !foods.length) break;
    const share = left / foods.length;
    for (const food of foods) {
      let serving = share;
      kinds.add(food);
      const oldest = lots.filter((lot) => lot.food === food).sort((a, b) => b.used - a.used);
      for (const lot of oldest) {
        const bite = Math.min(serving, lot.amount);
        lot.amount -= bite;
        serving -= bite;
        left -= bite;
      }
    }
    sweep(lots);
  }
  return { eaten: wanted - left, kinds: [...kinds] };
}

export interface PaiolLook {
  readonly amount: number;
  readonly capacity: number;
  /** 0 empty, 1 full: how high the ears show through the gaps. */
  readonly fill: number;
  /** Share of the ears that are dark, 0 to 1. The rest is golden. */
  readonly old: number;
}

export function paiolLook(year: Year, farm: Farm, id: PieceId): PaiolLook | null {
  const paiol = farm.pieces.find((p) => p.id === id && p.type === 'paiol');
  if (!paiol) return null;
  const capacity = capacityOf(paiol);
  const amount = amountOf(year.lots, undefined, id);
  const dark = amountOf(
    year.lots.filter((lot) => lot.used >= LOOKS_OLD),
    undefined,
    id,
  );
  return {
    amount,
    capacity,
    fill: Math.min(1, amount / capacity),
    old: amount ? dark / amount : 0,
  };
}

/** Portions of each food, wherever they are. */
export function stockOf(year: Year): Partial<Record<Food, number>> {
  const stock: Partial<Record<Food, number>> = {};
  for (const { food, amount } of year.lots) stock[food] = (stock[food] ?? 0) + amount;
  return stock;
}

/** Portions of each kind of greens and pepper. What was kept before they were told apart is not here. */
export function pickedStock(year: Year): Partial<Record<Picked, number>> {
  const stock: Partial<Record<Picked, number>> = {};
  for (const { plant, amount } of year.lots) if (plant) stock[plant] = (stock[plant] ?? 0) + amount;
  return stock;
}
