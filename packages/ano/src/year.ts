import { churchFrom, giftOf, isPatron, raise } from './church';
import { makeAtHome, makeFood, type Batch } from './crafts';
import { hasTrade, householdsOf, improved, newOffers, NEWCOMERS, nextWish, yearFor } from './families';
import { DAYLIGHT, farmYearOf, monthOf } from './calendar';
import { feastAt, nextTurn } from './feasts';
import { GARDEN_PLANTS, pickedIn, plantsOf } from './garden';
import { growField, newField, pull, startStage, turnYear, workField, yieldOf, type FieldDraft } from './field';
import {
  CROPS,
  FIELD_BASKET,
  CHURCH,
  COCONUT,
  CRAFTS,
  DAYS_PER_MONTH,
  EGGS_PER_COOP,
  FISHING,
  FULL_AGAIN,
  HEAP,
  MILK_PER_AREA,
  PAMONHADA,
  PEPPERS,
  PIGS,
  SECONDS_PER_MONTH,
  SUPPLIES,
  TRADER,
  TREES,
  VILLAGE,
} from './numbers';
import { greenEars, pamonhadaAt } from './pamonhada';
import { dayRoutine, fieldAtWork, mutiraoAt, workDone } from './routine';
import {
  age,
  amountOf,
  capacityOf,
  eat,
  rearrange,
  stockOf,
  store,
  takeOut,
  type LotDraft,
} from './store';
import type {
  Crop,
  Family,
  Farm,
  Field,
  Food,
  Meals,
  Mutable,
  PieceId,
  TableLevel,
  Turn,
  Year,
  YearCommand,
  YearEvent,
  YearResult,
} from './types';
import { announceCare, midwifeOf } from './care';
import { arriving, membersOf } from './people';
import { BAREFOOT, leatherDay } from './shoes';
import { fishDay } from './fishing';
import { admire, sew, toSew } from './quilt';
import { riceDay } from './rice';
import { nextStep } from './standing';
import { findAt, NO_GEMS, settleGem } from './stream';
import { gather, newlyOpen } from './unlocks';
import { trade, traderIsHere } from './trader';
import { celebrate, moveOut, WEDDING_DAY } from './weddings';
import { isGranted, newWishes, tableLevel } from './wishes';

type Draft = Omit<Mutable<Year>, 'fields' | 'lots'> & {
  fields: Record<PieceId, FieldDraft>;
  lots: LotDraft[];
};

const NO_MEALS: Meals = { kinds: [], eaten: 0, wanted: 0 };

export const FIRST_FAMILY: Family = {
  name: 'Silva',
  taste: 'orchard',
  people: [{ kin: 'mother' }, { kin: 'father' }, { kin: 'grandmother' }, { kin: 'son', born: -7 * 12 }],
};

/** A morning in October, with the ox cart just unloaded. */
export function createYear(family: Family = FIRST_FAMILY, seed = 1): Year {
  const lots: LotDraft[] = Object.entries(SUPPLIES).map(([food, amount]) => ({
    food: food as Food,
    amount,
    used: 0,
    at: 'house',
  }));
  const year: Year = {
    seed,
    months: 0,
    seconds: DAYLIGHT.from,
    days: 0,
    family,
    fields: {},
    beds: {},
    lots,
    full: [],
    feed: 0,
    manure: 0,
    meals: NO_MEALS,
    lastMeals: null,
    made: [],
    gathered: {},
    unlocked: [],
    jars: [],
    wishes: [],
    granted: [],
    feast: null,
    neighbours: false,
    goodMonths: 0,
    plentyMonths: 0,
    standing: 'new',
    offers: [],
    families: [],
    goods: { coins: TRADER.purse, iron: 0, cloth: 0, lamp: 0, salt: 0, leather: 0, coconut: COCONUT.cart },
    trader: null,
    store: null,
    church: churchFrom(false),
    shoes: BAREFOOT,
    gems: NO_GEMS,
    quilt: [],
    wedding: null,
  };
  return { ...year, wishes: newWishes(year, { pieces: [] }) };
}

const TURNS: readonly Turn[] = [...(Object.keys(CROPS) as Crop[]), 'rest'];

/** Applies a choice of the player. What is already in the ground stays until its harvest. */
export function applyToYear(year: Year, command: YearCommand): YearResult {
  if (command.do === 'welcome') {
    const newcomer = NEWCOMERS.find((n) => n.name === command.name);
    if (!newcomer || !year.offers.includes(command.name)) return { ok: false, problem: { code: 'unknown' } };
    const families = [...year.families, { ...newcomer, people: arriving(newcomer.people, year.months), house: null, since: null, wishes: [], granted: [], standing: 'new' as const, goodMonths: 0, plentyMonths: 0 }];
    return { ok: true, year: { ...year, offers: [], families } };
  }
  if (command.do === 'trade') {
    const traded = trade(year, command.trade);
    return traded ? { ok: true, year: traded } : { ok: false, problem: { code: 'bad-trade' } };
  }
  if (command.do === 'gem') {
    const settled = settleGem(year, command.choice);
    return settled ? { ok: true, year: settled } : { ok: false, problem: { code: 'no-gem' } };
  }
  if (command.do === 'admire') return { ok: true, year: admire(year) };
  if (command.do === 'patron') {
    if (!isPatron(command.patron)) return { ok: false, problem: { code: 'unknown' } };
    return { ok: true, year: { ...year, church: { ...year.church, patron: command.patron } } };
  }
  if (command.do === 'beds') {
    if (!command.plants.every((plant) => GARDEN_PLANTS.includes(plant))) return { ok: false, problem: { code: 'bad-plan' } };
    const { [command.garden]: _, ...beds } = year.beds;
    const plants = GARDEN_PLANTS.filter((plant) => command.plants.includes(plant));
    const mixed = !plants.length || plants.length === GARDEN_PLANTS.length;
    return { ok: true, year: { ...year, beds: mixed ? beds : { ...beds, [command.garden]: plants } } };
  }
  const field = year.fields[command.field];
  if (!field) return { ok: false, problem: { code: 'unknown' } };
  const { plan } = command;
  if (plan.length !== 3 || !plan.every((turn) => TURNS.includes(turn))) {
    return { ok: false, problem: { code: 'bad-plan' } };
  }
  const next: Field = { ...field, plan: [plan[0], plan[1], plan[2]] };
  return { ok: true, year: { ...year, fields: { ...year.fields, [field.id]: next } } };
}

export interface Passed {
  readonly year: Year;
  readonly events: readonly YearEvent[];
}

/**
 * Lets time pass. `seconds` is game time: multiply by the speed first, and pass 0 while paused,
 * so new fields and granted wishes show at once.
 */
export function pass(year: Year, farm: Farm, seconds: number): Passed {
  let clock = year.seconds + Math.max(0, seconds);
  if (clock < nextStop(year) - SLACK && !hasNews(year, farm)) {
    return { year: clock === year.seconds ? year : { ...year, seconds: clock }, events: [] };
  }
  const draft = thaw(year);
  const events: YearEvent[] = [];
  notice(draft, farm, events);
  noticeFeast(draft, farm, events);
  noticeTrader(draft, events);
  sew(draft, farm, events);
  for (let stop = nextStop(draft); clock >= stop - SLACK; stop = nextStop(draft)) {
    const mark = nextMark(draft);
    draft.seconds = stop;
    if (stop >= mark - SLACK) {
      if (draft.days < DAYS_PER_MONTH) {
        liveDay(draft, farm, events);
      } else {
        clock = Math.max(0, clock - SECONDS_PER_MONTH);
        draft.seconds = 0;
        beginMonth(draft, farm, events);
      }
    }
    noticeFeast(draft, farm, events);
    noticeTrader(draft, events);
    sew(draft, farm, events);
  }
  draft.seconds = clock;
  return { year: draft, events };
}

/** Keeps the days the same however the seconds are sliced. */
const SLACK = 1e-6;

/** The second of the month when something happens next: the end of a day, or of the month. */
function nextMark({ days }: Pick<Year, 'days'>): number {
  if (days >= DAYS_PER_MONTH) return SECONDS_PER_MONTH;
  return DAYLIGHT.from + ((DAYLIGHT.to - DAYLIGHT.from) * (days + 1)) / DAYS_PER_MONTH;
}

/** The next mark, or the next moment when a feast may start or end. */
function nextStop(year: Pick<Year, 'days' | 'seconds'>): number {
  return Math.min(nextMark(year), nextTurn(year.seconds, SLACK));
}

function thaw(year: Year): Draft {
  return {
    ...year,
    fields: Object.fromEntries(Object.entries(year.fields).map(([id, f]) => [id, { ...f }])),
    lots: year.lots.map((lot) => ({ ...lot })),
  };
}

const sameArea = (a: number, b: number): boolean => Math.abs(a - b) < 1e-6;

const isNewField = (year: Year, piece: Farm['pieces'][number]): boolean => {
  const known = year.fields[piece.id];
  // After an undo an id may come back as another field, and then it is another land.
  return piece.type === 'field' && (!known || (known.gone === true && !sameArea(known.area, piece.area)));
};
/** A side was pulled, or it is back in place: what grows there goes on. */
const isOtherSize = (year: Year, piece: Farm['pieces'][number]): boolean => {
  const known = year.fields[piece.id];
  return piece.type === 'field' && known !== undefined && (known.gone === true || !sameArea(known.area, piece.area));
};
const takenDown = (year: Pick<Year, 'fields'>, farm: Farm): Field[] => Object.values(year.fields).filter((f) => !f.gone && !farm.pieces.some((p) => p.id === f.id));

const isNewChurch = (year: Year, farm: Farm): boolean => !year.church.founded && farm.pieces.some((p) => p.type === 'church');

function hasNews(year: Year, farm: Farm): boolean {
  return (
    feastAt(year, farm) !== year.feast ||
    traderIsHere(year) !== (year.trader !== null) ||
    storeIsOpen(year, farm) !== (year.store !== null) ||
    isNewChurch(year, farm) ||
    farm.pieces.some((piece) => isNewField(year, piece) || isOtherSize(year, piece)) ||
    takenDown(year, farm).length > 0 ||
    housesMoved(year, farm) ||
    toSew(year, farm) ||
    newlyOpen(year, farm).length > 0 ||
    householdsOf(year, farm).some((h) => (h.neighbour ?? year).wishes.some((wish) => isGranted(wish, year, h.farm)))
  );
}

/** Houses after the first, in the order they were built. */
const newHouses = (farm: Farm): PieceId[] => farm.pieces.filter((p) => p.type === 'house').slice(1).map((p) => p.id);

function housesMoved(year: Year, farm: Farm): boolean {
  if (!year.families.length) return false;
  const houses = newHouses(farm);
  const lived = year.families.map((f) => f.house);
  return lived.some((house) => house && !houses.includes(house)) || (lived.includes(null) && houses.some((h) => !lived.includes(h)));
}

/** Families move into the houses the player gives them. If a house is undone, its family waits for another. */
function moveIn(draft: Draft, farm: Farm, events: YearEvent[]): void {
  if (!housesMoved(draft, farm)) return;
  const houses = newHouses(farm);
  const was = draft.families.filter((f) => f.since === null).map((f) => f.name);
  const kept = draft.families.map((f) => (f.house && !houses.includes(f.house) ? { ...f, house: null } : f));
  const free = houses.filter((h) => !kept.some((f) => f.house === h));
  draft.families = kept.map((f) => {
    const house = f.house ?? free.shift() ?? null;
    if (f.house || !house) return f;
    if (f.since !== null) return { ...f, house };
    events.push({ kind: 'arrived', family: f.name, ...(f.couple ? { couple: f.couple } : {}) });
    for (const [food, amount] of Object.entries(VILLAGE.supplies)) store(draft.lots, farm, food as Food, amount);
    return { ...f, house, since: draft.months };
  });
  for (const f of draft.families) if (f.couple && f.house && was.includes(f.name)) moveOut(draft, f.couple, f.name);
  // Whoever arrives knows a trade, so what they wish for may just have opened.
  open(draft, farm, events);
  askNeighbours(draft, farm, events, (since) => since === draft.months);
}

/** One wish at a time for each neighbour. */
function askNeighbours(draft: Draft, farm: Farm, events: YearEvent[], when: (since: number) => boolean): void {
  for (const { neighbour, farm: own } of householdsOf(draft, farm)) {
    if (!neighbour || !when(neighbour.since ?? 0)) continue;
    const wish = nextWish(draft, neighbour, own);
    if (!wish) continue;
    draft.families = draft.families.map((f) => (f.name === neighbour.name ? { ...f, wishes: [wish] } : f));
    events.push({ kind: 'wish', wish, family: neighbour.name });
  }
}

/** Catches up with what the player built since the last call. */
function notice(draft: Draft, farm: Farm, events: YearEvent[]): void {
  for (const { id } of takenDown(draft, farm)) draft.fields[id]!.gone = true;
  for (const { id, wet = false } of farm.pieces) {
    const known = draft.fields[id];
    // Carried to the low ground, or away from it.
    if (known && (known.wet ?? false) !== wet) known.wet = wet;
  }
  for (const piece of farm.pieces) {
    if (!isNewField(draft, piece)) {
      if (!isOtherSize(draft, piece)) continue;
      const { gone: _, ...known } = draft.fields[piece.id]!;
      draft.fields[piece.id] = { ...known, area: piece.area };
      continue;
    }
    const others = fieldsOf(draft, farm).filter((field) => field.id !== piece.id).length;
    const field = { ...newField(piece.id, piece.area, others, piece.wet) };
    draft.fields[piece.id] = field;
    start(draft, field, events);
  }
  if (isNewChurch(draft, farm)) {
    draft.church = { ...draft.church, founded: true };
    events.push({ kind: 'founded' });
  }
  moveIn(draft, farm, events);
  if (storeIsOpen(draft, farm) !== (draft.store !== null)) draft.store = draft.store ? null : { sold: [] };
  open(draft, farm, events);
  const homes = householdsOf(draft, farm);
  for (const { neighbour, farm: own } of homes) {
    if (!neighbour) continue;
    const met = neighbour.wishes.filter((wish) => isGranted(wish, draft, own));
    if (!met.length) continue;
    const left = { wishes: neighbour.wishes.filter((w) => !met.includes(w)), granted: [...neighbour.granted, ...met] };
    draft.families = draft.families.map((f) => (f.name === neighbour.name ? { ...f, ...left } : f));
    for (const wish of met) events.push({ kind: 'granted', wish, family: neighbour.name });
  }
  for (const wish of draft.wishes) {
    if (!isGranted(wish, draft, homes[0]!.farm)) continue;
    draft.wishes = draft.wishes.filter((w) => w !== wish);
    draft.granted = [...draft.granted, wish];
    events.push({ kind: 'granted', wish });
  }
}

/** What the village now knows how to build. */
function open(draft: Draft, farm: Farm, events: YearEvent[]): void {
  const pieces = newlyOpen(draft, farm);
  if (!pieces.length) return;
  draft.unlocked = [...draft.unlocked, ...pieces];
  // What already stands is no news.
  const news = pieces.filter((type) => !farm.pieces.some((p) => p.type === type));
  if (news.length) events.push({ kind: 'unlocked', pieces: news });
}

/** Counts whatever there is more of than before. */
function countNew(draft: Draft, before: Readonly<Partial<Record<Food, number>>>): void {
  for (const [food, amount] of Object.entries(stockOf(draft)) as [Food, number][]) gather(draft, food, amount - (before[food] ?? 0));
}

function start(draft: Draft, field: FieldDraft, events: YearEvent[]): void {
  const takeManure = (wanted: number): boolean => {
    if (draft.manure < wanted) return false;
    draft.manure -= wanted;
    return true;
  };
  const ripe = startStage(field, monthOf(draft.months), farmYearOf(draft.months), takeManure);
  if (ripe) events.push({ kind: 'ripe', field: field.id, crop: ripe });
}

/** Only the fields standing now. */
function fieldsOf(draft: Draft, farm: Farm): FieldDraft[] {
  return farm.pieces.flatMap((p) => (p.type === 'field' ? (draft.fields[p.id] ?? []) : []));
}

function liveDay(draft: Draft, given: Farm, events: YearEvent[]): void {
  const farm = improved(draft, given);
  const month = monthOf(draft.months);
  const fields = fieldsOf(draft, farm);

  announceCare(draft, events);
  const found = findAt(draft, householdsOf(draft, farm));
  if (found) {
    draft.gems = { ...draft.gems, kept: draft.gems.kept + 1, fresh: true, last: draft.months };
    events.push({ kind: 'diamond', ...found });
  }
  if (draft.wedding?.at === draft.months && draft.days === WEDDING_DAY) events.push({ kind: 'wedding', wedding: draft.wedding });
  rearrange(draft.lots, farm);
  const atDawn = stockOf(draft);
  workDay(draft, farm, events);
  for (const field of fields) growField(field);
  for (const { id, type, area } of farm.pieces) {
    if (type === 'garden') {
      for (const { food, plant, amount } of pickedIn(plantsOf(draft, id), area, month - 1 + draft.days / DAYS_PER_MONTH)) store(draft.lots, farm, food, amount, 0, plant);
    }
    if (type === 'pasture') store(draft.lots, farm, 'milk', area * MILK_PER_AREA);
    if (type === 'coop') store(draft.lots, farm, 'eggs', EGGS_PER_COOP);
    const tree = TREES[type];
    if (tree?.bears.includes(month)) store(draft.lots, farm, tree.fruit, tree.perDay);
  }
  if (PEPPERS.months.includes(month) && farm.pieces.some((p) => p.type === 'house')) store(draft.lots, farm, 'pepper', PEPPERS.wild, 0, 'cumari');
  noticeFull(draft, farm, events);
  countNew(draft, atDawn);
  const picked = stockOf(draft);
  craftDay(draft, farm, events);
  pamonhadaDay(draft, farm, events);
  countNew(draft, picked);
  haveMeals(draft, fields);
  useOld(draft, farm, age(draft.lots, farm, draft.goods.salt > 0));

  draft.days += 1;
  for (const field of fields) start(draft, field, events);
  notice(draft, farm, events);
}

function workDay(draft: Draft, farm: Farm, events: YearEvent[]): void {
  const homes = householdsOf(draft, farm).map((home) => {
    const own = yearFor(draft, home);
    return { job: fieldAtWork(own, home.farm), routine: dayRoutine(own, home.farm), helps: mutiraoAt(own, home.farm) };
  });
  if (draft.days === VILLAGE.mutirao[0]) {
    const helped = homes.find((h) => !h.job && h.helps)?.helps;
    if (helped) events.push({ kind: 'mutirao', field: helped });
  }
  const builders = homes.flatMap((h) => h.routine.filter((a) => a.task === 'build')).length;
  if (builders) {
    if (draft.days === CHURCH.days[0]) events.push({ kind: 'church-day' });
    raiseChurch(draft, builders * CHURCH.hand, events);
  }
  for (const { job, routine } of homes) {
    if (!job) continue;
    const { id } = job.field;
    const helpers = homes.flatMap((h) => (h.routine === routine ? [] : h.routine.filter((a) => a.at === id)));
    workFieldOf(draft, farm, events, job, workDone([...routine, ...helpers], job.task, farm));
  }
}

function raiseChurch(draft: Draft, amount: number, events: YearEvent[]): void {
  const { church, ready } = raise(draft.church, amount);
  draft.church = church;
  for (const part of ready) events.push({ kind: 'raised', part });
}

function workFieldOf(draft: Draft, farm: Farm, events: YearEvent[], job: NonNullable<ReturnType<typeof fieldAtWork>>, work: number): void {
  const field = draft.fields[job.field.id]!;
  const { crop, yield: amount } = field;
  const taken = workField(field, work);
  if (!crop) return;
  if (taken > 0) store(draft.lots, farm, crop, taken);
  if (job.task === 'sow' && field.stage === 'growing') {
    events.push({ kind: 'sown', field: field.id, crop });
  }
  if (job.task === 'harvest' && field.stage === 'idle') {
    events.push({ kind: 'harvested', field: field.id, crop, amount });
  }
}

/** Food is made where someone spent the day, and where water does the work. */
function craftDay(draft: Draft, farm: Farm, events: YearEvent[]): void {
  const hands = new Set(householdsOf(draft, farm).flatMap((h) => dayRoutine(yearFor(draft, h), h.farm)).flatMap((a) => (a.task === 'make' && a.at ? [a.at] : [])));
  leatherDay(draft, farm, hands, (home) => !fieldAtWork(yearFor(draft, home), home.farm), events);
  for (const { id, type } of farm.pieces) {
    const craft = CRAFTS[type];
    if (!craft || !(craft.alone || hands.has(id))) continue;
    const batch = makeFood(draft, farm, type);
    if (!batch) continue;
    tell(draft, batch, events);
    if (type === 'smokehouse' && draft.days === craft.days![0]) events.push({ kind: 'pig-day' });
  }
  for (const batch of makeAtHome(draft, farm, householdsOf(draft, farm))) tell(draft, batch, events);
  for (const batch of riceDay(draft, farm, householdsOf(draft, farm))) tell(draft, batch, events);
  for (const batch of fishDay(draft, farm, householdsOf(draft, farm))) tell(draft, batch, events);
}

/** The first of each thing is news, and so is the first jar of each kind. */
function tell(draft: Draft, { food, jars }: Batch, events: YearEvent[]): void {
  const isFirst = !draft.made.includes(food);
  if (isFirst) {
    draft.made = [...draft.made, food];
    events.push({ kind: 'first-made', food });
  }
  for (const jar of jars) {
    // The first pot of sweets already has its own news.
    if (!isFirst && !draft.jars.includes(jar)) events.push({ kind: 'first-jar', jar });
    if (draft.jars[0] !== jar) draft.jars = [jar, ...draft.jars.filter((j) => j !== jar)];
  }
}

/** A few rows of green ears turn into pamonha, by as many hands as came. */
function pamonhadaDay(draft: Draft, farm: Farm, events: YearEvent[]): void {
  const party = pamonhadaAt(draft, farm);
  const field = party && draft.fields[party.field];
  if (!field) return;
  if (draft.days === PAMONHADA.days[0]) events.push({ kind: 'pamonhada', house: party.house });
  const hands = householdsOf(draft, farm).flatMap((h) => dayRoutine(yearFor(draft, h), h.farm)).filter((a) => a.task === 'pamonhada').length;
  const ears = greenEars(field, hands);
  if (ears <= 0) return;
  field.sown *= 1 - ears / yieldOf(field);
  store(draft.lots, farm, 'pamonha', ears);
  if (draft.made.includes('pamonha')) return;
  draft.made = [...draft.made, 'pamonha'];
  events.push({ kind: 'first-made', food: 'pamonha' });
}

function noticeFull(draft: Draft, farm: Farm, events: YearEvent[]): void {
  draft.full = farm.pieces.flatMap((paiol) => {
    if (paiol.type !== 'paiol') return [];
    const fill = amountOf(draft.lots, undefined, paiol.id) / capacityOf(paiol);
    const known = draft.full.includes(paiol.id);
    if (!known && fill > 1 - 1e-6) events.push({ kind: 'paiol-full', paiol: paiol.id });
    return fill > (known ? FULL_AGAIN : 1 - 1e-6) ? [paiol.id] : [];
  });
}

const WAITING = (Object.keys(CROPS) as Crop[]).filter((crop) => CROPS[crop].waits);

/** When the farm falls short, neighbours and the woods fill the plate: a simpler table, no hunger. */
function haveMeals(draft: Draft, fields: readonly FieldDraft[]): void {
  const wanted = membersOf(draft.family, draft.months).length;
  for (const crop of WAITING) {
    if (amountOf(draft.lots, crop) >= 1) continue;
    const ripe = fields.find((field) => field.stage === 'waiting' && field.crop === crop);
    // What waits in the ground lives only in the house once taken, so no farm is needed to place it.
    if (!ripe) continue;
    const taken = pull(ripe, FIELD_BASKET);
    gather(draft, crop, taken);
    store(draft.lots, { pieces: [] }, crop, taken);
  }
  const { eaten, kinds } = eat(draft.lots, wanted);
  const guests = draft.families.reduce((sum, f) => sum + (f.house ? membersOf(f, draft.months).length : 0), 0);
  // The river is for everyone, and its fish goes with the meal without sparing any of it.
  const fish = amountOf(draft.lots, 'fish');
  takeOut(draft.lots, 'fish', Math.min(fish, (wanted + guests) * FISHING.bite));
  const { meals } = draft;
  draft.meals = {
    kinds: [...new Set([...meals.kinds, ...kinds, ...(fish > 0 ? ['fish' as const] : [])])],
    eaten: meals.eaten + eaten,
    wanted: meals.wanted + wanted,
  };
  // Neighbours cook what they grow, and share in what is left over.
  const spare = amountOf(draft.lots) - amountOf(draft.lots, 'fish') - wanted * VILLAGE.reserve;
  if (guests && spare > 0) eat(draft.lots, Math.min(guests * VILLAGE.share, spare));
}

/** Old food goes to the pigs, and from them to the soil. Without pigs it goes straight there. */
function useOld(draft: Draft, farm: Farm, old: number): void {
  const sties = farm.pieces.filter((p) => p.type === 'pigsty').length;
  if (sties > 0) draft.feed += old;
  else draft.manure += old;
  const eaten = Math.min(draft.feed, sties * PIGS.eat);
  draft.feed = Math.min(HEAP, draft.feed - eaten);
  draft.manure = Math.min(HEAP, draft.manure + eaten * PIGS.manure);
}

function beginMonth(draft: Draft, farm: Farm, events: YearEvent[]): void {
  draft.months += 1;
  draft.days = 0;
  if (draft.store) draft.store = { sold: [] };
  if (draft.goods.salt > 0) draft.goods = { ...draft.goods, salt: draft.goods.salt - 1 };
  const month = monthOf(draft.months);
  draft.lastMeals = draft.meals;
  draft.meals = NO_MEALS;
  events.push({ kind: 'month', month, table: tableLevel(draft.lastMeals) });
  for (const { family } of householdsOf(draft, farm)) {
    for (const person of family.people) {
      if (person.born !== draft.months || person.left !== undefined) continue;
      const midwife = midwifeOf(draft);
      events.push({ kind: 'born', family: family.name, person, ...(midwife ? { midwife: midwife.person } : {}) });
    }
  }
  celebrate(draft, farm, events);
  for (const field of fieldsOf(draft, farm)) {
    if (month === 10) turnYear(field);
    start(draft, field, events);
  }
  const table = tableLevel(draft.lastMeals);
  liveBetter(draft, farm, table, events);
  const offers = newOffers(draft, table !== 'simple');
  if (offers.length) {
    draft.offers = offers;
    events.push({ kind: 'offer', names: offers });
  }
  askNeighbours(draft, farm, events, () => true);
  const wishes = newWishes(draft, householdsOf(draft, farm)[0]!.farm);
  draft.wishes = [...draft.wishes, ...wishes];
  for (const wish of wishes) events.push({ kind: 'wish', wish });
  notice(draft, farm, events);
}

/** A month at the table counts for everyone who already lives here, and may take a family a step up. */
function liveBetter(draft: Draft, farm: Farm, table: TableLevel, events: YearEvent[]): void {
  const good = table === 'simple' ? 0 : 1;
  const plenty = table === 'plenty' ? 1 : 0;
  draft.goodMonths += good;
  draft.plentyMonths += plenty;
  draft.families = draft.families.map((f) => (f.house ? { ...f, goodMonths: f.goodMonths + good, plentyMonths: f.plentyMonths + plenty } : f));
  for (const home of householdsOf(draft, farm)) {
    const standing = nextStep(draft, home);
    if (!standing) continue;
    const { neighbour } = home;
    if (neighbour) draft.families = draft.families.map((f) => (f.name === neighbour.name ? { ...f, standing } : f));
    else draft.standing = standing;
    events.push({ kind: 'step', standing, ...(neighbour ? { family: neighbour.name } : {}) });
  }
}

/** The store opens as soon as it has walls and someone who knows the trade. */
const storeIsOpen = (year: Year, farm: Farm): boolean => hasTrade(year, farm, 'shopkeeper');

function noticeTrader(draft: Draft, events: YearEvent[]): void {
  const here = traderIsHere(draft);
  if (here === (draft.trader !== null)) return;
  draft.trader = here ? { sold: [] } : null;
  if (here) events.push({ kind: 'trader' });
}

function noticeFeast(draft: Draft, farm: Farm, events: YearEvent[]): void {
  const feast = feastAt(draft, farm);
  if (feast === draft.feast) return;
  draft.feast = feast;
  if (!feast) return;
  events.push({ kind: 'feast', feast });
  if (feast === 'quermesse' && draft.church.gave !== farmYearOf(draft.months)) {
    raiseChurch(draft, giftOf(draft), events);
    draft.church = { ...draft.church, gave: farmYearOf(draft.months) };
  }
  if (feast !== 'sao-joao') return;
  events.push({ kind: 'portrait', year: farmYearOf(draft.months) + 1 });
  if (draft.neighbours || tableLevel(draft.lastMeals) === 'simple') return;
  draft.neighbours = true;
  events.push({ kind: 'neighbours' });
}

/** Area of a polygon on the ground, for `Placed.area`. */
export function areaOf(points: readonly { readonly x: number; readonly z: number }[]): number {
  let twice = 0;
  points.forEach((a, i) => {
    const b = points[(i + 1) % points.length]!;
    twice += a.x * b.z - b.x * a.z;
  });
  return Math.abs(twice) / 2;
}
