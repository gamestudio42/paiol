import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  aimMove,
  aimPlace,
  aimResize,
  apply,
  changesBetween,
  createHistory,
  createWorld,
  drawArea,
  drawLine,
  execute,
  footprintOf,
  PALETTE,
  pullableSides,
  PIECES,
  poseOf,
  redo,
  sizeOf,
  socketsOf,
  TURN_STEP,
  undo,
  type Command,
  type History,
  type PieceType,
  type Pose,
  type ProblemCode,
  type Spot,
  type World,
  frameOf,
  squareUp,
} from '../src/index';

const HOUSE = 'p1';
const QUARTER = Math.PI / 2;

const start = (house: Pose = { x: 0, z: 0, rotation: 0 }): World =>
  createWorld({ width: 60, depth: 60 }, house);
const ground = (x: number, z: number, rotation = 0): Spot => ({ on: 'ground', x, z, rotation });
const wall = (host: string, socket: string, offset = 0): Spot => ({
  on: 'wall',
  host,
  socket,
  offset,
});

function must(world: World, command: Command): World {
  const result = apply(world, command);
  assert.ok(result.ok, JSON.stringify(result));
  return result.world;
}
const put = (world: World, piece: PieceType, spot: Spot): World =>
  must(world, { do: 'place', piece, spot });

function refuses(world: World, command: Command, code: ProblemCode): void {
  const result = apply(world, command);
  assert.equal(result.ok, false);
  if (!result.ok) assert.equal(result.problem.code, code);
}

function near(actual: Pose, x: number, z: number, rotation: number): void {
  assert.ok(Math.hypot(actual.x - x, actual.z - z) < 1e-9, JSON.stringify(actual));
  const apart = Math.sin((actual.rotation - rotation) / 2);
  assert.ok(Math.abs(apart) < 1e-9, JSON.stringify(actual));
}

function run(history: History, command: Command): History {
  const result = execute(history, command);
  assert.ok(result.ok, JSON.stringify(result));
  return result.history;
}

test('a piece stands whole in the yard or in the largo, never between them', () => {
  const largo = { x: 0, z: 40, width: 30, depth: 30 };
  let world = createWorld({ width: 40, depth: 40 }, { x: 0, z: 0, rotation: 0 }, [largo]);
  world = put(world, 'church', ground(0, 40));
  refuses(world, { do: 'place', piece: 'well', spot: ground(12, 22) }, 'outside');
  refuses(world, { do: 'move', id: 'p2', spot: ground(8, 48) }, 'outside');
});

test('every piece fits in one yard', () => {
  assert.equal(PALETTE.length, 166);
  let world = start();
  world = put(world, 'porch', wall(HOUSE, 'front'));
  world = put(world, 'room', wall(HOUSE, 'right'));
  world = put(world, 'outdoor-kitchen', wall(HOUSE, 'back'));
  world = put(world, 'paiol', ground(-10, 0));
  world = put(world, 'coop', ground(-10, 8));
  world = put(world, 'garden', ground(10, 8));
  world = put(world, 'mango-tree', ground(0, 12));
  world = put(world, 'bench', ground(0, 13));
  world = put(world, 'well', ground(-5, 15));
  world = put(world, 'oven', ground(5, 15));
  world = put(world, 'clothesline', ground(0, 18));
  world = put(world, 'cart', ground(-16, 0));
  world = put(world, 'shed', ground(-20, 10));
  world = put(world, 'pigsty', ground(-20, 18));
  world = put(world, 'pasture', ground(20, -15));
  world = put(world, 'field', ground(20, 20));
  world = put(world, 'fence', ground(-20, -10));
  const kitchens = ['smokehouse', 'jerky-rack', 'monjolo', 'sweet-kitchen', 'dairy', 'coffee-yard'] as const;
  kitchens.forEach((piece, i) => { world = put(world, piece, ground(-22 + i * 8, 27)); });
  let feast = createWorld({ width: 90, depth: 40 });
  const largo = ['village-chapel', 'church', 'wayside-cross', 'nativity', 'food-stall', 'sweet-stall', 'drink-stall', 'auction', 'music-stage', 'feast-mast', 'feast-bonfire'] as const;
  largo.forEach((piece, i) => { feast = put(feast, piece, ground(-39 + (i % 6) * 14, i < 6 ? -9 : 11)); });
  const small = ['dovecote', 'flowers', 'bonfire', 'chapel', 'orange-tree', 'banana', 'privy'] as const;
  small.forEach((piece, i) => { world = put(world, piece, ground(-12 + i * 3, -20)); });
  assert.equal(Object.keys(world.pieces).length, 31);
});

test('an attached piece touches its wall and faces out, whatever the house rotation', () => {
  const world = put(start(), 'porch', wall(HOUSE, 'front', 1));
  near(poseOf(world, 'p2'), 1, 3.45, 0);
  near(poseOf(put(start(), 'room', wall(HOUSE, 'right')), 'p2'), 5.45, 0, QUARTER);
  const turned = put(start({ x: 10, z: 5, rotation: QUARTER }), 'porch', wall(HOUSE, 'front', 1));
  near(poseOf(turned, 'p2'), 13.45, 4, QUARTER);
});

test('every wall of a tilted house accepts a piece without hitting the house', () => {
  const world = start({ x: 3, z: -2, rotation: 0.7 });
  for (const socket of socketsOf(world.pieces[HOUSE]!)) put(world, 'porch', wall(HOUSE, socket.id));
});

test('rooms chain, and the door stays free', () => {
  let world = put(start(), 'room', wall(HOUSE, 'right'));
  world = put(world, 'room', wall('p2', 'front'));
  near(poseOf(world, 'p3'), 8.95, 0, QUARTER);
  refuses(world, { do: 'place', piece: 'room', spot: wall(HOUSE, 'front') }, 'blocks-door');
});

test('refuses bad joints, collisions and the outside', () => {
  const world = put(start(), 'room', wall(HOUSE, 'back', -1.75));
  const place = (piece: PieceType, spot: Spot): Command => ({ do: 'place', piece, spot });
  refuses(world, place('porch', ground(0, 15)), 'needs-wall');
  refuses(world, place('paiol', wall(HOUSE, 'left')), 'needs-ground');
  refuses(world, place('room', wall(HOUSE, 'back', 2)), 'off-wall');
  refuses(world, place('room', wall(HOUSE, 'nowhere')), 'unknown');
  refuses(world, place('room', wall('p99', 'back')), 'unknown');
  refuses(world, place('paiol', ground(29.5, 0)), 'outside');
  refuses(world, place('paiol', ground(NaN, 0)), 'outside');
  const hit = apply(world, place('paiol', ground(0, 0)));
  assert.deepEqual(hit, { ok: false, problem: { code: 'blocked', blockedBy: [HOUSE] } });
  put(world, 'room', wall(HOUSE, 'back', 1.75));
});

test('a small piece fully inside a big one is a collision', () => {
  const world = put(start(), 'garden', ground(12, 0));
  refuses(world, { do: 'place', piece: 'bench', spot: ground(12, 0) }, 'blocked');
});

test('moving or turning the house carries what leans on it', () => {
  let world = put(start(), 'room', wall(HOUSE, 'right'));
  world = put(world, 'porch', { ...wall('p2', 'front'), width: 3.5 } as Spot);
  const moved = must(world, { do: 'move', id: HOUSE, spot: ground(5, 5, QUARTER) });
  near(poseOf(moved, 'p2'), 5, -0.45, Math.PI);
  assert.deepEqual(changesBetween(world, moved), { added: [], removed: [], moved: ['p1', 'p2', 'p3'] });
  const crowded = put(world, 'paiol', ground(0, 9, 0));
  refuses(crowded, { do: 'turn', id: HOUSE, angle: -QUARTER }, 'blocked');
});

test('a piece cannot lean on itself or on what leans on it', () => {
  let world = put(start(), 'room', wall(HOUSE, 'right'));
  world = put(world, 'room', wall('p2', 'front'));
  refuses(world, { do: 'move', id: 'p2', spot: wall('p3', 'front') }, 'own-wall');
  refuses(world, { do: 'move', id: 'p2', spot: wall('p2', 'front') }, 'own-wall');
});

test('turning spins on the ground and walks around on walls', () => {
  let world = put(start(), 'coop', ground(10, 0));
  for (let i = 0; i < 24; i++) world = must(world, { do: 'turn', id: 'p2', angle: TURN_STEP });
  near(poseOf(world, 'p2'), 10, 0, 0);

  world = put(start(), 'room', wall(HOUSE, 'right'));
  const sockets: string[] = [];
  for (let i = 0; i < 3; i++) {
    world = must(world, { do: 'turn', id: 'p2', angle: 1 });
    const { spot } = world.pieces.p2!;
    sockets.push(spot.on === 'wall' ? spot.socket : '');
  }
  assert.deepEqual(sockets, ['back', 'left', 'right']);
  world = must(world, { do: 'turn', id: 'p2', angle: -1 });
  assert.equal((world.pieces.p2!.spot as { socket: string }).socket, 'left');

  world = put(start(), 'room', wall(HOUSE, 'right'));
  world = put(world, 'room', wall(HOUSE, 'left'));
  world = put(world, 'porch', wall(HOUSE, 'back'));
  refuses(world, { do: 'turn', id: 'p2', angle: 1 }, 'no-other-wall');
});

test('taking down a room takes what leans on it; the house stays', () => {
  let world = put(start(), 'room', wall(HOUSE, 'right'));
  world = put(world, 'porch', { ...wall('p2', 'front'), width: 3.5 } as Spot);
  assert.deepEqual(Object.keys(must(world, { do: 'remove', id: 'p2' }).pieces), [HOUSE]);
  refuses(world, { do: 'remove', id: HOUSE }, 'permanent');
});

test('undo and redo walk through every command', () => {
  let history = createHistory(start());
  const seen = [history.world];
  const commands: Command[] = [
    { do: 'place', piece: 'room', spot: wall(HOUSE, 'right') },
    { do: 'place', piece: 'paiol', spot: ground(-10, 0) },
    { do: 'move', id: HOUSE, spot: ground(1, 1, 0.3) },
    { do: 'turn', id: 'p2', angle: 1 },
    { do: 'remove', id: 'p3' },
  ];
  for (const command of commands) {
    history = run(history, command);
    seen.push(history.world);
  }
  const last = history;
  for (const world of seen.slice(0, -1).reverse()) {
    history = undo(history);
    assert.deepEqual(history.world, world);
  }
  assert.equal(undo(history), history);
  for (const world of seen.slice(1)) {
    history = redo(history);
    assert.deepEqual(history.world, world);
  }
  assert.equal(redo(history), history);
  assert.deepEqual(history, last);
});

test('refused and empty commands leave no undo step; a new one drops the redo', () => {
  const history = run(createHistory(start()), { do: 'place', piece: 'coop', spot: ground(10, 0) });
  assert.equal(run(history, { do: 'move', id: 'p2', spot: ground(10, 0) }), history);
  const refused = execute(history, { do: 'move', id: 'p2', spot: ground(0, 0) });
  assert.equal(refused.ok, false);
  assert.equal(refused.history, history);

  const other = run(undo(history), { do: 'place', piece: 'bench', spot: ground(10, 0) });
  assert.equal(other.future.length, 0);
  assert.deepEqual(changesBetween(history.world, other.world), {
    added: ['p2'],
    removed: ['p2'],
    moved: [],
  });
});

test('the world and its commands survive JSON', () => {
  const world = put(start(), 'room', wall(HOUSE, 'right', 0.5));
  const command: Command = { do: 'turn', id: 'p2', angle: 1 };
  assert.deepEqual(
    must(JSON.parse(JSON.stringify(world)), JSON.parse(JSON.stringify(command))),
    must(world, command),
  );
});

test('a drawn garden keeps its shape and leaves its notch free', () => {
  // An L with the notch at its far corner, drawn in either direction.
  const points = [
    [10, 0], [18, 0], [18, 4], [14, 4], [14, 8], [10, 8],
  ].map(([x, z]) => ({ x: x!, z: z! }));
  for (const drawn of [points, [...points].reverse()]) {
    const world = must(start(), { do: 'place', piece: 'garden', ...drawArea(drawn) });
    const corners = footprintOf(world, 'p2').map((p) => `${p.x},${p.z}`).sort();
    assert.deepEqual(corners, points.map((p) => `${p.x},${p.z}`).sort());
    put(world, 'coop', ground(16, 6));
    refuses(world, { do: 'place', piece: 'coop', spot: ground(12, 6) }, 'blocked');
    refuses(world, { do: 'place', piece: 'coop', spot: ground(14, 5) }, 'blocked');
  }
  const bow = [[0, 0], [4, 4], [4, 0], [0, 5]].map(([x, z]) => ({ x: x! + 10, z: z! }));
  refuses(start(), { do: 'place', piece: 'garden', ...drawArea(bow) }, 'bad-outline');
});

test('aiming an attached piece grabs the closest wall', () => {
  const aim = aimPlace(start(), 'porch', { x: 0.2, z: 3.8, rotation: 1 });
  assert.equal(aim.problem, null);
  near(aim.pose, 0, 3.45, 0);
  const room = aimPlace(start(), 'room', { x: 0.2, z: -3, rotation: 1 });
  assert.deepEqual(room.command, { do: 'place', piece: 'room', spot: wall(HOUSE, 'back', 0) });
  const loose = aimPlace(start(), 'room', { x: 0.2, z: -3, rotation: 1 }, { magnet: false });
  near(loose.pose, 0.2, -4.15, Math.PI);
  assert.equal(aimPlace(start(), 'porch', { x: 20, z: 0, rotation: 0 }).problem?.code, 'needs-wall');
});

test('aiming at a taken stretch slides beside the neighbour', () => {
  const world = put(start(), 'room', wall(HOUSE, 'back', -1.95));
  // The back wall faces -z, so offset -1.95 stands at x = 1.95.
  const aim = aimPlace(world, 'outdoor-kitchen', { x: 0.5, z: -2.6, rotation: 0 });
  assert.equal(aim.problem, null);
  near(aim.pose, -1.7, -3.95, Math.PI);
});

test('aiming a yard piece lines it up, unless the magnet is off', () => {
  const pointer = { x: -6.2, z: 0.3, rotation: 0.1 };
  const aim = aimPlace(start(), 'paiol', pointer);
  assert.equal(aim.alignedTo, HOUSE);
  near(aim.pose, -5.95, 0.1, 0);
  near(aimPlace(start(), 'paiol', pointer, { magnet: false }).pose, -6.2, 0.3, 0.1);
  const turned = aimPlace(start(), 'paiol', { x: -6, z: 0.6, rotation: 0.5 });
  assert.equal(turned.alignedTo, null);
});

test('aiming never disagrees with the rules, and shows carried pieces', () => {
  let world = put(start(), 'room', wall(HOUSE, 'right'));
  world = put(world, 'paiol', ground(-8, 3, 0.4));
  world = put(world, 'mango-tree', ground(4, 9));
  let accepted = 0;
  for (let i = 0; i < 3000; i++) {
    const pointer = {
      x: Math.sin(i * 12.9) * 32,
      z: Math.sin(i * 78.2) * 32,
      rotation: Math.sin(i * 37.7) * 4,
    };
    const aim =
      i % 2 === 0
        ? aimPlace(world, PALETTE[(i / 2) % PALETTE.length]!, pointer)
        : aimMove(world, i % 4 === 1 ? HOUSE : 'p2', pointer);
    const result = apply(world, aim.command);
    assert.equal(result.ok, aim.problem === null);
    if (!result.ok) continue;
    accepted++;
    const id = aim.command.do === 'move' ? aim.command.id : 'p5';
    near(poseOf(result.world, id), aim.pose.x, aim.pose.z, aim.pose.rotation);
    for (const { id: other, pose } of aim.carried) {
      near(poseOf(result.world, other), pose.x, pose.z, pose.rotation);
    }
  }
  assert.ok(accepted > 500, String(accepted));
});

test('a porch fills the free stretch of the wall and refits when it turns', () => {
  const porchAt = (world: World, x: number, z: number): World =>
    must(world, aimPlace(world, 'porch', { x, z, rotation: 0 }).command);
  const spot = (world: World, id: string) => world.pieces[id]!.spot as { width: number; offset: number };
  let world = porchAt(start(), 0, 3);
  assert.equal(spot(world, 'p2').width, 7.4);
  world = put(world, 'room', wall(HOUSE, 'back', -1.95));
  world = porchAt(world, -1, -3);
  assert.ok(Math.abs(spot(world, 'p4').width - 3.9) < 1e-9);
  world = must(world, { do: 'turn', id: 'p4', angle: 1 });
  assert.ok(Math.abs(spot(world, 'p4').width - 4.8) < 1e-9);
  const long: Command = { do: 'place', piece: 'porch', spot: { ...wall(HOUSE, 'right'), width: 6 } as Spot };
  refuses(world, long, 'off-wall');
});

test('pulling a wall keeps the other side and what leans on it in place', () => {
  let world = must(start({ x: 2, z: 1, rotation: 0.4 }), aimPlace(start({ x: 2, z: 1, rotation: 0.4 }), 'porch', { x: 3, z: 4, rotation: 0 }).command);
  world = put(world, 'room', wall(HOUSE, 'back', -1.95));
  world = put(world, 'outdoor-kitchen', wall(HOUSE, 'right', 0.2));
  const left = (w: World): Pose => {
    const pose = poseOf(w, HOUSE);
    const half = sizeOf(w.pieces[HOUSE]!).width / 2;
    return { x: pose.x - Math.cos(pose.rotation) * half, z: pose.z + Math.sin(pose.rotation) * half, rotation: pose.rotation };
  };
  const wide = must(world, { do: 'resize', id: HOUSE, side: 'right', by: 2 });
  assert.equal(sizeOf(wide.pieces[HOUSE]!).width, 9.4);
  near(left(wide), left(world).x, left(world).z, 0.4);
  const room = poseOf(world, 'p3');
  near(poseOf(wide, 'p3'), room.x, room.z, room.rotation);
  assert.ok(Math.abs(sizeOf(wide.pieces.p2!).width - 9.4) < 1e-9);
  const kitchen = poseOf(world, 'p4');
  near(poseOf(wide, 'p4'), kitchen.x + 2 * Math.cos(0.4), kitchen.z - 2 * Math.sin(0.4), kitchen.rotation);
  // Back to where it was, everything is as before.
  const back = must(wide, { do: 'resize', id: HOUSE, side: 'right', by: -2 });
  for (const id of ['p1', 'p2', 'p3', 'p4']) {
    const { x, z, rotation } = poseOf(world, id);
    near(poseOf(back, id), x, z, rotation);
  }
});

test('sizes have limits, neighbours block, and rooms push porches', () => {
  let world = put(start(), 'well', ground(6, 0));
  refuses(world, { do: 'resize', id: HOUSE, side: 'right', by: 2 }, 'blocked');
  refuses(world, { do: 'resize', id: HOUSE, side: 'left', by: -5 }, 'bad-size');
  refuses(world, { do: 'resize', id: 'p2', side: 'left', by: 1 }, 'bad-size');
  assert.equal(aimResize(world, HOUSE, 'left', 99)!.size.width, 18);
  assert.equal(aimResize(world, 'p2', 'left', 1), null);

  world = put(start(), 'room', wall(HOUSE, 'back', -1.95));
  world = must(world, aimPlace(world, 'porch', { x: -1, z: -3, rotation: 0 }).command);
  // Seen from behind, the porch is on the room's right.
  const pushed = must(world, { do: 'resize', id: 'p2', side: 'right', by: 1 });
  assert.ok(Math.abs(sizeOf(pushed.pieces.p3!).width - 2.9) < 1e-9);
  refuses(world, { do: 'resize', id: 'p2', side: 'right', by: 3 }, 'bad-size');
  refuses(world, { do: 'resize', id: 'p2', side: 'back', by: 1 }, 'bad-size');
});

test('aiming a pull never disagrees with the rules', () => {
  let world = put(start({ x: 1, z: 2, rotation: 0.3 }), 'room', wall(HOUSE, 'right', 0.4));
  world = put(world, 'outdoor-kitchen', wall('p2', 'front'));
  world = put(world, 'paiol', ground(-10, 4, 0.2));
  let accepted = 0;
  for (let i = 0; i < 600; i++) {
    const id = ['p1', 'p2', 'p4'][i % 3]!;
    const side = (['front', 'right', 'back', 'left'] as const)[Math.floor(i / 3) % 4]!;
    const aim = aimResize(world, id, side, Math.sin(i * 7.7) * 6, { magnet: i % 2 === 0 });
    if (!aim) continue;
    const result = apply(world, aim.command);
    assert.equal(result.ok, aim.problem === null);
    if (result.ok) {
      accepted++;
      if (i % 5 === 0) world = result.world;
    }
  }
  assert.ok(accepted > 150, String(accepted));
});

test('a drawn fence is a thin line that things cannot cross', () => {
  const line = [[10, 0], [14, 0], [14, 5], [18, 7]].map(([x, z]) => ({ x: x!, z: z! }));
  const world = must(start(), { do: 'place', piece: 'fence', ...drawLine(line) });
  refuses(world, { do: 'place', piece: 'well', spot: ground(14, 2) }, 'blocked');
  put(world, 'well', ground(11, 3));
  assert.equal(world.pieces.p2!.outline!.length, 8);
});

test('a workshop grows sideways and takes parts of its own', () => {
  const world = createWorld({ width: 60, depth: 60 }, { x: -15, z: 0, rotation: 0 });
  const built = apply(world, { do: 'place', piece: 'smithy', spot: { on: 'ground', x: 8, z: 0, rotation: 0 } });
  assert.ok(built.ok);
  assert.deepEqual(pullableSides(built.world, 'p2'), ['right', 'left']);
  const wide = apply(built.world, { do: 'resize', id: 'p2', side: 'right', by: 3 });
  assert.ok(wide.ok);
  assert.equal(sizeOf(wide.world.pieces.p2!).width, 9);
  assert.equal(apply(wide.world, { do: 'resize', id: 'p2', side: 'right', by: 4 }).ok, false);
  const wall = (socket: string, host = 'p2') => ({ on: 'wall', host, socket, offset: 0 }) as const;
  const part = apply(wide.world, { do: 'place', piece: 'lean-to', spot: { ...wall('back'), width: 9 } });
  assert.ok(part.ok);
  // The part follows the wall when it is pulled again.
  const shorter = apply(part.world, { do: 'resize', id: 'p2', side: 'right', by: -2 });
  assert.ok(shorter.ok);
  assert.equal(sizeOf(shorter.world.pieces.p3!).width, 7);
  assert.equal(apply(part.world, { do: 'place', piece: 'room', spot: wall('left') }).ok, false, 'rooms are for houses');
  assert.equal(apply(world, { do: 'place', piece: 'lean-to', spot: wall('back', 'p1') }).ok, false);
});

test('opening a clearing gives land, with what grew there, and can be undone', () => {
  const world = createWorld({ width: 20, depth: 20 }, { x: 0, z: 0, rotation: 0 });
  const far = { do: 'place', piece: 'coop', spot: { on: 'ground', x: 40, z: 0, rotation: 0 } } as const;
  assert.equal(apply(world, far).ok, false);
  const ground = { x: 40, z: 0, width: 20, depth: 20 };
  const opened = apply(world, { do: 'clear', ground, wild: [{ piece: 'banana', spot: { on: 'ground', x: 45, z: 5, rotation: 0 } }] });
  assert.ok(opened.ok);
  assert.equal(Object.keys(opened.world.pieces).length, 2);
  assert.ok(apply(opened.world, far).ok);
  assert.equal(apply(opened.world, { do: 'clear', ground }).ok, false, 'only once');
  assert.equal(world.more, undefined);
});

test('a piece keeps the variation it was given, and only takes one that exists', () => {
  const placed = must(start(), { do: 'place', piece: 'ipe', spot: ground(10, 10), style: 2 });
  assert.equal(placed.pieces.p2!.style, 2);
  const moved = must(placed, { do: 'move', id: 'p2', spot: ground(12, 10) });
  assert.equal(moved.pieces.p2!.style, 2);
  assert.equal(must(moved, { do: 'restyle', id: 'p2', style: 0 }).pieces.p2!.style, undefined);
  refuses(moved, { do: 'restyle', id: 'p2', style: 3 }, 'unknown');
  refuses(start(), { do: 'place', piece: 'well', spot: ground(10, 10), style: 1 }, 'unknown');
});

test('a hedge takes more ground than a fence along the same line', () => {
  const line = [{ x: 5, z: 10 }, { x: 11, z: 10 }];
  const deep = (piece: PieceType): number => {
    const world = must(start(), { do: 'place', piece, ...drawLine(line, PIECES[piece].depth) });
    const zs = footprintOf(world, 'p2').map((p) => p.z);
    return Math.max(...zs) - Math.min(...zs);
  };
  assert.ok(Math.abs(deep('fence') - 0.3) < 1e-9);
  assert.ok(Math.abs(deep('hedge') - 0.7) < 1e-9);
});

test('a plot drawn askew stands square in its own space, and its sides can be pulled', () => {
  const c = Math.SQRT1_2;
  const diamond = [[-4, -3], [4, -3], [4, 3], [-4, 3]].map(([x, z]) => ({ x: 10 + (x! + z!) * c, z: 10 + (z! - x!) * c }));
  const world = must(start(), { do: 'place', piece: 'garden', ...drawArea(diamond) });
  const { spot, outline } = world.pieces.p2!;
  assert.ok(spot.on === 'ground' && Math.abs(Math.sin(2 * (spot.rotation - Math.PI / 4))) < 1e-6);
  assert.ok(outline!.every((p) => Math.abs(Math.abs(p.x) - 4) < 1e-6 && Math.abs(Math.abs(p.z) - 3) < 1e-6), 'the long side runs along x');
  footprintOf(world, 'p2').forEach((p) => assert.ok(diamond.some((q) => Math.hypot(p.x - q.x, p.z - q.z) < 1e-6), 'on the same ground'));
  assert.equal(squareUp(world.pieces.p2!), world.pieces.p2);
  const wider = must(world, { do: 'resize', id: 'p2', side: 'right', by: 2 });
  const { width, depth } = frameOf(wider.pieces.p2!);
  assert.ok(Math.abs(width - 10) < 1e-6 && Math.abs(depth - 6) < 1e-6);
  const kept = footprintOf(wider, 'p2').filter((p) => diamond.some((q) => Math.hypot(p.x - q.x, p.z - q.z) < 1e-6));
  assert.equal(kept.length, 2, 'the other side stays');
  refuses(world, { do: 'resize', id: 'p2', side: 'right', by: -7 }, 'bad-size');
});

test('a free shape stretches whole, and fences keep their line', () => {
  const shape = [{ x: 6, z: 8 }, { x: 10, z: 6 }, { x: 14, z: 9 }, { x: 13, z: 13 }, { x: 8, z: 14 }];
  const world = must(start(), { do: 'place', piece: 'pasture', ...drawArea(shape) });
  const wide = must(world, { do: 'resize', id: 'p2', side: 'left', by: 3 });
  assert.equal(wide.pieces.p2!.outline!.length, 5);
  assert.ok(Math.abs(frameOf(wide.pieces.p2!).width * frameOf(wide.pieces.p2!).depth) > frameOf(world.pieces.p2!).width * frameOf(world.pieces.p2!).depth);
  const fenced = must(start(), { do: 'place', piece: 'fence', ...drawLine([{ x: 6, z: 8 }, { x: 10, z: 12 }]) });
  assert.equal(pullableSides(fenced, 'p2').length, 0);
});
