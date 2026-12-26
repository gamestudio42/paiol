import { createHistory, execute, poseOf, redo, squareUp, undo } from '@paiol/sim';
import type { Command, History, Problem, World } from '@paiol/sim';
import type { Year } from '@paiol/ano';
import { forget, read, write } from '../core/keep';
import { loadYear, YEAR, yearFrom, newYear, yearOn } from '../year/almanac';
import { clearingsOf, groundOf } from '../world/clearings';
import { LARGO, YARD } from '../world/land';
import { MOVES_OLD_VILLAGES, moveVillage } from './moving';
import { emptySite, withCommons } from './sites';

/** The game that goes on by itself. Its year is kept by the almanac. */
const NOW = 'paiol.property.1';
/** The last game that these rules could not open, untouched. */
const OUTGROWN = 'paiol.outgrown.1';
/** Places that already got what the largo starts with, so what the player removes stays removed. */
const COMMONS = 'paiol.commons.1';

/** Where a whole game may be kept. `last` is the one left behind by a new game or by another one opened, kept by itself. */
export const SLOTS = ['1', '2', '3', '4', '5', '6'] as const;
export type Slot = (typeof SLOTS)[number] | 'last';
const keyOf = (slot: Slot): string => (slot === 'last' ? 'paiol.before.1' : `paiol.save.${slot}`);

/** A whole game: the land and its year always go together. */
interface Saved {
  readonly world: World;
  readonly year: Year;
  /** When it was kept, in milliseconds. Those from before there were saves have none. */
  readonly at?: number;
}
export interface SavedGame {
  readonly slot: Slot;
  readonly year: Year;
  readonly pieces: number;
  readonly at: number | null;
}

/** What the player has built: undo, redo and a copy kept in this browser. */
export class Session {
  private history: History;
  /** Time does not go back with undo, only with another game. */
  year: Year;
  /** Whole games set aside by a new one, so that can be undone too. */
  private readonly shelf: { history: History; year: Year }[] = [];
  /** A game was here, and these rules could not open it. */
  readonly outgrown: boolean;
  onChange: (world: World, how: 'step' | 'swap') => void = () => {};

  constructor() {
    if (MOVES_OLD_VILLAGES) restoreOutgrown();
    const found = read(NOW);
    let kept = check(found);
    // A game that no longer opens is set aside as it was, before the new one takes its place.
    this.outgrown = !!found && !kept;
    if (this.outgrown && read(OUTGROWN) === null) write(OUTGROWN, { world: found, year: read(YEAR) });
    const given = (read(COMMONS) as string[] | null) ?? [];
    if (!given.includes('mine')) {
      const world = kept;
      if (world && !Object.keys(world.pieces).some((id) => poseOf(world, id).z > LARGO.z - LARGO.depth / 2)) kept = withCommons(world);
      write(COMMONS, [...given, 'mine']);
    }
    this.history = createHistory(kept ?? freshSite());
    this.year = kept ? loadYear(kept) ?? yearOn(kept) : newYear();
  }

  get world(): World {
    return this.history.world;
  }

  get canUndo(): boolean {
    return this.history.past.length + this.shelf.length > 0;
  }

  get canRedo(): boolean {
    return this.history.future.length > 0;
  }

  /** Time has passed, or something was built. */
  get started(): boolean {
    return !this.untouched || this.year.seconds !== newYear().seconds;
  }

  /** Nothing worth keeping yet. */
  private get untouched(): boolean {
    return this.year.months === 0 && Object.keys(this.world.pieces).length <= Object.keys(freshSite().pieces).length;
  }

  run(command: Command): Problem | null {
    const done = execute(this.history, command);
    if (!done.ok) return done.problem;
    if (done.history !== this.history) this.accept(done.history);
    return null;
  }

  undo(): void {
    if (this.history.past.length) this.accept(undo(this.history));
    else if (this.shelf.length) {
      const { history, year } = this.shelf.pop()!;
      this.year = year;
      this.accept(history, 'swap');
    }
  }

  redo(): void {
    if (this.canRedo) this.accept(redo(this.history));
  }

  /** The game of now is left behind, but not lost: undo brings it back, and so does its place among the saves. */
  startOver(): void {
    this.change(freshSite(), newYear());
  }

  /** The saves that can be opened. */
  get saves(): readonly SavedGame[] {
    return [...SLOTS, 'last' as const].flatMap((slot) => {
      const game = open(slot);
      return game ? [{ slot, year: game.year, pieces: Object.keys(game.world.pieces).length, at: game.at ?? null }] : [];
    });
  }

  /** False when there was no room for it. */
  save(slot: Slot): boolean {
    return write(keyOf(slot), { world: this.world, year: this.year, at: Date.now() } satisfies Saved);
  }

  /** Opens a game that was kept. The save stays as it is. */
  load(slot: Slot): boolean {
    const game = open(slot);
    if (game) this.change(game.world, game.year);
    return !!game;
  }

  erase(slot: Slot): void {
    forget(keyOf(slot));
  }

  private change(world: World, year: Year): void {
    if (!this.untouched) {
      this.save('last');
      this.shelf.push({ history: this.history, year: this.year });
    }
    this.year = year;
    this.accept(createHistory(world), 'swap');
  }

  private accept(history: History, how: 'step' | 'swap' = 'step'): void {
    this.history = history;
    write(NOW, history.world);
    this.onChange(history.world, how);
  }
}

/** The game that an earlier version set aside goes among the saves, moved, where there is a free place. */
function restoreOutgrown(): void {
  const aside = read(OUTGROWN) as { world?: unknown; year?: unknown } | null;
  const world = check(aside?.world);
  const slot = SLOTS.find((s) => read(keyOf(s)) === null);
  if (!world || !slot) return;
  if (write(keyOf(slot), { world, year: yearFrom(aside!.year, world) ?? yearOn(world), at: Date.now() } satisfies Saved)) forget(OUTGROWN);
}

const freshSite = (): World => withCommons(emptySite());

function open(slot: Slot): Saved | null {
  const kept = read(keyOf(slot)) as Partial<Saved> | null;
  const world = check(kept?.world);
  return world ? { world, year: yearFrom(kept?.year, world) ?? yearOn(world), ...(Number.isFinite(kept?.at) ? { at: kept!.at! } : {}) } : null;
}

/** A kept place, if it still makes sense to these rules. */
function check(kept: unknown): World | null {
  try {
    const world = kept as World | null | undefined;
    if (!world || world.width !== YARD.width || world.depth !== YARD.depth) return null;
    // The largo moved to make room for the stream: a place from before that would have it under water.
    // Since then it only grew, away from the water, and what was in it stays where it is.
    const largo = world.more?.[0];
    if (!largo || largo.z - largo.depth / 2 !== LARGO.z - LARGO.depth / 2) {
      const moved = MOVES_OLD_VILLAGES && largo ? moveVillage(world) : null;
      return moved && check(moved);
    }
    const ids = Object.keys(world.pieces);
    // Throws when a piece leans on something that is not there.
    for (const id of ids) if (!Number.isFinite(poseOf(world, id).x)) return null;
    // Plots drawn askew used to have their rows across. The ground they take is the same.
    const pieces = Object.fromEntries(ids.map((id) => [id, squareUp(world.pieces[id]!)]));
    return ids.length && Number.isInteger(world.nextId) ? { ...world, pieces, more: [LARGO, ...clearingsOf(world).map(groundOf)] } : null;
  } catch {
    return null;
  }
}
