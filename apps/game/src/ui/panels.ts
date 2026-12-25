/** The panels of the game. Each one waits behind its button, and only one is open at a time. */
export class Panels {
  now: string | null = null;
  /** Told when a panel opens or closes. */
  onChange: (now: string | null) => void = () => {};

  constructor(private readonly root: HTMLElement) {
    root.addEventListener('click', (e) => {
      const button = (e.target as Element).closest<HTMLElement>('[data-opens], [data-closes]');
      if (!button) return;
      button.blur(); // Keys go back to the game.
      if (button.dataset.opens) this.toggle(button.dataset.opens);
      else this.close();
    });
  }

  toggle(id: string): void {
    if (this.now === id) this.close();
    else this.open(id);
  }

  open(id: string): void {
    this.set(id);
  }

  /** Closes the one given, if it is the open one. Without a name, whichever is open. */
  close(id?: string): void {
    if (this.now && (!id || id === this.now)) this.set(null);
  }

  private set(id: string | null): void {
    if (id === this.now) return;
    this.now = id;
    for (const panel of this.root.querySelectorAll<HTMLElement>('[data-panel]')) panel.hidden = panel.dataset.panel !== id;
    for (const button of this.root.querySelectorAll('[data-opens]')) button.setAttribute('aria-expanded', String((button as HTMLElement).dataset.opens === id));
    this.onChange(id);
  }
}

export const CLOSE = '<button class="cx" data-closes aria-label="Fechar" title="Fechar"></button>';

/** A panel of cloth. `tone` is the colour of its button, which its title and its seam share. */
export const panel = (id: string, tone: string, title: string, body: string, head = ''): string =>
  `<section class="pop ${tone}" id="${id}-box" data-panel="${id}" aria-label="${title}" hidden><div class="in"><header><h2${head}>${title}</h2>${CLOSE}</header>${body}</div></section>`;

/** A round button with its name under it. `picture` is its place in the row of drawings. */
export const round = (picture: number, name: string, attributes: string): string => `<button class="fb" ${attributes}><i class="bt" style="--at:${picture}"></i>${name}</button>`;

/** The same picture in another place of the page. */
export function copyOf(picture: HTMLCanvasElement | undefined): HTMLCanvasElement | null {
  if (!picture) return null;
  const copy = Object.assign(document.createElement('canvas'), { width: picture.width, height: picture.height });
  copy.getContext('2d')!.drawImage(picture, 0, 0);
  return copy;
}
