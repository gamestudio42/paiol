import { SONGS } from './songs';
import type { Bar, Chord, Song, SongName } from './songs';
import type { Strings } from './strings';

/** How the band plays right now. All 0..1. */
export interface Mood {
  /** A second viola, a third below. */
  duet: number;
  /** The accordion, holding the chord far behind. */
  pad: number;
  /** Hands and feet: kick, claps, shaker. */
  drums: number;
  /** Someone is building: the thumb goes twice as fast. */
  busy: number;
}
interface Turn { readonly bar: Bar; readonly tune: boolean; readonly late: boolean; readonly last: boolean; readonly phrase: boolean }

const between = (from: number, to: number): number => from + Math.random() * (to - from);

/** The highest note of the chord that is at least a third under the tune. */
function under(note: number, chord: Chord): number {
  const tones = new Set(chord.map((n) => n % 12));
  for (let n = note - 3; n > note - 10; n--) if (tones.has(((n % 12) + 12) % 12)) return n;
  return note - 12;
}

/** Plays songs bar by bar, always a little ahead of the clock. */
export class Band {
  song: SongName | null = null;
  chord: Chord = SONGS.terreiro.parts.A[0]!.chord;
  /** When the next bar starts. */
  next = 0;
  private queue: Turn[] = [];
  private turns = 0;
  mood: Mood = { duet: 0, pad: 0, drums: 1, busy: 0 };
  private readonly noise: AudioBuffer;
  private readonly soft: BiquadFilterNode;

  constructor(private readonly context: BaseAudioContext, private readonly strings: Strings, private readonly out: AudioNode) {
    this.noise = context.createBuffer(1, context.sampleRate, context.sampleRate);
    const samples = this.noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    this.soft = context.createBiquadFilter();
    this.soft.type = 'lowpass';
    this.soft.frequency.value = 1300;
    this.soft.connect(out);
  }

  get playing(): boolean { return this.queue.length > 0; }

  begin(name: SongName, at: number): void {
    const song: Song = SONGS[name];
    this.song = name;
    this.next = at;
    this.turns = 0;
    this.queue = [];
    const seen = new Set<string>();
    for (const letter of song.form) {
      const bars = letter === 'i' ? song.parts.A!.slice(0, song.bpm > 85 ? 2 : 4) : song.parts[letter]!;
      bars.forEach((bar, i) => this.queue.push({ bar, tune: letter !== 'i', late: seen.has(letter) || letter > 'A', last: false, phrase: i % 4 === 3 }));
      seen.add(letter);
    }
    this.queue.push({ bar: song.parts.A![0]!, tune: false, late: false, last: true, phrase: true });
  }

  /** Lets the phrase end, then rests on the chord of home. */
  finish(): void {
    const end = this.queue.findIndex((turn) => turn.phrase);
    if (end < 0 || this.queue.length <= end + 2) return;
    this.queue = [...this.queue.slice(0, end + 1), this.queue.at(-1)!];
  }
  stop(): void { this.queue = []; }

  /** Writes ahead every bar that starts before `until`. */
  advance(until: number): void {
    const now = this.context.currentTime;
    if (this.queue.length && this.next < now - 0.05) this.next = now + 0.08; // The window was asleep.
    while (this.queue.length && this.next < until) this.play(this.queue.shift()!);
  }

  private play({ bar, tune, late, last }: Turn): void {
    const song: Song = SONGS[this.song!];
    const { mood, strings, out } = this;
    const beat = 60 / song.bpm;
    const start = this.next;
    /** Swings the halves, and nobody plays exactly on the clock. */
    const when = (b: number, loose = 0.012): number => {
      const half = b % 1;
      return start + (Math.floor(b) + (half < 0.5 ? half * 2 * song.swing : song.swing + (half - 0.5) * 2 * (1 - song.swing))) * beat + Math.random() * loose;
    };
    this.chord = bar.chord;
    this.next += beat * 4;
    this.turns++;
    const [low, ...voices] = bar.chord;
    if (last) {
      strings.play(low, start, 0.5, 2.2, out, { low: true });
      voices.forEach((note, i) => strings.play(note, start + 0.03 + i * 0.075, 0.3 - i * 0.02, 2.8, out, { pan: (i - 2) * 0.28 }));
      strings.play(voices[4]! + 12, start + 0.55, 0.16, 2.6, out);
      return;
    }

    // The thumb.
    for (const [b, string, strength] of song.picking) {
      if (string === 0) { strings.play(low < 45 ? low + 12 : low, when(b), 0.3 * strength, beat * 2.2, out, { pan: -0.2 }); continue; }
      strings.play(voices[string - 1]!, when(b), 0.25 * strength * between(0.8, 1.1), beat * 1.9, out, { pan: (string - 3) * 0.3 });
      if (mood.busy > 0.4 && b % 1 === 0.5) strings.play(voices[(string + 1) % 5]!, when(b + 0.25), 0.13 * mood.busy, beat, out, { pan: 0.5 });
    }
    // Rasgueado: down on the beat and up on the half.
    for (const [b, strength] of song.strums ?? []) {
      const down = b % 1 === 0;
      const order = down ? voices : [...voices].reverse().slice(0, 4);
      order.forEach((note, i) => strings.play(note, when(b, 0.005) + i * 0.009, 0.15 * strength, beat * (down ? 0.42 : 0.3), out, { pan: 0.45 }));
    }
    // The low strings of the guitar.
    strings.play(low, when(0, 0.006), 0.36, beat * 1.6, out, { low: true });
    if (song.strums) strings.play(low < 43 ? low + 7 : low - 5, when(2, 0.006), 0.3, beat * 0.9, out, { low: true });
    else strings.play(low, when(this.turns % 2 ? 2.5 : 2, 0.006), 0.22, beat * 1.2, out, { low: true });

    if (tune) this.sing(bar, late, song, when, beat);
    if (song.accordion || (mood.pad > 0.05 && this.turns % 8 > 3)) this.hold(voices, start, beat * 4, song.accordion ? 0.4 : mood.pad * 0.55);
    this.drum(song, when, beat);
  }

  private sing(bar: Bar, late: boolean, song: Song, when: (beat: number, loose?: number) => number, beat: number): void {
    const { mood, strings, out } = this;
    for (const { note, at, long } of bar.tune) {
      const time = when(at, 0.016);
      const strength = (at % 1 ? 0.4 : 0.48) * between(0.88, 1.06);
      const pan = -0.22;
      // A hammered finger now and then, from the step below.
      if (long >= 1 && Math.random() < (late ? 0.22 : 0.1)) {
        strings.play(note - 2, time - 0.075, strength * 0.5, 0.05, out, { pan });
        strings.play(note, time, strength * 0.95, beat * long * 0.95, out, { pan });
      } else strings.play(note, time, strength, beat * long * 0.95, out, { pan });
      if (mood.duet > 0.05 || song.accordion) strings.play(under(note, bar.chord), time + between(0.008, 0.02), strength * 0.62 * (song.accordion ? 1 : mood.duet), beat * long * 0.9, out, { pan: 0.5 });
      if (song.accordion && late) this.reed(note, time, beat * long * 0.92, 0.05);
      // Long notes get an answer from the thin strings.
      if (late && !song.accordion && long >= 3) [1, 2.5].forEach((b, i) => strings.play(bar.chord[4 - i]! + 12, when(at + b), 0.12, beat, out, { pan: 0.6 }));
    }
  }

  /** One reed of the accordion. */
  private reed(note: number, at: number, long: number, volume: number): void {
    const { context } = this;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(volume, at + 0.05);
    gain.gain.setValueAtTime(volume * 0.85, at + Math.max(0.06, long - 0.05));
    gain.gain.linearRampToValueAtTime(0, at + long + 0.06);
    const tone = context.createBiquadFilter();
    tone.type = 'lowpass';
    tone.frequency.value = 2400;
    for (const cents of [-7, 7]) {
      const wave = context.createOscillator();
      wave.type = 'sawtooth';
      wave.frequency.value = 440 * 2 ** ((note - 69) / 12);
      wave.detune.value = cents;
      wave.connect(tone);
      wave.start(at);
      wave.stop(at + long + 0.1);
    }
    tone.connect(gain).connect(this.out);
  }

  /** The bellows open slowly behind everyone. */
  private hold(voices: readonly number[], at: number, long: number, strength: number): void {
    const { context } = this;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(0.03 * strength, at + long * 0.35);
    gain.gain.linearRampToValueAtTime(0, at + long + 0.25);
    for (const note of voices.slice(1, 4)) for (const cents of [-6, 6]) {
      const wave = context.createOscillator();
      wave.type = 'sawtooth';
      wave.frequency.value = 440 * 2 ** ((note - 69) / 12);
      wave.detune.value = cents;
      wave.connect(gain);
      wave.start(at);
      wave.stop(at + long + 0.3);
    }
    gain.connect(this.soft);
  }

  private drum(song: Song, when: (beat: number, loose?: number) => number, beat: number): void {
    const amount = this.mood.drums;
    if (amount < 0.05) return;
    for (const [b, strength] of song.kick) this.thump(when(b, 0.004), 0.27 * strength * amount, song.accordion ? 72 : 56);
    // Hands of the catira, soft and a little behind the beat.
    for (const [b, strength] of song.clap) for (const late of [0.012, 0.022, 0.035]) this.brush(when(b, 0.004) + late, 0.09, 0.13 * strength * amount, 1250, 1.1);
    for (let i = 0; i < 8; i++) if (song.shaker) this.brush(when(i / 2, 0.006), 0.05, 0.028 * song.shaker * amount * (i % 2 ? 1.3 : 0.7) * between(0.7, 1.1), 6200, 0.9);
    if (song.triangle) for (let i = 0; i < 8; i++) this.ting(when(i / 2, 0.004), (i % 4 === 2 ? 0.02 : 0.008) * amount, i % 4 === 2 ? beat * 0.8 : 0.05);
  }

  private thump(at: number, volume: number, frequency: number): void {
    const { context } = this;
    const wave = context.createOscillator();
    wave.frequency.setValueAtTime(frequency * 2.1, at);
    wave.frequency.exponentialRampToValueAtTime(frequency, at + 0.05);
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(volume, at + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0005, at + 0.26);
    wave.connect(gain).connect(this.out);
    wave.start(at);
    wave.stop(at + 0.28);
    this.brush(at, 0.03, volume * 0.22, 700, 0.8);
  }

  private brush(at: number, long: number, volume: number, frequency: number, q: number): void {
    const { context } = this;
    const source = context.createBufferSource();
    source.buffer = this.noise;
    const band = context.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = frequency;
    band.Q.value = q;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(volume, at + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0003, at + long);
    source.connect(band).connect(gain).connect(this.out);
    source.start(at, Math.random() * 0.8, long + 0.02);
  }

  private ting(at: number, volume: number, long: number): void {
    const { context } = this;
    const gain = context.createGain();
    gain.gain.setValueAtTime(volume, at);
    gain.gain.exponentialRampToValueAtTime(0.0002, at + long + 0.02);
    for (const frequency of [4180, 6310, 9120]) {
      const wave = context.createOscillator();
      wave.frequency.value = frequency;
      wave.connect(gain);
      wave.start(at);
      wave.stop(at + long + 0.05);
    }
    gain.connect(this.out);
  }
}
