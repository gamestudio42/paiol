import './hud.css';
import type { FloorType, Outside, PaintType, PieceId, PieceType, ThingType } from '@paiol/sim';
import type { HandsView } from '../build/hands';
import type { IndoorsView, IndoorTool } from '../build/indoors';
import { FLOOR_NAMES, NAMES, originOf, PAINT_NAMES, SHELVES, stylesOf, THING_NAMES, THING_SHELVES } from '../build/words';
import { createCatalogue } from './catalogue';
import type { Group, Item } from './catalogue';
import { createOpening } from './opening';
import type { Opening, OpeningActions } from './opening';
import { copyOf, panel, Panels, round } from './panels';
import { createCalendar, LIGHT } from './calendar';
import { GESTURE, gestureIn } from './gesture';
import { HELP } from './help';
import { VOLUME_NAMES } from '../audio/sounds';
import type { Volume } from '../audio/sounds';
import type { CalendarActions, CalendarCard } from './calendar';
import { createFamilyCard, createWishSigns } from './family';
import type { FamilyCard, WishSigns } from './family';
import { createQuilt } from './quilt';
import type { QuiltActions, QuiltCard } from './quilt';
import { QUALITY_NAMES } from '../render/quality';
import type { Quality } from '../render/quality';
import { closedNow, namesOf } from './unlocks';
import type { Farm, Year } from '@paiol/ano';

export interface HudActions extends CalendarActions, OpeningActions, QuiltActions {
  /** Back to the first screen. */
  open(): void;
  /** Chooses a house already on the ground. */
  chooseHouse(house: PieceId): void;
  choose(type: PieceType): void;
  lift(): void;
  turn(way: 1 | -1): void;
  /** Holds a camera key while a button is down. */
  view(code: string, down: boolean): void;
  /** Another variation of what is in the hand or chosen. */
  restyle(style: number): void;
  /** Turns what is in the hand, and lets go of it. */
  turnHeld(way: 1 | -1): void;
  dropHeld(): void;
  /** Another piece like the chosen one. */
  another(): void;
  remove(): void;
  /** Goes inside the chosen building, and out again. */
  enter(): void;
  leave(): void;
  /** Paints the chosen building from outside. */
  paint(part: 'wall' | 'trim', paint: PaintType): void;
  cover(roof: 'tile' | 'straw'): void;
  chooseIndoors(tool: IndoorTool): void;
  turnThing(): void;
  removeThing(): void;
  undo(): void;
  redo(): void;
  /** Without the magnet, pieces go exactly where the pointer is. */
  setLoose(loose: boolean): void;
  look(where: 'yard' | 'largo' | 'clearings'): void;
  setSound(volume: Volume): void;
  toggleMiniature(): void;
  setMusic(volume: Volume): void;
  /** Tries the qualities and keeps the best one that runs well. */
  measure(): void;
  /** The films of the opening, again. */
  watch(): void;
  /** The pointer goes over a button. */
  touch(): void;
  setQuality(quality: Quality): void;
}

export interface Hud {
  calendar: CalendarCard;
  /** The card of whoever lives in the chosen house. */
  family: FamilyCard;
  quilt: QuiltCard;
  /** The small signs over the houses that wish for something. */
  signs: WishSigns;
  /** The signs give way while a piece is in the hand. */
  setHolding(holding: boolean): void;
  /** A panel is open. */
  readonly busy: boolean;
  show(state: { miniature: boolean; quality: Quality; sound: Volume; music: Volume }): void;
  showHands(view: HandsView): void;
  showIndoors(view: IndoorsView): void;
  /** Swaps the yard's panel for the one of the house. */
  setInside(inside: boolean): void;
  /** The colours that the chosen house already has. */
  showPaints(outside: Outside): void;
  showHistory(canUndo: boolean, canRedo: boolean): void;
  /** Clearings of the woods that are already open. */
  showClearings(open: readonly string[]): void;
  opening: Opening;
  setPictures(pictures: ReadonlyMap<string, HTMLCanvasElement>): void;
  /** Floats the piece menu over a point of the screen; null hides it. */
  moveMenu(at: { x: number; y: number } | null): void;
  setSpeed(framesPerSecond: number): void;
  setNote(text: string): void;
  /** Which pieces can be built now, and what the others wait for. */
  showUnlocks(year: Year, farm: Farm): void;
  /** These have just opened. Null forgets the ones before, as when another game is opened. */
  tellUnlocked(types: readonly PieceType[] | null): void;
  /** The game is being played in another window. */
  showElsewhere(): void;
  toggle(): void;
}

const PAINTS = Object.keys(PAINT_NAMES) as PaintType[];
const swatches = (attribute: string): string => PAINTS.map((p, i) => `<button class="tw" ${attribute}="${p}" title="${PAINT_NAMES[p]}" aria-label="${PAINT_NAMES[p]}" aria-pressed="false"><i style="--at:${i}"></i></button>`).join('');
const piecesOf = <T extends PieceType | ThingType>(attribute: string, names: Readonly<Record<T, string>>, items: readonly T[]): Item[] => items.map((value) => ({ attribute, value, name: names[value], kinds: stylesOf(value).length }));
const YARD: readonly Group[] = SHELVES.map(({ name, rows }, i) => ({ name, flag: i + 1, rows: rows.map(({ title, items }) => ({ title, items: piecesOf('data-type', NAMES, items) })) }));
const ROOMS: readonly Group[] = [
  ...THING_SHELVES.map(({ name, rows }, i) => ({ name, flag: [4, 5, 8, 3][i]!, rows: rows.map(({ title, items }) => ({ title, items: piecesOf('data-thing', THING_NAMES, items) })) })),
  { name: 'Pisos', flag: 6, rows: [{ title: 'Pisos', items: (Object.keys(FLOOR_NAMES) as FloorType[]).map((value) => ({ attribute: 'data-floor', value, name: FLOOR_NAMES[value] })) }] },
  { name: 'Paredes', flag: 2, rows: [{ title: 'Paredes', items: [{ attribute: 'data-partition', value: 'wall', name: 'Nova parede', paint: 'wall' }, ...PAINTS.map((value, i) => ({ attribute: 'data-paint', value, name: PAINT_NAMES[value], paint: String(i) }))] }] },
];

const choice = (name: string, id: string, options: Record<string, string>): string => `<div class="lin"><span>${name}</span><span class="choices" role="group" aria-label="${name}">${Object.entries(options).map(([value, text]) => `<button class="choice" data-${id}="${value}" aria-pressed="false">${text}</button>`).join('')}</span></div>`;

const EARS = `<div class="ears">${choice('Música', 'music', VOLUME_NAMES)}${choice('Sons', 'sound', { ...VOLUME_NAMES, low: 'Baixo', mid: 'Médio', high: 'Alto' })}</div>`;

/** Panels wide enough to lie over the chosen piece. */
const OVER: readonly string[] = ['build', 'rooms', 'trade', 'woods', 'help', 'quilt'];

export function createHud(root: HTMLElement, actions: HudActions): Hud {
  root.innerHTML = `
    <button class="hd" id="leave"><svg width="24" height="24" viewBox="0 0 48 48" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M10 5h28v38H10Zm18 17v5h4v-5Z"/></svg>Sair da casa</button>
    <div class="fbs top right"><span class="near">${round(7, 'Perto', 'data-key="Equal" title="+"')}${round(8, 'Longe', 'data-key="Minus" title="−"')}</span>${round(5, 'Girar', 'data-key="KeyE" title="Segure para dar a volta (Q e E)"')}${round(6, 'Menu', 'data-opens="menu" aria-expanded="false"')}</div>
    <div class="fbs foot left">${round(0, 'Pedidos', 'data-opens="wishes" aria-expanded="false"')}${round(1, 'Despensa', 'data-opens="stock" aria-expanded="false"')}${round(2, 'Vizinhos', 'data-opens="village" aria-expanded="false"')}</div>
    <div class="fbs foot right">${round(3, 'Desfazer', 'id="undo" title="Ctrl+Z"')}${round(4, 'Refazer', 'id="redo" title="Ctrl+Y"')}</div>
    <div class="middle">
      <button class="hd opened" id="opened" hidden><span class="ims"></span><span role="status"><small>Agora dá para construir</small><b></b></span></button>
      <p class="hint" id="hint" role="status"></p>
      <button class="fb main" id="main" aria-expanded="false"><span class="fx"></span><span id="main-name">Construir</span><i class="count" id="fresh-count" hidden></i></button>
      <p class="hd note" id="note-origin" hidden></p>
      <div class="hd note" id="note-styles" role="group" aria-label="Variações" hidden><span class="choices" id="styles"></span></div>
      ${GESTURE}
      <div class="hd" id="hold" role="group" aria-label="Peça na mão" hidden><span class="im" id="hold-picture"></span><span class="words"><b id="hold-name"></b><span id="hold-hint" role="status"></span></span>
        <button class="pi lt" id="loose" aria-pressed="true" title="Alinha com as construções vizinhas (Alt solta por um momento)">Ímã ligado</button><button class="pi lt" id="hold-turn" title="R">Girar peça</button><button class="pi" id="hold-change">Trocar peça</button><button class="cx" id="drop" aria-label="Largar a peça" title="Largar (Esc)"></button></div>
    </div>
    ${panel('menu', 'k-men', 'Menu', `${EARS}<button class="li" data-look="yard">Ir para a casa</button><button class="li" data-look="largo">Ir para o largo</button><button class="li" data-look="clearings" id="look-clearings" title="Cada clique mostra uma" hidden>Ver as clareiras</button><button class="li" id="menu-save">Salvar</button><button class="li" id="menu-load">Carregar</button><button class="li" id="to-opening">Tela inicial</button><button class="li" id="to-films">Ver a abertura</button><button class="li" data-opens="help">Ajuda</button><button class="li" data-opens="image">Ajustes</button>`)}
    ${HELP}
    ${panel('image', 'k-men', 'Ajustes', `
      ${EARS}${choice('Qualidade', 'quality', QUALITY_NAMES)}${choice('Efeito maquete', 'miniature', { on: 'Ligado', off: 'Desligado' })}
      <div class="lin"><span>Quadros por segundo</span><span class="speed" id="speed">medindo…</span></div>
      <button class="pi lt" id="measure">Escolher a melhor qualidade</button>
      <p class="soft" id="note" role="status"></p>
      <h3>Luz e céu</h3><p class="soft">Muda só a imagem. A roça segue o mês.</p>${LIGHT}`)}
    ${panel('paint', 'k-pin', 'Pintar', `<div class="lin"><h3>Paredes</h3><span id="wall-name"></span></div><div class="paints">${swatches('data-wall')}</div><div class="lin"><h3>Portas e barrado</h3><span id="trim-name"></span></div><div class="paints">${swatches('data-trim')}</div><div class="lin"><h3>Telhado</h3><span class="choices"><button class="choice" data-roof="tile" aria-pressed="false">Telha</button><button class="choice" data-roof="straw" aria-pressed="false">Palha</button></span></div>`)}
    <div class="hd menu" id="menu" hidden><strong id="menu-name"></strong><span class="choices" id="own-styles"></span>
      <button class="pi" id="enter">Entrar</button><button class="pi" id="to-plant" data-opens="plan" aria-expanded="false">O que plantar</button><button class="pi lt" id="lift">Mover</button><button class="rb" id="turn-left" aria-label="Girar para a esquerda" title="Girar para a esquerda"><svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" d="M5 5v5h5M5.500 9.500A7.500 7.500 0 1 1 4.800 14"/></svg></button><button class="rb" id="turn-right" aria-label="Girar para a direita" title="Girar para a direita"><svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" d="M19 5v5h-5M18.500 9.500A7.500 7.500 0 1 0 19.200 14"/></svg></button><button class="pi lt" id="next-wall" title="R">Outra parede</button><button class="pi lt" id="another">Repetir</button><button class="pi lt" id="paint" data-opens="paint" aria-expanded="false">Pintar</button><button class="pi lt" id="remove">Desmontar</button>
    </div>
    <div class="hd menu" id="thing-menu" hidden><strong id="thing-name"></strong><span class="choices" id="thing-styles"></span>
      <button class="pi lt" id="turn-thing" title="R">Girar</button><button class="pi lt" id="remove-thing">Tirar</button>
    </div>`;
  const panels = new Panels(root);
  const calendar = createCalendar(root, panels, actions);
  const family = createFamilyCard(root, panels, { choose: actions.choose });
  const quilt = createQuilt(root, panels, actions);
  const signs = createWishSigns(root, actions.chooseHouse);
  const opening = createOpening(root, actions);
  let pictures: ReadonlyMap<string, HTMLCanvasElement> = new Map();
  const get = <T extends HTMLElement>(id: string): T => root.querySelector<T>(`#${id}`)!;
  const toolOf = (button: HTMLButtonElement): IndoorTool => {
    const { thing, floor, paint } = button.dataset;
    if (thing) return { kind: 'thing', type: thing as ThingType };
    if (floor) return { kind: 'floor', floor: floor as FloorType };
    return paint ? { kind: 'paint', paint: paint as PaintType } : { kind: 'wall' };
  };
  // Choosing again what is already in the hand only goes back to it.
  const pick = (button: HTMLButtonElement, choose: () => void): void => { panels.close(); if (button.getAttribute('aria-pressed') !== 'true') choose(); };
  const yard = createCatalogue(root, 'build', 'Construir', YARD, panels, (button) => pick(button, () => actions.choose(button.dataset.type as PieceType)), (button) => button.dataset.type!);
  const rooms = createCatalogue(root, 'rooms', 'Mobiliar', ROOMS, panels, (button) => pick(button, () => actions.chooseIndoors(toolOf(button))));
  /** Opened since the player last looked at the tray, the latest batch first. */
  let fresh: readonly PieceType[] = [];
  let batch: readonly PieceType[] = [];
  let until = 0;
  let locks = '';
  const showCount = (): void => { get('fresh-count').hidden = inside || !fresh.length; get('fresh-count').textContent = String(fresh.length); };
  const dropBatch = (): void => { batch = []; until = 0; get('opened').hidden = true; };
  /** It waits for free hands, stays a few seconds and goes away by itself. */
  const showBatch = (): void => {
    const free = batch.length > 0 && !holding && !inside && panels.now === null;
    if (free && !until) {
      until = performance.now() + 9000;
      get('opened').querySelector('b')!.textContent = namesOf(batch);
      get('opened').querySelector('.ims')!.replaceChildren(...batch.slice(0, 3).flatMap((type) => copyOf(pictures.get(type)) ?? []));
    }
    if (until && performance.now() > until) dropBatch();
    get('opened').hidden = !free || !until;
  };
  const openTray = (): void => panels.toggle(inside ? 'rooms' : 'build');
  const on = (id: string, act: () => void): void => {
    get(id).addEventListener('click', (e) => {
      act();
      (e.currentTarget as HTMLElement).blur(); // Keys go back to the game.
    });
  };
  on('main', openTray);
  on('opened', () => { const [first] = batch; dropBatch(); panels.open('build'); if (first) yard.reveal(first); });
  on('measure', actions.measure);
  on('to-films', () => { panels.close(); actions.watch(); });
  on('hold-change', openTray);
  on('hold-turn', () => actions.turnHeld(1));
  on('drop', actions.dropHeld);
  on('to-opening', () => { panels.close(); actions.open(); });
  on('menu-save', () => { panels.close(); opening.openSaves('save'); });
  on('menu-load', () => { panels.close(); opening.openSaves('load'); });
  on('enter', actions.enter);
  on('leave', actions.leave);
  on('turn-thing', actions.turnThing);
  on('remove-thing', actions.removeThing);
  for (const part of ['wall', 'trim'] as const) {
    for (const button of root.querySelectorAll<HTMLButtonElement>(`[data-${part}]`)) button.addEventListener('click', () => { actions.paint(part, button.dataset[part] as PaintType); button.blur(); });
  }
  for (const button of root.querySelectorAll<HTMLButtonElement>('[data-roof]')) button.addEventListener('click', () => { actions.cover(button.dataset.roof as 'tile' | 'straw'); button.blur(); });
  on('lift', actions.lift);
  on('turn-left', () => actions.turn(1));
  on('turn-right', () => actions.turn(-1));
  on('next-wall', () => actions.turn(1));
  for (const button of root.querySelectorAll<HTMLButtonElement>('[data-key]')) {
    const hold = (down: boolean): void => actions.view(button.dataset.key!, down);
    button.addEventListener('pointerdown', () => hold(true));
    for (const name of ['pointerup', 'pointerleave', 'pointercancel']) button.addEventListener(name, () => { hold(false); button.blur(); });
  }
  on('another', actions.another);
  on('remove', actions.remove);
  on('undo', actions.undo);
  on('redo', actions.redo);
  on('loose', () => { const loose = get('loose').getAttribute('aria-pressed') === 'true'; toggleLoose(loose); actions.setLoose(loose); });
  for (const button of root.querySelectorAll<HTMLButtonElement>('[data-look]')) button.addEventListener('click', () => { panels.close(); actions.look(button.dataset.look as 'yard' | 'largo' | 'clearings'); button.blur(); });
  const options = (id: string, act: (value: string) => void): void => { for (const button of root.querySelectorAll<HTMLButtonElement>(`[data-${id}]`)) button.addEventListener('click', () => { button.blur(); if (button.getAttribute('aria-pressed') !== 'true') act(button.dataset[id]!); }); };
  const press = (id: string, value: string): void => { for (const button of root.querySelectorAll<HTMLElement>(`[data-${id}]`)) button.setAttribute('aria-pressed', String(button.dataset[id] === value)); };
  options('sound', (volume) => actions.setSound(volume as Volume));
  options('music', (volume) => actions.setMusic(volume as Volume));
  options('miniature', actions.toggleMiniature);
  options('quality', (quality) => actions.setQuality(quality as Quality));
  let over: Element | null = null;
  root.addEventListener('pointerover', (e) => {
    const button = (e.target as Element).closest('button:not(:disabled)');
    if (button && button !== over) actions.touch();
    over = button;
  });
  options('help', (page) => showHelp(page));
  const showHelp = (page: string): void => { press('help', page); for (const part of root.querySelectorAll<HTMLElement>('[data-page]')) part.hidden = part.dataset.page !== page; };
  showHelp('mouse');
  const menu = get('menu');
  const thingMenu = get('thing-menu');
  let chosen = false;
  let inside = false;
  let lastChosen = '';
  /** How far right the bar of the chosen piece may go, measured when another panel opens. */
  let room = Infinity;
  let beside: string | null | undefined;
  const roomBeside = (bar: HTMLElement): number => {
    const panel = [...root.querySelectorAll<HTMLElement>('[data-panel]')].find((p) => p.dataset.panel === panels.now && !p.hidden);
    const edge = panel?.getBoundingClientRect();
    return edge && edge.left > window.innerWidth / 2 ? edge.left - bar.offsetWidth / 2 - 12 : Infinity;
  };
  const toggleLoose = (loose: boolean): void => { get('loose').setAttribute('aria-pressed', String(!loose)); get('loose').textContent = loose ? 'Ímã solto' : 'Ímã ligado'; };
  const showGesture = gestureIn(root);
  let offered = '';
  let holding = false;
  /** The bar of what is in the hand, and the variations of what is chosen on the ground. */
  const showHold = (styles: HandsView['styles'], held: { picture: string; name: string } | null, turns: boolean): void => {
    holding = held !== null;
    const now = JSON.stringify([styles, held, turns, inside, pictures.size]);
    if (now === offered) return;
    offered = now;
    get('hold').hidden = !held;
    get('note-styles').hidden = !holding || !styles;
    const origin = held ? originOf(held.picture) : '';
    get('note-origin').hidden = !origin;
    get('note-origin').textContent = origin;
    get('main').hidden = holding;
    get('hold-turn').hidden = !turns;
    get('loose').hidden = !turns || inside;
    for (const id of ['styles', 'own-styles', 'thing-styles']) {
      const mine = id === 'styles' ? holding : !holding && inside === (id === 'thing-styles');
      get(id).replaceChildren(...(mine ? styles?.names ?? [] : []).map((name, i) => {
        const button = Object.assign(document.createElement('button'), { className: 'choice', textContent: name });
        button.setAttribute('aria-pressed', String(i === styles!.now));
        button.addEventListener('click', () => actions.restyle(i));
        return button;
      }));
    }
    if (!held) return;
    get('hold-name').textContent = held.name;
    const picture = copyOf(pictures.get(held.picture));
    get('hold-picture').hidden = !picture;
    get('hold-picture').replaceChildren(...(picture ? [picture] : []));
  };
  /** The bar already says the name of the piece. */
  const withoutName = (hint: string): string => { const name = `${get('hold-name').textContent}: `; return hint.startsWith(name) ? hint[name.length]!.toUpperCase() + hint.slice(name.length + 1) : hint; };
  const say = (hint: string, wrong: boolean): void => {
    for (const [id, text] of [['hint', holding ? '' : hint], ['hold-hint', holding ? withoutName(hint) : '']] as const) {
      const line = get(id);
      if (line.textContent !== text) line.textContent = text;
      line.classList.toggle('wrong', wrong);
    }
  };
  // The button of the panel in the middle belongs to both trays.
  panels.onChange = (now) => {
    const tray = now === 'build' || now === 'rooms';
    root.classList.toggle('tray', tray);
    root.classList.toggle('bargain', now === 'trade');
    get('main').setAttribute('aria-expanded', String(tray));
    root.dataset.open = now ?? '';
    // Once seen, what is new is no longer new; the marks stay while the tray is open.
    if (now === 'build') { fresh = []; showCount(); dropBatch(); } else if (!fresh.length) yard.mark(new Set());
  };
  return {
    get busy() { return panels.now !== null; },
    calendar,
    family,
    quilt,
    signs,
    opening,
    setHolding: (busy) => { root.classList.toggle('holding', busy); showBatch(); },
    show(state) {
      press('sound', state.sound);
      press('music', state.music);
      press('miniature', state.miniature ? 'on' : 'off');
      press('quality', state.quality);
    },
    showClearings(open) {
      get('look-clearings').hidden = !open.length;
      get('look-clearings').textContent = open.length > 1 ? 'Ver as clareiras' : 'Ver a clareira';
      calendar.showClearings(open);
    },
    showHands({ tool, holding: type, selected, styles, held, turns, draws, hint, wrong }) {
      if (inside) return;
      showGesture(draws);
      showHold(styles, held && type ? { picture: type, name: NAMES[type] } : null, turns);
      for (const button of yard.buttons) button.setAttribute('aria-pressed', String(button.dataset.type === tool));
      chosen = selected !== null;
      if (selected) {
        get('menu-name').textContent = NAMES[selected.type];
        get('turn-left').hidden = get('turn-right').hidden = selected.attached;
        get('next-wall').hidden = !selected.attached;
        get('remove').hidden = selected.permanent;
        get('another').hidden = !selected.repeats;
        get('to-plant').hidden = selected.type !== 'field' && selected.type !== 'garden';
        get('to-plant').dataset.opens = selected.type === 'garden' ? 'beds' : 'plan';
        get('enter').hidden = get('paint').hidden = !selected.home;
      }
      if ((selected?.id ?? '') !== lastChosen) {
        lastChosen = selected?.id ?? '';
        panels.close('paint');
        calendar.showField(selected?.type === 'field' ? selected.id : null);
        calendar.showGarden(selected?.type === 'garden' ? selected.id : null);
        if (selected?.type === 'store') calendar.showStore();
        if (selected?.type === 'church' || selected?.type === 'village-chapel') calendar.showChurch();
      }
      say(hint, wrong);
    },
    showIndoors({ tool, selected, styles, held, turns, hint, wrong }) {
      if (!inside) return;
      const value = tool && (tool.kind === 'thing' ? tool.type : tool.kind === 'floor' ? tool.floor : tool.kind === 'paint' ? tool.paint : 'wall');
      const name = tool && (tool.kind === 'thing' ? THING_NAMES[tool.type] : tool.kind === 'floor' ? FLOOR_NAMES[tool.floor] : tool.kind === 'paint' ? PAINT_NAMES[tool.paint] : 'Nova parede');
      showHold(styles, held && value && name ? { picture: value, name } : null, turns);
      const now = JSON.stringify(tool);
      for (const button of rooms.buttons) button.setAttribute('aria-pressed', String(JSON.stringify(toolOf(button)) === now));
      chosen = selected !== null;
      if (selected) {
        get('thing-name').textContent = selected.name;
        get('turn-thing').hidden = !selected.turns;
      }
      say(hint, wrong);
    },
    setInside(value) {
      inside = value;
      panels.close();
      lastChosen = '';
      chosen = false;
      get('main-name').textContent = value ? 'Mobiliar' : 'Construir';
      root.classList.toggle('inside', value);
      showCount();
    },
    showPaints({ wall, trim, roof }) {
      press('wall', wall);
      press('trim', trim);
      press('roof', roof ?? 'tile');
      get('wall-name').textContent = PAINT_NAMES[wall];
      get('trim-name').textContent = PAINT_NAMES[trim];
    },
    showHistory(canUndo, canRedo) {
      get<HTMLButtonElement>('undo').disabled = !canUndo;
      get<HTMLButtonElement>('redo').disabled = !canRedo;
    },
    setPictures(all) {
      pictures = all;
      family.setPictures(all);
      signs.setPictures(all);
      yard.setPictures(all);
      rooms.setPictures(all);
    },
    moveMenu(at) {
      const [shown, other] = inside ? [thingMenu, menu] : [menu, thingMenu];
      other.hidden = true;
      shown.hidden = !at || !chosen || OVER.includes(panels.now ?? '');
      if (at && !shown.hidden && panels.now !== beside) { beside = panels.now; room = roomBeside(shown); }
      if (at) shown.style.transform = `translate(${Math.round(Math.min(at.x, room))}px, ${Math.round(at.y)}px) translate(-50%, -100%)`;
    },
    setSpeed: (fps) => { get('speed').textContent = `${Math.round(fps)} quadros/s`; },
    setNote: (text) => { get('note').textContent = text; },
    showUnlocks(year, farm) {
      const now = `${year.unlocked.length} ${farm.pieces.length} ${year.families.filter((f) => f.house).length} ${year.months} ${year.days}`;
      if (now === locks) return;
      locks = now;
      yard.close(closedNow(year, farm));
    },
    tellUnlocked(types) {
      if (!types) { fresh = []; locks = ''; dropBatch(); } else {
        fresh = [...types, ...fresh];
        // What opens while the last notice waits, or is still up, joins it.
        batch = [...types, ...batch];
        until = 0;
      }
      yard.mark(new Set(fresh));
      showCount();
    },
    showElsewhere() {
      const box = Object.assign(document.createElement('section'), { className: 'pop elsewhere', innerHTML: '<div class="in"><h2>O Paiol abriu em outra janela</h2><p>O jogo parou aqui para não apagar o que você faz lá.</p><button class="pi">Jogar aqui</button></div>' });
      box.querySelector('button')!.addEventListener('click', () => location.reload());
      root.classList.remove('hidden');
      root.append(box);
    },
    toggle: () => root.classList.toggle('hidden'),
  };
}
