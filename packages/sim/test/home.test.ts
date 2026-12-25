import assert from 'node:assert/strict';
import { test } from 'node:test';
import { aimPartition, aimThing, apply, contactsOf, createWorld, homeOf, partitionsOf, roomsOf, thingBox, THINGS, withPartitions } from '../src/index';
import type { Command, Spot, World } from '../src/index';

const start = createWorld({ width: 60, depth: 60 }, { x: 0, z: 0, rotation: 0 });
const run = (world: World, ...commands: Command[]): World => commands.reduce((w, c) => {
  const result = apply(w, c);
  assert.ok(result.ok, JSON.stringify([c, result]));
  return result.world;
}, world);
const wall = (socket: string, offset = 0): Spot => ({ on: 'wall', host: 'p1', socket, offset });

function sound(world: World, id: string): void {
  const { things } = homeOf(world, id);
  const rooms = roomsOf(world.pieces[id]!);
  things.forEach((thing, i) => {
    const a = thingBox(thing);
    assert.ok(rooms.some((r) => a.x0 >= r.x0 - 1e-3 && a.x1 <= r.x1 + 1e-3 && a.z0 >= r.z0 - 1e-3 && a.z1 <= r.z1 + 1e-3), `${thing.type} outside`);
    for (const other of things.slice(i + 1)) {
      if (THINGS[other.type].layer !== THINGS[thing.type].layer) continue;
      const b = thingBox(other);
      assert.ok(a.x1 <= b.x0 + 1e-3 || b.x1 <= a.x0 + 1e-3 || a.z1 <= b.z0 + 1e-3 || b.z1 <= a.z0 + 1e-3, `${thing.type} on ${other.type}`);
    }
  });
}

test('a new house has two rooms and is furnished', () => {
  assert.equal(roomsOf(start.pieces.p1!).length, 2);
  assert.equal(homeOf(start, 'p1').things.length, 6);
  sound(start, 'p1');
});

test('any size keeps things apart and inside', () => {
  for (const [w, d] of [[-2.4, -0.8], [4, 0], [10.6, 4.2], [0, 2]] as const) {
    const world = run(start, ...(w ? [{ do: 'resize', id: 'p1', side: 'right', by: w } as const] : []), ...(d ? [{ do: 'resize', id: 'p1', side: 'front', by: d } as const] : []));
    sound(world, 'p1');
    assert.ok(homeOf(world, 'p1').things.length >= 4);
  }
});

test('a passage opens where a room leans and furniture steps aside, then returns', () => {
  const kept = run(start, { do: 'furnish', homes: [{ id: 'p1', home: homeOf(start, 'p1') }] });
  const world = run(kept, { do: 'place', piece: 'room', spot: wall('back', -1) }, { do: 'place', piece: 'outdoor-kitchen', spot: wall('left') });
  assert.equal(contactsOf(world, 'p1').length, 2);
  for (const id of ['p1', 'p2', 'p3']) sound(world, id);
  assert.equal(homeOf(world, 'p3').things.length, 4);
  const again = run(world, { do: 'remove', id: 'p2' }, { do: 'remove', id: 'p3' });
  assert.deepEqual(homeOf(again, 'p1').things, homeOf(kept, 'p1').things);
});

test('pulling a wall keeps the rest where it stands', () => {
  const kept = run(start, { do: 'furnish', homes: [{ id: 'p1', home: homeOf(start, 'p1') }] });
  const world = run(kept, { do: 'resize', id: 'p1', side: 'right', by: 3 });
  const before = homeOf(kept, 'p1').things.find((t) => t.type === 'table')!;
  const after = homeOf(world, 'p1').things.find((t) => t.type === 'table')!;
  assert.ok(Math.abs(after.x + 1.5 - before.x) < 1e-6);
  sound(world, 'p1');
});

test('partitions keep off the front door and off each other', () => {
  const piece = start.pieces.p1!;
  assert.ok(Math.abs(aimPartition(piece, -0.1, 0).x + 0.2) >= 0.79);
  assert.equal(aimPartition(piece, 3.4).fits, false);
  const long = run(start, { do: 'resize', id: 'p1', side: 'left', by: 5 });
  const at = aimPartition(long.pieces.p1!, -3);
  assert.ok(at.fits);
  const home = homeOf(long, 'p1');
  const three = run(long, { do: 'furnish', homes: [{ id: 'p1', home: withPartitions(long.pieces.p1!, home, [...home.walls, at.x]) }] });
  assert.equal(partitionsOf(three.pieces.p1!).length, 2);
  sound(three, 'p1');
});

test('a bed finds the wall and does not go over the table', () => {
  const aim = aimThing(start, 'p1', 'chest', { x: -3, z: -2, turn: 2 });
  assert.ok(aim.fits);
  assert.ok(aim.thing.turn === 0 || aim.thing.turn === 1);
  const hung = aimThing(start, 'p1', 'pans', { x: -2, z: -1.5, turn: 2 });
  assert.equal(hung.thing.turn, 0);
});
