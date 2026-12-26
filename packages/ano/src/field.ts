import { nextMonth } from './calendar';
import { CROPS, SOIL, STREAM, WEEDS } from './numbers';
import type { Crop, Field, Month, Mutable, PieceId, Plan, Turn } from './types';

export const DEFAULT_PLAN: Plan = ['corn', 'beans', 'cassava'];

/** Whatever is left in the ground from last year comes out from this month on. */
const CLEARING: readonly Month[] = [11, 12];

export type FieldDraft = Mutable<Field>;

export const clamp = (v: number, min = 0, max = 1): number => Math.min(max, Math.max(min, v));

/** Each new field starts one crop ahead, so there is always corn somewhere for the paiol. */
export function newField(id: PieceId, area: number, others = 0, wet = false): Field {
  const [a, b, c] = DEFAULT_PLAN;
  // The first three share the staples; the next ones bring what else a farm grows.
  const plans: readonly Plan[] = [DEFAULT_PLAN, [b, c, a], [c, a, b], ['rice', 'beans', 'rest'], ['cane', 'peanut', 'rest'], ['pumpkin', 'corn', 'beans'], ['peanut', 'cane', 'rest']];
  return {
    id,
    area,
    // The low ground is for rice, once there is corn somewhere else.
    plan: wet && others ? ['rice', 'rice', 'rice'] : plans[others % plans.length]!,
    ...(wet ? { wet } : {}),
    turn: 0,
    stage: 'idle',
    done: 0,
    crop: null,
    sown: 0,
    growth: 0,
    weeds: 0,
    weeding: false,
    soil: 1,
    yield: 0,
    sownIn: -1,
    grew: null,
    before: null,
  };
}

/** A year in which nothing could be planted does not use up the plan. */
function turnAfter(field: Field): Field['turn'] {
  const used = field.grew !== null || field.plan[field.turn] === 'rest';
  return used ? (((field.turn + 1) % 3) as Field['turn']) : field.turn;
}

const canSow = (turn: Turn, month: Month): boolean =>
  turn !== 'rest' && CROPS[turn].plant.includes(month);

function canSowSoon(field: Field, month: Month): boolean {
  const next = nextMonth(month);
  return canSow(field.plan[next === 10 ? turnAfter(field) : field.turn], next);
}

/** The first of October: the plan moves on. */
export function turnYear(field: FieldDraft): void {
  if (!field.grew) field.soil = clamp(field.soil + SOIL.rest);
  field.turn = turnAfter(field);
  field.before = field.grew;
  field.grew = null;
}

function enter(field: FieldDraft, stage: Field['stage']): void {
  field.stage = stage;
  field.done = 0;
}

function clear(field: FieldDraft): void {
  enter(field, 'idle');
  field.crop = null;
  field.sown = 0;
  field.growth = 0;
  field.weeds = 0;
  field.weeding = false;
  field.yield = 0;
}

/** Rice with its feet in the water, by the stream: it gives more and never tires the land. */
export const isPaddy = (field: Pick<Field, 'wet' | 'crop'>): boolean => field.wet === true && field.crop === 'rice';

/** Portions the field would give if it were harvested now. */
export function yieldOf(field: Field): number {
  if (!field.crop) return 0;
  const soil = SOIL.floor + (1 - SOIL.floor) * field.soil;
  const repeated = isPaddy(field) ? STREAM.rice : field.before === field.crop ? SOIL.repeated : 1;
  const weeds = 1 - WEEDS.cost * field.weeds;
  return field.area * field.sown * CROPS[field.crop].gives * soil * repeated * weeds * field.growth;
}

export const manureFor = (field: Field): number => field.area * SOIL.manurePerArea;

/** Moves the field to what the month asks for. Returns the crop when it has just ripened. */
export function startStage(
  field: FieldDraft,
  month: Month,
  farmYear: number,
  takeManure: (wanted: number) => boolean,
): Crop | null {
  if (field.stage === 'sow' && !CROPS[field.crop!].plant.includes(month)) {
    if (field.done > 0) grow(field);
    else clear(field);
  }
  if (field.stage === 'growing' || field.stage === 'waiting') return ripen(field, month, farmYear);
  const now = field.plan[field.turn];
  const soon = canSowSoon(field, month);
  if (field.stage === 'idle' && (canSow(now, month) || soon)) {
    const poor = field.soil < SOIL.enough;
    enter(field, poor && takeManure(manureFor(field)) ? 'manure' : 'dig');
  } else if (field.stage === 'dug') {
    if (now !== 'rest' && canSow(now, month)) {
      enter(field, 'sow');
      field.crop = now;
      field.sownIn = farmYear;
    } else if (!soon) clear(field);
  }
  return null;
}

function ripen(field: FieldDraft, month: Month, farmYear: number): Crop | null {
  const crop = CROPS[field.crop!];
  const overdue = field.sownIn < farmYear && CLEARING.includes(month);
  if (field.stage === 'waiting') {
    // Keeps `done`: part of it was already pulled.
    if (overdue) field.stage = 'harvest';
    return null;
  }
  const ripe = field.growth >= 1 && crop.harvest.includes(month);
  if (!ripe && !overdue) return null;
  field.yield = yieldOf(field);
  enter(field, crop.waits && !overdue ? 'waiting' : 'harvest');
  return field.crop;
}

function grow(field: FieldDraft): void {
  field.sown = field.done;
  field.grew = field.crop;
  enter(field, 'growing');
}

/** Puts in `area` square metres of work. Returns the portions that came out of the ground. */
export function workField(field: FieldDraft, area: number): number {
  if (field.stage === 'growing') {
    field.weeds = clamp(field.weeds - area / field.area);
    if (field.weeds === 0) field.weeding = false;
    return 0;
  }
  const before = field.done;
  const planted = field.stage === 'harvest' ? field.area * field.sown : field.area;
  field.done = clamp(before + area / planted);
  // Rounding must not leave a sliver for another day.
  if (field.done > 1 - 1e-9) field.done = 1;
  const taken = field.stage === 'harvest' ? (field.done - before) * field.yield : 0;
  if (field.done === 1) finish(field);
  return taken;
}

function finish(field: FieldDraft): void {
  switch (field.stage) {
    case 'manure':
      field.soil = clamp(field.soil + SOIL.manure);
      return enter(field, 'dig');
    case 'dig':
      return enter(field, 'dug');
    case 'sow':
      return grow(field);
    case 'waiting':
    case 'harvest': {
      const change = isPaddy(field) ? 0 : CROPS[field.crop!].soil;
      // The same crop again brings nothing new to the soil.
      const gain = change > 0 && field.before === field.crop ? 0 : change;
      field.soil = clamp(field.soil + gain, SOIL.poorest);
      return clear(field);
    }
  }
}

/** Takes some of a crop that waits in the ground. Returns how much came out. */
export function pull(field: FieldDraft, wanted: number): number {
  const left = field.yield * (1 - field.done);
  const taken = Math.min(left, wanted);
  if (left - taken < 1e-6) finish(field);
  else field.done += taken / field.yield;
  return taken;
}

export function growField(field: FieldDraft): void {
  if (field.stage !== 'growing') return;
  field.growth = clamp(field.growth + 1 / CROPS[field.crop!].growsFor);
  if (field.growth > 1 - 1e-9) field.growth = 1;
  field.weeds = clamp(field.weeds + WEEDS.perDay);
  if (field.weeds >= WEEDS.from) field.weeding = true;
}

export interface FieldLook {
  /** 0 is pale and thin, 1 is dark and tall. */
  readonly richness: number;
  /** Plant height, 0 to 1. */
  readonly height: number;
  /** Green to golden, 0 to 1. */
  readonly gold: number;
  /** How much of the field is dug, planted or still standing, row by row, 0 to 1. */
  readonly dug: number;
  readonly standing: number;
  readonly weeds: number;
}

/** Everything the player should read on the field itself, without a panel. */
export function fieldLook(field: Field): FieldLook {
  const { stage, done, growth, sown, soil, weeds, crop } = field;
  // Corn stays green for the pamonha and dries at the end, all at once.
  const dries = crop === 'corn' ? 0.92 : 0.75;
  const standing =
    stage === 'sow'
      ? done
      : stage === 'harvest' || stage === 'waiting'
        ? sown * (1 - done)
        : stage === 'growing'
          ? sown
          : 0;
  return {
    richness: soil,
    height: crop ? growth * (0.55 + 0.45 * soil) : 0,
    gold: crop && !CROPS[crop].waits ? clamp((growth - dries) / (1 - dries)) : 0,
    dug: stage === 'dig' ? done : stage === 'idle' || stage === 'manure' ? 0 : 1,
    standing,
    weeds,
  };
}
