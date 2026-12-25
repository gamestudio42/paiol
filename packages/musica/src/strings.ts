import { BORDAO_NOTES, BORDAO_SECONDS, VIOLA_NOTES, VIOLA_SECONDS } from './notes';

const hertz = (note: number): number => 440 * 2 ** ((note - 69) / 12);

/** A plucked pair of steel strings made in code: a noise that goes round and loses its shine. */
function pluck(context: BaseAudioContext, note: number, paired: boolean): AudioBuffer {
  const rate = context.sampleRate;
  const seconds = paired ? 2.6 : 2;
  const buffer = context.createBuffer(1, Math.floor(rate * seconds), rate);
  const out = buffer.getChannelData(0);
  const strings = paired ? [[hertz(note), 0.6, 0], [hertz(note < 60 ? note + 12 : note) * 1.003, 0.45, 0.009]] as const : [[hertz(note), 0.8, 0]] as const;
  for (const [frequency, volume, late] of strings) {
    const exact = rate / frequency - 0.5;
    const size = Math.floor(exact);
    // The part of a step that is left over tunes the string.
    const rest = exact - size;
    const all = (1 - rest) / (1 + rest);
    const line = new Float32Array(size);
    let soft = 0;
    for (let i = 0; i < size; i++) line[i] = soft += (Math.random() * 2 - 1 - soft) * (paired ? 0.6 : 0.25);
    const keep = Math.min(0.9985, 0.9965 - (note - 50) * 0.00006);
    let [before, lastIn, lastOut] = [0, 0, 0];
    for (let i = Math.floor(late * rate), j = 0; i < out.length; i++, j = (j + 1) % size) {
      const now = line[j]!;
      const mean = keep * (now + before) * 0.5;
      before = now;
      lastOut = all * mean + lastIn - all * lastOut;
      lastIn = mean;
      line[j] = lastOut;
      out[i]! += now * volume;
    }
  }
  let peak = 0;
  for (const s of out) peak = Math.max(peak, Math.abs(s));
  const fade = Math.floor(rate * 0.3);
  for (let i = 0; i < out.length; i++) out[i]! *= (0.42 / (peak || 1)) * Math.min(1, i / 30, (out.length - i) / fade);
  return buffer;
}

interface Cut { readonly buffer: AudioBuffer; readonly at: number; readonly seconds: number; readonly rate: number }

/** The strings: the recorded ones when their files came, and others made in code until then. */
export class Strings {
  viola: AudioBuffer | null = null;
  bordao: AudioBuffer | null = null;
  private readonly made = new Map<string, AudioBuffer>();
  private take = 0;

  constructor(private readonly context: BaseAudioContext) {}

  private find(note: number, low: boolean): Cut {
    const file = low ? this.bordao : this.viola;
    if (!file) {
      const key = `${note}${low}`;
      let buffer = this.made.get(key);
      if (!buffer) this.made.set(key, buffer = pluck(this.context, note, !low));
      return { buffer, at: 0, seconds: buffer.duration, rate: 1 };
    }
    const notes = low ? BORDAO_NOTES : VIOLA_NOTES;
    let best = notes[0]!;
    for (const one of notes) if (Math.abs(one[0] - note) < Math.abs(best[0] - note)) best = one;
    // Two takes of each note, one after the other, so that no note repeats itself.
    const takes = notes.filter(([n]) => n === best[0]);
    const [recorded, at] = takes[this.take++ % takes.length]!;
    return { buffer: file, at, seconds: low ? BORDAO_SECONDS : VIOLA_SECONDS, rate: 2 ** ((note - recorded) / 12) };
  }

  /** Plays one note. Soft ones are also darker, like the flesh of the thumb. */
  play(note: number, at: number, volume: number, long: number, to: AudioNode, options: { low?: boolean; pan?: number } = {}): void {
    const { context } = this;
    const { buffer, at: from, seconds, rate } = this.find(note, options.low ?? false);
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = rate * (1 + (Math.random() - 0.5) * 0.0015);
    const tone = context.createBiquadFilter();
    tone.type = 'lowpass';
    tone.frequency.value = 1500 + 9000 * Math.min(1, volume * 1.6);
    const gain = context.createGain();
    gain.gain.setValueAtTime(volume, at);
    gain.gain.setTargetAtTime(0, at + long, 0.11);
    let end: AudioNode = source.connect(tone).connect(gain);
    if (options.pan) {
      const pan = context.createStereoPanner();
      pan.pan.value = options.pan;
      end = end.connect(pan);
    }
    end.connect(to);
    source.start(at, from, Math.min(seconds, (long + 0.7) * rate));
  }
}
