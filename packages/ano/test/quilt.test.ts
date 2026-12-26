import assert from 'node:assert/strict';
import { test } from 'node:test';
import { applyToYear, createYear, NEWCOMERS, pass, QUILT_DEEDS, SECONDS_PER_MONTH } from '../src/index';
import type { Deed, Farm, Placed, Year, YearEvent } from '../src/index';

const piece = (id: string, type: string, area = 30): Placed => ({ id, type, x: 0, z: 0, area });
const farm: Farm = { pieces: [piece('p1', 'house'), piece('p2', 'field', 80), piece('p3', 'paiol')] };
const deeds = (year: Year): Deed[] => (year.quilt ?? []).map((p) => p.deed);
const patches = (events: readonly YearEvent[]): Deed[] => events.flatMap((e) => (e.kind === 'patch' ? [e.deed] : []));

test('a new village has nothing on its quilt, and a year of work puts patches there once each', () => {
  let year = createYear();
  const told: Deed[] = [];
  assert.deepEqual(year.quilt, []);
  while (year.months < 14) {
    const passed = pass(year, farm, SECONDS_PER_MONTH / 15);
    year = passed.year;
    if (!year.months && year.days < 3) assert.deepEqual(year.quilt, []);
    told.push(...patches(passed.events));
  }
  for (const deed of ['harvest', 'sao-joao', 'folia'] as const) assert.ok(told.includes(deed), deed);
  assert.equal(new Set(told).size, told.length);
  assert.deepEqual(deeds(year), told);
  const harvest = year.quilt!.find((p) => p.deed === 'harvest')!;
  assert.ok(harvest.at! > 1 && harvest.at! < 12, String(harvest.at));
});

test('a village from before the quilt gets what it can still show, with no date', () => {
  const old: Year = { ...createYear(), months: 40, quilt: null, made: ['bread', 'cheese'], neighbours: true, families: [{ ...NEWCOMERS[0]!, house: 'p4', since: 5, wishes: [], granted: [], standing: 'thriving', goodMonths: 9, plentyMonths: 9 }] };
  const built: Farm = { pieces: [...farm.pieces, piece('p4', 'house'), piece('p5', 'atelier'), piece('p6', 'school')] };
  const { year, events } = pass(old, built, 0);
  assert.deepEqual([...deeds(year)].sort(), ['atelier', 'bread', 'cheese', 'neighbour', 'sao-joao', 'school', 'thriving']);
  assert.equal(patches(events).length, 7);
  assert.ok(year.quilt!.every((p) => p.at === null && p.fresh));
  // Taken down later, the patch stays.
  assert.deepEqual(deeds(pass(year, farm, 1).year).includes('atelier'), true);
  const seen = applyToYear(year, { do: 'admire' });
  assert.ok(seen.ok && seen.year.quilt!.every((p) => !p.fresh) && seen.year.quilt!.length === 7);
  assert.deepEqual(patches(pass(seen.year, built, 1).events), []);
});

test('whoever arrives with a baby is not a birth, and one born here is', () => {
  const nogueira = { ...NEWCOMERS[0]!, house: 'p4', since: 5, wishes: [], granted: [], standing: 'new' as const, goodMonths: 0, plentyMonths: 0 };
  const built: Farm = { pieces: [...farm.pieces, piece('p4', 'house')] };
  const at = (born: number): Year => ({ ...createYear(), months: 12, families: [{ ...nogueira, people: [{ name: 'Rosa', kin: 'mother' }, { name: 'Lia', kin: 'daughter', born }] }] });
  assert.ok(!deeds(pass(at(-2), built, 0).year).includes('baby'));
  assert.ok(!deeds(pass(at(14), built, 0).year).includes('baby'));
  assert.ok(deeds(pass(at(12), built, 0).year).includes('baby'));
});

test('the middle comes last, and does not wait for the secret', () => {
  const others = QUILT_DEEDS.filter((d) => d !== 'whole' && d !== 'secret');
  assert.equal(QUILT_DEEDS.length, 25);
  assert.equal(QUILT_DEEDS[12], 'whole');
  const sewn = (list: readonly Deed[]): Year => ({ ...createYear(), quilt: list.map((deed) => ({ deed, at: 1 })) });
  assert.ok(!deeds(pass(sewn(others.filter((d) => d !== 'bread')), farm, 0).year).includes('whole'));
  // The last of the others and the middle, at once.
  assert.deepEqual(patches(pass({ ...sewn(others.filter((d) => d !== 'bread')), made: ['bread'] }, farm, 0).events), ['bread', 'whole']);
  assert.ok(deeds(pass({ ...createYear(), gems: { kept: 0, given: 0, fresh: false, last: 9 } }, farm, 0).year).includes('secret'));
});
