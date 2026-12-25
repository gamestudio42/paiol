import type { Sounds } from './sounds';

/** What the ear needs to know about the place right now. */
export interface Scene {
  /** The typical day, 0 at dawn and 1 at the end of the night. */
  hour: number;
  /** All 0..1. */
  night: number;
  rain: number;
  /** How dry the season is. */
  dry: number;
  rooster?: boolean;
}

/** A song: notes as [seconds from its start, seconds long, from, to], in hertz. */
type Song = readonly (readonly [number, number, number, number])[];

const BIRDS: readonly { volume: number; song: Song }[] = [
  // Bem-te-vi: three notes, the last one falling.
  { volume: 0.022, song: [[0, 0.16, 2500, 3100], [0.22, 0.12, 3200, 3000], [0.38, 0.34, 3500, 2500]] },
  // Sabiá: a slow whistle that goes up and down.
  { volume: 0.02, song: [[0, 0.2, 1900, 2200], [0.27, 0.17, 2350, 2050], [0.5, 0.24, 1800, 2400], [0.82, 0.16, 2250, 2100], [1.04, 0.3, 2000, 1700]] },
  // Tico-tico: thin and quick.
  { volume: 0.014, song: [[0, 0.09, 4300, 4700], [0.14, 0.07, 4900, 4500], [0.25, 0.07, 4900, 4500], [0.36, 0.2, 4100, 3700]] },
  // A sparrow on the roof.
  { volume: 0.013, song: [[0, 0.06, 3900, 3300], [0.19, 0.06, 4000, 3300], [0.46, 0.06, 3800, 3200]] },
];
const CROW: Song = [[0, 0.13, 480, 640], [0.17, 0.13, 640, 690], [0.34, 0.22, 760, 880], [0.6, 0.8, 900, 470]];

/** Birds, crickets, wind and a rooster made in code, for when the recorded ones did not come. */
export class Ambience {
  private bird = 2;
  private cricket = 0;
  private time = 0;
  private lastHour = -1;

  constructor(private readonly sounds: Sounds) {}

  update(dt: number, scene: Scene): void {
    if (!this.sounds.awake) return;
    this.time += dt;
    const { hour, night, rain, dry } = scene;
    const gust = 0.5 + 0.5 * Math.sin(this.time * 0.23) * Math.sin(this.time * 0.071 + 1);
    this.sounds.wind((0.012 + 0.02 * gust) * (1 + dry * 0.8));

    if ((this.bird -= dt) < 0) {
      const dawn = hour < 0.14;
      this.bird = (dawn ? 0.9 : 3) + Math.random() * (dawn ? 2 : 7);
      if (night < 0.35 && rain < 0.25) {
        const { volume, song } = BIRDS[Math.floor(Math.random() * BIRDS.length)]!;
        this.sing(song, volume * (0.45 + Math.random() * 0.55), 0.94 + Math.random() * 0.12);
      }
    }
    if ((this.cricket -= dt) < 0) {
      this.cricket = 0.8 + Math.random() * 0.5;
      if (night > 0.7 && rain < 0.25) for (let i = 0; i < 3; i++) this.sounds.tone(i * 0.055, 0.0045, 0.045, 4350, 4300);
    }
    // Once, as the month opens.
    if (scene.rooster && this.lastHour > 0.5 && hour < 0.1) this.sing(CROW, 0.045, 1, 'triangle');
    this.lastHour = hour;
  }

  private sing(song: Song, volume: number, pitch: number, wave: OscillatorType = 'sine'): void {
    for (const [at, long, from, to] of song) this.sounds.tone(at, volume, long, from * pitch, to * pitch, wave);
  }
}
