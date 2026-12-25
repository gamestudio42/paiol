import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ageOf, applyToYear, createYear, headOf, householdsOf, membersOf, NEWCOMERS, pass, peopleFrom, routineOf, SECONDS_PER_MONTH, TRADES, yearFor } from '../src/index';
import type { Farm, Neighbour, Placed, Year } from '../src/index';

const piece = (id: string, type: string, area = 30, more: Partial<Placed> = {}): Placed => ({ id, type, x: 0, z: 0, area, ...more });
const moved = (name: string, id: string): Neighbour => ({ ...NEWCOMERS.find((n) => n.name === name)!, house: id, since: 0, wishes: [], granted: [], standing: 'new', goodMonths: 0, plentyMonths: 0 });
const farm: Farm = { pieces: [piece('p1', 'house'), piece('p2', 'field', 80), piece('p3', 'paiol'), piece('p4', 'coop'), piece('p5', 'garden'), piece('p6', 'pasture', 90)] };

test('no two families are alike, and some have a woman at the head of the trade', () => {
  const shapes = NEWCOMERS.map((n) => n.people.map((p) => (p.born === undefined ? p.kin : `${p.kin}${ageOf(p, 0)}`)).join());
  assert.equal(new Set(shapes).size, NEWCOMERS.length);
  assert.ok(NEWCOMERS.some((n) => n.people.filter((p) => p.born !== undefined && p.born <= 0).length >= 4));
  assert.ok(NEWCOMERS.filter((n) => headOf(membersOf(n, 0))?.who === 'mother').length >= 4);
});

test('every house has someone at its trade, and a day for each one, all through the year', () => {
  for (const [k, { name, trade }] of NEWCOMERS.entries()) {
    const id = `n${k}`;
    const village: Farm = { ...farm, pieces: [...farm.pieces, piece(id, 'house', 30, { home: id }), piece('shop', TRADES[trade], 40, { home: id }), piece('nf', 'field', 80, { home: id }), piece('np', 'paiol', 9, { home: id }), piece('no', 'pasture', 90, { home: id }), piece('ns', 'pigsty', 9, { home: id })] };
    let year: Year = { ...createYear(), families: [moved(name, id)] };
    let atWork = 0;
    let sown = 0;
    while (year.months < 24) {
      const home = householdsOf(year, village)[1]!;
      const own = yearFor(year, home);
      const routine = routineOf(own, home.farm);
      assert.deepEqual(routine.map((a) => a.one), membersOf(own.family, own.months).map((m) => m.one), name);
      if (routine.some((a) => a.task === 'make' && a.at === 'shop')) atWork++;
      sown = Math.max(sown, year.fields.nf?.sown ?? 0);
      year = pass(year, village, SECONDS_PER_MONTH / 12).year;
    }
    // The mill works by itself, and sausage has its days.
    assert.ok(atWork > (trade === 'sausage' ? 3 : 15) || trade === 'flour', `${name} ${atWork}`);
    assert.ok(sown > 0.95, `${name} sowed ${sown}`);
  }
});

test('children grow, help, and stay grown', () => {
  const family = NEWCOMERS.find((n) => n.name === 'Rezende')!;
  const who = (years: number): string => membersOf(family, years * 12).map((m) => m.who).join();
  assert.equal(who(0), 'mother,father,child');
  assert.equal(who(4), 'mother,father,mother');
  assert.equal(who(40), 'mother,father,mother');
  assert.equal(headOf(membersOf(family, 480))?.person.name, 'Luzia');
});

test('a couple has a baby after a while, and the baby walks later', () => {
  const start: Year = { ...createYear(), months: 5, offers: ['Borges'] };
  const said = applyToYear(start, { do: 'welcome', name: 'Borges' });
  assert.ok(said.ok);
  let year: Year = { ...said.year, families: said.year.families.map((f) => ({ ...f, house: 'n1', since: 5 })) };
  const village: Farm = { pieces: [...farm.pieces, piece('n1', 'house', 30, { home: 'n1' })] };
  let born = -1;
  const count = (): number => membersOf(year.families[0]!, year.months).length;
  while (year.months < 5 + 60) {
    const passed = pass(year, village, 60);
    year = passed.year;
    for (const e of passed.events) if (e.kind === 'born') { assert.equal(born, -1); assert.equal(e.person.name, 'Clara'); born = year.months; assert.equal(count(), 2); }
  }
  assert.equal(born, 5 + 18);
  assert.equal(count(), 3);
});

test('people of an old year go on as they were, and nothing strange stops the game', () => {
  const people = peopleFrom('Assis', ['mother', 'father', 'grandmother', 'child'], 30);
  assert.deepEqual(membersOf({ people }, 30).map((m) => m.who), ['mother', 'father', 'grandmother', 'child']);
  assert.equal(people[3]!.kin, 'daughter');
  assert.equal(ageOf(people[3]!, 30), 7);
  assert.deepEqual(peopleFrom('Assis', people, 90), people);
  assert.equal(membersOf({ people: peopleFrom('Prado', ['mother', 'father', 'child'], 30) }, 30).length, 3);
  for (const odd of [undefined, null, [], [3, null, 'x'], 'mother']) assert.equal(peopleFrom('X', odd, 0).length, 2);
});
