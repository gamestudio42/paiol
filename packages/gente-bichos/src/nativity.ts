import * as THREE from 'three';
import { Beast } from './beast';
import type { BeastGesture } from './beast';
import { Bird } from './bird';
import { Clay } from './clay';
import { GOLD, GREEN, HAIR, OCHRE, OLD_WOOD, RED, SKIN, STRAW, WHITE, WOOD } from './colors';
import type { Gesture } from './gestures';
import type { Look } from './looks';
import { Person } from './person';
import type { Extra } from './person';
import { BONE } from './rig';
import { still } from './still';
import { stuff } from './tools';

/** The images are this much smaller than people. */
const SMALL = 0.235;

type Gift = 'chest' | 'censer' | 'jar';

/** A cloak from the shoulders down, open at the front, and what makes a king a king. */
const dressedUp = (name: string, cloak: string, long: number, king?: { crown: string; gift: Gift }): Extra => ({
  key: `nativity ${name}`,
  draw(c, rig) {
    const top = rig.hip + rig.shoulder.y + 0.05;
    c.skin(BONE.chest, () => {
      c.sheet((u, v) => {
        const a = Math.PI + (u - 0.5) * 3.7;
        const r = 0.15 + Math.min(1, v * 3) * 0.075 + v * 0.13;
        return [Math.sin(a) * r * 1.12, top - v * long, Math.cos(a) * r - 0.01];
      }, 9, 4, cloak, 0.05);
      if (king) c.loft([{ at: [0, top - 0.03, 0], w: 0.2, f: 0.15 }, { at: [0, top + 0.03, 0], w: 0.12, f: 0.11 }], 10, WHITE, { open: 'both', vary: 0.08 });
    });
    if (!king) return;
    const k = rig.head;
    const brow = rig.hip + rig.neck + 0.225 * k;
    c.skin(BONE.head, () => {
      c.loft([{ at: [0, brow, 0], w: 0.138 * k, f: 0.138 * k }, { at: [0, brow + 0.07 * k, 0], w: 0.148 * k, f: 0.148 * k }], 10, king.crown, { open: 'both' });
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        const [x, z] = [Math.sin(a) * 0.15 * k, Math.cos(a) * 0.15 * k];
        c.beam([x, brow + 0.06 * k, z], [x * 1.12, brow + 0.17 * k, z * 1.12], 0.03, king.crown, 4, 0.004).ball(0.017, i % 2 ? RED : GREEN, x * 1.06, brow + 0.035 * k, z * 1.06, [1, 1, 1], 0);
      }
    });
    c.skin(BONE.chest, () => {
      const [y, z] = [rig.hip + 0.27, 0.3];
      if (king.gift === 'chest') c.box(0.19, 0.11, 0.13, OCHRE, 0, y, z).box(0.2, 0.05, 0.14, GOLD, 0, y + 0.075, z).box(0.035, 0.05, 0.02, RED, 0, y + 0.04, z + 0.07);
      else if (king.gift === 'jar') c.loft([{ at: [0, y - 0.07, z], w: 0.05, f: 0.05 }, { at: [0, y + 0.02, z], w: 0.085, f: 0.085 }, { at: [0, y + 0.1, z], w: 0.035, f: 0.035 }, { at: [0, y + 0.13, z], w: 0.055, f: 0.055 }], 8, '#8fc0e0').ball(0.03, GOLD, 0, y + 0.15, z, [1, 1, 1], 0);
      else c.loft([{ at: [0, y - 0.05, z], w: 0.045, f: 0.045 }, { at: [0, y + 0.03, z], w: 0.09, f: 0.09 }, { at: [0, y + 0.06, z], w: 0.08, f: 0.08 }, { at: [0, y + 0.14, z], w: 0.012, f: 0.012 }], 8, GOLD);
    });
  },
});

const robe = (skin: string, top: string, bottom: string, more: Partial<Look>): Look => ({ body: 'man', skin, hair: HAIR.black, cut: 'round', top, bottom, skirt: 0.72, collar: 'closed', sleeves: 'long', feet: 'bare', ...more });

interface Image { readonly look: Look; readonly extra?: Extra; readonly does: Gesture; readonly at: readonly [x: number, z: number, turn: number]; readonly holds?: 'goad' }
const IMAGES: readonly Image[] = [
  // Mary on her knees and Joseph with his staff, one on each side of the manger.
  { look: { body: 'woman', skin: SKIN.brown, hair: HAIR.black, cut: 'tail', top: '#f3b8c0', bottom: '#f3b8c0', skirt: 0.66, sleeves: 'long', collar: 'closed', scarf: { color: '#3f6fb0', kind: 'back' }, feet: 'bare' }, extra: dressedUp('mary', '#3f6fb0', 0.72), does: 'kneel', at: [-0.27, 0.14, 0.95] },
  { look: robe(SKIN.tan, '#a9774a', '#a9774a', { beard: 'full', hair: HAIR.dark, belt: '#5a3a24' }), extra: dressedUp('joseph', '#7a4f2c', 0.95), does: 'rest', at: [0.27, 0.1, -0.75], holds: 'goad' },
  // The three kings come from three parts of the world. The first is already on his knees.
  { look: robe(SKIN.light, '#7f5a94', '#5d3f73', { beard: 'full', hair: HAIR.white, old: true }), extra: dressedUp('melchior', '#d8342b', 0.62, { crown: GOLD, gift: 'chest' }), does: 'kneel', at: [-0.47, 0.42, 2.05] },
  { look: robe(SKIN.ebony, WHITE, '#1c8a7a', { nose: 'broad', beard: 'goatee' }), extra: dressedUp('balthazar', '#e6b04a', 1.02, { crown: GOLD, gift: 'jar' }), does: 'carry', at: [-0.8, 0.22, 1.45] },
  { look: robe(SKIN.brown, '#e8743b', '#8c3b52', { beard: 'full', hair: HAIR.dark, nose: 'long' }), extra: dressedUp('caspar', GREEN, 1.02, { crown: GOLD, gift: 'censer' }), does: 'carry', at: [0.82, 0.12, -1.3] },
  // A shepherd dressed like the people of the place.
  { look: { body: 'man', skin: SKIN.dark, hair: HAIR.black, cut: 'crop', top: '#f6efe0', bottom: '#4b6079', legs: 'rolled', sleeves: 'rolled', collar: 'open', nose: 'broad', hat: { color: STRAW[2], kind: 'straw', band: RED }, feet: 'bare' }, does: 'talk', at: [0.53, 0.34, -2.2] },
];

const FLOCK: readonly (readonly [kind: 'ox' | 'donkey' | 'sheep', coat: number, young: boolean, does: BeastGesture, x: number, z: number, turn: number])[] = [
  ['ox', 0, false, 'lie', -0.34, -0.14, 0.9],
  ['donkey', 0, false, 'stand', 0.42, -0.16, -0.7],
  ['sheep', 0, false, 'lie', 0.72, 0.46, -2.0],
  ['sheep', 0, true, 'stand', 0.2, 0.48, 2.9],
];

function manger(c: Clay): void {
  for (const x of [-0.42, 0.42]) for (const s of [-1, 1]) c.beam([x, 0, -s * 0.2], [x, 0.52, s * 0.2], 0.024, WOOD[1], 5);
  for (const s of [-1, 1]) c.sheet((u, v) => [(u - 0.5) * 1.02, 0.2 + v * 0.24, s * (0.05 + v * 0.18)], 1, 2, OLD_WOOD[0], 0.08);
  c.loft([{ at: [-0.5, 0.37, 0], w: 0.001, f: 0.16, tilt: 0 }, { at: [-0.4, 0.37, 0], w: 0.12, f: 0.17 }], 6, STRAW[0]);
  c.box(1, 0.1, 0.3, STRAW[0], 0, 0.34, 0, 0.1);
  for (let i = 0; i < 22; i++) { const x = (c.rng() - 0.5) * 0.95; const a = c.rng() * 6.28; c.beam([x, 0.38, (c.rng() - 0.5) * 0.2], [x + Math.sin(a) * 0.13, 0.4 + c.rng() * 0.08, Math.cos(a) * 0.23], 0.009, STRAW[i % 3]!, 3); }
  // The child, in white cloth, with arms open.
  c.tube([[0.47, -0.02, 0.07, 0.06], [0.47, 0.07, 0.1, 0.075], [0.46, 0.2, 0.085, 0.065], [0.45, 0.34, 0.04, 0.04]].map(([y, z, w, u]) => [y!, z!, w!, u!] as const), 8, WHITE);
  c.ball(0.085, SKIN.brown, 0, 0.5, -0.09, [0.95, 1, 1.05]).ball(0.088, HAIR.black, 0, 0.505, -0.115, [0.96, 1, 0.9]);
  for (const s of [-1, 1]) c.beam([s * 0.07, 0.5, 0.03], [s * 0.19, 0.57, 0], 0.026, SKIN.brown, 5, 0.02).ball(0.012, '#241a14', s * 0.034, 0.585, -0.065, [1, 0.6, 1], 0);
  for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; c.beam([Math.cos(a) * 0.12, 0.5 + Math.sin(a) * 0.12, -0.17], [Math.cos(a) * 0.2, 0.5 + Math.sin(a) * 0.2, -0.17], 0.02, GOLD, 4, 0.003); }
}

/**
 * The images of the "presépio" of `pecas-festa`: the holy family, the kings, a shepherd and the animals, made of the same
 * bodies as everybody else. They stand on y = 0; `roof` is where the rooster sings from. One shape without bones.
 */
export function nativityImages(roof: readonly [x: number, y: number, z: number] = [-0.42, 1.36, -0.1]): THREE.BufferGeometry {
  const group = new THREE.Group();
  const bodies: { dispose(): void }[] = [];
  const place = (root: THREE.Object3D, x: number, z: number, turn: number, y = 0): void => {
    root.position.set(x, y, z);
    root.rotation.y = turn;
    root.scale.multiplyScalar(SMALL);
    group.add(root);
  };
  IMAGES.forEach(({ look, extra, does, at: [x, z, turn], holds }, i) => {
    const one = new Person(look, i, extra);
    one.far = true;
    one.hold(holds ?? null);
    one.pose(does, 1.1);
    place(one.root, x, z, turn);
    bodies.push(one);
  });
  for (const [kind, coat, young, does, x, z, turn] of FLOCK) {
    const one = new Beast(kind, { coat, young }, 1);
    one.far = true;
    one.pose(does, 1.1);
    place(one.root, x, z, turn);
    bodies.push(one);
  }
  const rooster = new Bird('rooster', 0, 1);
  rooster.far = true;
  rooster.pose('stand', 0);
  place(rooster.root, roof[0], roof[2], 0.5, roof[1]);
  rooster.root.scale.multiplyScalar(1.5);
  bodies.push(rooster);
  const c = new Clay(12);
  manger(c);
  const crib = new THREE.Mesh(c.geometry(), stuff);
  place(crib, 0, 0.25, 0);
  crib.scale.multiplyScalar(1.25);
  const shape = still(group);
  crib.geometry.dispose();
  for (const body of bodies) body.dispose();
  return shape;
}
