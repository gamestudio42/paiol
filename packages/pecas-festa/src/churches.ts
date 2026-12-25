import * as THREE from 'three';
import { BLUE, BRONZE, DARK_WOOD, GREEN, INSIDE, IRON, LIME, OCHRE, STONE, TILE, WHITE } from './colors';
import { arch, archDoor, archWindow, bunting, cross, FLOWERS, flowerPot, footing, litWindow, pierced, posy, pyramid, ridge } from './props';
import type { Brush, FeastPiece } from './types';
import { hoist, openChurch, pile, ramp, scaffold, unpainted } from './works';

/** A gabled block along z: walls, band, corners and both slopes. */
function hall(b: Brush, w: number, h: number, rise: number, floor: number, back: number, front: number, band: string, over = 0.45): void {
  const top = floor + h;
  const middle = (back + front) / 2;
  const deep = front - back;
  b.box(w, h, deep, LIME, 0, floor + h / 2, middle, 0.02).box(w + 0.05, 0.6, deep + 0.05, band, 0, floor + 0.3, middle, 0.02);
  for (const z of [back, front]) b.triangles([-w / 2, top, z, w / 2, top, z, 0, top + rise, z], LIME, 0.02);
  const peak = top + rise + 0.12;
  for (const s of [-1, 1]) {
    b.box(0.16, 0.2, deep + 0.1, OCHRE, (s * w) / 2 + s * 0.04, top - 0.1, middle);
    b.slope([0, peak, back - 0.35], [0, 0, deep + 0.35], [s * (w / 2 + over), -rise * (1 + over / (w / 2)), 0], TILE);
  }
  ridge(b, peak + 0.05, back - 0.35, front);
}

function bell(b: Brush, r: number): void {
  const shape = [[0.02, 0], [0.42, -0.04], [0.55, -0.3], [0.62, -0.85], [0.8, -1.2], [1, -1.42], [0.92, -1.46], [0, -1.2]] as const;
  b.add(new THREE.LatheGeometry(shape.map(([x, y]) => new THREE.Vector2(x * r, y * r)), 10), BRONZE[0], 0.06);
  b.add(new THREE.TorusGeometry(r * 0.82, r * 0.05, 4, 10).rotateX(Math.PI / 2).translate(0, -r * 1.18, 0), BRONZE[2]);
  b.beam([0, -r * 0.6, 0], [0, -r * 1.62, 0], r * 0.07, IRON).ball(r * 0.17, IRON, 0, -r * 1.6, 0, [1, 1, 1], 0);
  b.box(r * 2.5, r * 0.36, r * 0.4, DARK_WOOD, 0, r * 0.12, 0);
}

function steps(b: Brush, w: number, floor: number, z: number, count: number): void {
  for (let i = 0; i < count; i++) b.box(w + i * 0.5, floor * (1 - (i + 0.5) / (count + 0.5)), 0.42 + i * 0.02, STONE[(i * 2) % 3]!, 0, (floor * (1 - (i + 0.5) / (count + 0.5))) / 2, z + 0.2 + i * 0.4);
}

const C = { w: 4.3, h: 3.4, rise: 1.75, floor: 0.4, back: -3.9, front: 3, altar: 0 } as const;
const CHAPEL_BELL = [3.05, 4.02, 2.6] as const;

type DrawWindow = (b: Brush, x: number, y: number, z: number, w: number, h: number, color: string) => void;

function chapelWindows(b: Brush, draw: DrawWindow): void {
  for (const s of [-1, 1]) for (const z of [-2.5, -0.2]) b.at(0, 0, 0, (s * Math.PI) / 2, () => draw(b, -s * z, C.floor + 1.25, C.w / 2, 0.7, 1.35, GREEN));
  b.at(0, 0, 0, Math.PI, () => draw(b, 0, C.floor + 1.7, -C.back, 0.6, 0.9, GREEN));
}

function chapel(b: Brush): void {
  const { w, h, rise, floor, back, front } = C;
  const top = floor + h;
  footing(b, w + 0.5, front - back + 0.4, floor, 0, (back + front) / 2);
  hall(b, w, h, rise, floor, back, front - 0.2, GREEN);
  // The front stands a little above the roof and ends in a simple gable.
  b.add(new THREE.ExtrudeGeometry(new THREE.Shape([[-w / 2 - 0.1, 0], [w / 2 + 0.1, 0], [w / 2 + 0.1, h + 0.2], [0.55, h + rise + 0.5], [-0.55, h + rise + 0.5], [-w / 2 - 0.1, h + 0.2]].map(([x, y]) => new THREE.Vector2(x, y))), { depth: 0.32, bevelEnabled: false }).translate(0, floor, front - 0.32), LIME, 0.02);
  b.box(w + 0.26, 0.6, 0.38, GREEN, 0, floor + 0.3, front - 0.16, 0.02);
  for (const s of [-1, 1]) {
    b.box(0.3, h + 0.2, 0.42, OCHRE, s * (w / 2 - 0.02), floor + h / 2 + 0.1, front - 0.16);
    b.beam([s * (w / 2 + 0.22), top + 0.2, front - 0.14], [s * 0.5, top + rise + 0.56, front - 0.14], 0.14, OCHRE, 4);
    b.ball(0.17, OCHRE, s * (w / 2 + 0.02), top + 0.48, front - 0.16, [1, 1.3, 1]);
  }
  b.box(1.3, 0.2, 0.5, OCHRE, 0, top + rise + 0.6, front - 0.16);
  cross(b, 0, top + rise + 0.7, front - 0.16, 0.95, DARK_WOOD, 0.1);
  archDoor(b, floor, front, 1.35, 2.45, OCHRE, GREEN);
  b.add(new THREE.CylinderGeometry(0.42, 0.42, 0.1, 12).rotateX(Math.PI / 2).translate(0, top + 0.35, front + 0.03), OCHRE).add(new THREE.CylinderGeometry(0.29, 0.29, 0.12, 12).rotateX(Math.PI / 2).translate(0, top + 0.35, front + 0.04), INSIDE, 0);
  b.box(0.05, 0.56, 0.05, WHITE, 0, top + 0.35, front + 0.1).box(0.56, 0.05, 0.05, WHITE, 0, top + 0.35, front + 0.1);
  chapelWindows(b, archWindow);
  steps(b, 2, floor, front + 0.12, 2);
  // The bell has its own frame beside the front, as in poor chapels.
  const [x, y, z] = CHAPEL_BELL;
  for (const s of [-1, 1]) b.beam([x + s * 0.62, -0.1, z], [x + s * 0.5, y + 0.12, z], 0.085, DARK_WOOD, 6).beam([x + s * 0.55, 1, z], [x + s * 0.55, 0, z - 0.75], 0.055, DARK_WOOD);
  b.slope([x - 0.85, y + 0.95, z], [1.7, 0, 0], [0, -0.42, 0.58], TILE).slope([x - 0.85, y + 0.95, z], [1.7, 0, 0], [0, -0.42, -0.58], TILE);
  for (const s of [-1, 1]) b.beam([x + s * 0.5, y, z], [x + s * 0.5, y + 0.86, z], 0.07, DARK_WOOD);
  b.beam([x + 0.14, y - 0.4, z], [x + 0.14, 1.3, z + 0.05], 0.014, '#e8dcc0', 3);
  for (const s of [-1, 1]) flowerPot(b, s * 1.55, 0, front + 0.62, FLOWERS[s < 0 ? 0 : 1]);
}

const M = { w: 7.4, h: 5.6, rise: 2.5, floor: 0.6, back: -4.2, front: 8, tower: 2.7, belfry: 7.4, cage: 2.3 } as const;
const TOWER_X = M.w / 2 + 0.25;
const TOWER_Z = M.front - M.tower / 2 + 0.2;
const BELL_Y = M.floor + M.belfry + 1.72;

const CHANCEL = { w: 5.4, h: 4.5, rise: 1.85, back: M.back - 5 } as const;

/** The windows of the choir, the nave and the chancel. */
function churchWindows(b: Brush, draw: DrawWindow): void {
  const { floor } = M;
  for (const x of [-1.45, 1.45]) draw(b, x, floor + 3.95, M.front, 0.62, 1.1, BLUE);
  for (const s of [-1, 1]) for (const z of [-2.7, 0.2, 3.1]) b.at(0, 0, 0, (s * Math.PI) / 2, () => draw(b, -s * z, floor + 2.3, M.w / 2, 0.85, 2, BLUE));
  b.at(0, 0, 0, -Math.PI / 2, () => draw(b, M.back - 2.6, floor + 1.9, CHANCEL.w / 2, 0.75, 1.6, BLUE));
  b.at(0, 0, 0, Math.PI, () => draw(b, 0, floor + 2.6, -CHANCEL.back, 0.8, 1.2, BLUE));
}

/** `up` is how much of it stands: only a whole one has its belfry. */
function tower(b: Brush, up: number): void {
  const { tower: t, cage, floor } = M;
  const belfry = up < 1 ? 1.9 + (M.belfry - 1.9) * up : M.belfry;
  b.box(t, belfry, t, LIME, 0, floor + belfry / 2, 0, 0.02).box(t + 0.08, 0.75, t + 0.08, BLUE, 0, floor + 0.37, 0, 0.02);
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.box(0.34, belfry, 0.34, OCHRE, x * (t / 2 - 0.13), floor + belfry / 2, z * (t / 2 - 0.13));
  if (up < 1) return;
  for (const y of [M.h, belfry]) b.box(t + 0.36, 0.16, t + 0.36, OCHRE, 0, floor + y - 0.05, 0).box(t + 0.54, 0.12, t + 0.54, WHITE, 0, floor + y + 0.08, 0);
  b.at(0, floor + belfry + 0.12, 0, 0, () => {
    for (let i = 0; i < 4; i++) {
      b.at(0, 0, 0, (i * Math.PI) / 2, () => {
        pierced(b, t - 0.24, cage, 0.26, { w: 1.24, y: 0.35, h: 1.72 }, LIME, 0, t / 2 - 0.38);
        b.box(0.3, cage, 0.3, OCHRE, t / 2 - 0.22, cage / 2, t / 2 - 0.22);
        for (const s of [-1, 0, 1]) b.box(0.07, 0.42, 0.07, BLUE, s * 0.36, 0.55, t / 2 - 0.24);
        b.box(1.24, 0.07, 0.1, BLUE, 0, 0.78, t / 2 - 0.24);
      });
    }
    b.box(t + 0.3, 0.16, t + 0.3, OCHRE, 0, cage + 0.05, 0).box(t + 0.5, 0.1, t + 0.5, WHITE, 0, cage + 0.17, 0);
    pyramid(b, cage + 0.2, t / 2 + 0.3, 2.35);
    for (const x of [-1, 1]) for (const z of [-1, 1]) b.ball(0.15, WHITE, x * (t / 2 + 0.16), cage + 0.42, z * (t / 2 + 0.16), [1, 1.6, 1]);
    b.ball(0.16, BRONZE[2], 0, cage + 2.6, 0);
  });
}

function finials(b: Brush): void {
  const tip = M.floor + M.belfry + M.cage + 2.8;
  cross(b, -TOWER_X, tip, TOWER_Z, 0.85, IRON, 0.07);
  b.beam([TOWER_X, tip, TOWER_Z], [TOWER_X, tip + 0.5, TOWER_Z], 0.03, IRON);
  b.at(TOWER_X, tip + 0.5, TOWER_Z, 0.5, () => {
    b.triangles([-0.32, 0.42, 0, -0.22, 0.05, 0, 0.12, 0.02, 0, -0.32, 0.42, 0, 0.12, 0.02, 0, 0.02, 0.2, 0, 0.02, 0.2, 0, 0.12, 0.02, 0, 0.24, 0.42, 0, 0.24, 0.42, 0, 0.22, 0.28, 0, 0.36, 0.33, 0], BRONZE[1]);
  });
}

/** The church from the roof on. `raised` counts the parts that are ready, as in the rules. */
function matriz(b: Brush, raised: number): void {
  const towers = Math.min(1, raised - 2);
  const { w, h, rise, floor, back, front, tower: t } = M;
  const top = floor + h;
  const chancel = CHANCEL;
  footing(b, w + 0.7, front - back + 0.5, floor, 0, (back + front) / 2);
  footing(b, chancel.w + 0.5, 5.2, floor, 0, back - 2.5);
  hall(b, w, h, rise, floor, back, front - 0.35, BLUE);
  hall(b, chancel.w, chancel.h, chancel.rise, floor, chancel.back, back, BLUE);

  // The front between the towers: door, choir windows and a curved gable with its oculus.
  const wide = 2 * TOWER_X - t;
  const curve = new THREE.Shape();
  curve.moveTo(-wide / 2, 0);
  curve.lineTo(wide / 2, 0);
  curve.quadraticCurveTo(wide / 2 - 0.15, 1, wide / 2 - 0.95, 1.2);
  curve.quadraticCurveTo(0.75, 1.35, 0.7, 2.5);
  curve.lineTo(-0.7, 2.5);
  curve.quadraticCurveTo(-0.75, 1.35, -wide / 2 + 0.95, 1.2);
  curve.quadraticCurveTo(-wide / 2 + 0.15, 1, -wide / 2, 0);
  const gable = (grow: number, depth: number, z: number, color: string): void => { b.add(new THREE.ExtrudeGeometry(curve, { depth, bevelEnabled: false, curveSegments: 6 }).scale(1, grow, 1).translate(0, top + 0.15, z), color, 0.02); };
  b.box(wide, h, 0.5, LIME, 0, floor + h / 2, front - 0.25, 0.02).box(wide, 0.75, 0.56, BLUE, 0, floor + 0.37, front - 0.24, 0.02);
  gable(1.07, 0.3, front - 0.4, OCHRE);
  gable(0.98, 0.42, front - 0.4, LIME);
  b.box(wide + 0.1, 0.2, 0.78, OCHRE, 0, top + 0.02, front - 0.2).box(wide + 0.1, 0.1, 0.92, WHITE, 0, top + 0.17, front - 0.2);
  b.box(1.75, 0.18, 0.55, WHITE, 0, top + 2.88, front - 0.2);
  b.box(0.5, 0.35, 0.4, OCHRE, 0, top + 3.1, front - 0.2);
  cross(b, 0, top + 3.25, front - 0.2, 1.35, DARK_WOOD, 0.13);
  b.add(new THREE.CylinderGeometry(0.52, 0.52, 0.1, 14).rotateX(Math.PI / 2).translate(0, top + 1.2, front + 0.05), OCHRE).add(new THREE.CylinderGeometry(0.37, 0.37, 0.12, 14).rotateX(Math.PI / 2).translate(0, top + 1.2, front + 0.06), INSIDE, 0);
  for (let i = 0; i < 4; i++) b.beam([Math.cos((i * Math.PI) / 4) * 0.37, top + 1.2 + Math.sin((i * Math.PI) / 4) * 0.37, front + 0.13], [-Math.cos((i * Math.PI) / 4) * 0.37, top + 1.2 - Math.sin((i * Math.PI) / 4) * 0.37, front + 0.13], 0.025, WHITE, 4);
  archDoor(b, floor, front, 2, 3.2, OCHRE, BLUE);
  // A little shell over the door, with its star.
  b.box(2.9, 0.14, 0.4, OCHRE, 0, floor + 3.6, front + 0.12);
  churchWindows(b, archWindow);
  arch(b, 0.72, 1.2, 0.08, OCHRE, 0, floor + 3.9, front);
  arch(b, 0.52, 1, 0.1, BLUE, 0, floor + 3.98, front);
  b.add(new THREE.ConeGeometry(0.17, 0.62, 7).translate(0, floor + 4.3, front + 0.16), WHITE).ball(0.09, '#c08a62', 0, floor + 4.66, front + 0.16).ball(0.1, '#7fb0dc', 0, floor + 4.68, front + 0.13, [1.05, 1.1, 0.9]);

  for (const s of [-1, 1]) {
    b.at(s * TOWER_X, 0, TOWER_Z, 0, () => {
      footing(b, t + 0.4, t + 0.4, floor);
      tower(b, towers);
      if (towers < 0.5) return;
      archWindow(b, 0, floor + 1.7, t / 2, 0.6, 1.5, BLUE);
      if (towers === 1) archWindow(b, 0, floor + 4, t / 2, 0.5, 0.9, BLUE);
      b.at(0, 0, 0, (s * Math.PI) / 2, () => archWindow(b, 0, floor + 2.6, t / 2, 0.55, 1.3, BLUE));
    });
  }
  // A cross on one tower and a weathercock on the other.
  if (towers === 1) finials(b);

  // The sacristy leans on the chancel, with a door of its own.
  b.at(chancel.w / 2 + 1.1, 0, back - 2.6, 0, () => {
    footing(b, 2.5, 4.1, floor);
    b.box(2.2, 2.7, 3.8, LIME, 0, floor + 1.35, 0, 0.02).box(2.25, 0.6, 3.85, BLUE, 0, floor + 0.3, 0, 0.02);
    for (const z of [-1.9, 1.9]) b.triangles([-1.1, floor + 2.7, z, 1.1, floor + 2.7, z, -1.1, floor + 3.65, z], LIME, 0.02);
    b.slope([-1.15, floor + 3.8, -2.15], [0, 0, 4.3], [2.6, -1.12, 0], TILE);
    b.at(0, 0, 0, Math.PI / 2, () => {
      b.box(1.1, 2, 0.1, OCHRE, -0.85, floor + 1, 1.1).box(0.86, 1.86, 0.14, BLUE, -0.85, floor + 0.93, 1.1);
      for (const y of [0.45, 1, 1.5]) b.box(0.7, 0.08, 0.17, WHITE, -0.85, floor + y, 1.1);
      archWindow(b, 0.8, floor + 1, 1.1, 0.6, 1, BLUE);
      b.box(1.3, 0.3, 0.5, STONE[2], -0.85, 0.35, 1.4).box(1.5, 0.2, 0.5, STONE[0], -0.85, 0.1, 1.8);
    });
  });

  if (raised < 5) ramp(b, floor, front + 0.2);
  else steps(b, 3.4, floor, front + 0.2, 4);
  if (raised >= 6) for (const s of [-1, 1]) {
    flowerPot(b, s * 2.35, 0, front + 1.25, FLOWERS[s < 0 ? 0 : 1], 1.35);
  }
}

const NAVE_HALL = { w: M.w, h: M.h, rise: M.rise, back: M.back, front: M.front } as const;
const CHANCEL_HALL = { ...CHANCEL, front: M.back } as const;

/** The church at any moment of the building, with what lies around it. */
function rising(b: Brush, raised: number): void {
  const { floor, front } = M;
  if (raised >= 6) return matriz(b, raised);
  if (raised < 2) return openChurch(b, NAVE_HALL, CHANCEL_HALL, floor, { x: TOWER_X, z: TOWER_Z, w: M.tower }, (draw) => churchWindows(b, draw), raised);
  matriz(unpainted(b), raised);
  if (raised < 3) {
    for (const s of [-1, 1]) b.at(s * TOWER_X, 0, front + 0.4, 0, () => scaffold(b, 2.6, raised < 2.5 ? 2.6 : 5.4));
    pile(b, 'stone', -1.9, front + 1.4);
    pile(b, 'timber', 2, front + 1.4);
  } else if (raised < 4) {
    // The bells wait on the ground until there is a way to lift them.
    for (const [s, r] of [[-1, 0.6], [1, 0.5]] as const) b.at(s * TOWER_X, 0, front + 1.15, 0, () => { hoist(b, 2); b.at(0, 1.6, 0, 0, () => bell(b, r)); });
  } else if (raised < 5) {
    pile(b, 'slabs', -2.6, front + 1.1);
    pile(b, 'slabs', 2.6, front + 1.3);
    pile(b, 'stone', 4.4, front + 1.1);
  } else {
    b.at(TOWER_X, 0, front + 0.4, 0, () => scaffold(b, 2.6, 7.3));
    b.at(-M.w / 2 - 0.45, 0, 0.6, -Math.PI / 2, () => scaffold(b, 6.4, 4.4));
    pile(b, 'lime', -3.9, front + 1.2);
  }
}

/** Flowers over the door and paper flags, more of them for a better year. */
function garland(b: Brush, w: number, y: number, z: number, many: number): void {
  const n = Math.round(5 + many * 6);
  for (let i = 0; i < n; i++) {
    const a = (i / (n - 1)) * Math.PI;
    posy(b, Math.cos(a) * w, y + Math.sin(a) * w, z, FLOWERS[i % 4]!, 0.62);
  }
}

/** "Capela do largo": one room, a gable and a bell on its own frame. */
export const villageChapel: FeastPiece = {
  type: 'village-chapel',
  name: 'Capela do largo',
  width: 7.6,
  depth: 8.8,
  parts: (fill) => [
    { draw: chapel },
    { draw: (b) => chapelWindows(b, litWindow), as: 'glow', night: true },
    { draw: (b) => bell(b, 0.3), move: 'bell', pivot: CHAPEL_BELL },
    ...(fill > 0 ? [
      { draw: (b: Brush) => garland(b, 0.92, C.floor + 1.8, C.front + 0.16, fill) },
      { draw: (b: Brush) => { for (const s of [-1, 1]) bunting(b, [0, C.floor + C.h + 1.1, C.front + 0.2], [s * 3.4, 2.6, C.front + 1.2], 0.35, 0.34, 0.24); for (const s of [-1, 1]) b.post(0.05, 2.7, DARK_WOOD, s * 3.4, 0, C.front + 1.2); }, as: 'hanging' as const, sway: (x: number, y: number) => (y > 2.62 ? Math.sin(Math.min(1, Math.abs(x) / 3.4) * Math.PI) : 0) },
    ] : []),
  ],
  posts: [{ x: 0.95, y: 0, z: 4.6, turn: 0, role: 'priest', gesture: 'bless' }],
  lights: [[0, 1.6, 3.9]],
  entry: { x: 0, z: 4.6 },
};

/** "Igreja matriz": two towers with bells, a nave, a chancel and the sacristy. */
export const motherChurch: FeastPiece = {
  type: 'church',
  name: 'Igreja matriz',
  width: 11.4,
  depth: 20,
  parts: (fill, raised = 6) => [
    { draw: (b) => rising(b, raised) },
    ...(raised < 2 ? [] : [{ draw: (b: Brush) => churchWindows(b, litWindow), as: 'glow' as const, night: true }]),
    ...(raised < 4 ? [] : [
      { draw: (b: Brush) => bell(b, 0.6), move: 'bell' as const, pivot: [-TOWER_X, BELL_Y, TOWER_Z] as const },
      { draw: (b: Brush) => bell(b, 0.5), move: 'bell-late' as const, pivot: [TOWER_X, BELL_Y, TOWER_Z] as const },
    ]),
    ...(fill > 0 && raised >= 3 ? [
      { draw: (b: Brush) => garland(b, 1.28, M.floor + 2.2, M.front + 0.2, fill) },
      { draw: (b: Brush) => {
        for (const s of [-1, 1]) {
          bunting(b, [s * TOWER_X, M.floor + M.belfry, M.front + 0.6], [0, M.floor + M.h + 0.35, M.front + 0.45], 0.7, 0.42, 0.32);
          if (fill > 0.5) bunting(b, [s * TOWER_X, M.floor + M.h, M.front + 0.6], [0, M.floor + M.h - 0.75, M.front + 0.45], 0.4, 0.42, 0.32);
        }
      }, as: 'hanging' as const, sway: (x: number) => Math.sin(Math.min(1, Math.abs(x) / TOWER_X) * Math.PI) },
    ] : []),
  ],
  posts: [{ x: 0.6, y: 0, z: M.front + 2.35, turn: 0, role: 'priest', gesture: 'bless' }],
  lights: [[0, 2.4, 9.4]],
  entry: { x: 0, z: 10.2 },
};

/** A place to work on the church, in its own space. Some are up on the scaffold, with their foot at `from`. */
export interface BuilderSpot { readonly x: number; readonly y: number; readonly z: number; readonly turn: number; readonly from: { readonly x: number; readonly z: number }; readonly chore: 'hammer' | 'shovel' | 'reach' }

/** Where hands are useful at this moment of the building: the ones on the scaffold, then the ones on the ground. */
export function builderSpots(raised: number): { up: BuilderSpot[]; ground: BuilderSpot[] } {
  const up: BuilderSpot[] = [];
  const side = (s: number, z: number, y: number): void => { up.push({ x: s * 4.45, y, z, turn: (-s * Math.PI) / 2, from: { x: s * 6.2, z }, chore: 'hammer' }); };
  const before = (x: number, y: number): void => { up.push({ x, y, z: M.front + 0.75, turn: Math.PI, from: { x, z: 10.5 }, chore: 'hammer' }); };
  if (raised >= 0.5 && raised < 2) for (const z of [2.6, -1.2]) for (const s of [-1, 1]) side(s, z, raised < 1 ? 2.1 : 1.65);
  if (raised >= 2 && raised < 3) for (const s of [-1, 1]) before(s * TOWER_X - 0.4, raised < 2.5 ? 2.6 : 1.8);
  if (raised >= 5) { side(-1, 1.6, 2.2); before(TOWER_X - 0.4, 1.83); side(-1, -1, 2.2); }
  const ground = ([[-4.4, 10.7, Math.PI, 'hammer'], [4.3, 10.7, Math.PI, 'shovel'], [-6.4, 4.6, Math.PI / 2, 'shovel'], [6.4, 4.6, -Math.PI / 2, 'reach'], [-2.6, 10.8, Math.PI, 'reach'], [2.4, 10.8, Math.PI, 'hammer'], [-6.4, -3.4, Math.PI / 2, 'reach'], [6.4, 0.6, -Math.PI / 2, 'hammer'], [-6.4, 0.6, Math.PI / 2, 'hammer'], [6.4, -3.4, -Math.PI / 2, 'shovel']] as const)
    .map(([x, z, turn, chore]) => ({ x, y: 0, z, turn, chore, from: { x, z } }));
  return { up, ground };
}
