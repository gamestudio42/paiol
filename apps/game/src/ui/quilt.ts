import './quilt.css';
import { QUILT_DEEDS } from '@paiol/ano';
import type { Deed, Year } from '@paiol/ano';
import { dateName } from './calendar';
import { panel } from './panels';
import type { Panels } from './panels';

/** Its name, how to get there, and what is said once it is sewn. The place of each one in `cloth/quilt.webp` is that of `QUILT_DEEDS`. */
const PATCHES: Readonly<Record<Deed, readonly [string, string, string]>> = {
  harvest: ['A primeira colheita', 'Plante uma roça e espere a colheita.', 'O que saiu da terra daqui, pela primeira vez.'],
  bread: ['O primeiro pão', 'Com farinha e um forno, sai pão.', 'O cheiro chegou antes do pão.'],
  fish: ['Peixe na mesa', 'No fim da tarde, os avós levam as crianças para pescar no rio.', 'Lambari frito, e muita história de peixe grande.'],
  neighbour: ['O primeiro vizinho', 'Com a mesa boa, uma família pede para vir. Escolha o lugar da casa.', 'Mais uma luz acesa na janela, à noite.'],
  'sao-joao': ['Noite de São João', 'A festa é em junho, em volta da fogueira.', 'A fogueira subiu alto, e ninguém queria ir dormir.'],
  shoes: ['O primeiro sapato', 'O sapateiro calça a família inteira. O tropeiro também traz sapatos.', 'A família inteira de sapato novo, andando devagar para todo mundo ver.'],
  cheese: ['O primeiro queijo', 'Vem do leite de quem tem vaca no pasto.', 'O primeiro foi pequeno, e acabou no mesmo dia.'],
  wedding: ['O primeiro casamento', 'Os jovens da vila se casam na igreja ou na capela do largo.', 'A vila inteira no largo, com mesa e música.'],
  'full-paiol': ['O paiol cheio', 'Uma boa colheita de milho enche o paiol até em cima.', 'Milho até o telhado. Dá gosto abrir a porta.'],
  coffee: ['Café daqui', 'O café seca no terreiro de café.', 'Colhido, seco e torrado aqui mesmo.'],
  folia: ['A folia de Reis', 'Ela chega cantando em dezembro.', 'A bandeira entrou pela estrada, e as violas vieram atrás.'],
  school: ['A escola', 'Monte uma escola para as crianças.', 'As crianças já escrevem o nome.'],
  whole: ['A vila inteira', 'O retalho do meio vem por último, quando todos os outros estiverem costurados.', 'Uma flor com um pedaço de cada pano da colcha. Foi a vila inteira que costurou.'],
  church: ['A igreja pronta', 'Ela sobe aos poucos, em mutirão, das paredes à pintura.', 'Da primeira parede à pintura, todo mundo ajudou.'],
  sweets: ['O primeiro tacho de doce', 'Fruta sobrando e uma casa do tacho.', 'Quem mexeu o tacho pôde raspar o fundo.'],
  pamonha: ['A pamonhada', 'No fim de fevereiro, com milho verde na roça.', 'Um rala, outro amarra, e todo mundo come.'],
  trade: ['Bom negócio', 'Troque com o tropeiro no largo, ou na venda.', 'A primeira troca da vila, fechada com um aperto de mão.'],
  baby: ['Nasceu um bebê', 'As famílias crescem com o tempo.', 'O primeiro que nasceu aqui. A vila inteira quis ver.'],
  plenty: ['Mesa farta', 'Horta, criação e pomar juntos enchem a mesa.', 'Um mês inteiro de mesa cheia.'],
  store: ['A venda aberta', 'Quando os vendeiros chegarem, monte a venda.', 'Tem balança, balcão e muita prosa.'],
  secret: ['Um segredo', 'Deste ninguém conta nada.', 'O rio guardava, e alguém da vila achou.'],
  five: ['Cinco vizinhos', 'Chame famílias até a vila ter cinco vizinhos.', 'Já é uma vila. De manhã, todo mundo tem a quem dar bom-dia.'],
  quermesse: ['A quermesse', 'Com igreja ou capela no largo, vem a festa do padroeiro.', 'Barracas, leilão, viola e mastro.'],
  atelier: ['O ateliê', 'Monte o ateliê. Ele está em Terreiro, em Arte.', 'Uma casa inteira só para fazer coisa bonita.'],
  thriving: ['Vida próspera', 'Com mesa farta e desejos atendidos, uma família prospera.', 'Roupa de festa, casa arrumada e visita na varanda.'],
};
/** The rest of them, without the one nobody is told about. */
const COUNTED = QUILT_DEEDS.filter((deed) => deed !== 'secret');
const SHOWN = 9000;

export interface QuiltActions {
  /** The new patches were seen. */
  admire(): void;
}
export interface QuiltCard {
  show(year: Year): void;
}

export function createQuilt(root: HTMLElement, panels: Panels, actions: QuiltActions): QuiltCard {
  root.querySelector('.fbs.foot.left')!.insertAdjacentHTML('beforeend', '<button class="fb" data-opens="quilt" aria-expanded="false"><i class="bt qb"><em class="qn" id="quilt-new" hidden></em></i>Colcha</button>');
  root.insertAdjacentHTML('beforeend', `${panel('quilt', 'k-qui', 'A colcha da vila', `<div class="quilt"><div class="patches" role="group" aria-label="Retalhos">${QUILT_DEEDS.map((deed, at) => `<button data-deed="${deed}" aria-pressed="false"><i class="qp" style="--at:${at}"></i></button>`).join('')}</div><div class="told"><i class="qp" id="deed-picture"></i><h3 id="deed-name"></h3><p id="deed-text"></p><p class="soft" id="deed-when"></p><p class="soft" id="quilt-count"></p></div></div>`)}
    <button class="hd won" id="won" hidden><i class="qp"></i><span><small id="won-title"></small><b id="won-name"></b></span></button>`);
  const get = (id: string): HTMLElement => root.querySelector<HTMLElement>(`#${id}`)!;
  const buttons = [...root.querySelectorAll<HTMLButtonElement>('[data-deed]')];
  let now: Year | null = null;
  let known: Year['quilt'] | undefined;
  let chosen: Deed = 'harvest';
  let open = false;
  let timer = 0;

  const tell = (): void => {
    const patch = now?.quilt?.find((p) => p.deed === chosen);
    const hush = chosen === 'secret' && !patch;
    const [name, hint, story] = PATCHES[chosen];
    const picture = get('deed-picture');
    picture.style.setProperty('--at', String(QUILT_DEEDS.indexOf(chosen)));
    picture.className = `qp${patch ? '' : ' not'}${hush ? ' hush' : ''}`;
    picture.textContent = hush ? '?' : '';
    get('deed-name').textContent = name;
    get('deed-text').textContent = patch ? story : hint;
    get('deed-when').textContent = !patch ? 'Ainda não costurado' : patch.at === null ? '' : `Costurado em ${dateName(patch.at)}`;
    for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.deed === chosen));
  };
  const draw = (): void => {
    const quilt = now?.quilt ?? [];
    for (const button of buttons) {
      const deed = button.dataset.deed as Deed;
      const at = quilt.findIndex((p) => p.deed === deed);
      const hush = deed === 'secret' && at < 0;
      button.classList.toggle('sewn', at >= 0);
      button.setAttribute('aria-label', `${PATCHES[deed][0]}${at < 0 ? ', ainda não costurado' : ''}`);
      button.title = PATCHES[deed][0];
      // The picture of the secret is not even on the page.
      if (hush !== button.classList.contains('hush')) {
        button.classList.toggle('hush', hush);
        if (hush) button.textContent = '?';
        else button.replaceChildren(Object.assign(document.createElement('i'), { className: 'qp' }));
        if (!hush) (button.firstElementChild as HTMLElement).style.setProperty('--at', String(QUILT_DEEDS.indexOf(deed)));
      }
    }
    const count = quilt.filter((p) => p.deed !== 'secret').length;
    get('quilt-count').textContent = count === COUNTED.length ? 'A colcha está pronta!' : `${count} de ${COUNTED.length} retalhos`;
    tell();
  };
  for (const button of buttons) button.addEventListener('click', () => { button.blur(); chosen = button.dataset.deed as Deed; tell(); });
  get('won').addEventListener('click', () => { get('won').blur(); panels.open('quilt'); });

  /** A small card with the new patch, for a while. */
  const announce = (fresh: readonly Deed[]): void => {
    const card = get('won');
    const last = fresh.at(-1)!;
    card.querySelector<HTMLElement>('i')!.style.setProperty('--at', String(QUILT_DEEDS.indexOf(last)));
    get('won-title').textContent = fresh.length > 1 ? `${fresh.length} retalhos novos` : 'Retalho novo na colcha';
    get('won-name').textContent = fresh.length > 1 ? 'Ver a colcha' : PATCHES[last][0];
    card.hidden = true;
    void card.offsetWidth; // Starts its fall again.
    card.hidden = false;
    clearTimeout(timer);
    timer = window.setTimeout(() => { card.hidden = true; }, SHOWN);
  };

  return {
    show(year) {
      now = year;
      const { quilt } = year;
      const opened = panels.now === 'quilt';
      if (quilt === known && opened === open) return;
      const fresh = (quilt ?? []).filter((p) => p.fresh).map((p) => p.deed);
      if (quilt !== known) {
        const news = fresh.filter((deed) => !known?.some((p) => p.deed === deed));
        // Another game may have fewer patches than this one: then the card is not about it.
        if (!fresh.length) get('won').hidden = true;
        else if (news.length && !opened) announce(news);
        known = quilt;
      }
      get('quilt-new').hidden = !fresh.length || opened;
      get('quilt-new').textContent = String(fresh.length);
      if (opened) {
        if (!open) for (const button of buttons) button.classList.remove('new');
        if (fresh.length) chosen = fresh.at(-1)!;
        draw();
        fresh.forEach((deed, n) => { const button = buttons.find((b) => b.dataset.deed === deed)!; button.style.setProperty('--n', String(n)); button.classList.add('new'); });
        get('won').hidden = true;
      }
      open = opened;
      if (opened && fresh.length) actions.admire();
    },
  };
}
