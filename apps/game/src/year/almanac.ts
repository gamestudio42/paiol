import { applyToYear, areaOf, churchFrom, createYear, dateOf, pass, peopleFrom, SECONDS_PER_MONTH, unlockOld, weatherOf } from '@paiol/ano';
import type { Barter, CalendarDate, Farm, GardenPlant, GemChoice, Patron, Plan, Year, YearEvent } from '@paiol/ano';
import { footprintOf, homeOf, poseOf } from '@paiol/sim';
import type { World } from '@paiol/sim';
import { read, write } from '../core/keep';
import { clearingAt, clearingsOf } from '../world/clearings';
import { LARGO } from '../world/land';
import { ownerOf } from '../world/owners';
import { isLowGround } from '../world/stream';
import { HOURS } from '../render/daylight';
import type { Heavens } from '../render/daylight';

export type Hour = 'month' | keyof typeof HOURS;
export type SkyChoice = 'month' | 'clear' | 'cloudy' | 'rain';
export const SPEEDS = [0, 1, 4] as const;
export type Speed = (typeof SPEEDS)[number];

const SKIES: Record<Exclude<SkyChoice, 'month'>, Omit<Heavens, 'hour'>> = {
  clear: { rain: 0, cloud: 0.1, mist: 0 },
  cloudy: { rain: 0, cloud: 0.75, mist: 0 },
  rain: { rain: 0.65, cloud: 0.9, mist: 0 },
};
export const YEAR = 'paiol.year.1';
const VIEW = 'paiol.sky.1';

export const newYear = (): Year => createYear(undefined, 1 + Math.floor(Math.random() * 1e6));

/** For neighbours kept before families got on in life. */
const START = { standing: 'new', goodMonths: 0, plentyMonths: 0 } as const;

/** A new year on land that was already built on. A church from before it went up part by part came whole, and stays whole. */
export const yearOn = (world: World): Year => unlockOld({ ...newYear(), church: churchFrom(Object.values(world.pieces).some((p) => p.type === 'church')) }, standingOn(world));
/** Only what stands there, which is all it takes to tell what is open. */
const standingOn = (world: World): Farm => ({ pieces: Object.values(world.pieces).map(({ id, type }) => ({ id, type, x: 0, z: 0, area: 0 })) });

/** The year kept in this browser, if it still makes sense to these rules. */
export const loadYear = (world: World): Year | null => yearFrom(read(YEAR), world);

/** A kept year, with whatever it did not know yet. */
export function yearFrom(kept: unknown, world: World): Year | null {
  const year = kept as Year | null;
  if (!year || typeof year !== 'object' || !Number.isFinite(year.months) || !Number.isFinite(year.seconds) || !Array.isArray(year.lots) || !year.fields) return null;
  try {
    // Families that had shoes for mass before there was a shoemaker keep them.
    const shod = [...(year.standing && year.standing !== 'new' ? [year.family.name] : []), ...(year.families ?? []).filter((f) => f.standing && f.standing !== 'new').map((f) => f.name)];
    const fresh = { ...yearOn(world), ...year };
    const all: Year = { ...fresh, goods: { ...createYear().goods, ...fresh.goods }, quilt: year.quilt ?? null, shoes: year.shoes ?? { ...fresh.shoes, shod }, 
      // Before each one had a name and an age, a family was a list of places in the house.
      family: { ...fresh.family, people: peopleFrom(fresh.family.name, fresh.family.people, fresh.months) },
      families: fresh.families.map((f) => ({ ...START, ...f, people: peopleFrom(f.name, f.people, fresh.months) })) };
    // From before pieces opened little by little: what the village already reached is open.
    const known = Array.isArray(year.unlocked) && year.gathered ? all : unlockOld(all, standingOn(world));
    pass(known, { pieces: [] }, 0);
    dateOf(known);
    return known;
  } catch {
    return null;
  }
}

/** Lets the year pass over what the player built. The rules are in `@paiol/ano`; this keeps the clock. */
export class Almanac {
  farm: Farm = { pieces: [] };
  speed: Speed = 1;
  hour: Hour = 'month';
  sky: SkyChoice = 'month';
  private unsaved = 0;

  constructor(private readonly place: { year: Year }) {
    const view = read(VIEW) as { hour?: Hour; sky?: SkyChoice } | null;
    if (view?.hour && (view.hour === 'month' || view.hour in HOURS)) this.hour = view.hour;
    if (view?.sky && (view.sky === 'month' || view.sky in SKIES)) this.sky = view.sky;
    window.addEventListener('pagehide', () => this.save());
  }

  get year(): Year {
    return this.place.year;
  }

  /** What the rules need to know about the place. */
  look(world: World): void {
    const open = clearingsOf(world);
    this.farm = {
      pieces: Object.values(world.pieces).map((piece) => {
        const { id, type } = piece;
        const { x, z } = poseOf(world, id);
        const home = ownerOf(world, piece);
        const straw = type === 'house' && homeOf(world, id).outside.roof === 'straw';
        return { id, type, x, z, area: areaOf(footprintOf(world, id)), ...(home ? { home } : {}), ...(straw ? { straw } : {}), ...(type === 'house' && clearingAt(open, x, z) ? { wide: true } : {}), ...(type === 'house' && Math.abs(x - LARGO.x) <= LARGO.width / 2 && Math.abs(z - LARGO.z) <= LARGO.depth / 2 ? { town: true } : {}), ...(type === 'field' && isLowGround(footprintOf(world, id)) ? { wet: true } : {}) };
      }),
    };
  }

  update(dt: number): readonly YearEvent[] {
    const { year, events } = pass(this.year, this.farm, dt * this.speed);
    this.place.year = year;
    this.unsaved += dt;
    if (this.unsaved > 5 || events.length) this.save();
    return events;
  }

  get date(): CalendarDate {
    return dateOf(this.year);
  }

  /** What to show overhead. Locking the hour or the sky never touches the rules. */
  get heavens(): Heavens {
    const sky = this.sky === 'month' ? weatherOf(this.year) : SKIES[this.sky];
    return { hour: this.hour === 'month' ? this.year.seconds / SECONDS_PER_MONTH : HOURS[this.hour], rain: sky.rain, cloud: sky.cloud, mist: sky.mist };
  }

  choose(view: { hour?: Hour; sky?: SkyChoice }): void {
    Object.assign(this, view);
    write(VIEW, { hour: this.hour, sky: this.sky });
  }

  /** Says yes to a family that wants to come. */
  welcome(name: string): void {
    const done = applyToYear(this.year, { do: 'welcome', name });
    if (done.ok) this.place.year = done.year;
    this.save();
  }

  /** Closes a deal with the muleteer or in the store. False when it can not be done any more. */
  trade(barter: Barter): boolean {
    const done = applyToYear(this.year, { do: 'trade', trade: barter });
    if (done.ok) this.place.year = done.year;
    this.save();
    return done.ok;
  }

  /** The saint of the church and the month of its feast. */
  christen(patron: Patron): void {
    const done = applyToYear(this.year, { do: 'patron', patron });
    if (done.ok) this.place.year = done.year;
    this.save();
  }

  /** The player saw the new patches of the quilt. */
  admire(): void {
    const done = applyToYear(this.year, { do: 'admire' });
    if (done.ok) this.place.year = done.year;
    this.save();
  }

  /** What becomes of the diamond. False when there is none. */
  gem(choice: GemChoice): boolean {
    const done = applyToYear(this.year, { do: 'gem', choice });
    if (done.ok) this.place.year = done.year;
    this.save();
    return done.ok;
  }

  /** What the player wants planted. */
  plan(field: string, plan: Plan): void {
    const done = applyToYear(this.year, { do: 'plan', field, plan });
    if (done.ok) this.place.year = done.year;
    this.save();
  }

  /** What the player wants in a garden. */
  sow(garden: string, plants: readonly GardenPlant[]): void {
    const done = applyToYear(this.year, { do: 'beds', garden, plants });
    if (done.ok) this.place.year = done.year;
    this.save();
  }

  save(): void {
    this.unsaved = 0;
    write(YEAR, this.year);
  }
}
