import assert from 'node:assert/strict';
import { test } from 'node:test';
// Only the tests know the other package: they check that the pieces still speak the same language.
import { apply, createWorld, footprintOf, PIECES, poseOf, type World } from '../../sim/src/index';
import {
  applyToYear,
  churchFrom,
  raisedOf,
  partNow,
  allShod,
  clearingsFor,
  areaOf,
  idleReason,
  isShod,
  traderMonths,
  createYear,
  dateOf,
  feastAt,
  householdsOf,
  TRADES,
  yearFor,
  fieldLook,
  paiolLook,
  pass,
  dealsOf,
  hasGood,
  coinsAfter,
  ideaOf,
  GARDEN_PLANTS,
  pickedStock,
  pickingMonths,
  gardenLook,
  ripeInGarden,
  routineOf,
  schoolAt,
  SECONDS_PER_MONTH,
  skiesOf,
  stockOf,
  weatherOf,
  type Farm,
  type Lot,
  type Patron,
  type Placed,
  type Plan,
  type WishId,
  type Year,
  type YearEvent,
} from '../src/index';
import { improved } from '../src/families';

const piece = (id: string, type: string, area = 4, more: Partial<Placed> = {}): Placed => ({
  id,
  type,
  area,
  x: 0,
  z: 0,
  ...more,
});
const house = piece('p1', 'house', 35);
const field = piece('p2', 'field', 48);
const paiol = piece('p3', 'paiol', 20.7);
const farmWith = (...pieces: Placed[]): Farm => ({ pieces: [house, ...pieces] });

interface Lived {
  year: Year;
  events: YearEvent[];
}

/** Lives until dawn, `months` later. */
function live(year: Year, farm: Farm, months: number, step = 1): Lived {
  const events: YearEvent[] = [];
  const target = year.months + months;
  while (year.months < target) {
    const passed = pass(year, farm, Math.min(step, SECONDS_PER_MONTH - year.seconds));
    year = passed.year;
    events.push(...passed.events);
  }
  return { year, events };
}

function plan(year: Year, farm: Farm, wanted: Plan, id = 'p2'): Year {
  const result = applyToYear(pass(year, farm, 0).year, { do: 'plan', field: id, plan: wanted });
  assert.ok(result.ok);
  return result.year;
}

const only = <K extends YearEvent['kind']>(events: YearEvent[], kind: K) =>
  events.filter((e): e is Extract<YearEvent, { kind: K }> => e.kind === kind);

const total = (year: Year): number => year.lots.reduce((sum, lot) => sum + lot.amount, 0);

const nobody = { name: 'x', taste: 'orchard', people: [] } as const;

test('the year starts in an October morning and takes twelve months', () => {
  const start = createYear();
  assert.equal(dateOf(start).month, 10);
  assert.equal(dateOf(start).light, 'day');
  const { year, events } = live(start, farmWith(), 12);
  assert.deepEqual(
    only(events, 'month').map((e) => e.month),
    [11, 12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
  );
  assert.equal(dateOf(year).year, 2);
});

test('a month is one typical day: dawn, day, dusk and night', () => {
  const at = (share: number) =>
    dateOf({ ...createYear(), seconds: share * SECONDS_PER_MONTH }).light;
  assert.deepEqual([0, 0.1, 0.69, 0.7, 0.85, 0.99].map(at), [
    'dawn',
    'day',
    'day',
    'dusk',
    'night',
    'night',
  ]);
});

test('slicing time differently gives the same year', () => {
  const farm = farmWith(field, paiol, piece('p4', 'garden', 20), piece('p5', 'pigsty', 18), piece('p6', 'church', 80));
  const months = 16;
  const a = live(createYear(), farm, months, 1 / 60 + 0.001);
  const b = live(createYear(), farm, months, 7.3);
  const c = pass(createYear(), farm, months * SECONDS_PER_MONTH - createYear().seconds);
  const still = ({ seconds: _, ...rest }: Year) => rest;
  assert.deepEqual(still(a.year), still(b.year));
  assert.deepEqual(still(a.year), still(c.year));
  assert.deepEqual(a.events, b.events);
  assert.deepEqual(a.events, c.events);
});

test('nothing changes while paused, and the given year is never touched', () => {
  const farm = farmWith(field);
  const year = pass(createYear(), farm, 0).year;
  assert.equal(pass(year, farm, 0).year, year);
  const copy = JSON.stringify(year);
  live(year, farm, 9);
  assert.equal(JSON.stringify(year), copy);
  assert.deepEqual(JSON.parse(copy), year);
});

test('corn goes in the ground in October and fills the paiol from March on', () => {
  const farm = farmWith(field, paiol);
  const { year, events } = live(createYear(), farm, 6);
  const sown = events.findIndex((e) => e.kind === 'sown');
  const ripe = events.findIndex((e) => e.kind === 'ripe');
  assert.ok(sown >= 0 && sown < events.findIndex((e) => e.kind === 'month'));
  assert.equal(only(events.slice(0, ripe), 'month').at(-1)?.month, 3);
  assert.equal(only(events, 'harvested').length, 1);
  assert.ok((paiolLook(year, farm, 'p3')?.fill ?? 0) > 0.5);
});

test('beans give two harvests in a year', () => {
  const farm = farmWith(field);
  const year = plan(createYear(), farm, ['beans', 'corn', 'rest']);
  const { events } = live(year, farm, 9);
  assert.deepEqual(
    only(events, 'harvested').map((e) => e.crop),
    ['beans', 'beans'],
  );
});

test('cassava waits in the ground, and leaves in time for the next crop', () => {
  // More than the family can eat before November.
  const farm = farmWith({ ...field, area: 160 });
  const year = plan(createYear(), farm, ['cassava', 'corn', 'rest']);
  const dry = live(year, farm, 10);
  assert.equal(dry.year.fields.p2?.stage, 'waiting');
  assert.ok((stockOf(dry.year).cassava ?? 0) <= 4);
  const later = live(dry.year, farm, 5);
  assert.equal(later.year.fields.p2?.crop, 'corn');
});

test('peanut, cane and pumpkin grow in the same field the others do', () => {
  const farm = farmWith(field);
  for (const crop of ['peanut', 'pumpkin'] as const) {
    const { events } = live(plan(createYear(), farm, [crop, 'rest', 'rest']), farm, 9);
    const [picked] = only(events, 'harvested');
    assert.equal(picked?.crop, crop);
    assert.ok(picked!.amount > 40, crop);
  }
  const wide = farmWith({ ...field, area: 160 });
  const dry = live(plan(createYear(), wide, ['cane', 'corn', 'rest']), wide, 10);
  assert.equal(dry.year.fields.p2?.stage, 'waiting');
  assert.ok((stockOf(dry.year).cane ?? 0) <= 4);
  assert.equal(live(dry.year, wide, 5).year.fields.p2?.crop, 'corn');
});

test('the garden goes round: always something ripe, and every plant sprouts, ripens and leaves the bed', () => {
  for (let when = 0; when < 12; when += 0.1) assert.ok(ripeInGarden(when).length >= 2, `${when}`);
  for (const name of GARDEN_PLANTS) {
    const sizes = Array.from({ length: 240 }, (_, i) => gardenLook(name, i / 20).size);
    assert.ok(Math.min(...sizes) < 0.05 && Math.max(...sizes) === 1, name);
    assert.ok(Array.from({ length: 240 }, (_, i) => gardenLook(name, i / 20).ripe).some((ripe) => ripe === 1), name);
  }
});

test('a year kept before the new plants goes on as it was', () => {
  const farm = farmWith(field);
  const kept = JSON.parse(JSON.stringify(live(plan(createYear(), farm, ['corn', 'beans', 'cassava']), farm, 5).year)) as Year;
  const changed = plan(kept, farm, ['corn', 'pumpkin', 'cane']);
  const next = live(changed, farm, 10);
  assert.equal(kept.fields.p2?.crop, 'corn');
  assert.equal(next.year.fields.p2?.crop, 'pumpkin');
});

test('the plan turns every October and repeats after three years', () => {
  const farm = farmWith(field);
  let year = plan(createYear(), farm, ['corn', 'beans', 'rest']);
  const crops: (string | null)[] = [];
  for (let i = 0; i < 4; i++) {
    year = live(year, farm, i === 0 ? 3 : 12).year;
    crops.push(year.fields.p2!.crop);
  }
  assert.deepEqual(crops, ['corn', 'beans', null, 'corn']);
});

test('fields drawn one after the other do not all grow the same thing', () => {
  const farm = farmWith(field, piece('p4', 'field', 48), piece('p5', 'field', 48));
  const { fields } = pass(createYear(), farm, 0).year;
  const crops = ['p2', 'p4', 'p5'].map((id) => fields[id]!.plan[0]);
  assert.deepEqual(crops, ['corn', 'beans', 'cassava']);
});

test('a field drawn too late to plant does not lose a year of the plan', () => {
  const may = live(createYear(), farmWith(), 7).year;
  const december = live(may, farmWith(field), 7).year;
  assert.equal(december.fields.p2?.crop, 'corn');
  assert.equal(december.fields.p2?.turn, 0);
});

test('repeating corn gives less, and rotation keeps the soil', () => {
  const farm = farmWith(field);
  const harvests = (wanted: Plan) => {
    const { year, events } = live(plan(createYear(), farm, wanted), farm, 43);
    const corn = only(events, 'harvested').filter((e) => e.crop === 'corn');
    return { soil: year.fields.p2!.soil, first: corn[0]!.amount, last: corn.at(-1)!.amount };
  };
  const same = harvests(['corn', 'corn', 'corn']);
  const turned = harvests(['corn', 'beans', 'rest']);
  assert.ok(turned.last > same.last * 1.3);
  assert.ok(turned.soil > same.soil);
  // Tired soil gives less, never nothing.
  assert.ok(same.last < same.first * 0.8);
  assert.ok(same.last > same.first * 0.35);
});

test('manure brings the soil back', () => {
  const farm = farmWith(field);
  const may = live(createYear(), farm, 7).year;
  const soil = (manure: number) => live({ ...may, manure }, farm, 6).year.fields.p2!.soil;
  assert.ok(soil(100) > soil(0) + 0.1);
});

test('the paiol keeps corn longer than the house, and a raised one longer still', () => {
  const life = (at: Lot['at'], farm: Farm) => {
    const lots: Lot[] = [{ food: 'corn', amount: 50, used: 0, at }];
    let year: Year = { ...createYear(nobody), lots };
    while (stockOf(year).corn) year = live(year, farm, 1).year;
    return year.months;
  };
  assert.equal(life('house', farmWith()), 4);
  assert.equal(life('p3', farmWith(paiol)), 10);
  assert.equal(life('p3', farmWith({ ...paiol, raised: true })), 18);
});

test('old food feeds the pigs and then the soil', () => {
  const lots: Lot[] = [{ food: 'corn', amount: 30, used: 0.99, at: 'house' }];
  const start = { ...createYear(nobody), lots };
  const pigs = live(start, farmWith(piece('p4', 'pigsty')), 1).year;
  assert.ok(pigs.manure > 0);
  assert.equal(Math.round(live(start, farmWith(), 1).year.manure), 30);
});

test('taking down the paiol loses nothing', () => {
  const lots: Lot[] = [{ food: 'corn', amount: 300, used: 0, at: 'p3' }];
  const down = pass({ ...createYear(nobody), lots }, farmWith(), 10).year;
  assert.equal(Math.round(stockOf(down).corn ?? 0), 300);
  assert.ok(down.lots.every((lot) => lot.at === 'house'));
  const back = pass(down, farmWith(paiol), 10).year;
  assert.equal(Math.round(paiolLook(back, farmWith(paiol), 'p3')!.amount), 300);
});

test('a field that comes back after an undo keeps its crop', () => {
  const farm = farmWith(field);
  const sown = live(createYear(), farm, 2).year;
  const without = pass(sown, farmWith(), 30).year;
  assert.equal(pass(without, farm, 0).year.fields.p2?.crop, 'corn');
  const other = farmWith({ ...field, area: 90 });
  assert.equal(pass(without, other, 0).year.fields.p2?.crop, null);
});

test('with nothing on the farm the table is simple and life goes on', () => {
  const { year, events } = live(createYear(), farmWith(), 24);
  // Only the coconuts of the muleteer, the peppers of the woods and the fish of the river.
  assert.ok(Object.keys(stockOf(year)).every((food) => food === 'cocada' || food === 'pepper' || food === 'fish'));
  assert.equal(only(events, 'month').at(-1)?.table, 'simple');
  assert.equal(year.family.people.length, 4);
});

test('wishes wait forever, and are granted as soon as the piece is there', () => {
  const { year } = live(createYear(), farmWith(), 12);
  assert.ok(year.wishes.includes('garden'));
  const { year: after, events } = pass(year, farmWith(piece('p4', 'garden', 20)), 0);
  assert.deepEqual(events.filter((e) => e.kind !== 'unlocked'), [{ kind: 'granted', wish: 'garden' }]);
  assert.ok(!after.wishes.includes('garden'));
});

test('a bench only counts in the shade', () => {
  const tree = piece('p4', 'mango-tree', 1);
  const year: Year = { ...createYear(), wishes: ['shady-bench'] };
  const bench = (x: number) => farmWith(tree, piece('p5', 'bench', 1, { x }));
  assert.equal(pass(year, bench(12), 0).events.length, 0);
  assert.equal(pass(year, bench(3), 0).events.length, 1);
});

test('the routine follows the month and the light, with the tool in hand', () => {
  const farm = farmWith(field, paiol, piece('p4', 'garden', 20), piece('p5', 'coop'));
  let year = pass(createYear(), farm, 0).year;
  const father = routineOf(year, farm).find((a) => a.who === 'father');
  assert.deepEqual(father, { one: 1, who: 'father', task: 'dig', tool: 'mattock', at: 'p2' });
  const seen = new Set<string>();
  while (year.months < 12) {
    year = pass(year, farm, 3).year;
    for (const a of routineOf(year, farm)) seen.add(`${a.task}:${a.tool}`);
  }
  for (const expected of [
    'sow:hoe',
    'weed:hoe',
    'harvest:basket',
    'store:basket',
    'firewood:axe',
    'mend:hammer',
    'garden:watering-can',
    'feed:basket',
    'cook:spoon',
    'coffee:null',
    'supper:null',
    'talk:null',
    'sleep:null',
    'feast:null',
  ]) {
    assert.ok(seen.has(expected), expected);
  }
});

test('São João lights the fire in June, with the portrait and the news', () => {
  const farm = farmWith(field, paiol, piece('p4', 'garden', 20), piece('p5', 'coop'));
  const { events } = live(createYear(), farm, 9);
  const feast = events.findIndex((e) => e.kind === 'feast' && e.feast === 'sao-joao');
  assert.equal(only(events.slice(0, feast), 'month').at(-1)?.month, 6);
  assert.deepEqual(only(events, 'portrait'), [{ kind: 'portrait', year: 1 }]);
  assert.equal(only(events, 'neighbours').length, 1);
});

/** Month and feast of everything announced in a year, in order. */
function feastsOf(farm: Farm, start = createYear()): string[] {
  let month = 10;
  return live(start, farm, 12).events.flatMap((e) => {
    if (e.kind === 'month') month = e.month;
    return e.kind === 'feast' ? [`${month} ${e.feast}`] : [];
  });
}

test('the folia comes even to a lonely house, and rests at Reis', () => {
  assert.deepEqual(feastsOf(farmWith()), ['12 folia', '1 reis', '6 sao-joao']);
});

test('the chapel brings a visiting priest, and the church brings mass and quermesse', () => {
  assert.deepEqual(feastsOf(farmWith(piece('p4', 'chapel'))), [
    '12 mass',
    '12 folia',
    '1 reis',
    '4 mass',
    '6 sao-joao',
    '8 mass',
  ]);
  const parish = feastsOf(farmWith(piece('p4', 'church', 80)), { ...createYear(), church: churchFrom(true) });
  // Not in January, when the folia is still singing. The last one rings in the next October.
  assert.equal(parish.filter((f) => f.endsWith('mass')).length, 11);
  assert.ok(parish.includes('8 quermesse'));
});

const christen = (year: Year, patron: Patron): Year => {
  const done = applyToYear(year, { do: 'patron', patron });
  assert.ok(done.ok);
  return done.year;
};

test('the church goes up part by part, with the hands of the month and the quermesse', () => {
  const farm = farmWith(field, piece('p4', 'church', 228));
  const first = pass(createYear(), farm, 0);
  assert.equal(only(first.events, 'founded').length, 1);
  assert.equal(raisedOf(first.year), 0);
  let { year, events } = live(first.year, farm, 12);
  assert.ok(raisedOf(year) > 0.8 && raisedOf(year) < 2.5, `${raisedOf(year)} parts in a year`);
  // No roof, no mass, but the first quermesse already happens in front of it.
  assert.ok(events.some((e) => e.kind === 'feast' && e.feast === 'quermesse'));
  ({ year, events } = live(year, farm, 12 * 7));
  assert.deepEqual(only(events, 'raised').at(-1)?.part, 'paint');
  assert.equal(partNow(year), null);
  assert.equal(only(live(year, farm, 6).events, 'church-day').length, 0);
});

test('nobody loses a day of field work for the church', () => {
  const alone = live(createYear(), farmWith(field, paiol), 12).year;
  const building = live(createYear(), farmWith(field, paiol, piece('p4', 'church', 228)), 12).year;
  assert.deepEqual(building.fields, alone.fields);
});

test('the patron moves the feast and leaves the others their time', () => {
  const chapel = farmWith(piece('p4', 'village-chapel'));
  const of = (patron: Patron, farm = chapel) => feastsOf(farm, christen({ ...createYear(), church: churchFrom(farm !== chapel) }, patron));
  assert.ok(of('sebastian').join().includes('12 folia,1 reis,1 quermesse'));
  assert.ok(of('anthony').join().includes('6 quermesse,6 sao-joao'));
  assert.ok(of('anne').includes('7 quermesse'));
  assert.ok(of('conception', farmWith(piece('p4', 'church', 228))).join().includes('12 mass,12 quermesse,12 folia'));
  assert.ok(!of('anne', farmWith(piece('p4', 'church', 228))).includes('8 quermesse'));
});

test('a quermesse at the chapel keeps something for the church to come, once a year', () => {
  const chapel = farmWith(piece('p4', 'village-chapel'));
  let { year } = live(christen(createYear(), 'anne'), chapel, 10);
  const kept = year.church.work;
  assert.ok(kept > 0 && !year.church.founded && raisedOf(year) === 0);
  year = live(christen(year, 'roch'), chapel, 1).year;
  assert.equal(year.church.work, kept);
  assert.ok(raisedOf(pass(year, farmWith(piece('p5', 'church', 228)), 0).year) > 0);
});

test('the folia sings through the night into January, without stopping work', () => {
  const farm = farmWith(field);
  let year = live(createYear(), farm, 2).year;
  let sang = 0;
  while (year.months < 4) {
    year = pass(year, farm, 0.5).year;
    const singing = feastAt(year, farm) === 'folia';
    if (singing) sang += 0.5;
    if (dateOf(year).light === 'day') assert.equal(feastAt(year, farm), null);
    assert.equal(routineOf(year, farm)[0]!.task === 'folia', singing);
  }
  assert.ok(Math.abs(sang - 97.5) <= 1, `${sang} s`);
});

test('a full paiol is announced once, not every day', () => {
  const farm = farmWith({ ...field, area: 200 }, paiol);
  const { events } = live(createYear(), farm, 9);
  assert.equal(only(events, 'paiol-full').length, 1);
});

test('rain belongs to the season', () => {
  const isWet = (sky: string) => sky === 'rain' || sky === 'storm';
  const wet = (seed: number, months: number) => skiesOf(seed, months).filter(isWet).length;
  let summer = 0;
  let winter = 0;
  for (let seed = 1; seed <= 200; seed++) {
    for (const months of [0, 1, 2, 3, 4, 5]) {
      assert.ok(wet(seed, months) > 0);
      assert.ok(skiesOf(seed, months).includes('clear'));
    }
    summer += wet(seed, 2) + wet(seed, 3);
    winter += wet(seed, 8) + wet(seed, 9);
    // Christmas Eve, São João and the quermesse always get a clear night.
    for (const months of [2, 8, 10]) {
      assert.deepEqual(skiesOf(seed, months).slice(4), ['clear', 'clear']);
    }
  }
  assert.ok(summer > winter * 8, `${summer} wet spells in summer, ${winter} in winter`);
});

test('rain comes and goes softly, also when the month turns', () => {
  let last = weatherOf({ seed: 5, months: 0, seconds: 30 });
  for (let s = 30.5; s < SECONDS_PER_MONTH * 6; s += 0.5) {
    const months = Math.floor(s / SECONDS_PER_MONTH);
    const now = weatherOf({ seed: 5, months, seconds: s % SECONDS_PER_MONTH });
    assert.ok(Math.abs(now.rain - last.rain) < 0.06);
    last = now;
  }
});

test('a wrong plan is refused', () => {
  const year = pass(createYear(), farmWith(field), 0).year;
  const nowhere = applyToYear(year, { do: 'plan', field: 'p9', plan: ['corn', 'corn', 'corn'] });
  assert.ok(!nowhere.ok && nowhere.problem.code === 'unknown');
  const odd = ['corn', 'coffee', 'rest'] as unknown as Plan;
  const refused = applyToYear(year, { do: 'plan', field: 'p2', plan: odd });
  assert.ok(!refused.ok && refused.problem.code === 'bad-plan');
});

test('the world of @paiol/sim turns into a farm, as the README shows', () => {
  let world: World = createWorld({ width: 60, depth: 60 }, { x: 0, z: 0, rotation: 0 });
  const put = (type: 'field' | 'paiol' | 'garden', x: number) => {
    const spot = { on: 'ground', x, z: 12, rotation: 0.3 } as const;
    const result = apply(world, { do: 'place', piece: type, spot });
    assert.ok(result.ok);
    world = result.world;
  };
  put('field', -12);
  put('paiol', 2);
  put('garden', 14);
  const farm: Farm = {
    pieces: Object.values(world.pieces).map(({ id, type }) => {
      const { x, z } = poseOf(world, id);
      return { id, type, x, z, area: areaOf(footprintOf(world, id)) };
    }),
  };
  assert.ok(Math.abs(farm.pieces[1]!.area - 48) < 1e-6);
  const { year } = live(createYear(), farm, 7);
  assert.ok(paiolLook(year, farm, 'p3')!.fill > 0.4);
  assert.ok(fieldLook(year.fields.p2!).richness < 1);
});

test('every piece the rules look for by name exists in @paiol/sim', () => {
  const names =
    'house field garden paiol coop pigsty pasture mango-tree orange-tree banana bench bonfire ' +
    'outdoor-kitchen porch shed clothesline well oven dovecote flowers chapel';
  for (const name of names.split(' ')) assert.ok(name in PIECES, name);
});

test('food is made only with someone there, from what the farm has', () => {
  const dairy = piece('p8', 'dairy', 12);
  const pasture = piece('p9', 'pasture', 80);
  const alone = live(createYear(), farmWith(dairy), 2);
  assert.equal(stockOf(alone.year).cheese, undefined, 'no cow, no cheese');
  const { year, events } = live(createYear(), farmWith(dairy, pasture), 2);
  assert.ok(year.meals.kinds.includes('cheese') || year.lastMeals!.kinds.includes('cheese'), 'it reaches the table');
  assert.equal(events.filter((e) => e.kind === 'first-made' && e.food === 'cheese').length, 1);
});

test('the monjolo grinds alone and leaves corn for the table', () => {
  const { year } = live(createYear(), farmWith(piece('p8', 'monjolo', 24)), 1);
  assert.ok(stockOf(year).flour! > 10);
  assert.ok(stockOf(year).corn! >= 19);
});

test('the pig day comes in the cool months and gathers the house', () => {
  const farm = farmWith(piece('p8', 'smokehouse', 15), piece('p9', 'pigsty', 18));
  let { year } = live(createYear(), farm, 7);
  assert.equal(dateOf(year).month, 5);
  assert.equal(stockOf(year).sausage, undefined);
  while (year.days < 12) year = pass(year, farm, 1).year;
  assert.deepEqual(routineOf(year, farm).map((a) => a.task), ['make', 'make', 'make', 'feed']);
  const after = live(year, farm, 1);
  assert.ok(stockOf(after.year).sausage! > 25);
  const all = live(createYear(), farm, 12).events.filter((e) => e.kind === 'pig-day');
  assert.equal(all.length, 2);
});

test('with every building, a year on the farm is plentiful and nothing piles up without end', () => {
  const farm = farmWith(field, paiol, piece('g', 'garden', 60), piece('c', 'coop', 10), piece('s', 'pigsty', 18), piece('v', 'pasture', 80), piece('o', 'orange-tree'), piece('m', 'mango-tree'), piece('b', 'banana'),
    ...['smokehouse', 'jerky-rack', 'monjolo', 'dairy', 'sweet-kitchen', 'coffee-yard'].map((type, i) => piece(`k${i}`, type, 14)));
  const { year, events } = live(createYear(), farm, 24);
  const stock = stockOf(year);
  console.log(JSON.stringify(stock), JSON.stringify(year.made), events.filter((e) => e.kind === 'harvested').length);
  // The six buildings, their butter, cocada and preserves, the pamonha of February, and the fish of the river.
  assert.equal(year.made.length, 11);
  for (const amount of Object.values(stock)) assert.ok(amount < 900);
  assert.equal(events.filter((e) => e.kind === 'month').at(-1)?.kind, 'month');
});

const second = piece('p20', 'house', 35, { home: 'p20', x: 40 });
const table = [field, paiol, piece('g', 'garden', 60), piece('c', 'coop', 10), piece('b', 'banana'), piece('v', 'pasture', 80)];
const villageOf = (...more: Placed[]): Farm => ({ pieces: [house, ...table, ...more] });

/** Lives until someone asks to come and says yes to `name`. */
function welcome(name: string): Year {
  let { year } = live(createYear(), villageOf(), 1);
  for (let i = 0; i < 24 && !year.offers.length; i++) ({ year } = live(year, villageOf(), 1));
  assert.ok(year.offers.includes(name), `${name} among ${year.offers}`);
  const done = applyToYear(year, { do: 'welcome', name });
  assert.ok(done.ok);
  return done.year;
}

test('after a few good months two families ask to come, and one waits for its house', () => {
  const year = welcome('Nogueira');
  assert.ok(year.months >= 3 && year.months <= 6, `month ${year.months}`);
  assert.deepEqual(year.offers, []);
  assert.equal(year.families[0]!.house, null);
  assert.equal(applyToYear(year, { do: 'welcome', name: 'Rezende' }).ok, false);
  const waited = live(year, villageOf(), 3).year;
  assert.deepEqual(waited.offers, [], 'nobody else asks while one is on the way');
  const { year: moved, events } = pass(year, villageOf(second), 0);
  assert.equal(moved.families[0]!.house, 'p20');
  assert.deepEqual(moved.families[0]!.wishes, ['carpentry']);
  assert.equal(events.filter((e) => e.kind === 'arrived').length, 1);
  // The house goes with an undo and comes back: nobody arrives twice.
  const gone = pass(moved, villageOf(), 0).year;
  assert.equal(gone.families[0]!.house, null);
  const back = pass(gone, villageOf(second), 0);
  assert.equal(back.year.families[0]!.house, 'p20');
  assert.deepEqual(back.events, []);
});

test('each family works on what is its own, and helps with the harvest', () => {
  const shop = piece('p21', 'carpentry', 25);
  const farm = villageOf(second, shop, piece('p22', 'coop', 9, { home: 'p20' }));
  let { year } = pass(welcome('Nogueira'), farm, 0);
  assert.deepEqual(year.families[0]!.wishes, ['shed'], 'what stands already is not asked for');
  const tasks = (y: Year): string[] => {
    const home = householdsOf(y, farm)[1]!;
    return routineOf(yearFor(y, home), home.farm).map((a) => `${a.who} ${a.task} ${a.at}`);
  };
  while (year.seconds < 60) year = pass(year, farm, 1).year;
  assert.ok(tasks(year).includes('father make p21'));
  assert.ok(tasks(year).includes('child feed p22'));
  let helped = false;
  for (let i = 0; i < 12 * 300; i++) {
    year = pass(year, farm, 1).year;
    helped ||= tasks(year).includes('father harvest p2');
  }
  assert.ok(helped);
});

test('a village of twelve lives for three years without going hungry', () => {
  let pieces: Placed[] = [house, ...table];
  let year = createYear();
  const seen: YearEvent[] = [];
  for (let m = 0; m < 44; m++) {
    const lived = live(year, { pieces }, 1);
    year = lived.year;
    seen.push(...lived.events);
    if (!year.offers.length) continue;
    const done = applyToYear(year, { do: 'welcome', name: year.offers[0]! });
    assert.ok(done.ok);
    year = done.year;
    const { trade } = year.families.at(-1)!;
    const id = `h${m}`;
    pieces = [...pieces, piece(id, 'house', 35, { home: id }), piece(`t${m}`, TRADES[trade], 15, { home: id }), piece(`g${m}`, 'garden', 20, { home: id })];
  }
  assert.equal(year.families.length, 11);
  assert.ok(year.lastMeals!.eaten / year.lastMeals!.wanted > 0.9);
  assert.equal(seen.filter((e) => e.kind === 'arrived').length, 11);
  const steps = seen.flatMap((e) => (e.kind === 'step' && !e.family ? [e.standing] : []));
  assert.deepEqual(steps, ['settled', 'thriving'].slice(0, steps.length), 'one step at a time, never back');
  assert.ok(year.families.every((f) => f.standing === 'new'), 'a trade and a garden alone are still a bare yard');
  assert.ok(amount(year) < 2500);
  assert.deepEqual(JSON.parse(JSON.stringify(year)), year);
});
const amount = (year: Year): number => Object.values(stockOf(year)).reduce((a, b) => a + b, 0);

test('a neighbour gets on in life with a good table, a cared-for yard and its trade', () => {
  const at = (id: string, type: string): Placed => piece(id, type, 9, { home: 'p20' });
  const yard = ['carpentry', 'garden', 'coop', 'porch', 'clothesline'].map((type, i) => at(`y${i}`, type));
  const more = ['flowers', 'well', 'oven', 'shed', 'paiol', 'banana', 'room'].map((type, i) => at(`z${i}`, type));
  const start = pass(welcome('Nogueira'), villageOf(second, ...yard), 0).year;
  const early = live(start, villageOf(second, ...yard), 1).year;
  assert.equal(early.families[0]!.standing, 'new');
  const { year, events } = live(start, villageOf(second, ...yard), 14);
  assert.equal(year.families[0]!.standing, 'settled');
  assert.equal(events.filter((e) => e.kind === 'step' && e.family === 'Nogueira').length, 1);
  const later = live(year, villageOf(second, ...yard, ...more), 14).year;
  assert.equal(later.families[0]!.standing, later.families[0]!.plentyMonths >= 6 ? 'thriving' : 'settled');
  // A bad year takes nothing back.
  assert.equal(live(later, { pieces: [house, second] }, 12).year.families[0]!.standing, later.families[0]!.standing);
});

test('the muleteer comes by day in his months, and the sale never touches what the table needs', () => {
  const { year: november } = live(createYear(), farmWith(), 1);
  assert.equal(november.trader, null, 'not before the sun is up');
  assert.equal(dealsOf(november, 'muleteer'), null);
  const stocked: Year = { ...november, goods: { ...november.goods, coins: 0 }, lots: [...november.lots, { food: 'cheese', amount: 38, used: 0.2, at: 'house' }, { food: 'cheese', amount: 4, used: 0.6, at: 'house' }] };
  const morning = pass(stocked, farmWith(), 31);
  assert.deepEqual(morning.events.filter((e) => e.kind === 'trader'), [{ kind: 'trader' }]);
  const { year } = morning;
  const cheese = dealsOf(year, 'muleteer')!.sales.find((s) => s.food === 'cheese')!;
  assert.deepEqual(cheese, { food: 'cheese', amount: 20, coins: 8 });
  const wanted = { with: 'muleteer', gives: ['cheese'], takes: ['salt'] } as const;
  assert.equal(coinsAfter(year, wanted), 6);
  const done = applyToYear(year, { do: 'trade', trade: wanted });
  assert.ok(done.ok);
  assert.ok(Math.abs(stockOf(year).cheese! - stockOf(done.year).cheese! - 20) < 1e-6);
  assert.ok(!done.year.lots.some((l) => l.food === 'cheese' && l.used > 0.5), 'the oldest went first');
  assert.equal(done.year.goods.salt, 6);
  assert.equal(dealsOf(done.year, 'muleteer')!.sales.some((s) => s.food === 'cheese'), false, 'once a visit');
  assert.equal(applyToYear(year, { do: 'trade', trade: { with: 'muleteer', gives: ['cheese'], takes: ['iron'] } }).ok, false, 'not enough coins');
  assert.equal(applyToYear(year, { do: 'trade', trade: { with: 'muleteer', gives: ['coffee'], takes: [] } }).ok, false);
  assert.equal(applyToYear(year, { do: 'trade', trade: { with: 'muleteer', gives: [], takes: [] } }).ok, false);
  const gone = pass(done.year, farmWith(), 205);
  assert.equal(gone.year.trader, null, 'he leaves with the sun');
  assert.equal(gone.events.some((e) => e.kind === 'trader'), false);
});

test('he comes three times a year, whatever the size of the steps', () => {
  for (const step of [1, 7.3, 300]) {
    const { events } = live(createYear(), farmWith(field, paiol), 12, step);
    assert.equal(events.filter((e) => e.kind === 'trader').length, 3, `step ${step}`);
  }
});

test('iron, cloth and salt each do their part and are not sold without end', () => {
  const start = createYear();
  const rich = (goods: Partial<Year['goods']>): Year => ({ ...start, goods: { ...start.goods, ...goods } });
  assert.equal(hasGood(rich({ cloth: 1 }), 'cloth', null), true);
  assert.equal(hasGood(start, 'cloth', null), false);
  const offered = (year: Year): string[] => dealsOf({ ...year, trader: { sold: [] } }, 'muleteer')!.loads.map((l) => l.good);
  assert.deepEqual(offered(start), ['iron', 'cloth', 'salt', 'shoes']);
  assert.deepEqual(offered({ ...rich({ iron: 1, cloth: 1, salt: 7 }), shoes: { ...start.shoes, shod: ['Silva'] } }), []);
  const pantry: Lot[] = [{ food: 'cheese', amount: 500, used: 0, at: 'house' }];
  const used = (salt: number): number => Math.max(...live({ ...rich({ salt }), lots: pantry }, farmWith(), 2).year.lots.filter((l) => l.food === 'cheese').map((l) => l.used));
  assert.ok(used(6) < used(0) * 0.6);
  assert.equal(live(rich({ salt: 2 }), farmWith(), 5).year.goods.salt, 0);
  const kitchen = farmWith(piece('k', 'sweet-kitchen'), piece('m', 'mango-tree'), piece('b', 'banana'), piece('b2', 'banana'), piece('b3', 'banana'));
  const fruit: Lot[] = [{ food: 'banana', amount: 400, used: 0, at: 'house' }];
  const sweets = (iron: number): number => stockOf(live({ ...rich({ iron }), lots: fruit }, kitchen, 1).year).sweets ?? 0;
  assert.ok(sweets(1) > sweets(0) * 1.1, `${sweets(1)} ${sweets(0)}`);
});

test('the store trades every month, once it has a keeper and walls', () => {
  const home = piece('h2', 'house', 35, { home: 'h2' });
  const shop = piece('s1', 'store', 33, { home: 'p1' });
  const start = createYear();
  const invited: Year = { ...start, offers: ['Tavares'], lots: [...start.lots, { food: 'coffee', amount: 200, used: 0, at: 'house' }], goods: { ...start.goods, coins: 12 } };
  const welcome = applyToYear(invited, { do: 'welcome', name: 'Tavares' });
  assert.ok(welcome.ok);
  assert.equal(pass(welcome.year, farmWith(shop), 0).year.store, null, 'nobody behind the counter');
  assert.deepEqual(pass(welcome.year, farmWith(home), 0).year.families[0]!.wishes, ['store']);
  const farm = farmWith(home, shop);
  const { year } = pass(welcome.year, farm, 0);
  const deals = dealsOf(year, 'store')!;
  assert.deepEqual(deals.sales.find((s) => s.food === 'coffee'), { food: 'coffee', amount: 10, coins: 5 });
  assert.equal(dealsOf(year, 'muleteer'), null);
  const done = applyToYear(year, { do: 'trade', trade: { with: 'store', gives: ['coffee'], takes: ['lamp'] } });
  assert.ok(done.ok);
  assert.equal(done.year.goods.coins, 7);
  assert.equal(hasGood(done.year, 'lamp', null), true);
  assert.equal(hasGood(done.year, 'lamp', 'h2'), false);
  assert.equal(dealsOf(done.year, 'store')!.sales.some((s) => s.food === 'coffee'), false);
  const next = live(done.year, farm, 1).year;
  assert.ok(dealsOf(next, 'store')!.sales.some((s) => s.food === 'coffee'), 'a new month, a new sale');
  assert.ok(routineOf(yearFor(next, householdsOf(next, farm)[1]!), householdsOf(next, farm)[1]!.farm).length > 0);
  assert.equal(pass(next, farmWith(home), 0).year.store, null, 'taken down, it closes');
});

/** A family invited straight away, with what it needs around its house. */
const master = (name: string, ...yard: string[]) => {
  const farm = villageOf(second, ...yard.map((type, i) => piece(`w${i}`, type, 15, { home: second.id })));
  const { year } = applyToYear({ ...createYear(), offers: [name] }, { do: 'welcome', name }) as { year: Year };
  return { farm, year: pass(year, farm, 0).year };
};

test('a blacksmith gives good tools to every field in the village', () => {
  const toolsOf = (...yard: string[]) => {
    const { year, farm } = master('Borges', ...yard);
    return improved(year, farm).goodTools;
  };
  assert.equal(toolsOf('smithy'), true);
  assert.equal(toolsOf('bench'), undefined, 'the trade needs its place');
});

test('the first visit of the muleteer brings something the family can pay for', () => {
  const { year } = pass(live(createYear(), farmWith(), 1).year, farmWith(), 31);
  assert.ok(dealsOf(year, 'muleteer')!.loads.some((l) => l.coins <= year.goods.coins));
});

test('there is an idea while something is missing, and never one that is already there', () => {
  const start = { ...createYear(), wishes: [] };
  const first = ideaOf(start, farmWith());
  assert.equal(first, 'garden');
  assert.notEqual(ideaOf(start, farmWith(piece('g', 'garden', 30))), first);
});

test('fresh meat needs an animal and lasts fifteen days', () => {
  const none = master('Barbosa', 'butchery');
  const bare = { pieces: none.farm.pieces.filter((p) => !['pasture', 'pigsty'].includes(p.type)) };
  assert.equal(idleReason(none.year, bare, 'butchery'), 'needs-piece');
  const { farm, year } = master('Barbosa', 'butchery', 'pigsty');
  const lived = live(year, farm, 2);
  assert.ok(lived.events.some((e) => e.kind === 'first-made' && e.food === 'meat'));
  assert.ok(lived.year.lots.filter((l) => l.food === 'meat').every((l) => l.used <= 1 + 1e-6 && l.at === 'house'));
});

test('the first shoes: the whole family goes to the shop, once, and keeps them', () => {
  const { farm, year } = master('Assis', 'shoe-shop');
  assert.ok(isShod(year, 'Assis'), 'the master came with shoes on');
  assert.ok(!isShod(year, 'Silva'));
  assert.equal(live(year, farm, 3).year.shoes.pairs, 0, 'without leather the shoemaker mends and waits');
  let now: Year = { ...year, goods: { ...year.goods, leather: 20 } };
  let together = false;
  const seen: YearEvent[] = [];
  for (let i = 0; i < 9 * 60; i++) {
    const next = pass(now, farm, 5);
    now = next.year;
    seen.push(...next.events);
    const going = routineOf(now, farm).filter((a) => a.task === 'fitting');
    if (!going.length) continue;
    together = true;
    assert.equal(going.length, now.family.people.length);
    assert.ok(going.every((a) => a.at === 'w0'));
  }
  assert.ok(together);
  assert.deepEqual(seen.filter((e) => e.kind === 'fitting' || e.kind === 'shod'), [{ kind: 'fitting', family: 'Silva' }, { kind: 'shod', family: 'Silva' }]);
  assert.ok(isShod(now, 'Silva') && allShod(now));
  assert.deepEqual(JSON.parse(JSON.stringify(now)), now);
});

test('hides become leather, and once everyone has shoes the others go down the road', () => {
  const { farm, year } = master('Queiroz', 'tannery', 'pasture');
  const made = live(year, farm, 3).year.goods.leather;
  assert.ok(made > 5 && made <= 24, `${made}`);
  const { year: start } = master('Assis', 'shoe-shop');
  const here = { ...start, goods: { ...start.goods, coins: 0 }, trader: { sold: [] }, shoes: { ...start.shoes, pairs: 11 } };
  assert.equal(dealsOf(here, 'muleteer')!.sales.some((s) => s.food === 'shoes'), false, 'people first');
  const shod: Year = { ...here, shoes: { ...here.shoes, shod: ['Silva'] } };
  const done = applyToYear(shod, { do: 'trade', trade: { with: 'muleteer', gives: ['shoes'], takes: [] } });
  assert.ok(done.ok);
  assert.equal(done.year.shoes.pairs, 1);
  assert.equal(done.year.goods.coins, 18);
  assert.ok(traderMonths(done.year).length > traderMonths(shod).length);
});

test('with no shoemaker the muleteer brings some pairs', () => {
  const base = createYear();
  const year: Year = { ...base, trader: { sold: [] }, goods: { ...base.goods, coins: 12 } };
  const done = applyToYear(year, { do: 'trade', trade: { with: 'muleteer', gives: [], takes: ['shoes'] } });
  assert.ok(done.ok);
  // October has field work, so give it some months.
  const lived = live(done.year, { pieces: [house] }, 1);
  assert.deepEqual(lived.events.filter((e) => e.kind === 'shod'), [{ kind: 'shod', family: 'Silva' }]);
  assert.equal(lived.year.shoes.pairs, 1);
});

test('the woods open as families come, and whoever lives there wants a field and a pasture', () => {
  const { farm, year } = master('Borges', 'smithy');
  assert.equal(clearingsFor(year), 0);
  const many = { ...year, families: Array.from({ length: 5 }, (_, i) => ({ ...year.families[0]!, name: `f${i}`, house: `h${i}` })) };
  assert.equal(clearingsFor(many), 2);
  const asking = { ...year, families: year.families.map((f) => ({ ...f, wishes: [] })) };
  const wide: Farm = { pieces: farm.pieces.map((p) => (p.id === second.id ? { ...p, wide: true } : p)) };
  const wishesOn = (land: Farm, granted: readonly WishId[]): readonly WishId[] =>
    live({ ...asking, families: asking.families.map((f) => ({ ...f, granted })) }, land, 1).year.families[0]!.wishes;
  assert.deepEqual(wishesOn(wide, []), ['grindstone'], 'first what goes with the trade');
  assert.deepEqual(wishesOn(wide, ['grindstone']), ['field']);
  assert.deepEqual(wishesOn(farm, ['grindstone']), ['garden']);
});

test('a house with a cow makes a cheese and some butter now and then, without a dairy', () => {
  const pasture = piece('v', 'pasture', 80);
  const none = live(createYear(), farmWith(), 3);
  assert.ok(!none.year.made.includes('cheese') && !none.year.made.includes('butter'));
  const { year } = live(createYear(), farmWith(pasture), 3);
  assert.ok(year.made.includes('cheese') && year.made.includes('butter'));
  assert.ok((stockOf(year).butter ?? 0) < 12, 'a little, not a trade');
});

test('cocada needs coconuts, and the first ones are already in the house', () => {
  assert.ok(live(createYear(), farmWith(), 1).year.made.includes('cocada'));
  const start = createYear();
  const without = live({ ...start, goods: { ...start.goods, coconut: 0 } }, farmWith(), 1).year;
  assert.ok(!without.made.includes('cocada'));
  assert.equal(without.goods.coconut >= 0, true);
});

test('the sweet-maker fills jars of what there is, the latest first', () => {
  const farm = farmWith(piece('k', 'sweet-kitchen'), piece('m', 'mango-tree'), piece('b', 'banana', 4), piece('b2', 'banana'), piece('b3', 'banana'), piece('g', 'garden', 60));
  const { year, events } = live(createYear(), farm, 12);
  assert.ok(year.jars.length >= 2, year.jars.join());
  assert.equal(new Set(year.jars).size, year.jars.length);
  const news = events.flatMap((e) => (e.kind === 'first-jar' ? [e.jar] : []));
  assert.equal(new Set(news).size, news.length, 'each one is news once');
});

test('the cow is milked early and the eggs are gathered, each with its own tool', () => {
  const farm = farmWith(piece('v', 'pasture', 80), piece('c', 'coop', 10));
  let year = pass(createYear(), farm, 0).year;
  const seen = new Set<string>();
  for (let day = 0; day < 30; day++) {
    for (const { who, task, tool } of routineOf(year, farm)) if (task === 'milk' || task === 'gather') seen.add(`${who} ${task} ${tool}`);
    ({ year } = pass(year, farm, SECONDS_PER_MONTH / 30));
  }
  assert.ok([...seen].some((s) => s.endsWith('milk pail')) && seen.has('child gather eggs'), [...seen].join());
});

const patch = piece('p9', 'garden', 60);
const after = (year: Year, farm: Farm, days: number): Year => pass(year, farm, (days * SECONDS_PER_MONTH) / 30).year;

test('a garden grows what the player chose, and a bit of everything without a choice', () => {
  const farm = farmWith(patch);
  const mixed = pickedStock(after(createYear(), farm, 25));
  assert.ok((mixed.kale ?? 0) > 0 && (mixed.oregano ?? 0) > 0);
  const chosen = applyToYear(createYear(), { do: 'beds', garden: 'p9', plants: ['kale', 'lettuce'] });
  assert.ok(chosen.ok);
  const year = after(chosen.year, farm, 25);
  assert.deepEqual(Object.keys(pickedStock(year)).filter((plant) => plant !== 'kale' && plant !== 'lettuce'), []);
  assert.ok((pickedStock(year).kale ?? 0) > 0);
  const back = applyToYear(chosen.year, { do: 'beds', garden: 'p9', plants: [] });
  assert.ok(back.ok && Object.keys(back.year.beds).length === 0);
  assert.equal(applyToYear(chosen.year, { do: 'beds', garden: 'p9', plants: ['cactus' as 'kale'] }).ok, false);
});

test('a bit of everything has greens every day of the year', () => {
  for (let day = 0; day < 360; day++) assert.ok(ripeInGarden(day / 30).some((plant) => plant !== 'chili' && plant !== 'goat-pepper'), `day ${day}`);
  assert.equal(pickingMonths(GARDEN_PLANTS).length, 12);
  assert.ok(pickingMonths(['tomato']).length < 12);
});

test('greens kept from before they were told apart stay on the shelf', () => {
  const old: Year = { ...createYear(), lots: [{ food: 'greens', amount: 40, used: 0.1, at: 'house' }, { food: 'pepper', amount: 3, used: 0, at: 'house' }] };
  const year = after(old, farmWith(patch), 1);
  const told = Object.values(pickedStock(year)).reduce((a, b) => a + b, 0);
  const stock = stockOf(year);
  assert.ok(stock.greens! + stock.pepper! - told > 35);
});

test('a field that is stretched keeps what grows there, and another one starts afresh', () => {
  const grown = after(createYear(), farmWith(field), 75);
  const { stage, crop, growth } = grown.fields.p2!;
  assert.ok(crop && growth > 0);
  const wide = pass(grown, farmWith(piece('p2', 'field', 80)), 0).year.fields.p2!;
  assert.deepEqual([wide.area, wide.stage, wide.crop, wide.growth], [80, stage, crop, growth]);
  const without = pass(grown, farmWith(), 0).year;
  assert.equal(pass(without, farmWith(field), 0).year.fields.p2!.growth, growth, 'undone and done again');
  assert.equal(pass(without, farmWith(piece('p2', 'field', 20)), 0).year.fields.p2!.crop, null, 'another land with the same name');
});

test('children from six to twelve go to school, and the holidays are theirs', () => {
  const year = createYear();
  const school = piece('p9', 'school', 68);
  const coop = piece('p8', 'coop', 6);
  const day = (months: number, days: number, more: Partial<Year> = {}): Year => ({ ...year, months, days, seconds: SECONDS_PER_MONTH * 0.3, ...more });
  const tasks = (now: Year, farm: Farm): string[] => routineOf(now, farm).filter((a) => a.who === 'child').map((a) => a.task);
  const farm = farmWith(coop, school);
  // October, in class and at recess.
  assert.deepEqual(tasks(day(0, 5), farm), ['school']);
  assert.deepEqual(schoolAt(day(0, 5), farm), { school: 'p9', part: 'lesson' });
  assert.equal(schoolAt(day(0, 12), farm)?.part, 'recess');
  // There is still time for the hens.
  assert.notDeepEqual(tasks(day(0, 24), farm), ['school']);
  // December and January, or no school.
  for (const months of [2, 3]) assert.equal(schoolAt(day(months, 5), farm), null);
  assert.ok(!tasks(day(0, 5), farmWith(coop)).includes('school'));
  // A small one stays at home, and a big one works.
  const aged = (years: number): Partial<Year> => ({ family: { ...year.family, people: [{ kin: 'mother' }, { kin: 'son', born: -years * 12 }] } });
  assert.ok(!tasks(day(0, 5, aged(4)), farm).includes('school'));
  assert.ok(!routineOf(day(0, 5, aged(13)), farm).some((a) => a.task === 'school'));
  // The school of the village serves the family of another house too.
  assert.deepEqual(tasks(day(0, 5), { pieces: [house], all: [house, school] }), ['school']);
});
