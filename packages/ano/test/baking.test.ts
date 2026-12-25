import assert from 'node:assert/strict';
import { test } from 'node:test';
import { applyToYear, createYear, hasBaked, idleReason, NEWCOMERS, pass, SECONDS_PER_MONTH, stockOf, trayOf, type Farm, type Food, type Placed, type Year, type YearEvent } from '../src/index';

const piece = (id: string, type: string, area = 10, home?: string): Placed => ({ id, type, area, x: 0, z: 0, ...(home ? { home } : {}) });
const farmWith = (...pieces: Placed[]): Farm => ({ pieces: [piece('p1', 'house', 35), ...pieces] });
const live = (start: Year, farm: Farm, months: number): { year: Year; events: YearEvent[] } => {
  const events: YearEvent[] = [];
  let year = start;
  for (let i = 0; i < months * 60; i++) { const next = pass(year, farm, SECONDS_PER_MONTH / 60); year = next.year; events.push(...next.events); }
  return { year, events };
};
const withFood = (year: Year, food: Food, amount: number): Year => ({ ...year, lots: [...year.lots, { food, amount, used: 0, at: 'house' }] });

test('flour turns into bread at the bakery, and into cake and pie when there are eggs and fruit', () => {
  const farm = farmWith(piece('m', 'monjolo'), piece('b', 'bakery', 40));
  const plain = live(createYear(), farm, 3).year;
  assert.ok(plain.made.includes('bread'));
  assert.ok(!plain.made.includes('cake') && !plain.made.includes('pie'), 'no eggs and no fruit');
  const all = (y: Year): number => Object.values(stockOf(y)).reduce((a, b) => a + b, 0);
  assert.ok(all(live(createYear(), farm, 1).year) > all(live(createYear(), farmWith(piece('m', 'monjolo')), 1).year), 'baking never leaves less on the table');
  const { year, events } = live(createYear(), farmWith(piece('m', 'monjolo'), piece('b', 'bakery', 40), piece('c', 'coop'), piece('t', 'banana'), piece('u', 'banana')), 3);
  assert.ok(year.made.includes('cake') && year.made.includes('pie'));
  assert.equal(events.filter((e) => e.kind === 'first-made' && e.food === 'bread').length, 1);
});

test('the oven of a yard bakes now and then, and never without flour', () => {
  assert.ok(!live(createYear(), farmWith(piece('o', 'oven')), 2).year.made.includes('bread'));
  const { year } = live(createYear(), farmWith(piece('o', 'oven'), piece('m', 'monjolo')), 2);
  assert.ok(year.made.includes('bread'));
  assert.ok((stockOf(year).bread ?? 0) < 8);
});

test('a bakery without flour just waits', () => {
  assert.equal(idleReason(createYear(), farmWith(piece('b', 'bakery')), 'bakery'), 'needs-food');
  assert.equal(idleReason(withFood(createYear(), 'flour', 10), farmWith(piece('b', 'bakery')), 'bakery'), null);
});

test('the tray goes out only with the family that knows sweets, and something on it', () => {
  const start = withFood(createYear(), 'cake', 3);
  assert.equal(trayOf(start), null);
  assert.ok(hasBaked(start));
  const sweets = NEWCOMERS.find((n) => n.trade === 'sweets')!.name;
  const farm = farmWith(piece('h', 'house', 35, 'h'));
  const come = applyToYear({ ...start, offers: [sweets] }, { do: 'welcome', name: sweets });
  assert.ok(come.ok);
  const { year } = pass(come.year, farm, 0);
  assert.equal(trayOf(year), sweets);
  assert.equal(trayOf({ ...year, lots: [] }), null);
});
