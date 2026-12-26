import type { InstallView } from '../core/install';
import { createSaves } from './saves';
import type { SavesActions } from './saves';
import logo from './cloth/logo.webp';

/** Under the name of the game. Not settled yet: it changes here alone. */
const SUBTITLE = 'Sua vila na roça';

/** The game is a gift. */
const DEDICATION = 'Para a Kamila, artista acima de tudo. Com amor, Clovis. <span>Natal de 2026</span>';

export interface OpeningActions extends SavesActions {
  goOn(): void;
  startOver(): void;
  install(): void;
}
export interface Opening { show(game: { date: string; started: boolean; /** The one from before could not be opened. */ outgrown: boolean } | null): void; openSaves(what: 'save' | 'load'): void; showInstall(view: InstallView): void; /** In writing only when the film did not say it. */ showGift(on: boolean): void }

/** The first screen. Time waits while it is up. */
export function createOpening(root: HTMLElement, actions: OpeningActions): Opening {
  root.insertAdjacentHTML('beforeend', `<section id="opening" aria-label="Abertura" hidden>
    <h1><img src="${logo}" alt="Paiol"></h1><p class="ribbon">${SUBTITLE}</p>
    <p class="outgrown" id="outgrown" hidden><b>O terreno mudou: agora passa um rio.</b> Os jogos de antes não abrem mais, e a vila começa de novo.</p>
    <div class="newer" id="newer" role="status" hidden><span><b>Chegou uma versão nova!</b> Ela abre num instante.</span><button class="pi big" id="newer-go">Usar a versão nova</button></div>
    <div class="p9"><button class="pi big" id="go-on"></button><button class="pi lt" id="over">Novo jogo</button><button class="pi lt" id="to-save">Salvar</button><button class="pi lt" id="to-load">Carregar</button><button class="pi lt" data-opens="image">Ajustes</button><button class="pi lt" id="install" hidden></button><p class="soft" id="offline" role="status"></p></div>
    <section class="pop elsewhere" id="sure" role="alertdialog" aria-labelledby="sure-title" hidden><div class="in"><h2 id="sure-title">Começar um jogo novo?</h2><p>O jogo de agora fica guardado sozinho em <b>Carregar</b>. Só o último fica ali, então salve os que quiser manter.</p><button class="pi" id="sure-yes">Novo jogo</button> <button class="pi lt" id="sure-no">Voltar</button></div></section>
    <p class="gift" id="gift">${DEDICATION}</p>
  </section><button class="hd newer-pill" id="newer-pill" title="O jogo fecha e abre de novo" hidden><i class="bo"></i>Usar a versão nova</button>
  <section class="pop elsewhere newer-card" id="newer-card" role="alertdialog" aria-labelledby="newer-title" aria-describedby="newer-text" hidden><div class="in"><h2 id="newer-title">Chegou uma versão nova!</h2><p id="newer-text">O jogo fecha e abre de novo sozinho.</p><button class="pi big" id="newer-now">Usar a versão nova</button> <button class="pi big lt" id="newer-later">Depois</button></div></section>`);
  const get = (id: string): HTMLElement => root.querySelector<HTMLElement>(`#${id}`)!;
  const saves = createSaves(root, actions);
  let started = false;
  const on = (id: string, act: () => void): void => get(id).addEventListener('click', () => { get(id).blur(); act(); });
  on('go-on', actions.goOn);
  on('over', () => { if (!started) actions.goOn(); else { get('sure').hidden = false; get('sure-no').focus(); } });
  on('to-save', () => saves.open('save'));
  on('to-load', () => saves.open('load'));
  on('sure-no', () => { get('sure').hidden = true; });
  on('sure-yes', () => { get('sure').hidden = true; actions.startOver(); });
  on('install', actions.install);
  on('newer-go', actions.install);
  on('newer-pill', actions.install);
  on('newer-now', actions.install);
  on('newer-later', () => { get('newer-card').hidden = true; });
  let told = false;
  return {
    openSaves: saves.open,
    showGift: (on) => { get('gift').hidden = !on; },
    showInstall({ offer, newer, note }) {
      get('newer').hidden = get('newer-pill').hidden = !newer;
      // Once, wherever the player is. After that the notices above stay.
      if (newer && !told) { told = true; get('newer-card').hidden = false; }
      get('go-on').classList.toggle('lt', newer);
      get('install').hidden = !offer;
      get('install').textContent = offer;
      get('offline').textContent = note;
    },
    show(game) {
      get('opening').hidden = !game;
      get('sure').hidden = true;
      get('saves').hidden = true;
      root.classList.toggle('opened', !game);
      if (!game) return;
      ({ started } = game);
      // With nothing done yet there is nothing to go on with, and the new game is the big button.
      get('go-on').hidden = get('to-save').hidden = !started;
      get('outgrown').hidden = started || !game.outgrown;
      get('go-on').textContent = `Continuar em ${game.date}`;
      get('over').classList.toggle('big', !started);
      get('over').classList.toggle('lt', started);
    },
  };
}
