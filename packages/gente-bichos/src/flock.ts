import * as THREE from 'three';
import { Bird } from './bird';
import { dice, smooth } from './clay';
import { still } from './still';
import { stuff } from './tools';

/** Beats of the wings that are drawn, from up to down and up again. */
const BEATS = 6;
/** After the beats: wings open and still, standing, resting, and head down to eat. */
const [GLIDE, STAND, ROOST, PECK] = [BEATS, BEATS + 1, BEATS + 2, BEATS + 3] as const;
const COLOURS = 2;

let frames: THREE.BufferGeometry[] | null = null;
/** The dove, still, in every moment of the flight and of the rest. */
function framesOf(): THREE.BufferGeometry[] {
  if (frames) return frames;
  return (frames = Array.from({ length: COLOURS }, (_, colour) => {
    const dove = new Bird('dove', colour);
    const made = Array.from({ length: BEATS + 4 }, (_, i) => {
      if (i < BEATS) dove.wings((i / BEATS) * Math.PI * 2);
      else if (i === GLIDE) dove.wings(0, 0.12);
      else dove.pose(i === STAND ? 'stand' : i === ROOST ? 'roost' : 'peck', i === PECK ? 1.1 : 0);
      return still(dove.root);
    });
    dove.dispose();
    return made;
  }).flat());
}

/** A dovecote: where it stands, how it is turned, and the ground around it. */
export interface Home { readonly x: number; readonly y: number; readonly z: number; readonly turn: number }

/** Where they come down, in the space of the dovecote of the game, and where they then look to. The low ones are on the ground. */
const PERCHES: readonly (readonly [x: number, y: number, z: number, turn: number])[] = [
  [0.36, 2.635, 0.47, 0.5], [-0.47, 2.635, 0.14, -1.4], [0.08, 2.878, 0.45, 0.1], [-0.42, 2.635, -0.46, 3.6], [0.95, 0, 1.1, 0.9], [1.35, 0, 0.75, -2.2], [0.6, 0, 1.5, 2.6],
];
/** How many live in each dovecote, and how long each one takes to fly, come down, stay and leave. */
const EACH = 7;
const TOUR = 46;
const COMING = 0.07;
const MOST = 6;

/** The doves of all the dovecotes. However many there are, one draw call for each moment of the wings that is in the air. */
export class Flock {
  readonly group = new THREE.Group();
  private readonly meshes: THREE.InstancedMesh[];
  private homes: readonly Home[] = [];
  private ground: (x: number, z: number) => number = () => 0;
  private readonly own: { white: boolean; start: number; wide: number; high: number; beat: number; stay: number }[];

  constructor() {
    const rng = dice(31);
    this.own = Array.from({ length: MOST * EACH }, (_, i) => ({ white: rng() < 0.72, start: ((i % EACH) / EACH + rng() * 0.08) % 1, wide: 3.6 + rng() * 2.2, high: rng() * 1.6, beat: rng(), stay: 0.34 + rng() * 0.2 }));
    this.meshes = framesOf().map((g) => {
      const mesh = new THREE.InstancedMesh(g, stuff, MOST * EACH);
      mesh.count = 0;
      mesh.visible = false;
      mesh.castShadow = true;
      // They are all over the place, and there are few.
      mesh.frustumCulled = false;
      this.group.add(mesh);
      return mesh;
    });
  }

  /** `ground` tells how high the land is, for the ones that come down to eat. */
  settle(homes: readonly Home[], ground: (x: number, z: number) => number): void {
    this.homes = homes.slice(0, MOST);
    this.ground = ground;
  }

  /** Where dove `i` is at `t`, and how much it is in the air: 1 flying, 0 on its feet. */
  private place(home: Home, i: number, t: number, out: THREE.Vector3): number {
    const { start, wide, high, stay } = this.own[i]!;
    const u = (((t / TOUR + start) % 1) + 1) % 1;
    const a = t * (2.6 / wide) + i * 2.4;
    const r = wide + Math.sin(t * 0.37 + i) * 0.7;
    out.set(home.x + Math.cos(a) * r, home.y + 4.6 + high + Math.sin(t * 0.6 + i * 2) * 0.5, home.z + Math.sin(a) * r);
    const down = smooth(0, COMING, u) * (1 - smooth(stay, stay + COMING, u));
    if (down === 0) return 1;
    const [x, y, z] = PERCHES[i % EACH]!;
    const [c, s] = [Math.cos(home.turn), Math.sin(home.turn)];
    const [px, pz] = [home.x + x * c + z * s, home.z - x * s + z * c];
    const py = y ? home.y + y : this.ground(px, pz);
    out.x += (px - out.x) * down;
    out.z += (pz - out.z) * down;
    // They come in from above, and not through the roof.
    out.y += (py - out.y) * down ** 1.6;
    return 1 - down;
  }

  /** Call it on every frame. At `night` they are all at home. */
  update(t: number, night = false): void {
    for (const mesh of this.meshes) mesh.count = 0;
    const [at, soon, m] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Matrix4()];
    const [q, rest, way] = [new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Euler(0, 0, 0, 'YXZ')];
    const one = new THREE.Vector3(1, 1, 1);
    this.homes.forEach((home, k) => {
      for (let j = 0; j < EACH; j++) {
        const i = k * EACH + j;
        const { white, beat } = this.own[i]!;
        const [px, py, pz, turn] = PERCHES[j]!;
        if (night) {
          // The ones that eat on the ground sleep inside.
          if (!py) continue;
          const [c, s] = [Math.cos(home.turn), Math.sin(home.turn)];
          at.set(home.x + px * c + pz * s, home.y + py, home.z - px * s + pz * c);
          way.set(0, home.turn + turn, 0);
          this.draw(white, ROOST, m.compose(at, q.setFromEuler(way), one));
          continue;
        }
        const air = this.place(home, i, t, at);
        // On its feet it turns a little now and then.
        way.set(0, home.turn + turn + Math.round(Math.sin(t * 0.31 + i) * 1.4) * 0.5, 0);
        if (air < 0.004) {
          const eats = !py && Math.sin(t * 1.9 + i * 2) > -0.2 && Math.sin(t * 8 + i) > 0;
          this.draw(white, eats ? PECK : j === 1 ? ROOST : STAND, m.compose(at, q.setFromEuler(way), one));
          continue;
        }
        rest.setFromEuler(way);
        this.place(home, i, t + 0.12, soon);
        const [dx, dy, dz] = [soon.x - at.x, soon.y - at.y, soon.z - at.z];
        const flat = Math.hypot(dx, dz);
        // Close to the perch they stand up in the air and beat faster.
        const brake = 1 - smooth(0, 0.25, air);
        way.set(-Math.atan2(dy, flat + 0.12) * 0.6 * (1 - brake) - brake * 0.5, Math.atan2(dx, dz), brake || flat < 0.02 ? 0 : -0.22);
        const glides = air === 1 && Math.sin(t * 0.8 + i * 1.9) > 0.45;
        const moment = glides ? GLIDE : Math.floor((((t * (2.9 + brake * 2) + beat) % 1) + 1) * BEATS) % BEATS;
        // The last bit of the way it is already turning to where it will stand.
        q.setFromEuler(way).slerp(rest, 1 - smooth(0.004, 0.09, air));
        this.draw(white, moment, m.compose(at, q, one));
      }
    });
    for (const mesh of this.meshes) {
      mesh.visible = mesh.count > 0;
      if (mesh.visible) mesh.instanceMatrix.needsUpdate = true;
    }
  }

  private draw(white: boolean, moment: number, m: THREE.Matrix4): void {
    const mesh = this.meshes[(white ? 0 : 1) * (BEATS + 4) + moment]!;
    mesh.setMatrixAt(mesh.count++, m);
  }
}
