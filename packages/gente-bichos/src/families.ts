import { HAIR, SKIN, STRAW, WHITE } from './colors';
import type { Feet, Look } from './looks';

export type Who = 'mother' | 'father' | 'grandmother' | 'child' | 'grandfather' | 'girl'
  /** Always a boy, as `girl` is always a girl; `child` is whichever the family has in the table below. */
  | 'boy' | 'aunt' | 'uncle'
  /** From thirteen on. */
  | 'lad' | 'lass';
/** The steps of a family, as in the rules of the game. */
export type Standing = 'new' | 'settled' | 'thriving';

type Known = 'mother' | 'father' | 'grandmother' | 'child';
type People = Record<Known, Look>;

const { ebony, dark, brown, tan, light, fair } = SKIN;
const { black, brown: brownHair, chestnut, blond, grey, white } = HAIR;
const FELT = '#4a3a30';

/** What each kind of person has in common. The table below only says what is their own. */
const woman = (skin: string, hair: string, own: Omit<Partial<Look>, 'skin' | 'hair'> & Pick<Look, 'top' | 'bottom'>): Look => ({ body: 'woman', skin, hair, cut: 'bun', skirt: 0.6, sleeves: 'rolled', collar: 'round', ...own });
const man = (skin: string, hair: string, own: Omit<Partial<Look>, 'skin' | 'hair'> & Pick<Look, 'top' | 'bottom'>): Look => ({ body: 'man', skin, hair, cut: 'crop', sleeves: 'rolled', ...own });
const kid = (skin: string, hair: string, own: Omit<Partial<Look>, 'skin' | 'hair'> & Pick<Look, 'top' | 'bottom'>): Look => ({ body: 'child', skin, hair, cut: 'crop', scale: 0.74, sleeves: 'short', legs: 'knee', ...own });
const straw = (k: 0 | 1 | 2, band?: string): Look['hat'] => ({ color: STRAW[k], kind: 'straw', ...(band ? { band } : {}) });
const felt = (color: string, band = '#2c211b'): Look['hat'] => ({ color, kind: 'felt', band });
const old = { old: true, scale: 0.97 } as const;

/**
 * Every family of the game, in the colours they already wore. These are the clothes of a settled family:
 * `dressed` takes away and adds the rest. Nobody is dressed by where they come from, only by how the family is doing.
 */
export const FAMILIES: Readonly<Record<string, People>> = {
  Silva: {
    mother: woman(dark, black, { top: '#f6efe0', bottom: '#c8433a', scarf: { color: '#f0c23b', kind: 'turban' }, apron: '#8fb7cf', nose: 'broad', print: '#f6c234' }),
    father: man(dark, black, { top: '#e8e0cc', bottom: '#4b6079', hat: straw(2), beard: 'moustache', nose: 'broad', braces: '#7a4a28', vest: '#7a4a35' }),
    grandmother: woman(brown, white, { ...old, top: '#7f5a94', bottom: '#5a4a6b', shawl: '#d9b8c4', nose: 'broad', sleeves: 'long', girth: 1.08 }),
    child: kid(dark, black, { top: '#f0c23b', bottom: '#3f6fb0', nose: 'broad' }),
  },
  Nogueira: {
    mother: woman(dark, black, { top: '#e8743b', bottom: '#3f6fb0', scarf: { color: '#f6efe0', kind: 'back' }, apron: '#f0d9a0', girth: 1.1, nose: 'broad', print: '#8fc0e0' }),
    father: man(dark, black, { top: '#4f8a6a', bottom: '#6b5138', hat: straw(0), beard: 'full', girth: 1.08, nose: 'broad', vest: '#8a5a35' }),
    grandmother: woman(dark, grey, { ...old, top: '#d9c08a', bottom: '#4b5a6b', shawl: '#a3563c' }),
    child: kid(dark, black, { top: '#d8342b', bottom: '#4b6079', braces: '#f0d9a0' }),
  },
  Rezende: {
    mother: woman(light, brownHair, { top: '#f6efe0', bottom: '#5d8a4a', cut: 'crown', apron: '#e9dcc0', print: '#f6efe0' }),
    father: man(light, brownHair, { top: '#c9a13b', bottom: '#4a4038', hat: straw(1), cut: 'side', beard: 'goatee', braces: '#5a3420', vest: '#5c4a3a' }),
    grandmother: woman(light, white, { ...old, top: '#8a9a86', bottom: '#5b5048', shawl: '#c8b28a', scarf: { color: '#efe6d2', kind: 'chin' }, girth: 1.12, sleeves: 'long' }),
    child: kid(light, brownHair, { top: '#8fb7cf', bottom: '#6b5138', cut: 'side' }),
  },
  Tavares: {
    mother: woman(tan, black, { top: '#c9d8b0', bottom: '#a3392c', scarf: { color: '#f6efe0', kind: 'back' }, apron: WHITE, girth: 1.06, print: '#e8a08a' }),
    father: man(tan, black, { top: '#f6efe0', bottom: '#3f4d63', hat: felt(FELT, '#a3392c'), cut: 'side', beard: 'moustache', girth: 1.2, vest: '#8c3b32', sleeves: 'long' }),
    grandmother: woman(tan, white, { ...old, top: '#9a7a5a', bottom: '#4a3f4d', shawl: '#6f8a86' }),
    child: kid(tan, black, { top: '#e2a0a8', bottom: '#4b6079', cut: 'braids', skirt: 0.4, flower: '#d8342b', body: 'child' }),
  },
  Bianchi: {
    mother: woman(fair, chestnut, { top: '#9fc3d6', bottom: '#7a3f56', scarf: { color: '#d8342b', kind: 'chin' }, apron: '#f0e2c4', nose: 'long', girth: 1.08, print: '#c98a9a' }),
    father: man(fair, chestnut, { top: '#f0e8d6', bottom: '#5c4a3a', hat: felt('#6b4a30'), cut: 'side', beard: 'moustache', nose: 'long', kerchief: '#a3392c', braces: '#3f342c', vest: '#4f5f4a' }),
    grandmother: woman(fair, white, { ...old, top: '#4d4650', bottom: '#3f3a42', shawl: '#8a8078', scarf: { color: '#3a343c', kind: 'chin' }, nose: 'long', sleeves: 'long' }),
    child: kid(fair, blond, { top: '#5d8a4a', bottom: '#5c4a3a', cut: 'side', braces: '#c9a13b' }),
  },
  Conceição: {
    mother: woman(brown, black, { top: '#f6efe0', bottom: '#f0c23b', scarf: { color: '#d8463b', kind: 'turban' }, apron: '#f6efe0', nose: 'broad', girth: 1.18, print: '#d8463b', earrings: '#e6b04a' }),
    father: man(brown, black, { top: '#3f6fb0', bottom: '#4a4038', hat: straw(2, '#1c8a7a'), nose: 'broad', braces: '#c9a13b', vest: '#c98a45' }),
    grandmother: woman(brown, white, { ...old, top: '#f6efe0', bottom: '#8d5a34', scarf: { color: '#f6efe0', kind: 'turban' }, shawl: '#5fa39a', nose: 'broad', girth: 1.1 }),
    child: kid(brown, black, { top: '#f6efe0', bottom: '#1c8a7a', cut: 'round', nose: 'broad' }),
  },
  Lopes: {
    mother: woman(light, black, { top: '#e2a0a8', bottom: '#4b6079', cut: 'tail', apron: '#d8c79a', nose: 'straight', print: '#9fc3d6' }),
    father: man(light, black, { top: '#a3392c', bottom: '#5c4a3a', hat: straw(0, '#4b6079'), beard: 'goatee', cut: 'side', girth: 0.94, vest: '#6b6a4a' }),
    grandmother: woman(light, grey, { ...old, top: '#6b8a9a', bottom: '#5c4a3a', shawl: '#d9a05a' }),
    child: kid(light, black, { top: '#f0c23b', bottom: '#7a5232', hat: straw(1) }),
  },
  Prado: {
    mother: woman(ebony, black, { top: '#5fa39a', bottom: '#8a4a2c', scarf: { color: '#f0c23b', kind: 'turban' }, apron: '#f0d9a0', nose: 'broad', print: '#e8a04a', baby: { skin: ebony, hair: black, cloth: '#e8743b' } }),
    father: man(ebony, black, { top: '#e8e0cc', bottom: '#3d4a3a', hat: straw(1, '#3d4a3a'), nose: 'broad', girth: 1.1, braces: '#5a3420', vest: '#5fa39a' }),
    grandmother: woman(ebony, white, { ...old, top: '#c98a5a', bottom: '#4a4038', shawl: '#f0d9a0', nose: 'broad' }),
    child: kid(ebony, black, { top: '#e8743b', bottom: '#3f6fb0', nose: 'broad' }),
  },
  Borges: {
    mother: woman(brown, black, { top: '#f0c23b', bottom: '#4b6079', scarf: { color: '#f6efe0', kind: 'turban' }, apron: '#c98a5a', nose: 'broad', print: '#f0c23b' }),
    father: man(brown, black, { top: '#8f3b2c', bottom: '#3f3a36', hat: felt(FELT), beard: 'full', girth: 1.22, nose: 'broad', apron: '#6d4a28', vest: '#5a4632' }),
    grandmother: woman(brown, white, { ...old, top: '#5f7a94', bottom: '#4a4038', shawl: '#c8433a' }),
    child: kid(brown, black, { top: '#9fc3d6', bottom: '#6b5138', nose: 'broad' }),
  },
  Assis: {
    mother: woman(dark, black, { top: WHITE, bottom: '#7a3f56', scarf: { color: '#5fa39a', kind: 'back' }, collar: 'ruffle', apron: '#9fc3d6', print: '#e2a0a8', earrings: '#e6b04a' }),
    father: man(dark, black, { top: '#f0e8d6', bottom: '#3f4d63', hat: felt('#3f342c', '#a3392c'), beard: 'goatee', girth: 0.95, sleeves: 'long', apron: '#8a5a35', vest: '#4d3f5a' }),
    grandmother: woman(dark, white, { ...old, top: '#d8c79a', bottom: '#5a4a6b', scarf: { color: WHITE, kind: 'turban' }, shawl: '#8d6fa8', nose: 'broad' }),
    child: kid(dark, black, { top: '#5fa39a', bottom: '#d98f5c', skirt: 0.4, cut: 'braids', flower: '#f6c234' }),
  },
  Queiroz: {
    mother: woman(tan, black, { top: '#c8433a', bottom: '#5b5048', cut: 'tail', apron: '#c9b68a', girth: 0.95, print: '#d9a05a' }),
    father: man(tan, black, { top: '#b9a27a', bottom: '#5c4a3a', hat: straw(1), beard: 'full', apron: '#7a4a28', vest: '#7a4a28' }),
    grandmother: woman(tan, grey, { ...old, top: '#a3563c', bottom: '#3f4a4d', shawl: '#d8c79a' }),
    child: kid(tan, black, { top: '#f6efe0', bottom: '#3f6fb0', cut: 'side' }),
  },
  Barbosa: {
    mother: woman(fair, blond, { top: '#9a86b8', bottom: '#3f7f5a', scarf: { color: '#f6efe0', kind: 'chin' }, apron: WHITE, girth: 1.15, print: '#a8cfa0' }),
    father: man(fair, chestnut, { top: WHITE, bottom: '#4b6079', hat: straw(2, '#3f7f5a'), beard: 'moustache', cut: 'bald', girth: 1.25, apron: WHITE, vest: '#3f7f5a' }),
    grandmother: woman(fair, white, { ...old, top: '#6b8a7a', bottom: '#4a4a5a', shawl: '#b9a2c4' }),
    child: kid(fair, blond, { top: '#e8743b', bottom: '#4a4038', cut: 'side', hat: straw(0) }),
  },
  Machado: {
    mother: woman(dark, black, { top: '#c9d8b0', bottom: '#6a4f86', cut: 'crown', apron: '#f0d9a0', nose: 'broad', print: '#d9b8e0' }),
    father: man(dark, black, { top: '#c98a45', bottom: '#3f4d63', hat: straw(2, '#6a4f86'), nose: 'broad', girth: 1.05, braces: '#3f342c', vest: '#6a4f86' }),
    grandmother: woman(dark, white, { ...old, top: '#8fb7cf', bottom: '#5c4a3a', scarf: { color: '#c8433a', kind: 'back' }, shawl: '#f0d9a0', nose: 'broad', girth: 1.15 }),
    child: kid(dark, black, { top: '#d8342b', bottom: '#5c4a3a' }),
  },
};

/** Shirts and skirts of brothers and sisters, so that nobody takes one for the other. */
const TOPS = ['#f0c23b', '#8fb7cf', '#e8743b', '#a9c77f', '#e2a0a8', '#f6efe0'] as const;
const BOTTOMS = ['#4b6079', '#6b5138', '#7a3f56', '#3f7f5a', '#a3563c'] as const;
const differing = (list: readonly string[], k: number, ...from: string[]): string => {
  const left = list.filter((c) => !from.includes(c));
  return left[k % left.length]!;
};
const sizeAt = (age: number): number => (age >= 13 ? Math.min(1, 0.9 + (age - 13) * 0.02) : age > 7 ? 0.74 + (age - 7) * 0.036 : 0.5 + Math.max(0, age - 2) * 0.048);

/** Sons and daughters, from the one child that the family has in the table. */
function childOf({ father, mother, child }: People, girl: boolean, nth: number): Look {
  const { braces: _braces, hat: _hat, skirt, flower: _flower, ...rest } = child;
  if (girl === (skirt !== undefined) && !nth) return child;
  // The third of them, and so on, from where the others left the list.
  const top = differing(TOPS, nth * 2 + (girl ? 1 : 0), child.top, mother.top);
  if (!girl) return { ...rest, top, bottom: differing(BOTTOMS, nth + 1, child.bottom), cut: nth % 2 ? 'round' : 'side', ...(nth % 2 ? { braces: father.belt ?? '#5a3420' } : {}) };
  const curly = father.skin === mother.skin && father.cut === 'crop';
  return { ...rest, top: nth ? top : mother.top, bottom: nth ? differing(BOTTOMS, nth + 1, mother.bottom) : mother.bottom, skirt: 0.4, cut: curly === !(nth % 2) ? 'braids' : 'tail', flower: ['#e2476a', '#f6c234', '#f6efe0'][nth % 3]! };
}

/** People the table does not have, made from the ones it has. */
function kinOf(people: People, who: Exclude<Who, Known>, nth: number): Look {
  const { father, grandmother, mother } = people;
  switch (who) {
    case 'girl':
    case 'boy': return childOf(people, who === 'girl', nth);
    case 'lad': {
      // The shirt he already wore as a boy, on longer legs.
      const { beard: _b, vest: _v, apron: _a, kerchief: _k, braces: _s, hat, ...rest } = father;
      const { top, bottom } = childOf(people, false, nth);
      return { ...rest, top, bottom, girth: 0.92, ...(hat ? { hat: { color: STRAW[nth % 2 ? 0 : 1], kind: 'straw' as const } } : {}) };
    }
    case 'lass': {
      const { scarf: _c, apron: _a, earrings: _e, baby: _b, ...rest } = mother;
      const { top, bottom, cut, flower } = childOf(people, true, nth);
      return { ...rest, top, bottom, cut, girth: 0.92, ...(flower ? { flower } : {}) };
    }
    case 'aunt': {
      const { baby: _b, scarf, ...rest } = mother;
      return { ...rest, top: differing(TOPS, 2 + nth, mother.top), bottom: differing(BOTTOMS, 2 + nth, mother.bottom), girth: 1, cut: scarf ? 'crown' : 'bun', ...(scarf ? {} : { scarf: { color: '#f6efe0', kind: 'back' as const } }) };
    }
    case 'uncle': return { ...father, top: differing(TOPS, 1 + nth, father.top), beard: father.beard === 'full' ? 'moustache' : 'full', cut: 'side' };
    case 'grandfather': {
      const { kerchief: _k, apron: _a, ...rest } = father;
      return { ...rest, ...old, hair: grandmother.hair, top: '#d8cbb0', bottom: father.bottom, beard: 'full', girth: Math.max(1, (father.girth ?? 1) - 0.06), cut: 'bald' };
    }
  }
}

export interface Wearing {
  readonly standing?: Standing;
  readonly feet?: Feet;
  /** Mass or feast: the good clothes, for who already has them. */
  readonly feast?: boolean;
  /** Years, for who is growing. Without it, a child is about seven. */
  readonly age?: number;
  /** Which of the brothers, of the sisters or of the aunts: 0 is the first. */
  readonly nth?: number;
  /** Carries the baby of the house on the back. */
  readonly baby?: boolean;
  /** What the years did: a few grey hairs, or all of them, and a bent back. */
  readonly grey?: 0 | 1 | 2;
  readonly old?: boolean;
  /** A baby is on the way. */
  readonly expecting?: boolean;
  /** The bride or the groom. */
  readonly wedding?: boolean;
}

const blend = (color: string, other: string, share: number): string =>
  `#${[1, 3, 5].map((i) => Math.round(parseInt(color.slice(i, i + 2), 16) * (1 - share) + parseInt(other.slice(i, i + 2), 16) * share).toString(16).padStart(2, '0')).join('')}`;
/** Cloth washed many times over. */
const washed = (color: string): string => blend(color, '#d9cbb0', 0.2);
const greying = (hair: string): string => blend(hair, HAIR.grey, 0.6);

/** What someone wears now: from bare feet and mended clothes to shoes and feast clothes. */
export function dressed(base: Look, { standing = 'settled', feet = 'bare', feast = false }: Wearing = {}): Look {
  const { vest, apron, print, braces, earrings, kerchief, shawl, ...plain } = base;
  const isMan = !base.skirt;
  const grown = base.body !== 'child';
  if (feast && standing !== 'new') {
    const best = standing === 'thriving';
    if (isMan) {
      return {
        ...plain, feet, top: WHITE, sleeves: 'long', collar: 'closed', kerchief: base.vest ?? base.top, legs: feet === 'bare' && !grown ? 'knee' : 'long',
        bottom: grown ? '#3a3f4d' : plain.bottom,
        ...(grown && best ? { jacket: '#574a45', ...(vest ? { vest } : {}) } : grown && vest ? { vest } : {}),
        ...(base.hat ? { hat: { color: '#4a3426', kind: 'felt' as const, band: base.vest ?? '#a3392c' } } : {}),
      };
    }
    const { scarf, ...rest } = plain;
    return {
      ...rest, feet, top: WHITE, collar: 'ruffle', sleeves: 'long', hem: WHITE, belt: '#d8342b', flower: '#e2476a',
      ...(print ? { print } : {}), ...(scarf ? { scarf: { color: scarf.kind === 'turban' ? scarf.color : WHITE, kind: scarf.kind } } : {}),
      ...(best && grown ? { earrings: earrings ?? '#e6b04a' } : {}), ...(shawl ? { shawl } : {}),
    };
  }
  switch (standing) {
    case 'new':
      return {
        ...plain, feet, top: washed(plain.top), bottom: washed(plain.bottom), belt: STRAW[1], 
        ...(isMan ? { legs: grown ? 'rolled' : 'knee' } : {}), patches: [base.apron ?? '#c9b68a', vest ?? '#a97b49'],
        ...(plain.hat ? { hat: { ...plain.hat, kind: plain.hat.kind === 'felt' ? 'felt' : 'worn', band: washed(plain.hat.band ?? '#a3392c') } } : {}),
        ...(shawl && base.old ? { shawl: washed(shawl) } : {}),
      };
    case 'settled':
      return { ...plain, feet, ...(isMan ? { legs: !grown ? 'knee' : feet === 'bare' ? 'rolled' : 'long', belt: '#5a3420' } : {}), ...(apron ? { apron } : {}), ...(braces ? { braces } : {}), ...(shawl ? { shawl } : {}), ...(kerchief ? { kerchief } : {}) };
    default:
      return {
        ...plain, feet, ...(isMan ? { legs: grown ? 'long' : 'knee', belt: '#5a3420' } : { hem: base.apron ?? WHITE }), ...(print ? { print } : {}), ...(apron ? { apron } : {}), ...(vest && !apron ? { vest } : {}), ...(!vest && braces ? { braces } : {}),
        ...(isMan && grown ? { kerchief: kerchief ?? base.vest ?? '#a3392c' } : {}), ...(shawl ? { shawl } : {}), ...(!isMan && grown ? { earrings: earrings ?? '#e6b04a' } : {}),
      };
  }
}

/** For the day of the wedding, whatever they have at home. */
function married({ scarf: _s, apron: _a, vest: _v, braces: _b, hat: _h, patches: _p, print: _r, baby: _y, kerchief: _k, shawl: _w, ...plain }: Look): Look {
  if (plain.skirt) return { ...plain, top: WHITE, bottom: '#f8f3ea', skirt: 0.68, sleeves: 'long', collar: 'ruffle', hem: WHITE, belt: '#f0dfe0', cut: 'bun', veil: '#fdfaf4', flower: WHITE };
  return { ...plain, top: WHITE, bottom: '#2f3340', legs: 'long', sleeves: 'long', collar: 'closed', jacket: '#3a3f4d', kerchief: '#f0dfe0' };
}

/** Someone of a family of the game, dressed for now. A couple with both names goes by the last one, and a name it does not know borrows the looks of another family. */
export function lookOf(family: string, who: Who, wearing: Wearing = {}): Look {
  const names = Object.keys(FAMILIES);
  const people = FAMILIES[family] ?? FAMILIES[family.split(' ').at(-1)!] ?? FAMILIES[names[[...family].reduce((n, c) => n + c.charCodeAt(0), 0) % names.length]!]!;
  const { age, nth = 0, baby = false, grey = 0, expecting = false } = wearing;
  const known = who === 'mother' || who === 'father' || who === 'grandmother' || who === 'child' ? people[who] : kinOf(people, who, nth);
  const { baby: own, ...base } = known;
  const { skin, hair } = people.child;
  const years = { ...(grey ? { hair: grey > 1 ? HAIR.white : greying(base.hair) } : {}), ...(wearing.old ? { old: true } : {}), ...(expecting ? { expecting } : {}) };
  const look = dressed({ ...base, ...years, ...(age === undefined ? {} : { scale: sizeAt(age) }), ...(baby ? { baby: own ?? { skin, hair, cloth: people.child.top } } : {}) }, wearing);
  return wearing.wedding ? married(look) : look;
}
