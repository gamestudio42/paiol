import * as THREE from 'three';
import type { Person } from '../../gente-bichos/src/person';
import { BONE } from '../../gente-bichos/src/rig';
import { createRng } from '../../../apps/game/src/core/random';
import { passe, relogio, retalho, RETALHOS, Tesoura } from './tesoura';

// What every scene shares: the camera, the quilts of the landscape and the shot itself.
export const W = 2560, H = 1440;
const R = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
R.setSize(16, 16, false);
const cena = new THREE.Scene();
export const cam = new THREE.PerspectiveCamera(25.6, W / H, 0.5, 400);
cam.position.set(0, 2.7, 14.2);
cam.lookAt(0, 2.5, 0);
cam.updateMatrixWorld();
export const parado = passe(), mole = passe(true), solto = passe(true, 2);

export const cenario = new THREE.Group(), gente = new THREE.Group();
cena.add(cenario, gente);
export function peca(nome: string, draw: (b: Tesoura) => void, x = 0, y = 0, z = 0, turn = 0): void {
  const b = new Tesoura(7, nome);
  draw(b);
  const m = new THREE.Mesh(b.geometry(), parado);
  m.name = nome;
  m.position.set(x, y, z);
  m.rotation.y = turn;
  m.frustumCulled = false;
  cenario.add(m);
}
export const tri = (...p: THREE.Vector3[]): THREE.BufferGeometry => new THREE.BufferGeometry().setFromPoints(p);
export const V = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);

/** An upright quilt far away, cut along a skyline. `cor` names the cloth of each patch. */
export function pano(nome: string, z: number, x0: number, x1: number, larg: number, base: number, topo: (x: number) => number, linhas: number, cor: (i: number, j: number) => string, torto = 0.25): void {
  const r = createRng(nome.length * 31 + Math.round(z * -7));
  const n = Math.round((x1 - x0) / larg), passos = 6;
  const quebra = Array.from({ length: n + 1 }, () => Array.from({ length: linhas + 1 }, () => [(r() - 0.5) * larg * torto, (r() - 0.5) * torto] as const));
  peca(nome, (b) => {
    for (let i = 0; i < n; i++) for (let j = 0; j < linhas; j++) {
      const num = retalho(`${nome}.${i}.${j}`, cor(i, j));
      const ponto = (u: number, v: number): THREE.Vector3 => { // u along the patch 0..1, v 0 or 1
        const a = quebra[i]![j + v]!, c = quebra[i + 1]![j + v]!;
        const x = x0 + (i + u) * larg + (a[0] * (1 - u) + c[0] * u) * (j + v === linhas ? 0.4 : 1);
        const k = (j + v) / linhas, d = j + v === 0 || j + v === linhas ? 0 : (a[1] * (1 - u) + c[1] * u) / linhas;
        return V(x, base + (topo(x) - base) * Math.min(1, Math.max(0, k + d)), 0);
      };
      for (let s = 0; s < passos; s++) {
        const [a, c, d, e] = [ponto(s / passos, 0), ponto((s + 1) / passos, 0), ponto((s + 1) / passos, 1), ponto(s / passos, 1)];
        b.corta(tri(a, c, d, a.clone(), d.clone(), e), num);
      }
    }
  }, 0, 0, z);
}
/** The point that shows at a place of the screen (0..1), at depth z. */
export const naTela = (x: number, y: number, z: number): THREE.Vector3 => { const d = V(x * 2 - 1, 1 - y * 2, 0.5).unproject(cam).sub(cam.position); return cam.position.clone().addScaledVector(d, (z - cam.position.z) / d.z); };
export const estrela = (b: Tesoura, x: number, y: number, r: number, num: number, pontas = 5, gira = 0, dentro = 0.45): void => {
  for (let i = 0; i < pontas * 2; i++) {
    const q = (k: number): THREE.Vector3 => { const a = gira + Math.PI / 2 + (k * Math.PI) / pontas, s = k % 2 ? r * dentro : r; return V(x + Math.cos(a) * s, y + Math.sin(a) * s, 0); };
    b.corta(tri(V(x, y, 0), q(i), q(i + 1)), num);
  }
};
/** Far little houses, and a chapel. */
export const casinha = (nome: string, x: number, y: number, z: number, s: number, parede: string, igreja = false): void => peca(nome, (b) => {
  const c = (n: string, cor: string, ...p: THREE.Vector3[]): void => { b.corta(tri(...p), retalho(`${nome}.${n}`, cor)); };
  const q = (n: string, cor: string, x0: number, y0: number, x1: number, y1: number, k: number): void => c(n, cor, V(x0, y0, k), V(x1, y0, k), V(x1, y1, k), V(x0, y0, k), V(x1, y1, k), V(x0, y1, k));
  q('parede', parede, -1, 0, 1, 1.15, 0);
  c('telhado', 'telhado1', V(-1.25, 1.05, 0.05), V(1.25, 1.05, 0.05), V(0.85, 1.85, 0.05), V(-1.25, 1.05, 0.05), V(0.85, 1.85, 0.05), V(-0.85, 1.85, 0.05));
  q('porta', 'portinha', -0.22, 0, 0.22, 0.75, 0.05); q('j1', 'janela', -0.78, 0.4, -0.42, 0.78, 0.05); q('j2', 'janela', 0.42, 0.4, 0.78, 0.78, 0.05);
  if (igreja) { q('torre', parede, 0.95, 0, 1.75, 2.3, 0.06); c('ponta', 'telhado3', V(0.82, 2.25, 0.08), V(1.88, 2.25, 0.08), V(1.35, 3.2, 0.08)); q('sino', 'janela', 1.18, 1.5, 1.52, 1.95, 0.08); }
}, x, y, z);
/** The ground: a quilt lying down. */
export function chao(): void {
  const FAIXAS = [-27, -15.5, -9, -5.2, -2.6, -0.4, 1.7, 3.6, 5.6];
  const r = createRng(5), lado = 2.3, nx = 17, nz = 8, x0 = -19;
  const g = Array.from({ length: nx + 1 }, (_, i) => Array.from({ length: nz + 1 }, (_, j) => V(x0 + i * lado + (r() - 0.5) * 0.5, 0, FAIXAS[j]! + (r() - 0.5) * 0.3)));
  peca('chao', (b) => { for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const [a, c, d, e] = [g[i]![j]!, g[i + 1]![j]!, g[i + 1]![j + 1]!, g[i]![j + 1]!]; b.corta(tri(a.clone(), e.clone(), d.clone(), a.clone(), d.clone(), c.clone()), retalho(`chao.${i}.${j}`, `grama${(i * 2 + j * 3) % 5}`)); } });
}
/** A road of cloth sewn on the ground. `rua` says where its middle goes. */
export function estrada(rua: (s: number) => THREE.Vector3): void {
  peca('rua', (b) => { const n = 11; for (let i = 0; i < n; i++) { const num = retalho(`rua.${i}`, `terra${(i * 2) % 3}`); for (let k = 0; k < 8; k++) { const f = (u: number, l: number): THREE.Vector3 => { const p = rua(u), larg = 1.55 + Math.sin(u * 23) * 0.16; p.z += l * larg; return p; }; const [a, c] = [(i + k / 8) / n, (i + (k + 1) / 8) / n]; b.corta(tri(f(a, -1), f(a, 1), f(c, 1), f(a, -1), f(c, 1), f(c, -1)), num); } } });
}
const COPA = [[0, 5.6, 0, 2.9, 0.72], [2.5, 4.6, 0.8, 2, 0.8], [-2.4, 4.7, 1.1, 2.1, 0.8], [-1.1, 4.7, -2.5, 2.1, 0.78], [1.6, 4.8, -2.1, 2, 0.8], [0.3, 4.5, 2.7, 2, 0.8], [0.2, 6.8, -0.3, 1.8, 0.7]] as const;
export const arvore = (nome: string, x: number, z: number, s: number, frutas: boolean): void => peca(nome, (b) => {
  b.beam([0, -0.3, 0], [0.1 * s, 3.6 * s, 0], 0.4 * s, 'tronco', 9);
  for (const [a, c, d] of [[2, 4, 0.7], [-1.9, 4.1, 0.9]] as const) b.beam([0.1 * s, 1.9 * s, 0], [a * s, c * s, d * s], 0.17 * s, 'tronco', 7);
  COPA.forEach(([cx, cy, cz, r, flat], i) => b.corta(new THREE.IcosahedronGeometry(r * s, 4).scale(1, flat, 1).translate(cx * s, cy * s, cz * s), retalho(`${nome}.copa${i}`, `copa${(i * 2) % 5}`)));
  if (frutas) { const r = createRng(9); for (let i = 0; i < 26; i++) { const [cx, cy, cz, q, f] = COPA[i % 7]!; const a = r() * Math.PI, h = -0.35 + r() * 1.0, k = Math.sqrt(1 - h * h) * q * 1.02; b.corta(new THREE.IcosahedronGeometry(0.2 * s, 2).translate((cx + Math.cos(a) * k) * s, (cy + h * q * f * 1.02) * s, (cz + Math.sin(a) * k) * s), retalho(`${nome}.fruta${i}`, 'fruta')); } }
}, x, 0, z);
/** Little flags on a string, from `a` to `c`. */
export const varal: THREE.Mesh[] = [];
export function bandeirinhas(nome: string, a: THREE.Vector3, c: THREE.Vector3, queda: number, n: number): void {
  const b = new Tesoura(3, nome);
  const p = (u: number): THREE.Vector3 => a.clone().lerp(c, u).add(V(0, -Math.sin(u * Math.PI) * queda, 0));
  for (let i = 0; i < 40; i++) { const [q, s] = [p(i / 40), p((i + 1) / 40)]; b.beam([q.x, q.y, q.z], [s.x, s.y, s.z], 0.012, 'barbante', 4); }
  for (let i = 0; i < n; i++) { const q = p((i + 0.5) / n), w = 0.13, h = 0.36; const k = (x: number, y: number): THREE.Vector3 => V(q.x + x, q.y + y, q.z); b.corta(tri(k(-w, 0), k(w, 0), k(0, -h * 0.68), k(-w, 0), k(0, -h * 0.68), k(-w, -h), k(w, 0), k(w, -h), k(0, -h * 0.68)), retalho(`${nome}.${i}`, `bandeirinha${i % 6}`)); }
  const g = b.geometry(), pos = g.getAttribute('position');
  g.setAttribute('sway', new THREE.Float32BufferAttribute(Array.from({ length: pos.count }, (_, i) => { const u = (pos.getX(i) - a.x) / (c.x - a.x); return Math.max(0, p(u).y - pos.getY(i)) * 1.6; }), 1));
  const m = new THREE.Mesh(g, solto); m.frustumCulled = false; varal.push(m); gente.add(m);
}

/** Where the eyes, cheeks and mouth of someone are on the screen, to be embroidered. */
export function rosto(nome: string, papel: string, p: Person, palhaco = false): Record<string, unknown> {
  const cab = p.bones[BONE.head]!, k = p.rig.head;
  n.set(0, 0, 1).transformDirection(cab.matrixWorld);
  v.setFromMatrixPosition(cab.matrixWorld);
  const dist = cam.position.distanceTo(v);
  const dir = cam.position.clone().sub(v).normalize();
  return { nome, papel, dist, frente: n.dot(dir), lado: n.x, px: H / (2 * Math.tan((cam.fov * Math.PI) / 360) * dist) * p.root.scale.x, palhaco,
    olhos: [-1, 1].map((s) => tela(cab, s * 0.046 * k, 0.15 * k, 0.114 * k)), faces: [-1, 1].map((s) => tela(cab, s * 0.076 * k, 0.094 * k, 0.1 * k)), boca: [-1, 0, 1].map((s) => tela(cab, s * 0.034 * k, (s ? 0.068 : 0.056) * k, 0.113 * k)) };
}

const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
const dados = new Float32Array(W * H * 4);
const v = V(0, 0, 0), n = V(0, 0, 0);
/** Where a point of an object falls on the picture, in pixels. */
export const tela = (o: THREE.Object3D, x: number, y: number, z: number): [number, number] => { v.set(x, y, z).applyMatrix4(o.matrixWorld).project(cam); return [((v.x + 1) * W) / 2, ((1 - v.y) * H) / 2]; };
/**
 * Leaves the scene ready to be shot. `posa` puts everyone in place and `rostos` says what is to be sewn by hand.
 * A shot takes one layer of the scenery, or `tudo`.
 */
export function abre(posa: (t: number) => void, rostos: () => unknown[]): void {
  let feito = -1;
  const fotografa = async (t: number, so: string, url: string): Promise<unknown> => {
    // Steps add up, so every drawing since the start is posed, always the same ones.
    if (so === 'tudo') { const ate = Math.round(t * 8); if (ate <= feito) throw new Error('fotografe em ordem'); while (feito < ate) posa(++feito / 8); }
    gente.visible = so === 'tudo';
    for (const o of cenario.children) o.visible = so === 'tudo' || o.name.replace(/\d+$/, '') === so || o.name === so;
    cena.updateMatrixWorld(true);
    R.setRenderTarget(rt); R.setClearColor(0, 0); R.clear(); R.render(cena, cam);
    R.readRenderTargetPixels(rt, 0, 0, W, H, dados);
    await fetch(url, { method: 'POST', body: dados });
    return { rostos: rostos() };
  };
  Object.assign(window, { fotografa, CAMADAS: [...new Set(cenario.children.map((o) => o.name.replace(/\d+$/, '')))], RETALHOS, pronto: true });
}
