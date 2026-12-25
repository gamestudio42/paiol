import * as THREE from 'three';
import { Bird } from './bird';

export type SongbirdKind = 'kiskadee' | 'canary';

/** Somewhere to come down. */
export interface Perch { readonly x: number; readonly y: number; readonly z: number; readonly onGround: boolean }

/** How fast each one crosses the sky, in metres per second, how it beats its wings and how high it goes on the way. */
const WAYS: Readonly<Record<SongbirdKind, { readonly speed: number; readonly beats: number; readonly arch: number }>> = {
  kiskadee: { speed: 7, beats: 5.5, arch: 1.6 },
  canary: { speed: 6, beats: 8, arch: 1 },
};
const smooth = (x: number): number => x * x * (3 - 2 * x);

/** A `bem-te-vi` or a `canário-da-terra`: it stands, looks around, eats, sings and flies from one perch to another. */
export class Songbird {
  readonly root: THREE.Group;
  private readonly bird: Bird;
  private from: Perch;
  private to: Perch;
  /** 0 to 1 along the way; 1 on its feet. */
  private along = 1;
  private lasts = 1;
  private singing = 0;
  private turn: number;

  constructor(readonly kind: SongbirdKind, at: Perch, private readonly mood: number) {
    this.bird = new Bird(kind === 'kiskadee' ? 'kiskadee' : 'finch', 0, mood);
    this.root = this.bird.root;
    // A canary as small as it is would be lost from up here.
    if (kind === 'canary') this.root.scale.multiplyScalar(1.25);
    this.from = this.to = at;
    this.turn = mood * 6.28;
  }

  get flying(): boolean { return this.along < 1; }
  get perch(): Perch { return this.to; }
  get sings(): boolean { return this.singing > 0; }

  /** Leaves for another place. `late` seconds after the others, when they go in a band. */
  fly(to: Perch, late = 0): void {
    const { x, y, z } = this.root.position;
    this.from = { x, y, z, onGround: this.to.onGround };
    this.to = to;
    this.lasts = Math.max(0.6, Math.hypot(to.x - x, to.y - y, to.z - z) / WAYS[this.kind].speed);
    this.along = -late / this.lasts;
    this.singing = 0;
  }

  /** Goes there at once, with no flight. */
  land(at: Perch): void {
    this.from = this.to = at;
    this.along = 1;
  }

  /** Opens its beak to the sky for so many seconds. */
  sing(seconds: number): void { if (!this.flying) this.singing = seconds; }

  update(t: number, dt: number): void {
    const { root, bird, from, to, mood } = this;
    const { beats, arch } = WAYS[this.kind];
    if (this.along < 1) this.along = Math.min(1, this.along + dt / this.lasts);
    if (this.along > 0 && this.along < 1) {
      const u = smooth(this.along);
      const [dx, dz] = [to.x - from.x, to.z - from.z];
      const far = Math.hypot(dx, dz);
      // It dips and rises between one run of beats and the next, as small birds do.
      const wave = Math.sin(this.along * Math.PI) * (arch + far * 0.06) + Math.sin(this.along * this.lasts * 5) * 0.12 * Math.sin(this.along * Math.PI);
      const side = Math.sin(this.along * Math.PI) * far * 0.12 * (mood > 0.5 ? 1 : -1);
      root.position.set(from.x + dx * u + (far ? (dz / far) * side : 0), from.y + (to.y - from.y) * u + wave, from.z + dz * u - (far ? (dx / far) * side : 0));
      this.turn = Math.atan2(dx, dz);
      root.rotation.set(this.along > 0.85 ? -0.5 : 0, this.turn, 0, 'YXZ');
      const rests = Math.sin(this.along * this.lasts * 5 + 1) > 0.55 && this.along < 0.8;
      bird.wings(rests ? 1.2 : t * beats * Math.PI * 2 + mood * 6, rests ? 0.3 : 0.9);
      return;
    }
    root.position.set((this.along < 0 ? from : to).x, (this.along < 0 ? from : to).y, (this.along < 0 ? from : to).z);
    // On its feet it hops around now and then.
    const look = Math.round(Math.sin(t * 0.23 + mood * 9) * 2) * 0.7;
    root.rotation.set(0, this.turn + look, 0);
    if (this.singing > 0) {
      this.singing -= dt;
      bird.pose('sing', t);
      return;
    }
    const eats = to.onGround && Math.sin(t * 0.7 + mood * 12) > -0.3;
    if (eats && Math.sin(t * 2.1 + mood * 7) > 0.93) root.position.y += 0.05;
    bird.pose(eats ? 'peck' : 'stand', t);
  }

  dispose(): void { this.bird.dispose(); }
}
