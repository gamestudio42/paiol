import { SLOTS } from '../build/session';
import type { SavedGame, Slot } from '../build/session';
import { dateName } from './calendar';

export interface SavesActions {
  saves(): readonly SavedGame[];
  save(slot: Slot): boolean;
  load(slot: Slot): void;
  erase(slot: Slot): void;
}

const WHEN = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
const capital = (text: string): string => text[0]!.toUpperCase() + text.slice(1);

/** The games that are kept, to save over or to open. Nothing has to be typed. */
export function createSaves(root: HTMLElement, actions: SavesActions): { open(what: 'save' | 'load'): void } {
  root.insertAdjacentHTML('beforeend', `<section class="pop elsewhere saves" id="saves" role="dialog" aria-labelledby="saves-title" hidden><div class="in"><header><h2 id="saves-title"></h2><button class="cx" id="saves-close" aria-label="Fechar"></button></header><div id="saves-list"></div><p class="soft" id="saves-note" role="status"></p></div></section>`);
  const get = (id: string): HTMLElement => root.querySelector<HTMLElement>(`#${id}`)!;
  const [box, list, note] = [get('saves'), get('saves-list'), get('saves-note')];
  let what: 'save' | 'load' = 'save';
  /** The button that asks once more before it throws a save away. */
  let sure = '';

  const button = (words: string, look: string, act: () => void): HTMLButtonElement => {
    const made = document.createElement('button');
    made.className = `pi ${look}`;
    made.textContent = words;
    made.addEventListener('click', act);
    return made;
  };
  const ask = (key: string, words: string, act: () => void) => (): void => {
    if (sure === key) { sure = ''; act(); } else { sure = key; note.textContent = words; draw(); }
  };

  function row(slot: Slot, game: SavedGame | undefined): HTMLElement {
    const line = document.createElement('div');
    line.className = 'li';
    const text = document.createElement('span');
    const name = document.createElement('strong');
    name.textContent = game ? capital(dateName(game.year.months)) : 'Lugar vazio';
    const about = document.createElement('small');
    about.textContent = game ? [slot === 'last' ? 'O jogo de antes, guardado sozinho' : '', `${game.pieces} peças`, game.at ? `salvo em ${WHEN.format(game.at)}` : ''].filter(Boolean).join(' · ') : '';
    text.append(name, about);
    const acts = document.createElement('span');
    acts.className = 'acts';
    if (what === 'save') {
      const save = (): void => { note.textContent = actions.save(slot) ? 'Jogo salvo' : 'Não coube. Apague um jogo salvo em Carregar e tente de novo'; draw(); };
      const key = `over-${slot}`;
      acts.append(game ? button(sure === key ? 'Trocar mesmo' : 'Salvar por cima', sure === key ? '' : 'lt', ask(key, 'O jogo que estava salvo aqui vai ser trocado pelo de agora', save)) : button('Salvar aqui', '', save));
    } else if (game) {
      const key = `erase-${slot}`;
      const erase = (): void => { actions.erase(slot); note.textContent = 'Jogo apagado'; draw(); };
      acts.append(button('Abrir', '', () => { box.hidden = true; actions.load(slot); }), button(sure === key ? 'Apagar mesmo' : 'Apagar', 'lt', ask(key, 'Um jogo apagado não volta', erase)));
    }
    line.append(text, acts);
    return line;
  }

  function draw(): void {
    const games = actions.saves();
    const find = (slot: Slot): SavedGame | undefined => games.find((g) => g.slot === slot);
    const slots: readonly Slot[] = what === 'save' ? SLOTS : [...SLOTS, 'last' as const].filter(find);
    list.replaceChildren(...slots.map((slot) => row(slot, find(slot))));
    if (!slots.length) list.textContent = 'Ainda não há jogo salvo.';
  }

  get('saves-close').addEventListener('click', () => { box.hidden = true; });
  return {
    open(next) {
      what = next;
      sure = '';
      note.textContent = what === 'save' ? 'O jogo também se guarda sozinho. Salve para ter uma cópia deste momento' : 'O jogo de agora fica guardado sozinho quando você abre outro';
      get('saves-title').textContent = what === 'save' ? 'Salvar jogo' : 'Carregar jogo';
      draw();
      box.hidden = false;
      get('saves-close').focus();
    },
  };
}
