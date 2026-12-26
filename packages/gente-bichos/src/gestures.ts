import { fishingGestures } from './fishing';
import type { FishingGesture } from './fishing';
import { pamonhaGestures } from './pamonhada';
import type { PamonhaGesture } from './pamonhada';
import { riceGestures } from './rice';
import type { RiceGesture } from './rice';
import type { Stance } from './stance';
import { TOOLS } from './tools';
import type { Tool } from './tools';

/** What the family does during the year, by the names the game uses. */
export type Chore = 'feed' | 'hoe' | 'sit' | 'swing' | 'reach' | 'rest' | 'walk' | 'lie' | 'pick' | 'water' | 'shovel' | 'chop' | 'hammer' | 'dance' | 'away';
/** What people do at the feasts, by the names of `pecas-festa`. */
export type FeastGesture = 'stand' | 'play' | 'squeeze' | 'beat' | 'shake' | 'flag' | 'call' | 'clap' | 'sing' | 'bless' | 'serve' | 'candle' | 'carry' | 'caper';
/** New ones, for the scenes to come. */
export type ExtraGesture = 'sweep' | 'sift' | 'reap' | 'sew' | 'drink' | 'kneel' | 'wave' | 'talk' | 'squat' | 'gather' | 'milk' | 'wash';
export type Gesture = Chore | FeastGesture | ExtraGesture | PamonhaGesture | RiceGesture | FishingGesture;

export interface Moment {
  readonly t: number;
  /** Radians of the walk, and how much of it there is: 0 standing, 1 walking. */
  readonly stride: number;
  readonly step: number;
  readonly tool: Tool | null;
  /** Tells people apart: each one rests in their own way. */
  readonly mood: number;
  readonly skirt: boolean;
  /** Height of the hips when sitting, in the space of the person. */
  readonly seat: number;
  /** Whole size of the person, for what is measured in metres of the world. */
  readonly scale: number;
  /** The shoulder that carries. */
  readonly carries: -1 | 1;
}

const { sin, cos, abs, max, min, PI } = Math;
const ease = (u: number): number => { const k = min(1, max(0, u)); return k * k * (3 - 2 * k); };
/** Goes through values at given moments of a cycle, slowing down at each one. */
function through(u: number, ...stops: readonly (readonly [at: number, value: number])[]): number {
  for (let i = 0; i + 1 < stops.length; i++) {
    const [a, b] = [stops[i]!, stops[i + 1]!];
    if (u <= b[0]) return a[1] + (b[1] - a[1]) * ease((u - a[0]) / (b[0] - a[0]));
  }
  return stops.at(-1)![1];
}

/** Legs, hips and chest of the walk. The foot on the ground moves back as fast as the body moves on. */
function strideOf(s: Stance, { stride, step }: Moment, lean = 0.05): void {
  s.stand(0);
  const long = 0.245 * s.low * step;
  s.sink((0.03 - 0.014 * cos(stride * 2)) * step + 0.006, 0, sin(stride) * 0.012 * step);
  s.lean([lean * 0.5 * step, -sin(stride) * 0.09 * step, sin(stride) * 0.025 * step], [lean * step, sin(stride) * 0.15 * step, 0], [0, -sin(stride) * 0.05 * step]);
  for (const side of [-1, 1] as const) {
    const u = (((stride / (PI * 2) + (side > 0 ? 0.5 : 0)) % 1) + 1) % 1;
    const onGround = u < 0.55;
    const k = onGround ? u / 0.55 : (u - 0.55) / 0.45;
    const z = onGround ? long * (1 - 2 * k) : -long + 2 * long * ease(k);
    const up = onGround ? max(0, k - 0.75) * 0.14 * step : sin(k * PI) * 0.085 * step + (1 - k) * 0.035 * step;
    s.step(side, s.rig.legX * 0.86 + 0.012 * (1 - step), z, up, (onGround ? max(0, k - 0.7) * 1.9 - max(0, 0.18 - k) * 1.5 : 0.57 * (1 - k * 1.45)) * step);
  }
}

/** One hand carries the tool along, so the other swings alone. */
function carryAlong(s: Stance, m: Moment): void {
  const { tool, step } = m;
  const swing = sin(m.stride) * step;
  for (const side of [-1, 1] as const) s.near(side, 0.235, -0.052 + abs(swing) * 0.025, 0.045 + side * swing * 0.17, 0.25);
  if (!tool) return;
  const y = s.rig.hip;
  switch (TOOLS[tool].carried) {
    case 'shoulder':
      s.holdNear(-s.rig.shoulder.x * 0.86, 0.345, 0.27, -0.45 + sin(m.stride * 2) * 0.015, PI - 0.12).grip(-1, 0.02, 0.35);
      break;
    case 'hip':
      s.holdNear(0.27 * s.small, 0.085, 0.09, 0, 0, -0.12).near(1, 0.36, 0.11, 0.2, 1.1);
      break;
    case 'head':
      s.look(-0.02, 0).holdNear(0, 0.535 + 0.318 * s.rig.head, -0.01).near(1, 0.17, 0.9, 0.06, 1.2);
      break;
    default:
      s.inHand(-1, tool === 'watering-can' ? 0 : 0.35);
  }
  void y;
}

/** Standing about, each one in their way. */
function idle(s: Stance, m: Moment): void {
  const { t, mood } = m;
  const sway = sin(t * 0.55 + mood);
  const breath = sin(t * 1.5) * 0.008;
  s.stand(0.03).sink(0.012, 0, sway * 0.02).step(1, s.rig.legX + 0.03, 0.05).step(-1, s.rig.legX + 0.03, -0.03);
  s.lean([0, sway * 0.06, -sway * 0.035], [breath, sin(t * 0.3) * 0.12, sway * 0.045], [0.02, sin(t * 0.37 + mood) * 0.45, 0]);
}

function handsAtRest(s: Stance, m: Moment): void {
  const { t, tool, mood } = m;
  if (tool) {
    const { carried } = TOOLS[tool];
    if (carried === 'shoulder') {
      // Leaning on the handle.
      const length = tool === 'axe' ? 0.8 : tool === 'mattock' ? 1.0 : 1.12;
      if (tool === 'axe') { s.hold(-0.3 * s.low, length * 0.98, 0.14, PI / 2).near(1, 0.235, -0.05, 0.04).grip(-1, -0.04, 0.3); return; }
      s.hold(-0.2, length + 0.02, 0.24, PI / 2 - 0.06, 0, 0.05).grip(-1, -0.13, 0.7);
      if (mood % 2) s.grip(1, -0.24, 0.9);
      return;
    }
    if (carried === 'hand') { s.near(-1, 0.2, 0.05, 0.16, 0.3).inHand(-1, tool === 'watering-can' ? 0 : 0.2); return; }
    carryAlong(s, { ...m, step: 0 });
    return;
  }
  switch (mood % 4) {
    case 0: // One hand on the hip, and now and then the other wipes the brow.
      s.near(1, 0.21, 0.07, 0.05, 2.2);
      if (sin(t * 0.5) > 0.86) s.near(-1, 0.05, 0.74, 0.17, 1.1);
      break;
    case 1: // Hands together in front.
      s.near(-1, -0.01, 0.04, 0.2, 0.7).near(1, 0.03, 0.055, 0.215, 0.7);
      break;
    case 2: // Thumbs in the braces, or a hand over the other on the apron.
      if (m.skirt) s.near(-1, 0, 0.1, 0.19, 0.7).near(1, 0.02, 0.125, 0.2, 0.7);
      else s.near(-1, 0.09, 0.27, 0.155, 0.8).near(1, 0.09, 0.27, 0.155, 0.8);
      break;
    default: // Behind the back.
      s.near(-1, 0.02, 0.03, -0.16, 1.4).near(1, 0.02, 0.045, -0.17, 1.4);
  }
}

/** Sitting with the thighs level. Short legs do not reach the ground. */
function seated(s: Stance, { seat, t }: Moment, lean = -0.04): void {
  s.stand().sink(s.rig.hip - seat, 0);
  const hang = seat - s.rig.shin - 0.04;
  const dangles = hang > s.rig.ankle + 0.05;
  for (const side of [-1, 1] as const) s.step(side, 0.095, 0.4 * s.low + (dangles ? sin(t * 2.1 + side) * 0.05 : side * 0.025), dangles ? hang - s.rig.ankle : 0, dangles ? 0.35 : 0);
  s.lean([lean, 0, 0], [0.03 + sin(t * 1.3) * 0.01, sin(t * 0.27) * 0.12, 0], [0.04 + sin(t * 0.4) * 0.05, sin(t * 0.27) * 0.45, 0]);
}

/** Bent over the ground, knees soft and one foot ahead. */
function bent(s: Stance, hips: number, chest: number, sink: number, around = 0): void {
  s.stand().sink(sink * s.low, -0.1 * hips - 0.02).step(1, s.rig.legX + 0.045, 0.2 * s.low).step(-1, s.rig.legX + 0.04, -0.17 * s.low, 0.02, 0.25).knees(0.12);
  s.lean([hips, around * 0.4, 0], [chest, around, 0], [-(hips + chest) * 0.42, 0, 0]);
}

/** Playing and praying keep the measures of `pecas-festa`, taken from the hips. */
const at = (s: Stance, side: -1 | 1, x: number, y: number, z: number, elbow = 0.5): Stance => s.near(side, side * x, y, z, elbow);

export const GESTURES: Readonly<Record<Gesture, (s: Stance, m: Moment) => void>> = {
  walk: (s, m) => { strideOf(s, m); carryAlong(s, m); },
  rest: (s, m) => { idle(s, m); handsAtRest(s, m); },
  away: (s) => { s.stand(); },
  lie: (s, { t }) => {
    s.stand(0).step(-1, s.rig.legX + 0.02, 0, 0, 0.5).step(1, s.rig.legX + 0.02, 0.0, 0, 0.5).lean([0], [0], [0.12, 0.35, 0]);
    s.near(-1, 0.06, 0.13 + sin(t * 1.1) * 0.004, 0.15, 1).near(1, 0.1, 0.03, 0.16, 1);
  },

  // Work.
  hoe: (s, m) => {
    const u = (m.t * 0.55) % 1;
    const heavy = m.tool === 'mattock';
    const lift = through(u, [0, 0], [0.46, 1], [0.52, 1], [0.64, 0], [0.78, 0], [1, 0]);
    // After the blow the earth is pulled closer.
    const pull = through(u, [0, 0], [0.62, 0], [0.86, 1], [1, 0]);
    const top = heavy ? 1.25 : 0.62;
    bent(s, 0.36 - lift * 0.26, 0.4 - lift * 0.38, 0.1 - lift * 0.07, 0.12 - lift * 0.2);
    const y = (0.7 + lift * (heavy ? 0.44 : 0.3)) * s.low;
    s.hold(-0.05, y - 0.06 * s.low, (0.4 - pull * 0.12) * s.low - lift * 0.08, 0.43 - lift * (0.43 + top), 0.06).grip(-1, -0.24, 0.45).grip(1, 0.12, 0.45);
  },
  chop: (s, m) => {
    const u = (m.t * 0.42) % 1;
    const lift = through(u, [0, 0], [0.5, 1], [0.58, 1], [0.68, 0], [1, 0]);
    bent(s, 0.34 - lift * 0.32, 0.38 - lift * 0.5, 0.09 - lift * 0.08);
    s.hold(0, (0.86 + lift * 0.62) * s.low, 0.34 - lift * 0.2, 0.2 - lift * 2.15).grip(-1, 0, 0.6).grip(1, 0.12 + lift * 0.18, 0.6);
  },
  shovel: (s, m) => {
    const u = (m.t * 0.42) % 1;
    const dig = through(u, [0, 0], [0.2, 1], [0.34, 1], [0.5, 0], [1, 0]);
    const toss = through(u, [0, 0], [0.36, 0], [0.62, 1], [0.7, 1], [1, 0]);
    bent(s, 0.34 - toss * 0.2, 0.36 - toss * 0.24, 0.12 - toss * 0.08, 0.1 + toss * 0.75);
    const turn = toss * 1.0;
    s.hold(-0.12 * cos(turn), (0.68 + toss * 0.26 - dig * 0.06) * s.low, 0.12 + dig * 0.12, 0.66 + dig * 0.08 - toss * 0.62, 0.08 + turn, toss > 0.8 ? (toss - 0.8) * 3 : 0).grip(-1, -0.24, 0.6).grip(1, 0.16, 0.45);
  },
  reap: (s, m) => {
    const u = sin(m.t * 2.2);
    bent(s, 0.62, 0.4, 0.17, 0.15 + u * 0.2);
    s.near(1, 0.1, 0.18, 0.44, 0.4).near(-1, 0.2 - u * 0.14, 0.02, 0.42 + u * 0.05, 0.6).inHand(-1, 0.3, -0.4 + u * 0.8);
  },
  pick: (s, m) => {
    // Down to the plant, up to the basket.
    const u = (m.t * 0.36) % 1;
    const down = through(u, [0, 0], [0.35, 1], [0.5, 1], [0.85, 0], [1, 0]);
    const over = sin(m.t * 0.6) * 0.18;
    bent(s, 0.34 + down * 0.24, 0.3 + down * 0.2, 0.07 + down * 0.12, over - down * 0.12);
    const basket = m.tool !== null && TOOLS[m.tool].carried === 'hip';
    s.hold(0.19, (0.72 - down * 0.06) * s.low, 0.27, 0.05, 0, -0.06);
    if (basket) s.hand(1, 0.36, 0.74 * s.low, 0.2, 0.9); else s.near(1, 0.12, 0.16, 0.2, 0.7);
    s.hand(-1, -0.16 + (1 - down) * 0.24, (0.84 - down * 0.52) * s.low, 0.3 + down * 0.2, 0.4);
  },
  gather: (s, m) => {
    // A hand feels under the straw of the nest, and brings the egg to the basket.
    const u = (m.t * 0.3) % 1;
    const inside = through(u, [0, 0], [0.24, 1], [0.44, 1], [0.7, 0], [1, 0]);
    const feels = inside > 0.95 ? sin(m.t * 6) * 0.02 : 0;
    const nest = min(1.12 / m.scale, s.rig.hip + 0.62);
    idle(s, { ...m, t: m.t * 0.4 });
    s.sink(0.02).lean([0.05, inside * 0.1, 0], [0.1 + inside * 0.16, inside * 0.22, 0], [0.12 + (1 - inside) * 0.2, (1 - inside) * 0.3, 0]);
    s.holdNear(0.22 * s.small, 0.12, 0.14, 0, 0, -0.08).near(1, 0.35, 0.12, 0.24, 1);
    s.hand(-1, -0.06 + (1 - inside) * 0.18 + feels, s.rig.hip + 0.16 + (nest - s.rig.hip - 0.16) * inside, 0.24 + inside * 0.26, 0.6);
  },
  milk: (s, m) => {
    // On the low stool, with the pail at the feet and the head against the cow.
    seated(s, { ...m, seat: 0.36 / m.scale }, 0.1);
    const pull = sin(m.t * 5.2);
    for (const side of [-1, 1] as const) s.step(side, 0.2, 0.34 * s.low, 0, 0.1);
    s.lean([0.16], [0.26, sin(m.t * 0.3) * 0.05, 0], [0.06, 0.3 + sin(m.t * 0.23) * 0.12, 0.1]);
    s.hold(0, 0.35 / m.scale, 0.5 / m.scale);
    for (const side of [-1, 1] as const) s.hand(side, side * 0.065 / m.scale, (0.53 + side * pull * 0.035) / m.scale, 0.55 / m.scale, 0.45);
  },
  water: (s, m) => {
    const u = sin(m.t * 0.7);
    idle(s, m);
    s.sink(0.03).lean([0.08, u * 0.15, 0], [0.16, u * 0.3, 0.05], [0.24, 0, 0]);
    s.near(1, 0.2, 0.05, 0.12, 0.5).near(-1, 0.1, 0.12, 0.36, 0.5).inHand(-1, 0.42 + sin(m.t * 1.4) * 0.06, u * 0.35);
  },
  feed: (s, m) => {
    const u = (m.t * 0.36) % 1;
    const take = through(u, [0, 0], [0.22, 1], [0.34, 1], [0.5, 0], [1, 0]);
    const cast = through(u, [0, 0], [0.38, 0], [0.56, 1], [0.7, 1], [1, 0]);
    idle(s, { ...m, t: m.t * 0.5 });
    s.sink(0.03).lean([0.06, -cast * 0.18, 0], [0.12 + cast * 0.08, 0.16 * take - cast * 0.28, 0], [0.22, -cast * 0.2, 0]);
    s.holdNear(0.21 * s.small, 0.12, 0.15, 0, 0, -0.08).near(1, 0.34, 0.12, 0.26, 1);
    s.near(-1, take ? 0.2 - take * 0.33 : 0.2 + cast * 0.2, 0.12 + take * 0.08 + cast * 0.12, 0.18 + cast * 0.26, 0.6);
  },
  hammer: (s, m) => {
    const beat = m.t * 1.6;
    // Three blows and a look at the work.
    const lift = beat % 5 < 3 ? through(beat % 1, [0, 0], [0.55, 1], [0.62, 1], [0.8, 0], [1, 0]) : 0;
    idle(s, { ...m, t: m.t * 0.4 });
    s.lean([0.05, 0.05, 0], [0.12 - lift * 0.05, 0.1 - lift * 0.18, 0], [0.24, 0.02, 0]);
    s.near(1, 0.07, 0.19, 0.4, 0.8).near(-1, 0.1 + lift * 0.05, 0.27 + lift * 0.27, 0.22 - lift * 0.02, 0.9).inHand(-1, 0.12 - lift * 1.25, 0.15);
  },
  reach: (s, m) => {
    const { t } = m;
    idle(s, { ...m, t: t * 0.5 });
    if (m.tool === 'spoon') {
      // Stirring the pan.
      const a = t * 2.4;
      s.lean([0.05], [0.14, sin(a) * 0.05, 0], [0.26, sin(t * 0.4) * 0.12, 0]);
      s.near(1, 0.21, 0.07, 0.05, 2).holdNear(-0.05 + sin(a) * 0.055, 0.33, 0.3 + cos(a) * 0.05, 1.12 + cos(a) * 0.1, sin(a) * 0.15).grip(-1, 0, 0.8);
      return;
    }
    const u = sin(t * 1.5);
    s.lean([0.06], [0.16 + u * 0.05, u * 0.13, 0], [0.24, sin(t * 0.33) * 0.15, 0]);
    if (m.tool && TOOLS[m.tool].carried === 'hip') s.holdNear(0.25 * s.small, 0.09, 0.1, 0, 0, -0.1).near(1, 0.35, 0.1, 0.2, 1.1);
    else s.near(1, 0.13, 0.22 - u * 0.045, 0.37 - u * 0.07, 0.6);
    s.near(-1, 0.13, 0.22 + u * 0.045, 0.37 + u * 0.07, 0.6);
    if (m.tool && TOOLS[m.tool].carried === 'hand') s.inHand(-1, 0.2);
  },
  sweep: (s, m) => {
    const u = sin(m.t * 2.3);
    bent(s, 0.12, 0.2, 0.05, u * 0.22);
    s.hold(-0.06 + u * 0.04, 0.98 * s.low, 0.2, 0.86 + abs(u) * 0.05, u * 0.42).grip(-1, -0.2, 0.7).grip(1, 0.2, 0.7);
  },
  sift: (s, m) => {
    const toss = max(0, sin(m.t * 4.6));
    idle(s, { ...m, t: m.t * 0.4 });
    s.lean([0.02], [-0.02 - toss * 0.04, 0, 0], [0.2]).holdNear(0, 0.2 + toss * 0.09, 0.34, -0.12 - toss * 0.2).near(-1, 0.25, 0.2 + toss * 0.09, 0.3, 0.9).near(1, 0.25, 0.2 + toss * 0.09, 0.3, 0.9);
  },
  squat: (s, m) => {
    s.stand().sink(0.46 * s.low, -0.13).step(-1, 0.15, 0.04, 0.03, 0.35).step(1, 0.15, 0.13).knees(0.35).lean([0.3], [0.22, sin(m.t * 0.5) * 0.15, 0], [-0.2, sin(m.t * 0.4) * 0.3, 0]);
    s.near(-1, 0.08, 0.02 + sin(m.t * 2) * 0.03, 0.42, 0.6).near(1, 0.1, 0.02 - sin(m.t * 2) * 0.03, 0.42, 0.6).inHand(-1, 0.4);
  },

  wash: (s, m) => {
    // On the knees behind the stone: rubs away from the body and back, and now and then wrings the cloth.
    const beat = m.t * 1.35;
    const wring = through((m.t * 0.09) % 1, [0, 0], [0.7, 0], [0.76, 1], [0.94, 1], [1, 0]);
    const rub = sin(beat * PI) * (1 - wring);
    s.stand().sink(0.4 * s.low, 0.02).step(-1, 0.12, -0.33 * s.low, 0.03, 1.35).step(1, 0.12, -0.33 * s.low, 0.03, 1.35);
    s.lean([0.2 - wring * 0.12], [0.36 + rub * 0.12 - wring * 0.24, 0, 0], [0.12 + wring * 0.1, sin(m.t * 0.37) * 0.16, 0]);
    s.holdNear(0, -0.02 + wring * 0.18, 0.4 + rub * 0.09 - wring * 0.06, 0.25);
    for (const side of [-1, 1] as const) s.near(side, 0.07 + wring * 0.05, 0.01 + wring * (0.18 + side * sin(m.t * 5) * 0.03), 0.38 + rub * 0.09 - wring * 0.05, 0.7);
  },

  // Green corn.
  ...pamonhaGestures({ seated, idle, stir: (s, m) => GESTURES.reach(s, m) }),

  ...riceGestures,

  ...fishingGestures({ seated }),

  // Rest and talk.
  sit: (s, m) => {
    seated(s, m);
    if (m.tool === 'mug') { GESTURES.drink(s, m); return; }
    if (m.tool === 'sewing') { GESTURES.sew(s, m); return; }
    if (m.tool === 'book') {
      // Both hands under the book, and now and then a page is turned.
      const page = max(0, sin(m.t * 0.7) - 0.9) * 10;
      s.look(0.32, sin(m.t * 0.9) * 0.09).holdNear(0, 0.2, 0.29, 0.5).near(1, 0.09, 0.18, 0.27, 0.7).near(-1, 0.09 - page * 0.12, 0.18 + page * 0.09, 0.27, 0.7);
      return;
    }
    if (m.mood % 3 === 1) s.near(-1, 0.04, 0.09, 0.2, 0.7).near(1, 0.05, 0.1, 0.215, 0.7);
    else s.near(-1, 0.13, 0.085, 0.27, 0.6).near(1, 0.13, 0.085, 0.27, 0.6);
    // Tells a story with one hand.
    const tale = max(0, sin(m.t * 0.6) - 0.55);
    if (tale && m.mood % 3 !== 1) s.near(-1, 0.2, 0.1 + tale * 0.5, 0.3 + sin(m.t * 4) * 0.03, 0.7);
  },
  drink: (s, m) => {
    seated(s, m);
    const u = (m.t * 0.13) % 1;
    const sip = through(u, [0, 0], [0.12, 1], [0.24, 1], [0.36, 0], [1, 0]);
    s.look(0.05 - sip * 0.2, (1 - sip) * sin(m.t * 0.3) * 0.4).near(1, 0.12, 0.085, 0.26, 0.6).near(-1, 0.1 - sip * 0.07, 0.15 + sip * 0.4, 0.27 - sip * 0.05, 0.7).inHand(-1, -sip * 0.5);
  },
  sew: (s, m) => {
    seated(s, m, 0.02);
    const u = sin(m.t * 2.6);
    s.look(0.34, sin(m.t * 0.2) * 0.1).near(1, 0.05, 0.15, 0.25, 0.8).holdNear(0.03, 0.15, 0.25).near(-1, 0.03 + max(0, u) * 0.13, 0.17 + max(0, u) * 0.13, 0.26, 0.9);
  },
  swing: (s, m) => {
    seated(s, { ...m, seat: 0.52 });
    const kick = sin(m.t * 1.75);
    for (const side of [-1, 1] as const) s.step(side, 0.09, 0.42 + kick * 0.13, 0.12 + max(0, kick) * 0.16, 0.2 - kick * 0.5);
    s.lean([-kick * 0.12], [kick * 0.16], [-0.1 + kick * 0.05]);
    for (const side of [-1, 1] as const) s.hand(side, side * 0.26 / m.scale, 0.52 + 0.5 * s.small, 0.06 / m.scale, 0.8);
  },
  kneel: (s, m) => {
    s.stand().sink(0.4 * s.low, 0).step(-1, 0.1, -0.33 * s.low, 0.03, 1.35).step(1, 0.1, -0.33 * s.low, 0.03, 1.35).lean([0.04], [0.1 + sin(m.t * 0.5) * 0.02, 0, 0], [0.3]);
    s.near(-1, 0.02, 0.3, 0.2, 0.8).near(1, 0.02, 0.3, 0.2, 0.8).hold(0, 0.62 * s.low, 0.26);
  },
  wave: (s, m) => { idle(s, m); s.look(-0.08, 0.1).near(-1, 0.3 + sin(m.t * 7) * 0.07, 0.78, 0.12, 1).near(1, 0.21, 0.07, 0.05, 2.2); },
  talk: (s, m) => {
    idle(s, m);
    const u = sin(m.t * 2.1);
    s.look(sin(m.t * 1.7) * 0.06, sin(m.t * 0.5) * 0.2, sin(m.t * 0.9) * 0.06).near(-1, 0.19, 0.2 + max(0, u) * 0.12, 0.27 + u * 0.05, 0.6);
    if (m.mood % 2) s.near(1, 0.19, 0.2 + max(0, -u) * 0.1, 0.26, 0.6); else s.near(1, 0.21, 0.07, 0.05, 2.2);
  },
  dance: (s, m) => {
    // Two beats to each foot, heels up; who wears a skirt holds it open.
    const beat = m.t * 4.2;
    const u = sin(beat);
    const hop = abs(cos(beat));
    s.stand(0.02).sink(0.05 - hop * 0.045, 0, u * 0.045);
    for (const side of [-1, 1] as const) { const free = max(0, -side * u); s.step(side, s.rig.legX + 0.03 + free * 0.05, free * 0.17, free * 0.11 + hop * 0.012, free * 0.35 + 0.08); }
    s.lean([0, u * 0.3, -u * 0.05], [0.02, u * 0.16, u * 0.08], [-0.05, -u * 0.3, sin(m.t * 2.1) * 0.08]);
    if (m.skirt) s.near(-1, 0.4, 0.02 + u * 0.05, 0.12, 0.9).near(1, 0.4, 0.02 - u * 0.05, 0.12, 0.9);
    else if (sin(m.t * 1.05) > 0) { const gap = 0.03 + abs(sin(beat)) * 0.12; s.near(-1, gap, 0.42, 0.28, 0.9).near(1, gap, 0.42, 0.28, 0.9); } else s.near(-1, 0.24, 0.3 + u * 0.16, 0.2, 1.1).near(1, 0.24, 0.3 - u * 0.16, 0.2, 1.1);
  },

  // Feasts: what is played goes on while walking.
  stand: (s, m) => { if (m.step > 0.02) { strideOf(s, m); carryAlong(s, m); } else { idle(s, m); handsAtRest(s, m); } },
  play: (s, m) => {
    const { t } = m;
    const swing = sin(t * 2.6);
    strideOf(s, m);
    s.lean([0, 0, swing * 0.02], [0.05, swing * 0.08, swing * 0.04], [0.14, 0.25 + swing * 0.12, swing * 0.05]);
    at(s, -1, -0.07, 0.2 + sin(t * 11) * 0.05, 0.36, 1);
    at(s, 1, 0.33 + sin(t * 1.3) * 0.05, 0.36 + sin(t * 1.3) * 0.025, 0.33);
  },
  squeeze: (s, m) => {
    const swing = sin(m.t * 2.6);
    strideOf(s, m);
    s.lean([0], [0, swing * 0.08, swing * 0.05], [0.1, 0.15, swing * 0.06]);
    at(s, -1, -0.26, 0.17, 0.32, 1);
    at(s, 1, squeezed(m.t), 0.17, 0.32, 1);
  },
  beat: (s, m) => {
    const beat = m.t * 5.2;
    strideOf(s, m);
    s.lean([0], [-0.03, 0, sin(beat) * 0.04], [0.1, sin(m.t * 0.7) * 0.2, 0]);
    at(s, -1, -0.13, 0.28 + abs(sin(beat)) * 0.17, 0.26, 1);
    at(s, 1, 0.13, 0.28 + max(0, sin(beat * 2 + 1)) * 0.1, 0.26, 1);
  },
  shake: (s, m) => {
    const swing = sin(m.t * 2.6);
    strideOf(s, m);
    s.lean([0], [0, swing * 0.12, swing * 0.05], [0, 0.1, 0]);
    at(s, 1, 0.16, 0.42 + sin(m.t * 5.2) * 0.04, 0.33);
    at(s, -1, -0.02 - max(0, sin(m.t * 10.4)) * 0.12, 0.42, 0.42, 1);
  },
  flag: (s, m) => {
    strideOf(s, m);
    s.lean([0], [0.02 + sin(m.t * 1.3) * 0.02, 0, 0], [-0.05, sin(m.t * 0.43) * 0.22, 0]);
    at(s, -1, 0, 0.13, 0.36, 1);
    at(s, 1, 0, 0.36, 0.36, 1);
  },
  caper: (s, m) => {
    // Hops from one foot to the other, staff in the air, turning as they go.
    const beat = m.t * 5.2;
    const hop = abs(sin(beat));
    const free = sin(beat) > 0 ? 1 : -1;
    s.stand(0.03).sink(0.05 - hop * 0.16);
    for (const side of [-1, 1] as const) s.step(side, s.rig.legX + 0.05, side === free ? 0.2 * hop : -0.04, hop * 0.13 + (side === free ? hop * 0.22 : 0), side === free ? 0.4 : 0.25);
    s.knees(0.4).lean([0.05, sin(m.t * 2.6) * 0.25, sin(beat) * 0.06], [0.08, sin(m.t * 2.6) * 0.3, sin(beat) * 0.1], [-0.05, sin(m.t * 1.9) * 0.4, sin(beat) * 0.14]);
    at(s, -1, -0.42, 0.62 + sin(beat) * 0.14, 0.18, 1);
    at(s, 1, 0.44, 0.42 + cos(beat) * 0.2, 0.12, 1);
  },
  call: (s, m) => {
    const strike = (m.t * 0.45) % 1;
    idle(s, m);
    s.lean([0], [0, sin(m.t * 0.8) * 0.35, 0], [-0.12, sin(m.t * 0.8) * 0.3, 0]);
    at(s, -1, -0.3, strike < 0.2 ? 0.2 + abs(sin(strike * 47)) * 0.3 : 0.45, 0.36, 1);
    at(s, 1, 0.42, 0.7 + sin(m.t * 2.6) * 0.1, 0.2, 1);
  },
  clap: (s, m) => {
    const gap = 0.02 + abs(sin(m.t * 5.2)) * 0.13;
    strideOf(s, m);
    s.lean([0], [0, 0, sin(m.t * 2.6) * 0.05], [-0.04, sin(m.t * 0.43) * 0.22, 0]).near(-1, gap, 0.36, 0.34, 1).near(1, gap, 0.36, 0.34, 1);
  },
  sing: (s, m) => { strideOf(s, m); s.look(-0.08, sin(m.t * 2.6) * 0.06); at(s, -1, -0.035, 0.27, 0.33, 1); at(s, 1, 0.035, 0.31, 0.33, 1); },
  candle: (s, m) => { strideOf(s, m); s.look(0.05, sin(m.t * 0.5) * 0.12); at(s, -1, -0.03, 0.25, 0.35, 1); at(s, 1, 0.03, 0.29, 0.35, 1); },
  bless: (s, m) => {
    const u = (m.t * 0.35) % 1;
    strideOf(s, m);
    s.look(0.08);
    at(s, -1, -0.12 + (u > 0.5 ? sin(u * 12.57) * 0.13 : 0), 0.6 + (u < 0.5 ? sin(u * 12.57) * 0.1 : 0), 0.36, 1);
    at(s, 1, 0.17, 0.24, 0.32, 0.8);
  },
  serve: (s, m) => {
    idle(s, { ...m, t: m.t * 0.5 });
    s.lean([0.04], [0.1, sin(m.t * 0.7) * 0.22, 0], [0.16]);
    if (m.tool === 'tray') {
      // Down from the head, for everyone to choose.
      s.holdNear(0, 0.17, 0.4, 0, sin(m.t * 0.7) * 0.22).near(-1, 0.25, 0.18, 0.34, 0.7).near(1, 0.25, 0.18, 0.34, 0.7);
      return;
    }
    at(s, -1, -0.2 + sin(m.t * 2.6) * 0.08, 0.24, 0.38, 0.7);
    at(s, 1, 0.18, 0.24 + sin(m.t * 1.3) * 0.05, 0.38, 0.7);
  },
  carry: (s, m) => {
    strideOf(s, m);
    const k = m.carries;
    s.near(k, 0.19, 0.6, 0.2, 1).near(k < 0 ? 1 : -1, 0.24, -0.03, 0.05 - sin(m.stride) * 0.12 * m.step, 0.25);
  },
};

/** How open the accordion is, measured as the left hand is. */
export const squeezed = (t: number): number => 0.24 + sin(t * 2.6) * 0.14;
