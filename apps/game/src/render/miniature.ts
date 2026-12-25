import * as THREE from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';

const VERTEX = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const BLUR = /* glsl */ `
  uniform sampler2D uImage; uniform vec2 uStep; varying vec2 vUv;
  void main(){
    vec3 c = texture2D(uImage, vUv).rgb * 0.227027;
    c += (texture2D(uImage, vUv + uStep * 1.384615).rgb + texture2D(uImage, vUv - uStep * 1.384615).rgb) * 0.316216;
    c += (texture2D(uImage, vUv + uStep * 3.230769).rgb + texture2D(uImage, vUv - uStep * 3.230769).rgb) * 0.070270;
    gl_FragColor = vec4(c, 1.0);
  }`;

const LENS = /* glsl */ `
  uniform sampler2D uSharp; uniform sampler2D uSoft; uniform sampler2D uSofter; uniform float uStrength; uniform vec2 uPoint; varying vec2 vUv;
  float light(vec3 c){ return sqrt(min(dot(c, vec3(0.299, 0.587, 0.114)), 1.0)); }
  // Smooth edges on the finished picture: blends along an edge where light and dark meet. After FXAA.
  vec3 smoothed(){
    vec3 c = texture2D(uSharp, vUv).rgb;
    float m = light(c);
    float nw = light(texture2D(uSharp, vUv + uPoint * vec2(-0.5, 0.5)).rgb), ne = light(texture2D(uSharp, vUv + uPoint * vec2(0.5, 0.5)).rgb);
    float sw = light(texture2D(uSharp, vUv + uPoint * vec2(-0.5, -0.5)).rgb), se = light(texture2D(uSharp, vUv + uPoint * vec2(0.5, -0.5)).rgb);
    float low = min(m, min(min(nw, ne), min(sw, se))), high = max(m, max(max(nw, ne), max(sw, se)));
    if (high - low < max(0.03, high * 0.1)) return c;
    vec2 along = vec2((sw + se) - (nw + ne), (nw + sw) - (ne + se));
    along = vec2(along.x, -along.y);
    float least = min(abs(along.x), abs(along.y)) + max((nw + ne + sw + se) * 0.03, 0.008);
    along = clamp(along / least, -6.0, 6.0) * uPoint;
    vec3 a = 0.5 * (texture2D(uSharp, vUv - along / 6.0).rgb + texture2D(uSharp, vUv + along / 6.0).rgb);
    vec3 b = 0.5 * a + 0.25 * (texture2D(uSharp, vUv - along * 0.5).rgb + texture2D(uSharp, vUv + along * 0.5).rgb);
    float l = light(b);
    return l < low || l > high ? a : b;
  }
  void main(){
    vec3 c = uPoint.x > 0.0 ? smoothed() : texture2D(uSharp, vUv).rgb;
    float blur = uStrength * smoothstep(0.10, 0.50, abs(vUv.y - 0.5));
    if (uStrength > 0.001) {
      vec3 soft = texture2D(uSoft, vUv).rgb, softer = texture2D(uSofter, vUv).rgb;
      c = blur < 0.5 ? mix(c, soft, blur * 2.0) : mix(soft, softer, blur * 2.0 - 1.0);
      c += max(softer - 0.75, 0.0) * 0.22;
    }
    float grey = dot(c, vec3(0.2126, 0.7152, 0.0722));
    c = max(mix(vec3(grey), c, 0.93 + 0.05 * uStrength), 0.0);
    vec2 d = vUv - 0.5;
    c *= 1.0 - dot(d, d) * 0.34;
    gl_FragColor = vec4(c, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

const pass = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>): FullScreenQuad =>
  new FullScreenQuad(new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader, uniforms, depthTest: false, depthWrite: false }));

type Pair = [THREE.WebGLRenderTarget, THREE.WebGLRenderTarget];
function targets(samples: number, packed: boolean): [THREE.WebGLRenderTarget, Pair, Pair] {
  const kind = packed ? { type: THREE.UnsignedInt101111Type, format: THREE.RGBFormat } : { type: THREE.HalfFloatType };
  const make = (depthBuffer = false): THREE.WebGLRenderTarget => new THREE.WebGLRenderTarget(1, 1, { ...kind, samples: depthBuffer ? samples : 0, depthBuffer });
  return [make(true), [make(), make()], [make(), make()]];
}

/**
 * The miniature effect. The idea is BRasas's tilt-shift (`world/look.ts`): sharp
 * in a band across the middle, more and more blurred above and below. BRasas
 * blurs a small pixelated picture; this one is at full resolution, so the blur is
 * done on half and quarter size copies, which keeps it wide, smooth and cheap.
 */
export class MiniatureLens {
  /** 0 is off, 1 the strongest blur. */
  strength = 0;
  private sharp: THREE.WebGLRenderTarget;
  private half: [THREE.WebGLRenderTarget, THREE.WebGLRenderTarget];
  private quarter: [THREE.WebGLRenderTarget, THREE.WebGLRenderTarget];
  private readonly blurUniforms = { uImage: { value: null as THREE.Texture | null }, uStep: { value: new THREE.Vector2() } };
  private readonly lensUniforms;
  private readonly blur: FullScreenQuad;
  private readonly lens: FullScreenQuad;

  constructor(private readonly renderer: THREE.WebGLRenderer) {
    [this.sharp, this.half, this.quarter] = targets(4, false);
    this.lensUniforms = {
      uSharp: { value: this.sharp.texture },
      uSoft: { value: this.half[0].texture },
      uSofter: { value: this.quarter[0].texture },
      uStrength: { value: 0 },
      /** The size of a point, when edges are smoothed here. */
      uPoint: { value: new THREE.Vector2() },
    };
    this.blur = pass(BLUR, this.blurUniforms);
    this.lens = pass(LENS, this.lensUniforms);
  }

  /** How much is kept for each point of the picture. */
  setDepth(samples: number, packed: boolean): void {
    if (samples === this.sharp.samples && packed === (this.sharp.texture.type !== THREE.HalfFloatType)) return;
    const { width, height } = this.sharp;
    for (const t of [this.sharp, ...this.half, ...this.quarter]) t.dispose();
    [this.sharp, this.half, this.quarter] = targets(samples, packed);
    this.lensUniforms.uSharp.value = this.sharp.texture;
    this.lensUniforms.uSoft.value = this.half[0].texture;
    this.lensUniforms.uSofter.value = this.quarter[0].texture;
    this.setSize(width, height);
  }

  setSize(width: number, height: number): void {
    this.sharp.setSize(width, height);
    if (this.sharp.samples) this.lensUniforms.uPoint.value.set(0, 0);
    else this.lensUniforms.uPoint.value.set(1 / width, 1 / height);
    for (const t of this.half) t.setSize(Math.max(1, width >> 1), Math.max(1, height >> 1));
    for (const t of this.quarter) t.setSize(Math.max(1, width >> 2), Math.max(1, height >> 2));
  }

  private soften(from: THREE.WebGLRenderTarget, [a, b]: [THREE.WebGLRenderTarget, THREE.WebGLRenderTarget], spread: number): void {
    this.blurUniforms.uImage.value = from.texture;
    this.blurUniforms.uStep.value.set(spread / a.width, 0);
    this.renderer.setRenderTarget(b);
    this.blur.render(this.renderer);
    this.blurUniforms.uImage.value = b.texture;
    this.blurUniforms.uStep.value.set(0, spread / a.height);
    this.renderer.setRenderTarget(a);
    this.blur.render(this.renderer);
  }

  /** Has the graphics card get everything ready before it is seen, without stopping the page. */
  async prepare(scene: THREE.Scene, camera: THREE.Camera): Promise<void> {
    this.renderer.setRenderTarget(this.sharp);
    const ready = this.renderer.compileAsync(scene, camera);
    this.renderer.setRenderTarget(null);
    await ready;
  }

  render(scene: THREE.Scene, camera: THREE.Camera): void {
    const r = this.renderer;
    r.setRenderTarget(this.sharp);
    r.render(scene, camera);
    if (this.strength > 0.001) {
      // The same look at any size of window: spreads are measured against 1080 lines.
      const scale = Math.max(0.6, this.sharp.height / 1080);
      this.soften(this.sharp, this.half, 0.9 * scale);
      this.soften(this.half[0], this.quarter, 1.35 * scale);
    }
    this.lensUniforms.uStrength.value = this.strength;
    r.setRenderTarget(null);
    this.lens.render(r);
  }
}
