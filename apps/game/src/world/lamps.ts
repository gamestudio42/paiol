import * as THREE from 'three';
import { isNewPiece, NEW_PIECES } from '@paiol/pecas-novas';
import type { Piece } from '@paiol/pecas-novas';
import { poseOf, toWorld } from '@paiol/sim';
import type { World } from '@paiol/sim';
import { height } from './land';

const MOST = 64;
/** How far a lamp lights the ground around it. */
const REACH = 4.6;

/** A soft round light, brightest in the middle. */
function halo(): THREE.CanvasTexture {
  const canvas = Object.assign(document.createElement('canvas'), { width: 64, height: 64 });
  const pen = canvas.getContext('2d')!;
  const fade = pen.createRadialGradient(32, 32, 0, 32, 32, 32);
  for (const [at, light] of [[0, 1], [0.12, 0.7], [0.4, 0.22], [1, 0]] as const) fade.addColorStop(at, `rgba(255,255,255,${light})`);
  pen.fillStyle = fade;
  pen.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
}

/** The lamps of streets and yards. They only look lit: a real light for each would weigh on every frame. */
export class Lamps {
  readonly group = new THREE.Group();
  private readonly material = { color: '#ffb861', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0, fog: false, map: halo() };
  private readonly flames = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ ...this.material, size: 1.9 }));
  private readonly pools = new THREE.InstancedMesh(new THREE.PlaneGeometry(REACH * 2, REACH * 2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial(this.material), MOST);

  constructor() {
    // The flame is inside its glass: brought a little closer to the camera, the glow is not hidden by it.
    this.flames.material.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvec4 closer = mvPosition;\ncloser.z += 0.7;\ngl_Position = projectionMatrix * closer;');
    };
    this.flames.frustumCulled = this.pools.frustumCulled = false;
    this.flames.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MOST * 3), 3));
    this.group.add(this.flames, this.pools);
    this.group.visible = false;
  }

  settle(world: World): void {
    const at = Object.values(world.pieces).flatMap(({ id, type }) => {
      const { lights = [] }: Pick<Piece, 'lights'> = isNewPiece(type) ? NEW_PIECES[type] : {};
      const pose = lights.length ? poseOf(world, id) : null;
      return pose ? lights.map(([x, y, z]) => ({ ...toWorld(pose, { x, z }), y: height(pose.x, pose.z) + y })) : [];
    }).slice(0, MOST);
    const place = this.flames.geometry.getAttribute('position');
    const matrix = new THREE.Matrix4();
    at.forEach(({ x, y, z }, i) => {
      place.setXYZ(i, x, y, z);
      this.pools.setMatrixAt(i, matrix.makeTranslation(x, height(x, z) + 0.12, z));
    });
    place.needsUpdate = this.pools.instanceMatrix.needsUpdate = true;
    this.flames.geometry.setDrawRange(0, at.length);
    this.pools.count = at.length;
  }

  update(night: number): void {
    this.group.visible = night > 0.02 && this.pools.count > 0;
    this.flames.material.opacity = night;
    this.pools.material.opacity = night * 0.42;
  }
}
