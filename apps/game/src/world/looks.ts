import * as THREE from 'three';
import { DOOR_X, homeOf, hungOn, kitchenSide, partitionsOf, poseOf, sizeOf, socketOf, THINGS, toLocal, toWorld } from '@paiol/sim';
import type { PlacedPiece, Point, Pose, World } from '@paiol/sim';
import { buildFood, foodKey } from '@paiol/pecas-comida';
import { buildFeast, feastKey } from '@paiol/pecas-festa';
import type { Kit } from '@paiol/pecas-festa';
import { buildNewLine, buildNewPiece, isNewPiece, NEW_PIECES, newPieceKey, seasonOf } from '@paiol/pecas-novas';
import type { Kit as NewKit, NewPieceType, Piece, Season } from '@paiol/pecas-novas';
import { AT_ITS_BEST, isFeastPiece, isFoodPiece, isNewLine, isPath } from '../year/stores';
import type { Stores } from '../year/stores';
import { createRng } from '../core/random';
import { leanOnFence, reachFence } from './boundary';
import { Builder, paint } from './builder';
import type { Leaning } from './boundary';
import { Plant } from './plants';
import { buildPlot } from './crops';
import { basket, buildBarn, buildBench, buildCart, buildCoop, buildHouse, buildKitchen, buildOven, buildPorch, buildRoom, buildWell, dressKey, FLOOR, HOUSE, ROOM } from './buildings';
import type { Cover, Dress, Faces, Span } from './buildings';
import { GARDEN_PLANTS } from '@paiol/ano';
import { buildGarden, gardenGate } from './garden';
import { ownerAt } from './owners';
import { figTree, mangoTree } from './greenery';
import type { TreeLook } from './greenery';
import { CLOTH, DARK_WOOD, PAINT, WOOD } from './palette';
import { plantMaterial } from './wind';
import { buildBonfire, buildChapel, buildDovecote, buildFenceLine, buildFlowers, buildOrange, buildPasture, buildPigsty, buildPrivy, buildShed, buildSpout, middleLine } from './yard';

import { buildLeanTo, buildWorkshop, grownBy, isWorkshop } from './workshops';

/** How a piece looks right now, which depends on what is around it. Equal keys look the same. */
export interface Look {
  key: string;
  build(): THREE.Object3D[];
}

export const outlineOf = (piece: PlacedPiece): Point[] => {
  const { width, depth } = sizeOf(piece);
  const x = width / 2;
  const z = depth / 2;
  return [...(piece.outline ?? [{ x: -x, z: -z }, { x, z: -z }, { x, z }, { x: -x, z }])];
};

/** A piece only being tried out is not in the world yet. */
const withTried = (world: World, piece: PlacedPiece): World => (world.pieces[piece.id] === piece ? world : { ...world, pieces: { ...world.pieces, [piece.id]: piece } });

export function facesOf(world: World, piece: PlacedPiece): Faces {
  const faces: Record<string, Span[]> = {};
  for (const other of Object.values(world.pieces)) {
    const { type, spot } = other;
    if (spot.on !== 'wall' || spot.host !== piece.id) continue;
    const half = sizeOf(other).width / 2;
    (faces[spot.socket] ??= []).push({ from: spot.offset - half, to: spot.offset + half, porch: type === 'porch' });
  }
  // Windows leave room for what hangs on the wall inside.
  const around = withTried(world, piece);
  for (const thing of homeOf(around, piece.id).things) {
    const side = THINGS[thing.type].layer === 'hung' ? hungOn(around, piece.id, thing) : null;
    if (!side) continue;
    const along = { front: thing.x, back: -thing.x, right: -thing.z, left: thing.z }[side];
    const half = THINGS[thing.type].width / 2;
    (faces[side] ??= []).push({ from: along - half, to: along + half, porch: false });
  }
  return faces;
}

/** What the roof is made of: everything under one roof follows the house. */
export function coverOf(world: World, piece: PlacedPiece): Cover {
  const around = withTried(world, piece);
  let root = piece;
  while (root.spot.on === 'wall' && around.pieces[root.spot.host]) root = around.pieces[root.spot.host]!;
  return root.home?.outside.roof ?? 'tile';
}

/** Colours, chimneys and partitions, as they show from outside. */
export function dressOf(world: World, piece: PlacedPiece): Dress {
  const home = homeOf(withTried(world, piece), piece.id);
  return {
    roof: coverOf(world, piece),
    wall: PAINT[home.outside.wall],
    trim: PAINT[home.outside.trim],
    stoves: home.things.filter((t) => t.type === 'stove').map(({ x, z }) => ({ x, z })),
    cuts: partitionsOf(piece),
  };
}

export interface Roof {
  /** Heights of the wall top and of the ridge, and the level distance between them. */
  top: number;
  ridge: number;
  run: number;
}

/** The roof over a house or a room. A room never rises over its host, however wide it gets. */
export function roofOf(world: World, piece: PlacedPiece): Roof {
  const { width, depth } = sizeOf(piece);
  if (piece.type === 'house') return { top: FLOOR + HOUSE.h, ridge: FLOOR + HOUSE.h + (depth / 2) * HOUSE.pitch, run: depth / 2 };
  const top = FLOOR + ROOM.h;
  const host = piece.spot.on === 'wall' ? world.pieces[piece.spot.host] : undefined;
  const most = host ? roofOf(world, host).ridge - 0.22 : 1e9;
  return { top, ridge: Math.max(top + 0.45, Math.min(most, top + (width / 2) * ROOM.pitch)), run: width / 2 };
}

/** How far a room's ridge goes into its host's roof. Under a gable it does not. */
export function reachOf(world: World, piece: PlacedPiece): number {
  const { spot } = piece;
  const host = spot.on === 'wall' ? world.pieces[spot.host] : undefined;
  if (!host || spot.on !== 'wall' || socketOf(host, spot.socket)?.under !== 'eave') return 0;
  const roof = roofOf(world, host);
  const slope = (roof.ridge - roof.top) / roof.run;
  return Math.min(roof.run, Math.max(0.3, (roofOf(world, piece).ridge - roof.top) / slope + 0.12));
}

/** Where a porch roof meets the wall. */
export function porchTop(world: World, piece: PlacedPiece): number {
  const { spot } = piece;
  const host = spot.on === 'wall' ? world.pieces[spot.host] : undefined;
  const socket = host && spot.on === 'wall' ? socketOf(host, spot.socket) : undefined;
  return FLOOR + (socket?.height ?? 2.75) - (socket?.under === 'gable' ? 0.25 : 0);
}

/** Where the porch steps are, along the porch. */
export function porchDoor(world: World, piece: PlacedPiece): number {
  const { spot } = piece;
  if (spot.on !== 'wall') return 0;
  const host = world.pieces[spot.host];
  return host && socketOf(host, spot.socket)?.door ? DOOR_X - spot.offset : 0;
}

export function gateOf(world: World, piece: PlacedPiece, pose: Pose): ReturnType<typeof gardenGate> {
  const owner = ownerAt(world, pose);
  const house = owner ? world.pieces[owner] : undefined;
  const door = house ? toWorld(poseOf(world, house.id), { x: DOOR_X, z: 5 }) : { x: 0, z: 0 };
  const outline = outlineOf(piece);
  return gardenGate(outline, toLocal(pose, door), leanOnFence(outline, pose).open);
}

/** Coarse enough that a piece being dragged does not build a new shape for every millimetre. */
const keyOf = ({ outline, open }: Leaning): string => `${outline.map((p) => `${p.x.toFixed(1)} ${p.z.toFixed(1)}`).join(',')} ${open.join()}`;

const one = (draw: (b: Builder) => void): THREE.Object3D[] => {
  const b = new Builder(createRng(2025));
  draw(b);
  return [b.mesh()];
};

/** What the game lends to the models of the other packages, so everything keeps one look. */
export const kit: Kit = { brush: (seed) => new Builder(createRng(seed)), paint, hanging: plantMaterial(0.1), flame: plantMaterial(0.3), glow: new THREE.MeshBasicMaterial({ vertexColors: true }) };

export const newKit: NewKit = { brush: kit.brush, sprout: (seed) => new Plant(seed), paint, leaves: plantMaterial(0.07), hanging: plantMaterial(0.12), flame: kit.flame };

/** How a plant looks in a month, or at its best without one. */
function seasonIn(type: NewPieceType, month: number | null): Season {
  if (month !== null) return seasonOf(type, month);
  const { year }: Piece = NEW_PIECES[type];
  if (!year) return 'leaves';
  return year.bears.length ? 'fruit' : 'flowers';
}

/** `piece` may be one that is only being tried out, not yet in the world. */
export function lookOf(world: World, piece: PlacedPiece, pose: Pose, { fill, old, tree, blooms, curtains, lamp, treats, raised, month, beds }: Stores = AT_ITS_BEST): Look {
  const { type, spot } = piece;
  if (isFoodPiece(type)) return { key: foodKey(type, fill), build: () => buildFood(type, kit, fill) };
  if (isFeastPiece(type)) return { key: feastKey(type, fill, raised), build: () => buildFeast(type, kit, fill, raised) };
  if (isWorkshop(type)) {
    const more = grownBy(piece);
    const baked = type === 'store' && fill > 0;
    return { key: `${type} ${more.toFixed(2)}${baked ? ' baked' : ''}`, build: () => buildWorkshop(type, more, baked) };
  }
  const seed = Number(piece.id.slice(1)) || 0;
  const { style = 0 } = piece;
  if (isNewPiece(type)) {
    const look = { season: seasonIn(type, month), style, seed };
    return { key: newPieceKey(type, look), build: () => buildNewPiece(type, newKit, look) };
  }
  if (isNewLine(type)) {
    const middle = middleLine(outlineOf(piece));
    const line = isPath(type) ? middle : reachFence(middle, pose);
    return { key: `${type} ${style} ${keyOf({ outline: line, open: [] })}`, build: () => buildNewLine(type, newKit, line, style) };
  }
  switch (type) {
    case 'house': {
      const faces = facesOf(world, piece);
      const { width, depth } = sizeOf(piece);
      const dress = { ...dressOf(world, piece), blooms, curtains, lamp, treats };
      return { key: `house ${width.toFixed(2)} ${depth.toFixed(2)} ${dressKey(dress)} ${JSON.stringify(faces)}`, build: () => one((b) => buildHouse(b, width, depth, faces, dress)) };
    }
    case 'room': {
      const faces = facesOf(world, piece);
      const { width, depth } = sizeOf(piece);
      const { top, ridge } = roofOf(world, piece);
      const reach = reachOf(world, piece);
      const dress = { ...dressOf(world, piece), blooms, curtains };
      return { key: `room ${width.toFixed(2)} ${depth.toFixed(2)} ${ridge.toFixed(2)} ${reach.toFixed(2)} ${dressKey(dress)} ${JSON.stringify(faces)}`, build: () => one((b) => buildRoom(b, width, depth, faces, ridge - top, reach, dress)) };
    }
    case 'porch': {
      const wide = sizeOf(piece).width;
      const top = porchTop(world, piece);
      const door = porchDoor(world, piece);
      const cover = coverOf(world, piece);
      const trim = spot.on === 'wall' ? PAINT[homeOf(world, spot.host).outside.trim] : PAINT.blue;
      return { key: `porch ${wide.toFixed(2)} ${top.toFixed(2)} ${door.toFixed(2)} ${trim} ${cover}`, build: () => one((b) => buildPorch(b, wide, top, door, trim, cover)) };
    }
    case 'lean-to': {
      const { width } = sizeOf(piece);
      const host = spot.on === 'wall' ? world.pieces[spot.host]?.type : undefined;
      const shop = host && isWorkshop(host) ? host : 'smithy';
      return { key: `${type} ${shop} ${width.toFixed(2)}`, build: () => buildLeanTo(shop, width) };
    }
    case 'outdoor-kitchen': {
      const side = kitchenSide(pose);
      const dress = { ...dressOf(world, piece), blooms, curtains };
      return { key: `kitchen ${side} ${dressKey(dress)}`, build: () => one((b) => buildKitchen(b, side, dress)) };
    }
    case 'privy':
      return { key: type, build: buildPrivy };
    case 'garden': {
      const outline = outlineOf(piece);
      const { side } = gateOf(world, piece, pose);
      const reach = leanOnFence(outline, pose);
      return { key: `garden ${side} ${beds?.length === GARDEN_PLANTS.length ? '' : beds ?? ''} ${JSON.stringify(outline)} ${keyOf(reach)}`, build: () => buildGarden(outline, side, reach.outline, reach.open, beds ?? GARDEN_PLANTS) };
    }
    case 'paiol': {
      // The footprint also holds the ladder and what leans on the front.
      const { width, depth } = sizeOf(piece);
      return { key: `paiol ${width.toFixed(2)} ${depth.toFixed(2)} ${fill} ${old}`, build: () => one((b) => b.at(0, 0, -0.55, 0, () => buildBarn(b, width - 0.3, depth - 1.2, fill, old))) };
    }
    case 'pasture': {
      const reach = leanOnFence(outlineOf(piece), pose);
      const { side } = gateOf(world, piece, pose);
      return { key: `pasture ${side} ${keyOf(reach)}`, build: () => buildPasture(reach.outline, side, reach.open) };
    }
    case 'field': {
      const outline = outlineOf(piece);
      return { key: `field ${JSON.stringify(outline)}`, build: () => buildPlot(outline) };
    }
    case 'fence': {
      const line = reachFence(middleLine(outlineOf(piece)), pose);
      return { key: `fence ${keyOf({ outline: line, open: [] })}`, build: () => buildFenceLine(line) };
    }
    case 'orange-tree':
      return { key: `${type} ${seed % 3} ${tree}`, build: () => buildOrange(seed, tree) };
    case 'flowers':
      return { key: `${type} ${seed % 4}`, build: () => buildFlowers(seed % 4) };
    case 'shed':
      return { key: type, build: buildShed };
    case 'pigsty':
      return { key: type, build: buildPigsty };
    case 'dovecote':
      return { key: type, build: buildDovecote };
    case 'bonfire':
      return { key: type, build: buildBonfire };
    case 'chapel':
      return { key: type, build: buildChapel };
    case 'coop':
      return { key: type, build: () => one((b) => b.at(-0.35, 0, -0.75, 0, () => buildCoop(b))) };
    case 'well':
      return { key: type, build: () => one(buildWell) };
    case 'oven':
      return { key: type, build: () => one(buildOven) };
    case 'cart':
      return { key: type, build: () => one((b) => b.at(0, 0, -1.2, 0, () => buildCart(b))) };
    case 'bench':
      return { key: type, build: () => one((b) => buildBench(b, 1.8)) };
    case 'big-tree':
      return { key: type, build: buildFig };
    case 'spout':
      return { key: type, build: () => one(buildSpout) };
    case 'mango-tree':
      return { key: `${type} ${tree}`, build: () => buildMango(tree) };
    case 'clothesline':
      return { key: type, build: buildClothesline };
  }
}

const mangoLeaves = plantMaterial(0.07);
function buildMango(look: TreeLook): THREE.Object3D[] {
  const tree = new THREE.Mesh(mangoTree(look).geometry(), mangoLeaves);
  tree.castShadow = tree.receiveShadow = true;
  if (look !== 'fruit') return [tree];
  const fallen = one((b) => {
    basket(b, 1.7, 0, -1.4, false);
    for (const [x, z] of [[-1, 0.4], [0.4, 0.9], [1.1, -0.7], [2.2, 0.5], [-1.9, 1.3]] as const) b.ball(0.13, '#f2a02b', x, 0.1, z, [1, 0.9, 1.1]);
  });
  return [tree, ...fallen];
}

/** The fig of the largo, with a bench of boards all around the trunk. */
function buildFig(): THREE.Object3D[] {
  const tree = new THREE.Mesh(figTree().geometry(), mangoLeaves);
  tree.castShadow = tree.receiveShadow = true;
  const bench = one((b) => {
    for (let i = 0; i < 8; i++) {
      b.at(0, 0, 0, (i * Math.PI) / 4, () => {
        for (const [z, w] of [[1.18, 0.94], [1.38, 1.1]] as const) b.box(w, 0.07, 0.18, WOOD[(i + (z > 1.2 ? 1 : 0)) % 3]!, 0, 0.46, z);
        b.box(0.12, 0.44, 0.34, DARK_WOOD, 0, 0.2, 1.27);
      });
    }
  });
  return [tree, ...bench];
}

const linen = plantMaterial(0.14);
/** The washing hangs from the line and moves more at its foot. */
function buildClothesline(): THREE.Object3D[] {
  const R = createRng(17);
  const poles = one((b) => {
    for (const s of [-3.1, 3.1]) b.post(0.07, 2.15, DARK_WOOD, s, -0.1, 0);
    b.beam([-3.1, 2, 0], [0, 1.86, 0], 0.012, '#efe6d2', 3).beam([0, 1.86, 0], [3.1, 2, 0], 0.012, '#efe6d2', 3);
  });
  const b = new Builder(R);
  let at = -2.75;
  for (let i = 0; i < 7; i++) {
    const w = 0.5 + R() * 0.45;
    const h = 0.6 + R() * 0.55;
    const top = 1.88 + Math.abs(at) * 0.035;
    b.add(new THREE.BoxGeometry(w, h, 0.02, 2, 4, 1).translate(at + w / 2, top - h / 2, 0), CLOTH[(i * 5 + 3) % 6]!, 0.02);
    at += w + 0.14;
  }
  const g = b.geometry();
  const p = g.getAttribute('position');
  const sway = Array.from({ length: p.count }, (_, i) => Math.max(0, 1.9 - p.getY(i)) ** 1.5);
  g.setAttribute('sway', new THREE.Float32BufferAttribute(sway, 1));
  g.setAttribute('leaf', new THREE.Float32BufferAttribute(sway.map(() => 0), 1));
  const washing = new THREE.Mesh(g, linen);
  washing.castShadow = washing.receiveShadow = true;
  return [...poles, washing];
}
