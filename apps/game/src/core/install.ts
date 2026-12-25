/** Chrome and Edge offer to install through this event, which TypeScript does not know. */
interface InstallOffer extends Event {
  prompt(): Promise<void>;
  readonly userChoice: Promise<unknown>;
}

/** What the first screen may show. `offer` is the words of the button, or null when there is nothing to do. */
export interface InstallView {
  offer: string | null;
  /** A new version is ready, and one click changes to it. */
  newer: boolean;
  note: string;
}

const HOUR = 3_600_000;
/** Only the published page has a manifest. In development and in the single file, none of this shows. */
const published = !!document.querySelector('link[rel="manifest"]') && window.self === window.top && window.isSecureContext;
const installed = matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches;

// The browser makes its offer once, soon after the page opens, and the game is put together later, behind the film.
// So this file is loaded first: it keeps the offer and starts keeping the game for playing without internet.
let offer: InstallOffer | null = null;
let onOffer = (): void => {};
if (published) window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); offer = e as InstallOffer; onOffer(); });
const firstWorker = navigator.serviceWorker?.controller ?? null;
const registering = published ? navigator.serviceWorker?.register('sw.js', { updateViaCache: 'none' }) : undefined;
registering?.catch(() => {}); // Said on the first screen, below.

/** Installing from the browser, playing without internet and moving to a new version. Returns what the button does. */
export function createInstall(show: (view: InstallView) => void): () => void {
  if (!published) return () => {};
  let done = installed;
  let newer = !!firstWorker && navigator.serviceWorker.controller !== firstWorker;
  let note = '';
  const tell = (): void => show({ offer: !newer && offer && !done ? 'Instalar no computador' : null, newer, note });

  onOffer = tell;
  window.addEventListener('appinstalled', () => { done = true; offer = null; tell(); });
  if (installed) navigator.storage?.persist?.().catch(() => {}); // Asks the browser never to clear the place.

  const worker = navigator.serviceWorker;
  if (worker) {
    let had = !!worker.controller;
    worker.addEventListener('controllerchange', () => { newer = had; had = true; note = ''; tell(); });
    note = had ? '' : 'Guardando o jogo para abrir sem internet…';
    worker.ready.then(() => { if (note) { note = 'Pronto para jogar sem internet'; tell(); } });
    registering?.then((registration) => {
      registration.installing?.addEventListener('statechange', (e) => {
        if ((e.target as ServiceWorker).state !== 'redundant' || worker.controller) return;
        note = 'Ainda não dá para jogar sem internet. Abra de novo com internet';
        tell();
      });
      const coming = (): void => {
        const { installing } = registration;
        if (!installing || !worker.controller || newer) return;
        note = 'Uma versão nova está chegando…';
        tell();
        installing.addEventListener('statechange', () => { if (installing.state === 'redundant') { note = ''; tell(); } });
      };
      coming();
      registration.addEventListener('updatefound', coming);
      const look = (): void => { if (!document.hidden) registration.update().catch(() => {}); };
      window.setInterval(look, HOUR);
      document.addEventListener('visibilitychange', look); // Back to a game left open.
    }).catch(() => { note = ''; tell(); });
  }
  tell();

  return () => {
    if (newer) { location.reload(); return; } // The place is saved when the page leaves.
    const now = offer;
    offer = null; // Each offer works once.
    now?.prompt().catch(() => {});
    now?.userChoice.finally(tell);
  };
}
