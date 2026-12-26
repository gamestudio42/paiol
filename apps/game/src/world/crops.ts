import * as THREE from 'three';
import { fieldLook, isPaddy } from '@paiol/ano';
import type { Crop, Field } from '@paiol/ano';
import type { Point } from '@paiol/sim';
import { clamp, createRng, lerp } from '../core/random';
import { Builder } from './builder';
import { crossings } from './garden';
import { cornStalk } from './greenery';
import { Plant } from './plants';
import { waterMaterial } from './stream';
import { outlineDistance } from './wear';
import { plantMaterial } from './wind';

const ROW = 0.9;
const leaves = plantMaterial(0.07);
const soil = new THREE.MeshLambertMaterial({ vertexColors: true });
const paddy = waterMaterial('#a8c9ac', '#6fa39a');
/** How high the water of a paddy stands, and the low bank of earth that holds it. */
const FLOOD = 0.13;

/** Metres between plants, how far to the sides of the row they stand, and which rows are planted. */
const SOWN: Record<Crop, { gap: number; sides: readonly number[]; every?: number }> = {
  corn: { gap: 0.52, sides: [0] },
  beans: { gap: 0.44, sides: [-0.2, 0.2] },
  peanut: { gap: 0.42, sides: [-0.2, 0.2] },
  cane: { gap: 1, sides: [0] },
  pumpkin: { gap: 2, sides: [0], every: 2 },
  cassava: { gap: 0.92, sides: [0] },
  rice: { gap: 0.4, sides: [-0.2, 0.2] },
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

/** A clump of thin blades, with heads of grain that bend over. */
function ricePlant(): THREE.BufferGeometry {
  const plant = new Plant(49);
  const up = new THREE.Vector3();
  const sway = (y: number): number => Math.max(0, y / 1.1) ** 2;
  /** A strip that leaves the ground at `a` and bows outwards, from `from` to `to` of its length. */
  const strip = (a: number, long: number, bow: number, half: number, colors: readonly string[], from = 0, to = 1, pieces = 3): void => {
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const at = (t: number, side: number): THREE.Vector3 => {
      const out = 0.03 + bow * t * t;
      const w = half * Math.sin(Math.PI * Math.min(1, 0.2 + ((t - from) / (to - from)) * 0.8)) * side;
      return new THREE.Vector3(c * out - s * w, long * (t - bow * 0.62 * t ** 4), s * out + c * w);
    };
    up.set(c * 0.5, 0.85, s * 0.5).normalize();
    for (let k = 0; k < pieces; k++) {
      const [t0, t1] = [from + ((to - from) * k) / pieces, from + ((to - from) * (k + 1)) / pieces];
      const color = colors[k % colors.length]!;
      const light = 0.78 + 0.3 * t1;
      plant.triangle(at(t0, -1), at(t0, 1), at(t1, 1), up.clone(), color, light, 1, sway);
      if (k < pieces - 1) plant.triangle(at(t0, -1), at(t1, 1), at(t1, -1), up.clone(), color, light * 0.94, 1, sway);
    }
  };
  for (let i = 0; i < 13; i++) strip(i * 2.4, 0.62 + (i % 4) * 0.09, 0.2 + (i % 3) * 0.09, 0.02, i % 2 ? ['#6fa63c', '#7fb648', '#8cc152'] : ['#649a36', '#74aa40', '#82b84a']);
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05 + 0.4;
    const long = 0.92 + (i % 3) * 0.07;
    strip(a, long, 0.3, 0.008, ['#8fae4a'], 0, 0.72, 2);
    // Two strips across each other, so the head has a body from every side.
    for (const turn of [0, 0.05]) strip(a + turn, long, 0.3 + turn, 0.04, ['#b7bd55', '#c6c862', '#aeb44e'], 0.68, 1.12, 4);
  }
  return plant.geometry();
}

/** A low spread of round leaves with yellow flowers in the middle. */
function peanutPlant(): THREE.BufferGeometry {
  const low = [[0, 0.1, 0, 0.2, 0.7], [0.14, 0.07, 0.07, 0.13, 0.7], [-0.12, 0.08, -0.08, 0.13, 0.7], [0.02, 0.07, -0.16, 0.12, 0.7]] as const;
  return new Plant(44).core(low, 0, '#4a7a34', 0.85, 0.6, 0.8).leaves(low, 250, 0.1, ['#76a840', '#86b94c', '#669a3a'], 0, 0.3)
    .fruit([[0.1, 0.23, 0.05], [-0.08, 0.24, -0.04], [0.02, 0.22, 0.13], [-0.14, 0.18, 0.08]], 0.03, ['#f4c22f', '#f7d24e'], 0.8).geometry();
}

/** A clump of tall purple stalks, each with its pale knots and a head of long leaves. */
function canePlant(): THREE.BufferGeometry {
  const plant = new Plant(45);
  const purple = ['#8a3a66', '#9c4a74', '#74305a'];
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4;
    const [x, z] = [Math.cos(a) * 0.16, Math.sin(a) * 0.16];
    const h = 2.05 + ((i * 5) % 4) * 0.14;
    const at = (t: number): [number, number, number] => [x * (1 + t * 0.9), h * t, z * (1 + t * 0.9)];
    for (let k = 0; k < 6; k++) {
      plant.limb(k ? at(k / 6) : [x, -0.1, z], at((k + 0.88) / 6), 0.052, 0.05, 5, purple[(i + k) % 3]!, 4);
      plant.limb(at((k + 0.88) / 6), at((k + 1) / 6), 0.058, 0.056, 5, '#d9b3a6', 4);
    }
    const [tx, , tz] = at(1);
    plant.fronds(4, h, 0.72, 0.045, 0.95, 0.85, ['#8fb84a', '#7ba83f', '#a3c65a'], tx, tz);
  }
  return plant.geometry();
}

/** One broad leaf of five lobes held up by its stem, as pumpkins have. */
function broadLeaf(plant: Plant, x: number, y: number, z: number, heading: number, r: number, color: string): void {
  plant.limb([x, 0.02, z], [x, y, z], 0.014, 0.012, 3, '#8fae5a', 2);
  const heart = new THREE.Vector3(x, y - r * 0.08, z);
  const rim = Array.from({ length: 11 }, (_, i) => {
    const a = heading + (i / 10 - 0.5) * 5.6;
    const long = r * (i % 2 ? 0.82 : 1.04) * (1 - Math.abs(i / 10 - 0.5) * 0.3);
    return new THREE.Vector3(x + Math.cos(a) * long, y + (i % 2 ? 0.05 : -0.05) * r, z + Math.sin(a) * long);
  });
  for (let i = 0; i < 10; i++) {
    const a = heading + ((i + 0.5) / 10 - 0.5) * 5.6;
    plant.triangle(heart, rim[i + 1]!, rim[i]!, new THREE.Vector3(Math.cos(a) * 0.35, 1, Math.sin(a) * 0.35).normalize(), color, i % 2 ? 0.92 : 1.06, 1, () => 0.35);
  }
}

/** Where the runners of a pumpkin plant go over the ground, from the root to `t` = 1. */
const RUNNERS = [0.35, 1.75, 3.2, 4.65, 5.6] as const;
const runner = (i: number, t: number): [number, number] => {
  const a = RUNNERS[i]! + Math.sin(t * 4 + i) * 0.32;
  const r = t * (1.15 + (i % 3) * 0.16);
  return [Math.cos(a) * r, Math.sin(a) * r];
};

function pumpkinVine(): THREE.BufferGeometry {
  const plant = new Plant(46);
  const greens = ['#5c9b3a', '#6dab43', '#4f8a34', '#78b34e'];
  RUNNERS.forEach((_, i) => {
    for (let k = 0; k < 7; k++) {
      const [x0, z0] = runner(i, k / 7);
      const [x1, z1] = runner(i, (k + 1) / 7);
      plant.limb([x0, 0.04, z0], [x1, 0.04, z1], 0.022, 0.02, 4, '#8fae5a', 2);
      const side = k % 2 ? 1 : -1;
      const heading = Math.atan2(z1 - z0, x1 - x0) + side * 1.2;
      broadLeaf(plant, x1 + Math.cos(heading) * 0.14, 0.2 + ((k * 3 + i) % 4) * 0.045, z1 + Math.sin(heading) * 0.14, heading, 0.225 - k * 0.01, greens[(i + k) % 4]!);
      if (k % 3 === 1) plant.fronds(5, 0.17, 0.12, 0.05, 0.16, 0.04, ['#f7b92c', '#f9c94a'], x1 - Math.cos(heading) * 0.1, z1 - Math.sin(heading) * 0.1);
    }
  });
  return plant.geometry();
}

/** A ribbed `moranga`, a long-necked `menina` and a green striped one, resting on the ground. */
function pumpkins(): THREE.BufferGeometry {
  const plant = new Plant(48);
  const ribbed = (x: number, z: number, r: number, colors: readonly string[]): void => {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      plant.core([[x + Math.cos(a) * r * 0.5, r * 0.62, z + Math.sin(a) * r * 0.5, r * 0.6, 1.05]], 1, colors[i % colors.length]!, 1, 9, 1);
    }
    plant.limb([x, r * 1.1, z], [x + r * 0.15, r * 1.55, z], r * 0.13, r * 0.09, 5, '#8a9a4a', 9);
  };
  const [ax, az] = runner(0, 0.62);
  ribbed(ax, az, 0.34, ['#e8842a', '#dd7526']);
  const [bx, bz] = runner(2, 0.72);
  ribbed(bx, bz, 0.28, ['#6f8f4a', '#c9b45a']);
  // The neck lies on the ground and the belly ends it.
  const [cx, cz] = runner(3, 0.6);
  plant.core([[cx, 0.25, cz, 0.28, 0.95]], 1, '#e0a45a', 1, 9, 1).limb([cx, 0.24, cz], [cx + 0.55, 0.2, cz + 0.2], 0.17, 0.13, 8, '#d99a4e', 9);
  plant.core([[cx + 0.55, 0.2, cz + 0.2, 0.137, 1]], 0, '#c9944c', 1, 9, 1);
  return plant.geometry();
}

const weed = (): THREE.BufferGeometry => new Plant(47).fronds(6, 0, 0.26, 0.03, 0.42, 0.2, ['#8fb24a', '#7ca03f', '#a5bd58']).fruit([[0.06, 0.34, 0.03]], 0.028, ['#f2d24a'], 1).geometry();

type Shape = Crop | 'pumpkins' | 'weed' | 'mound';
const made = new Map<Shape, THREE.BufferGeometry>();
function shape(name: Shape): THREE.BufferGeometry {
  let g = made.get(name);
  if (!g) {
    if (name === 'mound') {
      const b = new Builder(createRng(3));
      b.add(new THREE.CylinderGeometry(0.3, 0.3, 1, 7).rotateZ(Math.PI / 2).scale(1, 0.55, 1), '#ffffff', 0.03);
      g = b.geometry();
    } else g = { corn: cornStalk, beans: beanPlant, peanut: peanutPlant, cane: canePlant, pumpkin: pumpkinVine, pumpkins, cassava: cassavaPlant, rice: ricePlant, weed }[name]();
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
  /** From the first small fruit to ripe, 0 to 1. */
  fruit: number;
  gold: number;
  richness: number;
  dug: number;
  /** Planted from the first row up to here. */
  sown: number;
  /** Already picked from the first row up to here. */
  picked: number;
  weeds: number;
  /** Water standing between the rows, 0 to 1. */
  flood: number;
}

/** What a field of the rules should look like. A resting field grows wild on purpose. */
export function growingOf(field: Field): Growing {
  const { height, gold, richness, dug, standing, weeds } = fieldLook(field);
  const picking = field.stage === 'harvest' || field.stage === 'waiting';
  const resting = field.stage === 'idle' && field.plan[field.turn] === 'rest';
  return { crop: field.crop, height, fruit: field.crop ? clamp((field.growth - 0.55) / 0.45, 0, 1) : 0, gold, richness, dug, sown: picking ? field.sown : standing, picked: picking ? field.sown - standing : 0, weeds: resting ? 0.9 : weeds,
    // It drains as the grain turns gold, for the reapers to get in.
    flood: isPaddy(field) && field.crop && !picking ? clamp(1.1 - gold * 2, 0, 1) : 0 };
}

const NOTHING: Growing = { crop: null, height: 0, fruit: 0, gold: 0, richness: 1, dug: 0, sown: 0, picked: 0, weeds: 0, flood: 0 };
const SLOW = ['height', 'fruit', 'gold', 'richness', 'dug', 'sown', 'picked', 'weeds', 'flood'] as const;

/** The plants and furrows of one field, growing and being picked row by row. */
export class FieldView {
  readonly group = new THREE.Group();
  private readonly mounds: THREE.InstancedMesh;
  private readonly weeds: THREE.InstancedMesh;
  private readonly rows: Row[];
  private readonly wild: Spot[] = [];
  private spots: Spot[] = [];
  private plants: THREE.InstancedMesh | null = null;
  /** What lies on the ground beside the plants: only pumpkins have it. */
  private lying: THREE.InstancedMesh | null = null;
  /** Made when first needed: only fields by the stream have it. */
  private water: THREE.Group | null = null;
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
    for (const mesh of [this.plants, this.lying]) {
      mesh?.removeFromParent();
      mesh?.dispose();
    }
    this.plants = this.lying = null;
    this.spots = [];
    if (!crop) return;
    const R = createRng(31);
    const { gap, sides, every = 1 } = SOWN[crop];
    for (const [k, { z, from, to }] of this.rows.entries()) {
      if (k % every) continue;
      for (let x = from + 0.1; x < to; x += gap) {
        for (const side of sides) this.spots.push({ x: x + (R() - 0.5) * 0.14, z: z + side + (R() - 0.5) * 0.1, turn: R() * 6.28, size: 0.84 + R() * 0.32, tone: 0.88 + R() * 0.24 });
      }
    }
    this.plants = this.mesh(shape(crop), leaves, this.spots.length);
    if (crop === 'pumpkin') this.lying = this.mesh(shape('pumpkins'), leaves, this.spots.length);
  }

  /** Still water in the whole field, with a bank of earth around it. */
  private flood(): THREE.Group {
    const { outline } = this;
    const sheet = new THREE.ShapeGeometry(new THREE.Shape(outline.map(({ x, z }) => new THREE.Vector2(x, -z)))).rotateX(-Math.PI / 2);
    const at = sheet.getAttribute('position');
    // Slow lights, all along: it hardly runs.
    sheet.setAttribute('flow', new THREE.Float32BufferAttribute(Array.from({ length: at.count }, (_, i) => [at.getX(i) * 0.025, at.getZ(i) * 0.7]).flat(), 2));
    const water = new THREE.Mesh(sheet, paddy);
    water.receiveShadow = true;
    const b = new Builder(createRng(29));
    outline.forEach((p, i) => { const q = outline[(i + 1) % outline.length]!; b.beam([p.x, FLOOD - 0.09, p.z], [q.x, FLOOD - 0.09, q.z], 0.17, '#8a5c3c', 6); });
    const group = new THREE.Group();
    group.add(water, b.mesh());
    this.group.add(group);
    return group;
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
    const { shown, rows, spots, plants, lying } = this;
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
    if (shown.flood > 0.02) this.water ??= this.flood();
    if (this.water) {
      this.water.visible = shown.flood > 0.02;
      this.water.position.y = (shown.flood - 1) * FLOOD;
      this.water.children[0]!.position.y = FLOOD;
    }

    if (plants) {
      const size = 0.1 + 0.9 * shown.height;
      const wide = 0.3 + 0.7 * Math.sqrt(shown.height);
      spots.forEach((s, i) => {
        const at = (i + 0.5) / spots.length;
        const here = at < shown.sown;
        const stub = here && at < shown.picked;
        // Picked corn and cut rice leave their stubble; the rest comes out whole.
        const [w, h] = !here ? [0, 0] : stub ? (this.goal.crop === 'corn' ? [0.35, 0.1] : this.goal.crop === 'rice' ? [0.42, 0.14] : this.goal.crop === 'cane' ? [0.6, 0.06] : [0, 0]) : [wide, size];
        put(plants, i, s, 0.12, w * s.size, h * s.size);
        if (lying) put(lying, i, s, 0.1, here && !stub ? shown.fruit * s.size : 0, here && !stub ? shown.fruit * s.size : 0);
        const gold = stub ? 1 : clamp(shown.gold * 1.25 - (s.tone - 0.88), 0, 1) * (lying ? 0.35 : 1);
        C.setRGB(lerp(lerp(1.3, 1, shown.richness), 2.05, gold), lerp(1, 0.9, gold), lerp(lerp(0.75, 1, shown.richness), 1.5, gold)).multiplyScalar(s.tone);
        plants.setColorAt(i, C);
      });
      done(plants, shown.sown > 0.001);
      if (lying) done(lying, shown.sown > 0.001 && shown.fruit > 0.01);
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
    this.lying?.dispose();
    this.water?.traverse((part) => { if (part instanceof THREE.Mesh) part.geometry.dispose(); });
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
