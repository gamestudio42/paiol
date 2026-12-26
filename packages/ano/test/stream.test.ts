import assert from 'node:assert/strict';
import { test } from 'node:test';
import { applyToYear, createYear, DIAMOND, householdsOf, isMan, pass, SECONDS_PER_MONTH, washingAt, yieldOf, type Farm, type Placed, type Year } from '../src/index';

const piece = (id: string, type: string, area = 4, more: Partial<Placed> = {}): Placed => ({ id, type, area, x: 0, z: 0, ...more });
const farmWith = (...pieces: Placed[]): Farm => ({ pieces: [piece('p1', 'house', 35), ...pieces] });
const grown = (year: Year, id: string): Year['fields'][string] => ({ ...year.fields[id]!, stage: 'growing', crop: 'rice', sown: 1, growth: 1, before: 'rice' });

test('rice gives more on the low ground, and any other field stays as it was', () => {
  const farm = farmWith(piece('p2', 'field', 48), piece('p3', 'field', 48, { wet: true }));
  const { year } = pass(createYear(), farm, 0);
  assert.equal(year.fields.p2!.wet, undefined);
  assert.deepEqual(year.fields.p2!.plan, ['corn', 'beans', 'cassava']);
  assert.deepEqual(year.fields.p3!.plan, ['rice', 'rice', 'rice']);
  assert.ok(yieldOf(grown(year, 'p3')) > yieldOf(grown(year, 'p2')) * 1.3);
});

test('rice never tires the low ground', () => {
  const farm = farmWith(piece('p2', 'field', 40), piece('p3', 'field', 40, { wet: true }));
  const { year } = pass(createYear(), farm, SECONDS_PER_MONTH * 34);
  assert.equal(year.fields.p3!.grew, 'rice');
  assert.equal(year.fields.p3!.soil, 1);
});

test('a field from an older game learns where it is', () => {
  const dry = pass(createYear(), farmWith(piece('p2', 'field', 48)), 0).year;
  const { year } = pass(dry, farmWith(piece('p2', 'field', 48, { wet: true })), 40);
  assert.equal(year.fields.p2!.wet, true);
  assert.deepEqual(year.fields.p2!.plan, dry.fields.p2!.plan);
});

test('women wash on dry days, and nobody at any other time', () => {
  const farm = farmWith();
  let seen = 0;
  for (let months = 0; months < 24; months++) for (let days = 0; days < 30; days++) {
    const year = { ...createYear(), months, days, seconds: 30 + days * 6 };
    for (const { washes } of washingAt(year, householdsOf(year, farm))) { seen++; assert.ok(!isMan(washes.person)); assert.ok((days >= 5 && days < 11) || (days >= 20 && days < 27)); }
  }
  assert.ok(seen > 60);
});

test('a diamond is rare, and never two close together', () => {
  const farm = farmWith();
  let found = 0;
  const games = 40;
  for (let seed = 1; seed <= games; seed++) {
    const months = pass(createYear(undefined, seed), farm, SECONDS_PER_MONTH * 12).events.filter((e) => e.kind === 'diamond').length;
    let { year } = pass(createYear(undefined, seed), farm, 0);
    const at: number[] = [];
    for (let i = 0; i < 60; i++) {
      const passed = pass(year, farm, SECONDS_PER_MONTH);
      if (passed.events.some((e) => e.kind === 'diamond')) at.push(i);
      year = passed.year;
      if (year.gems.fresh) { const done = applyToYear(year, { do: 'gem', choice: 'keep' }); assert.ok(done.ok); year = done.year; }
    }
    assert.ok(months <= 1);
    assert.ok(at.every((m, i) => !i || m - at[i - 1]! >= DIAMOND.gap));
    assert.equal(year.gems.kept, at.length);
    found += at.length;
  }
  console.log(`${found} diamonds in ${games} games of five years`);
  assert.ok(found > games * 0.4 && found < games * 2);
});

test('it is sold, or given to the saint, only once', () => {
  const year = { ...createYear(), gems: { kept: 1, given: 0, fresh: true, last: 3 } };
  const sold = applyToYear(year, { do: 'gem', choice: 'sell' });
  assert.ok(sold.ok);
  assert.equal(sold.year.goods.coins, year.goods.coins + DIAMOND.coins);
  assert.ok(!applyToYear(sold.year, { do: 'gem', choice: 'sell' }).ok);
  const given = applyToYear({ ...year, church: { ...year.church, founded: true } }, { do: 'gem', choice: 'give' });
  assert.ok(given.ok);
  assert.equal(given.year.gems.given, 1);
  assert.ok(given.year.church.work > 0);
});
