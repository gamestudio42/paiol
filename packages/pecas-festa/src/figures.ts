import * as THREE from 'three';
import { BLUE, CLOTH, DARK_WOOD, GOLD, GREEN, INSIDE, OCHRE, OLD_WOOD, PINK, RED, SKIN, STRAW, TEAL, WHITE, WOOD } from './colors';
import { disc, FLOWERS, lantern } from './props';
import type { Brush, Gesture, Kit, Role } from './types';

type Hold = 'viola' | 'accordion' | 'drum' | 'tambourine' | 'flag' | 'lantern' | 'staff' | 'candle' | 'book' | 'mallet' | 'banner';

interface Look {
  shirt: string;
  bottom: string;
  skin: string;
  hair: string;
  /** Length of a skirt or a cassock, from the hip. */
  skirt?: number;
  hat?: string;
  /** The folia's hats carry flowers and ribbons. */
  ribbons?: boolean;
  scarf?: string;
  apron?: string;
  beard?: string;
  /** A cotton costume of many patches and a mask, for the clowns of the folia. */
  clown?: { mask: string; beard: string; second: string };
  priest?: boolean;
  scale?: number;
  holds?: Hold;
}

const BLACK = '#2b2422';
const folia = (skin: string, bottom: string, holds: Hold, more: Partial<Look> = {}): Look => ({ shirt: '#f6efe0', bottom, skin, hair: '#1f1712', hat: STRAW[2], ribbons: true, holds, ...more });

const LOOKS: Readonly<Record<Role, Look>> = {
  'flag-bearer': folia(SKIN[1], '#4b6079', 'flag'),
  master: folia(SKIN[0], '#5a4632', 'viola', { beard: '#e9e4da', shirt: '#8fc0e0' }),
  violeiro: folia(SKIN[2], '#4b6079', 'viola', { shirt: '#f0d9a0' }),
  'second-viola': folia(SKIN[1], '#6b5a48', 'viola'),
  accordion: folia(SKIN[3], '#5a4632', 'accordion', { hair: '#7a4a28', shirt: '#e9a9a0' }),
  drummer: folia(SKIN[1], '#5d6b46', 'drum'),
  tambourine: folia(SKIN[0], '#4b6079', 'tambourine', { scale: 0.95, shirt: '#a8cfa0' }),
  'lantern-man': folia(SKIN[2], '#5a4632', 'lantern'),
  'red-clown': { shirt: RED, bottom: RED, skin: SKIN[1], hair: INSIDE, clown: { mask: '#f6e3b0', beard: '#d9c89e', second: GOLD }, holds: 'staff' },
  'green-clown': { shirt: GREEN, bottom: GREEN, skin: SKIN[2], hair: INSIDE, clown: { mask: '#e8743b', beard: '#5a3a24', second: PINK }, holds: 'staff' },
  'yellow-clown': { shirt: GOLD, bottom: GOLD, skin: SKIN[0], hair: INSIDE, clown: { mask: '#f6efe0', beard: '#8b7455', second: BLUE }, holds: 'staff', scale: 0.96 },
  priest: { shirt: WHITE, bottom: BLACK, skin: SKIN[3], hair: '#8a8078', skirt: 0.74, priest: true, holds: 'book' },
  auctioneer: { shirt: '#f6efe0', bottom: '#4a3a30', skin: SKIN[2], hair: '#241a14', hat: '#4a3a30', apron: '#8c3b32', beard: '#241a14', holds: 'mallet' },
  'stall-keeper': { shirt: '#f0d9a0', bottom: GREEN, skin: SKIN[0], hair: '#1f1712', skirt: 0.62, scarf: RED, apron: WHITE },
  cook: { shirt: '#8fc0e0', bottom: '#7a3b52', skin: SKIN[1], hair: '#1f1712', skirt: 0.62, scarf: WHITE, apron: WHITE },
  'candle-woman': { shirt: WHITE, bottom: '#6d5a86', skin: SKIN[1], hair: '#1f1712', skirt: 0.66, scarf: WHITE, holds: 'candle' },
  'candle-man': { shirt: '#e8e0cc', bottom: '#4a4038', skin: SKIN[2], hair: '#3a2a20', holds: 'candle' },
  'candle-child': { shirt: WHITE, bottom: '#8fb8d8', skin: SKIN[0], hair: '#1f1712', skirt: 0.5, holds: 'candle', scale: 0.74 },
  bearer: { shirt: '#f6efe0', bottom: '#4a4038', skin: SKIN[1], hair: '#1f1712', apron: '#a3392c' },
  'banner-woman': { shirt: WHITE, bottom: BLUE, skin: SKIN[2], hair: '#241a14', skirt: 0.68, scarf: '#8fc0e0', holds: 'banner' },
  neighbour: { shirt: PINK, bottom: '#f0d9a0', skin: SKIN[1], hair: '#1f1712', skirt: 0.62 },
  farmer: { shirt: TEAL, bottom: '#6b5a48', skin: SKIN[2], hair: '#241a14', hat: STRAW[2] },
};

const HAIR = ['#1f1712', '#1f1712', '#3a2a20', '#7a4a28'] as const;
const SHIRTS = ['#f6efe0', '#8fc0e0', '#e9a9a0', '#a8cfa0', '#f0d9a0', '#d98f5c'] as const;

function someoneElse(look: Look, variant: number): Look {
  if (!variant) return look;
  const skin = (SKIN.indexOf(look.skin as (typeof SKIN)[number]) + variant) % SKIN.length;
  // Costumes, vestments and white clothes for church stay as they are.
  const dressed = look.clown || look.priest || look.holds;
  return { ...look, skin: SKIN[skin]!, hair: HAIR[skin]!, shirt: dressed ? look.shirt : SHIRTS[(variant * 2 + look.bottom.charCodeAt(1)) % SHIRTS.length]! };
}

/** Height of the hip, and where the shoulders are above it. The same body as the family of the game. */
const HIP = 0.78;
const SHOULDER = { x: 0.24, y: 0.46 } as const;
const ARM = 0.265;

function head(b: Brush, look: Look): void {
  b.ball(0.15, look.skin, 0, 0.13, 0.01, [0.95, 1.08, 0.95], 1, 0.02);
  if (look.clown) {
    const { mask, beard, second } = look.clown;
    // The mask: a round face with a big nose, eyebrows and a beard of fur.
    b.ball(0.17, mask, 0, 0.14, 0.035, [1, 1.12, 0.92], 1, 0.03);
    for (const s of [-1, 1]) b.ball(0.034, INSIDE, s * 0.065, 0.175, 0.175, [1, 1.1, 0.5], 0, 0).box(0.09, 0.024, 0.03, INSIDE, s * 0.068, 0.235, 0.17).ball(0.035, RED, s * 0.105, 0.1, 0.155, [1, 1, 0.5], 0, 0);
    b.add(new THREE.ConeGeometry(0.036, 0.15, 5).rotateX(Math.PI / 2 + 0.25).translate(0, 0.13, 0.235), RED).box(0.1, 0.024, 0.03, RED, 0, 0.05, 0.175);
    for (let i = 0; i < 9; i++) { const a = -1.3 + i * 0.325; b.add(new THREE.ConeGeometry(0.05, 0.3 - Math.abs(a) * 0.06, 4).rotateX(Math.PI).translate(Math.sin(a) * 0.14, -0.06 + Math.abs(a) * 0.04, Math.cos(a) * 0.13 + 0.03), beard, 0.08); }
    // A tall paper hat with rings of colour.
    for (let i = 0; i < 5; i++) b.add(new THREE.CylinderGeometry(0.175 * (1 - (i + 1) / 5.6), 0.175 * (1 - i / 5.6), 0.125, 8).translate(0, 0.31 + i * 0.125, -0.01), i % 2 ? second : look.shirt, 0.03);
    b.ball(0.07, WHITE, 0, 0.93, -0.01, [1, 1, 1], 0, 0.06);
    for (let i = 0; i < 6; i++) b.ball(0.042, i % 2 ? WHITE : second, Math.cos(i * 1.05) * 0.18, 0.27, Math.sin(i * 1.05) * 0.18, [1, 1, 1], 0);
    return;
  }
  b.ball(0.165, look.scarf ?? look.hair, 0, 0.17, -0.035, [1, 0.95, 0.95], 1, 0.04);
  for (const s of [-1, 1]) b.ball(0.018, INSIDE, s * 0.055, 0.15, 0.142, [1, 1.2, 0.5], 0, 0);
  if (look.skirt && !look.scarf && !look.priest) b.ball(0.085, look.hair, 0, 0.2, -0.19, [1, 1, 1], 1, 0.04);
  if (look.beard) b.ball(0.1, look.beard, 0, 0.03, 0.085, [1, 0.9, 0.7], 1, 0.05);
  if (!look.hat) return;
  const band = look.ribbons ? RED : '#a3392c';
  b.add(new THREE.CylinderGeometry(0.33, 0.35, 0.03, 10).translate(0, 0.23, 0), look.hat).add(new THREE.CylinderGeometry(0.13, 0.17, 0.15, 8).translate(0, 0.31, 0), look.hat).add(new THREE.CylinderGeometry(0.172, 0.176, 0.045, 8).translate(0, 0.26, 0), band);
  if (!look.ribbons) return;
  for (let i = 0; i < 8; i++) b.ball(0.05, FLOWERS[i % 4]!, Math.cos(i * 0.785) * 0.2, 0.275, Math.sin(i * 0.785) * 0.2, [1, 0.8, 1], 0);
  // Ribbons fall behind the shoulders.
  for (let i = 0; i < 6; i++) { const x = (i - 2.5) * 0.09; b.triangles([x - 0.034, 0.24, -0.32, x + 0.034, 0.24, -0.32, x + 0.04, -0.34 - (i % 2) * 0.08, -0.25, x - 0.034, 0.24, -0.32, x + 0.04, -0.34 - (i % 2) * 0.08, -0.25, x - 0.028, -0.34 - (i % 2) * 0.08, -0.25], CLOTH[(i * 5) % 6]!, 0.02); }
}

function trunk(b: Brush, look: Look): void {
  const { clown, skirt } = look;
  b.add(new THREE.CylinderGeometry(clown ? 0.24 : 0.21, clown ? 0.25 : 0.17, 0.52, 7).scale(1, 1, 0.76).translate(0, 0.26, 0), look.shirt).post(0.06, 0.1, look.skin, 0, 0.5, 0);
  if (skirt) b.add(new THREE.CylinderGeometry(0.17, look.priest ? 0.27 : 0.33, skirt, 9).translate(0, 0.03 - skirt / 2, 0), look.bottom);
  if (look.apron && skirt) b.box(0.27, 0.42, 0.03, look.apron, 0, -0.2, 0.235).box(0.36, 0.05, 0.29, look.apron, 0, 0.03, 0);
  else if (look.apron) b.box(0.4, 0.09, 0.31, look.apron, 0, 0.03, 0);
  if (look.priest) {
    // Surplice and a stole with crosses.
    b.add(new THREE.CylinderGeometry(0.2, 0.26, 0.34, 9).translate(0, -0.1, 0), WHITE);
    for (const s of [-1, 1]) b.box(0.065, 0.62, 0.03, OCHRE, s * 0.075, 0.16, 0.2).box(0.05, 0.05, 0.035, RED, s * 0.075, -0.08, 0.205);
  }
  if (look.ribbons) {
    // A sash across the chest.
    b.triangles([-0.2, 0.47, 0.16, -0.11, 0.49, 0.17, 0.2, 0.06, 0.16, -0.2, 0.47, 0.16, 0.2, 0.06, 0.16, 0.14, 0.02, 0.17], RED, 0.02).box(0.37, 0.06, 0.29, RED, 0, 0.03, 0);
    b.ball(0.06, GOLD, 0.15, 0.4, 0.15, [1, 1, 0.6], 0);
  }
  if (clown) {
    for (let i = 0; i < 14; i++) b.ball(0.06, i % 2 ? clown.second : WHITE, Math.sin(i * 0.9) * 0.23, 0.05 + (i % 4) * 0.12, Math.cos(i * 0.9) * 0.18, [1, 1, 1], 0, 0.02);
    b.add(new THREE.CylinderGeometry(0.22, 0.34, 0.24, 9).translate(0, -0.06, 0), clown.second);
    for (let i = 0; i < 10; i++) b.ball(0.05, i % 2 ? WHITE : look.shirt, Math.cos(i * 0.628) * 0.33, -0.17, Math.sin(i * 0.628) * 0.33, [1, 1, 1], 0);
    b.add(new THREE.TorusGeometry(0.16, 0.05, 5, 9).rotateX(Math.PI / 2).translate(0, 0.51, 0), WHITE);
    disc(b, 0.035, 0.05, GOLD, 0, 0.42, 0.21, 6);
  }
}

/** The flag of the kings: painted cloth, paper flowers around it and ribbons at its foot. */
function kingsFlag(b: Brush): void {
  const y = 1.42;
  b.box(0.92, 0.98, 0.025, '#8fc0e0', 0, y, 0, 0.02);
  for (const z of [-1, 1]) {
    ([[-0.25, RED, SKIN[1]], [0, '#7f5a94', SKIN[3]], [0.25, GREEN, SKIN[2]]] as const).forEach(([x, robe, skin], i) => {
      b.triangles([x - 0.13, y - 0.38, z * 0.022, x + 0.13, y - 0.38, z * 0.022, x, y + 0.08, z * 0.022], robe, 0.01).ball(0.06, skin, x, y + 0.08, z * 0.02, [1, 1.1, 0.35], 1, 0);
      for (const k of [-1, 0, 1]) b.triangles([x + k * 0.045 - 0.022, y + 0.135, z * 0.024, x + k * 0.045 + 0.022, y + 0.135, z * 0.024, x + k * 0.045, y + 0.21, z * 0.024], GOLD, 0);
      b.ball(0.028, GOLD, x, y - 0.12, z * 0.03, [1, 1, 0.5], 0, i * 0.01);
    });
    b.box(0.92, 0.12, 0.01, '#7fae58', 0, y - 0.43, z * 0.016, 0.02);
    for (let i = 0; i < 4; i++) b.at(0.27, y + 0.35, z * 0.024, 0, () => b.add(new THREE.PlaneGeometry(0.03, 0.2).rotateZ((i * Math.PI) / 4), GOLD, 0));
    b.triangles([0.27, y + 0.37, z * 0.023, 0.27, y + 0.32, z * 0.023, -0.18, y + 0.42, z * 0.023], '#ffe27a', 0);
  }
  const rim = (n: number, at: (u: number) => readonly [number, number]): void => { for (let i = 0; i < n; i++) { const [x, py] = at(i / (n - 1)); b.ball(0.062, FLOWERS[i % 4]!, x, py, 0, [1, 1, 0.8], 0); } };
  rim(8, (u) => [-0.47 + u * 0.94, y + 0.5]);
  for (const s of [-1, 1]) rim(8, (u) => [s * 0.47, y - 0.48 + u * 0.9]);
  for (let i = 0; i < 11; i++) { const x = -0.44 + i * 0.088; const low = y - 0.92 - (i % 3) * 0.08; b.triangles([x - 0.034, y - 0.48, 0, x + 0.034, y - 0.48, 0, x + 0.04, low, 0.02, x - 0.034, y - 0.48, 0, x + 0.04, low, 0.02, x - 0.028, low, 0.02], CLOTH[(i * 5 + 1) % 6]!, 0.02); }
}

function churchBanner(b: Brush): void {
  b.box(0.8, 1, 0.025, WHITE, 0, 1.45, 0, 0.02).box(0.8, 0.08, 0.035, GOLD, 0, 1.91, 0);
  for (let i = 0; i < 4; i++) b.triangles([-0.4 + i * 0.2, 0.95, 0, -0.2 + i * 0.2, 0.95, 0, -0.3 + i * 0.2, 0.75, 0], i % 2 ? GOLD : BLUE, 0.02);
  for (const z of [-1, 1]) {
    b.triangles([-0.2, 1.1, z * 0.02, 0.2, 1.1, z * 0.02, 0, 1.68, z * 0.02], BLUE, 0.01).ball(0.075, SKIN[2], 0, 1.64, z * 0.015, [1, 1.15, 0.35], 1, 0);
    b.add(new THREE.TorusGeometry(0.14, 0.018, 4, 12).translate(0, 1.65, z * 0.018), GOLD);
  }
}

/** Things held against the body, drawn from the hip up. */
function held(b: Brush, holds: Hold): void {
  switch (holds) {
    case 'viola':
      b.at(-0.09, 0.15, 0.27, 0, () => {
        const lean = (g: THREE.BufferGeometry): THREE.BufferGeometry => g.rotateZ(-1.12);
        b.add(lean(new THREE.CylinderGeometry(0.165, 0.165, 0.09, 12).rotateX(Math.PI / 2).translate(0, -0.08, 0)), '#c9803a').add(lean(new THREE.CylinderGeometry(0.125, 0.125, 0.09, 12).rotateX(Math.PI / 2).translate(0, 0.13, 0)), '#c9803a');
        b.add(lean(new THREE.CylinderGeometry(0.052, 0.052, 0.02, 9).rotateX(Math.PI / 2).translate(0, 0.07, 0.05)), INSIDE, 0).add(lean(new THREE.BoxGeometry(0.1, 0.022, 0.025).translate(0, -0.12, 0.055)), INSIDE, 0);
        b.add(lean(new THREE.BoxGeometry(0.05, 0.42, 0.035).translate(0, 0.43, 0.02)), DARK_WOOD).add(lean(new THREE.BoxGeometry(0.075, 0.13, 0.03).translate(0, 0.69, 0.01)), INSIDE);
        b.add(lean(new THREE.BoxGeometry(0.022, 0.72, 0.008).translate(0, 0.24, 0.062)), '#f3e6c4', 0);
        const end = new THREE.Vector3(0, 0.62, 0).applyAxisAngle(new THREE.Vector3(0, 0, 1), -1.12);
        (['#d8342b', '#f0c23b', '#3f6fb0'] as const).forEach((c, i) => b.triangles([end.x + i * 0.03, end.y, 0.03, end.x + i * 0.03 + 0.035, end.y, 0.03, end.x + i * 0.04, end.y - 0.3, 0.06], c, 0));
      });
      return;
    case 'drum':
      b.add(new THREE.CylinderGeometry(0.25, 0.25, 0.3, 11).rotateX(0.25).translate(0, 0.02, 0.4), BLUE);
      for (const y of [-0.15, 0.15]) b.add(new THREE.CylinderGeometry(0.265, 0.265, 0.045, 11).translate(0, y, 0).rotateX(0.25).translate(0, 0.02, 0.4), WOOD[0]);
      b.add(new THREE.CylinderGeometry(0.235, 0.235, 0.02, 11).translate(0, 0.175, 0).rotateX(0.25).translate(0, 0.02, 0.4), '#f3e6c4');
      for (let i = 0; i < 11; i++) { const a = i * 0.571; b.at(0, 0.02, 0.4, 0, () => b.beam([Math.cos(a) * 0.255, -0.13, Math.sin(a) * 0.255 - 0.03], [Math.cos(a + 0.28) * 0.255, 0.13, Math.sin(a + 0.28) * 0.255 + 0.03], 0.01, WHITE, 3)); }
      b.beam([-0.2, 0.47, 0.13], [0.24, 0.12, 0.33], 0.02, RED, 4);
      return;
    case 'flag':
    case 'banner':
      b.beam([0, -0.25, 0.36], [0, 2.02, 0.36], 0.022, WOOD[2]).beam([-0.5, 1.92, 0.36], [0.5, 1.92, 0.36], 0.018, WOOD[1]).ball(0.055, GOLD, 0, 2.06, 0.36);
      return;
    case 'lantern':
      b.beam([0, -0.5, 0.34], [0, 1.45, 0.34], 0.022, OLD_WOOD[2]).beam([0, 1.45, 0.34], [0, 1.45, 0.62], 0.018, OLD_WOOD[2]);
      return;
    default:
  }
}

/** Half of the accordion: the right one is still, the left one opens. */
function accordionSide(b: Brush, s: -1 | 1): void {
  b.box(0.09, 0.32, 0.2, RED, s * 0.05, 0, 0).box(0.03, 0.34, 0.22, GOLD, s * 0.09, 0, 0).box(0.02, 0.22, 0.06, WHITE, s * 0.105, 0, 0.06);
}

/** What a hand holds. The hand is at 0,0,0 and the arm comes from above. */
function inHand(b: Brush, holds: Hold, clown?: Look['clown']): void {
  if (holds === 'staff') {
    b.beam([0, -0.32, 0.1], [0, 0.78, 0.36], 0.026, WOOD[2]);
    for (let i = 0; i < 4; i++) b.triangles([0, 0.74, 0.35, 0.05, 0.72, 0.35, 0.1 - i * 0.05, 0.36, 0.3 + (i % 2) * 0.16], CLOTH[(i * 5) % 6]!, 0.02);
    b.ball(0.05, clown?.second ?? RED, 0, 0.79, 0.365, [1, 1, 1], 0);
  } else if (holds === 'mallet') b.beam([0, -0.02, -0.06], [0, 0.02, 0.24], 0.017, WOOD[2], 4).beam([-0.075, 0.02, 0.24], [0.075, 0.02, 0.24], 0.045, DARK_WOOD, 6);
  else if (holds === 'book') b.box(0.2, 0.035, 0.26, '#8c2f2a', 0.04, -0.02, 0.08).box(0.18, 0.03, 0.24, WHITE, 0.045, 0.004, 0.08);
  else if (holds === 'tambourine') b.add(new THREE.CylinderGeometry(0.17, 0.17, 0.05, 11).rotateX(1.2).translate(0, 0.02, 0.12), WOOD[2]).add(new THREE.CylinderGeometry(0.145, 0.145, 0.06, 11).rotateX(1.2).translate(0, 0.02, 0.12), '#f3e6c4');
  else if (holds === 'drum') b.beam([0, 0, -0.02], [0, -0.03, 0.24], 0.013, WOOD[2], 4).ball(0.026, WOOD[0], 0, -0.03, 0.25, [1, 1, 1], 0);
}

const down = new THREE.Vector3(0, -1, 0);
const reach = new THREE.Vector3();
const bend = new THREE.Vector3();
const elbow = new THREE.Vector3();
const inverse = new THREE.Quaternion();

/** A small jointed figure in the proportions of the family of the game, with elbows, so that it can hold things. Front is +z. */
export class Figure {
  readonly root = new THREE.Group();
  private readonly torso = new THREE.Group();
  private readonly head = new THREE.Group();
  private readonly legs: THREE.Group[] = [];
  private readonly arms: { upper: THREE.Group; fore: THREE.Group }[] = [];
  private bellows: { middle: THREE.Mesh; left: THREE.Mesh } | null = null;

  /** The shoulder that carries: -1 is the right one. */
  carries: -1 | 1 = -1;

  /** Another `variant` is another person of the same role: skin, hair and shirt change. */
  constructor(readonly role: Role, kit: Kit, variant = 0) {
    const look = someoneElse(LOOKS[role], variant);
    let seed = role.length * 7 + variant;
    const mesh = (draw: (b: Brush) => void, material: THREE.Material = kit.paint): THREE.Mesh => {
      const b = kit.brush(++seed);
      draw(b);
      const m = new THREE.Mesh(b.geometry(), material);
      m.castShadow = m.receiveShadow = material === kit.paint;
      return m;
    };
    const { clown } = look;
    for (const s of [-1, 1]) {
      const leg = new THREE.Group();
      leg.add(mesh((b) => {
        b.box(clown ? 0.17 : 0.13, HIP, clown ? 0.18 : 0.14, look.skirt && !look.priest ? look.skin : clown && s > 0 ? clown.second : look.bottom, 0, -HIP / 2, 0);
        b.box(0.13, 0.075, 0.23, clown || look.priest ? INSIDE : look.skin, 0, 0.037 - HIP, 0.05);
      }));
      leg.position.set(s * 0.09, HIP, 0);
      this.legs.push(leg);
      this.root.add(leg);
    }
    this.torso.add(mesh((b) => { trunk(b, look); if (look.holds) held(b, look.holds); }));
    this.torso.position.y = HIP;
    this.root.add(this.torso);
    this.head.add(mesh((b) => head(b, look)));
    this.head.position.y = 0.58;
    this.torso.add(this.head);

    for (const s of [-1, 1] as const) {
      const upper = new THREE.Group();
      const fore = new THREE.Group();
      const sleeve = clown && s > 0 ? clown.second : look.shirt;
      upper.add(mesh((b) => b.box(clown ? 0.14 : 0.1, ARM + 0.03, clown ? 0.14 : 0.105, sleeve, 0, -ARM / 2, 0)), fore);
      fore.add(mesh((b) => {
        b.box(0.08, ARM, 0.085, clown || look.priest ? sleeve : look.skin, 0, -ARM / 2, 0).ball(0.052, look.skin, 0, -ARM, 0, [1, 1, 1], 0);
        const free = look.holds && ['viola', 'accordion', 'flag', 'banner', 'lantern', 'candle'].includes(look.holds);
        const which = look.holds === 'drum' || (look.holds === 'book' || look.holds === 'tambourine' ? s > 0 : s < 0);
        if (look.holds && !free && which) b.at(0, -ARM, 0, 0, () => inHand(b, look.holds!, clown));
      }));
      fore.position.y = -ARM;
      upper.position.set(s * SHOULDER.x, SHOULDER.y, 0);
      this.arms.push({ upper, fore });
      this.torso.add(upper);
    }

    if (look.holds === 'flag' || look.holds === 'banner') {
      const cloth = mesh(look.holds === 'flag' ? kingsFlag : churchBanner, kit.hanging);
      const p = cloth.geometry.getAttribute('position');
      cloth.geometry.setAttribute('sway', new THREE.Float32BufferAttribute(Array.from({ length: p.count }, (_, i) => Math.max(0, 1.95 - p.getY(i)) ** 1.5 * 0.7), 1));
      cloth.geometry.setAttribute('leaf', new THREE.Float32BufferAttribute(new Float32Array(p.count), 1));
      cloth.position.z = 0.36;
      cloth.castShadow = true;
      this.torso.add(cloth);
    } else if (look.holds === 'lantern') this.torso.add(mesh((b) => lantern(b, 0, 1.45, 0.6, '#ffd27a'), kit.glow ?? kit.paint));
    else if (look.holds === 'candle') {
      this.torso.add(mesh((b) => { b.box(0.045, 0.24, 0.045, WHITE, 0, 0.34, 0.36); disc(b, 0.075, 0.09, '#f0d9a0', 0, 0.42, 0.36, 7, 0.03).ball(0.036, '#ffc642', 0, 0.52, 0.36, [0.8, 1.6, 0.8], 0); }, kit.glow ?? kit.paint));
    } else if (look.holds === 'accordion') {
      const left = mesh((b) => accordionSide(b, 1));
      const right = mesh((b) => accordionSide(b, -1));
      const middle = mesh((b) => { for (let i = 0; i < 6; i++) b.box(0.17, 0.29 + (i % 2) * 0.03, 0.17 + (i % 2) * 0.03, i % 2 ? WHITE : '#8c2f2a', (i + 0.5) / 6, 0, 0); });
      for (const m of [left, right, middle]) m.position.set(-0.13, 0.17, 0.3);
      this.bellows = { middle, left };
      this.torso.add(left, right, middle);
    }
    this.root.scale.setScalar(look.scale ?? 1.06);
  }

  /** Bends one arm so that its hand is at a point, measured from the hip. `side` -1 is the right arm. */
  private hand(side: -1 | 1, x: number, y: number, z: number, out = 0.5): void {
    const { upper, fore } = this.arms[side < 0 ? 0 : 1]!;
    reach.set(x - side * SHOULDER.x, y - SHOULDER.y, z);
    const far = Math.min(reach.length(), ARM * 2 - 0.002);
    reach.normalize();
    bend.set(side * out, -0.8, -0.45);
    bend.addScaledVector(reach, -bend.dot(reach)).normalize();
    const along = far / 2;
    elbow.copy(reach).multiplyScalar(along).addScaledVector(bend, Math.sqrt(ARM * ARM - along * along));
    reach.multiplyScalar(far).sub(elbow).normalize();
    upper.quaternion.setFromUnitVectors(down, elbow.normalize());
    fore.quaternion.setFromUnitVectors(down, reach.applyQuaternion(inverse.copy(upper.quaternion).invert()));
  }

  /** `step` is 0 standing and 1 walking; what is played goes on. */
  pose(gesture: Gesture, t: number, step = 0): void {
    const stride = Math.sin(t * 7.2) * 0.45 * step;
    const { torso, head: face } = this;
    this.legs.forEach((leg, i) => leg.rotation.set(i ? stride : -stride, 0, 0));
    this.root.children.forEach((child) => { child.position.y = HIP; });
    torso.rotation.set(0.03 * step, 0, 0);
    face.rotation.set(0, Math.sin(t * 0.43) * 0.22, 0);
    const swing = Math.sin(t * 2.6);
    switch (gesture) {
      case 'stand':
        this.hand(-1, -0.3, -0.03 + Math.abs(stride) * 0.1, 0.05 + stride * 0.5, 0.2);
        this.hand(1, 0.3, -0.03 + Math.abs(stride) * 0.1, 0.05 - stride * 0.5, 0.2);
        torso.rotation.y = Math.sin(t * 0.3) * 0.12;
        break;
      case 'play':
        this.hand(-1, -0.07, 0.2 + Math.sin(t * 11) * 0.055, 0.36, 1);
        this.hand(1, 0.33 + Math.sin(t * 1.3) * 0.05, 0.36 + Math.sin(t * 1.3) * 0.025, 0.33);
        torso.rotation.set(0.04, swing * 0.07, swing * 0.035);
        face.rotation.set(0.12, 0.2 + swing * 0.12, swing * 0.05);
        break;
      case 'squeeze': {
        const open = 0.24 + Math.sin(t * 2.6) * 0.14;
        if (this.bellows) {
          this.bellows.middle.scale.x = open;
          this.bellows.left.position.x = -0.13 + open;
        }
        this.hand(-1, -0.26, 0.17, 0.32, 1);
        this.hand(1, -0.13 + open + 0.13, 0.17, 0.32, 1);
        torso.rotation.set(0, swing * 0.08, swing * 0.04);
        face.rotation.set(0.08, 0.15, swing * 0.06);
        break;
      }
      case 'beat': {
        const beat = t * 5.2;
        this.hand(-1, -0.13, 0.28 + Math.abs(Math.sin(beat)) * 0.17, 0.26, 1);
        this.hand(1, 0.13, 0.28 + Math.max(0, Math.sin(beat * 2 + 1)) * 0.1, 0.26, 1);
        torso.rotation.z = Math.sin(beat) * 0.03;
        break;
      }
      case 'shake':
        this.hand(1, 0.16, 0.42 + Math.sin(t * 5.2) * 0.04, 0.33);
        this.hand(-1, -0.02 - Math.max(0, Math.sin(t * 10.4)) * 0.12, 0.42, 0.42, 1);
        torso.rotation.set(0, swing * 0.12, swing * 0.05);
        break;
      case 'flag':
        this.hand(-1, 0, 0.13, 0.34, 1);
        this.hand(1, 0, 0.36, 0.34, 1);
        torso.rotation.x = 0.02 + Math.sin(t * 1.3) * 0.02;
        break;
      case 'dance': {
        // Hops from one foot to the other, staff in the air, turning as they go.
        const hop = Math.abs(Math.sin(t * 5.2));
        const s = Math.sin(t * 5.2) > 0 ? 1 : 0;
        this.legs.forEach((leg, i) => { leg.rotation.x = i === s ? -hop * 0.95 : hop * 0.2; });
        this.root.children.forEach((child) => { child.position.y = HIP + hop * 0.13; });
        torso.rotation.set(0.1, Math.sin(t * 2.6) * 0.45, Math.sin(t * 5.2) * 0.13);
        face.rotation.set(-0.05, Math.sin(t * 1.9) * 0.4, Math.sin(t * 5.2) * 0.14);
        this.hand(-1, -0.42, 0.62 + Math.sin(t * 5.2) * 0.14, 0.18, 1);
        this.hand(1, 0.44, 0.42 + Math.cos(t * 5.2) * 0.2, 0.12, 1);
        break;
      }
      case 'call': {
        const strike = (t * 0.45) % 1;
        this.hand(-1, -0.3, strike < 0.2 ? 0.2 + Math.abs(Math.sin(strike * 47)) * 0.3 : 0.45, 0.36, 1);
        this.hand(1, 0.42, 0.72 + swing * 0.1, 0.22, 1);
        torso.rotation.y = Math.sin(t * 0.8) * 0.4;
        face.rotation.set(-0.12, Math.sin(t * 0.8) * 0.3, 0);
        break;
      }
      case 'clap': {
        const gap = 0.05 + Math.abs(Math.sin(t * 5.2)) * 0.13;
        this.hand(-1, -gap, 0.36, 0.34, 1);
        this.hand(1, gap, 0.36, 0.34, 1);
        torso.rotation.z = swing * 0.05;
        break;
      }
      case 'sing':
      case 'candle':
        this.hand(-1, -0.035, 0.27, 0.35, 1);
        this.hand(1, 0.035, 0.31, 0.35, 1);
        face.rotation.set(-0.06, swing * 0.06, 0);
        break;
      case 'bless': {
        const u = (t * 0.35) % 1;
        this.hand(-1, -0.12 + (u > 0.5 ? Math.sin(u * 12.57) * 0.13 : 0), 0.62 + (u < 0.5 ? Math.sin(u * 12.57) * 0.1 : 0), 0.38, 1);
        this.hand(1, 0.17, 0.24, 0.32, 0.8);
        face.rotation.set(0.08, 0, 0);
        break;
      }
      case 'serve':
        this.hand(-1, -0.2 + swing * 0.08, 0.24, 0.4, 0.7);
        this.hand(1, 0.18, 0.24 + Math.sin(t * 1.3) * 0.05, 0.4, 0.7);
        torso.rotation.set(0.12, Math.sin(t * 0.7) * 0.22, 0);
        face.rotation.set(0.14, 0, 0);
        break;
      case 'carry':
        this.hand(this.carries, this.carries * 0.15, 0.6, 0.24, 1);
        this.hand(this.carries < 0 ? 1 : -1, this.carries * -0.31, 0, 0.05 - stride * 0.4, 0.2);
        break;
    }
  }

  /** What this role does with its hands when nobody says otherwise. */
  static gestureOf(role: Role): Gesture {
    switch (LOOKS[role].holds) {
      case 'viola': return 'play';
      case 'accordion': return 'squeeze';
      case 'drum': return 'beat';
      case 'tambourine': return 'shake';
      case 'flag': case 'banner': case 'lantern': return 'flag';
      case 'staff': return 'dance';
      case 'candle': return 'candle';
      case 'book': return 'bless';
      case 'mallet': return 'call';
      default: return role === 'bearer' ? 'carry' : 'stand';
    }
  }
}
/** Height of the shoulders, for whoever draws something carried on them. */
export const SHOULDERS = (HIP + SHOULDER.y + 0.08) * 1.06;
