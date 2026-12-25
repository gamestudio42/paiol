import * as THREE from 'three';
import { Clay } from './clay';
import { BLUE, CLOTH, DARK_WOOD, FLOWERS, GOLD, GREEN, HAIR, INSIDE, OLD_WOOD, PINK, RED, SKIN, STRAW, TEAL, WHITE, WOOD } from './colors';
import { squeezed } from './gestures';
import type { FeastGesture } from './gestures';
import type { Cut, Look } from './looks';
import { Person } from './person';
import type { Extra } from './person';
import { BONE, RIGS } from './rig';
import type { Rig } from './rig';

/** The people of `pecas-festa`, with the same names. */
export type Role =
  | 'flag-bearer' | 'master' | 'violeiro' | 'second-viola' | 'accordion' | 'drummer' | 'tambourine'
  | 'lantern-man' | 'red-clown' | 'green-clown' | 'yellow-clown'
  | 'priest' | 'auctioneer' | 'stall-keeper' | 'cook' | 'candle-woman' | 'candle-man' | 'candle-child' | 'bearer' | 'banner-woman' | 'neighbour' | 'farmer';
type Hold = 'viola' | 'accordion' | 'drum' | 'tambourine' | 'flag' | 'lantern' | 'staff' | 'candle' | 'book' | 'mallet' | 'banner';
/** `dance` is the name `pecas-festa` gives to the hops of the clowns. */
export type FigureGesture = Exclude<FeastGesture, 'caper'> | 'dance';

/** Materials that the game lends: cloth in the wind and light after dark. */
export interface FeastKit { readonly paint: THREE.Material; readonly hanging: THREE.Material; readonly glow?: THREE.Material }

const { ebony, dark, brown, tan, light, fair } = SKIN;
const CREAM = '#f6efe0';
const straw = (band: string): Look['hat'] => ({ color: STRAW[2], kind: 'straw', band });
const folia = (skin: string, bottom: string, top: string, more: Partial<Look> = {}): Look => ({ body: 'man', skin, hair: HAIR.black, cut: 'crop', top, bottom, collar: 'open', belt: RED, sash: RED, feet: 'shoes', hat: straw(RED), ribbons: true, ...more });
const woman = (skin: string, top: string, bottom: string, more: Partial<Look> = {}): Look => ({ body: 'woman', skin, hair: HAIR.black, cut: 'bun', top, bottom, skirt: 0.66, collar: 'round', feet: 'shoes', ...more });
const man = (skin: string, top: string, bottom: string, more: Partial<Look> = {}): Look => ({ body: 'man', skin, hair: HAIR.black, cut: 'crop', top, bottom, collar: 'open', feet: 'shoes', ...more });
const clown = (color: string, mask: string, beard: string, second: string): Look => ({ body: 'man', skin: brown, hair: INSIDE, cut: 'crop', top: color, bottom: color, clown: { mask, beard, second }, feet: 'shoes' });

const ROLES: Readonly<Record<Role, { look: Look; holds?: Hold; gesture?: FigureGesture }>> = {
  'flag-bearer': { look: folia(dark, '#4b6079', CREAM), holds: 'flag' },
  master: { look: folia(brown, '#5a4632', '#8fc0e0', { beard: 'full', hair: HAIR.white, old: true, nose: 'broad' }), holds: 'viola' },
  violeiro: { look: folia(light, '#4b6079', '#f0d9a0', { beard: 'moustache', hair: HAIR.dark, nose: 'long' }), holds: 'viola' },
  'second-viola': { look: folia(ebony, '#6b5a48', CREAM, { nose: 'broad', beard: 'goatee' }), holds: 'viola' },
  accordion: { look: folia(fair, '#5a4632', '#e9a9a0', { hair: HAIR.chestnut, beard: 'moustache', girth: 1.16 }), holds: 'accordion' },
  drummer: { look: folia(dark, '#5d6b46', CREAM, { nose: 'broad', girth: 1.08 }), holds: 'drum' },
  tambourine: { look: folia(brown, '#4b6079', '#a8cfa0', { scale: 0.94 }), holds: 'tambourine' },
  'lantern-man': { look: folia(tan, '#5a4632', CREAM, { hair: HAIR.grey, old: true, beard: 'moustache' }), holds: 'lantern' },
  'red-clown': { look: clown(RED, '#f6e3b0', '#d9c89e', GOLD), holds: 'staff' },
  'green-clown': { look: clown(GREEN, '#e8743b', '#5a3a24', PINK), holds: 'staff' },
  'yellow-clown': { look: { ...clown(GOLD, CREAM, '#8b7455', BLUE), scale: 0.95 }, holds: 'staff' },
  priest: { look: { body: 'man', skin: light, hair: HAIR.grey, cut: 'side', top: WHITE, bottom: '#2b2422', skirt: 0.7, collar: 'closed', priest: true, feet: 'shoes', girth: 1.08 }, holds: 'book' },
  auctioneer: { look: man(tan, CREAM, '#4a3a30', { vest: '#8c3b32', beard: 'moustache', girth: 1.2, sleeves: 'rolled', hat: { color: '#4a3a30', kind: 'felt', band: RED } }), holds: 'mallet' },
  'stall-keeper': { look: woman(brown, '#f0d9a0', GREEN, { scarf: { color: RED, kind: 'turban' }, apron: WHITE, sleeves: 'rolled', earrings: GOLD }) },
  cook: { look: woman(ebony, '#8fc0e0', '#7a3b52', { scarf: { color: WHITE, kind: 'turban' }, apron: WHITE, girth: 1.18, sleeves: 'rolled', nose: 'broad', earrings: GOLD }) },
  'candle-woman': { look: woman(dark, WHITE, '#6d5a86', { shawl: WHITE, collar: 'ruffle', nose: 'broad' }), holds: 'candle' },
  'candle-man': { look: man(tan, '#e8e0cc', '#4a4038', { hair: HAIR.brown, jacket: '#5a4a3c', beard: 'moustache' }), holds: 'candle' },
  'candle-child': { look: { body: 'child', skin: brown, hair: HAIR.black, cut: 'braids', top: WHITE, bottom: '#8fb8d8', skirt: 0.42, collar: 'round', flower: PINK, feet: 'shoes', scale: 0.72 }, holds: 'candle' },
  bearer: { look: man(dark, CREAM, '#4a4038', { sash: '#a3392c', belt: '#a3392c' }), gesture: 'carry' },
  'banner-woman': { look: woman(light, WHITE, BLUE, { scarf: { color: '#8fc0e0', kind: 'chin' }, hem: WHITE, hair: HAIR.brown }), holds: 'banner' },
  neighbour: { look: woman(dark, PINK, '#f0d9a0', { print: RED, flower: GOLD, collar: 'ruffle' }) },
  farmer: { look: man(tan, TEAL, '#6b5a48', { hat: straw('#a3392c'), feet: 'boots', braces: '#6d4a28', sleeves: 'rolled' }) },
};

const SKINS = [ebony, dark, brown, tan, light, fair] as const;
const SHIRTS = [CREAM, '#8fc0e0', '#e9a9a0', '#a8cfa0', '#f0d9a0', '#d98f5c'] as const;
const SKIRTS = ['#f0d9a0', '#3f6fb0', '#8c3b52', GREEN] as const;
const CUTS: readonly Cut[] = ['bun', 'crown', 'tail', 'braids'];
const BEARDS = [undefined, 'moustache', 'full', 'goatee'] as const;

/** Another person of the same role. Costumes, vestments and white clothes for church stay as they are. */
function someoneElse(role: Role, variant: number): Look {
  const { look, holds } = ROLES[role];
  if (!variant || look.clown) return look;
  const skin = SKINS[(SKINS.indexOf(look.skin as (typeof SKINS)[number]) + variant * 2 + (variant > 2 ? 1 : 0)) % SKINS.length]!;
  const old = variant % 4 === 3;
  const hair = old ? HAIR.grey : skin === fair ? HAIR.chestnut : skin === light ? HAIR.brown : HAIR.black;
  const dressed = look.priest || holds;
  return {
    ...look, skin, hair, old, girth: [1, 1.14, 0.95, 1.05][variant % 4]!, nose: skin === ebony || skin === dark ? 'broad' : skin === fair ? 'long' : 'straight',
    ...(dressed ? {} : { top: SHIRTS[(variant * 2 + look.bottom.charCodeAt(1)) % SHIRTS.length]! }),
    ...(look.body === 'man' && !look.priest ? { beard: BEARDS[(variant + role.length) % 4] } : {}),
    ...(look.body === 'woman' && !dressed && !look.apron ? { bottom: SKIRTS[variant % 4]!, print: variant % 2 ? undefined : WHITE } : {}),
    ...(look.body === 'woman' ? { cut: CUTS[variant % 4]! } : {}),
  } as Look;
}

/** The flag of the kings: painted cloth, paper flowers around it and ribbons at its foot. */
function kingsFlag(b: Clay): void {
  const y = 1.42;
  b.box(0.92, 0.98, 0.025, '#8fc0e0', 0, y, 0, 0.02);
  for (const z of [-1, 1]) {
    ([[-0.25, RED, dark], [0, '#7f5a94', fair], [0.25, GREEN, light]] as const).forEach(([x, robe, skin]) => {
      b.triangles([x - 0.13, y - 0.38, z * 0.022, x + 0.13, y - 0.38, z * 0.022, x, y + 0.08, z * 0.022], robe, 0.01).ball(0.06, skin, x, y + 0.08, z * 0.02, [1, 1.1, 0.35], 1, 0);
      for (const k of [-1, 0, 1]) b.triangles([x + k * 0.045 - 0.022, y + 0.135, z * 0.024, x + k * 0.045 + 0.022, y + 0.135, z * 0.024, x + k * 0.045, y + 0.21, z * 0.024], GOLD, 0);
      b.ball(0.028, GOLD, x, y - 0.12, z * 0.03, [1, 1, 0.5], 0, 0);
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

function churchBanner(b: Clay): void {
  b.box(0.8, 1, 0.025, WHITE, 0, 1.45, 0, 0.02).box(0.8, 0.08, 0.035, GOLD, 0, 1.91, 0);
  for (let i = 0; i < 4; i++) b.triangles([-0.4 + i * 0.2, 0.95, 0, -0.2 + i * 0.2, 0.95, 0, -0.3 + i * 0.2, 0.75, 0], i % 2 ? GOLD : BLUE, 0.02);
  for (const z of [-1, 1]) {
    b.triangles([-0.2, 1.1, z * 0.02, 0.2, 1.1, z * 0.02, 0, 1.68, z * 0.02], BLUE, 0.01).ball(0.075, brown, 0, 1.64, z * 0.015, [1, 1.15, 0.35], 1, 0);
    b.add(new THREE.TorusGeometry(0.14, 0.018, 4, 12).translate(0, 1.65, z * 0.018), GOLD);
  }
}

/** Things held against the body, drawn from the hips up. They turn with the chest. */
function onChest(b: Clay, holds: Hold): void {
  switch (holds) {
    case 'viola': {
      const lean = (g: THREE.BufferGeometry): THREE.BufferGeometry => g.rotateZ(-1.12);
      const round = (r: number, h: number, sides: number): THREE.BufferGeometry => new THREE.CylinderGeometry(r, r, h, sides).rotateX(Math.PI / 2);
      b.at(-0.09, 0.15, 0.255, 0, () => {
        b.add(lean(round(0.165, 0.09, 12).translate(0, -0.08, 0)), '#c9803a').add(lean(round(0.125, 0.09, 12).translate(0, 0.13, 0)), '#c9803a');
        b.add(lean(round(0.055, 0.02, 9).translate(0, 0.07, 0.05)), INSIDE, 0).add(lean(new THREE.BoxGeometry(0.1, 0.022, 0.025).translate(0, -0.12, 0.055)), INSIDE, 0);
        b.add(lean(new THREE.BoxGeometry(0.05, 0.42, 0.035).translate(0, 0.43, 0.02)), DARK_WOOD).add(lean(new THREE.BoxGeometry(0.075, 0.13, 0.03).translate(0, 0.69, 0.01)), INSIDE);
        b.add(lean(new THREE.BoxGeometry(0.022, 0.72, 0.008).translate(0, 0.24, 0.062)), '#f3e6c4', 0);
        b.fine(() => { for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.add(lean(new THREE.BoxGeometry(0.035, 0.014, 0.014).translate(s * 0.05, 0.65 + i * 0.035, 0.01)), '#e9dcbc', 0); });
        const end = new THREE.Vector3(0, 0.62, 0).applyAxisAngle(new THREE.Vector3(0, 0, 1), -1.12);
        (['#d8342b', '#f0c23b', '#3f6fb0'] as const).forEach((c, i) => b.triangles([end.x + i * 0.03, end.y, 0.03, end.x + i * 0.03 + 0.035, end.y, 0.03, end.x + i * 0.04, end.y - 0.3, 0.06], c, 0));
      });
      return;
    }
    case 'drum': {
      const tilt = (g: THREE.BufferGeometry): THREE.BufferGeometry => g.rotateX(0.25).translate(0, 0.02, 0.4);
      const hoop = (r: number, h: number, y: number): THREE.BufferGeometry => tilt(new THREE.CylinderGeometry(r, r, h, 12).translate(0, y, 0));
      b.add(hoop(0.25, 0.3, 0), BLUE).add(hoop(0.265, 0.045, -0.15), WOOD[0]).add(hoop(0.265, 0.045, 0.15), WOOD[0]).add(hoop(0.235, 0.02, 0.17), '#f3e6c4');
      b.fine(() => b.at(0, 0.02, 0.4, 0, () => { for (let i = 0; i < 12; i++) { const a = i * 0.5236; b.beam([Math.cos(a) * 0.256, -0.13, Math.sin(a) * 0.256], [Math.cos(a + 0.26) * 0.256, 0.13, Math.sin(a + 0.26) * 0.256], 0.009, WHITE, 3); } }, 0.25));
      b.beam([-0.15, 0.45, 0.1], [0.22, 0.14, 0.24], 0.018, RED, 4);
      return;
    }
    case 'flag':
    case 'banner':
      b.beam([0, -0.25, 0.36], [0, 2.02, 0.36], 0.022, WOOD[2]).beam([-0.5, 1.92, 0.36], [0.5, 1.92, 0.36], 0.018, WOOD[1]).ball(0.055, GOLD, 0, 2.06, 0.36);
      return;
    case 'lantern':
      b.beam([0, -0.5, 0.36], [0, 1.45, 0.36], 0.022, OLD_WOOD[2]).beam([0, 1.45, 0.36], [0, 1.45, 0.62], 0.018, OLD_WOOD[2]);
      return;
    case 'accordion':
      accordionSide(b, -1);
      for (const s of [-1, 1]) b.beam([s * 0.12, 0.46, 0.07], [s * 0.14, 0.3, 0.17], 0.018, DARK_WOOD, 4);
      return;
    default:
  }
}

const SQUEEZEBOX = [-0.13, 0.17, 0.3] as const;
/** One end of the accordion: the right one is still, the left one opens. */
function accordionSide(b: Clay, s: -1 | 1): void {
  const [x, y, z] = s < 0 ? SQUEEZEBOX : ([0, 0, 0] as const);
  b.box(0.09, 0.32, 0.2, RED, x + s * 0.05, y, z).box(0.03, 0.34, 0.22, GOLD, x + s * 0.09, y, z).box(0.02, 0.22, 0.06, WHITE, x + s * 0.108, y, z + 0.06);
}

/** What a hand holds. The hand is at 0,0,0 and the arm comes from above. */
function inHand(b: Clay, holds: Hold, ribbon = RED): void {
  if (holds === 'staff') {
    // Held up and away from the arm, ribbons at the top.
    b.beam([0, 0.24, 0.1], [0, -0.74, -0.2], 0.024, WOOD[2]);
    for (let i = 0; i < 4; i++) b.triangles([0, -0.72, -0.2, 0.05, -0.68, -0.18, 0.12 - i * 0.08, -0.42, -0.24 - (i % 2) * 0.1], CLOTH[(i * 5) % 6]!, 0.02);
    b.ball(0.05, ribbon, 0, -0.76, -0.21, [1, 1, 1], 0);
  } else if (holds === 'mallet') b.beam([0.03, 0.02, -0.07], [-0.11, -0.1, 0.21], 0.019, WOOD[2], 5).beam([-0.19, -0.03, 0.2], [-0.05, -0.18, 0.24], 0.052, '#a8552f', 7);
  else if (holds === 'book') b.box(0.2, 0.035, 0.26, '#8c2f2a', -0.02, -0.03, 0.1).box(0.18, 0.03, 0.24, WHITE, -0.02, -0.006, 0.1);
  else if (holds === 'tambourine') {
    const drum = (r: number, h: number): THREE.BufferGeometry => new THREE.CylinderGeometry(r, r, h, 11).rotateX(1.2).translate(0, 0.02, 0.12);
    b.add(drum(0.17, 0.05), WOOD[2]).add(drum(0.145, 0.06), '#f3e6c4');
  } else if (holds === 'drum') b.beam([0, 0, -0.02], [0, -0.03, 0.24], 0.013, WOOD[2], 4).ball(0.026, WOOD[0], 0, -0.03, 0.25, [1, 1, 1], 0);
}

function extraOf(holds: Hold | undefined, ribbon?: string): Extra | undefined {
  if (!holds || holds === 'candle') return undefined;
  return {
    key: `${holds} ${ribbon ?? ''}`,
    draw(c: Clay, rig: Rig): void {
      c.skin(BONE.chest, () => c.at(0, rig.hip, 0, 0, () => onChest(c, holds)));
      const sides: readonly (-1 | 1)[] = holds === 'drum' ? [-1, 1] : holds === 'book' || holds === 'tambourine' ? [1] : [-1];
      for (const s of sides) c.skin(s < 0 ? BONE.foreR : BONE.foreL, () => c.at(s * rig.shoulder.x, rig.hip + rig.shoulder.y - rig.arm - rig.fore, 0, 0, () => inHand(c, holds, ribbon)));
    },
  };
}

const things = new Map<string, THREE.BufferGeometry>();
/** Things of another material, or that move by themselves. Every one like it shares the shape. */
function thing(name: string, material: THREE.Material, draw: (b: Clay) => void, sways = false): THREE.Mesh {
  let g = things.get(name);
  if (!g) {
    const b = new Clay(name.length);
    draw(b);
    g = b.geometry();
    g.deleteAttribute('skinIndex');
    g.deleteAttribute('skinWeight');
    if (sways) {
      const p = g.getAttribute('position');
      g.setAttribute('sway', new THREE.Float32BufferAttribute(Array.from({ length: p.count }, (_, i) => Math.max(0, 1.95 - p.getY(i)) ** 1.5 * 0.7), 1));
      g.setAttribute('leaf', new THREE.Float32BufferAttribute(new Float32Array(p.count), 1));
    }
    things.set(name, g);
  }
  return new THREE.Mesh(g, material);
}

function lantern(b: Clay): void {
  const [y, z] = [1.45, 0.6];
  const ring = (h: number): THREE.BufferGeometry => new THREE.CylinderGeometry(0.07, 0.07, 0.035, 6).translate(0, h, z);
  b.beam([0, y, z], [0, y - 0.12, z], 0.01, INSIDE, 3).ball(0.15, '#ffd27a', 0, y - 0.27, z, [1, 1.15, 1], 1, 0.06).add(ring(y - 0.1), DARK_WOOD).add(ring(y - 0.44), DARK_WOOD);
}

/** Someone of a feast. Takes the place of the `Figure` of `pecas-festa`: same roles, same gestures. */
export class Figure {
  readonly person: Person;
  private readonly bellows: { readonly middle: THREE.Mesh; readonly left: THREE.Mesh } | null = null;

  /** Another `variant` is another person of the same role. */
  constructor(readonly role: Role, kit: FeastKit, variant = 0) {
    const { holds } = ROLES[role];
    const look = someoneElse(role, variant);
    this.person = new Person(look, variant + role.length, extraOf(holds, look.clown?.second));
    const chest = this.person.bones[BONE.chest]!;
    const waist = RIGS[look.body].waist;
    const add = (mesh: THREE.Mesh, x = 0, y = 0, z = 0): THREE.Mesh => { mesh.position.set(x, y - waist, z); chest.add(mesh); return mesh; };
    if (holds === 'flag' || holds === 'banner') add(thing(holds, kit.hanging, holds === 'flag' ? kingsFlag : churchBanner, true), 0, 0, 0.36).castShadow = true;
    else if (holds === 'lantern') add(thing(holds, kit.glow ?? kit.paint, lantern));
    else if (holds === 'candle') {
      add(thing(holds, kit.glow ?? kit.paint, (b) => b.box(0.045, 0.24, 0.045, WHITE, 0, 0.34, 0.36).add(new THREE.CylinderGeometry(0.075, 0.03, 0.09, 7).translate(0, 0.42, 0.36), '#f0d9a0').ball(0.036, '#ffc642', 0, 0.52, 0.36, [0.8, 1.6, 0.8], 0)));
    } else if (holds === 'accordion') {
      const [x, y, z] = SQUEEZEBOX;
      const middle = add(thing('bellows', kit.paint, (b) => { for (let i = 0; i < 6; i++) b.box(0.17, 0.29 + (i % 2) * 0.03, 0.17 + (i % 2) * 0.03, i % 2 ? WHITE : '#8c2f2a', (i + 0.5) / 6, 0, 0); }), x, y, z);
      const left = add(thing('accordion', kit.paint, (b) => accordionSide(b, 1)), x, y, z);
      middle.castShadow = left.castShadow = true;
      this.bellows = { middle, left };
    }
  }

  /** Frees what is this one's own. The shapes stay, for they are shared. */
  dispose(): void {
    this.root.removeFromParent();
    this.person.dispose();
  }

  get root(): THREE.Group {
    return this.person.root;
  }

  /** The shoulder that carries: -1 is the right one. */
  get carries(): -1 | 1 {
    return this.person.carries;
  }
  set carries(side: -1 | 1) {
    this.person.carries = side;
  }

  set far(far: boolean) {
    this.person.far = far;
  }

  /** `step` is 0 standing and 1 walking; what is played goes on. `pace` is in metres per second. */
  pose(gesture: FigureGesture, t: number, step = 0, pace = 1.2): void {
    if (this.bellows && gesture === 'squeeze') {
      const open = squeezed(t);
      this.bellows.middle.scale.x = open;
      this.bellows.left.position.x = SQUEEZEBOX[0] + open;
    }
    this.person.pose(gesture === 'dance' ? 'caper' : gesture, t, { step, pace });
  }

  /** What this role does with its hands when nobody says otherwise. */
  static gestureOf(role: Role): FigureGesture {
    const { holds, gesture } = ROLES[role];
    return gesture ?? (holds ? GESTURE_OF[holds] : 'stand');
  }
}
const GESTURE_OF: Readonly<Record<Hold, FigureGesture>> = { viola: 'play', accordion: 'squeeze', drum: 'beat', tambourine: 'shake', flag: 'flag', banner: 'flag', lantern: 'flag', staff: 'dance', candle: 'candle', book: 'bless', mallet: 'call' };

/** Height of the shoulders, for whoever draws something carried on them. */
export const SHOULDERS = (RIGS.man.hip + RIGS.man.shoulder.y + 0.055) * 1.06;
