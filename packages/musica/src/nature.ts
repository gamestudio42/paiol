import { load } from './load';
import type { Moment } from './moment';

/** Beds that turn without a seam: seconds long, and how loud at most. */
const BEDS = {
  amanhecer: { seconds: 40, volume: 0.9 },
  dia: { seconds: 44, volume: 0.8 },
  tarde: { seconds: 30, volume: 0.7 },
  noite: { seconds: 40, volume: 0.42 },
  'noite-seca': { seconds: 40, volume: 0.5 },
  chuva: { seconds: 26, volume: 1.5 },
  vento: { seconds: 44, volume: 0.8 },
  fogo: { seconds: 22, volume: 0.55 },
  agua: { seconds: 24, volume: 0.7 },
} as const;
type Bed = keyof typeof BEDS;

const VOICES = ['galo-1', 'galo-2', 'galinhas', 'boi', 'carro-de-boi', 'trovao', 'cachorro', 'latido-1', 'latido-2', 'latido-3', 'latido-4', 'machado', 'bigorna', 'cascos', 'sino', 'quero-quero', 'pomba', 'bem-te-vi-1', 'bem-te-vi-2', 'canario-1', 'canario-2', 'canario-3', 'canario-4', 'seriema-1', 'seriema-2', 'sagui-1', 'sagui-2', 'sagui-3', 'sagui-4', 'sagui-5', 'sagui-6', 'sagui-7'] as const;
export type Voice = (typeof VOICES)[number];

const clamp = (x: number): number => Math.max(0, Math.min(1, x));
/** 0 before `from`, 1 after `to`. */
const rise = (x: number, from: number, to: number): number => clamp((x - from) / (to - from));

/** How loud each bed is at this moment. */
function bedsAt({ hour, night, rain, dry, fire = 0, water = 0 }: Moment, gust: number): Record<Bed, number> {
  const dry01 = clamp(dry);
  const birds = (1 - night) * (1 - 0.85 * clamp(rain * 1.6));
  const dawn = 1 - rise(hour, 0.1, 0.22);
  const dusk = rise(hour, 0.6, 0.75);
  return {
    amanhecer: birds * dawn,
    dia: birds * (1 - dawn) * (1 - 0.6 * dusk),
    tarde: birds * dusk,
    noite: night * (1 - dry01) * (1 - 0.4 * rain),
    'noite-seca': night * dry01 * (1 - 0.6 * rain),
    chuva: clamp(rain * 1.1),
    vento: (0.12 + 0.28 * gust) * (0.6 + 0.4 * dry01) + rain * 0.25,
    fogo: clamp(fire),
    agua: clamp(water),
  };
}

/** What may be heard now and then. `every` is the usual wait, in seconds. */
const CALLS: readonly { voices: readonly Voice[]; every: number; volume: number; far: number; when: (m: Moment) => boolean }[] = [
  // One far in the woods. The ones in sight sing by themselves.
  { voices: ['bem-te-vi-1', 'bem-te-vi-2'], every: 70, volume: 0.12, far: 4200, when: (m) => m.night < 0.3 && m.rain < 0.3 && m.hour < 0.6 },
  { voices: ['pomba'], every: 40, volume: 0.2, far: 1500, when: (m) => m.night < 0.3 && m.rain < 0.2 },
  { voices: ['quero-quero'], every: 75, volume: 0.13, far: 3200, when: (m) => m.rain < 0.3 },
  { voices: ['galinhas'], every: 34, volume: 0.4, far: 4500, when: (m) => !!m.hens && m.night < 0.3 && m.rain < 0.3 },
  { voices: ['boi'], every: 48, volume: 0.32, far: 1300, when: (m) => !!m.cattle && m.night < 0.6 },
  // Far away, in the dark. The dogs of the houses bark by themselves.
  { voices: ['cachorro'], every: 60, volume: 0.25, far: 1600, when: (m) => m.homes > 0 && m.night > 0.4 },
  { voices: ['machado'], every: 14, volume: 0.24, far: 2200, when: (m) => !!m.carpentry && m.night < 0.2 && m.rain < 0.3 },
  { voices: ['bigorna'], every: 11, volume: 0.12, far: 3500, when: (m) => !!m.smithy && m.night < 0.2 },
  { voices: ['carro-de-boi'], every: 170, volume: 0.3, far: 2400, when: (m) => m.night < 0.2 && m.rain < 0.3 && !m.feast },
];

/** Recorded sounds of the place. Without the files it stays silent, and `ready` stays false. */
export class Nature {
  ready = false;
  private readonly beds = new Map<Bed, { gain: GainNode; source: AudioBufferSourceNode | null; coming: boolean; quiet: number; level: number }>();
  private readonly voices = new Map<Voice, AudioBuffer>();
  private readonly waits = CALLS.map(({ every }) => every * (0.2 + Math.random() * 0.6));
  private time = 0;
  private lastHour = -1;
  private thunder = 6;
  private missing = false;

  constructor(private readonly context: BaseAudioContext, private readonly out: AudioNode, private readonly folder: string) {}

  async open(): Promise<void> {
    const first = await load(this.context, `${this.folder}galo-1.ogg`);
    if (!first) { this.missing = true; return; }
    this.voices.set('galo-1', first);
    this.ready = true;
    await Promise.all(VOICES.slice(1).map(async (name) => {
      const buffer = await load(this.context, `${this.folder}${name}.ogg`);
      if (buffer) this.voices.set(name, buffer);
    }));
  }

  update(dt: number, moment: Moment): void {
    if (this.missing || !this.ready) return;
    this.time += dt;
    const gust = clamp(0.5 + 0.5 * Math.sin(this.time * 0.23) * Math.sin(this.time * 0.071 + 1) + 0.2 * Math.sin(this.time * 0.61));
    const levels = bedsAt(moment, gust);
    for (const name of Object.keys(BEDS) as Bed[]) this.setBed(name, levels[name], dt);
    this.call(dt, moment);
  }

  /** Beds open only when they are heard, and leave the memory after a minute of silence. */
  private setBed(name: Bed, level: number, dt: number): void {
    const { context } = this;
    let bed = this.beds.get(name);
    if (!bed) {
      if (level < 0.01) return;
      const gain = context.createGain();
      gain.gain.value = 0;
      gain.connect(this.out);
      this.beds.set(name, bed = { gain, source: null, coming: false, quiet: 0, level: 0 });
    }
    if (Math.abs(level - bed.level) > 0.004 || (level < 0.01 && bed.level > 0)) {
      bed.level = level < 0.01 ? 0 : level;
      bed.gain.gain.setTargetAtTime(bed.level * BEDS[name].volume, context.currentTime, 1.6);
    }
    bed.quiet = bed.level ? 0 : bed.quiet + dt;
    if (bed.source && bed.quiet > 60) { bed.source.stop(); bed.source.disconnect(); bed.source = null; }
    if (bed.source || bed.coming || !bed.level) return;
    const waiting = bed;
    waiting.coming = true;
    void load(context, `${this.folder}${name}.ogg`).then((buffer) => {
      if (!buffer) return; // It stays as coming, so it is not asked for again.
      waiting.coming = false;
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.loopEnd = Math.min(buffer.duration, BEDS[name].seconds);
      source.connect(waiting.gain);
      source.start(0, Math.random() * source.loopEnd);
      waiting.source = source;
    });
  }

  private call(dt: number, moment: Moment): void {
    CALLS.forEach(({ voices, every, volume, far, when }, i) => {
      if (!when(moment)) return;
      if ((this.waits[i]! -= dt) > 0) return;
      this.waits[i] = every * (0.5 + Math.random());
      this.say(voices[Math.floor(Math.random() * voices.length)]!, volume * (0.6 + Math.random() * 0.4), far);
    });
    const { hour, rain, rooster } = moment;
    // Once, as the month opens, and another one answers from far away.
    if (rooster && this.lastHour > 0.5 && hour < 0.1) {
      this.say('galo-2', 0.3, 5000, 0.4);
      this.say('galo-1', 0.16, 2200, 3.4);
    }
    this.lastHour = hour;
    if (rain > 0.75 && (this.thunder -= dt) < 0) {
      this.thunder = 16 + Math.random() * 26;
      this.say('trovao', 0.5 + Math.random() * 0.3, 900);
    }
  }

  /** One sound, from some side. False when its file did not come. */
  say(name: Voice, volume: number, far = 12000, delay = 0, pan = Math.random() * 1.2 - 0.6): boolean {
    const buffer = this.voices.get(name);
    if (!buffer) return false;
    const { context } = this;
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = name === 'sino' ? 1 : 0.95 + Math.random() * 0.1;
    // The air takes the shine away from what is distant.
    const air = context.createBiquadFilter();
    air.type = 'lowpass';
    air.frequency.value = far;
    const gain = context.createGain();
    gain.gain.value = volume;
    const side = context.createStereoPanner();
    side.pan.value = pan;
    source.connect(air).connect(gain).connect(side).connect(this.out);
    source.start(context.currentTime + delay);
    return true;
  }
}
