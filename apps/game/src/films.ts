import { FILMS, playFilms, WAY_IN } from '@paiol/animacoes';
import type { Film } from '@paiol/animacoes';
import { read, write } from './core/keep';

export type Ending = 'ended' | 'skipped' | 'failed';

/** What was already told in a film, kept in this browser. */
const SEEN = 'paiol.films.1';
const kept = read(SEEN);
const seen = new Set<string>(Array.isArray(kept) ? (kept as string[]) : []);
export const wasSeen = (what: string): boolean => seen.has(what);

async function play(films: readonly Film[], what: string, label: string, sound: boolean, ifSilenced: 'wait' | 'mute', skipAll = false): Promise<Ending> {
  const how = await playFilms({ urls: films.map((name) => `cenas/${FILMS[name]}`), label, sound, ifSilenced, skipAll }).done;
  if (how !== 'failed') write(SEEN, [...seen.add(what)]);
  return how;
}

/** The studio, the dedication and the village being sewn. The first time each one is skipped by itself, so nobody misses the dedication; later one click skips all. */
export const playWayIn = (sound: boolean): Promise<Ending> => play(WAY_IN, 'way-in', 'Abertura', sound, 'wait', wasSeen('way-in'));

/** Someone arrives for the first time. Marked at once, so a film that is missing is not asked for again in this visit. */
export function playArrival(who: 'folia' | 'trader', sound: boolean): Promise<Ending> {
  seen.add(who);
  return play([who], who, who === 'folia' ? 'A folia de Reis chega cantando' : 'O tropeiro chega ao largo', sound, 'mute');
}

/** The opening that began before the game was ready, for the game to go on from it. */
export const first: { opening: Promise<Ending> | null } = { opening: null };
