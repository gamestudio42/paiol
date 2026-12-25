import type { Clay } from './clay';
import { OLD_WOOD, STRAW, WOOD } from './colors';
import type { Moment } from './gestures';
import type { Stance } from './stance';

/** Taking the husk off the rice, by hand. Blowing it away is `sift`, with the `winnow`. */
export type RiceGesture = 'pound';
/** The double pestle, and the flat sieve with rice and husks. */
export type RiceTool = 'pestle' | 'winnow';

type Pose = (s: Stance, m: Moment) => void;
const { sin, max } = Math;

/** Metres from the person to the middle of the mortar, and from the ground to the bottom of its bowl. */
export const MORTAR = { away: 0.52, bottom: 0.36 } as const;
/** From the hands to the end that falls. */
const REACH = 0.62;
/** Blows in a second. */
const PACE = 0.62;

export const riceGestures: Readonly<Record<RiceGesture, Pose>> = {
  pound: (s, m) => {
    const u = (m.t * PACE) % 1;
    // Up slowly, a moment at the top, and down by its own weight.
    const lift = u < 0.55 ? sin((u / 0.55) * (Math.PI / 2)) : u < 0.64 ? 1 : max(0, 1 - ((u - 0.64) / 0.16) ** 2);
    s.stand(0.05).sink(0.05 - lift * 0.035, -0.02).step(1, 0.14, 0.1).step(-1, 0.14, -0.08);
    s.lean([0.16 - lift * 0.12], [0.2 - lift * 0.24, 0, 0], [0.24 - lift * 0.1, 0, 0]);
    s.hold(0, (MORTAR.bottom + REACH + lift * 0.42) / m.scale, MORTAR.away / m.scale, Math.PI / 2).grip(-1, -0.12, 0.7).grip(1, 0.12, 0.7);
  },
};

/** Drawn like the other tools: the hands are at the origin and the working end at +z. */
export const RICE_TOOLS: Readonly<Record<RiceTool, { draw(c: Clay): void; carried: 'shoulder' | 'hip' }>> = {
  // Thin where it is held and thick at both ends.
  pestle: { carried: 'shoulder', draw: (c) => {
    c.beam([0, 0, -0.34], [0, 0, 0.26], 0.026, WOOD[2], 7).beam([0, 0, 0.22], [0, 0, REACH], 0.046, OLD_WOOD[2], 8, 0.055).beam([0, 0, -0.3], [0, 0, -0.68], 0.046, OLD_WOOD[2], 8, 0.05);
  } },
  winnow: { carried: 'hip', draw: (c) => {
    c.loft([{ at: [0, -0.02, 0], w: 0.25, f: 0.25 }, { at: [0, 0.035, 0], w: 0.26, f: 0.26 }], 14, STRAW[0], { open: 'both', vary: 0.07 });
    c.loft([{ at: [0, -0.018, 0], w: 0.25, f: 0.25 }, { at: [0, -0.01, 0], w: 0.02, f: 0.02 }], 14, STRAW[2], { vary: 0.1 });
    c.loft([{ at: [0, -0.004, 0], w: 0.17, f: 0.16 }, { at: [0, 0.032, 0], w: 0.05, f: 0.05 }], 9, '#fbf3df', { vary: 0.08 });
  } },
};
