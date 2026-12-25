import { NEW_PIECES } from './new-pieces';
import type { NewPieceType } from './new-pieces';
import type { PieceDefinition, PieceType, Size, Socket } from './types';

const QUARTER = Math.PI / 2;

/** Walls of a box, in the direction of positive rotation: front, right, back, left. */
function walls(
  { width, depth }: Size,
  height: number,
  ridge: 'x' | 'z',
): { front: Socket; right: Socket; back: Socket; left: Socket } {
  const long = { height, under: ridge === 'x' ? 'eave' : 'gable' } as const;
  const side = { height, under: ridge === 'x' ? 'gable' : 'eave' } as const;
  return {
    front: { id: 'front', x: 0, z: depth / 2, facing: 0, length: width, ...long },
    right: { id: 'right', x: width / 2, z: 0, facing: QUARTER, length: depth, ...side },
    back: { id: 'back', x: 0, z: -depth / 2, facing: Math.PI, length: width, ...long },
    left: { id: 'left', x: -width / 2, z: 0, facing: -QUARTER, length: depth, ...side },
  };
}

function houseWalls(size: Size): readonly Socket[] {
  const { front, right, back, left } = walls(size, 2.75, 'x');
  return [{ ...front, door: true }, right, back, left];
}

function roomWalls(size: Size): readonly Socket[] {
  const { front, right, left } = walls(size, 2.4, 'z');
  return [front, right, left];
}

/** How much longer than when it was built a workshop may grow. */
const SHOP_GROWTH = 6;

/** A workshop grows sideways, bay by bay, and takes parts at the back and at the ends. */
function shop(type: PieceType, width: number, depth: number): PieceDefinition {
  return {
    type,
    kind: 'yard',
    width,
    depth,
    walls: (size) => {
      const { right, back, left } = walls(size, 2.2, 'x');
      // The front of the ends stays open: there is work going on there.
      const end = { z: -depth * 0.16, length: depth * 0.62, shop: true } as const;
      return [{ ...right, ...end }, { ...back, shop: true }, { ...left, ...end }];
    },
    resize: { min: { width, depth }, max: { width: width + SHOP_GROWTH, depth } },
  };
}

/** How far an area can be pulled. One drawn beyond these keeps its size and only comes back towards them. */
const plot = (least: number): NonNullable<PieceDefinition['resize']> => ({ min: { width: least, depth: least }, max: { width: 40, depth: 40 } });

/** Whether a part of this type may lean on that wall. */
export const suits = (type: PieceType, socket: Socket): boolean => {
  const { forShops, keepsDoor } = PIECES[type];
  return !socket.shop === !forShops && (!socket.door || keepsDoor === true);
};

function newPieces(): Record<NewPieceType, PieceDefinition> {
  const entries = Object.entries(NEW_PIECES).map(([type, piece]) => [type, { type, ...piece }]);
  return Object.fromEntries(entries) as Record<NewPieceType, PieceDefinition>;
}

export const PIECES: Readonly<Record<PieceType, PieceDefinition>> = {
  house: {
    type: 'house',
    kind: 'yard',
    width: 7.4,
    depth: 4.8,
    walls: houseWalls,
    resize: { min: { width: 5, depth: 4 }, max: { width: 18, depth: 9 } },
    permanent: true,
  },
  room: {
    type: 'room',
    kind: 'attached',
    width: 3.5,
    depth: 3.5,
    walls: roomWalls,
    resize: { min: { width: 2.6, depth: 2.4 }, max: { width: 9, depth: 9 } },
  },
  porch: {
    type: 'porch',
    kind: 'attached',
    width: 5,
    depth: 2.1,
    keepsDoor: true,
    stretchesFrom: 2.4,
  },
  'outdoor-kitchen': {
    type: 'outdoor-kitchen',
    kind: 'attached',
    width: 3.8,
    depth: 3.1,
  },
  // The bases count what stands in front: ladder, ramp, trough and shaft.
  paiol: {
    type: 'paiol',
    kind: 'yard',
    width: 4.5,
    depth: 4.6,
    resize: { min: { width: 3.6, depth: 4 }, max: { width: 10, depth: 7.5 } },
  },
  coop: { type: 'coop', kind: 'yard', width: 3, depth: 3.2 },
  well: { type: 'well', kind: 'yard', width: 2.2, depth: 1.8 },
  oven: { type: 'oven', kind: 'yard', width: 2.8, depth: 2.8 },
  garden: { type: 'garden', kind: 'area', width: 5, depth: 4, resize: plot(2.5) },
  bench: { type: 'bench', kind: 'charm', width: 1.8, depth: 0.5 },
  clothesline: { type: 'clothesline', kind: 'charm', width: 6.4, depth: 0.6 },
  cart: { type: 'cart', kind: 'charm', width: 2, depth: 5.1 },
  shed: { type: 'shed', kind: 'yard', width: 4.4, depth: 3.4 },
  pigsty: { type: 'pigsty', kind: 'yard', width: 4.6, depth: 4 },
  pasture: { type: 'pasture', kind: 'area', width: 10, depth: 8, resize: plot(4) },
  dovecote: { type: 'dovecote', kind: 'charm', width: 1, depth: 1 },
  field: { type: 'field', kind: 'area', width: 8, depth: 6, resize: plot(3) },
  flowers: { type: 'flowers', kind: 'charm', width: 1.8, depth: 0.9 },
  fence: { type: 'fence', kind: 'area', width: 4, depth: 0.3, line: true },
  bonfire: { type: 'bonfire', kind: 'charm', width: 1.6, depth: 1.6 },
  chapel: { type: 'chapel', kind: 'yard', width: 1.7, depth: 1.7 },
  // Where food is made. The models are in @paiol/pecas-comida, with the same bases.
  smokehouse: { type: 'smokehouse', kind: 'yard', width: 3.8, depth: 4 },
  'jerky-rack': { type: 'jerky-rack', kind: 'yard', width: 5.6, depth: 2.4 },
  monjolo: { type: 'monjolo', kind: 'yard', width: 5.8, depth: 4.2 },
  'sweet-kitchen': { type: 'sweet-kitchen', kind: 'yard', width: 5.1, depth: 4.6 },
  dairy: { type: 'dairy', kind: 'yard', width: 3.9, depth: 3.2 },
  'coffee-yard': { type: 'coffee-yard', kind: 'yard', width: 6.2, depth: 4 },
  // The church and its feasts. The models are in @paiol/pecas-festa, with the same bases.
  'village-chapel': { type: 'village-chapel', kind: 'yard', width: 7.6, depth: 8.8 },
  church: { type: 'church', kind: 'yard', width: 11.4, depth: 20 },
  'wayside-cross': { type: 'wayside-cross', kind: 'charm', width: 2.4, depth: 2.4 },
  nativity: { type: 'nativity', kind: 'charm', width: 2.4, depth: 1.8 },
  'food-stall': { type: 'food-stall', kind: 'yard', width: 3.4, depth: 2.8 },
  'sweet-stall': { type: 'sweet-stall', kind: 'yard', width: 3.4, depth: 2.8 },
  'drink-stall': { type: 'drink-stall', kind: 'yard', width: 3.4, depth: 2.8 },
  auction: { type: 'auction', kind: 'yard', width: 5, depth: 6 },
  'music-stage': { type: 'music-stage', kind: 'yard', width: 4.2, depth: 3.2 },
  'feast-mast': { type: 'feast-mast', kind: 'yard', width: 12, depth: 12 },
  'feast-bonfire': { type: 'feast-bonfire', kind: 'charm', width: 2.8, depth: 2.8 },
  // Trades of the families that come. The models are in the game.
  carpentry: shop('carpentry', 5.6, 4.6),
  pottery: shop('pottery', 6.4, 4.6),
  store: shop('store', 6.6, 5),
  smithy: shop('smithy', 6, 4.8),
  butchery: shop('butchery', 5.6, 4.4),
  tannery: shop('tannery', 6.8, 4.8),
  'shoe-shop': shop('shoe-shop', 5.4, 4.5),
  'lean-to': { type: 'lean-to', kind: 'attached', width: 3, depth: 2.2, forShops: true, stretchesFrom: 1.8 },
  // For everyone in the largo. Only the trunk and the bench around it take ground.
  'big-tree': { type: 'big-tree', kind: 'charm', width: 3, depth: 3 },
  spout: { type: 'spout', kind: 'charm', width: 2.4, depth: 1.8 },
  privy: { type: 'privy', kind: 'yard', width: 1.5, depth: 1.5 },
  'orange-tree': { type: 'orange-tree', kind: 'charm', width: 0.6, depth: 0.6 },
  // Only the trunk takes ground, so a bench fits in the shade.
  'mango-tree': { type: 'mango-tree', kind: 'charm', width: 0.9, depth: 0.9 },
  ...newPieces(),
};

/** The pieces the player can pick. The house is already there. */
export const PALETTE: readonly PieceType[] = (Object.keys(PIECES) as PieceType[]).filter(
  (type) => !PIECES[type].permanent,
);
