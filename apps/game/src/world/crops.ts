import * as THREE from 'three';
import { fieldLook } from '@paiol/ano';
import type { Crop, Field } from '@paiol/ano';
import type { Point } from '@paiol/sim';
import { clamp, createRng, lerp } from '../core/random';
import { Builder } from './builder';
import { crossings } from './garden';
import { cornStalk } from './greenery';
import { Plant } from './plants';
import { outlineDistance } from './wear';
import { plantMaterial } from './wind';

const ROW = 0.9;
const leaves = plantMaterial(0.07);
const soil = new THREE.MeshLambertMaterial({ vertexColors: true });

/** Metres between plants, and how far to the sides of the row they stand. */
const SOWN: Record<Crop, { gap: number; sides: readonly number[] }> = {
  corn: { gap: 0.52, sides: [0] },
  beans: { gap: 0.44, sides: [-0.2, 0.2] },
  cassava: { gap: 0.92, sides: [0] },
};

function beanPlant(): THREE.BufferGeometry {
  const bush = [[0, 0.2, 0, 0.2, 0.9], [0.1, 0.14, 0.06, 0.14, 0.9], [-0.09, 0.15, -0.05, 0.14, 0.9]] as const;
  return new Plant(41).core(bush, 0, '#4f8436', 0.8, 0.8).leaves(bush, 230, 0.12, ['#6da643', '#5d963a', '#7eb64c'], 0, 0.4)
    .fruit([[0.17, 0.13, 0.08], [-0.15, 0.16, 0.1], [0.05, 0.12, -0.18], [-0.1, 0.12, -0.15]], 0.032, ['#dcc777', '#cdb566'], 0.8).geometry();
}

/** Thin knotted canes with open hands of leaves at the top. */
function cassavaPlant(): THREE.BufferGeometry {
  const plant = new Plant(43);
  for (const [x, z, h] of [[0.16, 0.05, 1.55], [-0.12, 0.13, 1.35], [-0.02, -0.17, 1.7]] as const) {
    plant.limb([x * 0.3, -0.1, z * 0.3], [x * 1.6, h * 0.8, z * 1.6], 0.032, 0.024, 4, '#a98562', 2.4);
    for (const [k, y] of [[0, 0.8], [1, 0.62]] as const) plant.fronds(6 - k, h * y, 0.46, 0.075, 0.34, 0.42, ['#5a9a3b', '#6cab45', '#4d8a35'], x * (1.6 - k * 0.3), z * (1.6 - k * 0.3));
  }
  return plant.geometry();
}

const weed = (): THREE.BufferGeometry => new Plant(47).fronds(6, 0, 0.26, 0.03, 0.42, 0.2, ['#8fb24a', '#7ca03f', '#a5bd58']).fruit([[0.06, 0.34, 0.03]], 0.028, ['#f2d24a'], 1).geometry();

const made = new Map<Crop | 'weed' | 'mound', THREE.BufferGeometry>();
function shape(name: Crop | 'weed' | 'mound'): THREE.BufferGeometry {
  let g = made.get(name);
  if (!g) {
    if (name === 'mound') {
      const b = new Builder(createRng(3));
      b.add(new THREE.CylinderGeometry(0.3, 0.3, 1, 7).rotateZ(Math.PI / 2).scale(1, 0.55, 1), '#ffffff', 0.03);
      g = b.geometry();
    } else g = { corn: cornStalk, beans: beanPlant, cassava: cassavaPlant, weed }[name]();
    made.set(name, g);
  }
  return g;
}

interface Row { z: number; from: number; to: number }
/** The furrows inside an outline, in the order they are worked. */
export function rowsOf(outline: readonly Point[]): Row[] {
  const zs = outline.map((p) => p.z);
  const rows: Row[] = [];
  for (let z = Math.min(...zs) + 0.5; z < Math.max(...zs) - 0.3; z += ROW) {
    for (const [from, to] of crossings(outline, z)) if (to - from > 0.9) rows.push({ z, from: from + 0.25, to: to - 0.25 });
  }
  return rows;
}

/** Bare strips of land waiting for the hoe: what a field shows before any work. */
export function buildPlot(outline: readonly Point[]): THREE.Object3D[] {
  const b = new Builder(createRng(19));
  for (const { z, from, to } of rowsOf(outline)) b.box(to - from, 0.07, 0.62, '#a8714a', (from + to) / 2, 0.02, z, 0.05);
  return [b.mesh()];
}

interface Spot { x: number; z: number; turn: number; size: number; tone: number }

export interface Growing {
  crop: Crop | null;
  height: number;
  gold: number;
  richness: number;
  dug: number;
  /** Planted from the first row up to here. */
  sown: number;
  /** Already picked from the first row up to here. */
  picked: number;
  weeds: number;
}

/** What a field of the rules should look like. A resting field grows wild on purpose. */
export function growingOf(field: Field): Growing {
  const { height, gold, richness, dug, standing, weeds } = fieldLook(field);
  const picking = field.stage === 'harvest' || field.stage === 'waiting';
  const resting = field.stage === 'idle' && field.plan[field.turn] === 'rest';
  return { crop: field.crop, height, gold, richness, dug, sown: picking ? field.sown : standing, picked: picking ? field.sown - standing : 0, weeds: resting ? 0.9 : weeds };
}

const NOTHING: Growing = { crop: null, height: 0, gold: 0, richness: 1, dug: 0, sown: 0, picked: 0, weeds: 0 };
const SLOW = ['height', 'gold', 'richness', 'dug', 'sown', 'picked', 'weeds'] as const;

/** The plants and furrows of one field, growing and being picked row by row. */
export class FieldView {
  readonly group = new THREE.Group();
  private readonly mounds: THREE.InstancedMesh;
  private readonly weeds: THREE.InstancedMesh;
  private readonly rows: Row[];
  private readonly wild: Spot[] = [];
  private spots: Spot[] = [];
  private plants: THREE.InstancedMesh | null = null;
  private goal: Growing = NOTHING;
  private shown: Growing = { ...NOTHING };
  private drawn: Growing | null = null;

  constructor(readonly outline: readonly Point[], private readonly ground: (x: number, z: number) => number = () => 0) {
    this.rows = rowsOf(outline);
    const R = createRng(53);
    const xs = outline.map((p) => p.x);
    const zs = outline.map((p) => p.z);
    const [x0, z0] = [Math.min(...xs), Math.min(...zs)];
    for (let x = x0; x < Math.max(...xs); x += 0.62) {
      for (let z = z0; z < Math.max(...zs); z += 0.62) {
        const p = { x: x + R() * 0.6, z: z + R() * 0.6 };
        if (outlineDistance(outline, p.x, p.z) < -0.2) this.wild.push({ ...p, turn: R() * 6.28, size: 0.7 + R() * 0.7, tone: 0.9 + R() * 0.2 });
      }
    }
    this.mounds = this.mesh(shape('mound'), soil, this.rows.length);
    this.weeds = this.mesh(shape('weed'), leaves, this.wild.length);
    this.weeds.castShadow = false;
  }

  private mesh(geometry: THREE.BufferGeometry, material: THREE.Material, count: number): THREE.InstancedMesh {
    const mesh = new THREE.InstancedMesh(geometry, material, Math.max(1, count));
    mesh.count = count;
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    mesh.visible = false;
    for (let i = 0; i < count; i++) mesh.setColorAt(i, WHITE);
    this.group.add(mesh);
    return mesh;
  }

  private plant(crop: Crop | null): void {
    this.plants?.removeFromParent();
    this.plants?.dispose();
    this.plants = null;
    this.spots = [];
    if (!crop) return;
    const R = createRng(31);
    const { gap, sides } = SOWN[crop];
    for (const { z, from, to } of this.rows) {
      for (let x = from + 0.1; x < to; x += gap) {
        for (const side of sides) this.spots.push({ x: x + (R() - 0.5) * 0.14, z: z + side + (R() - 0.5) * 0.1, turn: R() * 6.28, size: 0.84 + R() * 0.32, tone: 0.88 + R() * 0.24 });
      }
    }
    this.plants = this.mesh(shape(crop), leaves, this.spots.length);
  }

  aim(goal: Growing, atOnce = false): void {
    if (goal.crop !== this.goal.crop || atOnce) {
      if (goal.crop !== this.goal.crop) this.plant(goal.crop);
      // Another crop starts from what it is, with no plants sliding from one size to the other.
      this.shown = { ...goal };
      this.drawn = null;
    }
    this.goal = goal;
  }

  update(dt: number): void {
    const { goal, shown, drawn } = this;
    const ease = 1 - Math.exp(-dt * 1.4);
    for (const key of SLOW) shown[key] += (goal[key] - shown[key]) * ease;
    if (drawn && SLOW.every((key) => Math.abs(shown[key] - drawn[key]) < 0.004)) return;
    this.drawn = { ...shown };
    this.draw();
  }

  private draw(): void {
    const { shown, rows, spots, plants } = this;
    const put = (mesh: THREE.InstancedMesh, i: number, s: { x: number; z: number; turn: number }, lift: number, wide: number, high: number, along = wide): void => {
      M.compose(P.set(s.x, this.ground(s.x, s.z) + lift, s.z), Q.setFromAxisAngle(UP, s.turn), S.set(along, high, wide));
      mesh.setMatrixAt(i, M);
    };
    const done = (mesh: THREE.InstancedMesh, visible: boolean): void => {
      mesh.visible = visible;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor!.needsUpdate = true;
    };

    C.set(POOR).lerp(TINT.set(RICH), shown.richness);
    rows.forEach((row, i) => {
      const up = clamp(shown.dug * rows.length - i, 0, 1);
      // Never quite flat: a height of zero has no normals and draws black. Untouched rows stay under the ground.
      put(this.mounds, i, { x: (row.from + row.to) / 2, z: row.z, turn: 0 }, up > 0 ? 0.02 : -0.4, 1, Math.max(up, 0.04), row.to - row.from);
      this.mounds.setColorAt(i, C);
    });
    done(this.mounds, shown.dug > 0.01);

    if (plants) {
      const size = 0.1 + 0.9 * shown.height;
      const wide = 0.3 + 0.7 * Math.sqrt(shown.height);
      spots.forEach((s, i) => {
        const at = (i + 0.5) / spots.length;
        const here = at < shown.sown;
        const stub = here && at < shown.picked;
        // Picked corn leaves its stubble; the rest comes out whole.
        const [w, h] = !here ? [0, 0] : stub ? (this.goal.crop === 'corn' ? [0.35, 0.1] : [0, 0]) : [wide, size];
        put(plants, i, s, 0.12, w * s.size, h * s.size);
        const gold = stub ? 1 : clamp(shown.gold * 1.25 - (s.tone - 0.88), 0, 1);
        C.setRGB(lerp(lerp(1.3, 1, shown.richness), 2.05, gold), lerp(1, 0.9, gold), lerp(lerp(0.75, 1, shown.richness), 1.5, gold)).multiplyScalar(s.tone);
        plants.setColorAt(i, C);
      });
      done(plants, shown.sown > 0.001);
    }

    this.wild.forEach((s, i) => {
      // They come up one here, one there.
      const up = clamp(shown.weeds * 1.8 - ((i * 0.618) % 1), 0, 1);
      put(this.weeds, i, s, 0.04, up * s.size, up * s.size);
      C.setScalar(s.tone);
      this.weeds.setColorAt(i, C);
    });
    done(this.weeds, shown.weeds > 0.02);
  }

  dispose(): void {
    this.group.removeFromParent();
    this.plants?.dispose();
    this.mounds.dispose();
    this.weeds.dispose();
  }
}

const M = new THREE.Matrix4();
const P = new THREE.Vector3();
const Q = new THREE.Quaternion();
const S = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);
const C = new THREE.Color();
const TINT = new THREE.Color();
const WHITE = new THREE.Color('#ffffff');
const POOR = '#a9754d';
const RICH = '#74452c';
