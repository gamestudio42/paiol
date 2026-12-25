import { CHURCH, PATRONS } from './numbers';
import type { Church, ChurchPart, Farm, Month, Patron, PieceId, Year } from './types';

type WithChurch = Pick<Year, 'church'>;

/** In the order they go up. The ground is marked as soon as the piece is placed. */
export const CHURCH_PARTS: readonly ChurchPart[] = ['walls', 'roof', 'towers', 'bells', 'floor', 'paint'];
const ALL = CHURCH_PARTS.length * CHURCH.part;
/** From this many parts on there is a roof over the altar, and mass is said inside. */
const ROOFED = CHURCH_PARTS.indexOf('roof') + 1;

const NO_CHURCH: Church = { patron: null, founded: false, work: 0, gave: null };
/** For places where the church stood before it was built part by part: `standing` keeps it whole. */
export const churchFrom = (standing: boolean): Church => (standing ? { ...NO_CHURCH, founded: true, work: ALL } : NO_CHURCH);

/** Parts ready, 0 to 6, with a fraction for the one going up. */
export const raisedOf = ({ church }: WithChurch): number => (church.founded ? Math.min(CHURCH_PARTS.length, Math.round((church.work / CHURCH.part) * 1e6) / 1e6) : 0);

/** The part going up; null when nothing is missing. */
export const partNow = (year: WithChurch): ChurchPart | null => CHURCH_PARTS[Math.floor(raisedOf(year))] ?? null;

const find = (farm: Farm, type: string): PieceId | null => farm.pieces.find((p) => p.type === type)?.id ?? null;

/** The church, once it has a roof. */
export const roofedChurch = (year: WithChurch, farm: Farm): PieceId | null => (raisedOf(year) >= ROOFED ? find(farm, 'church') : null);

/** A church or the chapel of the largo, which can have a patron and a feast of its own. */
export const parishOf = (farm: Farm): PieceId | null => find(farm, 'church') ?? find(farm, 'village-chapel');

/** Where people marry: in the church once it has a roof, or in the chapel of the largo. */
export const altarOf = (year: WithChurch, farm: Farm): PieceId | null => roofedChurch(year, farm) ?? find(farm, 'village-chapel');

/** The month of the quermesse. A church with no patron yet keeps it in August. */
export function feastMonth({ church }: WithChurch, farm: Farm): Month | null {
  if (!parishOf(farm)) return null;
  if (church.patron) return PATRONS[church.patron];
  return find(farm, 'church') ? 8 : null;
}

/** Where everyone goes to build today, if there is something to raise. */
export function buildingAt(year: Pick<Year, 'church' | 'days'>, farm: Farm): PieceId | null {
  const [from, to] = CHURCH.days;
  if (!year.church.founded || !partNow(year) || year.days < from || year.days >= to) return null;
  return find(farm, 'church');
}

export interface Raised {
  readonly church: Church;
  /** Parts that got ready with this. */
  readonly ready: readonly ChurchPart[];
}

/** Adds to the building. Before the ground is marked it is kept, up to almost a whole part. */
export function raise(church: Church, amount: number): Raised {
  const work = Math.min(church.founded ? ALL : CHURCH.part - 1, church.work + amount);
  const now = { ...church, work };
  return { church: now, ready: CHURCH_PARTS.slice(Math.floor(raisedOf({ church })), Math.floor(raisedOf({ church: now }))) };
}

/** What a quermesse brings in: more with every kind of food made here and every trade in the village. */
export const giftOf = (year: Pick<Year, 'made' | 'families'>): number =>
  CHURCH.feast + Math.min(CHURCH.stalls, year.made.length + new Set(year.families.filter((f) => f.house).map((f) => f.trade)).size);

export const isPatron = (id: string): id is Patron => id in PATRONS;
