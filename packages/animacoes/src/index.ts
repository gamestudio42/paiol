/** The sewn films. The first three are the way into the game, in this order; the others play once each, the first time the folia or the trader comes. */
export const FILMS = { studio: 'estudio.mp4', dedication: 'dedicatoria.mp4', paiol: 'paiol.mp4', folia: 'folia.mp4', trader: 'tropeiro.mp4' } as const;
export type Film = keyof typeof FILMS;
export const WAY_IN: readonly Film[] = ['studio', 'dedication', 'paiol'];

export interface PlayOptions {
  /** Addresses of the films, played one after the other. */
  urls: readonly string[];
  /** Said to those who cannot see the film. */
  label: string;
  sound: boolean;
  /** What to do when the browser only gives sound after a click: play in silence, or wait for the click with a button in the middle. */
  ifSilenced?: 'mute' | 'wait';
  /** The words of that button. */
  startLabel?: string;
  /** 'Pular' leaves all the films at once, and not one by one. */
  skipAll?: boolean;
}
export interface Playing {
  /** Always comes, and never as an error: 'failed' means that no film could be shown. */
  done: Promise<'ended' | 'skipped' | 'failed'>;
  /** Closes everything at once, for example when the player leaves. */
  close(): void;
}

const STYLE = `.film{position:fixed;inset:0;z-index:60;background:#2a0618;overflow:hidden;pointer-events:auto;transition:opacity .5s}
.film.out{opacity:0;pointer-events:none}
.film video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0}
.film video.on{opacity:1}
.film .skip{position:absolute;right:28px;bottom:28px}
.film .start{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%)}
@media (max-aspect-ratio:4/3){.film video{object-fit:contain}}`;
/** A film that shows nothing new for this long is given up. */
const PATIENCE = 8000;
const KEYS = ['keydown', 'keyup', 'keypress'] as const;

/** Lays the films over the whole window. The game behind gets neither mouse nor keys until they are over. */
export function playFilms({ urls, label, sound, ifSilenced = 'mute', startLabel = 'Começar', skipAll = false }: PlayOptions): Playing {
  if (!document.getElementById('film-style')) document.head.insertAdjacentHTML('beforeend', `<style id="film-style">${STYLE}</style>`);
  const box = document.createElement('section');
  box.className = 'film';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-label', label);
  const button = (kind: string, words: string): HTMLButtonElement => {
    const made = document.createElement('button');
    made.type = 'button';
    made.className = kind;
    made.textContent = words;
    return made;
  };
  const skip = button('pi skip', 'Pular');
  const start = button('pi big start', startLabel);
  start.style.display = 'none';
  box.append(skip, start);
  const make = (url: string | undefined): HTMLVideoElement | null => {
    if (!url) return null;
    const video = document.createElement('video');
    video.playsInline = true;
    video.preload = 'auto';
    video.disablePictureInPicture = true;
    video.src = url;
    box.insertBefore(video, skip); // The buttons stay on top.
    return video;
  };

  let finish: (how: 'ended' | 'skipped' | 'failed') => void = () => undefined;
  const done = new Promise<'ended' | 'skipped' | 'failed'>((resolve) => { finish = resolve; });
  let over = false;
  let at = -1;
  let now: HTMLVideoElement | null = null;
  let next: HTMLVideoElement | null = null;
  let shown = 0;
  let muted = !sound;
  let waiting = false;
  let lastTime = -1;
  let lastMove = performance.now();

  const drop = (video: HTMLVideoElement | null): void => {
    if (!video) return;
    video.pause();
    video.removeAttribute('src');
    video.load();
    video.remove();
  };
  const watch = window.setInterval(() => {
    if (!now || waiting || document.hidden) { lastMove = performance.now(); return; }
    if (now.currentTime !== lastTime) { lastTime = now.currentTime; lastMove = performance.now(); return; }
    if (performance.now() - lastMove > PATIENCE) forward();
  }, 500);
  const hold = (event: Event): void => {
    // Tab, Enter and the space bar still work the button; nothing goes on to the game.
    event.stopImmediatePropagation();
    if (event.type === 'keydown' && (event as KeyboardEvent).key === 'Escape') { event.preventDefault(); leave(); }
  };
  for (const key of KEYS) window.addEventListener(key, hold, true);
  for (const kind of ['pointerdown', 'pointermove', 'pointerup', 'wheel', 'contextmenu', 'click', 'dblclick']) box.addEventListener(kind, (event) => { event.stopPropagation(); if (kind === 'contextmenu') event.preventDefault(); });

  function close(how: 'ended' | 'skipped' | 'failed'): void {
    if (over) return;
    over = true;
    window.clearInterval(watch);
    for (const key of KEYS) window.removeEventListener(key, hold, true);
    now?.pause();
    box.classList.add('out');
    window.setTimeout(() => { drop(now); drop(next); box.remove(); }, 550);
    finish(how);
  }
  function leave(): void { if (skipAll) close('skipped'); else forward(true); }
  function forward(byHand = false): void {
    if (over) return;
    const last = at >= urls.length - 1;
    if (last) { close(byHand ? 'skipped' : shown ? 'ended' : 'failed'); return; }
    at += 1;
    const old = now;
    const video = (now = next ?? make(urls[at]));
    next = null;
    waiting = false;
    start.style.display = 'none';
    lastTime = -1;
    lastMove = performance.now();
    if (!video) { forward(); return; }
    video.muted = muted;
    video.onended = () => { if (now === video) forward(); };
    video.onerror = () => { if (now === video) forward(); };
    // The old one stays under it until there is a picture to show.
    video.onplaying = () => { if (now !== video) return; if (!video.classList.contains('on')) shown += 1; video.classList.add('on'); drop(old); next ??= make(urls[at + 1]); };
    if (video.error) { forward(); return; }
    play(video);
  }
  function play(video: HTMLVideoElement): void {
    video.play().catch((error: unknown) => {
      if (over || now !== video) return;
      if (!(error instanceof DOMException) || error.name !== 'NotAllowedError') { if (video.error) forward(); return; }
      if (ifSilenced === 'wait' && !waiting && !video.muted) {
        waiting = true;
        start.style.display = '';
        video.classList.add('on');
        return;
      }
      if (video.muted) { forward(); return; }
      muted = video.muted = true;
      play(video);
    });
  }
  skip.addEventListener('click', leave);
  start.addEventListener('click', () => { if (!now) return; waiting = false; start.style.display = 'none'; lastMove = performance.now(); play(now); });
  document.body.append(box);
  forward();
  return { done, close: () => close('skipped') };
}
