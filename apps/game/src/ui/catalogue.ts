import type { Panels } from './panels';

export interface Item { readonly attribute: string; readonly value: string; readonly name: string; readonly kinds?: number; /** A plain colour stands for it instead of a picture. */ readonly paint?: string }
export interface Group { readonly name: string; /** Which of the nine little flags. */ readonly flag: number; readonly rows: readonly { title: string; items: readonly Item[] }[] }

export interface Catalogue {
  readonly buttons: readonly HTMLButtonElement[];
  /** Keeps out what cannot be built yet. */
  allow(test: (button: HTMLButtonElement) => boolean): void;
  setPictures(pictures: ReadonlyMap<string, HTMLCanvasElement>): void;
}

const plain = (text: string): string => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

/** Everything there is to pick up, by what it is for: flags on a string, a search box and a tray that scrolls. */
export function createCatalogue(root: HTMLElement, id: string, title: string, groups: readonly Group[], panels: Panels, onPick: (button: HTMLButtonElement) => void): Catalogue {
  const card = ({ attribute, value, name, kinds, paint }: Item): string => `<button class="pc" ${attribute}="${value}" ${paint ? '' : `data-picture="${value}"`} aria-pressed="false"><span class="im">${paint ? `<i class="paint" style="--paint:${paint}"></i>` : ''}</span>${name}<small>${kinds ? `${kinds} tipos` : ''}</small></button>`;
  const flags = [{ name: 'Tudo', flag: 0 }, ...groups];
  root.insertAdjacentHTML('beforeend', `<section class="pop c" id="${id}-box" data-panel="${id}" aria-label="${title}" hidden>
    <div class="vr" role="group" aria-label="Tipos">${flags.map(({ name, flag }, i) => `<button class="cat f${flag}" data-group="${i - 1}" aria-pressed="${!i}">${name}</button>`).join('')}<span class="gap"></span>
      <label class="se"><svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M21 5a16 16 0 1 0 9 29l9 9 5-5-9-9A16 16 0 0 0 21 5Zm0 6a10 10 0 1 1 0 20 10 10 0 0 1 0-20Z"/></svg><input aria-label="Procurar" placeholder="Procurar" autocomplete="off" spellcheck="false"></label>
      <button class="cx" data-closes aria-label="Fechar" title="Fechar"></button></div>
    <div class="choices rows" role="group" aria-label="Grupos"></div>
    <div class="gr">${groups.map(({ name, rows }, g) => rows.map(({ title: heading, items }, r) => `<h3 class="gt" data-of="${g}" data-row="${g}-${r}" data-group-name="${name}" data-first="${r === 0}" data-title="${heading}">${heading}</h3>${items.map((item) => card(item).replace('<button ', `<button data-of="${g}" data-row="${g}-${r}" `)).join('')}`).join('')).join('')}</div>
    <p class="none" hidden>Nenhuma peça com esse nome</p>
  </section>`);
  const box = root.querySelector<HTMLElement>(`#${id}-box`)!;
  const tray = box.querySelector<HTMLElement>('.gr')!;
  const input = box.querySelector('input')!;
  const tabs = [...box.querySelectorAll<HTMLButtonElement>('.cat')];
  const heads = [...tray.querySelectorAll<HTMLElement>('h3')];
  const buttons = [...tray.querySelectorAll<HTMLButtonElement>('.pc')];
  const words = new Map(buttons.map((b) => [b, plain(`${b.childNodes[1]!.textContent} ${heads.find((h) => h.dataset.row === b.dataset.row)!.textContent}`)]));
  const chips = box.querySelector<HTMLElement>('.rows')!;
  let group = -1;
  /** One stretch of the group; null shows them all. */
  let only: string | null = null;
  let allowed: (button: HTMLButtonElement) => boolean = () => true;
  const draw = (): void => {
    const sought = plain(input.value);
    const rows = new Set<string>();
    let found = false;
    for (const button of buttons) {
      const shown = allowed(button) && (sought ? words.get(button)!.includes(sought) : group < 0 || (Number(button.dataset.of) === group && (!only || button.dataset.row === only)));
      button.hidden = !shown;
      if (shown) { found = true; rows.add(button.dataset.row!); }
    }
    // With everything on show, one title for each flag is enough.
    for (const head of heads) {
      const { row, groupName, first, title } = head.dataset;
      head.textContent = group < 0 ? groupName! : title!;
      head.hidden = !!sought || !rows.has(row!) || (group < 0 ? first !== 'true' : !!only || groups[group]!.rows.length < 2);
    }
    const parts = sought || group < 0 || groups[group]!.rows.length < 2 ? [] : groups[group]!.rows;
    chips.hidden = !parts.length;
    chips.replaceChildren(...(parts.length ? ['Tudo', ...parts.map((part) => part.title)] : []).map((text, i) => {
      const row = i ? `${group}-${i - 1}` : null;
      const chip = Object.assign(document.createElement('button'), { className: 'choice', textContent: text });
      chip.setAttribute('aria-pressed', String(row === only));
      chip.addEventListener('click', () => { only = row; tray.scrollTop = 0; draw(); });
      return chip;
    }));
    box.querySelector<HTMLElement>('.none')!.hidden = found;
    tabs.forEach((tab, i) => {
      tab.setAttribute('aria-pressed', String(!sought && i - 1 === group));
      tab.hidden = i > 0 && !buttons.some((b) => Number(b.dataset.of) === i - 1 && allowed(b));
    });
  };
  for (const tab of tabs) tab.addEventListener('click', () => { group = Number(tab.dataset.group); only = null; input.value = ''; tray.scrollTop = 0; tab.blur(); draw(); });
  input.addEventListener('input', () => { tray.scrollTop = 0; draw(); });
  // While writing, the letters are not orders to the game.
  for (const name of ['keydown', 'keyup'] as const) input.addEventListener(name, (e) => {
    e.stopPropagation();
    if (name === 'keydown' && e.code === 'Escape') { if (input.value) { input.value = ''; draw(); } else { input.blur(); panels.close(); } }
  });
  for (const button of buttons) button.addEventListener('click', () => { button.blur(); onPick(button); });
  draw();
  return {
    buttons,
    allow(test) { allowed = test; draw(); },
    setPictures(pictures) {
      for (const button of buttons) {
        const frame = button.querySelector('.im')!;
        const picture = button.dataset.picture ? pictures.get(button.dataset.picture) : undefined;
        if (picture && !frame.firstChild) frame.append(picture);
      }
    },
  };
}
