import * as THREE from 'three';
import { PANE } from '../world/palette';

/** How lit the windows are, 0..1. */
export const windowGlow = { value: 0 };

/** Lights up the window panes among everything painted, so no lamp is needed for each window. */
export function lightPanes(material: THREE.Material): void {
  const pane = new THREE.Color(PANE).toArray().map((v) => v.toFixed(5)).join(', ');
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uGlow = windowGlow;
    shader.fragmentShader = `uniform float uGlow;\n${shader.fragmentShader}`.replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
       totalEmissiveRadiance += vec3(1.9, 0.98, 0.34) * uGlow * step(distance(vColor.rgb, vec3(${pane})), 0.0015);`,
    );
  };
}
