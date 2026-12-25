import type { NewPieceType, NewThingType } from './new-pieces';

/** Metres on the ground. +z points to the gate. */
export interface Point {
  readonly x: number;
  readonly z: number;
}

/** Radians around Y, same sign as Three.js `rotation.y`: 0 faces +z, a quarter turn faces +x. */
export interface Pose extends Point {
  readonly rotation: number;
}

export type PieceType =
  | 'house'
  | 'room'
  | 'porch'
  | 'outdoor-kitchen'
  | 'paiol'
  | 'coop'
  | 'well'
  | 'oven'
  | 'garden'
  | 'bench'
  | 'clothesline'
  | 'cart'
  | 'shed'
  | 'pigsty'
  | 'pasture'
  | 'dovecote'
  | 'field'
  | 'orange-tree'
  | 'flowers'
  | 'fence'
  | 'bonfire'
  | 'chapel'
  | 'privy'
  | 'smokehouse'
  | 'jerky-rack'
  | 'monjolo'
  | 'sweet-kitchen'
  | 'dairy'
  | 'coffee-yard'
  | 'village-chapel'
  | 'church'
  | 'wayside-cross'
  | 'nativity'
  | 'food-stall'
  | 'sweet-stall'
  | 'drink-stall'
  | 'auction'
  | 'music-stage'
  | 'feast-mast'
  | 'feast-bonfire'
  | 'carpentry'
  | 'big-tree'
  | 'spout'
  | 'pottery'
  | 'store'
  | 'smithy'
  | 'butchery'
  | 'tannery'
  | 'shoe-shop'
  | 'lean-to'
  | 'mango-tree'
  | NewPieceType;

export type PieceKind = 'attached' | 'yard' | 'area' | 'charm';

/** A stretch of wall where an attached piece can lean, in the owner's local space. */
export interface Socket extends Point {
  readonly id: string;
  /** Outward direction, as a rotation. */
  readonly facing: number;
  readonly length: number;
  /** Height of the wall top, where the roofs meet. */
  readonly height: number;
  /** What the owner's roof does above this wall. */
  readonly under: 'eave' | 'gable';
  /** The way in: only pieces that keep the door usable may lean here. */
  readonly door?: true;
  /** The wall of a workshop: only parts made for workshops lean here, and nowhere else. */
  readonly shop?: true;
}

export interface Size {
  /** Local x extent. */
  readonly width: number;
  /** Local z extent. */
  readonly depth: number;
}

/** One of the four sides of a piece, with the same names as the walls. */
export type Side = 'front' | 'right' | 'back' | 'left';

export interface PieceDefinition {
  readonly type: PieceType;
  readonly kind: PieceKind;
  /** Local x extent. Attached pieces lean with this side. */
  readonly width: number;
  /** Local z extent. The front is +z and attached pieces touch the wall at -z. */
  readonly depth: number;
  /** Walls for a given size, in the direction of positive rotation, so turning walks the array. */
  readonly walls?: (size: Size) => readonly Socket[];
  /** Sides that can be pulled, and how far. Without it the size never changes. */
  readonly resize?: { readonly min: Size; readonly max: Size };
  /** Drawn as a line: the outline goes along one side and back along the other. */
  readonly line?: true;
  readonly keepsDoor?: true;
  /** A part for workshops, that leans on their walls. */
  readonly forShops?: true;
  /** Grows along the wall to fill the free stretch, never shorter than this. */
  readonly stretchesFrom?: number;
  /** Cannot be taken down. */
  readonly permanent?: true;
  /** How many variations it has, when there is more than one. */
  readonly styles?: number;
}

export type FloorType = 'earth' | 'brick' | 'plank' | 'tile' | 'cement' | 'red-cement';

export type PaintType = 'lime' | 'cream' | 'rose' | 'sky' | 'mint' | 'ochre' | 'blue' | 'green' | 'red' | 'brown' | 'yellow' | 'violet';

export type ThingType =
  | 'stove' | 'worktable' | 'cupboard' | 'lard' | 'jar' | 'pans' | 'sausages'
  | 'table' | 'chair' | 'rocker' | 'hammock' | 'oratory' | 'sewing' | 'mat'
  | 'bed' | 'cot' | 'cradle' | 'chest' | 'washstand'
  | NewThingType;

/** Furniture, in the building's own space. `turn` counts quarter turns. */
export interface Thing extends Point {
  readonly type: ThingType;
  readonly turn: 0 | 1 | 2 | 3;
  /** Which variation, from 0. Only when it is not the first. */
  readonly style?: number;
}

export interface RoomFinish {
  readonly floor: FloorType;
  readonly paint: PaintType;
}

export interface Outside {
  readonly wall: PaintType;
  readonly trim: PaintType;
  /** Clay tiles, unless it says straw. Rooms and porches follow their house. */
  readonly roof?: 'tile' | 'straw';
}

/** The inside of a building and its colours. */
export interface Home {
  /** Partitions, as positions along the width, from left to right. */
  readonly walls: readonly number[];
  /** One more than the partitions. */
  readonly rooms: readonly RoomFinish[];
  readonly outside: Outside;
  readonly things: readonly Thing[];
}

export interface Doorway extends Point {
  readonly kind: 'outside' | 'passage' | 'inner';
  readonly facing: number;
  /** The building on the other side of a passage. */
  readonly to?: PieceId;
}

export type PieceId = string;

export interface GroundSpot extends Pose {
  readonly on: 'ground';
}

export interface WallSpot {
  readonly on: 'wall';
  readonly host: PieceId;
  readonly socket: string;
  /** Slide from the middle of the wall, towards the leaning piece's local +x. */
  readonly offset: number;
  /** Length along the wall, only for pieces that stretch. */
  readonly width?: number;
}

export type Spot = GroundSpot | WallSpot;

export interface PlacedPiece {
  readonly id: PieceId;
  readonly type: PieceType;
  /** The only stored position. World poses always come from `poseOf`. */
  readonly spot: Spot;
  /** Only when it is not the usual one. */
  readonly size?: Size;
  /** Only when the player changed something in it. */
  readonly home?: Home;
  /** Local outline of a drawn area. */
  readonly outline?: readonly Point[];
  /** Which variation, from 0. Only when it is not the first. */
  readonly style?: number;
}

/** A stretch of land to build on, squared with the world. */
export interface Ground extends Point, Size {}

/** Immutable plain data, safe for JSON. */
export interface World {
  /** The yard, centred on 0,0. */
  readonly width: number;
  readonly depth: number;
  /** Other places to build on, such as the largo. A piece stands whole in one of them. */
  readonly more?: readonly Ground[];
  readonly nextId: number;
  readonly pieces: Readonly<Record<PieceId, PlacedPiece>>;
}

export type Command =
  | {
      readonly do: 'place';
      readonly piece: PieceType;
      readonly spot: Spot;
      readonly outline?: readonly Point[];
      /** How a building looks from outside, when it is not the usual way. */
      readonly outside?: Outside;
      readonly style?: number;
    }
  | { readonly do: 'move'; readonly id: PieceId; readonly spot: Spot }
  /** Pulls one side, positive outwards. The other side stays where it is. */
  | { readonly do: 'resize'; readonly id: PieceId; readonly side: Side; readonly by: number }
  /** Changes the inside of one or more buildings, as when a chair goes from one to the other. */
  | { readonly do: 'furnish'; readonly homes: readonly { readonly id: PieceId; readonly home: Home }[] }
  /** Changes the variation of a piece that has several. */
  | { readonly do: 'restyle'; readonly id: PieceId; readonly style: number }
  | { readonly do: 'turn'; readonly id: PieceId; readonly angle: number }
  | { readonly do: 'remove'; readonly id: PieceId }
  /** Opens one more stretch of land. `wild` is what already grew there, where it fits. */
  | { readonly do: 'clear'; readonly ground: Ground; readonly wild?: readonly { readonly piece: PieceType; readonly spot: GroundSpot }[] };

export type ProblemCode =
  | 'needs-wall'
  | 'needs-ground'
  | 'blocks-door'
  | 'off-wall'
  | 'blocked'
  | 'outside'
  | 'bad-outline'
  | 'bad-size'
  | 'no-other-wall'
  | 'permanent'
  | 'own-wall'
  | 'unknown';

export interface Problem {
  readonly code: ProblemCode;
  /** Pieces in the way, for `blocked`. */
  readonly blockedBy?: readonly PieceId[];
}
