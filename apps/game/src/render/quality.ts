export type Quality = 'high' | 'medium' | 'low';

export const QUALITY_ORDER: readonly Quality[] = ['high', 'medium', 'low'];
export const QUALITY_NAMES: Record<Quality, string> = { high: 'Bonita', medium: 'Média', low: 'Leve' };

export interface QualitySettings {
  pixelRatio: number;
  shadowSize: number;
  /** Shadows are redrawn once every this many frames. */
  shadowEvery: number;
  treeShadows: boolean;
  grass: number;
  /** Fewer leaves on the trees and blades on the ground. */
  simple: boolean;
  /** Smooth edges: samples for each point. With 0, edges are smoothed on the finished picture. */
  samples: number;
  /** Half the memory for each point, with a little less finesse in the colours. */
  packed: boolean;
  /** The small lamps of the feasts light the ground around them. */
  lamps: boolean;
}

export const QUALITY: Record<Quality, QualitySettings> = {
  high: { pixelRatio: 1.5, shadowSize: 3072, shadowEvery: 2, treeShadows: true, grass: 1, simple: false, samples: 4, packed: false, lamps: true },
  medium: { pixelRatio: 1, shadowSize: 2048, shadowEvery: 2, treeShadows: true, grass: 0.7, simple: false, samples: 2, packed: true, lamps: true },
  low: { pixelRatio: 0.75, shadowSize: 1024, shadowEvery: 10, treeShadows: false, grass: 0.4, simple: true, samples: 0, packed: true, lamps: false },
};
