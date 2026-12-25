import assert from 'node:assert/strict';
import { test } from 'node:test';
import { agingOf, birthsAt, blessingAt, carrierOf, babyOf, companyAt, createYear, feastAt, headOf, healerOf, householdsOf, isExpecting, membersOf, midwifeOf, monthOf, NEWCOMERS, pass, routineOf, SECONDS_PER_MONTH, yearFor } from '../src/index';
import type { Farm, Neighbour, Person, Placed, Year, YearEvent } from '../src/index';

const piece = (id: string, type: string, area = 30, more: Partial<Placed> = {}): Placed => ({ id, type, x: 0, z: 0, area, ...more });
const moved = (name: string, id: string): Neighbour => ({ ...NEWCOMERS.find((n) => n.name === name)!, house: id, since: 0, wishes: [], granted: [], standing: 'new', goodMonths: 0, plentyMonths: 0 });
const village = (names: readonly string[], ...more: Placed[]): { farm: Farm; year: Year } => ({
  farm: { pieces: [piece('p1', 'house'), piece('p2', 'field', 80), piece('p3', 'paiol'), ...names.map((_, k) => piece(`n${k}`, 'house', 30, { home: `n${k}` })), ...more] },
  year: { ...createYear(), families: names.map((name, k) => moved(name, `n${k}`)) },
});
const chapel = piece('c1', 'village-chapel', 60);

function run(from: Year, farm: Farm, months: number, look: (year: Year) => void = () => {}): { year: Year; events: { at: number; event: YearEvent }[] } {
  let year = from;
  const events: { at: number; event: YearEvent }[] = [];
  while (year.months < from.months + months) {
    const passed = pass(year, farm, SECONDS_PER_MONTH / 15);
    year = passed.year;
    for (const event of passed.events) events.push({ at: year.months, event });
    look(year);
  }
  return { year, events };
}
const kinds = <K extends YearEvent['kind']>(events: { at: number; event: YearEvent }[], kind: K) => events.flatMap(({ at, event }) => (event.kind === kind ? [{ at, ...(event as Extract<YearEvent, { kind: K }>) }] : []));
const living = (year: Year): Person[] => [year.family, ...year.families.filter((f) => f.house)].flatMap((f) => f.people.filter((p) => p.left === undefined && (p.born ?? 0) <= year.months));

test('the midwife is called before a birth, and the village hears of it', () => {
  const { farm, year } = village(['Borges', 'Lopes']);
  assert.equal(midwifeOf(year)?.person.name, 'Eulália');
  assert.equal(midwifeOf({ ...year, families: [] })?.person.kin, 'grandmother');
  let waited = 0;
  const { events } = run(year, farm, 24, (now) => { if (birthsAt(now).length) { waited++; assert.equal(now.months, 17); } });
  const [called] = kinds(events, 'called');
  const [born] = kinds(events, 'born');
  assert.equal(called?.at, 17);
  assert.equal(born?.at, 18);
  assert.equal(born?.midwife?.name, 'Eulália');
  assert.ok(waited > 2);
  const borges = year.families[0]!;
  assert.deepEqual([10, 14, 17, 18].map((m) => isExpecting(borges, 0, m)), [false, true, true, false]);
});

test('the healer goes to every house in time, on foot and by day', () => {
  const names = ['Nogueira', 'Rezende', 'Bianchi'];
  const { farm, year } = village(names);
  assert.equal(healerOf(year)?.house, null);
  const seen = new Set<string>();
  run(year, farm, 24, (now) => { const to = blessingAt(now); if (to) seen.add(to.family); });
  for (const name of names) assert.ok(seen.has(name), name);
  assert.equal(blessingAt({ ...year, days: 12, families: [] })?.family, 'Silva');
});

test('two young people marry in the church, by themselves, and live with whoever would be alone', () => {
  const { farm, year } = village(['Barbosa', 'Rezende'], chapel);
  // Old enough at once.
  const ready = { ...year, families: year.families.map((f) => ({ ...f, people: f.people.filter((p) => p.name !== 'Cecília').map((p) => (['Elisa', 'Antero'].includes(p.name!) ? { ...p, born: -18 * 12 } : p)) })) };
  let feast = 0;
  const { year: after, events } = run(ready, farm, 24, (now) => {
    if (feastAt(now, farm) !== 'wedding') return;
    feast++;
    assert.equal(monthOf(now.months), 5);
    assert.ok(now.wedding);
    for (const home of householdsOf(now, farm)) assert.ok(routineOf(yearFor(now, home), home.farm).every((a) => a.task === 'feast' && a.at === 'c1'));
  });
  assert.equal(kinds(events, 'engaged').length, 1);
  assert.equal(kinds(events, 'engaged')[0]!.at, kinds(events, 'wedding')[0]!.at - 1);
  assert.ok(feast >= 3);
  assert.equal(after.wedding, null);
  const [barbosa, rezende] = after.families;
  assert.ok(!membersOf(barbosa!, after.months).some((m) => m.person.name === 'Elisa'));
  assert.equal(barbosa!.people.length, NEWCOMERS.find((n) => n.name === 'Barbosa')!.people.length);
  const elisa = rezende!.people.find((p) => p.name === 'Elisa')!;
  assert.deepEqual([elisa.kin, elisa.from], ['daughter-in-law', { family: 'Barbosa', nth: 0, one: 2 }]);
  assert.equal(headOf(membersOf(rezende!, after.months))?.person.name, 'Luzia');
  // And then a baby, on her own back.
  const [born] = kinds(events, 'born');
  assert.equal(born?.family, 'Rezende');
  const back = carrierOf(membersOf(rezende!, after.months), babyOf(rezende!, after.months));
  assert.equal(back?.person.name, 'Elisa');
});

test('without a church nobody marries, and a church taken away only puts it off', () => {
  const { farm, year } = village(['Rezende'], chapel);
  const bare = { pieces: farm.pieces.filter((p) => p !== chapel) };
  const ready = { ...year, families: year.families.map((f) => ({ ...f, people: f.people.filter((p) => p.name !== 'Cecília').map((p) => (p.name === 'Antero' ? { ...p, born: -19 * 12 } : p)) })) };
  assert.equal(kinds(run(ready, bare, 24).events, 'engaged').length, 0);
  const told = run(ready, farm, 6).year;
  assert.equal(told.wedding?.at, 7);
  const later = run(told, bare, 3).year;
  assert.equal(later.wedding?.at, 11);
  assert.ok(later.families[0]!.people.every((p) => p.wed === undefined));
  // Someone from a farm nearby comes to live here.
  const { year: after } = run(later, farm, 5);
  const wife = after.families[0]!.people[2]!;
  assert.equal(wife.kin, 'daughter-in-law');
  assert.ok(wife.name && wife.from && wife.from.one === undefined);
});

test('forty years go by: weddings now and then, no cousins, no crowd, and nobody dies', () => {
  const { farm, year } = village(NEWCOMERS.slice(0, 11).map((n) => n.name), chapel);
  let before = living(year).length;
  let couples = 0;
  let now = year;
  let land = farm;
  const events: { at: number; event: YearEvent }[] = [];
  const look = (now: Year): void => {
    const count = living(now).length;
    assert.ok(count >= before, `${now.months}: ${before} to ${count}`);
    before = count;
    for (const f of [now.family, ...now.families]) assert.ok(headOf(membersOf(f, now.months)));
  };
  while (now.months < 480) {
    const some = run(now, land, 1, look);
    now = some.year;
    events.push(...some.events);
    // The player gives a house to whoever asks for one.
    if (now.families.some((f) => !f.house)) { const id = `own${land.pieces.length}`; land = { pieces: [...land.pieces, piece(id, 'house', 30, { home: id })] }; }
  }
  const after = now;
  assert.equal(after.families.filter((f) => f.couple).length, 3);
  assert.equal(after.families.length, 14);
  for (const { wedding } of kinds(events, 'engaged')) { couples++; assert.notEqual(wedding.bride.family, wedding.groom.family); }
  assert.ok(couples > 8 && couples < 45, `${couples}`);
  assert.ok(living(after).length <= 78, `${living(after).length}`);
  const names = living(after).flatMap((p) => p.name ?? []);
  assert.ok(new Set(names).size > names.length * 0.8);
});

test('grey hair comes with the years, a cane much later, and never for the young', () => {
  const rosa: Person = { name: 'Rosa', kin: 'mother' };
  assert.deepEqual([0, 4, 9, 15, 17].map((y) => { const a = agingOf(rosa, 0, y * 12); return [a.grey, a.old, a.cane]; }), [[0, false, false], [1, false, false], [2, false, false], [2, true, false], [2, true, true]]);
  assert.equal(agingOf({ kin: 'grandfather' }, 0, 36).cane, true);
  assert.equal(agingOf({ kin: 'son', born: 0 }, 0, 600).old, false);
});

test('families call on each other: everyone goes everywhere in time, and nobody is in two places', () => {
  const names = ['Nogueira', 'Rezende', 'Bianchi'];
  const { farm, year } = village(names);
  const pairs = new Set<string>();
  run(year, farm, 36, (now) => {
    for (const { guest, host } of companyAt(now)) { assert.notEqual(guest, host); pairs.add(`${guest}>${host}`); }
  });
  assert.equal(pairs.size, 12);
  assert.deepEqual(companyAt({ ...year, days: 18, families: [] }), []);
  const big = village(NEWCOMERS.slice(0, 11).map((n) => n.name)).year;
  for (let months = 0; months < 140; months++) {
    const out = companyAt({ ...big, months, days: 18 });
    assert.equal(out.length, 2);
    assert.equal(new Set(out.flatMap((c) => [c.guest, c.host])).size, 4);
  }
});

test('two who marry ask for a house, stay where they are until it stands, and then live in it', () => {
  const { farm, year } = village(['Barbosa', 'Rezende'], chapel);
  const ready = { ...year, families: year.families.map((f) => ({ ...f, people: f.people.map((p) => (['Elisa', 'Antero'].includes(p.name!) ? { ...p, born: -18 * 12 } : p)) })) };
  const { year: waiting, events } = run(ready, farm, 14);
  assert.equal(kinds(events, 'own-house').length, 1);
  const own = waiting.families[2]!;
  assert.deepEqual([own.name, own.house, own.people.map((p) => p.name)], ['Barbosa Rezende', null, ['Elisa', 'Antero']]);
  const names = (now: Year, k: number): (string | undefined)[] => membersOf(now.families[k]!, now.months).map((m) => m.person.name);
  assert.ok(names(waiting, 0).includes('Elisa') && names(waiting, 1).includes('Antero'));
  // Nobody else is asked to come, and nobody else marries, while they wait.
  assert.equal(waiting.offers.length, 0);
  assert.equal(waiting.wedding, null);

  const housed = { pieces: [...farm.pieces, piece('own', 'house', 30, { home: 'own' })] };
  const { year: after, events: later } = run(waiting, housed, 14);
  assert.ok(kinds(later, 'arrived')[0]!.couple);
  assert.equal(after.families[2]!.house, 'own');
  assert.ok(!names(after, 0).includes('Elisa') && !names(after, 1).includes('Antero'));
  assert.deepEqual(names(after, 1), ['Luzia', 'Cecília']);
  assert.equal(kinds(later, 'born')[0]!.family, 'Barbosa Rezende');
  // The house taken away and given back: nothing happens twice.
  const again = run(run(after, farm, 1).year, housed, 1).year;
  assert.equal(again.families[2]!.people.length, after.families[2]!.people.length);
});

test('the child of the first family may have a house too, and the first family goes on', () => {
  const { farm, year } = village(['Barbosa'], chapel);
  const old = <F extends { people: readonly Person[] }>(f: F, is: (p: Person) => boolean): F => ({ ...f, people: f.people.map((p) => (is(p) ? { ...p, born: -18 * 12 } : p)) });
  const ready = { ...year, family: old(year.family, (p) => p.kin === 'son'), families: [old(year.families[0]!, (p) => p.name === 'Elisa')] };
  const waiting = run(ready, farm, 14).year;
  assert.equal(waiting.families[1]?.name, 'Barbosa Silva');
  const after = run(waiting, { pieces: [...farm.pieces, piece('own', 'house', 30, { home: 'own' })] }, 2).year;
  assert.deepEqual(membersOf(after.family, after.months).map((m) => m.person.kin), ['mother', 'father', 'grandmother']);
});
