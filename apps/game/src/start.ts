import './ui/hud.css';
import './core/install';
import { read } from './core/keep';
import { first, playWayIn } from './films';

/** The film opens the window at once, and the place is put together behind it. */
const still = import.meta.env.DEV && new URLSearchParams(location.search).has('still');
if (!still) {
  first.opening = playWayIn((read('paiol.settings.1') as { sound?: string } | null)?.sound !== 'off');
  // The heavy work waits for the film to be running, so that its button answers at once. A film that is slow to come does not hold the game.
  const asking = (): boolean => { const start = document.querySelector<HTMLElement>('.film .start'); return !!start && start.style.display !== 'none'; };
  const running = (): boolean => [...document.querySelectorAll<HTMLVideoElement>('.film video.on')].some((video) => !video.paused && video.currentTime > 0);
  let patience = 2500;
  while (document.querySelector('.film:not(.out)') && !running() && patience > 0) {
    await new Promise((resolve) => setTimeout(resolve, 30));
    if (!asking()) patience -= 30;
  }
  await new Promise((resolve) => setTimeout(resolve, 120));
}
await import('./main');
