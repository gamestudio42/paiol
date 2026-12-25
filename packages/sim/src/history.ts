import { apply } from './commands';
import type { Command, PieceId, Problem, World } from './types';
import { poseOf } from './world';

interface Step {
  readonly command: Command;
  /** The world on the other side of the step. */
  readonly world: World;
}

/** The current world and how to walk back and forth. Immutable, like the world. */
export interface History {
  readonly world: World;
  readonly past: readonly Step[];
  readonly future: readonly Step[];
}

export type Execution =
  | { readonly ok: true; readonly history: History }
  | { readonly ok: false; readonly history: History; readonly problem: Problem };

export function createHistory(world: World): History {
  return { world, past: [], future: [] };
}

/** Runs a command. Refused commands and ones that change nothing leave no step to undo. */
export function execute(history: History, command: Command): Execution {
  const result = apply(history.world, command);
  if (!result.ok) return { ok: false, history, problem: result.problem };
  if (result.world === history.world) return { ok: true, history };
  const past = [...history.past, { command, world: history.world }];
  return { ok: true, history: { world: result.world, past, future: [] } };
}

/** Returns the same history when there is nothing to undo. */
export function undo(history: History): History {
  const step = history.past[history.past.length - 1];
  if (!step) return history;
  return {
    world: step.world,
    past: history.past.slice(0, -1),
    future: [...history.future, { command: step.command, world: history.world }],
  };
}

/** Returns the same history when there is nothing to redo. */
export function redo(history: History): History {
  const step = history.future[history.future.length - 1];
  if (!step) return history;
  return {
    world: step.world,
    past: [...history.past, { command: step.command, world: history.world }],
    future: history.future.slice(0, -1),
  };
}

export interface Changes {
  readonly added: readonly PieceId[];
  readonly removed: readonly PieceId[];
  /** Pieces standing elsewhere, including those carried by a host. */
  readonly moved: readonly PieceId[];
}

/** What the screen has to redraw between two worlds. A reused id shows as removed and added. */
export function changesBetween(before: World, after: World): Changes {
  const added: PieceId[] = [];
  const removed: PieceId[] = [];
  const moved: PieceId[] = [];
  for (const [id, old] of Object.entries(before.pieces)) {
    const now = after.pieces[id];
    if (!now || now.type !== old.type || now.outline !== old.outline) {
      removed.push(id);
      continue;
    }
    const a = poseOf(before, id);
    const b = poseOf(after, id);
    if (a.x !== b.x || a.z !== b.z || a.rotation !== b.rotation) moved.push(id);
  }
  for (const id of Object.keys(after.pieces)) {
    if (!before.pieces[id] || removed.includes(id)) added.push(id);
  }
  return { added, removed, moved };
}
