import { babyOf } from './people';
import { CARE } from './numbers';
import type { Family, PieceId, Person, Year, YearEvent } from './types';

/** Someone of the village, by family and place among its `people`. A null house is the first family's. */
export interface Someone { readonly family: string; readonly house: PieceId | null; readonly one: number; readonly person: Person }

type People = Pick<Year, 'family' | 'families'>;
interface Home { readonly family: Family; readonly house: PieceId | null }

/** The first family and everyone who has a house, in the order they came. */
const homesOf = (year: People): Home[] => [{ family: year.family, house: null }, ...year.families.flatMap((f) => (f.house ? [{ family: f, house: f.house }] : []))];

function find(homes: readonly Home[], is: (person: Person) => boolean): Someone | null {
  for (const { family, house } of homes) {
    const one = family.people.findIndex((p) => p.left === undefined && is(p));
    if (one >= 0) return { family: family.name, house, one, person: family.people[one]! };
  }
  return null;
}

/** The grandmother of the first family knows the herbs and the prayers. */
export const healerOf = (year: People): Someone | null => find(homesOf(year).slice(0, 1), (p) => p.kin === 'grandmother');

const MIDWIVES: readonly string[] = ['Eulália', 'Firmina', 'Luzia'];
/** The first of these to come to live here. Until then, the grandmother of the first family sees to it. */
export const midwifeOf = (year: People): Someone | null => find(homesOf(year).slice(1), (p) => p.name !== undefined && MIDWIVES.includes(p.name)) ?? healerOf(year);

/** Which of a family is the mother of a baby. */
const motherOf = ({ people }: Pick<Family, 'people'>, baby: Person): number => baby.mother ?? people.findIndex((p) => p.kin === 'mother');

/** A baby on the way, or just born. */
export interface Birth { readonly family: string; readonly house: PieceId | null; readonly mother: number; readonly baby: Person }
const birthsIn = (year: People, month: number): Birth[] => homesOf(year).flatMap(({ family, house }) => family.people.filter((p) => p.born === month && p.left === undefined).map((baby) => ({ family: family.name, house, mother: motherOf(family, baby), baby })));

/** Where the midwife is now, from the day she is called to the end of that month. She sees to one house at a time. */
export const birthsAt = (year: Year): Birth[] => (year.days >= CARE.called ? birthsIn(year, year.months + 1) : []);
/** Babies the neighbours are coming to see. */
export const newbornsAt = (year: Year): Birth[] => (year.days >= CARE.visits[0] && year.days < CARE.visits[1] ? birthsIn(year, year.months).filter((b) => (b.baby.born ?? 0) > 0) : []);

/** It shows on her. */
export const isExpecting = (family: Pick<Family, 'people'>, one: number, months: number): boolean =>
  family.people.some((p) => p.born !== undefined && p.born > months && p.born <= months + CARE.shows && motherOf(family, p) === one);

/** The house that the healer visits this month, and null when she is not on her way. Homes with a baby come every other month. */
export function blessingAt(year: Year): { readonly family: string; readonly house: PieceId | null } | null {
  if (year.days < CARE.blessing[0] || year.days >= CARE.blessing[1] || !healerOf(year)) return null;
  const homes = homesOf(year);
  const withBaby = homes.filter(({ family }) => babyOf(family, year.months));
  const from = year.months % 2 && withBaby.length ? withBaby : homes.length > 1 ? homes.slice(1) : homes;
  const { family, house } = from[Math.floor(year.months / 2) % from.length]!;
  return { family: family.name, house };
}

/** A family that goes to the house of another. A null house is the first family's. */
export interface Company { readonly guest: PieceId | null; readonly host: PieceId | null }

/** Who has company today. Every house calls on every other one in time, and a house with a newborn is left to rest. */
export function companyAt(year: Year): Company[] {
  if (year.days < CARE.company[0] || year.days >= CARE.company[1]) return [];
  const homes = homesOf(year).filter(({ family }) => !family.people.some((p) => p.born === year.months && p.born > 0));
  const n = homes.length;
  if (n < 2) return [];
  const out: Company[] = [];
  const busy = new Set<number>();
  for (let i = 0; i < n && out.length < (n >= CARE.crowded ? 2 : 1); i++) {
    const guest = (year.months + i) % n;
    const host = (guest + 1 + (Math.floor(year.months / n) % (n - 1))) % n;
    if (busy.has(guest) || busy.has(host)) continue;
    busy.add(guest).add(host);
    out.push({ guest: homes[guest]!.house, host: homes[host]!.house });
  }
  return out;
}

export const herbDay = ({ days }: Pick<Year, 'days'>): boolean => CARE.herbs.some(([from, to]) => days >= from && days < to);

export function announceCare(year: Year, events: YearEvent[]): void {
  if (year.days !== CARE.called) return;
  const [birth] = birthsAt(year);
  const midwife = midwifeOf(year);
  if (birth && midwife) events.push({ kind: 'called', family: birth.family, midwife: midwife.person });
}
