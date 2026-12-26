import { isNewPiece, NEW_PIECES } from '@paiol/pecas-novas';
import type { NewPieceType, Piece, Spot } from '@paiol/pecas-novas';
import { DOOR_X, footprintOf, hasInside, homeOf, kitchenSide, poseOf, sizeOf, toLocal, toWorld } from '@paiol/sim';
import type { PieceId, PlacedPiece, Point, Pose, World } from '@paiol/sim';
import type { Gesture } from '@paiol/gente-bichos';
import { FOOD_PIECES } from '@paiol/pecas-comida';
import { builderSpots, FEAST_PIECES } from '@paiol/pecas-festa';
import { feastAt, headOf, membersOf, raisedOf, routineOf } from '@paiol/ano';
import type { Assignment, Farm, Field, Kin, Person, Year } from '@paiol/ano';
import type { Tool } from '@paiol/gente-bichos';
import { isFeastPiece, isFoodPiece, isNewLine, isPath } from '../year/stores';
import { rowsOf } from './crops';
import { CHIMNEY, FLOOR, houseRoofAt, kitchenRoofAt, porchSeat, roomRoofAt } from './buildings';
import { indoorPosts } from './rooms';
import { hoeSpot } from './garden';
import { height, PLACE } from './land';
import { ownerOf } from './owners';
import { clearingsOf } from './clearings';
import { gateOf, outlineOf, porchDoor, roofOf } from './looks';
import type { Mark } from './wear';
import type { WalkMap } from './walk';
import { FITTING, grownBy, isWorkshop, WORKSHOPS } from './workshops';

export type Chore = 'feed' | 'hoe' | 'sit' | 'swing' | 'reach' | 'rest' | 'walk' | 'lie' | 'pick' | 'water' | 'shovel' | 'chop' | 'hammer' | 'dance' | 'away' | 'gather' | 'milk'
  | 'husk' | 'grate' | 'tie' | 'stir' | 'eat' | 'sit-eat' | 'squat' | 'talk' | 'drink' | 'serve' | 'bless' | 'clap' | 'reap' | 'pound' | 'sift' | 'wash' | 'fish';
export type Who = 'mother' | 'father' | 'grandmother' | 'child';

export type Errand = 'birth' | 'newborn' | 'visit' | 'company' | 'hosting' | 'herbs' | 'blessing' | 'wedding' | 'washing' | 'paddling' | 'fishing';

/** Someone who swings, runs or hops. */
export interface Motion {
  x: number;
  y: number;
  z: number;
  turn: number;
  /** Leaning back, in radians. */
  tilt?: number;
  gesture?: Gesture;
  /** Metres per second of the feet. */
  pace?: number;
  /** The moment of the gesture, when it has to keep up with something. */
  t?: number;
}

/** Something a piece gives someone to do. */
export interface Post {
  who: Who;
  /** When it is asked of one person of the family: which of its `people`. */
  one?: number;
  chore: Chore;
  piece: PieceId;
  /** The last point on open ground on the way there. */
  access: Point;
  at: { x: number; y: number; z: number; turn: number };
  /** From the door to there, when it is inside the house. */
  inside?: readonly { x: number; y: number; z: number }[];
  /** How much they like it. */
  taste: number;
  /** What they carry there and use. */
  tool: Tool | 'mug' | 'tray' | null;
  /** Only at this time of the day; nobody goes there otherwise. */
  when?: 'meal' | 'talk' | 'sleep' | 'feast' | 'school';
  /** Seconds there, when it is not up to them. */
  stay?: number;
  /** A place at the table. */
  table?: boolean;
  /** What takes them there, when it is not work. */
  errand?: Errand;

  /** Where they are from one moment to the next, for what is not done standing still: asked once there, on every frame. */
  moves?: () => Motion;
}

const MANGO_SWING = { x: 2.55, z: 1.6, turn: 0.9 } as const;

function onGround(pose: Pose, x: number, z: number, turn = 0, lift = 0): Post['at'] {
  const p = toWorld(pose, { x, z });
  return { ...p, y: height(p.x, p.z) + lift, turn: pose.rotation + turn };
}

/** Where feet meet a piece: the way in, in world space. */
export function wayIn(world: World, piece: PlacedPiece): Point | null {
  const pose = poseOf(world, piece.id);
  const at = (x: number, z: number): Point => toWorld(pose, { x, z });
  if (isFoodPiece(piece.type)) return at(FOOD_PIECES[piece.type].entry.x, FOOD_PIECES[piece.type].entry.z);
  if (isFeastPiece(piece.type)) return at(FEAST_PIECES[piece.type].entry.x, FEAST_PIECES[piece.type].entry.z + 0.3);
  if (isWorkshop(piece.type)) return at(WORKSHOPS[piece.type].entry.x - grownBy(piece) / 2, WORKSHOPS[piece.type].entry.z);
  switch (piece.type) {
    case 'house': {
      const front = Object.values(world.pieces).some((p) => p.spot.on === 'wall' && p.spot.host === piece.id && p.spot.socket === 'front');
      return at(DOOR_X, sizeOf(piece).depth / 2 + (front ? 3.2 : 1.1));
    }
    case 'porch': return at(porchDoor(world, piece), 2.1);
    case 'outdoor-kitchen': return at(kitchenSide(pose) * 2.7, -0.5);
    case 'paiol': return at(0, sizeOf(piece).depth / 2 + 0.5);
    case 'shed': return at(0.9, 2.2);
    case 'pigsty': return at(0, 2.6);
    case 'bonfire': return at(0, 1.5);
    case 'chapel': return at(0, 1.5);
    case 'dovecote': return at(0, 1.2);
    case 'privy': return at(0, 1.3);
    case 'orange-tree': return at(0, 1.2);
    case 'coop': return at(-0.7, 2.1);
    case 'field':
    case 'pasture':
    case 'garden': {
      const gate = gateOf(world, piece, pose);
      const middle = outlineOf(piece).reduce((m, p, _, all) => ({ x: m.x + p.x / all.length, z: m.z + p.z / all.length }), { x: 0, z: 0 });
      const far = Math.hypot(gate.x - middle.x, gate.z - middle.z) || 1;
      return at(gate.x + ((gate.x - middle.x) / far) * 0.6, gate.z + ((gate.z - middle.z) / far) * 0.6);
    }
    case 'big-tree': return at(0.6, 2.1);
    case 'spout': return at(0, 1.35);
    case 'well': return at(0, 1.35);
    case 'oven': return at(0, 1.8);
    case 'bench': return at(0, 0.8);
    case 'clothesline': return at(0, 0.8);
    case 'mango-tree': return at(MANGO_SWING.x + 0.4, MANGO_SWING.z + 1);
    case 'room':
    case 'flowers':
    case 'fence':
    case 'cart':
    default: return isNewPiece(piece.type) && partsOf(piece.type).spots ? at(0, sizeOf(piece).depth / 2 + 0.6) : null;
  }
}

/** Where the cow stands to be milked, just inside the gate, and the stool by its side. */
export function milkingSpot(world: World, pasture: PlacedPiece): { stool: Post['at']; cow: Point & { turn: number } } {
  const pose = poseOf(world, pasture.id);
  const gate = gateOf(world, pasture, pose);
  const outline = outlineOf(pasture);
  const middle = outline.reduce((m, p) => ({ x: m.x + p.x / outline.length, z: m.z + p.z / outline.length }), { x: 0, z: 0 });
  const far = Math.hypot(middle.x - gate.x, middle.z - gate.z) || 1;
  const [dx, dz] = [(middle.x - gate.x) / far, (middle.z - gate.z) / far];
  const out = Math.min(1.5, far * 0.5);
  const stool = onGround(pose, gate.x + dx * out, gate.z + dz * out, Math.atan2(dx, dz));
  // Broadside, with the udder before whoever sits there.
  const turn = Math.atan2(dz, -dx);
  const [side, along] = [0.68, 0.33];
  const cow = toWorld(pose, { x: gate.x + dx * (out + side) + Math.sin(turn) * along, z: gate.z + dz * (out + side) + Math.cos(turn) * along });
  return { stool, cow: { ...cow, turn: pose.rotation + turn } };
}

const partsOf = (type: NewPieceType): Piece => NEW_PIECES[type];
/** Who does what in the new pieces. */
const FITS: Readonly<Record<Spot['chore'], readonly Who[]>> = { reach: ['mother', 'father'], rest: ['grandmother', 'child', 'mother', 'father'], feed: ['child', 'father'], hoe: ['father', 'mother'] };

/** Everything the family could be doing with what is there. */
export function postsOf(world: World): Post[] {
  const posts: Post[] = [];
  const pieces = Object.values(world.pieces);
  const mangoes = pieces.filter((p) => p.type === 'mango-tree').map((p) => poseOf(world, p.id));
  for (const piece of pieces) {
    const pose = poseOf(world, piece.id);
    const access = wayIn(world, piece);
    if (!access) continue;
    const add = (who: Who, chore: Chore, at: Post['at'], taste = 1, when?: Post['when']): void => {
      const tool = chore === 'hoe' ? 'hoe' : chore === 'feed' ? 'basket' : chore === 'hammer' && isWorkshop(piece.type) ? 'hammer' : null;
      posts.push({ who, chore, piece: piece.id, access, at, taste, tool, ...(when ? { when } : {}) });
    };
    if (isNewPiece(piece.type)) {
      partsOf(piece.type).spots?.forEach((spot, i) => { const who = FITS[spot.chore]; add(who[(i + (Number(piece.id.slice(1)) || 0)) % who.length]!, spot.chore, onGround(pose, spot.x, spot.z, spot.turn), 0.7); });
      continue;
    }
    if (isFoodPiece(piece.type)) {
      FOOD_PIECES[piece.type].work.forEach((spot, i) => add((['mother', 'father'] as const)[(i + (Number(piece.id.slice(1)) || 0)) % 2]!, spot.chore, onGround(pose, spot.x, spot.z, spot.turn), 1.3));
      continue;
    }
    if (isWorkshop(piece.type)) {
      WORKSHOPS[piece.type].work.forEach((spot, i) => add((['father', 'mother'] as const)[i % 2]!, spot.chore, onGround(pose, spot.x - grownBy(piece) / 2, spot.z, spot.turn), 1.6));
      continue;
    }
    if (isFeastPiece(piece.type)) {
      const { entry } = FEAST_PIECES[piece.type];
      // Around the mast and the fire people make a ring; elsewhere they stand in front.
      const ring = piece.type === 'feast-mast' ? 2.4 : piece.type === 'feast-bonfire' ? 2.7 : 0;
      const solemn = ['village-chapel', 'wayside-cross', 'nativity'].includes(piece.type);
      for (const [who, k] of solemn ? [] : [['mother', 0.55], ['father', -0.55], ['grandmother', 1.45], ['child', -1.4]] as const) {
        const at = ring ? onGround(pose, Math.sin(k * 1.3) * ring, Math.cos(k * 1.3) * ring, k * 1.3 + Math.PI) : onGround(pose, entry.x + k, entry.z + 0.75, Math.PI - k * 0.2);
        const merry = (ring > 0 || piece.type === 'music-stage') && who !== 'father' && who !== 'grandmother';
        add(who, merry ? 'dance' : 'rest', at, 1, 'feast');
      }
      if (piece.type === 'wayside-cross' || piece.type === 'nativity') add('grandmother', 'rest', onGround(pose, 0, entry.z + 0.2, Math.PI), 0.9);
      continue;
    }
    switch (piece.type) {
      case 'house':
        for (const [who, x, turn] of [['mother', 1.5, 0.3], ['father', -2.2, 0.5], ['grandmother', 2.7, -0.3], ['child', -0.6, 0]] as const) {
          const front = toWorld(pose, { x: DOOR_X, z: 0 });
          const far = Math.hypot(access.x - front.x, access.z - front.z) + 0.4;
          add(who, 'rest', onGround(pose, DOOR_X + x, far + (who === 'child' ? 1.4 : 0), turn), 0.08);
        }
        posts.push(...indoorPosts(world, piece, access));
        break;
      case 'porch': {
        const width = sizeOf(piece).width;
        if (porchDoor(world, piece) - 0.7 + width / 2 > 1.2) add('grandmother', 'sit', { ...toWorld(pose, { x: porchSeat(width), z: -0.62 }), y: height(pose.x, pose.z) + FLOOR, turn: pose.rotation });
        // The others lean on the rail for the evening talk.
        const y = height(pose.x, pose.z) + FLOOR;
        const door = porchDoor(world, piece);
        for (const [who, x] of [['father', 1.15], ['mother', 1.75], ['child', -1.05]] as const) {
          const along = Math.min(width / 2 - 0.45, Math.max(-width / 2 + 0.45, door + x));
          add(who, 'rest', { ...toWorld(pose, { x: along, z: who === 'child' ? 0.5 : 0.1 }), y, turn: pose.rotation + (x > 0 ? -0.5 : 0.5) }, 1, 'talk');
        }
        break;
      }
      case 'coop':
        add('child', 'feed', onGround(pose, 0.2, 3.1, Math.PI - 0.3), 1.2);
        add('mother', 'feed', onGround(pose, 1.2, 3.4, Math.PI + 0.5), 2);
        // At the nests on the side.
        for (const who of ['mother', 'child'] as const) posts.push({ who, chore: 'gather', piece: piece.id, access: toWorld(pose, { x: 2.3, z: 0.7 }), at: onGround(pose, who === 'child' ? 1.45 : 1.52, -0.75, -Math.PI / 2), taste: 1.4, tool: 'eggs' });
        break;
      case 'garden': {
        const spot = hoeSpot(outlineOf(piece));
        if (spot) add('father', 'hoe', onGround(pose, spot.x, spot.z, Math.PI), 2);
        break;
      }
      case 'paiol': add('father', 'reach', onGround(pose, 1.25, sizeOf(piece).depth / 2 + 0.25, Math.PI), 0.7); break;
      case 'shed': add('father', 'reach', onGround(pose, -0.9, 0.05, Math.PI), 1.4); break;
      case 'pigsty': add('child', 'feed', onGround(pose, -0.2, 2.5, Math.PI), 0.8); add('father', 'feed', onGround(pose, -0.9, 2.45, Math.PI)); add('mother', 'feed', onGround(pose, 0.5, 2.5, Math.PI), 0.8); break;
      case 'pasture': {
        const gate = gateOf(world, piece, pose);
        const facing = Math.atan2(gate.x - toLocal(pose, access).x, gate.z - toLocal(pose, access).z);
        const local = toLocal(pose, access);
        add('father', 'feed', onGround(pose, local.x, local.z, facing), 1.2);
        break;
      }
      // The work there follows the month, in `dutiesOf`.
      case 'field': break;
      case 'bonfire':
        for (const [who, a] of [['mother', 0.4], ['father', -0.7], ['grandmother', 1.5], ['child', -1.9]] as const) {
          const at = onGround(pose, Math.sin(a) * 1.75, Math.cos(a) * 1.75, a + Math.PI);
          add(who, 'rest', at, 0.4);
          add(who, who === 'child' || who === 'mother' ? 'dance' : 'rest', at, 1, 'feast');
        }
        break;
      case 'chapel': add('grandmother', 'rest', onGround(pose, 0, 1.35, Math.PI), 1.2); break;
      case 'dovecote': add('child', 'rest', onGround(pose, 0.3, 1.2, Math.PI), 0.7); break;
      case 'orange-tree': add('mother', 'reach', onGround(pose, 0, 1.25, Math.PI), 0.6); break;
      case 'big-tree': {
        const seat = (a: number, out: number): Post['at'] => onGround(pose, Math.sin(a) * out, Math.cos(a) * out, a);
        add('grandmother', 'sit', seat(-0.2, 1.25), 0.8);
        add('father', 'sit', seat(0.6, 1.25), 0.35);
        add('mother', 'rest', { ...seat(0.2, 2.2), turn: pose.rotation + 0.2 + Math.PI }, 0.35);
        add('child', 'rest', { ...seat(-0.9, 2.4), turn: pose.rotation + 1.4 }, 0.9);
        break;
      }
      case 'spout':
        add('mother', 'reach', onGround(pose, -0.3, 1.1, Math.PI), 0.6);
        add('child', 'rest', onGround(pose, 0.6, 1.4, Math.PI + 0.4), 0.4);
        break;
      case 'privy':
      case 'cart': break;
      case 'well': add('mother', 'reach', onGround(pose, 0.1, 1.25, Math.PI), 0.7); break;
      case 'oven': add('mother', 'reach', onGround(pose, 0, 1.5, Math.PI), 0.8); break;
      case 'clothesline': add('mother', 'reach', onGround(pose, -0.8, 0.5, Math.PI), 0.8); break;
      case 'bench': {
        // A bench in the shade of a mango tree is the best place there is.
        const shade = mangoes.some((m) => Math.hypot(m.x - pose.x, m.z - pose.z) < 4.6);
        add('grandmother', 'sit', onGround(pose, -0.4, 0.05), shade ? 3 : 0.9);
        break;
      }
      case 'mango-tree': add('child', 'swing', onGround(pose, MANGO_SWING.x, MANGO_SWING.z, MANGO_SWING.turn), 2); break;
    }
  }
  return posts;
}

const near = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.z - b.z);

/** Where the hands are in a field today: they go up the rows as the work gets done. */
function fieldPosts(world: World, field: Field, a: Assignment, days: number, crew = 0, nth = 0): Post[] {
  const piece = world.pieces[field.id];
  const access = piece && wayIn(world, piece);
  if (!piece || !access) return [];
  const rows = rowsOf(outlineOf(piece));
  if (!rows.length) return [];
  const through = field.stage === 'growing' ? 1 - field.weeds / 0.4 : field.stage === 'harvest' || field.stage === 'waiting' ? field.sown * field.done : field.done;
  const at = Math.min(0.999, Math.max(0, through)) * rows.length;
  // Whoever comes to help takes the next row.
  const row = rows[(Math.floor(at) + crew + nth) % rows.length]!;
  // Two people share a row, each from one end.
  const share = 0.08 + 0.4 * (at % 1);
  const x = row.from + (row.to - row.from) * (a.who === 'father' ? share : 1 - share);
  const chore = a.task === 'harvest' ? (a.tool === 'mattock' ? 'hoe' : a.tool === 'sickle' ? 'reap' : 'pick') : a.task === 'manure' ? 'shovel' : 'hoe';
  const pose = poseOf(world, piece.id);
  const side = days % 2 && a.task === 'weed' ? 1 : -1;
  return [{ who: a.who, chore, piece: piece.id, access, at: onGround(pose, x, row.z + side * 0.62, side < 0 ? 0 : Math.PI), taste: 1, tool: a.tool, stay: 9 }];
}

/** Where the axe goes: beside the house, or wherever there is room. */
export function choppingSpot(world: World, walk: WalkMap): (Point & { turn: number }) | null {
  const house = Object.values(world.pieces).find((p) => p.type === 'house');
  if (!house) return null;
  const pose = poseOf(world, house.id);
  const { width, depth } = sizeOf(house);
  for (const [x, z] of [[width / 2 + 2.4, 2.6], [-width / 2 - 2.4, 2], [-width / 2 - 2.4, -2], [width / 2 + 2.4, -2.6], [0, -depth / 2 - 2.6], [4, depth / 2 + 5]] as const) {
    const p = toWorld(pose, { x, z });
    if ([[0, 0], [0.9, 0], [-0.9, 0], [0, 0.9], [0, -0.9]].every(([dx, dz]) => walk.isFree({ x: p.x + dx!, z: p.z + dz! }))) return { ...p, turn: pose.rotation + 0.6 };
  }
  return null;
}

/** The same place a little further back, so a second family does not stand on the first. */
export function behind(post: Post, crew: number): Post {
  if (!crew || post.inside) return post;
  const back = 0.85 * Math.ceil(crew / 2);
  const side = (crew % 2 ? 1 : -1) * 0.42;
  const { turn } = post.at;
  const x = post.at.x - Math.sin(turn) * back + Math.cos(turn) * side;
  const z = post.at.z - Math.cos(turn) * back - Math.sin(turn) * side;
  return { ...post, at: { x, z, y: height(x, z), turn } };
}

/** A step to the side of someone who has the same place in the house: brothers at the same coop. */
export function beside(post: Post, nth: number): Post {
  if (!nth || post.inside) return post;
  const side = 0.66 * Math.ceil(nth / 2) * (nth % 2 ? 1 : -1);
  const { turn, y } = post.at;
  const [x, z] = [post.at.x + Math.cos(turn) * side, post.at.z - Math.sin(turn) * side];
  // Up on a porch there may be no floor to that side.
  return y - height(post.at.x, post.at.z) > 0.1 ? post : { ...post, at: { x, z, y: height(x, z), turn } };
}

export const isSame = (a: Post, b: Post): boolean => near(a.at, b.at) < 0.32 && Math.abs(a.at.y - b.at.y) < 0.5;

/** A place at the table for each one: their own, then any seat of the house, then none. */
function seatsFor(people: readonly Assignment[], posts: readonly Post[]): Map<number, Post> {
  const seats = posts.filter((p) => p.inside && p.chore === 'sit').sort((a, b) => Number(b.table ?? false) - Number(a.table ?? false) || b.taste - a.taste);
  const given = new Map<number, Post>();
  const free = (p: Post): boolean => [...given.values()].every((q) => !isSame(p, q));
  for (const own of [true, false]) {
    for (const { one, who } of people) {
      const seat = given.has(one) ? undefined : seats.find((p) => (!own || p.who === who) && free(p));
      if (seat) given.set(one, seat);
    }
  }
  return given;
}

/**
 * Who sleeps where. The wide bed is for the couple, or for the sisters, or for the grandparents who raise a
 * grandson; the narrow ones for the others, and two children fit in one.
 */
function bedsFor(people: readonly Assignment[], kin: readonly Person[], posts: readonly Post[]): Map<number, Post> {
  const beds = posts.filter((p) => p.when === 'sleep').sort((a, b) => b.taste - a.taste);
  const given = new Map<number, Post>();
  const free = (p: Post): boolean => [...given.values()].every((q) => !isSame(p, q));
  const of = (...kins: Kin[]): Assignment[] => people.filter((a) => kins.includes(kin[a.one]!.kin));
  const pairs = [of('mother', 'father'), of('sister'), of('grandmother', 'grandfather')].find((list) => list.length) ?? people.slice(0, 1);
  pairs.slice(0, 2).forEach((a, i) => {
    const side = a.who === 'father' || (i > 0 && pairs[0]!.who === a.who) ? 'father' : 'mother';
    const half = beds.find((p) => p.who === side && free(p));
    if (half) given.set(a.one, half);
  });
  const narrow = beds.filter((p) => (p.who === 'child' || p.who === 'grandmother') && p.taste >= 1);
  for (const { one, who } of people) {
    if (given.has(one)) continue;
    let bed = narrow.find(free);
    if (!bed && who === 'child') {
      // Small ones share, or go to the wide bed.
      const shared = narrow.find((p) => [...given].filter(([k, q]) => near(q.at, p.at) < 0.3 && people.find((a) => a.one === k)?.who === 'child').length === 1);
      if (shared) {
        const other = [...given].find(([, q]) => near(q.at, shared.at) < 0.05);
        const shift = (p: Post, by: number): Post => ({ ...p, at: { ...p.at, x: p.at.x + Math.cos(p.at.turn) * by, z: p.at.z - Math.sin(p.at.turn) * by } });
        if (other) { given.set(other[0], shift(shared, -0.17)); bed = shift(shared, 0.17); }
      }
      bed ??= beds.find((p) => p.who !== 'grandmother' && free(p));
    }
    if (bed) given.set(one, bed);
  }
  return given;
}

/** Where each one kneels at mass, from the middle of the family. */
const AT_MASS: Readonly<Record<Who, number>> = { mother: 0.45, father: -0.45, grandmother: 1.3, child: -1.25 };

/**
 * What the month asks of each person now, as places to go. Empty when they may do as they like.
 * `world` holds what this family looks after, `village` everything, and `crew` tells the families apart.
 */
export function dutiesOf(world: World, walk: WalkMap, year: Year, farm: Farm, posts: readonly Post[], village: World = world, crew = 0): Post[] {
  const house = Object.values(world.pieces).find((p) => p.type === 'house');
  const door = house && wayIn(world, house);
  const all = routineOf(year, farm);
  const seats = all.some((a) => a.task === 'coffee' || a.task === 'supper') ? seatsFor(all, posts) : null;
  const beds = all.some((a) => a.task === 'sleep') ? bedsFor(all, year.family.people, posts) : null;
  const head = headOf(membersOf(year.family, year.months))?.one;
  return all.flatMap((a, i): Post[] => {
    // How many before this one have the same place in the house.
    const nth = all.slice(0, i).filter((b) => b.who === a.who).length;
    return dutyOf(a, nth).map((p) => ({ ...p, one: a.one }));
  }).filter((p, i, list) => list.findIndex((q) => q.one === p.one && q.chore === p.chore && near(q.at, p.at) < 0.05) === i);

  function dutyOf(a: Assignment, nth: number): Post[] {
    const mine = posts.filter((p) => p.who === a.who);
    const here = mine.filter((p) => p.piece === a.at && !p.when);
    const as = (list: readonly Post[], chore?: Chore): Post[] => list.map((p) => ({ ...p, tool: a.tool, chore: chore ?? p.chore }));
    const outside = mine.filter((p) => p.piece === house?.id && !p.inside && !p.when).map((p) => beside(p, nth));
    const during = (when: Post['when'], fallback: readonly Post[] = outside): Post[] => {
      const list = mine.filter((p) => p.when === when);
      return list.length ? list.map((p) => beside(p, nth)) : [...fallback];
    };
    switch (a.task) {
      case 'manure':
      case 'dig':
      case 'sow':
      case 'weed':
      case 'harvest': {
        const field = a.at ? year.fields[a.at] : undefined;
        return field ? fieldPosts(village, field, a, year.days, crew, nth) : [];
      }
      case 'store': {
        // Back and forth: a basket picked, a basket poured.
        const field = Object.values(year.fields).find((f) => f.stage === 'harvest' && world.pieces[f.id]);
        const picking = field ? fieldPosts(world, field, { ...a, task: 'harvest' }, year.days) : [];
        return [...as(here, 'reach'), ...picking].map((p) => ({ ...p, stay: 5 }));
      }
      case 'garden': {
        const piece = a.at ? world.pieces[a.at] : undefined;
        const access = piece && wayIn(world, piece);
        const spot = piece && hoeSpot(outlineOf(piece));
        if (!piece || !access || !spot) return [];
        const pose = poseOf(world, piece.id);
        return [0, -1.1].map((x) => x - nth * 0.55).map((x) => ({ who: a.who, chore: a.tool === 'watering-can' ? 'water' : 'hoe', piece: piece.id, access, at: onGround(pose, spot.x + x, spot.z, Math.PI), taste: 1, tool: a.tool, stay: 14 }));
      }
      case 'feed': return here.filter((p) => p.chore === 'feed').map((p) => beside(p, nth));
      // Around the nests, and a look at the hens on the way back.
      case 'gather': return here.map((p) => ({ ...p, stay: p.chore === 'gather' ? 12 : 5 }));
      case 'milk': {
        const piece = a.at ? world.pieces[a.at] : undefined;
        const access = piece && wayIn(world, piece);
        return piece && access ? [{ who: a.who, chore: 'milk', piece: piece.id, access, at: milkingSpot(world, piece).stool, taste: 1, tool: a.tool, stay: 60 }] : [];
      }
      case 'cook': return as(posts.filter((p) => p.inside && p.chore === 'reach' && p.who === 'mother' && !p.when).slice(0, 4)).map((p) => ({ ...p, who: a.who }));
      case 'make': {
        // Whoever comes takes a different place, on the days when everyone does.
        const spots = posts.filter((p) => p.piece === a.at && !p.when);
        // The master has the best place of the shop.
        const shop = isWorkshop(world.pieces[a.at ?? '']?.type ?? '');
        const together = all.filter((b) => b.task === 'make' && b.at === a.at).map((b) => b.one).sort((x, y) => (shop ? Number(y === head) - Number(x === head) : 0) || x - y);
        const k = together.indexOf(a.one);
        const spot = spots[k % Math.max(1, spots.length)];
        if (!spot) return [];
        if (k < spots.length) return [{ ...spot, who: a.who, tool: shop && spot.chore === 'hammer' ? 'hammer' : a.tool, stay: 20 }];
        // More people than places: they stand by and help.
        const side = ((k - spots.length) % 2 ? 1 : -1) * 1.05 * (1 + Math.floor(k / spots.length / 2) * 0.6);
        const at = { ...spot.at, x: spot.at.x + Math.cos(spot.at.turn) * side, z: spot.at.z - Math.sin(spot.at.turn) * side };
        return [{ ...spot, at, who: a.who, tool: a.tool, chore: 'rest', stay: 20 }];
      }
      case 'firewood': {
        const spot = choppingSpot(world, walk);
        if (!spot) return [];
        const at = { x: spot.x - Math.sin(spot.turn) * 0.85, z: spot.z - Math.cos(spot.turn) * 0.85 };
        return [{ who: a.who, chore: 'chop', piece: 'woodpile', access: at, at: { ...at, y: height(at.x, at.z), turn: spot.turn }, taste: 1, tool: a.tool }];
      }
      case 'mend': {
        if (here.some((p) => p.piece !== house?.id)) return as(here, 'hammer');
        if (!house) return [];
        const pose = poseOf(world, house.id);
        const { width, depth } = sizeOf(house);
        const walls: Post['at'][] = [onGround(pose, -width / 2 - 0.5, 0.6, Math.PI / 2), onGround(pose, width / 2 + 0.5, -0.6, -Math.PI / 2), onGround(pose, 1, -depth / 2 - 0.5, 0), onGround(pose, 2.4, depth / 2 + 0.5, Math.PI)];
        // Only at a wall with nothing leaning on it.
        const other = all.filter((b) => b.task === 'mend' && b.one < a.one).length % walls.length;
        const free = [...walls.slice(other), ...walls.slice(0, other)].find((p) => { const out = { x: p.x - Math.sin(p.turn) * 0.6, z: p.z - Math.cos(p.turn) * 0.6 }; return walk.isFree(out); });
        return free ? [{ who: a.who, chore: 'hammer', piece: house.id, access: { x: free.x - Math.sin(free.turn) * 0.6, z: free.z - Math.cos(free.turn) * 0.6 }, at: free, taste: 1, tool: a.tool }] : [];
      }
      case 'build': {
        const church = a.at ? village.pieces[a.at] : undefined;
        if (!church) return [];
        const pose = poseOf(village, church.id);
        const { up, ground } = builderSpots(raisedOf(year));
        // One of each of the first houses climbs; everyone else has the ground around it.
        const start = (crew * 2 + (a.one === head ? 0 : 1) + nth * 5) % ground.length;
        const spots = [...(a.one === head ? up.slice(crew, crew + 1) : []), ...ground.slice(start), ...ground];
        const spot = spots.find((s) => walk.isFree(toWorld(pose, s.from)));
        if (!spot) return [];
        const tool = spot.chore === 'hammer' ? 'hammer' : spot.chore === 'shovel' ? 'shovel' : null;
        return [{ who: a.who, chore: spot.chore, piece: church.id, access: toWorld(pose, spot.from), at: onGround(pose, spot.x, spot.z, spot.turn, spot.y), taste: 1, tool, stay: 60 }];
      }
      // The places are given out by `pamonhada.ts`. Without room for it, each one is at home.
      case 'pamonhada': return outside;
      case 'fitting': {
        // The shop belongs to another family, so it is looked for in the whole village.
        const shop = a.at ? village.pieces[a.at] : undefined;
        const access = shop && wayIn(village, shop);
        if (!shop || !access) return [];
        const spot = FITTING[a.who];
        // There is one seat for each place in the house; brothers and sisters stand before it and wait their turn.
        const wait = nth ? 0.55 + 0.75 * Math.ceil(nth / 2) : 0;
        return [{ who: a.who, chore: nth ? 'rest' : spot.chore, piece: shop.id, access, at: onGround(poseOf(village, shop.id), spot.x - grownBy(shop) / 2 + (nth ? (nth % 2 ? 0.35 : -0.35) : 0), spot.z + wait, nth ? Math.PI : spot.turn), taste: 1, tool: null, stay: 60 }];
      }
      // The places at school are given out by `school.ts`.
      case 'school':
      case 'play': return [];
      case 'coffee':
      case 'supper': {
        const seat = seats?.get(a.one);
        const list = seat ? [seat] : outside;
        // The one who cooks stays by the stove for the coffee.
        return a.task === 'coffee' && a.who === 'mother' && !nth ? [...list, ...mine.filter((p) => p.inside && p.chore === 'reach').slice(0, 1)] : list;
      }
      case 'talk': {
        // The rail of the porch has one place for each; the others stay in the yard before it.
        if (nth) return [...outside, ...mine.filter((p) => p.chore === 'sit' && !p.inside).map((p) => ({ ...beside(p, nth), chore: 'rest' as const }))];
        return [...during('talk'), ...mine.filter((p) => p.chore === 'sit' && !p.inside)];
      }
      case 'sleep': {
        const bed = beds?.get(a.one);
        if (bed) return [bed];
        const rocker = nth ? undefined : mine.find((p) => p.inside && p.chore === 'sit' && !p.when && !p.table);
        if (rocker && a.who === 'grandmother') return [rocker];
        return house && door ? [{ who: a.who, chore: 'away', piece: house.id, access: door, at: onGround(poseOf(world, house.id), DOOR_X, 0), taste: 1, tool: null }] : [];
      }
      case 'mass':
      case 'folia':
      case 'feast': {
        const feast = feastAt(year, farm);
        // At a feast they go from one thing to the next.
        if (feast === 'sao-joao' || feast === 'quermesse') return during('feast').map((p) => {
          const at = behind({ ...p, stay: 14 }, p.when ? crew : 0);
          // Brothers and sisters fill the gaps between one family and the next.
          return nth && !at.inside ? { ...at, at: { ...at.at, x: at.at.x - Math.sin(at.at.turn) * 0.42, z: at.at.z - Math.cos(at.at.turn) * 0.42 } } : at;
        });
        const piece = a.at ? world.pieces[a.at] : undefined;
        const access = piece && wayIn(world, piece);
        if (!piece || !access || a.task !== 'mass') return during('talk');
        // In front of the chapel, side by side.
        const pose = poseOf(world, piece.id);
        const k = AT_MASS[a.who] + (nth % 2 ? 0.42 : nth ? -0.42 : 0);
        const local = toLocal(pose, access);
        // Families stand side by side, three to a row.
        const x = local.x + k + [0, 3.1, -3.1][crew % 3]!;
        const z = local.z + 0.7 + Math.abs(k) * 0.2 + Math.floor(crew / 3) * 1.25 + (nth ? 0.45 + 0.35 * Math.floor((nth - 1) / 2) : 0);
        return [{ who: a.who, chore: 'rest', piece: piece.id, access, at: onGround(pose, x, z, Math.PI), taste: 1, tool: null }];
      }
    }
  }
}

/** Everything that smokes: a stove in any room has its chimney. */
export function chimneys(world: World): { x: number; y: number; z: number; piece: PieceId }[] {
  return Object.values(world.pieces).flatMap((p) => {
    const pose = poseOf(world, p.id);
    const ground = height(pose.x, pose.z);
    if (p.type === 'bonfire') return [{ x: pose.x, y: ground + 1.2, z: pose.z, piece: p.id }];
    if (isFoodPiece(p.type)) return FOOD_PIECES[p.type].smoke.map(([x, y, z]) => ({ ...toWorld(pose, { x, z }), y: ground + y, piece: p.id }));
    if (isNewPiece(p.type)) return (partsOf(p.type).smoke ?? []).map(([x, y, z]) => ({ ...toWorld(pose, { x, z }), y: ground + y, piece: p.id }));
    if (isWorkshop(p.type)) return WORKSHOPS[p.type].smoke.map(([x, y, z]) => ({ ...toWorld(pose, { x: x - grownBy(p) / 2, z }), y: ground + y, piece: p.id }));
    if (!hasInside(p)) return [];
    const { width, depth } = sizeOf(p);
    const roof = roofOf(world, p);
    const at = p.type === 'house' ? houseRoofAt(depth) : p.type === 'room' ? roomRoofAt(width, roof.ridge - roof.top) : kitchenRoofAt;
    return homeOf(world, p.id).things.filter((t) => t.type === 'stove').map((t) => ({ ...toWorld(pose, t), y: ground + at(t.x, t.z) + CHIMNEY + 0.3, piece: p.id }));
  });
}

const WILD: readonly PlacedPiece['type'][] = ['mango-tree', 'orange-tree', 'banana'];

const GROUPS_ON_EARTH: readonly Piece['group'][] = ['yard', 'village'];

/** Bare ground: around what was built, and along the ways between the door and everything else. */
export function footprints(world: World, walk: WalkMap): { marks: Mark[]; paths: { line: Point[]; strength: number }[] } {
  const marks: Mark[] = [];
  const paths: { line: Point[]; strength: number }[] = [];
  const aprons: Partial<Record<PlacedPiece['type'], number>> = { house: 1.1, room: 0.8, porch: 0.9, 'outdoor-kitchen': 1, paiol: 1, coop: 1.5, well: 0.9, oven: 0.7, bench: 0.5, 'mango-tree': 1.9, 'big-tree': 1.6, spout: 0.9, shed: 1, pigsty: 0.9, bonfire: 1.6, chapel: 0.7, dovecote: 0.5, 'orange-tree': 0.7, privy: 0.6, smokehouse: 0.9, 'jerky-rack': 0.7, monjolo: 0.9, 'sweet-kitchen': 1, dairy: 0.9, 'coffee-yard': 0.8, carpentry: 1.1, pottery: 1.1, store: 1.2, smithy: 1.1, butchery: 1.1, tannery: 1, 'shoe-shop': 1.1, 'lean-to': 0.8, church: 1.6, 'village-chapel': 1.3, 'wayside-cross': 0.9, nativity: 0.6, 'food-stall': 1, 'sweet-stall': 1, 'drink-stall': 1, auction: 1.1, 'music-stage': 1.3, 'feast-bonfire': 1.6 };
  const pieces = Object.values(world.pieces);
  for (const piece of pieces) {
    if (piece.type === 'feast-mast') {
      const { x, z } = poseOf(world, piece.id);
      marks.push({ area: [{ x: x - 0.3, z: z - 0.3 }, { x: x + 0.3, z: z - 0.3 }, { x: x + 0.3, z: z + 0.3 }, { x: x - 0.3, z: z + 0.3 }], apron: 3.4 });
      continue;
    }
    // Grass keeps growing under these.
    if (['clothesline', 'cart', 'pasture', 'fence', 'flowers', 'bunting'].includes(piece.type)) continue;
    // Under a path there is no grass; under new fences, beds and trees it keeps growing.
    if ((isNewLine(piece.type) && !isPath(piece.type)) || (isNewPiece(piece.type) && !GROUPS_ON_EARTH.includes(partsOf(piece.type).group))) continue;
    marks.push({ area: footprintOf(world, piece.id), apron: aprons[piece.type] ?? (isNewPiece(piece.type) ? (partsOf(piece.type).kind === 'yard' ? 0.8 : 0.35) : 0), soil: piece.type === 'garden' || piece.type === 'field' });
  }
  for (const { trail } of clearingsOf(world)) paths.push({ line: trail.map(([x, z]) => ({ x, z })), strength: 0.75 });
  const gate = { x: PLACE.gate.x, z: PLACE.gate.z + 1.5 };
  const church = pieces.find((p) => p.type === 'church' || p.type === 'village-chapel');
  for (const [i, house] of pieces.filter((p) => p.type === 'house').entries()) {
    const door = wayIn(world, house);
    if (!door) continue;
    const go = (to: Point | null, strength: number): void => {
      const line = to && walk.path(door, to, true);
      if (line) paths.push({ line, strength });
    };
    go(gate, i ? 0.8 : 1);
    const far = (p: Point): number => Math.hypot(p.x - door.x, p.z - door.z);
    const ends = pieces
      .filter((p) => p !== house && ownerOf(world, p) === house.id)
      // Nobody wears a path to a tree in a clearing where no one lives yet.
      .filter((p) => !WILD.includes(p.type) || far(poseOf(world, p.id)) < 45)
      .flatMap((p) => { const to = wayIn(world, p); return to ? [to] : []; })
      .sort((a, b) => far(a) - far(b));
    for (const to of ends) go(to, 0.85);
    // Every family finds its way to the church.
    if (i && church) go(wayIn(world, church), 0.7);
  }
  return { marks, paths };
}
