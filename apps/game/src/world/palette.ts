import type { PaintType } from '@paiol/sim';

/** The colours of the place. Warm, saturated and few, in the family of WAKALAKI and Retomada. */
export const WOOD = ['#b98a55', '#a97b49', '#c49a66'] as const;
export const OLD_WOOD = ['#9c8464', '#8b7455', '#ab9370'] as const;
export const TILE = ['#c46a4a', '#b45c40', '#d07d59', '#dc9470', '#a9563c'] as const;
export const STRAW = ['#d6b878', '#c4a363', '#e2c88c'] as const;
export const DARK_WOOD = '#6d4a28';
export const LIME = '#f5ecd9';
export const BLUE = '#2f6fb0';
export const OCHRE = '#e6b04a';
export const STONE = ['#a59b8c', '#8f877b', '#b8ae9d'] as const;
export const CLAY = '#b0643f';
export const CORN = ['#f2c12e', '#e8ad22', '#f7d24e'] as const;
export const OLD_CORN = ['#8f6a33', '#7a5730'] as const;
export const INSIDE = '#33251b';
/** Dark glass. `paint` lights up this exact colour at night, so never vary it. */
export const PANE = '#2e2433';
export const CLOTH = ['#d8342b', '#f0c23b', '#1c8a7a', '#f6efe0', '#3f6fb0', '#e8743b'] as const;
export const SKIN = ['#8a5a3a', '#6f4529', '#c08a62'] as const;
/** Limewash and oil paint, by the names the rules keep. */
export const PAINT: Readonly<Record<PaintType, string>> = {
  lime: LIME, cream: '#f3dfb4', rose: '#eab3a0', sky: '#a9cfe0', mint: '#b5d6b0', ochre: OCHRE,
  blue: BLUE, green: '#3f7f5a', red: '#c2583a', brown: '#7a5232', yellow: '#efc44a', violet: '#9a86b8',
};
