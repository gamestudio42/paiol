import * as THREE from 'three';
import { treeLook } from '@paiol/ano';
import { clamp, createRng, noise, smoothstep } from '../core/random';
import { ClearingView } from './clearing-view';
import { clearingEdge, CLEARINGS } from './clearings';
import type { Clearing } from './clearings';
import { BowingTrees } from './bowing';
import type { Sight } from './bowing';
import { bare, groundColor, height, LARGO, PLACE, tilled, WORLD, woodsEdge } from './land';
import { Plant } from './plants';
import type { Lobe } from './plants';
import { FieldView } from './crops';
import { plantMaterial } from './wind';
import type { Month } from '@paiol/ano';

const ROUND: Lobe[] = [[0, 0.12, 0, 0.72, 0.95], [0.5, -0.12, 0.18, 0.5, 0.9], [-0.42, -0.05, 0.36, 0.52, 0.9], [-0.2, -0.16, -0.52, 0.5, 0.9], [0.3, 0.02, -0.4, 0.44, 0.9]];
const BROAD: Lobe[] = [[0, 0.3, 0, 0.62, 0.8], [0.55, 0.1, 0.2, 0.47, 0.9], [-0.5, 0.18, 0.34, 0.49, 0.9], [-0.3, 0.05, -0.55, 0.5, 0.9], [0.36, 0.14, -0.5, 0.45, 0.9], [0.1, 0.1, 0.62, 0.42, 0.9]];
const BUSH: Lobe[] = [[0, 0.45, 0, 0.75, 0.9], [0.55, 0.3, 0.2, 0.5, 0.9], [-0.45, 0.32, -0.3, 0.55, 0.9]];

const raise = (lobes: readonly Lobe[], y: number, spread = 1, tall = 1): Lobe[] => lobes.map(([a, b, c, r, f]) => [a * spread, y + b * tall, c * spread, r * spread, (f * tall) / spread]);
const WHITE = ['#ffffff'];
const TRUNK = '#7b5f45';

/** Forest trees are drawn at unit size (crown about 1 across, 2.6 tall) and scaled one by one. */
function forestTree(lobes: readonly Lobe[], fine: boolean, seed: number): THREE.BufferGeometry {
  const crown = raise(lobes, 1.85);
  const plant = new Plant(seed);
  plant.core(crown, fine ? 1 : 0, '#ffffff', 0.4, 2.6, fine ? 0.84 : 0.88);
  plant.leaves(crown, fine ? 84 : 32, fine ? 0.3 : 0.5, WHITE, 1.2, 2.5);
  plant.limb([0, -0.2, 0], [0, 1.7, 0], 0.085, 0.05, fine ? 6 : 4, TRUNK);
  if (fine) plant.limb([0, 1, 0], [0.4, 1.7, 0.15], 0.045, 0.025, 4, TRUNK).limb([0, 1.1, 0], [-0.35, 1.75, -0.2], 0.04, 0.02, 4, TRUNK);
  return plant.geometry();
}

const GREENS = ['#6d9a3c', '#5b8c38', '#7fa844', '#4f8040', '#8fae48', '#64923a'].map((c) => new THREE.Color(c));
/** Trees of the woods that flower: canafístula, quaresmeira, paineira, purple ipê and yellow ipê. */
const BLOOMS: readonly { color: THREE.Color; months: readonly Month[] }[] = [
  { color: new THREE.Color('#f2c230'), months: [12, 1] },
  { color: new THREE.Color('#b765b5'), months: [2, 3, 12] },
  { color: new THREE.Color('#ec86ab'), months: [4, 5] },
  { color: new THREE.Color('#c46fc4'), months: [6, 7] },
  { color: new THREE.Color('#ffc81f'), months: [8, 9] },
];

export interface Spot { x: number; y: number; z: number; r: number; h: number; turn: number; color: THREE.Color; bloom?: number }

export function instanced(geometry: THREE.BufferGeometry, material: THREE.Material, spots: readonly Spot[], shadow: boolean): THREE.InstancedMesh {
  const mesh = new THREE.InstancedMesh(geometry, material, Math.max(1, spots.length));
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  spots.forEach((s, i) => {
    m.compose(new THREE.Vector3(s.x, s.y, s.z), q.setFromAxisAngle(up, s.turn), new THREE.Vector3(s.r, s.h, s.r));
    mesh.setMatrixAt(i, m);
    mesh.setColorAt(i, s.color);
  });
  mesh.count = spots.length;
  mesh.castShadow = shadow;
  mesh.receiveShadow = shadow;
  mesh.computeBoundingSphere();
  return mesh;
}

/** Splits what is spread over the ground in squares, so the camera skips the ones it cannot see. */
function inSquares(spots: readonly Spot[], side = 31): Spot[][] {
  const squares = new Map<string, Spot[]>();
  for (const s of spots) {
    const key = `${Math.floor(s.x / side)} ${Math.floor(s.z / side)}`;
    const square = squares.get(key);
    if (square) square.push(s);
    else squares.set(key, [s]);
  }
  return [...squares.values()];
}

export interface Greenery {
  group: THREE.Group;
  /** Share of the grass drawn, 0..1. */
  setGrass(share: number): void;
  /** Trees cast shadows only on the better qualities. */
  setTreeShadows(on: boolean): void;
  /** Fewer leaves and blades, for simple computers. */
  setSimple(on: boolean): void;
  /** Changes what is in flower and in fruit. */
  setMonth(month: Month): void;
  /** Opens and closes clearings in the woods. */
  clear(open: readonly Clearing[], atOnce: boolean): void;
  /** With `sight`, the trees between the view and the ground to build on bow out of the way. */
  update(dt: number, sight: Sight | null): void;
  /** The neighbour's corn, over the fence. */
  corn: FieldView;
}

export function createGreenery(): Greenery {
  const group = new THREE.Group();
  const leaves = plantMaterial(0.07);
  const rng = createRng(77);
  const casters: THREE.InstancedMesh[] = [];

  // ---- The woods: detailed around the clearing, simple behind, split in wedges so the camera skips what it cannot see.
  const WEDGES = 8;
  const near: Spot[][] = [[], []];
  const far: Spot[][][] = Array.from({ length: WEDGES }, () => [[], []]);
  const bushes: Spot[] = [];
  const palms: Spot[] = [];
  /** What grows where a clearing may open, set apart to leave when it does. */
  const apart = CLEARINGS.map(() => ({ near: [[], []] as Spot[][], far: [[], []] as Spot[][], border: [[], []] as Spot[][], bushes: [] as Spot[], palms: [] as Spot[] }));
  const cell = 5.1;
  const cells = Math.ceil(WORLD.radius / cell);
  for (let j = -cells; j <= cells; j++) {
    for (let i = -cells; i <= cells; i++) {
      const x = WORLD.x + (i + (rng() - 0.5) * 0.75) * cell;
      const z = WORLD.z + (j + (rng() - 0.5) * 0.75) * cell;
      const pick = rng();
      const size = rng();
      const turn = rng() * 6.28;
      const shade = rng();
      if (Math.hypot(x - WORLD.x, z - WORLD.z) > WORLD.radius) continue;
      const edge = woodsEdge(x, z);
      if (edge < -1.5) continue;
      const edges = CLEARINGS.map((c) => clearingEdge(c, x, z));
      const nearest = edges.indexOf(Math.min(...edges));
      const { gate } = CLEARINGS[nearest]!;
      // No crown hides the gate either.
      const away = Math.hypot(x - gate.x, z - gate.z) < 7.5 ? -9 : edges[nearest]!;
      const mine = apart[nearest]!;
      const y = height(x, z);
      const color = GREENS[Math.floor(clamp(noise(x / 26, z / 26 + 12) * 0.7 + shade * 0.4, 0, 0.99) * 6)]!.clone();
      color.multiplyScalar(0.86 + 0.26 * size);
      const border = edge < 7;
      if (edge < 4) {
        for (let k = 0; k < 2; k++) {
          const a = turn + k * 2.6;
          const bx = x + Math.cos(a) * 2.4;
          const bz = z + Math.sin(a) * 2.4;
          if (woodsEdge(bx, bz) > -3) (clearingEdge(CLEARINGS[nearest]!, bx, bz) < 0 ? mine.bushes : bushes).push({ x: bx, y: height(bx, bz) - 0.1, z: bz, r: 1 + rng() * 0.8, h: 1 + rng() * 0.9, turn: a, color: color.clone().multiplyScalar(1.12) });
        }
      }
      if (pick > (border ? 0.93 : 0.965)) {
        (away < 0.5 ? mine.palms : palms).push({ x, y, z, r: 1, h: 0.9 + size * 0.5, turn, color: new THREE.Color('#ffffff') });
        continue;
      }
      const kind = shade < 0.35 ? 1 : 0;
      const spot: Spot = { x, y, z, r: (kind ? 3.5 : 3) + size * 1.2, h: (border ? 2.5 : 3) + size * 1.1, turn, color };
      if (pick < 0.085) spot.bloom = Math.floor(pick / 0.017);
      const close = Math.hypot(x, z) < 50 || edge < 9;
      if (away < -1.5) (close ? mine.near : mine.far)[kind]!.push(spot);
      else if (close) near[kind]!.push(spot);
      else if (away < 4.5) mine.border[kind]!.push(spot);
      else far[Math.floor(((Math.atan2(z - WORLD.z, x - WORLD.x) / 6.2832 + 0.5) * WEDGES) % WEDGES)]![kind]!.push(spot);
    }
  }
  const fine = [forestTree(ROUND, true, 1), forestTree(BROAD, true, 2)];
  const rough = [forestTree(ROUND, false, 3), forestTree(BROAD, false, 4)];
  const bloomers: { mesh: THREE.InstancedMesh; spots: Spot[] }[] = [];
  /** Meshes with a lighter geometry for simple computers. */
  const twofold: { mesh: THREE.InstancedMesh; full: THREE.BufferGeometry; light: THREE.BufferGeometry }[] = [];
  const bowing = new BowingTrees();
  near.forEach((all, k) => {
    for (const spots of inSquares(all, 60)) {
      const mesh = instanced(fine[k]!, leaves, spots, true);
      casters.push(mesh);
      bloomers.push({ mesh, spots });
      bowing.add(mesh, spots, 2.6);
      twofold.push({ mesh, full: fine[k]!, light: rough[k]! });
    }
  });
  for (const wedge of far) wedge.forEach((spots, k) => { const mesh = instanced(rough[k]!, leaves, spots, false); group.add(mesh); bloomers.push({ mesh, spots }); });
  const bush = new Plant(5).core(BUSH, 0, '#ffffff', 0.42, 1.1).leaves(BUSH, 46, 0.36, WHITE, 0, 1.1).geometry();
  const thinBush = new Plant(5).core(BUSH, 0, '#ffffff', 0.5, 1.1, 0.95).leaves(BUSH, 14, 0.6, WHITE, 0, 1.1).geometry();
  for (const spots of inSquares(bushes, 60)) {
    const mesh = instanced(bush, leaves, spots, true);
    casters.push(mesh);
    twofold.push({ mesh, full: bush, light: thinBush });
  }
  const palm = new Plant(6).limb([0, -0.3, 0], [0.25, 7.6, 0.1], 0.2, 0.12, 6, '#a08d70', 14).fronds(13, 7.5, 3, 0.36, 1.7, 3, ['#7fae42', '#6d9d3a', '#8fbb4c'], 0.25, 0.1);
  const palmTrees = instanced(palm.geometry(), leaves, palms, true);
  bowing.add(palmTrees, palms, 7.5);
  casters.push(palmTrees);
  group.add(...casters);

  // ---- The stretches that may open.
  const tuft = grassTuft(7, 0.032);
  const thinTuft = grassTuft(3, 0.055);
  const flower = flowerPlant();
  const [blades, petals] = [plantMaterial(0.09, true), plantMaterial(0.06, true)];
  let share = 1;
  let shadows = true;
  let simple = false;
  /** Every patch of grass, with how many tufts it has. */
  const lawns: { mesh: THREE.InstancedMesh; full: number }[] = [];
  const sown = (spots: readonly Spot[]): THREE.InstancedMesh[] => inSquares(spots).map((square) => {
    const mesh = instanced(tuft, blades, square, false);
    mesh.receiveShadow = true;
    if (simple) mesh.geometry = thinTuft;
    lawns.push({ mesh, full: mesh.count });
    mesh.count = Math.floor(mesh.count * share);
    return mesh;
  });
  const views = CLEARINGS.map((clearing, i) => {
    const { near: close, far: deep, border, bushes: low, palms: tall } = apart[i]!;
    const flowering = (mesh: THREE.InstancedMesh, spots: Spot[]): THREE.InstancedMesh => { bloomers.push({ mesh, spots }); return mesh; };
    const some = (spots: Spot[], make: () => THREE.InstancedMesh): THREE.InstancedMesh[] => (spots.length ? [make()] : []);
    return new ClearingView({
      clearing,
      inner: [
        ...close.flatMap((spots, k) => some(spots, () => flowering(instanced(fine[k]!, leaves, spots, false), spots))),
        ...deep.flatMap((spots, k) => some(spots, () => flowering(instanced(rough[k]!, leaves, spots, false), spots))),
        ...some(low, () => instanced(bush, leaves, low, false)),
        ...some(tall, () => instanced(palm.geometry(), leaves, tall, false)),
      ],
      border: border.flatMap((spots, k) => some(spots, () => flowering(instanced(rough[k]!, leaves, spots, false), spots)).map((mesh) => (bowing.add(mesh, spots, 2.6), { mesh, rough: rough[k]!, fine: fine[k]! }))),
      sow: () => {
        const grass = sown(meadow(clearing));
        const edge = instanced(bush, leaves, undergrowth(clearing), shadows);
        casters.push(edge);
        return [...grass, instanced(flower, petals, blossomsOf(clearing), false), edge];
      },
    });
  });
  group.add(...views.map((v) => v.group));

  // ---- The trees with a name.
  const single = (geometry: THREE.BufferGeometry, x: number, z: number, turn = 0, scale = 1): THREE.Mesh => {
    const mesh = new THREE.Mesh(geometry, leaves);
    mesh.position.set(x, height(x, z), z);
    mesh.rotation.y = turn;
    mesh.scale.setScalar(scale);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };
  const [plain, red] = [flamboyant(false).geometry(), flamboyant(true).geometry()];
  const flame = single(red, 15.6, -23.6, 0.6);
  const oranges = ([[12, -23.4, -5.4, 0, 1], [13, -24.2, -9.6, 1.4, 0.88], [14, -22.8, -13.4, 2.6, 0.94]] as const).map(([seed, x, z, turn, scale]) => {
    const looks = { leaves: orangeTree(seed, 'leaves').geometry(), flowers: orangeTree(seed, 'flowers').geometry(), fruit: orangeTree(seed).geometry() };
    return { looks, mesh: single(looks.fruit, x, z, turn, scale) };
  });
  for (const [x, z, s, t] of [[2.6, -21.6, 1.05, 0], [4.9, -21.2, 0.85, 1.7], [4, -23.6, 0.95, 3], [6.8, -22.6, 1.1, 4.4], [0.4, -22.6, 0.8, 5]] as const) single(bananaPlant(Math.round(x * 10) + 90).geometry(), x, z, t, s);

  // ---- The neighbour's corn field.
  const { x, z, w, d } = PLACE.corn;
  const [hw, hd] = [w / 2, d / 2];
  const corn = new FieldView([{ x: x - hw, z: z - hd }, { x: x + hw, z: z - hd }, { x: x + hw, z: z + hd }, { x: x - hw, z: z + hd }], height);
  group.add(corn.group);

  // ---- Grass and flowers.
  group.add(...sown(meadow()), ...inSquares(blossomsOf()).map((spots) => instanced(flower, petals, spots, false)));

  return {
    group,
    setGrass: (wanted) => {
      share = wanted;
      for (const { mesh, full } of lawns) mesh.count = Math.floor(full * share);
    },
    clear: (open, atOnce) => { for (const view of views) view.turn(open.includes(view.clearing), atOnce); },
    setSimple: (on) => {
      simple = on;
      for (const { mesh, full, light } of twofold) mesh.geometry = on ? light : full;
      for (const { mesh } of lawns) mesh.geometry = on ? thinTuft : tuft;
      for (const view of views) view.simple = on;
    },
    update: (dt, sight) => {
      for (const view of views) view.update(dt);
      bowing.update(dt, sight, views.filter((v) => v.open).map((v) => v.clearing));
    },
    corn,
    setMonth: (month) => {
      for (const { mesh, spots } of bloomers) {
        spots.forEach((s, i) => {
          if (s.bloom === undefined) return;
          const { color, months } = BLOOMS[s.bloom]!;
          mesh.setColorAt(i, months.includes(month) ? color : s.color);
        });
        mesh.instanceColor!.needsUpdate = true;
      }
      flame.geometry = month >= 10 || month === 1 ? red : plain;
      for (const { mesh, looks } of oranges) mesh.geometry = looks[treeLook('orange-tree', month) ?? 'leaves'];
    },
    setTreeShadows: (on) => {
      shadows = on;
      for (const c of casters) c.castShadow = on;
      for (const view of views) view.treeShadows = on;
    },
  };
}

export type TreeLook = 'leaves' | 'flowers' | 'fruit';

export function mangoTree(look: TreeLook = 'fruit'): Plant {
  const crown: Lobe[] = [[0, 5.6, 0, 2.9, 0.72], [2.5, 4.6, 0.8, 2, 0.8], [-2.4, 4.7, 1.1, 2.1, 0.8], [-1.1, 4.7, -2.5, 2.1, 0.78], [1.6, 4.8, -2.1, 2, 0.8], [0.3, 4.5, 2.7, 2, 0.8], [0.2, 6.8, -0.3, 1.8, 0.7]];
  const plant = new Plant(21);
  plant.core(crown, 1, '#2f5a26', 0.62, 8, 0.86);
  plant.leaves(crown, 52, 0.32, ['#4e8a32', '#3f7a2d', '#5e9a39', '#477f30', '#86a545'], 2.8, 7.6);
  plant.limb([0, -0.3, 0], [0.1, 2, 0], 0.62, 0.42, 8, '#76583f');
  for (const [x, y, z] of [[2, 4, 0.7], [-1.9, 4.1, 0.9], [-0.8, 4.2, -1.9], [1.2, 4.2, -1.7], [0.3, 4, 2.1]] as const) plant.limb([0.1, 1.8, 0], [x, y, z], 0.27, 0.12, 6, '#76583f');
  if (look === 'leaves') return plant;
  if (look === 'flowers') return plant.fruit(blossoms(crown, 150, 6), 0.15, ['#e8c9a0', '#d99a86', '#f0dcb4'], 8);
  const fruit: [number, number, number][] = [];
  const R = createRng(4);
  for (let i = 0; i < 60; i++) {
    const a = R() * 6.28;
    const r = 3.1 + R() * 1.3;
    fruit.push([Math.cos(a) * r, 3.1 + R() * 1.9, Math.sin(a) * r]);
  }
  return plant.fruit(fruit, 0.17, ['#f2a02b', '#e86f2c', '#f4bd3a', '#c9b23a'], 8);
}

/** The old fig of the largo: a wide, low crown on a trunk with roots like walls. */
export function figTree(): Plant {
  const crown: Lobe[] = [[0, 6.2, 0, 3.2, 0.62], [3.4, 5.1, 0.6, 2.4, 0.66], [-3.2, 5.3, 1.2, 2.5, 0.66], [-1.7, 5.2, -3.1, 2.4, 0.66], [2.1, 5.4, -2.8, 2.3, 0.66], [0.5, 5, 3.4, 2.4, 0.66], [0.2, 7.5, -0.2, 2, 0.6]];
  const plant = new Plant(37);
  plant.core(crown, 1, '#2c5528', 0.66, 9, 0.86);
  plant.leaves(crown, 60, 0.33, ['#3f7a35', '#356b2e', '#4c8a3c', '#5b9643', '#2f6330'], 2.9, 8.6);
  plant.limb([0, -0.3, 0], [0.1, 2.3, 0], 0.78, 0.52, 9, '#8d7a66');
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05 + 0.3;
    plant.limb([Math.cos(a) * 1.05, -0.12, Math.sin(a) * 1.05], [Math.cos(a) * 0.3, 1.25, Math.sin(a) * 0.3], 0.13, 0.26, 5, '#857260');
  }
  for (const [x, y, z] of [[2.7, 4.5, 0.5], [-2.6, 4.7, 1], [-1.3, 4.7, -2.5], [1.6, 4.8, -2.2], [0.4, 4.5, 2.7]] as const) plant.limb([0.1, 2, 0], [x, y, z], 0.32, 0.13, 6, '#8d7a66');
  return plant;
}

/** Points over the outside of a crown. */
function blossoms(crown: readonly Lobe[], count: number, seed: number): [number, number, number][] {
  const R = createRng(seed);
  return Array.from({ length: count }, (_, i): [number, number, number] => {
    const [x, y, z, r, flat] = crown[i % crown.length]!;
    const a = R() * 6.28;
    const h = 0.05 + R() * 0.95;
    const q = Math.sqrt(1 - h * h) * r * 1.02;
    return [x + Math.cos(a) * q, y + h * r * flat * 1.02, z + Math.sin(a) * q];
  });
}

function flamboyant(inFlower: boolean): Plant {
  const crown: Lobe[] = [[0, 4.8, 0, 2.3, 0.42], [2.5, 4.5, 0.6, 1.8, 0.42], [-2.3, 4.6, 0.8, 1.9, 0.42], [-0.8, 4.5, -2.3, 1.8, 0.42], [1.3, 4.7, -1.9, 1.7, 0.42], [0.4, 4.4, 2.4, 1.8, 0.42]];
  const plant = new Plant(22);
  plant.core(crown, 1, inFlower ? '#7b3f22' : '#41682d', 0.7, 6, 0.8);
  plant.leaves(crown, 34, 0.38, inFlower ? ['#e5452c', '#f0592f', '#d63a2b', '#f27a35', '#7fa03c'] : ['#7fa03c', '#6f953a', '#8fae48', '#64893a'], 3.4, 5.6);
  plant.limb([0, -0.3, 0], [0.2, 2, 0.1], 0.36, 0.25, 7, '#94806a');
  for (const [x, y, z] of [[2, 4.2, 0.5], [-1.9, 4.2, 0.7], [-0.6, 4.2, -1.9], [1.1, 4.3, -1.5], [0.3, 4, 2]] as const) plant.limb([0.2, 1.8, 0.1], [x, y, z], 0.17, 0.07, 5, '#94806a');
  return plant;
}

export function orangeTree(seed: number, look: TreeLook = 'fruit'): Plant {
  const crown: Lobe[] = [[0, 2.35, 0, 1.25, 0.95], [0.6, 2, 0.4, 0.85, 0.9], [-0.6, 2.05, -0.2, 0.9, 0.9]];
  const plant = new Plant(seed);
  plant.core(crown, 1, '#2e5b27', 0.65, 3.6, 0.85).leaves(crown, 62, 0.27, ['#4f9238', '#5fa03e', '#43842f'], 1, 3.4);
  plant.limb([0, -0.2, 0], [0, 1.6, 0], 0.13, 0.09, 6, '#8a7259');
  if (look === 'leaves') return plant;
  if (look === 'flowers') return plant.fruit(blossoms(crown, 90, seed), 0.055, ['#fffaf0', '#fff3dc'], 3.6);
  const R = createRng(seed);
  const fruit: [number, number, number][] = [];
  for (let i = 0; i < 24; i++) {
    const a = R() * 6.28;
    const h = R();
    const r = 1.28 * Math.sqrt(1 - (h * 0.8) ** 2);
    fruit.push([Math.cos(a) * r, 1.85 + h * 1.1, Math.sin(a) * r]);
  }
  return plant.fruit(fruit, 0.13, ['#f59a23', '#f0851c'], 3.6);
}

export function bananaPlant(seed: number): Plant {
  const plant = new Plant(seed);
  plant.limb([0, -0.2, 0], [0.05, 2.3, 0], 0.19, 0.12, 7, '#9aa653');
  plant.fronds(9, 2.2, 2.1, 0.36, 1.9, 2.1, ['#86bd43', '#74ae3b', '#97c94f'], 0.05, 0);
  plant.limb([0.1, 2.3, 0], [0.62, 1.75, 0.1], 0.04, 0.035, 4, '#7f9a45');
  const hand: [number, number, number][] = [];
  for (let i = 0; i < 15; i++) hand.push([0.62 + Math.cos(i * 2.1) * 0.15, 1.72 - Math.floor(i / 5) * 0.17, 0.1 + Math.sin(i * 2.1) * 0.15]);
  return plant.fruit(hand, 0.095, ['#d8c93c', '#b9c23f', '#e7cf45'], 4);
}

/** Metres between rows of corn and between plants. */
export const CORN_GAP = { rows: 0.9, plants: 0.52 } as const;

export function cornStalk(): THREE.BufferGeometry {
  const stalk = new Plant(32).limb([0, -0.1, 0], [0, 1.75, 0], 0.035, 0.02, 4, '#8fae45');
  stalk.fronds(4, 0.5, 0.8, 0.075, 0.95, 1.05, ['#7fb53f', '#90c348']).fronds(4, 1.05, 0.72, 0.065, 0.95, 0.95, ['#8cc047', '#7fb53f']);
  stalk.fronds(5, 1.7, 0.3, 0.03, 0.42, 0.1, ['#e2c766', '#d4b455']);
  stalk.fruit([[0.07, 1.02, 0.03]], 0.08, ['#d9cf6a'], 3);
  return stalk.geometry();
}

/** Lettuce, cabbage, carrots, tomatoes on canes and pumpkins: one plant of each and the gap it asks for. */
export function gardenCrops(): readonly (readonly [THREE.BufferGeometry, number])[] {
  const rosette = (colors: readonly string[], leaves: number, length: number, width: number, rise: number): Plant => new Plant(leaves).fronds(leaves, 0.02, length, width, rise, length * 0.9, colors);
  return [
    [rosette(['#a5d24d', '#b9df5e'], 9, 0.24, 0.11, 0.3).geometry(), 0.42],
    [rosette(['#6fae7a', '#83be86'], 8, 0.3, 0.14, 0.3).core([[0, 0.17, 0, 0.16, 0.9]], 1, '#a9d48c', 1, 9).geometry(), 0.52],
    [rosette(['#5fa53a', '#73b545'], 10, 0.2, 0.035, 0.5).geometry(), 0.26],
    [new Plant(8).limb([0, 0, 0], [0, 1.25, 0], 0.02, 0.018, 4, '#c49a66').fronds(5, 0.3, 0.34, 0.11, 0.35, 0.4, ['#4f9238']).fronds(5, 0.7, 0.3, 0.1, 0.35, 0.35, ['#5a9d3d']).fruit([[0.16, 0.5, 0.08], [-0.14, 0.62, 0.1], [0.05, 0.8, -0.16], [-0.1, 0.42, -0.14]], 0.075, ['#e0402c', '#e85a30'], 2).geometry(), 0.55],
    [rosette(['#5c9b3a', '#6dab43'], 7, 0.5, 0.17, 0.4).fruit([[0.35, 0.14, 0.2]], 0.19, ['#ee8d28'], 3).geometry(), 0.85],
  ];
}

function grassTuft(count: number, w: number): THREE.BufferGeometry {
  const R = createRng(50);
  // One tuft: a few bent blades, dark at the foot and light at the tip.
  const blades: number[] = [];
  const tone: number[] = [];
  const sway: number[] = [];
  for (let i = 0; i < count; i++) {
    const a = i * 2.4;
    const r = 0.05 + i * 0.03;
    const h = 0.26 + R() * 0.24;
    const lean = 0.1 + R() * 0.12;
    const c = Math.cos(a);
    const s = Math.sin(a);
    blades.push(c * r - s * w, -0.04, s * r + c * w, c * r + s * w, -0.04, s * r - c * w, c * (r + lean), h, s * (r + lean));
    tone.push(0.86, 0.86, 0.86, 0.86, 0.86, 0.86, 1.32, 1.3, 1.12);
    sway.push(0, 0, 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(blades, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(blades.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(tone, 3));
  g.setAttribute('sway', new THREE.Float32BufferAttribute(sway, 1));
  g.setAttribute('leaf', new THREE.Float32BufferAttribute(sway.map(() => 1), 1));

  return g;
}

const HOME = { x0: -46, x1: 46, z0: -46, z1: 78 } as const;
/** The square that a clearing changes: itself, its trail and the edge of the woods. */
function reachOf({ x, z, width, depth, trail }: Clearing, margin: number): { x0: number; x1: number; z0: number; z1: number } {
  const xs = trail.map((p) => p[0]);
  const zs = trail.map((p) => p[1]);
  return { x0: Math.min(x - width / 2 - margin, ...xs), x1: Math.max(x + width / 2 + margin, ...xs), z0: Math.min(z - depth / 2 - margin, ...zs), z1: Math.max(z + depth / 2 + margin, ...zs) };
}
/** Where grass already grows with the clearing closed. */
const isHome = (x: number, z: number): boolean => x > HOME.x0 && x < HOME.x1 && z > HOME.z0 && z < HOME.z1 && woodsEdge(x, z) <= 2.5;

/** The grass around the yard and the largo or, given a clearing, what it adds. */
function meadow(clearing?: Clearing): Spot[] {
  const R = createRng(51);
  const open = clearing ? [clearing] : [];
  const { x0, x1, z0, z1 } = clearing ? reachOf(clearing, 10) : HOME;
  const spots: Spot[] = [];
  const step = 0.4;
  for (let z = z0; z < z1; z += step) {
    for (let x = x0; x < x1; x += step) {
      const px = x + (R() - 0.5) * step * 1.3;
      const pz = z + (R() - 0.5) * step * 1.3;
      const keep = R();
      if (clearing ? clearingEdge(clearing, px, pz) > 2.5 || isHome(px, pz) : woodsEdge(px, pz) > 2.5) continue;
      const earth = Math.max(bare(px, pz), tilled(px, pz));
      if (earth > 0.45 + keep * 0.25) continue;
      const wild = smoothstep(0.35, 0.8, noise(px / 5 + 15, pz / 5)) * 0.55 + smoothstep(16, 28, Math.min(...[{ x: 0, z: 0 }, LARGO, ...open].map((c) => Math.hypot(px - c.x, pz - c.z)))) * 0.55;
      const s = (0.62 + wild + R() * 0.3) * (1 - earth * 0.7);
      spots.push({ x: px, y: height(px, pz), z: pz, r: 0.9 + R() * 0.4, h: s, turn: R() * 6.28, color: groundColor(px, pz, undefined, open).multiplyScalar(0.96 + R() * 0.14) });
    }
  }
  // Shuffled, so drawing only a share of them thins the meadow evenly.
  for (let i = spots.length - 1; i > 0; i--) {
    const k = Math.floor(R() * (i + 1));
    [spots[i], spots[k]] = [spots[k]!, spots[i]!];
  }
  return spots;
}

/** Bushes at the new edge of the woods, so it does not end in bare trunks. */
function undergrowth(clearing: Clearing): Spot[] {
  const R = createRng(88);
  const { x0, x1, z0, z1 } = reachOf(clearing, 12);
  const spots: Spot[] = [];
  for (let z = z0; z < z1; z += 2.5) {
    for (let x = x0; x < x1; x += 2.5) {
      const [px, pz] = [x + (R() - 0.5) * 2, z + (R() - 0.5) * 2];
      const [size, shade, turn] = [R(), R(), R() * 6.28];
      const edge = clearingEdge(clearing, px, pz);
      if (edge < -0.6 || edge > 3 || woodsEdge(px, pz) < 0) continue;
      spots.push({ x: px, y: height(px, pz) - 0.1, z: pz, r: 0.9 + size * 0.8, h: 0.9 + shade * 0.9, turn, color: GREENS[Math.floor(shade * 5.99)]!.clone().multiplyScalar(1 + size * 0.2) });
    }
  }
  return spots;
}

function flowerPlant(): THREE.BufferGeometry {
  const plant = new Plant(62).limb([0, 0, 0], [0, 0.34, 0], 0.012, 0.01, 3, '#6f9c35');
  const head = new THREE.Vector3(0, 0.36, 0);
  for (let i = 0; i < 5; i++) {
    const p = (a: number, r: number, y: number): THREE.Vector3 => new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
    const a = i * 1.2566;
    plant.triangle(head, p(a - 0.45, 0.11, 0.39), p(a + 0.45, 0.11, 0.39), new THREE.Vector3(0, 1, 0), '#ffffff', 1, 1, () => 0.5);
  }
  plant.fruit([[0, 0.375, 0]], 0.03, ['#f4c22f'], 1);
  return plant.geometry();
}

/** The flowers around the yard and the largo or, given a clearing, its own. */
function blossomsOf(clearing?: Clearing): Spot[] {
  const R = createRng(61);
  const colors = ['#fff6e6', '#f6c234', '#e9698c', '#fff6e6', '#b98ad6'].map((c) => new THREE.Color(c));
  const spots: Spot[] = [];
  for (let i = 0; i < (clearing ? 1300 : 4600); i++) {
    const a = R() * 6.28;
    const r = Math.sqrt(R()) * (clearing ? 24 : 34);
    const x = Math.cos(a) * r + (clearing?.x ?? 0);
    const z = Math.sin(a) * r + (clearing?.z ?? (i < 2600 ? 0 : LARGO.z));
    if (noise(x / 3.2 + 80, z / 3.2) < 0.6 || (clearing ? clearingEdge(clearing, x, z) > -1 || isHome(x, z) : woodsEdge(x, z) > -1) || Math.max(bare(x, z), tilled(x, z)) > 0.12) continue;
    const s = 0.8 + R() * 0.6;
    spots.push({ x, y: height(x, z), z, r: s, h: s, turn: a, color: colors[Math.floor(noise(x / 6 + 5, z / 6 + 33) * 4.99)]! });
  }
  return spots;
}
