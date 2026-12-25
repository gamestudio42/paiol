import { createHistory, execute, poseOf, redo, squareUp, undo } from '@paiol/sim';
import type { Command, History, Problem, World } from '@paiol/sim';
import type { Year } from '@paiol/ano';
import { forget, read, write } from '../core/keep';
import { loadYear, moveYear, yearFrom, newYear, yearOn } from '../year/almanac';
import { clearingsOf, groundOf } from '../world/clearings';
import { LARGO, YARD } from '../world/land';
import { emptySite, readyCorner, withCommons } from './sites';

/** The place of the player and the one that came ready. Each keeps its own things and its own year. */
export type Site = 'mine' | 'corner';
const KEYS: Readonly<Record<Site, string>> = { mine: 'paiol.property.1', corner: 'paiol.corner.1' };
/** What was there before starting over, whole. */
const SPARES: Readonly<Record<Site, string>> = { mine: 'paiol.before.1', corner: 'paiol.corner-before.1' };
const SITE = 'paiol.site.1';
/** Places that already got what the largo starts with, so what the player removes stays removed. */
const COMMONS = 'paiol.commons.1';

interface Visit {
  history: History;
  year: Year;
  /** Whole places set aside by starting over, so that can be undone too. */
  readonly shelf: { history: History; year: Year }[];
}

/** What the player has built: undo, redo and a copy kept in this browser. */
export class Session {
  private readonly visits: Partial<Record<Site, Visit>> = {};
  private at: Visit;
  site: Site;
  onChange: (world: World, how: 'step' | 'swap') => void = () => {};

  constructor() {
    sortOldCopy();
    this.site = read(SITE) === 'corner' ? 'corner' : 'mine';
    this.at = this.open(this.site);
  }

  /** The year of this place. Time does not go back with undo, only with another place. */
  get year(): Year {
    return this.at.year;
  }

  set year(year: Year) {
    this.at.year = year;
  }

  private get history(): History {
    return this.at.history;
  }

  private get shelf(): Visit['shelf'] {
    return this.at.shelf;
  }

  private open(site: Site): Visit {
    const known = this.visits[site];
    if (known) return known;
    let kept = load(KEYS[site]);
    const given = (read(COMMONS) as Site[] | null) ?? [];
    if (!given.includes(site)) {
      const world = kept;
      if (world && !Object.keys(world.pieces).some((id) => poseOf(world, id).z > LARGO.z - LARGO.depth / 2)) kept = withCommons(world);
      write(COMMONS, [...given, site]);
    }
    const visit: Visit = { history: createHistory(kept ?? freshSite(site)), year: kept ? loadYear(site, kept) ?? yearOn(kept) : newYear(), shelf: [] };
    this.visits[site] = visit;
    return visit;
  }

  /** Goes to the other place. The one left behind stays as it is, and its time stands still. */
  goTo(site: Site): void {
    if (site === this.site) return;
    this.site = site;
    this.at = this.open(site);
    write(SITE, site);
    this.accept(this.history, 'swap');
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

  startFrom(world: World): void {
    this.keepSpare();
    this.shelf.push({ history: this.history, year: this.year });
    this.year = newYear();
    this.accept(createHistory(world), 'swap');
  }

  private keepSpare(): void {
    write(SPARES[this.site], { world: this.world, year: this.year });
  }

  /** The place from before starting over is still kept. */
  get hasSpare(): boolean {
    return read(SPARES[this.site]) !== null;
  }

  /** Changes places with the one from before starting over, so neither is ever lost. */
  bringBack(): void {
    const world = load(SPARES[this.site], (kept) => (kept as { world: World } | null)?.world ?? null);
    if (!world) return;
    const { year } = read(SPARES[this.site]) as { year: Year };
    this.keepSpare();
    this.shelf.length = 0;
    this.year = yearFrom(year, world) ?? yearOn(world);
    this.accept(createHistory(world), 'swap');
  }

  private accept(history: History, how: 'step' | 'swap' = 'step'): void {
    this.at.history = history;
    write(KEYS[this.site], history.world);
    this.onChange(history.world, how);
  }
}

export const freshSite = (site: Site): World => withCommons(site === 'corner' ? readyCorner() : emptySite());

/** Both places used to share one copy. What grew from the ready corner goes to the place of the corner. */
function sortOldCopy(): void {
  if (read(SITE) !== null) return;
  const kept = load(KEYS.mine);
  const same = kept ? Object.values(readyCorner().pieces).filter((p) => { const old = kept.pieces[p.id]; return old?.type === p.type; }).length : 0;
  const corner = same >= Object.keys(readyCorner().pieces).length * 0.75;
  if (corner) {
    write(KEYS.corner, kept);
    moveYear('mine', 'corner');
    forget(KEYS.mine);
  }
  write(SITE, corner ? 'corner' : 'mine');
}

function load(key: string, pick: (kept: unknown) => World | null = (kept) => kept as World | null): World | null {
  try {
    const world = pick(read(key));
    if (!world || world.width !== YARD.width || world.depth !== YARD.depth) return null;
    const ids = Object.keys(world.pieces);
    // Throws when a piece leans on something that is not there.
    for (const id of ids) if (!Number.isFinite(poseOf(world, id).x)) return null;
    // Plots drawn askew used to have their rows across. The ground they take is the same.
    const pieces = Object.fromEntries(ids.map((id) => [id, squareUp(world.pieces[id]!)]));
    // Places from before the largo gain it.
    return ids.length && Number.isInteger(world.nextId) ? { ...world, pieces, more: [LARGO, ...clearingsOf(world).map(groundOf)] } : null;
  } catch {
    return null;
  }
}
