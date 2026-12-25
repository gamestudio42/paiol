import * as THREE from 'three';
import { coffeeYard } from './coffee-yard';
import { dairy } from './dairy';
import { jerkyRack } from './jerky-rack';
import { AXLE, FALL, monjolo, SPOON } from './monjolo';
import { smokehouse } from './smokehouse';
import { sweetKitchen } from './sweet-kitchen';
import type { FoodPiece, FoodPieceType, Kit, Move } from './types';

export type { Brush, FoodPiece, FoodPieceType, Kit, WorkSpot } from './types';

export const FOOD_PIECES: Readonly<Record<FoodPieceType, FoodPiece>> = {
  smokehouse,
  'jerky-rack': jerkyRack,
  monjolo,
  'sweet-kitchen': sweetKitchen,
  dairy,
  'coffee-yard': coffeeYard,
};

/** Food appears in this many steps, so few shapes are ever built. */
const STEPS = 4;
const stepOf = (fill: number): number => Math.round(Math.min(1, Math.max(0, fill)) * STEPS);

/** Equal keys look the same. */
export const foodKey = (type: FoodPieceType, fill = 1): string => `${type} ${stepOf(fill)}`;

const MOVING = 'food:';

/** Builds a piece around its own origin, on the ground, front at +z. Every object is a mesh. */
export function buildFood(type: FoodPieceType, kit: Kit, fill = 1): THREE.Mesh[] {
  return FOOD_PIECES[type].parts(stepOf(fill) / STEPS).map((part, i) => {
    const b = kit.brush(700 + i);
    part.draw(b);
    const geometry = b.geometry();
    if (part.as) {
      const p = geometry.getAttribute('position');
      const top = part.top ?? 0;
      const lowest = part.as === 'flame' ? Math.min(...Array.from({ length: p.count }, (_, k) => p.getY(k))) : 0;
      const sway = Array.from({ length: p.count }, (_, k) => (part.as === 'flame' ? p.getY(k) - lowest : Math.max(0, top - p.getY(k)) ** 1.5));
      geometry.setAttribute('sway', new THREE.Float32BufferAttribute(sway, 1));
      geometry.setAttribute('leaf', new THREE.Float32BufferAttribute(new Float32Array(p.count), 1));
      // Fire is as bright on every side.
      if (part.as === 'flame') geometry.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: p.count * 3 }, (_, k) => (k % 3 === 1 ? 1 : 0)), 3));
    }
    const mesh = new THREE.Mesh(geometry, part.as ? kit[part.as] : kit.paint);
    mesh.castShadow = mesh.receiveShadow = part.as !== 'flame';
    if (part.pivot) mesh.position.set(...part.pivot);
    if (part.move) {
      mesh.name = MOVING + part.move;
      MOVES[part.move](mesh, 0);
    }
    return mesh;
  });
}

/** One blow of the monjolo, in seconds, and when in it the pestle lands. */
export const MONJOLO = { beat: 5.2, lands: 4.55 } as const;
const TIPS = 3.3;
const TIPPED = 3.95;
const EMPTY = 4.33;
const RAISED = 0.33;

function monjoloAngle(u: number): number {
  if (u < TIPS) return 0;
  if (u < TIPPED) return RAISED * ((u - TIPS) / (TIPPED - TIPS)) ** 2;
  if (u < EMPTY) return RAISED;
  if (u < MONJOLO.lands) return RAISED * (1 - ((u - EMPTY) / (MONJOLO.lands - EMPTY)) ** 2);
  const after = (u - MONJOLO.lands) / 0.22;
  return after < 1 ? Math.sin(after * Math.PI) * 0.03 : 0;
}

const MOVES: Readonly<Record<Move, (mesh: THREE.Object3D, t: number) => void>> = {
  monjolo: (mesh, t) => { mesh.rotation.z = monjoloAngle(t % MONJOLO.beat); },
  'monjolo-fall': (mesh, t) => { mesh.scale.y = 1 + ((AXLE.x - SPOON) * Math.sin(monjoloAngle(t % MONJOLO.beat))) / FALL; },
  'monjolo-spill': (mesh, t) => {
    const u = t % MONJOLO.beat;
    mesh.visible = u > TIPPED - 0.18 && u < EMPTY + 0.05;
  },
  stir: (mesh, t) => { mesh.rotation.y = t * 1.3; },
  'stir-back': (mesh, t) => { mesh.rotation.y = 2 - t * 1.05; },
  roast: (mesh, t) => { mesh.rotation.x = t * 2.4; },
};

/** Moves what moves under `root`: call it on every frame, with a different start for each piece. */
export function moveFood(root: THREE.Object3D, time: number): void {
  for (const child of root.children) if (child.name.startsWith(MOVING)) MOVES[child.name.slice(MOVING.length) as Move](child, Math.max(0, time));
}
