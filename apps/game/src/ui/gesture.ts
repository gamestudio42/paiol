/** How to draw on the ground, shown by a little hand that does it over and over until the player tries. */
export const GESTURE = `<div class="hd note gesture" id="gesture" hidden><svg viewBox="0 0 200 112" width="200" height="112" aria-hidden="true">
  <rect width="200" height="112" rx="12" fill="#cfe0b4"/><path d="M14 20l3-7 3 7M176 96l3-7 3 7M26 92l3-7 3 7M168 18l3-7 3 7" fill="none" stroke="#9fbe7c" stroke-width="2" stroke-linecap="round"/>
  <g class="plot"><rect class="grows" x="40" y="24" width="116" height="62" rx="2" fill="#8a4f30" stroke="#fffcf8" stroke-width="3" stroke-dasharray="7 5" vector-effect="non-scaling-stroke"/>
    <g class="planted" fill="#6fa83f"><rect x="50" y="33" width="96" height="8" rx="4"/><rect x="50" y="51" width="96" height="8" rx="4"/><rect x="50" y="69" width="96" height="8" rx="4"/></g></g>
  <path class="fence" d="M40 84V28H156" pathLength="100" fill="none" stroke="#7a4a2a" stroke-width="6" stroke-linejoin="round"/>
  <g class="hand"><circle class="press" r="11" fill="none" stroke="#c8186a" stroke-width="3"/><path d="M0 0v21l5.500-4.500 3.600 8.300 4.200-1.800-3.600-8.200h7z" fill="#fffcf8" stroke="#3a0c1c" stroke-width="2" stroke-linejoin="round"/></g></svg>
  <span class="words"><b id="gesture-name"></b><span id="gesture-more"></span></span></div>`;

const WORDS = {
  plot: ['Segure o botão e arraste', 'Vá de um canto ao outro e solte: fica do tamanho que você desenhar. Um clique só coloca um tamanho pronto.'],
  line: ['Segure o botão e arraste', 'Siga por onde ela vai passar e solte no fim. Pode fazer curva.'],
} as const;

export function gestureIn(root: HTMLElement): (draws: keyof typeof WORDS | null) => void {
  const card = root.querySelector<HTMLElement>('#gesture')!;
  return (draws) => {
    card.hidden = !draws;
    if (!draws || card.dataset.draws === draws) return;
    card.dataset.draws = draws;
    root.querySelector('#gesture-name')!.textContent = WORDS[draws][0];
    root.querySelector('#gesture-more')!.textContent = WORDS[draws][1];
  };
}
