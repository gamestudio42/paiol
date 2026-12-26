import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PALETTE, PIECES } from '../../sim/src/index';
import { createYear, isOpen, needsOf, NEWCOMERS, nextUnlocks, pass, SECONDS_PER_MONTH, TRADES, unlockOld, UNLOCKS, type Farm, type Neighbour, type Placed, type Trade, type Year, type YearEvent } from '../src/index';
import { comfortsOf, nextWish } from '../src/families';
import { CROPS, CRAFTS, STEPS, TREES } from '../src/numbers';

const piece = (id: string, type: string, area = 4, more: Partial<Placed> = {}): Placed => ({ id, type, area, x: 0, z: 0, ...more });
const house = piece('p1', 'house', 35);
const farmWith = (...pieces: Placed[]): Farm => ({ pieces: [house, ...pieces] });
const live = (year: Year, farm: Farm, months: number): { year: Year; events: YearEvent[] } => {
  const events: YearEvent[] = [];
  const until = year.months + months;
  while (year.months < until) {
    const passed = pass(year, farm, Math.min(4, SECONDS_PER_MONTH - year.seconds));
    year = passed.year;
    events.push(...passed.events);
  }
  return { year, events };
};
const opened = (events: readonly YearEvent[]): string[] => events.flatMap((e) => (e.kind === 'unlocked' ? e.pieces : []));

test('every rule speaks of pieces, foods and trades that exist', () => {
  const foods = new Set<string>(['fruit', 'eggs', 'milk', 'greens', ...Object.keys(CROPS), ...Object.values(CRAFTS).map((c) => c.makes), ...Object.values(TREES).map((t) => t.fruit)]);
  for (const [type, { needs, or }] of Object.entries(UNLOCKS)) {
    assert.ok((PALETTE as readonly string[]).includes(type), type);
    if (or) assert.ok(or in TRADES);
    for (const need of needs) {
      if ('piece' in need) assert.ok(need.piece in PIECES, need.piece);
      if ('food' in need) assert.ok(foods.has(need.food), need.food);
    }
  }
});

test('nothing goes round in circles: from the first day, every piece can be reached', () => {
  const open = new Set<string>(PALETTE.filter((type) => !(type in UNLOCKS)));
  // What each food comes from.
  const source: Record<string, readonly string[]> = { eggs: ['coop'], milk: ['pasture'], greens: ['garden'], fruit: ['mango-tree', 'orange-tree', 'banana'], corn: ['field'], cane: ['field'], flour: ['monjolo'] };
  for (let more = true; more; ) {
    more = false;
    for (const [type, { needs }] of Object.entries(UNLOCKS)) {
      if (open.has(type)) continue;
      const reach = needs.every((need) => ('piece' in need ? open.has(need.piece) : 'food' in need ? source[need.food]!.some((s) => open.has(s)) : true));
      if (reach) { open.add(type); more = true; }
    }
  }
  assert.deepEqual(PALETTE.filter((type) => !open.has(type)), []);
});

test('a field opens the paiol, and it stays open without the field', () => {
  const start = createYear();
  assert.ok(isOpen(start, 'garden') && !isOpen(start, 'paiol'));
  const { year, events } = pass(start, farmWith(piece('p2', 'field', 48)), 0);
  assert.ok(opened(events).includes('paiol'));
  const after = pass(year, farmWith(), 0);
  assert.ok(isOpen(after.year, 'paiol'));
  assert.deepEqual(opened(after.events), []);
  assert.deepEqual(opened(pass(after.year, farmWith(piece('p2', 'field', 48)), 0).events), [], 'told only once');
});

test('what was eaten counts, and what came in the ox cart does not', () => {
  const farm = farmWith(piece('p2', 'coop', 9), piece('p3', 'well', 4));
  const start = pass(createYear(), farm, 0).year;
  assert.deepEqual(start.gathered, {});
  assert.deepEqual(needsOf(start, farm, 'oven').map((p) => [p.now, p.of]), [[1, 1], [0, 20]]);
  const { year, events } = live(start, farm, 1);
  assert.ok((year.gathered.eggs ?? 0) >= 29);
  assert.equal(year.gathered.corn, undefined);
  assert.ok(opened(events).includes('oven'));
  assert.deepEqual(needsOf(year, farm, 'oven'), []);
});

test('what is closest to opening can always be worked on now', () => {
  const farm = farmWith();
  const year = createYear();
  for (const type of nextUnlocks(year, farm, 99)) {
    for (const { need } of needsOf(year, farm, type)) if ('piece' in need) assert.ok(isOpen(year, need.piece), `${type} by ${need.piece}`);
  }
  assert.equal(nextUnlocks(year, farm, 2).length, 2);
});

test('an old village keeps what it has, and nobody has to gather it all again', () => {
  const { gathered: _, unlocked: __, ...before } = createYear();
  const farm = farmWith(piece('p2', 'pasture', 80), piece('p3', 'church', 200));
  const year = unlockOld(before, farm);
  for (const type of ['church', 'pasture', 'dairy']) assert.ok(isOpen(year, type), type);
  assert.ok(!isOpen(year, 'smithy'));
  assert.deepEqual(opened(pass(year as Year, farm, 0).events), []);
});

const moved = (name: string, people = NEWCOMERS.find((n) => n.name === name)!.people): Neighbour => ({ ...NEWCOMERS.find((n) => n.name === name)!, people, house: 'h', since: 0, wishes: [], granted: [], standing: 'new', goodMonths: 0, plentyMonths: 0 });
const everything = (): Year => ({ ...createYear(), unlocked: Object.keys(UNLOCKS) });
/** All that a family asks for, one after the other. */
function asked(family: Neighbour, at: Partial<Placed>): string[] {
  const year = everything();
  const farm: Farm = { pieces: [piece('h', 'house', 35, at)] };
  const all: string[] = [];
  for (let wish = nextWish(year, family, farm); wish; wish = nextWish(year, family, farm)) {
    all.push(wish);
    family = { ...family, granted: [...family.granted, wish] };
  }
  assert.ok(comfortsOf(family, farm) >= STEPS.thriving.wishes, `${family.name} can prosper`);
  return all;
}

test('in the largo they wish for town things, and on a clearing for land and animals', () => {
  for (const { name, trade } of NEWCOMERS) {
    const town = asked(moved(name), { town: true });
    const country = asked(moved(name), { wide: true });
    const yard = asked(moved(name), {});
    for (const all of [town, country, yard]) assert.equal(all[0], TRADES[trade as Trade], 'the trade comes first');
    for (const large of ['field', 'pasture', 'pigsty', 'paiol', 'garden', 'coop', 'shed']) assert.ok(!town.includes(large), `${name} in town: ${large}`);
    for (const land of ['field', 'pasture', 'paiol', 'garden', 'coop']) assert.ok(country.includes(land), `${name} in the country: ${land}`);
    for (const land of ['field', 'pasture']) assert.ok(!yard.includes(land), `${name} by the first house: ${land}`);
    assert.notDeepEqual(town, country);
  }
  assert.ok(asked({ ...moved('Rezende'), couple: {} as Neighbour['couple'] }, { town: true }).every((w) => w !== 'dairy'));
});

test('nobody wishes for a piece that is still closed', () => {
  const farm: Farm = { pieces: [piece('h', 'house', 35, { wide: true })] };
  const wish = nextWish({ ...createYear() }, { ...moved('Rezende'), granted: ['dairy'] }, farm);
  assert.ok(wish && isOpen(createYear(), wish), String(wish));
  const { year, events } = live(createYear(), farmWith(), 12);
  assert.ok(year.wishes.length > 0);
  for (const e of events) if (e.kind === 'wish') assert.ok(isOpen(year, e.wish), e.wish);
});
