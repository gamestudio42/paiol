import * as THREE from 'three';

/** One way of drawing, to be timed: `set` prepares it. */
export interface Trial { readonly name: string; set(): void }
export interface Timing { readonly name: string; /** Milliseconds for each picture, until the graphics card is done. */ readonly ms: number }

/** The name of the graphics card, when the browser tells it. */
export function cardName(renderer: THREE.WebGLRenderer): string {
  const gl = renderer.getContext();
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  return /ANGLE \((?:[^,]+, )?(.+?)(?: \(0x| Direct3D| OpenGL|, )/.exec(name)?.[1] ?? name;
}

/** Times each trial with a few pictures in a row. The page stops for a moment in each one. */
export async function measure(renderer: THREE.WebGLRenderer, picture: () => void, trials: readonly Trial[]): Promise<Timing[]> {
  const gl = renderer.getContext();
  const dot = new Uint8Array(4);
  // Reading one point back only answers when everything before it was drawn.
  const drawn = (): void => { picture(); renderer.setRenderTarget(null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot); };
  const times: Timing[] = [];
  for (const { name, set } of trials) {
    set();
    await new Promise((resolve) => setTimeout(resolve, 60));
    for (let i = 0; i < 3; i++) drawn();
    const from = performance.now();
    let count = 0;
    while (count < 6 || (count < 60 && performance.now() - from < 450)) { drawn(); count++; }
    times.push({ name, ms: (performance.now() - from) / count });
  }
  return times;
}
