import * as THREE from 'three';
import { Songbird } from '@paiol/gente-bichos';
import type { Perch, SongbirdKind } from '@paiol/gente-bichos';
import type { Voice } from '@paiol/musica';
import { poseOf, toWorld } from '@paiol/sim';
import type { PieceId, PlacedPiece, World } from '@paiol/sim';
import { height } from './land';
import { isWater } from './stream';
import { outlineOf } from './looks';
import type { Property } from './property';

interface Resident { readonly bird: Songbird; at: PieceId | null; wait: number; quiet: number; away: boolean }

/** Two `bem-te-vis`, and a band of canaries that comes and goes together. */
const RESIDENTS: readonly SongbirdKind[] = ['kiskadee', 'kiskadee', 'canary', 'canary', 'canary', 'canary', 'canary'];
const FIRST_CANARY = RESIDENTS.indexOf('canary');
/** Nothing here to perch on. */
const BARE: ReadonlySet<string> = new Set(['field', 'pasture', 'room', 'stepping-stones', 'brick-path', 'pond', 'bonfire', 'feast-bonfire']);
/** What each one says, for how long, and the usual wait between one song and the next, in seconds. */
const SONGS: Readonly<Record<SongbirdKind, { readonly voices: readonly (readonly [voice: Voice, seconds: number])[]; readonly every: number; readonly volume: number }>> = {
  kiskadee: { voices: [['bem-te-vi-1', 1.3], ['bem-te-vi-1', 1.3], ['bem-te-vi-2', 1]], every: 17, volume: 0.5 },
  canary: { voices: [['canario-1', 7.9], ['canario-2', 10.6], ['canario-3', 4.8], ['canario-4', 3.7]], every: 36, volume: 0.32 },
};
const AWAY = 70;

/** The birds that live loose in the place: on the roofs, the fences and the trees, and on the ground to eat. */
export class Songbirds {
  readonly group = new THREE.Group();
  /** Who sings, and where from. */
  onSing: (voice: Voice, volume: number, at: THREE.Vector3) => void = () => {};
  private world: World | null = null;
  private places: PlacedPiece[] = [];
  private readonly residents: Resident[];
  private hidden = false;
  /** The last one a canary sang, so the next is another. */
  private lastSong: Voice | null = null;

  constructor(private readonly property: Property) {
    this.residents = RESIDENTS.map((kind, i) => {
      const bird = new Songbird(kind, this.woods(), (i * 0.618) % 1);
      this.group.add(bird.root);
      return { bird, at: null, wait: 1 + i * 0.4, quiet: 6 + i * 5, away: true };
    });
    for (const { bird } of this.residents) bird.root.visible = false;
  }

  settle(world: World): void {
    this.world = world;
    this.places = Object.values(world.pieces).filter((p) => !BARE.has(p.type));
    // Whoever had its perch taken away or moved goes to another one.
    for (const r of this.residents) if (r.at && this.lost(r)) r.wait = Math.min(r.wait, 0.1);
  }

  private lost({ at, bird }: Resident): boolean {
    if (!at || !this.world?.pieces[at]) return true;
    const { x, y, z } = bird.perch;
    const top = this.property.topOf(at, x, z);
    return top === null || Math.abs(top - y) > 0.3;
  }

  /** Somewhere out in the woods, where nobody sees them. */
  private woods(): Perch {
    const a = Math.random() * 6.28;
    return { x: Math.cos(a) * AWAY, y: 9, z: Math.sin(a) * AWAY, onGround: false };
  }

  /** A free top of something, or the ground beside it. */
  private find(kind: SongbirdKind, near?: Perch): { perch: Perch; at: PieceId | null } | null {
    const { world, places } = this;
    if (!world || !places.length) return null;
    const ground = kind === 'canary' && (near ? near.onGround : Math.random() < 0.5);
    const close = near ? places.filter((p) => { const { x, z } = poseOf(world, p.id); return Math.hypot(x - near.x, z - near.z) < 9; }) : places;
    for (let i = 0; i < 9; i++) {
      if (ground) {
        const about = near ?? poseOf(world, places[Math.floor(Math.random() * places.length)]!.id);
        const [a, r] = [Math.random() * 6.28, near ? 0.5 + Math.random() * 1.4 : 4 + Math.random() * 3];
        const [x, z] = [about.x + Math.cos(a) * r, about.z + Math.sin(a) * r];
        if (!isWater(x, z) && !places.some((p) => this.property.topOf(p.id, x, z) !== null)) return { perch: { x, y: height(x, z), z, onGround: true }, at: null };
        continue;
      }
      const from = close.length ? close : places;
      const piece = from[Math.floor(Math.random() * from.length)]!;
      const outline = outlineOf(piece);
      // Along the edge of what is fenced, and anywhere over the rest.
      const k = Math.floor(Math.random() * outline.length);
      const [a, b, t] = [outline[k]!, outline[(k + 1) % outline.length]!, Math.random()];
      const inward = piece.type === 'garden' || outline.length > 4 ? 1 : Math.random();
      const { x, z } = toWorld(poseOf(world, piece.id), { x: (a.x + (b.x - a.x) * t) * inward, z: (a.z + (b.z - a.z) * t) * inward });
      const y = this.property.topOf(piece.id, x, z);
      if (y !== null && y - height(x, z) > 0.6) return { perch: { x, y: y - 0.01, z, onGround: false }, at: piece.id };
    }
    return null;
  }

  /** `hide` at night and in the rain: they go to the woods. */
  update(time: number, dt: number, hide: boolean): void {
    if (hide !== this.hidden) {
      this.hidden = hide;
      this.residents.forEach((r, i) => { r.wait = i * 0.35; });
    }
    this.residents.forEach((r, i) => {
      const { bird } = r;
      if (!bird.flying) {
        if (r.away) bird.root.visible = false;
        r.wait -= dt;
        // The first canary decides for the whole band.
        if (r.wait > 0 || (i > FIRST_CANARY && !hide)) this.singNow(r, dt);
        else if (hide) this.hideAway(r);
        // Nobody leaves in the middle of a song.
        else if (i === FIRST_CANARY) { if (!this.canarySings) this.moveBand(); }
        else this.leave(r, this.find(bird.kind));
      }
      if (bird.root.visible) bird.update(time, dt);
    });
  }

  private hideAway(r: Resident): void {
    r.wait = 5;
    if (r.away) return;
    r.away = true;
    r.at = null;
    r.bird.fly(this.woods());
  }

  /** Off to somewhere else. */
  private leave(r: Resident, found: { perch: Perch; at: PieceId | null } | null, late = 0): void {
    r.wait = found ? 14 + Math.random() * 22 : 4;
    if (!found) return;
    const { bird } = r;
    if (r.away) { bird.land(this.woods()); bird.update(0, 0); }
    r.away = false;
    r.at = found.at;
    bird.root.visible = true;
    bird.fly(found.perch, late);
  }

  /** The first one finds the place and the others come down around it. */
  private moveBand(): void {
    const band = this.residents.slice(FIRST_CANARY);
    const first = this.find('canary');
    band.forEach((r, i) => { if (!r.bird.flying) this.leave(r, i && first ? this.find('canary', first.perch) : first, i * 0.22); });
  }

  private get canarySings(): boolean { return this.residents.some(({ bird }) => bird.kind === 'canary' && bird.sings); }

  private singNow(r: Resident, dt: number): void {
    if (r.away || this.hidden || (r.quiet -= dt) > 0) return;
    // One canary at a time: the next one answers a moment after.
    if (r.bird.kind === 'canary' && this.canarySings) { r.quiet = 1 + Math.random() * 4; return; }
    const { voices, every, volume } = SONGS[r.bird.kind];
    const fresh = voices.filter(([name]) => name !== this.lastSong);
    const [voice, seconds] = fresh[Math.floor(Math.random() * fresh.length)]!;
    if (r.bird.kind === 'canary') this.lastSong = voice;
    r.quiet = every * (0.6 + Math.random() * 0.9);
    r.wait = Math.max(r.wait, seconds + 1);
    r.bird.sing(seconds);
    this.onSing(voice, volume * (0.8 + Math.random() * 0.2), r.bird.root.position);
  }
}
