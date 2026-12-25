import * as THREE from 'three';
import { Beast } from '../../gente-bichos/src/beast';
import type { BeastOptions } from '../../gente-bichos/src/beast';
import { LIMB } from '../../gente-bichos/src/beast-body';
import { Bird } from '../../gente-bichos/src/bird';
import type { BeastKind } from '../../gente-bichos/src/coats';
import type { Gesture } from '../../gente-bichos/src/gestures';
import type { Look } from '../../gente-bichos/src/looks';
import { Person } from '../../gente-bichos/src/person';
import { villageChapel } from '../../pecas-festa/src/churches';
import { VILLAGE } from '../../pecas-novas/src/village';
import { buildSpout } from '../../../apps/game/src/world/yard';
import { abre, cam, casinha, chao, estrada, estrela, gente, naTela, pano, parado, peca, rosto, tela, V } from './palco';
import { cortaBicho, cortaGente, relogio, retalho, Tesoura, veste } from './tesoura';

cortaGente();
// ---------- a clear morning over the largo ----------
pano('ceu', -120, -66, 66, 8.4, -4, () => 34, 7, (i, j) => `dia${j}.${(i * 3 + j * 5) % 4}`, 0.35);
pano('serra', -90, -52, 52, 6.5, -3, (x) => 7.6 + Math.sin(x * 0.08 + 3.6) * 3 + Math.sin(x * 0.23) * 1.1, 2, (i, j) => `serra${(i * 2 + j) % 4}`);
pano('morro', -52, -34, 34, 3.6, -2.5, (x) => 3.2 + Math.sin(x * 0.13 + 0.6) * 1.8 + Math.sin(x * 0.31) * 0.5, 2, (i, j) => `morro${(i * 2 + j * 3) % 5}`);
pano('mato', -26, -18, 18, 1.7, -1.5, (x) => 1.3 + Math.sin(x * 0.3 + 2) * 0.4 + Math.sin(x * 0.9) * 0.14, 1, (i) => `mato${(i * 2) % 5}`);
const SOL = naTela(0.29, 0.2, -110);
peca('sol', (b) => estrela(b, 0, 0, 5.2, retalho('sol.raios', 'ouro'), 14, 0, 0.66), SOL.x, SOL.y, -110);
peca('sol.miolo', (b) => b.corta(new THREE.CircleGeometry(2.7, 40), retalho('sol.miolo', 'miolo')), SOL.x, SOL.y, -109);
([[0.13, 0.13, 1], [0.44, 0.1, 0.85], [0.6, 0.2, 1.15]] as const).forEach(([x, y, s], i) => {
  const p = naTela(x, y, -108);
  peca(`nuvem${i}`, (b) => { for (const [cx, cy, r] of [[-3.4, 0, 1.5], [-1.4, 0.8, 2], [1, 1.1, 2.3], [3.1, 0.1, 1.6], [0, -0.3, 1.5]] as const) b.corta(new THREE.CircleGeometry(r * s, 28).translate(cx * s, cy * s, 0), retalho(`nuvem${i}`, `nuvem${i % 2}`)); }, p.x, p.y, -108);
});
casinha('vizinha1', 7.4, 3.3, -51, 1, 'cal');
casinha('vizinha2', -8.6, 3.5, -51, 1, 'parederosa');
chao();
// The road comes from the right, where the troop comes from.
estrada((s) => V(12.5 - s * 18.5, 0.012, -2.2 + 3.3 * s - 0.4 * Math.sin(s * Math.PI)));

// ---------- the largo ----------
/** Draws what stands still of a piece made for the game. */
const pronta = (parts: readonly { draw?: (b: Tesoura) => void; night?: boolean }[], b: Tesoura): void => { for (const p of parts) if (!p.night) p.draw?.(b); };
type Partes = Parameters<typeof pronta>[0];
peca('capela', (b) => {
  const [corpo, , sino] = villageChapel.parts(0) as Partes;
  corpo!.draw!(b);
  b.at(3.05, 4.02, 2.6, 0, () => sino!.draw!(b));
}, -0.7, 0, -13.5, 0.14);
const rua = (nome: string, style: number, x: number, z: number, turn: number): void => peca(nome, (b) => pronta(VILLAGE['town-house'].parts({ season: 'leaves', style, seed: 1 }) as Partes, b), x, 0, z, turn);
rua('casario1', 3, -8.6, -12.5, 0.4);
rua('casario2', 0, -6.9, -5.6, 0.62);
peca('cruzeiro', (b) => {
  b.box(1.7, 0.24, 1.7, '#a59b8c', 0, 0.12, 0).box(1.1, 0.24, 1.1, '#8f877b', 0, 0.36, 0);
  b.box(0.2, 3.5, 0.2, 'cruz', 0, 2.2, 0).box(1.5, 0.2, 0.18, 'cruz', 0, 3.1, 0);
  // Ribbons and paper flowers, as on the day of the holy cross.
  b.ball(0.2, '#e2476a', 0, 3.1, 0.14, [1, 1, 0.5]).ball(0.13, '#f0c23b', -0.62, 3.1, 0.12, [1, 1, 0.5]).ball(0.13, '#f0c23b', 0.62, 3.1, 0.12, [1, 1, 0.5]);
  for (const [x, l, c] of [[-0.42, 0.8, '#2f6fb0'], [0.42, 0.95, '#d8342b']] as const) b.box(0.1, l, 0.03, c, x, 3.02 - l / 2, 0.12);
}, -3.75, 0, -9.6, 0.1);
peca('figueira', (b) => {
  const s = 0.7;
  b.beam([0, -0.3, 0], [0.1, 3.4 * s, 0], 0.5, 'tronco', 10);
  for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.3; b.beam([Math.cos(a) * 0.95, -0.1, Math.sin(a) * 0.95], [Math.cos(a) * 0.25, 1.2, Math.sin(a) * 0.25], 0.16, 'tronco', 6); }
  for (const [x, y, z] of [[2.7, 4.5, 0.5], [-2.6, 4.7, 1], [0.4, 4.5, 2.7]] as const) b.beam([0.07, 1.6 * s, 0], [x * s, y * s, z * s], 0.2, 'tronco', 7);
  ([[0, 6.2, 0, 3.2, 0.62], [3.4, 5.1, 0.6, 2.4, 0.66], [-3.2, 5.3, 1.2, 2.5, 0.66], [-1.7, 5.2, -3.1, 2.4, 0.66], [2.1, 5.4, -2.8, 2.3, 0.66], [0.5, 5, 3.4, 2.4, 0.66], [0.2, 7.5, -0.2, 2, 0.6], [-3.9, 4.6, 3, 1.5, 0.75], [-1.5, 6.5, 2.9, 1.7, 0.75], [2.6, 6.6, 2.4, 1.6, 0.75], [2.7, 4.4, 3.9, 1.5, 0.75]] as const)
    .forEach(([x, y, z, r, flat], i) => b.corta(new THREE.IcosahedronGeometry(r * s, 4).scale(1, flat * 1.15, 1).translate(x * s, y * s, z * s), retalho(`figueira.copa${i}`, `copa${[1, 4, 3, 2, 0, 1, 2, 2, 3, 0, 4][i]}`)));
  // The bench of boards around the trunk.
  for (let i = 0; i < 8; i++) b.at(0, 0, 0, (i * Math.PI) / 4, () => { b.box(1.04, 0.08, 0.4, '#b98a55', 0, 0.46, 1.28).box(0.12, 0.44, 0.34, '#6d4a28', 0, 0.2, 1.27); });
}, 5.5, 0, -7.2);
peca('bica', buildSpout, 2.7, 0, -5.4, -0.25);

// ---------- who comes and who waits ----------
interface Ator { raiz: THREE.Object3D; nome: string; move(t: number): void; rosto(): Record<string, unknown> }
const atores: Ator[] = [];
const novo = (): string => `p${atores.length}`;
const longe = (o: THREE.Object3D): number => cam.position.distanceTo(o.getWorldPosition(V(0, 0, 0)));

const FIM = 10.4, PASSO = 1.3;
/** How far the troop still has to go, in metres, and how much it is walking. */
function falta(t: number): readonly [number, number] {
  const freia = 0.9, u = FIM - t;
  if (u <= 0) return [0, 0];
  if (u < freia) return [(PASSO * u * u) / (2 * freia), u / freia];
  return [PASSO * (u - freia / 2), 1];
}
const pouso = V(-1.2, 0, 0.45), rumo = V(-0.98, 0, 0.2).normalize(), lado = V(rumo.z, 0, -rumo.x), PROA = Math.atan2(rumo.x, rumo.z);
const naFila = (t: number, atras: number, ao = 0): THREE.Vector3 => pouso.clone().addScaledVector(rumo, -falta(t)[0] - atras).addScaledVector(lado, ao);
const suave = (x: number): number => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };

function pessoa(look: Look, mood: number, tool: 'goad' | null, move: (p: Person, t: number) => void): void {
  const nome = novo(), p = new Person(look, mood);
  if (tool) p.hold(tool);
  veste(p.root, nome, () => parado);
  gente.add(p.root);
  atores.push({ raiz: p.root, nome, move: (t) => move(p, t), rosto: () => rosto(nome, look.beard ?? '', p) });
}
function bicho(kind: BeastKind, options: BeastOptions, mood: number, olho: readonly [number, number, number], move: (b: Beast, t: number) => void): void {
  const nome = novo(), b = cortaBicho(() => new Beast(kind, options, mood));
  veste(b.root, nome, () => parado);
  gente.add(b.root);
  const cab = b.bones[LIMB.head]!;
  atores.push({ raiz: b.root, nome, move: (t) => move(b, t), rosto: () => {
    // Only the eye on the side that shows.
    const dela = cam.position.clone().sub(cab.getWorldPosition(V(0, 0, 0))), x = V(1, 0, 0).transformDirection(cab.matrixWorld);
    const s = Math.sign(x.dot(dela));
    return { nome, papel: kind, dist: longe(b.root), frente: 1, px: kind === 'dog' ? 130 : 260, olhos: [tela(cab, s * olho[0], olho[1], olho[2])], faces: [], boca: null };
  } });
}
/** What stands on the ground and comes out of nowhere, as if just sewn. */
function coisa(tam: number, quando: number, x: number, y: number, z: number, turn: number, draw: (b: Tesoura) => void): void {
  const nome = novo(), b = new Tesoura(7, nome);
  draw(b);
  const m = new THREE.Mesh(b.geometry(), parado);
  m.frustumCulled = false;
  m.position.set(x, y, z);
  m.rotation.y = turn;
  gente.add(m);
  atores.push({ raiz: m, nome, move: (t) => { const k = (t - quando) / 0.5; m.visible = k > 0; m.scale.setScalar(tam * (k >= 1 ? 1 : Math.max(0.01, suave(k) * (1 + 0.35 * Math.sin(Math.max(0, k) * Math.PI))))); }, rosto: () => ({ nome, papel: 'coisa', dist: longe(m), frente: 0, px: 1, olhos: [], faces: [], boca: null }) });
}

// The muleteer, his mules and the boy who minds the last one.
const TROPEIRO: Look = { body: 'man', skin: '#a9744c', hair: '#2a1c14', cut: 'side', beard: 'moustache', top: '#8fc0e0', sleeves: 'rolled', bottom: '#5a4632', legs: 'long', vest: '#7a3b52', kerchief: '#d8342b', belt: '#5a3420', hat: { color: '#6b4a30', kind: 'felt', band: '#f0c23b' }, feet: 'boots' };
const MENINO: Look = { body: 'man', skin: '#6f4529', hair: '#1f1712', cut: 'crop', scale: 0.86, girth: 0.92, top: '#f0c23b', sleeves: 'rolled', bottom: '#4b6079', legs: 'rolled', braces: '#7a4a28', hat: { color: '#e2c88c', kind: 'straw', band: '#1c8a7a' }, nose: 'broad' };
pessoa(TROPEIRO, 2, null, (p, t) => {
  const [, anda] = falta(t);
  p.root.position.copy(naFila(t, 0));
  p.root.rotation.y = PROA + (-0.75 - PROA) * suave((t - FIM) / 0.6);
  if (anda > 0.25) p.pose('walk', t, { pace: PASSO * anda }); else p.pose(t < FIM + 1.5 ? 'wave' : 'talk', t);
});
const OLHO_MULA = [0.085, 0, 0.095] as const;
([[2.0, 0, ['baskets', 'madrinha']], [4.15, 1, ['chests']], [6.3, 3, ['baskets']]] as const).forEach(([atras, coat, gear], i) => bicho('mule', { coat, gear }, i * 1.7, OLHO_MULA, (b, t) => {
  const [, anda] = falta(t);
  b.root.position.copy(naFila(t, atras));
  b.root.rotation.y = PROA;
  b.pose(anda > 0.25 ? 'walk' : i === 1 && t > FIM + 0.5 ? 'graze' : 'stand', t, PASSO * Math.max(0.4, anda));
}));
pessoa(MENINO, 5, 'goad', (p, t) => {
  const [, anda] = falta(t);
  p.root.position.copy(naFila(t, 5.35, 1.15));
  p.root.rotation.y = PROA + (-0.35 - PROA) * suave((t - FIM) / 0.6);
  p.pose(anda > 0.25 ? 'walk' : 'stand', t, { pace: PASSO * Math.max(0.4, anda), step: anda > 0.25 ? 1 : 0 });
});
bicho('dog', { coat: 0 }, 2, [0.045, 0.034, 0.083], (b, t) => {
  const [, anda] = falta(t);
  b.root.position.copy(naFila(t, 2.95, 1.2));
  b.root.rotation.y = PROA + 0.35 * suave((t - FIM) / 0.6);
  b.pose(anda > 0.25 ? 'walk' : 'sit', t, PASSO * Math.max(0.4, anda));
});

// The people of the place, who hear the bell and come to see.
const povo = (look: Look, mood: number, sai: number, passo: number, x: number, z: number, turn: number, gesto: Gesture): void => pessoa(look, mood, null, (p, t) => {
  const alvo = V(x, 0, z), de = V(-8.4, 0, z - 0.7), caminho = alvo.clone().sub(de), resta = Math.max(0, caminho.length() - Math.max(0, t - sai) * passo);
  const anda = resta > 0;
  p.root.visible = t > sai;
  p.root.position.copy(alvo).addScaledVector(caminho.clone().normalize(), -resta);
  const chegou = sai + caminho.length() / passo, frente = Math.atan2(caminho.x, caminho.z);
  p.root.rotation.y = frente + (turn - frente) * suave((t - chegou) / 0.5);
  if (anda) p.pose('walk', t, { pace: passo }); else p.pose(gesto, t);
});
povo({ body: 'child', skin: '#6f4529', hair: '#1f1712', cut: 'crop', scale: 0.74, top: '#d8342b', sleeves: 'short', bottom: '#5d6b46', legs: 'knee', nose: 'broad' }, 1, 5.4, 2.1, -2.1, 0.95, 0.95, 'wave');
povo({ body: 'child', skin: '#a9744c', hair: '#2a1c14', cut: 'braids', scale: 0.8, top: '#f6efe0', sleeves: 'short', bottom: '#f0c23b', skirt: 0.4, flower: '#e2476a' }, 4, 5.9, 2.0, -3.65, 0.9, 0.75, 'clap');
povo({ body: 'woman', skin: '#8a5a3a', hair: '#1f1712', cut: 'bun', top: '#f6efe0', sleeves: 'rolled', collar: 'round', bottom: '#2f6fb0', skirt: 0.6, scarf: { color: '#f0c23b', kind: 'turban' }, apron: '#f0d9a0', earrings: '#e6b04a', nose: 'broad', girth: 1.08 }, 3, 5.6, 1.45, -2.95, -0.3, 0.9, 'talk');
povo({ body: 'man', skin: '#c08a62', hair: '#4a2f1e', cut: 'side', beard: 'goatee', top: '#a8cfa0', sleeves: 'rolled', bottom: '#6b5a48', legs: 'rolled', belt: '#5a3420', hat: { color: '#e2c88c', kind: 'straw', band: '#a3392c' } }, 6, 6.2, 1.4, -4.1, -0.5, 0.8, 'stand');
povo({ body: 'woman', skin: '#8a5a3a', hair: '#e9e4da', cut: 'bun', old: true, scale: 0.97, top: '#fbf4e4', sleeves: 'long', bottom: '#3f7f5a', skirt: 0.6, shawl: '#e9a9a0', scarf: { color: '#f6efe0', kind: 'turban' } }, 7, 6.6, 1.3, -4.95, 0.1, 0.85, 'clap');

// What he sells, on a cloth: iron pots, rolls of chita and sacks of salt.
const BANCA = V(-3.5, 0, 1.85), GIRO = 0.12, MESA = 0.4;
const naBanca = (quando: number, draw: (b: Tesoura) => void, y = MESA): void => coisa(0.86, quando, BANCA.x, y * 0.86, BANCA.z, GIRO, draw);
naBanca(11, (b) => {
  for (const x of [-1, 1]) for (const z of [-0.35, 0.35]) b.box(0.08, MESA, 0.08, '#6d4a28', x, MESA / 2, z);
  b.box(2.5, 0.04, 1.0, 'toalha', 0, MESA + 0.02, 0).box(2.5, 0.26, 0.03, 'barra', 0, MESA - 0.1, 0.5);
}, 0);
naBanca(11.4, (b) => { for (const [x, z, r] of [[-0.98, 0.05, 0.2], [-0.62, -0.2, 0.15], [-0.56, 0.24, 0.12]] as const) b.ball(r, 'ferro', x, 0.05 + r * 0.8, z, [1, 0.8, 1], 2).add(new THREE.CylinderGeometry(r * 0.95, r * 0.95, 0.04, 14).translate(x, 0.07 + r * 1.4, z), 'ferroclaro'); });
naBanca(11.7, (b) => { for (let i = 0; i < 4; i++) b.beam([-0.15 + i * 0.21, 0.14, -0.34], [-0.15 + i * 0.21, 0.14, 0.38], 0.1, `rolo${i}`, 12); for (let i = 0; i < 3; i++) b.beam([-0.04 + i * 0.21, 0.31, -0.32], [-0.04 + i * 0.21, 0.31, 0.36], 0.1, `rolo${(i + 2) % 5}`, 12); });
naBanca(12, (b) => { for (const [x, z] of [[0.8, -0.12], [1.05, 0.18]] as const) b.ball(0.2, 'saco', x, 0.22, z, [0.9, 1.15, 0.9], 2).ball(0.08, 'branco', x, 0.45, z, [1.3, 0.6, 1.3], 1); });

// Hens of the largo, by the road.
([['hen', 3.05, 2.1, -1.2, 0], ['rooster', 0.75, 2.05, 0.9, 1], ['hen', -0.35, 2.2, 1.3, 2]] as const).forEach(([kind, x, z, turn, k]) => {
  const nome = novo(), b = cortaBicho(() => new Bird(kind, k, k * 1.3));
  veste(b.root, nome, () => parado);
  b.root.scale.multiplyScalar(1.15);
  gente.add(b.root);
  atores.push({ raiz: b.root, nome, move: (t) => { b.root.visible = t > 2.6 + k * 0.25; b.root.position.set(x, 0, z); b.root.rotation.y = turn + Math.sin(t * 0.6 + k * 2) * 0.35; b.pose(Math.sin(t * 0.9 + k * 2) > -0.3 ? 'peck' : 'stand', t); }, rosto: () => ({ nome, papel: kind, dist: longe(b.root), frente: 0, px: 1, olhos: [], faces: [], boca: null }) });
});

abre((t) => { relogio.value = t; for (const a of atores) a.move(t); }, () => atores.filter((a) => a.raiz.visible).map((a) => a.rosto()));
