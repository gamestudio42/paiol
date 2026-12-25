import { AGING } from './numbers';
import type { Family, Kin, Person, Who } from './types';

/** Years of age when someone gets off the back of the mother, and when they work beside the grown ones. */
export const AGES = { walks: 2, youth: 13, grown: 18 } as const;

const MEN: ReadonlySet<Kin> = new Set(['father', 'grandfather', 'uncle', 'son', 'nephew', 'grandson', 'son-in-law']);
const ELDERS: ReadonlySet<Kin> = new Set(['grandmother', 'grandfather']);

export const isMan = ({ kin }: Person): boolean => MEN.has(kin);

/** Whole years; null for who is already grown. Nobody here gets old: the ones who came grown stay as they are. */
export const ageOf = ({ born }: Person, months: number): number | null => (born === undefined ? null : Math.floor((months - born) / 12));

/** What someone does in the house now. Null for a baby, who goes on a back, and for who was not born yet. */
export function placeOf(person: Person, months: number): Who | null {
  if (person.left !== undefined) return null;
  if (ELDERS.has(person.kin)) return 'grandmother';
  const age = ageOf(person, months);
  if (age !== null && age < AGES.walks) return null;
  if (age !== null && age < AGES.youth) return 'child';
  return isMan(person) ? 'father' : 'mother';
}

/** Someone who is up and about. */
export interface Member {
  /** Which of `people` they are. It stays the same as the family grows. */
  readonly one: number;
  readonly who: Who;
  readonly person: Person;
}

/** Everyone in the house who walks. Whoever eats, wears shoes and has something to do. */
export const membersOf = (family: Pick<Family, 'people'>, months: number): Member[] =>
  family.people.flatMap((person, one) => {
    const who = placeOf(person, months);
    return who ? [{ one, who, person }] : [];
  });

const isGrown = ({ person }: Member): boolean => person.born === undefined;

/**
 * Who is at the head of the trade: whoever the family says, or else the first man, or else the first woman.
 * Only among the ones who work, so an old master leaves the workshop to the next one.
 */
export function headOf(members: readonly Member[]): Member | null {
  const workers = members.filter((m) => m.who === 'mother' || m.who === 'father');
  const grown = workers.filter(isGrown);
  const from = grown.length ? grown : workers;
  return from.find((m) => m.person.head) ?? from.find((m) => m.who === 'father') ?? from[0] ?? members[0] ?? null;
}

/** On whose back the baby goes: the mother, or whoever else there is. */
export const carrierOf = (members: readonly Member[], baby: Person | null = null): Member | null =>
  members.find((m) => m.one === baby?.mother) ?? members.find((m) => m.person.kin === 'mother') ?? members.find((m) => m.who === 'mother' && isGrown(m)) ?? null;

export const babyOf = (family: Pick<Family, 'people'>, months: number): Person | null =>
  family.people.find((p) => { const age = ageOf(p, months); return age !== null && age >= 0 && age < AGES.walks; }) ?? null;

/** How the years show on who came grown. They go on as they were in everything else, and nobody dies here. */
export interface Aging { readonly grey: 0 | 1 | 2; readonly old: boolean; readonly cane: boolean }
export function agingOf({ kin, born }: Person, one: number, monthsHere: number): Aging {
  // Not everyone at the same time.
  const years = monthsHere / 12 - ((one * 7) % 4) * 0.75;
  if (born !== undefined) return { grey: 0, old: false, cane: false };
  if (ELDERS.has(kin)) return { grey: 0, old: true, cane: years >= AGING.elder };
  return { grey: years >= AGING.white ? 2 : years >= AGING.grey ? 1 : 0, old: years >= AGING.old, cane: years >= AGING.cane };
}

/** Ages are told as of the day they arrive. */
export const arriving = (people: readonly Person[], months: number): Person[] =>
  people.map((p) => (p.born === undefined ? p : { ...p, born: p.born + months }));

const GIRLS: readonly string[] = ['Tavares', 'Assis'];

/**
 * The people of a year kept before each one had a name and an age. They go on as they were, and from now on the
 * child grows. The baby that Dona Prado always had on her back is now one of them.
 */
export function peopleFrom(name: string, kept: unknown, months: number): Person[] {
  const people = (Array.isArray(kept) ? kept : []).flatMap((p: unknown): Person[] => {
    if (typeof p === 'object' && p && typeof (p as Person).kin === 'string') return [p as Person];
    if (p === 'mother' || p === 'father' || p === 'grandmother') return [{ kin: p }];
    return p === 'child' ? [{ kin: GIRLS.includes(name) ? 'daughter' : 'son', born: months - 7 * 12 }] : [];
  });
  if (!people.length) return [{ kin: 'mother' }, { kin: 'father' }];
  const old = (kept as unknown[]).some((p) => typeof p === 'string');
  return old && name === 'Prado' ? [...people, { kin: 'daughter', born: months - 6 }] : people;
}
