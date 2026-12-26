import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createYear, fishingAt, householdsOf, isLent, isMan, monthOf, NEWCOMERS, pass, SECONDS_PER_MONTH, stockOf, tableLevel, type Farm, type Placed, type Year } from '../src/index';

const piece = (id: string, type: string, area = 4): Placed => ({ id, type, area, x: 0, z: 0 });
const farm: Farm = { pieces: [piece('p1', 'house', 35)] };
const at = (months: number, seconds: number): Year => ({ ...createYear(), months, days: Math.min(30, Math.max(0, Math.floor((seconds - 30) / 6))), seconds });

test('someone old and the children fish late in the day, and are home for supper', () => {
  let seen = 0;
  for (let months = 0; months < 24; months++) for (let seconds = 0; seconds < SECONDS_PER_MONTH; seconds += 3) {
    const year = at(months, seconds);
    for (const { elder, children } of fishingAt(year, householdsOf(year, farm))) {
      seen++;
      assert.equal(elder.person.kin, 'grandmother');
      assert.equal(children.length, 1);
      assert.ok(seconds >= 168 && seconds < 233, `${seconds}`);
    }
  }
  assert.ok(seen > 50);
});

test('nobody fishes during a feast', () => {
  const year = { ...at(8, 220), feast: 'sao-joao' as const };
  assert.equal(fishingAt(year, householdsOf(year, farm)).length, 0);
});

test('a house with a grandfather always goes', () => {
  const base = createYear();
  const homes = [{ family: base.family, neighbour: null, farm }, ...NEWCOMERS.slice(0, 11).map((family) => ({ family, neighbour: null, farm }))] as unknown as Parameters<typeof fishingAt>[1];
  for (let months = 0; months < 12; months++) {
    const there = fishingAt(at(months, 200), homes);
    if (!there.length) continue;
    assert.equal(there.length, 2);
    assert.ok(there.some(({ elder }) => isMan(elder.person) && elder.who === 'grandmother'), `${months}`);
  }
});

test('the first fried fish is news, and in Lent it is on the table every day', () => {
  let { year, events } = pass(createYear(), farm, SECONDS_PER_MONTH * 3);
  assert.equal(events.filter((e) => e.kind === 'first-made' && e.food === 'fish').length, 1);
  for (let k = 0; k < 9; k++) {
    year = pass(year, farm, SECONDS_PER_MONTH - year.seconds + 60).year;
    if (!isLent(year)) continue;
    assert.ok([2, 3].includes(monthOf(year.months)));
    assert.ok(year.meals.kinds.includes('fish'));
    assert.ok((stockOf(year).fish ?? 0) <= 10);
  }
});

test('fish goes beside the meal: the rest of the pantry stays as it would, and none of it spoils', () => {
  const rich: Farm = { pieces: [...farm.pieces, piece('g', 'garden', 60), piece('f', 'field', 48), piece('c', 'coop')] };
  let { year } = pass(createYear(), rich, SECONDS_PER_MONTH * 5);
  assert.ok(isLent(year) || monthOf(year.months) === 3);
  for (let k = 0; k < 25; k++) {
    year = pass(year, rich, 6).year;
    for (const { food, used } of year.lots) if (food === 'fish') assert.ok(used < 0.9, `${used}`);
  }
  assert.ok(Math.abs(year.meals.eaten - year.meals.wanted) < 1e-6);
});

test('fish alone does not make a table more varied', () => {
  assert.equal(tableLevel({ kinds: ['corn', 'beans', 'fish'], eaten: 4, wanted: 4 }), 'simple');
  assert.equal(tableLevel({ kinds: ['corn', 'beans', 'greens', 'fish'], eaten: 4, wanted: 4 }), 'good');
});
