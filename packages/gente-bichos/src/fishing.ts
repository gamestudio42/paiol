import type { Clay } from './clay';
import type { Moment } from './gestures';
import type { Stance } from './stance';

/** Sitting on the bank with a bamboo rod. */
export type FishingGesture = 'fish';
/** The rod with its line in the water, the one of a child, whose tools are all drawn smaller, and the bare rod for the way there and back. */
export type FishingTool = 'rod' | 'small-rod' | 'bamboo';

const { sin, cos, max } = Math;

/** Height of the trunk they sit on, in metres. */
export const LOG = 0.34;
/** How much the rod points up while they wait. */
const UP = 0.34;
const LONG = 2.5;
const CANE = ['#c9b45a', '#b9a24a', '#d3c06c'] as const;

type Base = { readonly seated: (s: Stance, m: Moment, lean?: number) => void };
export const fishingGestures = ({ seated }: Base): Readonly<Record<FishingGesture, (s: Stance, m: Moment) => void>> => ({
  fish: (s, m) => {
    seated(s, { ...m, seat: (LOG + 0.1) / m.scale }, 0.05);
    // A long wait, and now and then a tug: up comes the line with a lambari, and goes back in with new bait.
    const u = ((m.t + m.mood * 5.3) * 0.055) % 1;
    const pull = u > 0.8 ? sin(((u - 0.8) / 0.2) * Math.PI) ** 0.6 : 0;
    const nibble = u > 0.72 && u < 0.8 ? sin(m.t * 17) * 0.02 : 0;
    s.lean([0.06 - pull * 0.1], [0.14 - pull * 0.2, sin(m.t * 0.23) * 0.06, 0], [0.16 - pull * 0.2, sin(m.t * 0.31 + m.mood) * 0.3 * (1 - pull), 0]);
    s.holdNear(0, 0.17 + pull * 0.12, 0.3, -UP - pull * 0.34 + nibble + sin(m.t * 0.9) * 0.008, sin(m.t * 0.4 + m.mood) * 0.03).grip(-1, 0.1, 0.6).grip(1, -0.14, 0.6);
  },
});

/** A small silver fish with a red tail. It hangs from its mouth, at the origin. */
function lambari(c: Clay, x: number, y: number, z: number): void {
  c.ball(0.03, '#cfd6cf', x, y - 0.085, z, [0.42, 2.5, 0.95]).ball(0.021, '#7f8f72', x, y - 0.08, z - 0.016, [0.4, 2.9, 0.6]);
  for (const s of [-1, 1]) c.triangles([x, y - 0.15, z, x, y - 0.21, z + s * 0.035, x, y - 0.18, z], '#d9532c');
}

function cane(c: Clay): void {
  const at = (k: number): [number, number, number] => [0, -0.05 * max(0, k) ** 2, -0.35 + (LONG + 0.35) * k];
  for (let i = 0; i < 6; i++) c.beam(at(i / 6), at((i + 1) / 6), 0.017 - i * 0.0021, CANE[i % 3]!, 5, 0.0152 - i * 0.0021);
}

/** `long` is how much line there is down to the float. */
function withLine(c: Clay, long: number): void {
  cane(c);
  // Straight down while the rod waits, and so it swings a little towards who pulls it.
  const down = (k: number): [number, number, number] => [0, -0.05 - cos(UP) * k, LONG - sin(UP) * k];
  const [x, y, z] = down(long + 0.32);
  c.beam(down(0), [x, y, z], 0.0035, '#f4efe2', 3).ball(0.03, '#c72d3a', ...down(long), [1, 1.3, 1]);
  lambari(c, x, y, z);
}

/** Drawn like the other tools: the hand is at the origin and the working end at +z. */
export const FISHING_TOOLS: Readonly<Record<FishingTool, { draw(c: Clay): void; carried: 'shoulder' }>> = {
  bamboo: { carried: 'shoulder', draw: cane },
  rod: { carried: 'shoulder', draw: (c) => withLine(c, 1.56) },
  'small-rod': { carried: 'shoulder', draw: (c) => withLine(c, 1.72) },
};
