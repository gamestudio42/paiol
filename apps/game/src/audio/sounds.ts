import { isNewPiece, NEW_PIECES } from '@paiol/pecas-novas';
import type { NewPieceType, PieceType } from '@paiol/sim';

type Matter = 'wood' | 'stone' | 'earth' | 'leaf';

const MATTER: Record<Exclude<PieceType, NewPieceType>, Matter> = {
  house: 'stone', room: 'wood', porch: 'wood', 'outdoor-kitchen': 'stone', paiol: 'wood', coop: 'wood', well: 'stone', oven: 'stone',
  garden: 'earth', bench: 'wood', 'mango-tree': 'leaf', clothesline: 'wood', cart: 'wood',
  shed: 'wood', pigsty: 'wood', pasture: 'wood', dovecote: 'wood', field: 'leaf', 'orange-tree': 'leaf', flowers: 'leaf', fence: 'wood',
  bonfire: 'wood', chapel: 'stone', privy: 'wood',
  smokehouse: 'stone', 'jerky-rack': 'wood', monjolo: 'wood', 'sweet-kitchen': 'stone', dairy: 'stone', 'coffee-yard': 'stone',
  'village-chapel': 'stone', church: 'stone', 'wayside-cross': 'wood', nativity: 'wood', 'food-stall': 'wood', 'sweet-stall': 'wood', 'drink-stall': 'wood', auction: 'wood', 'music-stage': 'wood', 'feast-mast': 'wood', 'feast-bonfire': 'wood', carpentry: 'wood', pottery: 'stone', store: 'stone', smithy: 'stone', butchery: 'stone', tannery: 'wood', 'shoe-shop': 'stone', 'lean-to': 'wood', 'big-tree': 'leaf', spout: 'stone',
};
/** Among the new ones, most of the yard is of wood and most of the largo is of masonry. */
const STONE: readonly PieceType[] = ['stone-wall', 'stepping-stones', 'brick-path', 'jars', 'grindstone', 'school', 'library', 'bakery', 'apothecary', 'haberdashery', 'town-house', 'two-floor-house', 'fountain'];
const EARTH: readonly PieceType[] = ['compost', 'pond', 'drying-mat', 'sacks'];
const isKnown = (type: PieceType): type is keyof typeof MATTER => Object.hasOwn(MATTER, type);
function matterOf(type: PieceType): Matter {
  if (isKnown(type)) return MATTER[type];
  if (STONE.includes(type)) return 'stone';
  if (EARTH.includes(type)) return 'earth';
  const group = isNewPiece(type) ? NEW_PIECES[type].group : 'fences';
  return group === 'orchard' || group === 'garden' || type === 'hedge' ? 'leaf' : 'wood';
}
/** Big things sound lower. */
const WEIGHT: Partial<Record<PieceType, number>> = { church: 1.9, 'village-chapel': 1.6, house: 1.5, room: 1.3, porch: 1.1, paiol: 1.3, 'outdoor-kitchen': 1.3, 'mango-tree': 1.2, 'big-tree': 1.4, bench: 0.6, clothesline: 0.65 };

export type Volume = 'off' | 'low' | 'mid' | 'high';
export const VOLUME_NAMES: Record<Volume, string> = { off: 'Sem', low: 'Baixa', mid: 'Média', high: 'Alta' };
export const AMOUNT: Record<Volume, number> = { off: 0, low: 0.4, mid: 0.7, high: 1 };
/** How loud everything made here is at most. */
const LOUDEST = 0.5;

/** Every sound is made here, from noise and a few tones. */
export class Sounds {
  private volume: Volume = 'high';
  context: AudioContext | null = null;
  private out: GainNode | null = null;
  private noise: AudioBuffer | null = null;

  /** Browsers only allow sound after a click or a key. */
  wake(): void {
    if (!this.context) {
      const context = new AudioContext();
      this.context = context;
      this.out = context.createGain();
      this.out.gain.value = LOUDEST * AMOUNT[this.volume] ** 1.6;
      this.out.connect(context.destination);
      this.noise = context.createBuffer(1, context.sampleRate, context.sampleRate);
      const samples = this.noise.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    }
    if (this.context.state === 'suspended') void this.context.resume();
  }

  private get on(): boolean { return this.volume !== 'off'; }

  setVolume(volume: Volume): void {
    this.volume = volume;
    if (this.context) this.out?.gain.setTargetAtTime(LOUDEST * AMOUNT[volume] ** 1.6, this.context.currentTime, 0.05);
  }

  /** Someone clicked already, so there is sound to make. */
  get awake(): boolean { return this.on && this.context?.state === 'running'; }

  private hit(delay: number, volume: number, length: number, frequency: number, q: number, type: BiquadFilterType = 'bandpass'): void {
    const { context, out, noise } = this;
    if (!this.on || !context || !out || !noise) return;
    const at = context.currentTime + delay;
    const source = context.createBufferSource();
    source.buffer = noise;
    const filter = context.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    filter.Q.value = q;
    const gain = context.createGain();
    gain.gain.setValueAtTime(volume, at);
    gain.gain.exponentialRampToValueAtTime(0.0008, at + length);
    source.connect(filter).connect(gain).connect(out);
    source.start(at, Math.random() * 0.5, length + 0.02);
  }

  tone(delay: number, volume: number, length: number, from: number, to: number, type: OscillatorType = 'sine'): void {
    const { context, out } = this;
    if (!this.on || !context || !out) return;
    const at = context.currentTime + delay;
    const wave = context.createOscillator();
    wave.type = type;
    wave.frequency.setValueAtTime(from, at);
    wave.frequency.exponentialRampToValueAtTime(to, at + length);
    const gain = context.createGain();
    gain.gain.setValueAtTime(volume, at);
    gain.gain.exponentialRampToValueAtTime(0.0008, at + length);
    wave.connect(gain).connect(out);
    wave.start(at);
    wave.stop(at + length + 0.02);
  }

  /** A piece meets the ground, then its boards settle. */
  land(type: PieceType): void {
    const weight = WEIGHT[type] ?? 1;
    const matter = matterOf(type);
    const pitch = (0.94 + Math.random() * 0.12) / weight;
    this.tone(0, 0.75, 0.2 * weight, 120 * pitch, 46);
    if (matter === 'wood') {
      this.hit(0, 1.5, 0.09, 720 * pitch, 5);
      for (let i = 0; i < 3; i++) this.hit(0.07 + i * 0.065 + Math.random() * 0.03, 0.75 - i * 0.18, 0.055, (950 + Math.random() * 700) * pitch, 9);
    } else if (matter === 'stone') {
      this.hit(0, 0.9, 0.16, 380 * pitch, 1.2);
      this.hit(0.08, 0.6, 0.06, 1500 * pitch, 7);
      this.hit(0.17, 0.35, 0.05, 1900 * pitch, 7);
    } else if (matter === 'earth') {
      for (let i = 0; i < 4; i++) this.hit(i * 0.075, 0.55, 0.11, 420 + Math.random() * 250, 0.8);
    } else {
      for (let i = 0; i < 7; i++) this.hit(i * 0.05, 0.2, 0.16, 3200 + Math.random() * 1800, 0.7);
    }
  }

  /** The magnet catches. */
  snap(): void { this.hit(0, 0.5, 0.03, 2100, 6); }
  /** A side was pulled one step longer or shorter. */
  pull(size: number): void { this.hit(0, 0.55, 0.04, 2300 - Math.min(1500, size * 110), 7); }
  /** Roof tiles lifted, or put back. */
  enter(): void { for (let i = 0; i < 6; i++) this.hit(i * 0.045, 0.3, 0.05, 1500 + Math.random() * 900, 6); this.hit(0, 0.35, 0.5, 500, 0.6); }
  turn(): void { this.hit(0, 0.55, 0.045, 1250, 6); this.hit(0.045, 0.35, 0.04, 1550, 6); }
  pick(): void { this.tone(0, 0.13, 0.12, 430, 640, 'triangle'); this.hit(0, 0.3, 0.03, 1700, 5); }
  remove(): void { for (let i = 0; i < 4; i++) this.hit(i * 0.055, 0.7 - i * 0.12, 0.06, 1400 - i * 230, 6); }
  refuse(): void { this.tone(0, 0.22, 0.11, 175, 130, 'triangle'); this.tone(0.1, 0.18, 0.13, 145, 110, 'triangle'); }

  /** Something the family wished for. */
  granted(): void { [523, 659, 784].forEach((f, i) => this.tone(i * 0.11, 0.1, 0.32, f, f * 1.003, 'triangle')); }

  /** One stroke of the church bell. */
  bell(volume: number): void {
    for (const [ratio, share, length] of [[1, 1, 2.6], [2.01, 0.5, 1.7], [2.76, 0.35, 1.2], [5.4, 0.12, 0.5]] as const) this.tone(0, 0.085 * volume * share, length, 392 * ratio, 391 * ratio);
  }

  /** The small bell of the mule that leads. */
  cowbell(): void { for (const [ratio, share] of [[1, 1], [2.7, 0.4]] as const) this.tone(0, 0.022 * share, 0.4, 1180 * ratio, 1172 * ratio); }

  /** Coins on the table. */
  coins(): void { for (let i = 0; i < 4; i++) this.tone(i * 0.07 + Math.random() * 0.02, 0.05, 0.22, 2100 + i * 260, 2080 + i * 260, 'triangle'); }

  private readonly loops = new Map<'rain' | 'wind', GainNode>();
  /** Rain on leaves and roofs, 0..1. Silent until the first click wakes the sound. */
  rain(amount: number): void { this.blow('rain', amount * 0.11, 500, 2600); }
  /** Air through the woods. */
  wind(volume: number): void { this.blow('wind', volume, 90, 520); }

  private blow(name: 'rain' | 'wind', volume: number, from: number, to: number): void {
    const { context, out, noise } = this;
    if (!context || !out || !noise) return;
    let gain = this.loops.get(name);
    if (!gain) {
      if (!volume) return;
      const source = context.createBufferSource();
      source.buffer = noise;
      source.loop = true;
      const low = context.createBiquadFilter();
      low.type = 'lowpass';
      low.frequency.value = to;
      const high = context.createBiquadFilter();
      high.type = 'highpass';
      high.frequency.value = from;
      gain = context.createGain();
      gain.gain.value = 0;
      this.loops.set(name, gain);
      source.connect(low).connect(high).connect(gain).connect(out);
      source.start();
    }
    gain.gain.setTargetAtTime(this.on ? volume : 0, context.currentTime, 0.8);
  }
}
