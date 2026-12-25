import type { BodyKind } from './rig';

export type Feet = 'bare' | 'shoes' | 'boots';
export type Cut = 'crop' | 'round' | 'side' | 'bald' | 'bun' | 'braids' | 'crown' | 'tail';

/** How a person looks. Equal looks share one shape. */
export interface Look {
  readonly body: BodyKind;
  readonly skin: string;
  readonly hair: string;
  readonly cut: Cut;
  readonly nose?: 'broad' | 'straight' | 'long';
  readonly beard?: 'moustache' | 'full' | 'goatee';
  /** Bends a little and has lines on the face. */
  readonly old?: boolean;
  /** 1 is average. */
  readonly girth?: number;
  readonly scale?: number;

  readonly top: string;
  readonly sleeves?: 'long' | 'rolled' | 'short';
  readonly collar?: 'open' | 'round' | 'ruffle' | 'closed';
  readonly bottom: string;
  /** From the hips down, in metres. Without it, trousers. */
  readonly skirt?: number;
  readonly legs?: 'long' | 'rolled' | 'knee';
  /** Small flowers printed on the skirt, or on the shirt of who wears none. */
  readonly print?: string;
  readonly hem?: string;

  readonly vest?: string;
  readonly jacket?: string;
  readonly braces?: string;
  readonly apron?: string;
  readonly shawl?: string;
  readonly belt?: string;
  readonly kerchief?: string;
  readonly patches?: readonly [string, string];

  readonly hat?: { readonly color: string; readonly kind: 'straw' | 'worn' | 'felt'; readonly band?: string };
  readonly scarf?: { readonly color: string; readonly kind: 'turban' | 'back' | 'chin' };
  readonly flower?: string;
  readonly earrings?: string;
  readonly feet?: Feet;
  /** Asleep on the back, tied with a cloth. */
  readonly baby?: { readonly skin: string; readonly hair: string; readonly cloth: string };
  /** A baby is on the way. */
  readonly expecting?: boolean;
  /** Down the back, from a crown of small flowers. */
  readonly veil?: string;
  /** Vestments. */
  readonly priest?: boolean;
  /** The costume of the clowns of the folia. */
  readonly clown?: { readonly mask: string; readonly beard: string; readonly second: string };
  /** The hat of the folia, with flowers and ribbons. */
  readonly ribbons?: boolean;
  readonly sash?: string;
}

/** Equal keys look the same. */
export const lookKey = (look: Look): string => JSON.stringify(look, Object.keys(look).sort().concat('color', 'kind', 'band', 'skin', 'hair', 'cloth', 'mask', 'beard', 'second'));
