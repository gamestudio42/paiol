import { ageOf, AGES, isMan } from '@paiol/ano';
import type { Family } from '@paiol/ano';
import { figureOf } from '../world/kin';

/** Where each rag doll is in `cloth/dolls.webp`, from left to right and from top to bottom. */
const PLACES: Readonly<Record<string, Readonly<Record<string, number>>>> = {
  Silva: { mother: 0, father: 1, grandmother: 2, boy: 3 },
  Nogueira: { mother: 4, father: 5, boy: 6, girl: 7, 'boy 1': 8, 'girl 1': 9, baby: 64 },
  Rezende: { mother: 10, boy: 11, girl: 12, father: 13, grandmother: 14 },
  Tavares: { mother: 15, aunt: 16, girl: 17, father: 18 },
  Bianchi: { mother: 19, father: 20, grandfather: 21, boy: 22 },
  Borges: { mother: 23, father: 24, girl: 25, boy: 26, baby: 65 },
  Conceição: { grandmother: 27, mother: 28, girl: 29, 'girl 1': 30, father: 31, boy: 32 },
  Assis: { mother: 33, father: 34, aunt: 35, girl: 36, boy: 37, grandmother: 38 },
  Queiroz: { father: 39, grandfather: 40, boy: 41, girl: 42, mother: 43 },
  Lopes: { grandmother: 44, grandfather: 45, mother: 46, boy: 47, father: 48 },
  Barbosa: { mother: 49, father: 50, girl: 51, 'girl 1': 52, boy: 53 },
  Prado: { mother: 54, father: 55, boy: 56, girl: 57, baby: 66 },
  Machado: { mother: 58, girl: 59, boy: 60, 'girl 1': 61, father: 62, grandmother: 63 },
};
/** For the families without a baby of their own in the sheet, one with the same skin. The others have a small child in the arms. */
const BABIES: Readonly<Record<string, number>> = { Silva: 64, Assis: 64, Machado: 64, Conceição: 65 };
const ACROSS = 12;
/** Of one doll in the sheet, on the screen. */
const SIZE = { width: 96, height: 188 } as const;
const FRAME = 326;

/** How big a doll stands, from a small child to a grown one. The sheet has them all grown. */
const tall = (age: number | undefined): number => (age === undefined || age >= AGES.grown ? 1 : age >= AGES.youth ? 0.86 + (age - AGES.youth) * 0.028 : 0.52 + (Math.max(AGES.walks, age) - AGES.walks) * 0.031);

/** The family side by side, as they are now: the old ones, the grown ones, and the children as a little stair. */
export function dollsOf(family: Family, months: number): HTMLElement {
  const box = Object.assign(document.createElement('span'), { className: 'dolls' });
  const all = family.people.flatMap((person, one) => {
    const years = ageOf(person, months);
    if ((years !== null && years < 0) || person.left !== undefined) return [];
    const { body, nth, age, family: from = family.name } = figureOf(family, one, months);
    const places = PLACES[from] ?? PLACES[from.split(' ').at(-1)!] ?? PLACES.Silva!;
    const baby = years !== null && years < AGES.walks;
    const kind = baby ? 'baby' : body === 'lad' ? 'boy' : body === 'lass' ? 'girl' : body;
    const child = isMan(person) ? 'boy' : 'girl';
    const own = baby ? places.baby ?? BABIES[from] : places[nth ? `${kind} ${nth}` : kind] ?? places[kind];
    const place = own ?? places[child] ?? places.boy ?? places.girl ?? places.mother!;
    return [{ one, place, baby, mother: person.mother, size: baby ? (own === undefined ? 0.36 : 1) : tall(age), rank: age === undefined ? (kind.startsWith('grand') ? 0 : 1) : 30 - age }];
  }).sort((a, b) => a.rank - b.rank);
  const standing = all.filter((d) => !d.baby);
  const wide = standing.reduce((sum, d) => sum + d.size * 70, 26);
  const fit = Math.min(1, FRAME / wide);
  let x = (FRAME - wide * fit) / 2 + 13 * fit;
  const put = ({ place, size }: (typeof all)[number], middle: number, up: number): void => {
    const doll = document.createElement('i');
    doll.style.backgroundPosition = `${-(place % ACROSS) * SIZE.width}px ${-Math.floor(place / ACROSS) * SIZE.height}px`;
    doll.style.left = `${middle - SIZE.width / 2}px`;
    doll.style.bottom = `${up}px`;
    doll.style.transform = `scale(${(size * fit).toFixed(3)})`;
    box.append(doll);
  };
  const middles = new Map<number, number>();
  for (const doll of standing) {
    const width = doll.size * 70 * fit;
    put(doll, x + width / 2, 4);
    middles.set(doll.one, x + width / 2);
    x += width;
  }
  // In the arms of the mother.
  const first = family.people.findIndex((p) => p.kin === 'mother');
  for (const baby of all) if (baby.baby) put(baby, middles.get(baby.mother ?? first) ?? FRAME / 2, 4 + (baby.size < 1 ? 22 : 30) * fit);
  box.setAttribute('role', 'img');
  box.setAttribute('aria-label', `A família ${family.name} em boneco de pano`);
  return box;
}
