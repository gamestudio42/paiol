import type { Site } from '../build/session';
import type { InstallView } from '../core/install';
import logo from './cloth/logo.webp';

/** Under the name of the game. Not settled yet: it changes here alone. */
const SUBTITLE = 'Sua vila na roça';

/** The game is a gift. */
const DEDICATION = 'Para a Kamila, artista acima de tudo. Com amor, Clovis. <span>Natal de 2026</span>';

export interface OpeningActions {
  goOn(): void;
  goTo(site: Site): void;
  startOver(): void;
  bringBack(): void;
  install(): void;
}
export interface Opening { show(where: { site: Site; date: string; untouched: boolean; spare: boolean } | null): void; showInstall(view: InstallView): void; /** In writing only when the film did not say it. */ showGift(on: boolean): void }

/** The first screen. Time waits while it is up. */
export function createOpening(root: HTMLElement, actions: OpeningActions): Opening {
  root.insertAdjacentHTML('beforeend', `<section id="opening" aria-label="Abertura" hidden>
    <h1><img src="${logo}" alt="Paiol"></h1><p class="ribbon">${SUBTITLE}</p>
    <div class="newer" id="newer" role="status" hidden><span><b>Chegou uma versão nova!</b> Seu terreno continua como está.</span><button class="pi big" id="newer-go">Usar a versão nova</button></div>
    <div class="p9"><button class="pi big" id="go-on"></button><button class="pi lt" id="other-site"></button><button class="pi lt" id="over"></button><button class="pi lt" id="spare" hidden>Voltar ao anterior</button><button class="pi lt" data-opens="image">Ajustes</button><button class="pi lt" id="install" hidden></button><p class="soft" id="offline" role="status"></p></div>
    <section class="pop elsewhere" id="sure" role="alertdialog" aria-labelledby="sure-title" hidden><div class="in"><h2 id="sure-title"></h2><p id="sure-text"></p><button class="pi" id="sure-no">Voltar</button> <button class="pi lt" id="sure-yes"></button></div></section>
    <p class="gift" id="gift">${DEDICATION}</p>
  </section><button class="hd newer-pill" id="newer-pill" title="O terreno fica guardado como está" hidden><i class="bo"></i>Versão nova: clique para usar</button>`);
  const get = (id: string): HTMLElement => root.querySelector<HTMLElement>(`#${id}`)!;
  let other: Site = 'corner';
  const on = (id: string, act: () => void): void => get(id).addEventListener('click', () => { get(id).blur(); act(); });
  on('go-on', actions.goOn);
  on('other-site', () => actions.goTo(other));
  on('over', () => { get('sure').hidden = false; get('sure-no').focus(); });
  on('sure-no', () => { get('sure').hidden = true; });
  on('sure-yes', () => { get('sure').hidden = true; actions.startOver(); });
  on('spare', actions.bringBack);
  on('install', actions.install);
  on('newer-go', actions.install);
  on('newer-pill', actions.install);
  return {
    showGift: (on) => { get('gift').hidden = !on; },
    showInstall({ offer, newer, note }) {
      get('newer').hidden = get('newer-pill').hidden = !newer;
      get('go-on').classList.toggle('lt', newer);
      get('install').hidden = !offer;
      get('install').textContent = offer;
      get('offline').textContent = note;
    },
    show(where) {
      get('opening').hidden = !where;
      get('sure').hidden = true;
      root.classList.toggle('opened', !where);
      if (!where) return;
      const { site, date, untouched, spare } = where;
      other = site === 'mine' ? 'corner' : 'mine';
      get('go-on').textContent = untouched ? 'Começar' : `Continuar em ${date}`;
      get('other-site').textContent = other === 'corner' ? 'Cantinho pronto' : 'Meu terreno';
      get('over').textContent = site === 'mine' ? 'Começar do zero' : 'Deixar como veio';
      get('over').hidden = untouched;
      get('sure-title').textContent = site === 'mine' ? 'Começar do zero?' : 'Deixar como veio?';
      get('sure-yes').textContent = get('over').textContent;
      get('sure-text').textContent = spare
        ? 'O terreno de agora fica guardado. O que já estava guardado antes dele se perde.'
        : 'O terreno de agora fica guardado, e dá para voltar a ele aqui.';
      get('spare').hidden = !spare;
    },
  };
}
