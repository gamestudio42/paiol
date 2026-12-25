import { monthOf } from './calendar';
import { altarOf } from './church';
import { NEWCOMERS } from './families';
import { WEDDING } from './numbers';
import { ageOf, isMan, membersOf } from './people';
import type { Betrothed, Family, Farm, Kin, Mutable, Neighbour, Person, Wedding, Year, YearEvent } from './types';

export const WEDDING_DAY: number = WEDDING.day;

/** For who comes from a farm nearby, and for the babies. */
const WOMEN = ['Alzira', 'Iracema', 'Odete', 'Leonor', 'Judite', 'Aurora'] as const;
const MEN = ['Belmiro', 'Otávio', 'Laurindo', 'Josué', 'Ramiro', 'Tobias'] as const;
const GIRLS = ['Helena', 'Ana', 'Iaiá', 'Cândida', 'Luísa', 'Maria', 'Estela', 'Amara', 'Violeta', 'Teodora'] as const;
const BOYS = ['João', 'Pedro', 'Chico', 'Inácio', 'Mateus', 'Tonico', 'Davi', 'Quim', 'Simão', 'Caetano'] as const;

type People = Pick<Year, 'family' | 'families' | 'months'>;
const familiesOf = (year: People): Family[] => [year.family, ...year.families.filter((f) => f.house)];

const freeName = (year: People, from: readonly string[], salt: number, taken: readonly string[] = []): string => {
  const known = [...year.families, year.family, ...NEWCOMERS].flatMap((f) => f.people.map((p) => p.name)).concat(taken);
  const free = from.filter((name) => !known.includes(name));
  return (free.length ? free : from)[salt % (free.length || from.length)]!;
};

/** Families someone comes from, by father and by mother, so cousins do not marry. */
const rootsOf = ({ name, people }: Family, { from, mother }: Person): string[] =>
  [name, from?.family, mother === undefined ? undefined : people[mother]?.from?.family].flatMap((n) => n?.split(' ') ?? []);

/** Everyone old enough who grew up here and has not married. */
function single(year: People): (Betrothed & { family: string; age: number; roots: string[] })[] {
  return familiesOf(year).flatMap((family) => family.people.flatMap((person, one) => {
    const age = ageOf(person, year.months + 1);
    if (age === null || age < WEDDING.grown || person.wed !== undefined || person.left !== undefined) return [];
    return [{ family: family.name, one, person, age, roots: rootsOf(family, person) }];
  })).sort((a, b) => b.age - a.age);
}

const crowd = (year: People): number => familiesOf(year).reduce((sum, f) => sum + f.people.filter((p) => p.left === undefined).length, 0);

/** Who marries next, if anyone does. */
function couple(year: People): Omit<Wedding, 'at'> | null {
  const all = single(year);
  const strip = ({ family, one, person }: (typeof all)[number]): Betrothed => ({ family, one, person });
  for (const a of all) {
    const b = all.find((o) => isMan(o.person) !== isMan(a.person) && !o.roots.some((r) => a.roots.includes(r)));
    if (!b) continue;
    const [bride, groom] = isMan(a.person) ? [b, a] : [a, b];
    // Never away from the first family; otherwise where there are fewer people.
    const size = (name: string): number => (name === year.family.name ? -1 : membersOf(familiesOf(year).find((f) => f.name === name)!, year.months).length);
    return { bride: strip(bride), groom: strip(groom), home: size(bride.family) < size(groom.family) ? bride.family : groom.family };
  }
  const waiting = all.find((p) => p.age >= WEDDING.waits);
  if (!waiting || crowd(year) >= WEDDING.most) return null;
  const man = !isMan(waiting.person);
  const away = NEWCOMERS.filter((n) => n.name !== waiting.family && !year.families.some((f) => f.name === n.name));
  const like = (away.length ? away : NEWCOMERS.filter((n) => n.name !== waiting.family))[year.months % (away.length || NEWCOMERS.length - 1)]!.name;
  const person: Person = { name: freeName(year, man ? MEN : WOMEN, year.months), kin: man ? 'son-in-law' : 'daughter-in-law', born: year.months - 12 * waiting.age };
  const guest: Betrothed = { family: null, one: -1, person, like };
  return man ? { bride: strip(waiting), groom: guest, home: waiting.family } : { bride: guest, groom: strip(waiting), home: waiting.family };
}

/** Whose clothes and colours someone keeps for life: those of the family they grew up in. */
export function placeAmong(year: Pick<Year, 'family' | 'families'>, { family, one, person, like }: Betrothed): NonNullable<Person['from']> {
  if (!family) return { family: like!, nth: 2 };
  const { people } = [year.family, ...year.families].find((f) => f.name === family)!;
  return { family, one, nth: people.slice(0, one).filter((p) => p.born !== undefined && !p.from && isMan(p) === isMan(person)).length };
}

type Couple = Pick<Wedding, 'bride' | 'groom'>;
const surname = (name: string): string => name.split(' ').at(-1)!;

/** A house of their own: null when that would leave someone alone, or when the village has enough of them. */
function ownHome(year: Year, { bride, groom }: Wedding): Neighbour | null {
  if (year.families.filter((f) => f.couple).length >= WEDDING.houses || year.families.some((f) => !f.house)) return null;
  const alone = [bride, groom].some(({ family }) => {
    const old = family && familiesOf(year).find((f) => f.name === family);
    return old && membersOf(old, year.months).length - 1 < WEDDING.company;
  });
  if (alone) return null;
  const [hers, his] = [bride, groom].map((b) => surname(b.family ?? b.like!));
  const name = [`${hers} ${his}`, `${his} ${hers}`].find((n) => !year.families.some((f) => f.name === n));
  if (!name) return null;
  const raised = [groom, bride].flatMap((b) => year.families.find((f) => f.name === b.family) ?? [])[0];
  const wed = year.months;
  const own = (b: Betrothed, kin: Kin): Person => ({ ...(b.person.name ? { name: b.person.name } : {}), kin, ...(b.person.born === undefined ? {} : { born: b.person.born }), wed, from: placeAmong(year, b) });
  return {
    name, trade: raised?.trade ?? 'flour', taste: raised?.taste ?? 'orchard', people: [own(bride, 'mother'), own(groom, 'father')],
    house: null, since: null, wishes: [], granted: [], standing: 'new', goodMonths: 0, plentyMonths: 0, couple: { bride, groom },
  };
}

type Change = (name: string, people: (list: readonly Person[]) => readonly Person[]) => void;
const changing = (year: Mutable<Year>): Change => (name, people) => {
  if (year.family.name === name) year.family = { ...year.family, people: people(year.family.people) };
  else year.families = year.families.map((f) => (f.name === name ? { ...f, people: people(f.people) } : f));
};
const mark = (one: number, more: Partial<Person>) => (list: readonly Person[]): Person[] => list.map((p, i) => (i === one ? { ...p, ...more } : p));

/** Their house stands: they leave the old ones, and babies may come. */
export function moveOut(year: Mutable<Year>, { bride, groom }: Couple, name: string): void {
  const change = changing(year);
  for (const { family, one } of [bride, groom]) if (family) change(family, mark(one, { left: year.months }));
  if (crowd(year) >= WEDDING.most) return;
  const names: string[] = [];
  change(name, (list) => [...list, ...WEDDING.babies.map((after, i): Person => {
    const girl = (year.seed + year.months + i) % 2 === 0;
    names.push(freeName(year, girl ? GIRLS : BOYS, year.seed + year.months + i, names));
    return { name: names[i]!, kin: girl ? 'daughter' : 'son', born: year.months + after };
  })]);
}

/** The two of them at home, and the babies still to come. */
function marry(year: Mutable<Year>, { bride, groom, home }: Wedding): void {
  const [stays, comes] = bride.family === home ? [bride, groom] : [groom, bride];
  const wed = year.months;
  const change = changing(year);
  // The name of the family is what the first one goes by, and its babies are the player's to name.
  const named = home !== year.family.name;
  const babies = crowd(year) < WEDDING.most ? WEDDING.babies : [];
  const names: string[] = [];
  if (comes.family) change(comes.family, mark(comes.one, { wed, left: wed }));
  change(home, (list) => {
    const at = list.length;
    const { mother: _, head: __, ...person } = comes.person;
    const kin: Kin = isMan(person) ? 'son-in-law' : 'daughter-in-law';
    const spouse: Person = { ...person, kin, wed, from: placeAmong(year, comes) };
    const mother = isMan(person) ? stays.one : at;
    const side = ['niece', 'nephew'].includes(stays.person.kin);
    return [...mark(stays.one, { wed })(list), spouse, ...babies.map((after, i): Person => {
      const girl = (year.seed + wed + i) % 2 === 0;
      const name = named ? freeName(year, girl ? GIRLS : BOYS, year.seed + wed + i, names) : undefined;
      if (name) names.push(name);
      return { ...(name ? { name } : {}), kin: girl ? (side ? 'niece' : 'granddaughter') : side ? 'nephew' : 'grandson', born: wed + after, mother };
    })];
  });
}

/** Once a month: the couple goes home after the feast, or two others tell that they are going to marry. */
export function celebrate(year: Mutable<Year>, farm: Farm, events: YearEvent[]): void {
  const altar = altarOf(year, farm);
  const { wedding, months } = year;
  if (wedding && months > wedding.at) {
    const home = ownHome(year, wedding);
    if (home) {
      const change = changing(year);
      for (const { family, one } of [wedding.bride, wedding.groom]) if (family) change(family, mark(one, { wed: months }));
      year.families = [...year.families, home];
      events.push({ kind: 'own-house', wedding });
    } else marry(year, wedding);
    year.wedding = null;
  } else if (wedding && months === wedding.at && !altar) {
    // Without a church they wait for the next good month.
    let at = months + 1;
    while (!WEDDING.months.includes(monthOf(at))) at++;
    year.wedding = { ...wedding, at };
  }
  // One couple at a time: the last one may still be waiting for the house.
  if (year.wedding || year.families.some((f) => f.couple && !f.house) || !altar || !WEDDING.months.includes(monthOf(months + 1))) return;
  const last = Math.max(-Infinity, ...familiesOf(year).flatMap((f) => f.people.map((p) => p.wed ?? -Infinity)));
  const next = months + 1 - last < WEDDING.gap ? null : couple(year);
  if (!next) return;
  year.wedding = { ...next, at: months + 1 };
  events.push({ kind: 'engaged', wedding: year.wedding });
}
