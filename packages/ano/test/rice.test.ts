import assert from 'node:assert/strict';
import { test } from 'node:test';
import { applyToYear, createYear, householdsOf, idleReason, pass, poundingAt, routineOf, SECONDS_PER_MONTH, stockOf, type Farm, type Placed, type Plan, type Year, type YearEvent } from '../src/index';

const piece = (id: string, type: string, area = 4): Placed => ({ id, type, area, x: 0, z: 0 });
const farmWith = (...pieces: Placed[]): Farm => ({ pieces: [piece('p1', 'house', 35), ...pieces] });
const field = piece('p2', 'field', 48);
const paiol = piece('p3', 'paiol', 20.7);
/** A farm where rice is one food among others. */
const yard = [piece('p4', 'garden', 20), piece('p7', 'field', 48), piece('p8', 'coop'), piece('p6', 'pasture', 150)];

function live(year: Year, farm: Farm, months: number): { year: Year; events: YearEvent[] } {
  const passed = pass(year, farm, months * SECONDS_PER_MONTH - year.seconds);
  return { year: passed.year, events: [...passed.events] };
}
function planned(farm: Farm, plan: Plan): Year {
  const done = applyToYear(pass(createYear(), farm, 0).year, { do: 'plan', field: 'p2', plan });
  assert.ok(done.ok);
  return done.year;
}
const withFood = (year: Year, food: Year['lots'][number]['food'], amount: number): Year => ({ ...year, lots: [...year.lots, { food, amount, used: 0, at: 'house' }] });
const firsts = (events: readonly YearEvent[]): string[] => events.flatMap((e) => (e.kind === 'first-made' ? [e.food] : []));

test('rice is sown with the first rains, cut at the end of the summer and pounded at home', () => {
  const farm = farmWith(field, paiol, ...yard);
  const { year, events } = live(planned(farm, ['rice', 'beans', 'rest']), farm, 8);
  const ripe = events.slice(0, events.findIndex((e) => e.kind === 'ripe' && e.crop === 'rice')).filter((e) => e.kind === 'month');
  assert.deepEqual(ripe.at(-1), { kind: 'month', month: 3, table: ripe.at(-1)?.table });
  assert.ok((stockOf(year).rice ?? 0) > 20, 'some keeps in its husk');
  assert.ok(firsts(events).includes('white-rice'));
  assert.ok(year.lastMeals!.kinds.includes('white-rice'));
});

test('one good field gives rice for most of the year, and pudding at Christmas', () => {
  const farm = farmWith(field, paiol, ...yard);
  let year = live(planned(farm, ['rice', 'beans', 'rest']), farm, 7).year;
  for (let i = 0; i < 8; i++) {
    year = live(year, farm, 1).year;
    assert.ok(year.lastMeals!.kinds.includes('white-rice'), `month ${year.months}`);
  }
  assert.ok(year.lastMeals!.kinds.includes('rice-pudding'));
});

test('nobody eats rice in its husk', () => {
  const start = { ...createYear(), lots: [] };
  const days = pass(withFood(start, 'rice', 50), farmWith(), 20).year;
  assert.equal(stockOf(days).rice, 50);
  assert.ok(!days.meals.kinds.includes('rice'));
});

test('a harvest of rice is cut with a sickle', () => {
  const farm = farmWith(field);
  const year = planned(farm, ['rice', 'beans', 'rest']);
  const ripe: Year = { ...year, fields: { p2: { ...year.fields.p2!, stage: 'harvest', crop: 'rice', sown: 1, growth: 1, yield: 100 } } };
  assert.ok(routineOf(ripe, farm).some((a) => a.task === 'harvest' && a.tool === 'sickle'));
});

test('the pestle works some days of the month, and only with rice to pound', () => {
  const farm = farmWith();
  const at = (year: Year, days: number) => poundingAt({ ...year, days }, householdsOf(year, farm));
  const some = withFood(createYear(), 'rice', 30);
  assert.deepEqual(at(some, 6), { house: null });
  assert.equal(at(some, 20), null);
  assert.equal(at(createYear(), 6), null);
});

test('the monjolo takes the husk off by itself, also without corn to spare', () => {
  const farm = farmWith(piece('p5', 'monjolo'));
  const year = withFood({ ...createYear(), lots: [] }, 'rice', 30);
  assert.equal(idleReason(year, farm, 'monjolo'), null);
  assert.ok((stockOf(pass(year, farm, 15).year)['white-rice'] ?? 0) > 0);
});

test('the months of the feasts have rice pudding, when there is a cow', () => {
  const start = withFood({ ...createYear(), months: 8 }, 'rice', 90);
  assert.ok(firsts(pass(start, farmWith(piece('p6', 'pasture', 200)), SECONDS_PER_MONTH).events).includes('rice-pudding'));
  assert.ok(!firsts(pass(start, farmWith(), SECONDS_PER_MONTH).events).includes('rice-pudding'));
  const may = { ...start, months: 7 };
  assert.ok(!firsts(pass(may, farmWith(piece('p6', 'pasture', 200)), SECONDS_PER_MONTH * 0.8).events).includes('rice-pudding'));
});

test('a year kept before there was rice goes on without it', () => {
  const farm = farmWith(field, paiol);
  const { year, events } = live(planned(farm, ['corn', 'beans', 'cassava']), farm, 14);
  assert.equal(stockOf(year).rice ?? 0, 0);
  assert.ok(!firsts(events).some((food) => food === 'white-rice' || food === 'rice-pudding'));
});
