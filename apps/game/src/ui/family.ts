import { ageOf, AGES, healerOf, householdsOf, inTown, isMan, isShared, isShod, membersOf, midwifeOf, tableLevel } from '@paiol/ano';
import type { Family, Farm, Kin, Person, PieceId, Standing, WishId, Year } from '@paiol/ano';
import type { PieceType } from '@paiol/sim';
import { isNewPiece, NEW_PIECES } from '@paiol/pecas-novas';
import { NAMES } from '../build/words';
import { isNewLine } from '../year/stores';
import { aboutOf, TRADE_NAMES, tradeOf } from '../year/newcomers';
import type { Chore, Errand } from '../world/household';
import { dateName, nextIdea, wishName } from './calendar';
import { dollsOf } from './dolls';
import { CLOSE, copyOf } from './panels';
import type { Panels } from './panels';

/** What someone is up to; `type` is the piece where it happens, when there is one. */
export interface Doing { one: number; chore: Chore | null; type: PieceType | null; onWay: boolean; errand: Errand | null }

const KIN: Record<Kin, string> = { mother: 'mãe', father: 'pai', grandmother: 'avó', grandfather: 'avô', aunt: 'tia', uncle: 'tio', sister: 'irmã', daughter: 'filha', son: 'filho', niece: 'sobrinha', nephew: 'sobrinho', granddaughter: 'neta', grandson: 'neto', 'daughter-in-law': 'nora', 'son-in-law': 'genro' };
const capital = (text: string): string => `${text[0]!.toUpperCase()}${text.slice(1)}`;
/** How they are called on the card, and what goes beside it: "Zefa", "filha, 8 anos". */
function introduce(person: Person, months: number, family: Family): readonly [string, string] {
  const age = ageOf(person, months);
  // Without children yet, they are a couple.
  const couple = (person.kin === 'mother' || person.kin === 'father') && family.people.every((p) => p.born === undefined || p.born > months);
  const kin = couple ? (isMan(person) ? 'marido' : 'mulher') : KIN[person.kin];
  if (!person.name && age !== null && age < AGES.walks) return ['Bebê', age ? '1 ano' : 'de colo'];
  if (!person.name) return [age !== null && age < AGES.youth ? 'Criança' : capital(kin), age === null ? '' : `${age} anos`];
  const old = age === null || age >= AGES.grown ? '' : age < 1 ? ', de colo' : age === 1 ? ', 1 ano' : `, ${age} anos`;
  return [person.name, `${kin}${old}`];
}
const STANDINGS: Record<Standing, string> = { new: 'Começando a vida', settled: 'Casa arrumada', thriving: 'Vida próspera' };
const TABLES = { simple: 'simples', good: 'boa', plenty: 'farta' } as const;

/** Wishes that are not one piece to put down, and how they come true. */
const HOW: Partial<Record<WishId, string>> = {
  'tile-roof': 'Clique na casa, em Pintar, e escolha Telha',
  'full-paiol': 'Vem com uma boa colheita de milho',
  'plentiful-table': 'Vem com comida variada: horta, criação e pomar',
};
/** The piece that a wish asks for; null when it is not a matter of building. */
const pieceFor = (wish: WishId): PieceType | null => (wish in HOW ? null : wish === 'shady-bench' ? 'bench' : wish as PieceType);
/** What stands for the wish in a small picture. */
export const pictureFor = (wish: WishId): string => pieceFor(wish) ?? (wish === 'full-paiol' ? 'paiol' : wish === 'plentiful-table' ? 'table' : 'pottery');

const FEMININE: readonly string[] = ['house', 'porch', 'outdoor-kitchen', 'garden', 'mango-tree', 'field', 'orange-tree', 'banana', 'fence', 'bonfire', 'chapel', 'privy', 'sweet-kitchen', 'dairy', 'carpentry', 'big-tree', 'spout', 'pottery', 'store', 'smithy', 'shoe-shop', 'village-chapel', 'church', 'feast-bonfire', 'yard-table', 'yard-hammock', 'town-house', 'school', 'library', 'bakery', 'apothecary', 'market-stall', 'hand-pump', 'pumpkin-vine', 'jar-table'];
const PLURAL: readonly string[] = ['flowers', 'food-stall', 'sweet-stall', 'stumps'];
function placeName(type: PieceType, onWay: boolean): string {
  if (type === 'house' || type === 'room') return onWay ? 'voltando para casa' : 'em casa';
  const article = `${FEMININE.includes(type) || type === 'flowers' || type === 'food-stall' ? 'a' : 'o'}${PLURAL.includes(type) ? 's' : ''}`;
  return `${onWay ? `indo para ${article}` : `n${article}`} ${NAMES[type].toLowerCase()}`;
}
/** At the green corn with the neighbours. */
const AT_PAMONHADA: Partial<Record<Chore, string>> = { husk: 'descascando milho', grate: 'ralando milho', tie: 'amarrando pamonha', stir: 'cuidando do tacho', eat: 'comendo pamonha', 'sit-eat': 'comendo pamonha', squat: 'cuidando do fogo' };
/** On the way, and once there. */
const ERRANDS: Record<Errand, readonly [string, string]> = {
  birth: ['indo ver o bebê que vai nascer', 'esperando o bebê nascer'], newborn: ['indo receber a visita', 'recebendo visita'], visit: ['indo visitar o bebê', 'visitando o bebê'],
  company: ['indo visitar os vizinhos', 'fazendo uma visita'], hosting: ['indo receber a visita', 'recebendo visita com café'],
  herbs: ['indo cuidar das ervas', 'cuidando das ervas'], blessing: ['indo benzer', 'benzendo'], wedding: ['indo para o casamento', 'no casamento'],
  washing: ['levando a roupa para o rio', 'lavando roupa no rio'], paddling: ['indo brincar no rio', 'brincando no rio'],
  fishing: ['indo pescar no rio', 'pescando lambari no rio'],
};
/** Children at school and around it. */
function atSchool({ chore, type }: Doing): string | null {
  if (type === 'school') return chore === 'away' || chore === 'sit' ? 'na aula' : chore === 'dance' ? 'brincando de roda' : null;
  if (type === 'ball-field') return chore === 'walk' ? 'jogando bola' : null;
  if (type === 'playground') return chore === 'rest' ? null : 'brincando no parquinho';
  return type === 'library' && chore === 'sit' ? 'lendo na biblioteca' : null;
}
function doingName(doing: Doing): string {
  const { chore, type, onWay, errand } = doing;
  if (errand) return ERRANDS[errand][onWay ? 0 : 1];
  const school = atSchool(doing);
  if (school) return onWay ? placeName(type!, true) : school;
  if (chore === 'away') return onWay ? 'indo dormir' : 'dormindo';
  if (chore && AT_PAMONHADA[chore]) return onWay ? 'indo para a pamonhada' : AT_PAMONHADA[chore];
  if (chore === 'drink') return onWay ? 'indo tomar um cafezinho' : 'tomando um cafezinho na venda';
  if (chore === 'serve') return onWay ? 'levando o tabuleiro de quitandas' : 'vendendo quitandas';
  if (chore === 'lie' && !onWay) return 'dormindo';
  return type ? placeName(type, onWay) : 'passeando';
}

/** What stays out of the list of what a family keeps. */
const listed = (type: string): boolean => !['house', 'fence', 'room'].includes(type) && !isNewLine(type) && (!isNewPiece(type) || NEW_PIECES[type].group === 'orchard');

/** An open wish of whoever lives in a house. */
export interface Wanted { house: PieceId; wish: WishId; count: number; name: string }
export function wantedIn(year: Year, farm: Farm): Wanted[] {
  const houses = farm.pieces.filter((p) => p.type === 'house');
  return houses.flatMap(({ id }) => {
    const family = familyIn(year, farm, id);
    const wishes = family === null ? [] : family === 'first' ? year.wishes : family.wishes;
    return wishes.length ? [{ house: id, wish: wishes[0]!, count: wishes.length, name: family === 'first' ? year.family.name : (family as { name: string }).name }] : [];
  });
}

/** Who lives in a house. The first one without a neighbour is the first family's. */
function familyIn(year: Year, farm: Farm, house: PieceId): Year['families'][number] | 'first' | null {
  const neighbour = year.families.find((f) => f.house === house);
  if (neighbour) return neighbour;
  const first = farm.pieces.find((p) => p.type === 'house' && !year.families.some((f) => f.house === p.id));
  return first?.id === house ? 'first' : null;
}

export interface FamilyCard {
  /** Opens the card of whoever lives in a house; null closes it. */
  open(house: PieceId | null): void;
  show(year: Year, farm: Farm, doings: (name: string) => readonly Doing[]): void;
  setPictures(pictures: ReadonlyMap<string, HTMLCanvasElement>): void;
}

/** The card of a family: who they are, how they live and what they would like. */
export function createFamilyCard(root: HTMLElement, panels: Panels, actions: { choose(type: PieceType): void }): FamilyCard {
  root.insertAdjacentHTML('beforeend', '<section class="pop k-viz" id="family-box" data-panel="family" aria-label="Família" hidden><div class="in"></div></section>');
  const box = root.querySelector<HTMLElement>('#family-box .in')!;
  let house: PieceId | null = null;
  let drawn = '';
  let pictures: ReadonlyMap<string, HTMLCanvasElement> = new Map();
  const make = <K extends keyof HTMLElementTagNameMap>(tag: K, textContent = '', className = ''): HTMLElementTagNameMap[K] => Object.assign(document.createElement(tag), { textContent, className });
  const pair = (name: string, value: string): HTMLElement[] => [make('dt', name), make('dd', value)];

  const wishRow = (wish: WishId, i: number): HTMLElement => {
    const type = pieceFor(wish);
    const row = make('div', '', 'li wish');
    const words = make('span');
    words.append(make('strong', wishName(wish)));
    if (!type) words.append(make('small', HOW[wish]!));
    const picture = copyOf(pictures.get(pictureFor(wish)));
    if (picture) row.append(picture);
    row.append(words);
    if (type) {
      const button = make('button', 'Montar', i ? 'pi lt' : 'pi');
      button.addEventListener('click', () => { button.blur(); actions.choose(type); });
      row.append(button);
    }
    return row;
  };
  /** The family as rag dolls, as old as they are now. */
  const portrait = (family: Family, months: number): HTMLElement => {
    const frame = make('div', '', 'frame');
    frame.append(dollsOf(family, months));
    frame.insertAdjacentHTML('beforeend', CLOSE);
    return frame;
  };

  return {
    open(next) {
      if (next === house) return;
      house = next;
      drawn = '';
      if (house) panels.open('family');
      else panels.close('family');
    },
    show(year, farm, doings) {
      if (!house || panels.now !== 'family') return;
      const home = familyIn(year, farm, house);
      if (!home) { panels.close('family'); return; }
      const first = home === 'first';
      const family: Family = first ? year.family : home;
      const { name } = family;
      const { wishes, granted, standing } = first ? year : home;
      const now = new Map(doings(first ? '' : name).map((d) => [d.one, doingName(d)] as const));
      const up = membersOf(family, year.months).map((m) => m.one);
      const [healer, midwife] = [healerOf(year), midwifeOf(year)].map((s) => (s?.family === name ? s.one : -1));
      const today = family.people.flatMap((person, one): (readonly [string, string])[] => {
        if (person.left !== undefined) return [];
        const [who, kin] = introduce(person, year.months, family);
        const what = [kin, one === healer ? 'benzedeira' : one === midwife ? 'parteira' : ''].filter(Boolean).join(', ');
        if (up.includes(one)) return [[who, [what, now.get(one) ?? 'chegando'].filter(Boolean).join(', ')]];
        // A baby goes wherever the mother goes; one still to be born is nobody's news.
        return (person.born ?? 0) <= year.months ? [[who, what]] : [];
      });
      const mine = householdsOf(year, farm).find((h) => (first ? h.neighbour === null : h.neighbour?.name === name));
      const kept = [...new Set((mine?.farm.pieces ?? []).filter((p) => !isShared(p.type) && listed(p.type)).map((p) => NAMES[p.type as PieceType]))];
      const table = tableLevel(year.lastMeals);
      const key = JSON.stringify([house, year.months, wishes, granted.length, standing, today, kept, isShod(year, name), pictures.size]);
      if (key === drawn) return;
      drawn = key;
      const facts = make('dl', '', 'facts');
      if (first || home.since !== null) facts.append(...pair('Aqui desde', dateName(first ? 0 : home.since!)));
      if (!first && mine) facts.append(...pair('Vida', inTown(mine.farm) ? 'de cidade, no largo' : 'de roça'));
      if (year.lastMeals) facts.append(...pair('Mesa da vila', TABLES[table]));
      facts.append(...pair('Calçados', isShod(year, name) ? 'sim, todos' : 'ainda não'));
      if (kept.length) facts.append(...pair('Cuidam de', kept.join(', ').toLowerCase()));
      const people = make('dl', '', 'facts');
      people.append(...today.flatMap(([who, what]) => pair(who, what)));
      const about = first ? null : aboutOf(home);
      const list = wishes.length ? wishes.map(wishRow) : [make('p', first ? nextIdea(year, farm) : 'Nada por enquanto. Estão contentes assim.')];
      const gifts = make('div', '', 'gifts');
      for (const wish of granted) {
        const picture = copyOf(pictures.get(pictureFor(wish)));
        if (!picture) continue;
        picture.setAttribute('role', 'img');
        picture.setAttribute('aria-label', wishName(wish));
        picture.title = wishName(wish);
        gifts.append(picture);
      }
      box.replaceChildren(
        portrait(family, year.months),
        make('h2', `Família ${name}`),
        make('p', first ? STANDINGS[standing] : `${tradeOf(home)}, ${STANDINGS[standing].toLowerCase()}`),
        ...(first ? [] : [make('p', about ?? TRADE_NAMES[home.trade][1], 'soft')]),
        make('h3', 'Queriam'), ...list,
        ...(wishes.some((w) => pieceFor(w)) && year.families.some((f) => f.house) ? [make('p', 'Coloque perto desta casa, para ficar com eles.', 'soft')] : []),
        ...(granted.length ? [make('h3', 'Já ganharam'), gifts] : []),
        make('h3', 'Quem mora aqui'), people,
        make('h3', 'No dia a dia'), facts,
      );
    },
    setPictures(all) { pictures = all; drawn = ''; },
  };
}

export interface WishSigns {
  /** `at` is where each one points on the screen; null while it is out of sight. */
  show(wanted: readonly Wanted[], at: (house: PieceId) => { x: number; y: number } | null, scale: number): void;
  setPictures(pictures: ReadonlyMap<string, HTMLCanvasElement>): void;
}

/** Over the house of whoever wishes for something, a small sign with a picture of it. */
export function createWishSigns(root: HTMLElement, onChoose: (house: PieceId) => void): WishSigns {
  // Under every panel.
  const box = Object.assign(document.createElement('div'), { className: 'signs' });
  root.prepend(box);
  const signs = new Map<PieceId, { button: HTMLButtonElement; key: string }>();
  let pictures: ReadonlyMap<string, HTMLCanvasElement> = new Map();
  return {
    show(wanted, at, scale) {
      for (const [id, { button }] of signs) if (!wanted.some((w) => w.house === id)) { button.remove(); signs.delete(id); }
      for (const { house, wish, count, name } of wanted) {
        const key = `${wish} ${count} ${pictures.size}`;
        let sign = signs.get(house);
        if (!sign) {
          const button = Object.assign(document.createElement('button'), { className: 'sign' });
          button.addEventListener('click', () => { button.blur(); onChoose(house); });
          // The wheel zooms here as well as beside it.
          button.addEventListener('wheel', (e) => { document.querySelector('#view')!.dispatchEvent(new WheelEvent('wheel', e)); }, { passive: true });
          sign = { button, key: '' };
          signs.set(house, sign);
          box.append(button);
        }
        const { button } = sign;
        if (sign.key !== key) {
          sign.key = key;
          const label = `Família ${name}: ${wishName(wish)}`;
          button.title = label;
          button.setAttribute('aria-label', label);
          const picture = copyOf(pictures.get(pictureFor(wish)));
          button.replaceChildren(...(picture ? [picture] : []));
        }
        const spot = at(house);
        button.hidden = !spot;
        if (spot) button.style.transform = `translate(${spot.x.toFixed(1)}px, ${spot.y.toFixed(1)}px) translate(-50%, -100%) scale(${scale.toFixed(2)})`;
      }
    },
    setPictures(all) { pictures = all; for (const sign of signs.values()) sign.key = ''; },
  };
}
