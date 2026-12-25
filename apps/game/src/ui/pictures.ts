import * as THREE from 'three';
import { createWorld, PIECES } from '@paiol/sim';
import type { FloorType, PieceType, PlacedPiece, Spot, ThingType } from '@paiol/sim';
import { createRng } from '../core/random';
import { Builder } from '../world/builder';
import { furnish } from '../world/furniture';
import { layFloor } from '../world/interior';
import { lookOf, outlineOf } from '../world/looks';
import { buildField } from '../world/yard';
import { AT_ITS_BEST, isFeastPiece, isFoodPiece } from '../year/stores';

const WIDTH = 168;
const HEIGHT = 120;

/** The model of a piece as it stands alone. */
export function pieceModel(type: PieceType): THREE.Object3D[] {
  const world = createWorld({ width: 40, depth: 40 }, { x: 0, z: 0, rotation: 0 });
  const spot: Spot = PIECES[type].kind === 'attached' ? { on: 'wall', host: 'p1', socket: 'back', offset: 0 } : { on: 'ground', x: 0, z: 0, rotation: 0 };
  const piece: PlacedPiece = { id: 'p9', type, spot };
  if (type === 'field') return buildField(outlineOf(piece));
  return lookOf(world, piece, { x: 0, z: 0, rotation: 0 }, { ...AT_ITS_BEST, fill: isFoodPiece(type) || isFeastPiece(type) ? 1 : AT_ITS_BEST.fill }).build();
}

export const thingModel = (type: ThingType): THREE.Object3D[] => furnish(type);

export function floorModel(type: FloorType): THREE.Object3D[] {
  const b = new Builder(createRng(5));
  layFloor(b, type, { x0: -1.1, x1: 1.1, z0: -0.8, z1: 0.8 });
  return [b.mesh()];
}

/** Takes small portraits with the game's own renderer. Changes its size: the caller puts it back before the next frame. */
export function takePictures(renderer: THREE.WebGLRenderer, models: ReadonlyMap<string, () => THREE.Object3D[]>): Map<string, HTMLCanvasElement> {
  const scene = new THREE.Scene();
  const sun = new THREE.DirectionalLight('#ffe9cc', 2.9);
  sun.position.set(-3, 5, 4);
  scene.add(sun, new THREE.HemisphereLight('#e3ecff', '#cdb98f', 2.1));
  const camera = new THREE.PerspectiveCamera(22, WIDTH / HEIGHT, 0.5, 200);
  const pictures = new Map<string, HTMLCanvasElement>();
  const autoUpdate = renderer.shadowMap.autoUpdate;
  const clear = renderer.getClearColor(new THREE.Color());
  const alpha = renderer.getClearAlpha();
  renderer.setClearColor('#000000', 0);
  if (renderer.domElement.width !== WIDTH || renderer.domElement.height !== HEIGHT) {
    renderer.setPixelRatio(1);
    renderer.setSize(WIDTH, HEIGHT, false);
  }
  for (const [name, build] of models) {
    const model = new THREE.Group();
    model.add(...build());
    model.rotation.y = -0.6;
    scene.add(model);
    const ball = new THREE.Box3().setFromObject(model).getBoundingSphere(new THREE.Sphere());
    const away = (ball.radius / Math.sin(THREE.MathUtils.degToRad(11))) * 0.7;
    camera.position.set(0, Math.sin(0.5), Math.cos(0.5)).multiplyScalar(away).add(ball.center);
    camera.lookAt(ball.center);
    renderer.render(scene, camera);
    const picture = document.createElement('canvas');
    picture.width = WIDTH;
    picture.height = HEIGHT;
    picture.getContext('2d')!.drawImage(renderer.domElement, 0, 0);
    pictures.set(name, picture);
    model.removeFromParent();
    for (const part of model.children) (part as THREE.Mesh).geometry.dispose();
  }
  renderer.shadowMap.autoUpdate = autoUpdate;
  renderer.setClearColor(clear, alpha);
  return pictures;
}
