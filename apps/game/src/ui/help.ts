import { panel } from './panels';

const RED = '#c4512a';
const WHITE = '#fffcf8';
const line = (d: string): string => `<path d="${d}" fill="none" stroke="${RED}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
const SIDES = line('M4 37h9M4 37l4-4M4 37l4 4M59 37h9M68 37l-4-4M68 37l-4 4');
/** A mouse sewn on cloth, with the part to use in red. */
const mouse = (part: 'left' | 'right' | 'wheel' | null, signs = ''): string => `<svg width="64" height="64" viewBox="0 0 72 72" aria-hidden="true"><path d="M36 9c-12 0-19 8-19 19v3h19Z" fill="${part === 'left' ? RED : WHITE}"/><path d="M36 9c12 0 19 8 19 19v3H36Z" fill="${part === 'right' ? RED : WHITE}"/><path d="M17 31h38v13c0 12-8 20-19 20s-19-8-19-20Z" fill="${WHITE}"/><path d="M17 31h38M36 9v22M36 9c-12 0-19 8-19 19v16c0 12 8 20 19 20s19-8 19-20V28C55 17 48 9 36 9Z" fill="none" stroke="#4a1226" stroke-width="3" stroke-dasharray="6 3.5"/><rect x="31.5" y="15" width="9" height="14" rx="4.5" fill="${part === 'wheel' ? RED : '#e3eef3'}" stroke="#4a1226" stroke-width="2.5"/>${signs}</svg>`;

const MOUSE: readonly (readonly [string, string, string])[] = [
  [mouse('left'), 'Clique', 'Escolher uma peça. Na casa, abre a ficha da família; na roça e na horta, dá para escolher o que plantar.'],
  [mouse('left', line('M9 14l5 5M18 5l2 7M4 25l7 1')), 'Dois cliques na casa', 'Entrar e mobiliar.'],
  [mouse('left', `<circle cx="61" cy="32" r="7" fill="none" stroke="${RED}" stroke-width="3"/>` + line('M66 37l7 8')), 'Parar sobre uma planta', 'O mouse vira uma lupinha. Um clique mostra o nome da planta.'],
  [mouse('left', SIDES), 'Arrastar', 'Andar pela vila. Para mudar uma peça de lugar, clique nela antes e depois arraste.'],
  [mouse('wheel', line('M65 24v26M65 24l-4 4M65 24l4 4M65 50l-4-4M65 50l4-4')), 'Rodinha', 'Chegar perto e afastar. Com a peça na mão, gira a peça.'],
  [mouse('right', SIDES), 'Arrastar com o direito', 'Girar e inclinar a vista.'],
  [mouse('left', line('M60 20v20M60 20h9')), 'Desenhar no chão', 'Com a horta, a roça ou a cerca na mão, segure e arraste. Um clique põe o tamanho pronto.'],
  [mouse('left', line('M60 30l8 7-8 7')), 'Puxar as setas claras', 'Esticar a casa, o quarto, o paiol, a horta, a roça e o pasto.'],
  [mouse('wheel', SIDES), 'Arrastar com a rodinha', 'Andar com a peça na mão.'],
  [mouse(null, SIDES), 'Mouse na borda da tela', 'A vista desliza, com a peça na mão.'],
];
const KEYS: readonly (readonly [string, string])[] = [
  ['W A S D', 'Andar'],
  ['Q E', 'Girar a vista'],
  ['T G', 'Inclinar a vista'],
  ['+ −', 'Perto e longe'],
  ['R', 'Girar a peça'],
  ['Alt', 'Soltar do ímã'],
  ['Shift', 'Segurar e clicar põe várias iguais'],
  ['Delete', 'Desmontar'],
  ['Esc', 'Largar ou sair da casa'],
  ['Espaço', 'Parar e soltar o tempo'],
  ['H', 'Esconder os botões'],
  ['Ctrl Z', 'Desfazer. Ctrl Y refaz.'],
];

export const HELP = panel('help', 'k-men wide', 'Ajuda', `
  <div class="choices" role="group" aria-label="Ajuda com"><button class="choice" data-help="mouse">Mouse</button><button class="choice" data-help="keys">Teclado</button></div>
  <div data-page="mouse"><div class="two">${MOUSE.map(([picture, title, text]) => `<div class="aj">${picture}<div><b>${title}</b><p>${text}</p></div></div>`).join('')}</div><p>Dá para jogar só com o mouse. Girar, repetir e soltar do ímã também são botões, junto da peça.</p></div>
  <div data-page="keys"><div class="two">${KEYS.map(([key, text]) => `<div class="aj short"><span class="tc">${key}</span><span>${text}</span></div>`).join('')}</div></div>`);
