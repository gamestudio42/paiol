import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  applyToYear, createYear, dateOf, householdsOf, NEWCOMERS, PAMONHADA, pamonhadaAt, pass, routineOf, SECONDS_PER_MONTH, skiesOf, stockOf, yearFor,
  type Farm, type Neighbour, type Placed, type Plan, type Year, type YearEvent,
} from '../src/index';

const piece = (id: string, type: string, area = 4, more: Partial<Placed> = {}): Placed => ({ id, type, area, x: 0, z: 0, ...more });
const house = piece('p1', 'house', 35);
const field = piece('p2', 'field', 77, { home: 'p1' });
const farm: Farm = { pieces: [house, field, piece('p3', 'paiol', 20.7), piece('p6', 'garden', 60), piece('p7', 'coop', 10), piece('p8', 'banana')] };

const neighbour = (name: string, id: string): Neighbour => ({ ...NEWCOMERS.find((n) => n.name === name)!, house: id, since: 0, wishes: [], granted: [], standing: 'new', goodMonths: 0, plentyMonths: 0 });

/** Lives until this month and day, counted from the first October. */
function until(year: Year, land: Farm, months: number, day: number, step = 1): { year: Year; events: YearEvent[] } {
  const events: YearEvent[] = [];
  while (year.months < months || (year.months === months && year.days < day)) {
    const passed = pass(year, land, step);
    year = passed.year;
    events.push(...passed.events);
  }
  return { year, events };
}
const planned = (year: Year, land: Farm, plan: Plan, id = 'p2'): Year => {
  const done = applyToYear(pass(year, land, 0).year, { do: 'plan', field: id, plan });
  assert.ok(done.ok);
  return done.year;
};
const FEBRUARY = 4;
const at = (year: Year, share: number): Year => ({ ...year, seconds: share * SECONDS_PER_MONTH });

test('once a year, in February, everyone goes to the house with green corn', () => {
  const { year, events } = until(createYear(), farm, FEBRUARY, PAMONHADA.days[0]);
  assert.equal(events.some((e) => e.kind === 'pamonhada'), false);
  assert.deepEqual(pamonhadaAt(year, farm), { house: 'p1', field: 'p2' });
  assert.ok(routineOf(year, farm).every((a) => a.task === 'pamonhada' && a.at === 'p1'));
  const later = until(year, farm, 12 + FEBRUARY, 0);
  assert.equal(later.events.filter((e) => e.kind === 'pamonhada').length, 1);
  assert.deepEqual(later.events.filter((e) => e.kind === 'first-made').map((e) => e.food), ['pamonha']);
});

test('it is eaten in the evening of the same day, and the night is for sleeping', () => {
  const { year } = until(createYear(), farm, FEBRUARY, 30);
  assert.equal(dateOf(at(year, 0.72)).light, 'dusk');
  assert.ok(routineOf(at(year, 0.72), farm).every((a) => a.task === 'pamonhada'));
  assert.ok(routineOf(at(year, 0.83), farm).every((a) => a.task === 'pamonhada'));
  assert.ok(routineOf(at(year, 0.9), farm).every((a) => a.task === 'sleep'));
  assert.ok((stockOf(year).pamonha ?? 0) > 5);
});

test('without corn in the ground there is none', () => {
  const none = until(planned(createYear(), farm, ['beans', 'corn', 'rest']), farm, FEBRUARY + 1, 0);
  assert.equal(none.events.some((e) => e.kind === 'pamonhada'), false);
  assert.equal(stockOf(none.year).pamonha, undefined);
});

test('corn sown as late as December is green in time', () => {
  const start = until(createYear(), { pieces: [house] }, 2, 5).year;
  const { events } = until(planned(start, farm, ['corn', 'beans', 'rest']), farm, FEBRUARY + 1, 0);
  assert.ok(events.some((e) => e.kind === 'pamonhada'));
});

test('the field gives a little of its corn and still fills the paiol', () => {
  const before = until(createYear(), farm, FEBRUARY, PAMONHADA.days[0]).year;
  const after = until(before, farm, FEBRUARY, 30).year;
  const kept = after.fields.p2!.sown / before.fields.p2!.sown;
  assert.ok(kept > 0.9 && kept < 1, `${kept}`);
  assert.equal(after.fields.p2!.stage, 'growing');
});

test('neighbours come too, but a field that asks for hands keeps the father', () => {
  const village: Farm = { pieces: [house, field, piece('p4', 'house', 35, { home: 'p4' }), piece('p5', 'field', 60, { home: 'p4' })] };
  const start: Year = { ...createYear(), families: [neighbour('Conceição', 'p4')] };
  const { year } = until(planned(start, village, ['beans', 'corn', 'rest'], 'p5'), village, FEBRUARY, PAMONHADA.days[0]);
  const busy: Year = { ...year, fields: { ...year.fields, p5: { ...year.fields.p5!, stage: 'harvest', crop: 'beans', sown: 1, done: 0.1, yield: 100 } } };
  const [first, second] = householdsOf(busy, village).map((home) => routineOf(yearFor(busy, home), home.farm));
  assert.ok(first!.every((a) => a.task === 'pamonhada' && a.at === 'p1'));
  assert.deepEqual(second!.filter((a) => a.task !== 'pamonhada').map((a) => a.who), ['father']);
  assert.ok(second!.every((a) => a.task !== 'pamonhada' || a.at === 'p1'));
});

test('another house has it the next year, when more than one has corn', () => {
  const corn = { ...createYear(), months: FEBRUARY, days: 25 };
  const village: Farm = { pieces: [house, field, piece('p4', 'house', 35), piece('p5', 'field', 60, { home: 'p4' })] };
  const green = { ...pass(createYear(), farm, 0).year.fields.p2!, stage: 'growing', crop: 'corn', growth: 0.8, sown: 1 } as const;
  const fields = { p2: green, p5: { ...green, id: 'p5' } };
  assert.equal(pamonhadaAt({ ...corn, fields }, village)!.house, 'p1');
  assert.equal(pamonhadaAt({ ...corn, months: 12 + FEBRUARY, fields }, village)!.house, 'p4');
});

test('slicing time differently makes the same pamonha', () => {
  const start = createYear();
  const evening = FEBRUARY * SECONDS_PER_MONTH + 240 - start.seconds;
  let a = start;
  for (let i = 0; i < evening * 2; i++) a = pass(a, farm, 0.5).year;
  const b = pass(start, farm, evening).year;
  assert.ok(stockOf(a).pamonha! > 0);
  assert.deepEqual(a.lots, b.lots);
});

test('a kept year from before the pamonha still opens and has one', () => {
  const kept = JSON.parse(JSON.stringify(until(createYear(), farm, 3, 10).year)) as Year;
  assert.ok(until(kept, farm, FEBRUARY + 1, 0).events.some((e) => e.kind === 'pamonhada'));
});

test('it does not rain on it, and February still has its rain', () => {
  for (let seed = 1; seed < 200; seed++) {
    const skies = skiesOf(seed, FEBRUARY);
    assert.equal(skies[3], 'clear');
    assert.equal(skies[4], 'clear');
    assert.ok(skies.some((sky) => sky === 'rain' || sky === 'storm'), `${seed}`);
  }
});
