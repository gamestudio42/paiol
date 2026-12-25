import * as THREE from 'three';
import { motherChurch, villageChapel } from './churches';
import { auction, drinkStall, feastBonfire, feastMast, foodStall, musicStage, nativity, sweetStall, waysideCross } from './feast';
import { bunting, lantern } from './props';
import type { FeastPiece, FeastPieceType, Kit, Vec3 } from './types';

export { Cortege } from './cortege';
export type { CortegeKind, Stop } from './cortege';
export { builderSpots } from './churches';
export type { BuilderSpot } from './churches';
export { Figure } from '@paiol/gente-bichos';
export type { Brush, FeastPiece, FeastPieceType, Gesture, Kit, Point, Post, Role, Vec3 } from './types';

export const FEAST_PIECES: Readonly<Record<FeastPieceType, FeastPiece>> = {
  'village-chapel': villageChapel,
  church: motherChurch,
  'wayside-cross': waysideCross,
  nativity,
  'food-stall': foodStall,
  'sweet-stall': sweetStall,
  'drink-stall': drinkStall,
  auction,
  'music-stage': musicStage,
  'feast-mast': feastMast,
  'feast-bonfire': feastBonfire,
};

/** The feast grows in this many steps, so few shapes are ever built. */
const STEPS = 4;
const stepOf = (fill: number): number => Math.round(Math.min(1, Math.max(0, fill)) * STEPS);

/** Each part of the church shows half way and ready. */
const halvesOf = (raised: number): number => Math.floor(raised * 2) / 2;

/** Equal keys look the same. */
export const feastKey = (type: FeastPieceType, fill = 1, raised = 6): string => `${type} ${stepOf(fill)}${type === 'church' ? ` ${halvesOf(raised)}` : ''}`;

const MARK = 'feast:';

function swaying(geometry: THREE.BufferGeometry, sway: (x: number, y: number, z: number) => number): void {
  const p = geometry.getAttribute('position');
  geometry.setAttribute('sway', new THREE.Float32BufferAttribute(Array.from({ length: p.count }, (_, i) => sway(p.getX(i), p.getY(i), p.getZ(i))), 1));
  geometry.setAttribute('leaf', new THREE.Float32BufferAttribute(new Float32Array(p.count), 1));
}

/** Builds a piece around its own origin, on the ground, front at +z. Every object is a mesh. */
export function buildFeast(type: FeastPieceType, kit: Kit, fill = 1, raised = 6): THREE.Mesh[] {
  return FEAST_PIECES[type].parts(stepOf(fill) / STEPS, halvesOf(raised)).map((part, i) => {
    const b = kit.brush(900 + i);
    part.draw?.(b);
    const geometry = part.shape?.() ?? b.geometry();
    if (part.as === 'hanging') swaying(geometry, part.sway ?? (() => 0));
    if (part.as === 'flame') {
      const p = geometry.getAttribute('position');
      let lowest = Infinity;
      for (let k = 0; k < p.count; k++) lowest = Math.min(lowest, p.getY(k));
      swaying(geometry, (_x, y) => (y - lowest) * 0.6);
      // Fire is as bright on every side.
      geometry.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: p.count * 3 }, (_, k) => (k % 3 === 1 ? 1 : 0)), 3));
    }
    const mesh = new THREE.Mesh(geometry, (part.as && kit[part.as]) ?? kit.paint);
    mesh.castShadow = mesh.receiveShadow = part.as !== 'flame' && part.as !== 'glow';
    if (part.pivot) mesh.position.set(...part.pivot);
    if (part.night) {
      mesh.name = `${MARK}night`;
      mesh.visible = false;
    } else if (part.move) mesh.name = MARK + part.move;
    return mesh;
  });
}

/** How far a bell leans, 0..1 of the way, and the beat of each one in seconds. The clapper lands at every end of the swing. */
export const BELLS = { bell: 1.7, 'bell-late': 1.36 } as const;

export interface Mood {
  /** 0 is silent; 1, ringing for mass. Raise and lower it slowly. */
  ringing?: number;
  /** After dark the windows of the church are lit. */
  night?: boolean;
}

/** Moves what moves under `root`: call it on every frame. The parts are found by name, which survives `clone()`. */
export function moveFeast(root: THREE.Object3D, time: number, { ringing = 0, night = false }: Mood = {}): void {
  for (const child of root.children) {
    if (!child.name.startsWith(MARK)) continue;
    const what = child.name.slice(MARK.length);
    if (what === 'night') child.visible = night;
    else child.rotation.x = Math.sin((time / BELLS[what as keyof typeof BELLS]) * Math.PI) * 0.75 * ringing;
  }
}

/** Paper flags from post to post, house to house or tree to tree. Heights come with the points. */
export function buildBunting(points: readonly Vec3[], kit: Kit, lanterns = false): THREE.Mesh[] {
  const b = kit.brush(77);
  const lights = kit.brush(78);
  for (let i = 0; i + 1 < points.length; i++) {
    const [from, to] = [points[i]!, points[i + 1]!];
    const sag = Math.hypot(to[0] - from[0], to[2] - from[2]) * 0.07;
    bunting(b, from, to, sag, 0.36, 0.27);
    if (lanterns) lantern(lights, (from[0] + to[0]) / 2, (from[1] + to[1]) / 2 - sag, (from[2] + to[2]) / 2, i % 2 ? '#ff9d5c' : '#ffd27a');
  }
  const geometry = b.geometry();
  swaying(geometry, (x, _y, z) => Math.min(0.8, ...points.map((p) => Math.hypot(x - p[0], z - p[2]) * 0.5)));
  const line = new THREE.Mesh(geometry, kit.hanging);
  line.castShadow = true;
  return lanterns ? [line, new THREE.Mesh(lights.geometry(), kit.glow ?? kit.paint)] : [line];
}
