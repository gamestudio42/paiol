import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createYear, DAYS_PER_MONTH, feastAt, FOLIA, FOLIA_LASTS, foliaLeft, foliaRound, keepUp, songAt, wayAfter, type Ways } from '../src/index';

/** Houses on a line of points, and the road at 0,0. */
function village(places: Readonly<Record<string, readonly [number, number]>>): Ways {
  const far = (a: readonly [number, number], b: readonly [number, number]) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  return { in: (id) => far([0, 0], places[id]!), out: (id) => far([0, 0], places[id]!), between: (a, b) => far(places[a]!, places[b]!) };
}
const PER_METRE = 1 / 1.8;
const lasts = (round: string[], ways: Ways) => (ways.in(round[0]!) + wayAfter(round, ways)) * PER_METRE + round.length * FOLIA.song;
/** Up to eleven neighbours, spread far and near. */
const CROWD = Object.fromEntries(Array.from({ length: 12 }, (_, i) => [`h${i}`, [((i * 37) % 60) - 30, 6 + ((i * 23) % 50)] as const]));

test('the folia has the end of December and the first dawn of January, and no more', () => {
  const year = createYear();
  const at = (months: number, seconds: number) => ({ ...year, months, days: DAYS_PER_MONTH - 1, seconds });
  assert.ok(Math.abs(foliaLeft(at(2, 232.5)) - FOLIA_LASTS) < 1e-6);
  assert.equal(foliaLeft(at(3, 10)), 20);
  for (const seconds of [30, 100, 210, 299]) assert.equal(foliaLeft(at(3, seconds)), 0);
  for (let seconds = 233; seconds < 330; seconds++) {
    const now = seconds < 300 ? at(2, seconds) : at(3, seconds - 300);
    assert.equal(foliaLeft(now) > 0, feastAt(now, { pieces: [] }) === 'folia', `${seconds}`);
  }
});

test('a house alone has the folia every year, for as long as there is time', () => {
  const ways = village({ a: [20, 30] });
  for (const year of [0, 1, 2]) assert.deepEqual(foliaRound(['a'], ways, year * 12 + 2, PER_METRE, FOLIA_LASTS), ['a']);
  assert.ok(songAt(['a'], ways, PER_METRE, 80) > 50);
});

test('any village fits in the night, and every house gets its turn', () => {
  for (let n = 1; n <= 12; n++) {
    const houses = Object.keys(CROWD).slice(0, n);
    const ways = village(CROWD);
    const seen = new Set<string>();
    for (let year = 0; year < n; year++) {
      const round = foliaRound(houses, ways, year * 12 + 2, PER_METRE, FOLIA_LASTS);
      assert.equal(new Set(round).size, round.length);
      assert.ok(round.length && lasts(round, ways) + FOLIA.spare <= FOLIA_LASTS, `${n} houses, year ${year}`);
      // January is still the same folia.
      assert.deepEqual(foliaRound(houses, ways, year * 12 + 3, PER_METRE, FOLIA_LASTS), round);
      for (const id of round) seen.add(id);
    }
    assert.equal(seen.size, n);
  }
});

test('with less time the last doors are left out', () => {
  const ways = village(CROWD);
  const round = Object.keys(CROWD).slice(0, 5);
  assert.deepEqual(keepUp(round, ways, PER_METRE, 1e4), round);
  const short = keepUp(round, ways, PER_METRE, 60);
  assert.ok(short.length < 5);
  assert.deepEqual(short, round.slice(0, short.length));
  assert.equal(keepUp(round, ways, PER_METRE, 0).length, 1);
});
