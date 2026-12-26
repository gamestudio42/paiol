import * as THREE from 'three';
import { monthOf, PEPPERS } from '@paiol/ano';
import type { Year } from '@paiol/ano';
import { footprintOf } from '@paiol/sim';
import type { World } from '@paiol/sim';
import { createRng } from '../core/random';
import { pepperBush } from './garden-plants';
import { bare, height, LARGO, woodsEdge } from './land';
import { Plant } from './plants';
import { streamAway } from './stream';
import { outlineDistance } from './wear';
import { plantMaterial } from './wind';

const COUNT = 24;
/** Metres kept between two bushes, and between a bush and what the player builds. */
const APART = 7;
const ROOM = 0.6;

interface Bush { x: number; z: number; turn: number; size: number }

/** Wherever a bird dropped a seed: by the edge of the woods, never on the road. Always the same places. */
function bushes(): Bush[] {
  const R = createRng(604);
  const out: Bush[] = [];
  for (let tries = 0; out.length < COUNT && tries < 6000; tries++) {
    const [x, z] = [(R() - 0.5) * 92, R() * 160 - 40];
    const edge = woodsEdge(x, z);
    const inLargo = Math.abs(x - LARGO.x) < LARGO.width / 2 - 3 && Math.abs(z - LARGO.z) < LARGO.depth / 2 - 3;
    if (edge > -0.7 || edge < -8 || inLargo || bare(x, z) > 0 || out.some((b) => Math.hypot(b.x - x, b.z - z) < APART)) continue;
    out.push({ x, z, turn: R() * 6.28, size: 1.35 + R() * 0.5 });
  }
  // The ones that would stand in the stream never grew. The others keep their places.
  return out.filter((b) => streamAway(b.x, b.z) > 2.6);
}

/** Cumari: tiny round peppers, green, then orange, then red. */
function berries(): Plant {
  const points = (from: number, count: number): [number, number, number][] => Array.from({ length: count }, (_, i) => {
    const a = (i + from) * 2.4;
    const h = 0.32 + (((i + from) * 7) % 11) * 0.028;
    const r = 0.27 * Math.sqrt(Math.max(0.2, 1 - ((h - 0.45) / 0.26) ** 2));
    return [Math.cos(a) * r, h, Math.sin(a) * r];
  });
  return new Plant(81).fruit(points(0, 22), 0.026, ['#e8352a', '#f07a24'], 1).fruit(points(22, 8), 0.022, ['#f5a02c', '#8fae3a'], 1);
}

/** The cumari peppers that nobody planted. */
export class WildPeppers {
  readonly group = new THREE.Group();
  private readonly spots = bushes();
  private readonly plants: THREE.InstancedMesh;
  private readonly fruit: THREE.InstancedMesh;

  constructor() {
    const material = plantMaterial(0.08);
    const [plant, fruit] = pepperBush(80, ['#4f8f3a', '#5c9f42', '#447f33'], berries()).map(({ geometry }) => new THREE.InstancedMesh(geometry, material, this.spots.length));
    this.plants = plant!;
    this.fruit = fruit!;
    this.plants.castShadow = this.plants.receiveShadow = true;
    this.group.add(this.plants, this.fruit);
    this.stand(() => true);
  }

  private stand(free: (bush: Bush) => boolean): void {
    const m = new THREE.Matrix4();
    const [p, q, s, up] = [new THREE.Vector3(), new THREE.Quaternion(), new THREE.Vector3(), new THREE.Vector3(0, 1, 0)];
    this.spots.forEach((bush, i) => {
      m.compose(p.set(bush.x, height(bush.x, bush.z), bush.z), q.setFromAxisAngle(up, bush.turn), s.setScalar(free(bush) ? bush.size : 0));
      this.plants.setMatrixAt(i, m);
      this.fruit.setMatrixAt(i, m);
    });
    for (const mesh of [this.plants, this.fruit]) { mesh.instanceMatrix.needsUpdate = true; mesh.computeBoundingSphere(); }
  }

  /** Bushes give way to what is built over them, and come back when it goes. */
  settle(world: World): void {
    const taken = Object.keys(world.pieces).map((id) => footprintOf(world, id));
    this.stand(({ x, z }) => taken.every((outline) => outlineDistance(outline, x, z) > ROOM));
  }

  follow(year: Year): void {
    this.fruit.visible = PEPPERS.months.includes(monthOf(year.months));
  }

  /** The bush under a ray, for whoever asks what it is. */
  pick(ray: THREE.Raycaster): { top: THREE.Vector3; distance: number; bears: boolean } | null {
    const hit = ray.intersectObject(this.plants)[0];
    if (!hit || hit.instanceId === undefined) return null;
    const { x, z, size } = this.spots[hit.instanceId]!;
    return { top: new THREE.Vector3(x, height(x, z) + size * 0.68, z), distance: hit.distance, bears: this.fruit.visible };
  }
}
