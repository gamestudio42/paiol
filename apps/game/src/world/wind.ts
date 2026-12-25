import * as THREE from 'three';
import { WEAR, wearMap } from './wear';

/** Shared by everything that sways. */
export const windTime = { value: 0 };

/** What the time of year does to the open ground: grass dries in winter and rain darkens the earth. */
export const season = { dry: { value: 0 }, wet: { value: 0 } };
/** Turns only what is green towards straw. */
export const DRY_GRASS = /* glsl */ `
  vec3 dryGrass(vec3 c, float dry) {
    float green = clamp((c.g - c.r) * 7.0, 0.0, 1.0);
    float light = dot(c, vec3(0.3, 0.6, 0.1));
    return mix(c, light * vec3(1.5, 1.12, 0.5), dry * green * 0.75);
  }`;

/**
 * A plant material: leaves keep their own normal on both faces (a leaf lit from
 * behind must not go black), and `sway` (0 at the foot) moves with the breeze.
 * The instance colour tints the leaves only: `leaf` is 0 on the trunk.
 * With `trodden`, each plant shrinks away where the ground is worn or built on.
 */
export function plantMaterial(strength: number, trodden = false): THREE.MeshLambertMaterial {
  const material = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = windTime;
    if (trodden) {
      shader.uniforms.uWear = wearMap;
      shader.uniforms.uDry = season.dry;
    }
    shader.vertexShader = `${trodden ? `uniform sampler2D uWear;\nuniform float uDry;\n${DRY_GRASS}\n` : ''}uniform float uTime;\nattribute float sway;\nattribute float leaf;\n${shader.vertexShader}`
      .replace(
        '#include <color_vertex>',
        `vColor = vec4(vec3(color), 1.0);
         #ifdef USE_INSTANCING_COLOR
           vColor.rgb *= mix(vec3(1.0), instanceColor.rgb, leaf);
         #endif
         ${trodden ? 'vColor.rgb = dryGrass(vColor.rgb, uDry);' : ''}`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         #ifdef USE_INSTANCING
           vec2 root = instanceMatrix[3].xz;
         #else
           vec2 root = modelMatrix[3].xz;
         #endif
         ${trodden ? `
           vec4 wear = texture2D(uWear, (root - vec2(${WEAR.x.toFixed(1)}, ${WEAR.z.toFixed(1)})) / vec2(${WEAR.width.toFixed(1)}, ${WEAR.depth.toFixed(1)}) + 0.5);
           float luck = fract(sin(dot(root, vec2(12.9898, 78.233))) * 43758.5453) * 0.25;
           float worn = max(max(wear.r, wear.g), wear.b);
           transformed *= (1.0 - worn * 0.7) * (1.0 - smoothstep(0.38 + luck, 0.5 + luck, worn));` : ''}
         float phase = dot(root, vec2(0.21, 0.17));
         float gust = 0.6 + 0.4 * sin(uTime * 0.45 + root.x * 0.05);
         transformed.x += sin(uTime * 1.5 + phase + position.y) * sway * gust * ${strength.toFixed(3)};
         transformed.z += cos(uTime * 1.2 + phase * 1.3 + position.x) * sway * gust * ${(strength * 0.7).toFixed(3)};`,
      );
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      'vec3 normal = normalize( vNormal );\nvec3 nonPerturbedNormal = normal;',
    );
  };
  material.customProgramCacheKey = () => `plant ${strength} ${trodden}`;
  return material;
}
