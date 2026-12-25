import * as THREE from 'three';
import type { Dish, Treat } from '../year/stores';
import { contactsOf, doorwaysOf, DOOR_X, homeOf, hungOn, kitchenSide, partitionDoor, partitionsOf, poseOf, roomsOf, sizeOf, THINGS } from '@paiol/sim';
import type { FloorType, PieceId, PlacedPiece, RoomSpace, Side, World } from '@paiol/sim';
import { createRng } from '../core/random';
import { Builder } from './builder';
import { buildPorch, doorStep, drawOpenings, FLOOR, footing, HOUSE, houseRoof, KITCHEN, kitchenBase, kitchenOpenings, kitchenRoof, planOpenings, porchRoof, ROOM, roomRoof } from './buildings';
import type { Opening } from './buildings';
import { furnish, serve, spread } from './furniture';
import { height } from './land';
import { coverOf, dressOf, facesOf, porchDoor, porchTop, reachOf, roofOf } from './looks';
import { DARK_WOOD, INSIDE, PAINT, WOOD } from './palette';

const SIDES: readonly Side[] = ['front', 'right', 'back', 'left'];
const FACING: Record<Side, number> = { front: 0, right: Math.PI / 2, back: Math.PI, left: -Math.PI / 2 };
/** What stays of a wall that would hide the rooms, and of the ones between rooms. */
const CURB = 0.14;
const LOW = 1.02;
const THICK = 0.2;
const FLOOR_UP = FLOOR + 0.03;

/** Wax over burnt cement: the only shiny floor there is. */
const wax = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 70, specular: '#a08c74' });

/** Lays a floor between the walls. Returns true when it is waxed and wants its own material. */
export function layFloor(b: Builder, type: FloorType, { x0, x1, z0, z1 }: RoomSpace): boolean {
  const w = x1 - x0;
  const d = z1 - z0;
  const grid = (size: number, each: (x: number, z: number, i: number, j: number, cw: number, cd: number) => void): void => {
    const cols = Math.max(1, Math.round(w / size));
    const rows = Math.max(1, Math.round(d / size));
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) each(x0 + (w / cols) * (i + 0.5), z0 + (d / rows) * (j + 0.5), i, j, w / cols, d / rows);
  };
  const y = FLOOR_UP - 0.03;
  const bed = (color: string): void => { b.box(w, 0.04, d, color, (x0 + x1) / 2, y - 0.01, (z0 + z1) / 2, 0.01); };
  if (type === 'plank') {
    bed('#5e3f24');
    const n = Math.max(1, Math.round(w / 0.27));
    for (let i = 0; i < n; i++) {
      // Boards run to the back, with joints here and there.
      const cut = z0 + d * (0.25 + b.rng() * 0.5);
      for (const [from, to] of [[z0, cut], [cut, z1]] as const) b.box(w / n - 0.018, 0.05, to - from - 0.015, WOOD[Math.floor(b.rng() * 3)]!, x0 + (w / n) * (i + 0.5), y, (from + to) / 2, 0.06);
    }
  } else if (type === 'brick') {
    bed('#8d6a55');
    grid(0.26, (x, z, i, j, cw, cd) => {
      // Pairs laid across one another.
      for (const s of [-1, 1]) {
        const along = (i + j) % 2 === 0;
        b.box(along ? cw - 0.02 : cw / 2 - 0.018, 0.05, along ? cd / 2 - 0.018 : cd - 0.02, ['#b5603f', '#a9563c', '#c47050'][Math.floor(b.rng() * 3)]!, x + (along ? 0 : (s * cw) / 4), y, z + (along ? (s * cd) / 4 : 0), 0.05);
      }
    });
  } else if (type === 'tile') {
    bed('#d8b79a');
    grid(0.34, (x, z, i, j, cw, cd) => { b.box(cw - 0.022, 0.05, cd - 0.022, (i + j) % 2 ? '#a83f2c' : '#b64a33', x, y, z, 0.035); });
  } else if (type === 'earth') {
    grid(0.4, (x, z, _i, _j, cw, cd) => { b.box(cw + 0.002, 0.04, cd + 0.002, '#a8683f', x, y - 0.004 + b.rng() * 0.004, z, 0.035); });
  } else {
    const color = type === 'cement' ? '#a9a59b' : '#8f3829';
    grid(0.5, (x, z, _i, _j, cw, cd) => { b.add(new THREE.PlaneGeometry(cw, cd).rotateX(-Math.PI / 2).translate(x, y + 0.025, z), color, 0.02); });
    return true;
  }
  return false;
}

/** A building seen without its roof, with the walls closer to the camera let down. */
export class HomeView {
  readonly root = new THREE.Group();
  readonly things: THREE.Group[] = [];
  private readonly sides = new Map<Side, { group: THREE.Group; drop: number; down: boolean; sunk: number }>();
  private readonly roof = new THREE.Group();
  private readonly tiles: THREE.MeshLambertMaterial;
  readonly key: string;
  private readonly rotation: number;

  /** `settled` families have flowers at the windows and more on the table. */
  constructor(world: World, readonly id: PieceId, private readonly settled = false, private readonly curtains = false, private readonly treats: readonly Treat[] = [], private readonly dishes: readonly Dish[] = []) {
    const piece = world.pieces[id]!;
    const pose = poseOf(world, id);
    this.key = HomeView.keyOf(world, id, settled, curtains, treats, dishes);
    this.rotation = pose.rotation;
    this.root.position.set(pose.x, height(pose.x, pose.z), pose.z);
    this.root.rotation.y = pose.rotation;
    this.tiles = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true });
    this.root.add(this.roof);
    if (piece.type === 'porch') this.buildPorch(world, piece);
    else this.buildRooms(world, piece);
  }

  /** Equal keys look the same inside. */
  static keyOf(world: World, id: PieceId, settled = false, curtains = false, treats: readonly Treat[] = [], dishes: readonly Dish[] = []): string {
    const piece = world.pieces[id]!;
    const pose = poseOf(world, id);
    const at = `${pose.x.toFixed(3)} ${pose.z.toFixed(3)} ${pose.rotation.toFixed(3)}`;
    if (piece.type === 'porch') return `${at} ${sizeOf(piece).width} ${porchDoor(world, piece)} ${piece.spot.on === 'wall' ? homeOf(world, piece.spot.host).outside.trim : ''} ${coverOf(world, piece)}`;
    return JSON.stringify([at, settled, curtains, treats, dishes, sizeOf(piece), homeOf(world, id), facesOf(world, piece), doorwaysOf(world, id), roofOf(world, piece), coverOf(world, piece)]);
  }

  private lid(draw: (b: Builder) => void): void {
    const b = new Builder(createRng(1));
    draw(b);
    this.roof.add(b.mesh(this.tiles));
  }

  private buildPorch(world: World, piece: PlacedPiece): void {
    const { width } = sizeOf(piece);
    const top = porchTop(world, piece);
    const trim = PAINT[piece.spot.on === 'wall' ? homeOf(world, piece.spot.host).outside.trim : 'blue'];
    const b = new Builder(createRng(2025));
    buildPorch(b, width, top, porchDoor(world, piece), trim, null);
    this.root.add(b.mesh());
    this.lid((r) => porchRoof(r, width, top, coverOf(world, piece)));
  }

  private buildRooms(world: World, piece: PlacedPiece): void {
    const { id } = this;
    const size = sizeOf(piece);
    const { width: w, depth: d } = size;
    const home = homeOf(world, id);
    const dress = dressOf(world, piece);
    const faces = facesOf(world, piece);
    const h = piece.type === 'house' ? HOUSE.h : piece.type === 'room' ? ROOM.h : KITCHEN.h;
    const rooms = roomsOf(piece);
    const walls = partitionsOf(piece);
    const contacts = contactsOf(world, id);
    const kitchen = piece.type === 'outdoor-kitchen' ? kitchenSide(poseOf(world, id)) : null;

    const base = new Builder(createRng(2025));
    const shiny = new Builder(createRng(6));
    if (kitchen) kitchenBase(base, kitchen);
    else footing(base, w, d);
    if (piece.type === 'house' && !faces.front?.some((s) => s.porch)) doorStep(base, d / 2);
    rooms.forEach((room, i) => {
      const { floor } = home.rooms[i]!;
      layFloor(floor === 'cement' || floor === 'red-cement' ? shiny : base, floor, {
        x0: i ? walls[i - 1]! : -w / 2 + 0.1, x1: walls[i] ?? w / 2 - 0.1, z0: room.z0 - 0.04, z1: room.z1 + 0.04,
      });
    });

    /** A low wall along x from `from` to `to` at z 0, open at `gap`. */
    const low = (b: Builder, from: number, to: number, gap: number | null, near: string, far: string): void => {
      const pieces = gap === null ? [[from, to]] : [[from, gap - 0.5], [gap + 0.5, to]];
      for (const [a, c] of pieces as [number, number][]) {
        if (c - a < 0.02) continue;
        b.box(c - a, LOW, 0.07, near, (a + c) / 2, FLOOR + LOW / 2, 0.035, 0.015).box(c - a, LOW, 0.07, far, (a + c) / 2, FLOOR + LOW / 2, -0.035, 0.015);
        b.box(c - a, 0.06, 0.2, DARK_WOOD, (a + c) / 2, FLOOR + LOW + 0.03, 0);
      }
      if (gap !== null) {
        for (const s of [-1, 1]) b.box(0.1, LOW + 0.1, 0.22, DARK_WOOD, gap + s * 0.5, FLOOR + LOW / 2 + 0.05, 0);
        b.box(0.9, 0.05, 0.26, WOOD[0], gap, FLOOR + 0.012, 0);
      }
    };
    const paint = (i: number): string => PAINT[home.rooms[i]!.paint];
    walls.forEach((x, i) => base.at(x, 0, 0, Math.PI / 2, () => low(base, -d / 2 + 0.1, d / 2 - 0.1, -partitionDoor(size), paint(i + 1), paint(i))));

    for (const side of SIDES) {
      // The wall it leans on belongs to the other building.
      if (piece.spot.on === 'wall' && side === 'back') continue;
      const long = side === 'front' || side === 'back';
      const length = long ? w : d;
      const out = (long ? d : w) / 2;
      const sign = side === 'front' ? 1 : -1;
      const roomAt = (u: number): number => (long ? walls.filter((x) => x < u * sign).length : side === 'right' ? rooms.length - 1 : 0);
      const cuts = long ? walls.map((x) => x * sign) : [];
      const here = contacts.filter((c) => c.side === side).sort((a, c) => a.from - c.from);
      let openings: Opening[];
      if (kitchen) openings = side === 'front' ? kitchenOpenings(kitchen, 'front') : side === (kitchen > 0 ? 'right' : 'left') ? kitchenOpenings(kitchen, 'door') : [];
      else openings = planOpenings(length, faces[side] ?? [], cuts, piece.type === 'house' && side === 'front' ? DOOR_X : undefined);

      const b = new Builder(createRng(40 + SIDES.indexOf(side)));
      base.at(0, 0, 0, FACING[side], () => {
        for (const c of here) base.at(0, 0, out - 0.07, 0, () => low(base, c.from, c.to, c.at, dress.wall, paint(roomAt(c.at))));
      });
      b.at(0, 0, 0, FACING[side], () => {
        let from = -length / 2;
        const short = (a: number, c: number): boolean => here.length > 0 && c - a < 1.2;
        for (const stop of [...here, { from: length / 2, to: length / 2 }]) {
          const to = stop.from;
          if (to - from > 0.03 && short(from, to)) {
            // A stub beside a passage stays as low as the rest of it.
            const [a, c] = [from, to];
            base.at(0, 0, 0, FACING[side], () => base.at(0, 0, out - 0.07, 0, () => low(base, a, c, null, dress.wall, paint(roomAt((a + c) / 2)))));
          } else if (to - from > 0.03) {
            const mid = (from + to) / 2;
            b.box(to - from, h, THICK / 2, dress.wall, mid, FLOOR + h / 2, out - THICK / 4, 0.02);
            b.box(to - from + 0.03, 0.46, 0.05, dress.trim, mid, FLOOR + 0.23, out, 0.02);
            b.box(to - from, 0.1, THICK + 0.02, DARK_WOOD, mid, FLOOR + h - 0.03, out - THICK / 2);
            // Each room paints its own stretch.
            let a = from;
            for (const cut of [...[...cuts].sort((p, q) => p - q).filter((x) => x > from && x < to), to]) {
              const color = paint(roomAt((a + cut) / 2));
              b.box(cut - a, h - 0.08, THICK / 2, color, (a + cut) / 2, FLOOR + (h - 0.08) / 2, out - THICK * 0.75, 0.015);
              b.box(cut - a, 0.12, 0.03, DARK_WOOD, (a + cut) / 2, FLOOR + 0.08, out - THICK - 0.005);
              a = cut;
            }
          }
          from = stop.to;
        }
        drawOpenings(b, out, openings, dress.trim, { blooms: this.settled, curtains: this.curtains, treats: side === 'front' ? this.treats : [] });
        for (const o of openings) innerOpening(b, o, out - THICK, dress.trim);
      });
      // Corner posts go with the walls that meet at them.
      if (long) for (const x of [-w / 2, w / 2]) b.box(0.22, h, 0.22, DARK_WOOD, x, FLOOR + h / 2, sign * (d / 2));
      const group = new THREE.Group();
      group.add(b.mesh());
      this.root.add(group);
      this.sides.set(side, { group, drop: h - CURB, down: false, sunk: 0 });
    }

    home.things.forEach((thing) => {
      const group = new THREE.Group();
      group.add(...furnish(thing.type, thing.style));
      if (this.settled && thing.type === 'table') group.add(spread(this.dishes.includes('rice-and-beans')));
      if (this.dishes.length && thing.type === 'table') group.add(serve(this.dishes));
      group.position.set(thing.x, FLOOR_UP - 0.005, thing.z);
      group.rotation.y = (thing.turn * Math.PI) / 2;
      this.things.push(group);
      const wall = THINGS[thing.type].layer === 'hung' ? hungOn(world, id, thing) : null;
      (wall ? this.sides.get(wall)!.group : this.root).add(group);
    });

    this.root.add(base.mesh());
    const waxed = shiny.geometry();
    if (waxed.getAttribute('position').count) {
      const mesh = new THREE.Mesh(waxed, wax);
      mesh.receiveShadow = true;
      this.root.add(mesh);
    }
    const roof = piece.type === 'outdoor-kitchen' ? null : roofOf(world, piece);
    this.lid((r) => {
      if (piece.type === 'house') houseRoof(r, w, d, dress);
      else if (roof) roomRoof(r, w, d, roof.ridge - roof.top, reachOf(world, piece), dress);
      else kitchenRoof(r, dress);
    });
  }

  /** `open` goes from 0, as from outside, to 1. `turn` is where the camera looks from. */
  update(open: number, turn: number, dt: number): void {
    const up = open * open * (3 - 2 * open);
    this.roof.position.y = up * 5;
    this.roof.visible = open < 0.98;
    this.tiles.opacity = 1 - up ** 2;
    this.tiles.depthWrite = open < 0.5;
    for (const child of this.roof.children) child.castShadow = open < 0.45;
    for (const [side, wall] of this.sides) {
      const towards = Math.cos(FACING[side] + this.rotation - turn);
      // A little slack, so a wall does not flutter at the edge.
      if (towards > 0.12) wall.down = true;
      else if (towards < -0.02) wall.down = false;
      const goal = wall.down ? open : 0;
      wall.sunk += (goal - wall.sunk) * Math.min(1, dt * 8);
      if (open === 0) wall.sunk = 0;
      wall.group.position.y = -wall.drop * wall.sunk;
    }
  }

  /** Starts with the walls already where they go. */
  settleAt(open: number, turn: number): void {
    this.update(open, turn, 10);
  }

  dispose(): void {
    this.root.removeFromParent();
    this.tiles.dispose();
    this.root.traverse((part) => {
      if (part instanceof THREE.Mesh && !this.things.some((t) => t.children.includes(part))) part.geometry.dispose();
    });
  }
}

/** A window or door seen from inside, on a plane whose inner face is at `z`. */
function innerOpening(b: Builder, o: Opening, z: number, color: string): void {
  if (o.kind === 'window') {
    b.box(o.w + 0.16, o.h + 0.16, 0.05, color, o.x, o.y, z - 0.01).box(o.w, o.h, 0.06, '#bfe0e6', o.x, o.y, z - 0.015, 0);
    b.box(0.05, o.h, 0.08, color, o.x, o.y, z - 0.015).box(o.w, 0.05, 0.08, color, o.x, o.y + o.h * 0.12, z - 0.015);
    b.box(o.w + 0.24, 0.05, 0.16, DARK_WOOD, o.x, o.y - o.h / 2 - 0.08, z - 0.06);
    return;
  }
  b.box(o.w + 0.2, o.h + 0.12, 0.05, color, o.x, o.y + o.h / 2, z - 0.01).box(o.w, o.h, 0.06, o.open ? '#e9d9a6' : INSIDE, o.x, o.y + o.h / 2, z - 0.015, 0);
  if (!o.open) for (const s of [-1, 0, 1]) b.box(o.w / 3 - 0.02, o.h - 0.04, 0.08, WOOD[1], o.x + (s * o.w) / 3, o.y + o.h / 2, z - 0.015);
}
