import type { Clay, Ring } from './clay';
import type { Moment } from './gestures';
import type { Stance } from './stance';

/** The work of the green corn, and the eating after it. */
export type PamonhaGesture = 'husk' | 'grate' | 'tie' | 'stir' | 'eat' | 'sit-eat';
/** An ear half out of its husk, and a pamonha tied in one. */
export type PamonhaTool = 'ear' | 'pamonha';

type Pose = (s: Stance, m: Moment) => void;
/** Poses that these ones start from. They come from `gestures.ts`, which reads this file. */
interface Base { readonly seated: (s: Stance, m: Moment, lean?: number) => void; readonly idle: Pose; readonly stir: Pose }

const { sin, max } = Math;
/** Up and down again between two moments of a cycle, 0 to 1. */
const bump = (u: number, from: number, to: number): number => (u <= from || u >= to ? 0 : sin(((u - from) / (to - from)) * Math.PI));

export const pamonhaGestures = ({ seated, idle, stir }: Base): Readonly<Record<PamonhaGesture, Pose>> => ({
  /** Three pulls of the husk, from the tip down and out, and a look at the ear. */
  husk: (s, m) => {
    seated(s, m, 0.06);
    const beat = m.t * 0.95 + m.mood * 0.37;
    const u = beat % 1;
    const pulls = beat % 4 < 3;
    const pull = pulls ? (u < 0.6 ? u / 0.6 : (1 - u) / 0.4) : 0;
    s.look(0.34, sin(m.t * 0.23 + m.mood) * 0.16);
    s.near(1, 0.03, 0.13, 0.27, 0.8).inHand(1, -0.85, -0.25, pulls ? 0 : sin(u * 6.28) * 0.7);
    s.near(-1, 0.0 + pull * 0.2, 0.33 - pull * 0.17, 0.33 - pull * 0.02, 0.9);
  },
  /** One hand on the grater, the other rubs the ear down it, with the back in it. */
  grate: (s, m) => {
    seated(s, m, 0.12);
    const u = sin(m.t * 6.2 + m.mood);
    s.lean([0.12, 0, 0], [0.2 + u * 0.035, u * 0.03, 0], [0.24, sin(m.t * 0.3 + m.mood) * 0.12, 0]);
    s.near(1, 0.12, 0.2, 0.4, 0.8).near(-1, 0.02, 0.15 + u * 0.075, 0.43 - u * 0.035, 0.7).inHand(-1, 0.25, 1.35);
  },
  /** Folds the husk over, winds the strip around and pulls it tight. */
  tie: (s, m) => {
    idle(s, { ...m, t: m.t * 0.4 });
    const u = (m.t * 0.3 + m.mood * 0.21) % 1;
    const tight = bump(u, 0.62, 0.84);
    const winds = u < 0.6 ? m.t * 5 : 0;
    s.lean([0.06], [0.16, sin(m.t * 0.5) * 0.04, 0], [0.32, sin(m.t * 0.21 + m.mood) * 0.12, 0]);
    s.holdNear(0, 0.13, 0.34, 0, 1.57);
    s.near(1, 0.09 + tight * 0.13, 0.16 + tight * 0.06, 0.34, 0.8).near(-1, 0.07 + sin(winds) * 0.045 + tight * 0.15, 0.17 + max(0, Math.cos(winds)) * 0.06, 0.35, 0.8);
  },
  stir,
  /** Hot from the pot: a bite, and a word with whoever is near. */
  eat: (s, m) => {
    idle(s, m);
    bite(s, m, 0.3);
  },
  'sit-eat': (s, m) => {
    seated(s, m);
    bite(s, m, 0.24);
  },
});

function bite(s: Stance, m: Moment, rest: number): void {
  const u = (m.t * 0.17 + m.mood * 0.29) % 1;
  const up = bump(u, 0.05, 0.34) ** 0.6;
  s.look(0.12 - up * 0.1, (1 - up) * sin(m.t * 0.45 + m.mood) * 0.5);
  s.near(1, 0.06, rest - 0.03 + up * 0.26, 0.28 - up * 0.05, 0.7).near(-1, 0.05, rest + up * 0.27, 0.28 - up * 0.05, 0.7).inHand(-1, -0.7 - up * 0.3, 0.5);
}

const HUSK = ['#86b04c', '#9cc05c', '#739c40'] as const;
const TIED = ['#c3c97c', '#d2d490', '#b2ba68'] as const;

/** Rings around z instead of lying flat. */
const upright = (...rings: Ring[]): Ring[] => rings.map((ring) => ({ ...ring, tilt: Math.PI / 2 }));

/** Drawn like the other tools: the hand is at the origin and the working end at +z. */
export const PAMONHA_TOOLS: Readonly<Record<PamonhaTool, { draw(c: Clay): void; carried: 'hand' }>> = {
  ear: { carried: 'hand', draw: (c) => {
    c.loft(upright({ at: [0, 0, 0], w: 0.034, f: 0.034 }, { at: [0, 0, 0.09], w: 0.036, f: 0.036 }, { at: [0, 0, 0.18], w: 0.022, f: 0.022 }, { at: [0, 0, 0.2], w: 0.006, f: 0.006 }), 8, '#f4d65a', { vary: 0.09 });
    c.loft(upright({ at: [0, 0, -0.07], w: 0.016, f: 0.016 }, { at: [0, 0, -0.03], w: 0.038, f: 0.038 }, { at: [0, 0, 0.05], w: 0.043, f: 0.043 }), 7, HUSK[0], { vary: 0.07, open: 'end' });
    for (let i = 0; i < 5; i++) {
      const a = i * 1.256;
      const [x, y] = [sin(a), Math.cos(a)];
      c.triangles([x * 0.04 - y * 0.025, y * 0.04 + x * 0.025, 0.04, x * 0.04 + y * 0.025, y * 0.04 - x * 0.025, 0.04, x * 0.12, y * 0.12 - 0.02, -0.07], HUSK[i % 3]!, 0.05);
    }
  } },
  pamonha: { carried: 'hand', draw: (c) => {
    c.box(0.085, 0.055, 0.15, TIED[0], 0, 0, 0.03, 0.08).box(0.075, 0.07, 0.13, TIED[1], 0, 0, 0.03, 0.08);
    c.box(0.09, 0.076, 0.014, '#7f8f3e', 0, 0, 0.03, 0);
    for (const s of [-1, 1]) c.triangles([s * 0.03, 0.03, 0.09, s * -0.02, 0.03, 0.1, s * 0.05, 0.06, 0.16], TIED[2], 0.05);
  } },
};
