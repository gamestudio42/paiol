import { fishingAt, washingAt } from '@paiol/ano';
import type { Household, Member, Year } from '@paiol/ano';
import type { Post } from './household';
import { fishingSpots, playingSpots, washingSpots } from './stream';
import type { BankSpot } from './stream';

/** The name of the place in a `Post`. */
const BANK = 'stream';

/** Women of some houses take the clothes to the stream, and a child goes along. `busy` tells who has something else to see to. */
export function atTheStream(year: Year, homes: readonly Household[], on: boolean, busy: (home: number, one: number) => boolean): Post[][] {
  const calls: Post[][] = homes.map(() => []);
  if (!on) return calls;
  const [stones, shallows] = [washingSpots(), playingSpots()];
  washingAt(year, homes).forEach(({ home, washes, plays }, i) => {
    const post = ({ who, one }: Member, { x, y, z, turn }: BankSpot, more: Pick<Post, 'chore' | 'tool' | 'errand'>): Post =>
      ({ who, one, piece: BANK, access: { x, z }, at: { x, y, z, turn }, taste: 1, stay: 60, ...more });
    if (!stones[i] || busy(home, washes.one)) return;
    calls[home]!.push(post(washes, stones[i], { chore: 'wash', tool: 'washing', errand: 'washing' }));
    if (plays && !busy(home, plays.one)) calls[home]!.push(post(plays, shallows[i]!, { chore: i % 2 ? 'dance' : 'squat', tool: null, errand: 'paddling' }));
  });
  return calls;
}

/** Late in the day some children sit on a trunk by the water with a rod, beside the oldest of their house. */
export function onTheBank(year: Year, homes: readonly Household[], busy: (home: number, one: number) => boolean): Post[][] {
  const calls: Post[][] = homes.map(() => []);
  const trunks = fishingSpots();
  fishingAt(year, homes).forEach(({ home, elder, children }, i) => {
    [elder, ...children].forEach(({ who, one }, k) => {
      const spot = trunks[i]?.[k];
      if (!spot || busy(home, one)) return;
      calls[home]!.push({ who, one, piece: BANK, access: spot.behind, at: { x: spot.x, y: spot.y, z: spot.z, turn: spot.turn }, taste: 1, stay: 60, chore: 'fish', tool: k ? 'small-rod' : 'rod', errand: 'fishing' });
    });
  });
  return calls;
}
