import { DAYLIGHT, farmYearOf, monthOf } from './calendar';
import { FOLIA, LIGHT, SECONDS_PER_MONTH } from './numbers';
import type { PieceId, Year } from './types';

/** Seconds of a whole folia: from the end of the Christmas dusk to the end of the first dawn of January. */
export const FOLIA_LASTS = (LIGHT.dusk / 2 + LIGHT.night + LIGHT.dawn) * SECONDS_PER_MONTH;

/** Seconds of the year that the folia still has. It is gone with the first dawn of January, long before the Reis supper. */
export function foliaLeft({ months, seconds }: Pick<Year, 'months' | 'seconds'>): number {
  const month = monthOf(months);
  if (month === 12) return SECONDS_PER_MONTH - seconds + DAYLIGHT.from;
  return month === 1 ? Math.max(0, DAYLIGHT.from - seconds) : 0;
}

/** The ways between the doors, in metres. */
export interface Ways {
  /** From where they come out of the woods to a door, and from a door to where they go in again. */
  readonly in: (house: PieceId) => number;
  readonly out: (house: PieceId) => number;
  readonly between: (a: PieceId, b: PieceId) => number;
}

/** Metres walked from the first door on, until they are gone. */
export const wayAfter = (round: readonly PieceId[], ways: Ways): number =>
  round.length ? round.slice(1).reduce((sum, id, i) => sum + ways.between(round[i]!, id), 0) + ways.out(round.at(-1)!) : 0;

/** `perMetre` is how many seconds of the year go by while they walk one metre. */
const lasts = (round: readonly PieceId[], ways: Ways, perMetre: number): number =>
  (ways.in(round[0]!) + wayAfter(round, ways)) * perMetre + round.length * FOLIA.song + FOLIA.spare;

/** The round with one more door, where it lengthens the way the least. */
function withDoor(round: readonly PieceId[], id: PieceId, ways: Ways): PieceId[] {
  let best: PieceId[] = [id];
  let least = Infinity;
  for (let i = 0; i <= round.length; i++) {
    const next = [...round.slice(0, i), id, ...round.slice(i)];
    const long = ways.in(next[0]!) + wayAfter(next, ways);
    if (long < least) { least = long; best = next; }
  }
  return best;
}

/** Fills the time with the doors that are nearest to the round. */
function fill(round: PieceId[], from: readonly PieceId[], ways: Ways, seconds: number, perMetre: number): PieceId[] {
  let now = round;
  for (let left = from.filter((id) => !round.includes(id)); left.length;) {
    const next = left
      .map((id) => ({ id, round: withDoor(now, id, ways) }))
      .map((n) => ({ ...n, long: lasts(n.round, ways, perMetre) }))
      .reduce((a, b) => (b.long < a.long ? b : a));
    if (next.long > seconds) break;
    now = next.round;
    left = left.filter((id) => id !== next.id);
  }
  return now;
}

/**
 * The doors where the folia sings this year, in order. When there is no time for all, the village is shared out
 * in rounds, one each year, so nobody waits forever. `whole` is what a full folia has, `seconds` what is left of it now.
 */
export function foliaRound(houses: readonly PieceId[], ways: Ways, months: number, perMetre: number, whole: number, seconds = whole): PieceId[] {
  const rounds: PieceId[][] = [];
  for (let left = [...houses]; left.length;) {
    const round = fill([left[0]!], left, ways, whole, perMetre);
    rounds.push(round);
    left = left.filter((id) => !round.includes(id));
  }
  if (!rounds.length) return [];
  const turn = farmYearOf(months) % rounds.length;
  // Time that is left over goes to whoever is next.
  const later = [...rounds.slice(turn + 1), ...rounds.slice(0, turn)].flat();
  return keepUp(fill(rounds[turn]!, later, ways, whole, perMetre), ways, perMetre, seconds - FOLIA.spare);
}

/** Leaves out the last doors when there is no more time for them. The first one always stays. */
export function keepUp(round: readonly PieceId[], ways: Ways, perMetre: number, seconds: number): PieceId[] {
  const kept = [...round];
  while (kept.length > 1 && wayAfter(kept, ways) * perMetre + kept.length * FOLIA.song > seconds) kept.pop();
  return kept;
}

/** How long to sing at the first door of what is left of the round: what the way spares, the same for each. */
export const songAt = (round: readonly PieceId[], ways: Ways, perMetre: number, seconds: number): number =>
  Math.max(0, (seconds - FOLIA.spare - wayAfter(round, ways) * perMetre) / Math.max(1, round.length));
