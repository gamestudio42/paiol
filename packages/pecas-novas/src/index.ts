import * as THREE from 'three';
import { ART, STUDIO } from './atelier';
import { GATES, NEW_LINES } from './fences';
import type { LinePiece, Point } from './fences';
import { FURNITURE } from './furniture';
import { GARDEN } from './garden';
import { ORCHARD } from './orchard';
import { SCHOOL_YARD } from './school-yard';
import { SIMPLE } from './simple';
import type { Furnishing, Kit, Look, Move, Part, Piece, Season } from './types';
import { VILLAGE } from './village';
import { YARD } from './yard';

export type { Brush, Furnishing, Group, Kit, Look, Piece, Season, Source, Spot, Sprout } from './types';

export const NEW_PIECES = { ...ORCHARD, ...GARDEN, ...YARD, ...GATES, ...VILLAGE, ...SCHOOL_YARD, ...ART } as const satisfies Record<string, Piece>;
export { NEW_LINES };
export { PLAY } from './school-yard';
export type { LinePiece, Point } from './fences';
export type NewPieceType = keyof typeof NEW_PIECES;
export const isNewPiece = (type: string): type is NewPieceType => Object.hasOwn(NEW_PIECES, type);
const pieceOf = (type: NewPieceType): Piece => NEW_PIECES[type];

/** How a plant looks in a month, 1 to 12. What does not change is always `leaves`. */
export function seasonOf(type: NewPieceType, month: number): Season {
  const year = pieceOf(type).year;
  if (!year) return 'leaves';
  if (year.bears.includes(month)) return 'fruit';
  if (year.flowers.includes(month)) return 'flowers';
  return year.bare?.includes(month) ? 'bare' : 'leaves';
}

/** Shapes that differ only by chance: few, so that few are ever built. */
const SHAPES = 3;
function settle(type: NewPieceType, look: Partial<Look>): Look {
  const { styles, group } = pieceOf(type);
  const seed = Math.abs(Math.trunc(look.seed ?? 0));
  const grows = group === 'orchard' || group === 'garden';
  return { season: look.season ?? 'leaves', style: styles ? (((look.style ?? 0) % styles.length) + styles.length) % styles.length : 0, seed: grows ? seed % SHAPES : 0 };
}

/** Equal keys look the same. */
export function newPieceKey(type: NewPieceType, look: Partial<Look> = {}): string {
  const { season, style, seed } = settle(type, look);
  return `${type} ${season} ${style} ${seed}`;
}

const MOVING = 'new:';

/** Builds a piece around its own origin, on the ground, front at +z. Every object is a mesh. */
export function buildNewPiece(type: NewPieceType, kit: Kit, look: Partial<Look> = {}): THREE.Mesh[] {
  const settled = settle(type, look);
  return assemble(pieceOf(type).parts(settled), kit, settled.seed);
}

function assemble(parts: readonly Part[], kit: Kit, seed: number): THREE.Mesh[] {
  return parts.map((part, i) => {
    const mesh = part.grow ? grown(kit, part.grow, 300 + seed * 7 + i) : drawn(kit, part.draw!, 900 + i, part.as, part.top);
    if (part.pivot) mesh.position.set(...part.pivot);
    if (part.move) mesh.name = MOVING + part.move;
    return mesh;
  });
}

export type NewLineType = keyof typeof NEW_LINES;
const lineOf = (type: NewLineType): LinePiece => NEW_LINES[type];

/** Builds a fence or a path along the middle line of what was drawn. */
export function buildNewLine(type: NewLineType, kit: Kit, line: readonly Point[], style = 0): THREE.Mesh[] {
  return assemble(lineOf(type).parts(line, style % (lineOf(type).styles?.length ?? 1)), kit, 0);
}

export const NEW_THINGS = { ...FURNITURE, ...SIMPLE, ...STUDIO } as const satisfies Record<string, Furnishing>;
export type NewThingType = keyof typeof NEW_THINGS;
export const isNewThing = (type: string): type is NewThingType => Object.hasOwn(NEW_THINGS, type);

/** One piece of furniture, standing on its own floor with the back to -z. */
export function buildNewThing(type: NewThingType, kit: Kit, style = 0): THREE.Mesh[] {
  const thing: Furnishing = NEW_THINGS[type];
  return [drawn(kit, (b) => thing.draw(b, style % (thing.styles?.length ?? 1)), 1300)];
}

function grown(kit: Kit, grow: NonNullable<Part['grow']>, seed: number): THREE.Mesh {
  const plant = kit.sprout(seed);
  grow(plant);
  const mesh = new THREE.Mesh(plant.geometry(), kit.leaves);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

function drawn(kit: Kit, draw: (b: ReturnType<Kit['brush']>) => void, seed: number, as?: 'hanging' | 'flame', top = 0): THREE.Mesh {
  const b = kit.brush(seed);
  draw(b);
  const geometry = b.geometry();
  if (as) {
    const p = geometry.getAttribute('position');
    let lowest = Infinity;
    for (let k = 0; k < p.count; k++) lowest = Math.min(lowest, p.getY(k));
    const sway = Array.from({ length: p.count }, (_, k) => (as === 'flame' ? p.getY(k) - lowest : Math.max(0, top - p.getY(k)) ** 1.5));
    geometry.setAttribute('sway', new THREE.Float32BufferAttribute(sway, 1));
    geometry.setAttribute('leaf', new THREE.Float32BufferAttribute(new Float32Array(p.count), 1));
    // Fire is as bright on every side.
    if (as === 'flame') geometry.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: p.count * 3 }, (_, k) => (k % 3 === 1 ? 1 : 0)), 3));
  }
  const mesh = new THREE.Mesh(geometry, as ? kit[as] : kit.paint);
  mesh.castShadow = mesh.receiveShadow = as !== 'flame';
  return mesh;
}

/** The angle of a swing and of a seesaw. `lively` is 0 in the breeze and 1 with children on them. */
export const swingAt = (t: number, lively = 0): number => Math.sin(t * 1.9) * (0.16 + lively * 0.28);
export const seesawAt = (t: number, lively = 0): number => Math.sin(t * 1.3) * (0.12 + lively * 0.1);

const MOVES: Readonly<Record<Move, (mesh: THREE.Object3D, t: number, lively: number) => void>> = {
  swing: (mesh, t, lively) => { mesh.rotation.x = swingAt(t, lively); },
  seesaw: (mesh, t, lively) => { mesh.rotation.z = seesawAt(t, lively); },
  wheel: (mesh, t) => { mesh.rotation.y = t * 0.5; },
  spin: (mesh, t) => { mesh.rotation.y = t * 3.2; },
  vane: (mesh, t) => { mesh.rotation.y = Math.sin(t * 0.37) * 0.7 + Math.sin(t * 0.91) * 0.25; },
};

/** Moves what moves under `root`: call it on every frame, with a different start for each piece. */
export function moveNewPiece(root: THREE.Object3D, time: number, lively = 0): void {
  for (const child of root.children) if (child.name.startsWith(MOVING)) MOVES[child.name.slice(MOVING.length) as Move](child, time, lively);
}
