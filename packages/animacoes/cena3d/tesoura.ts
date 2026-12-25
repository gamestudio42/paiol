import * as THREE from 'three';
import { Builder } from '../../../apps/game/src/world/builder';
import { Clay } from '../../gente-bichos/src/clay';
import { createRng } from '../../../apps/game/src/core/random';

/** What each piece of cloth is: the group it belongs to and the colour the model had. */
export interface Retalho { grupo: string; cor: string }
export const RETALHOS: Retalho[] = [{ grupo: '', cor: '' }];
const numeros = new Map<string, number>();
export function retalho(grupo: string, cor: string): number {
  const nome = `${grupo}|${cor}`;
  let n = numeros.get(nome);
  if (n === undefined) { n = RETALHOS.length; RETALHOS.push({ grupo, cor }); numeros.set(nome, n); }
  return n;
}

/** Shades of the same thing come out as one cloth. */
const FAMILIAS: Record<string, string> = {};
for (const [nome, cores] of Object.entries({
  madeira: ['#b98a55', '#a97b49', '#c49a66'], madeiravelha: ['#9c8464', '#8b7455', '#ab9370'],
  pedra: ['#a59b8c', '#8f877b', '#b8ae9d'], telha: ['#c46a4a', '#b45c40', '#d07d59', '#dc9470', '#a9563c', '#8a3f2a'],
})) for (const c of cores) FAMILIAS[c] = nome;

/**
 * Takes the place of the game's `Builder`. Same solids, but instead of colour every point carries the
 * number of its piece of cloth and where it falls on that cloth, in metres, so the print goes along with it.
 */
export class Tesoura extends Builder {
  private readonly pos: number[] = [];
  private readonly nor: number[] = [];
  private readonly num: number[] = [];
  private readonly pano: number[] = [];
  constructor(semente: number, readonly grupo: string) { super(createRng(semente)); }

  override add(source: THREE.BufferGeometry, color: string): this { return this.corta(source, retalho(this.grupo, FAMILIAS[color] ?? color)); }

  corta(source: THREE.BufferGeometry, numero: number): this {
    const g = source.index ? source.toNonIndexed() : source;
    g.applyMatrix4((this as unknown as { matrix: THREE.Matrix4 }).matrix);
    const p = g.getAttribute('position');
    const v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()] as const;
    const n = new THREE.Vector3();
    const e = new THREE.Vector3();
    for (let i = 0; i < p.count; i += 3) {
      v.forEach((q, k) => q.fromBufferAttribute(p, i + k));
      n.copy(v[1]).sub(v[0]).cross(e.copy(v[2]).sub(v[0])).normalize();
      const [ax, ay, az] = [Math.abs(n.x), Math.abs(n.y), Math.abs(n.z)];
      for (const q of v) {
        this.pos.push(q.x, q.y, q.z);
        this.nor.push(n.x, n.y, n.z);
        this.num.push(numero);
        if (ay > ax && ay > az) this.pano.push(q.x, q.z);
        else if (ax > az) this.pano.push(q.z, q.y);
        else this.pano.push(q.x, q.y);
      }
    }
    return this;
  }

  /** A roof is a patchwork: rows of cloth instead of tiles. */
  override slope(corner: readonly [number, number, number], across: readonly [number, number, number], down: readonly [number, number, number]): this {
    const o = new THREE.Vector3(...corner), u = new THREE.Vector3(...across), v = new THREE.Vector3(...down);
    const cols = Math.max(2, Math.round(u.length() / 0.85)), rows = Math.max(2, Math.round(v.length() / 0.8));
    const at = (i: number, j: number): THREE.Vector3 => o.clone().addScaledVector(u, i / cols).addScaledVector(v, j / rows).add(new THREE.Vector3(0, 0.06, 0));
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const [a, b, c, d] = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
      const g = new THREE.BufferGeometry().setFromPoints([a, b, c, a, c, d]);
      this.corta(g, retalho(`${this.grupo}.telhado${corner.join()}${down.join()}.${i}.${j}`, `telhado${(i * 2 + j * 3) % 5}`));
    }
    return this;
  }

  override geometry(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('numero', new THREE.Float32BufferAttribute(this.num, 1));
    g.setAttribute('pano', new THREE.Float32BufferAttribute(this.pano, 2));
    return g;
  }
}

export const LUZ = new THREE.Vector3(-0.55, 0.7, 0.46).normalize();
export const relogio = { value: 0 };
/** Writes numbers, not colours: piece of cloth, place on the cloth (x, y) and light. */
export const passe = (balanca = false, onda = 0): THREE.ShaderMaterial => new THREE.ShaderMaterial({
  side: THREE.DoubleSide, glslVersion: THREE.GLSL3, uniforms: { luz: { value: LUZ }, t: relogio },
  vertexShader: `in float numero; in vec2 pano;
#include <skinning_pars_vertex>
    ${balanca ? 'in float sway;' : ''} uniform float t; flat out float vN; out vec2 vP; out vec3 vW;
    void main(){ vN=numero; vP=pano; vec3 transformed=position;
#include <skinbase_vertex>
#include <skinning_vertex>
    vec3 p=transformed; ${balanca ? `p.z+=sin(t*2.6+p.x*${onda.toFixed(1)})*sway*.10; p.x+=sin(t*2.6+1.)*sway*.05;` : ''} vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz-cameraPosition; gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `flat in float vN; in vec2 vP; in vec3 vW; uniform vec3 luz; out vec4 o;
    void main(){ vec3 n=normalize(cross(dFdx(vW),dFdy(vW))); if(dot(n,vW)>0.) n=-n; o=vec4(vN,vP,.5+.5*dot(n,luz)); }`,
});

/** The bones that share one cloth: a sleeve, a leg of the trousers, the trunk with the skirt, the head. */
const PESSOA = ['corpo', 'corpo', 'cabeca', 'bracoD', 'bracoD', 'bracoE', 'bracoE', 'pernaD', 'pernaD', 'pernaD', 'pernaE', 'pernaE', 'pernaE', 'corpo', 'corpo', 'corpo', 'corpo'] as const;
/** The same for what walks on four legs: trunk and neck, head, each leg, tail. */
const BICHO = ['corpo', 'corpo', 'cabeca', 'perna1', 'perna1', 'perna2', 'perna2', 'perna3', 'perna3', 'perna4', 'perna4', 'rabo', 'rabo'] as const;
let partes: readonly string[] = PESSOA;
/** Runs `faz` cutting animals, not people. */
export function cortaBicho<T>(faz: () => T): T { partes = BICHO; try { return faz(); } finally { partes = PESSOA; } }
type Barro = { pull(x: number, y: number, z: number): readonly (readonly [number, number])[]; corner(v: THREE.Vector3, n: THREE.Vector3, c: THREE.Color): void; numeros?: number[]; panos?: number[]; pele?: THREE.Color };
/**
 * The people of `gente-bichos` are modelled in `Clay`, one mesh with bones. From here on every face of it also keeps
 * the number of its cloth and where it falls on it. Colours keep the name that the look gave them.
 */
export function cortaGente(): void {
  const barro = Clay.prototype as unknown as Record<string, unknown>;
  barro.face = function (this: Barro, a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, paint: string | ((x: number, y: number, z: number) => string)): void {
    const n = b.clone().sub(a).cross(c.clone().sub(a));
    if (n.lengthSq() < 1e-14) return;
    n.normalize();
    const meio = [(a.x + b.x + c.x) / 3, (a.y + b.y + c.y) / 3, (a.z + b.z + c.z) / 3] as const;
    let cor = typeof paint === 'string' ? paint : paint(...meio);
    const osso = [...this.pull(...meio)].sort((p, q) => q[1] - p[1])[0]?.[0] ?? 0;
    const parte = partes[osso] ?? 'corpo';
    const tinta = new THREE.Color(cor);
    if (parte === 'cabeca') {
      // The first thing of a head is its skin. Eyes and mouth are sewn by hand later, so here they are skin too.
      this.pele ??= tinta;
      const [p, q] = [this.pele.getHSL({ h: 0, s: 0, l: 0 }), tinta.getHSL({ h: 0, s: 0, l: 0 })];
      if (cor === '#241a14' || (partes === BICHO && cor === '#fbf4e4') || cor === '#efe3d2' || (Math.abs(p.h - q.h) < 0.012 && Math.abs(p.l - q.l) < 0.18 && Math.abs(p.s - q.s) < 0.12)) cor = `#${this.pele.getHexString()}`;
    }
    const num = retalho(`molde.${parte}`, FAMILIAS[cor] ?? cor);
    const [ax, ay, az] = [Math.abs(n.x), Math.abs(n.y), Math.abs(n.z)];
    for (const v of [a, b, c]) {
      this.corner(v, n, tinta);
      (this.numeros ??= []).push(num);
      (this.panos ??= []).push(...(ay > ax && ay > az ? [v.x, v.z] : ax > az ? [v.z, v.y] : [v.x, v.y]));
    }
  };
  const antes = Clay.prototype.geometry;
  Clay.prototype.geometry = function (): THREE.BufferGeometry {
    const g = antes.call(this), { numeros = [], panos = [] } = this as unknown as Barro;
    g.setAttribute('numero', new THREE.Float32BufferAttribute(numeros, 1));
    g.setAttribute('pano', new THREE.Float32BufferAttribute(panos, 2));
    return g;
  };
}
/** Shapes are shared by who dresses the same. Each person gets a copy with cloths of their own. */
export function veste(raiz: THREE.Object3D, nome: string, material: (m: THREE.Mesh) => THREE.Material): void {
  raiz.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    m.frustumCulled = false;
    m.geometry = m.geometry.clone();
    m.material = material(m);
    const a = m.geometry.getAttribute('numero');
    for (let i = 0; i < a.count; i++) { const { grupo, cor } = RETALHOS[a.getX(i)]!; a.setX(i, retalho(grupo.replace('molde', nome), cor)); }
  });
}
