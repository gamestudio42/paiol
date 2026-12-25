import { lightAt, monthOf, seasonOf } from './calendar';
import { buildingAt, roofedChurch } from './church';
import { feastAt } from './feasts';
import { WORKSHOPS } from './families';
import { fittingOf } from './shoes';
import { craftsAtWork } from './crafts';
import { pamonhadaAt } from './pamonhada';
import { CRAFT_TURN, CROPS, GOOD_TOOLS, MILKING, VILLAGE, WORK } from './numbers';
import type { Assignment, Farm, Field, Month, PieceId, Task, Tool, Who, Year } from './types';

export type FieldTask = keyof typeof WORK;

/** Most pressing first. */
const FIELD_TASKS: readonly FieldTask[] = ['harvest', 'sow', 'manure', 'dig', 'weed'];

const TOOLS: Readonly<Record<Task, Tool | null>> = {
  manure: 'shovel',
  dig: 'mattock',
  sow: 'hoe',
  weed: 'hoe',
  harvest: 'basket',
  store: 'basket',
  garden: 'hoe',
  feed: 'basket',
  gather: 'eggs',
  milk: 'pail',
  cook: 'spoon',
  make: null,
  firewood: 'axe',
  mend: 'hammer',
  build: 'hammer',
  pamonhada: null,
  fitting: null,
  play: null,
  coffee: null,
  supper: null,
  talk: null,
  sleep: null,
  mass: null,
  folia: null,
  feast: null,
};

/** Firewood is cut in the dry months; repairs fill the others. */
const FIREWOOD: readonly Month[] = [5, 6, 7, 8];

export function taskOf(field: Field): FieldTask | null {
  if (field.stage === 'growing') return field.weeding ? 'weed' : null;
  return FIELD_TASKS.find((task) => task === field.stage) ?? null;
}

/** The field that needs hands today. */
export function fieldAtWork(year: Year, farm: Farm): { field: Field; task: FieldTask } | null {
  let best: { field: Field; task: FieldTask } | null = null;
  for (const { id } of farm.pieces) {
    const field = year.fields[id];
    const task = field && taskOf(field);
    if (!field || !task) continue;
    if (!best || FIELD_TASKS.indexOf(task) < FIELD_TASKS.indexOf(best.task)) best = { field, task };
  }
  return best;
}

/** A harvest of another family, on the days when neighbours come to help. */
export function mutiraoAt(year: Year, farm: Farm): PieceId | null {
  if (!farm.all || year.days < VILLAGE.mutirao[0] || year.days >= VILLAGE.mutirao[1]) return null;
  const field = farm.all.find((p) => p.type === 'field' && year.fields[p.id]?.stage === 'harvest');
  return field && !farm.pieces.includes(field) ? field.id : null;
}

function first(farm: Farm, ...types: string[]): PieceId | null {
  for (const type of types) {
    const piece = farm.pieces.find((p) => p.type === type);
    if (piece) return piece.id;
  }
  return null;
}

/** What each person is doing now and with which tool. */
export function routineOf(year: Year, farm: Farm): Assignment[] {
  const { light, through } = lightAt(year.seconds);
  if (light === 'day') return dayRoutine(year, farm);
  const together = (task: Task, at: PieceId | null): Assignment[] =>
    year.family.people.map((who) => ({ who, task, tool: TOOLS[task], at }));
  switch (feastAt(year, farm)) {
    case 'mass':
      return together('mass', roofedChurch(year, farm) ?? first(farm, 'village-chapel', 'chapel'));
    // The singers come from outside and the family receives them at the door.
    case 'folia':
      return together('folia', first(farm, 'porch', 'house'));
    case 'reis':
      return together('feast', first(farm, 'porch', 'house'));
    case 'sao-joao':
      return together('feast', first(farm, 'bonfire', 'house'));
    case 'quermesse':
      return together('feast', first(farm, 'church', 'village-chapel'));
    case null:
      break;
  }
  if (light === 'night') return together('sleep', first(farm, 'house'));
  // The pamonha is eaten where it was made, by everyone.
  const party = light === 'dusk' && pamonhadaAt(year, farm);
  if (party) return together('pamonhada', party.house);
  const kitchen = first(farm, 'outdoor-kitchen', 'house');
  if (light === 'dawn') return together('coffee', kitchen);
  if (through < 0.5) return together('supper', kitchen);
  return together('talk', first(farm, 'porch', 'bench', 'house'));
}

/** The work of the month, in daylight. */
export function dayRoutine(year: Year, farm: Farm): Assignment[] {
  const month = monthOf(year.months);
  const job = fieldAtWork(year, farm);
  const crafts = craftsAtWork(year, farm);
  const gathering = crafts.find((craft) => craft.together)?.piece;
  const turn = Math.floor(year.days / CRAFT_TURN);
  const helping = mutiraoAt(year, farm);
  const building = buildingAt(year, farm);
  const shop = first(farm, ...WORKSHOPS);
  const party = pamonhadaAt(year, farm);
  // A field that asks for hands, or a counter, keeps one of them.
  const stays = job || first(farm, 'store') ? (year.family.people.includes('father') ? 'father' : 'mother') : null;

  // Milking is for the grandmother, or for the mother of a house without one.
  const pasture = MILKING.some(([from, to]) => year.days >= from && year.days < to) ? first(farm, 'pasture') : null;
  const milker = year.family.people.includes('grandmother') ? 'grandmother' : 'mother';

  const fitting = job ? null : fittingOf(year, farm);
  if (fitting) return year.family.people.map((who) => ({ who, task: 'fitting', tool: null, at: fitting }));

  const ofField = (who: 'mother' | 'father'): Assignment => {
    const { field, task } = job!;
    const paiol = first(farm, 'paiol');
    // One picks, the other carries it home, and the paiol fills in front of the player.
    if (task === 'harvest' && !CROPS[field.crop!].waits && who === 'father' && paiol) {
      return { who, task: 'store', tool: TOOLS.store, at: paiol };
    }
    const tool = task === 'harvest' && field.crop === 'cassava' ? 'mattock' : TOOLS[task];
    return { who, task, tool, at: field.id };
  };

  const assign = (who: Who): Assignment => {
    const doing = (task: Task, at: PieceId | null): Assignment => ({
      who,
      task,
      tool: TOOLS[task],
      at,
    });
    if (party && who !== stays) return doing('pamonhada', party.house);
    if (pasture && who === milker && !(job && who === 'mother') && !gathering) return doing('milk', pasture);
    // The day of the pig and the salted beef take the whole house.
    if (gathering && who !== 'child') return doing('make', gathering.id);
    // Otherwise they take turns, and the kitchen, the garden and the firewood get theirs.
    const craft = (shift: number, every: number): Assignment | null => {
      const free = (turn + shift) % every !== 0 && crafts[(turn + shift) % crafts.length];
      return free ? doing('make', free.piece.id) : null;
    };
    switch (who) {
      case 'father':
        if (job) return ofField(who);
        if (helping) return doing('harvest', helping);
        // Someone always stays at the counter.
        if (building && !first(farm, 'store')) return doing('build', building);
        // The master of a trade is in the workshop most of the time.
        if (shop && turn % 4 !== 3) return doing('make', shop);
        if (crafts.length > 1 && craft(1, 2)) return craft(1, 2)!;
        if (FIREWOOD.includes(month)) return doing('firewood', null);
        return doing('mend', first(farm, 'shed', 'paiol', 'house'));
      case 'mother': {
        if (job) return ofField(who);
        if (building) return doing('build', building);
        const making = crafts.length ? craft(0, 3) : null;
        if (making) return making;
        const garden = first(farm, 'garden');
        if (!garden) return doing('cook', first(farm, 'outdoor-kitchen', 'house'));
        const dry = seasonOf(month) === 'dry';
        return { ...doing('garden', garden), tool: dry ? 'watering-can' : 'hoe' };
      }
      case 'grandmother':
        // With everyone in the field, the pans are hers.
        if (job && crafts.length && craft(0, 2)) return craft(0, 2)!;
        return doing('cook', first(farm, 'outdoor-kitchen', 'house'));
      case 'child': {
        const animals = first(farm, 'coop', 'pigsty');
        // Corn for the hens, and then the eggs.
        if (turn % 4 > 1 && first(farm, 'coop')) return doing('gather', animals);
        return animals ? doing('feed', animals) : doing('play', null);
      }
    }
  };
  return year.family.people.map(assign);
}

/** Square metres of field work done in a day. */
export function workDone(routine: readonly Assignment[], task: FieldTask, farm: Farm): number {
  const hands = routine.filter((a) => a.task === task || (task === 'harvest' && a.task === 'store'));
  return hands.length * WORK[task] * (farm.goodTools ? GOOD_TOOLS : 1);
}
