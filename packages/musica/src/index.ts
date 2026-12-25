import { Band } from './band';
import { load } from './load';
import type { Feast, Moment } from './moment';
import { Nature } from './nature';
import type { SongName } from './songs';
import { Strings } from './strings';

export type { Feast, Moment } from './moment';
export type { Voice } from './nature';
export { SONGS } from './songs';
export type { SongName } from './songs';

const clamp = (x: number, low = 0, high = 1): number => Math.max(low, Math.min(high, x));
/** Seconds written ahead. A slow frame does not break the music. */
const AHEAD = 0.6;
/** From here on the feast is only a murmur, and up to there it is right beside. */
const FEAST_NEAR = 16;
const FEAST_FAR = 85;

const FEAST_SONG: Readonly<Record<Feast, SongName | null>> = { mass: null, folia: 'folia', reis: 'folia', 'sao-joao': 'fogueira', quermesse: 'fogueira' };

/** The song that fits the moment. */
export function songFor({ night, rain, dry, hour }: Moment): SongName {
  if (night > 0.45 || hour > 0.85) return 'candeeiro';
  if (rain > 0.25) return 'garoa';
  return dry > 0.5 ? 'estrada' : 'terreiro';
}

/** The music and the recorded sounds of the place. */
export class Musica {
  readonly nature: Nature;
  private readonly strings: Strings;
  private readonly band: Band;
  private readonly players: Band;
  private readonly musicOut: GainNode;
  private readonly natureOut: GainNode;
  private readonly natureTone: BiquadFilterNode;
  private readonly tape: BiquadFilterNode;
  private readonly bandOut: GainNode;
  private readonly crackle: GainNode;
  private readonly feastOut: GainNode;
  private readonly feastTone: BiquadFilterNode;
  private readonly fingers: GainNode;
  private volumes = { music: 1, nature: 1 };
  private rest = 1.5;
  private touched = -1;
  private step = 0;
  private lastFeast: Feast | null = null;

  /** `folder` is where the files are, with the bar at the end. Everything goes to `out`. */
  constructor(private readonly context: BaseAudioContext, out: AudioNode = context.destination, private readonly folder = 'som/') {
    this.strings = new Strings(context);
    const gain = (value: number, to: AudioNode): GainNode => { const node = context.createGain(); node.gain.value = value; node.connect(to); return node; };
    const filter = (type: BiquadFilterType, frequency: number, to: AudioNode, q = 0.5): BiquadFilterNode => { const node = context.createBiquadFilter(); node.type = type; node.frequency.value = frequency; node.Q.value = q; node.connect(to); return node; };

    const calm = context.createDynamicsCompressor();
    calm.threshold.value = -16;
    calm.ratio.value = 3;
    calm.attack.value = 0.012;
    calm.release.value = 0.22;
    // Under the birds, not over them.
    calm.connect(gain(0.72, out));
    this.musicOut = gain(1, calm);

    // The room: a small one, of boards.
    const room = context.createConvolver();
    room.buffer = this.makeRoom();
    room.connect(this.musicOut);

    // An old tape: it wavers, it rounds the peaks and it loses the highs.
    const clean = filter('highpass', 55, this.musicOut);
    this.tape = filter('lowpass', 5200, clean, 0.4);
    const warm = context.createWaveShaper();
    warm.curve = Float32Array.from({ length: 513 }, (_, i) => Math.tanh(((i - 256) / 256) * 1.5) / Math.tanh(1.5));
    warm.connect(this.tape);
    const waver = context.createDelay(0.05);
    waver.delayTime.value = 0.012;
    waver.connect(warm);
    for (const [speed, depth] of [[0.43, 0.0009], [5.3, 0.00003]] as const) {
      const wave = context.createOscillator();
      wave.frequency.value = speed;
      const amount = context.createGain();
      amount.gain.value = depth;
      wave.connect(amount).connect(waver.delayTime);
      wave.start();
    }
    this.bandOut = gain(1, waver);
    this.bandOut.connect(gain(0.2, room));
    this.band = new Band(context, this.strings, this.bandOut);
    this.crackle = gain(0, this.tape);
    this.spinRecord();

    // The players of the feast are in the place, not on the tape.
    this.feastTone = filter('lowpass', 600, this.musicOut);
    this.feastTone.connect(gain(0.3, room));
    this.feastOut = gain(0, this.feastTone);
    this.players = new Band(context, this.strings, this.feastOut);

    this.fingers = gain(1, this.musicOut);
    this.fingers.connect(gain(0.45, room));

    this.natureOut = gain(1, out);
    this.natureTone = filter('lowpass', 16000, this.natureOut);
    this.nature = new Nature(context, this.natureTone, folder);
  }

  /** Fetches the files. The music may start before: until they come, or if they never do, the strings are made in code. */
  async open(): Promise<void> {
    const [viola, bordao] = await Promise.all([load(this.context, `${this.folder}viola.ogg`), load(this.context, `${this.folder}bordao.ogg`), this.nature.open()]);
    this.strings.viola = viola;
    this.strings.bordao = bordao;
  }

  /** 0..1 each. */
  setVolume(kind: 'music' | 'nature', volume: number): void {
    this.volumes[kind] = clamp(volume);
    // The ear hears steps, not amounts.
    (kind === 'music' ? this.musicOut : this.natureOut).gain.setTargetAtTime(this.volumes[kind] ** 1.6, this.context.currentTime, 0.12);
  }

  /** Every frame, with the seconds since the last one. */
  update(dt: number, moment: Moment): void {
    this.nature.update(dt, moment);
    this.balance(moment);
    const { context, band, players } = this;
    const now = context.currentTime;

    const { feast } = moment;
    const feastSong = feast && FEAST_SONG[feast];
    if (feast !== this.lastFeast) {
      if (!feastSong) players.finish();
      this.lastFeast = feast;
    }
    if (feastSong && !players.playing && players.next < now + AHEAD) players.begin(feastSong, Math.max(now + 0.1, players.next));
    players.mood = { duet: 1, pad: 0, drums: 1, busy: 0 };
    players.advance(now + AHEAD);

    const { homes, night, rain } = moment;
    band.mood = {
      duet: homes >= 2 ? clamp(0.45 + homes * 0.07) : 0,
      pad: homes >= 5 ? clamp(0.4 + (homes - 5) * 0.12) : 0,
      drums: clamp(0.75 + homes * 0.04) * (1 - night * 0.5) * (1 - rain * 0.3) + (moment.holding ? 0.15 : 0),
      busy: moment.holding ? 1 : 0,
    };
    const wanted = songFor(moment);
    if (band.playing) {
      if (feastSong || moment.feast === 'mass' || band.song !== wanted) { band.finish(); this.rest = Math.min(this.rest, 2.5); }
    } else if (!feastSong && moment.feast !== 'mass' && this.volumes.music > 0 && now > band.next) {
      if ((this.rest -= dt) < 0) {
        // After it the place is heard alone for a while.
        this.rest = 9 + Math.random() * 14;
        band.begin(wanted, now + 0.12);
      }
    }
    band.advance(now + AHEAD);
  }

  private balance({ feast, feastDistance, far = 0.4, menu, inside, night, rain, holding }: Moment): void {
    const now = this.context.currentTime;
    const to = (param: AudioParam, value: number, time: number): void => { param.setTargetAtTime(value, now, time); };
    const near = feast && FEAST_SONG[feast] ? clamp(1 - (feastDistance - FEAST_NEAR) / (FEAST_FAR - FEAST_NEAR)) * (1 - 0.45 * clamp(far)) : 0;
    const walls = inside ? 0.35 : 1;
    // It never goes quite silent: from afar the wind still brings a little of it.
    to(this.feastOut.gain, (0.16 + 0.89 * near ** 1.5) * (inside ? 0.6 : 1), 0.7);
    to(this.feastTone.frequency, (450 + 9500 * near ** 2) * walls, 0.5);
    to(this.bandOut.gain, menu ? 0.8 : 1, 0.4);
    to(this.tape.frequency, menu ? 1700 : (5200 - 1500 * night - 1100 * rain + (holding ? 1500 : 0)), 0.45);
    to(this.crackle.gain, this.band.playing ? (menu ? 0.05 : 0.032) : 0.008, 1.2);
    to(this.natureTone.frequency, inside ? 1100 : 16000 - 7000 * clamp(far), 0.5);
  }

  /** The pointer goes over a button, a piece or a house: a string answers, always in the chord of the moment. */
  touch(): void {
    const now = this.context.currentTime;
    if (now - this.touched < 0.07) return;
    // A pause starts the phrase again.
    if (now - this.touched > 1.4) this.step = 0;
    this.touched = now;
    const notes = this.chordNow.slice(1).map((n) => n + 12);
    const walk = [0, 2, 1, 3, 2, 4, 3, 1];
    this.strings.play(notes[walk[this.step++ % walk.length]!]!, now + 0.005, 0.13, 0.7, this.fingers, { pan: 0.1 });
  }

  /** A piece meets the ground: the whole hand goes down the strings. */
  strum(): void {
    const now = this.context.currentTime;
    this.chordNow.slice(1).forEach((note, i) => this.strings.play(note + (i > 2 ? 12 : 0), now + 0.03 + i * 0.022, 0.22, 1.5, this.fingers, { pan: (i - 2) * 0.15 }));
  }

  /** A wish came true, or someone arrived. */
  cheer(): void {
    const now = this.context.currentTime;
    const [, , a, b, c, d] = this.chordNow;
    [a, b, c, d, a + 24].forEach((note, i) => this.strings.play(i < 4 ? note + 12 : note, now + i * 0.1, 0.24 - i * 0.02, i === 4 ? 2.2 : 0.8, this.fingers));
  }

  private get chordNow(): Band['chord'] { return (this.lastFeast && this.players.playing ? this.players : this.band).chord; }

  private makeRoom(): AudioBuffer {
    const { context } = this;
    const buffer = context.createBuffer(2, Math.floor(context.sampleRate * 1.5), context.sampleRate);
    for (let side = 0; side < 2; side++) {
      const samples = buffer.getChannelData(side);
      let soft = 0;
      for (let i = 0; i < samples.length; i++) {
        const t = i / context.sampleRate;
        soft += ((Math.random() * 2 - 1) - soft) * (0.5 * Math.exp(-t * 2) + 0.08);
        samples[i] = soft * Math.exp(-t * 4.4) * Math.min(1, t / 0.008);
      }
    }
    return buffer;
  }

  /** Dust on an old record, eleven seconds long. */
  private spinRecord(): void {
    const { context } = this;
    const buffer = context.createBuffer(1, context.sampleRate * 11, context.sampleRate);
    const samples = buffer.getChannelData(0);
    let hiss = 0;
    for (let i = 0; i < samples.length; i++) samples[i] = (hiss += ((Math.random() * 2 - 1) - hiss) * 0.3) * 0.06;
    for (let n = 0; n < 11 * 7; n++) {
      const at = Math.floor(Math.random() * (samples.length - 200));
      const size = 0.15 + Math.random() ** 4 * 0.85;
      for (let i = 0; i < 90; i++) samples[at + i]! += (Math.random() * 2 - 1) * size * Math.exp(-i / 14);
    }
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.connect(this.crackle);
    source.start();
  }
}
