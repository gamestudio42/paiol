import * as THREE from 'three';
import { Figure } from '../../gente-bichos/src/feast';
import type { FigureGesture as Gesture, Role } from '../../gente-bichos/src/feast';
import { BONE } from '../../gente-bichos/src/rig';
import { buildHouse, buildPorch, FLOOR, HOUSE } from '../../../apps/game/src/world/buildings';
import { abre, arvore, bandeirinhas, casinha, cenario, chao, estrada, estrela, gente, mole, naTela, pano, parado, peca, rosto, tela, tri, V } from './palco';
import { cortaGente, relogio, retalho, veste } from './tesoura';

cortaGente();
const kit = { paint: parado, hanging: mole, glow: parado };
// The sky is a quilt from rose at the horizon to night at the top.
pano('ceu', -120, -66, 66, 8.4, -4, () => 34, 7, (i, j) => `ceu${j}.${(i * 3 + j * 5) % 4}`, 0.35);
pano('serra', -90, -52, 52, 6.5, -3, (x) => 8.4 + Math.sin(x * 0.085 + 1) * 3 + Math.sin(x * 0.21) * 1.1, 2, (i, j) => `serra${(i * 2 + j) % 4}`);
pano('morro', -52, -34, 34, 3.6, -2.5, (x) => 3.4 + Math.sin(x * 0.12 + 3.4) * 1.9 + Math.sin(x * 0.31) * 0.5, 2, (i, j) => `morro${(i * 2 + j * 3) % 5}`);
pano('mato', -26, -18, 18, 1.7, -1.5, (x) => 1.35 + Math.sin(x * 0.3 + 0.4) * 0.45 + Math.sin(x * 0.9) * 0.14, 1, (i) => `mato${(i * 2) % 5}`);

const GUIA = naTela(0.455, 0.135, -110);
// The guiding star, with its tail, and small ones around.
peca('cauda', (b) => { [['a', -0.55, 9.5], ['b', -0.36, 12.5], ['c', -0.17, 9.8]].forEach(([n, a, l]) => { const an = Math.PI - (a as number) * -1, L = l as number, c = V(Math.cos(an) * L, Math.sin(an) * L, 0), e = V(-Math.sin(an) * 1.0, Math.cos(an) * 1.0, 0); b.corta(tri(e.clone(), e.clone().negate(), c), retalho(`cauda.${n}`, 'cauda')); }); }, GUIA.x, GUIA.y, -112);
peca('estrela', (b) => { estrela(b, 0, 0, 3.6, retalho('estrela.a', 'ouro'), 8, 0, 0.5); }, GUIA.x, GUIA.y, -110);
peca('estrela.miolo', (b) => { estrela(b, 0, 0, 1.75, retalho('estrela.b', 'branco'), 8, 0.2, 0.55); }, GUIA.x, GUIA.y, -109);
([[0.05, 0.09, 1], [0.13, 0.2, 0.7], [0.21, 0.07, 0.9], [0.27, 0.19, 0.7], [0.35, 0.07, 0.8], [0.385, 0.27, 0.65], [0.545, 0.22, 0.75], [0.59, 0.07, 0.95], [0.68, 0.06, 0.7], [0.62, 0.155, 0.6]] as const).forEach(([x, y, r], i) => { const p = naTela(x, y, -110); peca(`estrelinha${i}`, (b) => estrela(b, 0, 0, r, retalho(`estrelinha${i}`, i % 3 ? 'ouro' : 'branco'), 5, i * 0.7, 0.48), p.x, p.y, -110); });

// Neighbours on the hills: a few little houses and a chapel.
casinha('vizinha1', -13.4, 2.6, -51, 1, 'cal');
casinha('vizinha2', 1.2, 4.1, -51, 1, 'cal', true);
casinha('vizinha3', -3.6, 1.35, -25.5, 1, 'parederosa');

// The yard, with a road of earth.
chao();
estrada((s) => V(-13 + s * 16.2, 0.012, -3.9 + 5.0 * Math.min(1, s * 1.02) ** 0.9 - 0.5 * Math.sin(s * Math.PI)));
// Trees, with the crowns of the mango tree of the game, one cloth for each lobe.
arvore('mangueira', -7.3, -9.5, 0.62, true);
arvore('arvore2', 0.6, -20, 0.5, false);

// The house of the family, with its porch.
const CASA = { x: 6.35, z: -4.3, turn: -0.62, w: 7.2, d: 5 };
const dress = { roof: 'tile', wall: 'parede', trim: '#2f6fb0', stoves: [{ x: 1.7, z: -0.8 }], cuts: [], curtains: false, blooms: true } as const;
const LARG = 7.2;
peca('casa', (b) => {
  buildHouse(b, CASA.w, CASA.d, { front: [{ from: -LARG / 2, to: LARG / 2, porch: true }] }, dress);
  b.at(0, 0, CASA.d / 2 + 1.05, 0, () => buildPorch(b, LARG, FLOOR + HOUSE.h, -0.55, '#2f6fb0', 'tile'));
}, CASA.x, 0, CASA.z, CASA.turn);
// Little flags from the mango tree to the porch.
const canto = (x: number, y: number, z: number): THREE.Vector3 => V(CASA.x + x * Math.cos(CASA.turn) + z * Math.sin(CASA.turn), y, CASA.z - x * Math.sin(CASA.turn) + z * Math.cos(CASA.turn));
bandeirinhas('varal1', V(-7.6, 4.3, -1.6), canto(-LARG / 2 + 0.14, 2.75, CASA.d / 2 + 2), 0.8, 20);

// ---------- people ----------
interface Pessoa { f: Figure; nome: string; back: number; side: number; turn: number; gesto: Gesture; danca?: number; fixo?: readonly [number, number, number] }
const pessoas: Pessoa[] = [];
const poe = (role: Role, back: number, side: number, turn: number, gesto: Gesture, more: { danca?: number; variant?: number; fixo?: readonly [number, number, number] } = {}): void => {
  const nome = `p${pessoas.length}`;
  const f = new Figure(role, kit, more.variant ?? 0);
  veste(f.root, nome, (m) => (m.geometry.getAttribute('sway') ? mole : parado));
  // The flag of the kings moves in one piece, so what is painted on it stays on it.
  f.root.traverse((o) => { const g = (o as THREE.Mesh).geometry, a = g?.getAttribute('sway'), q = g?.getAttribute('position'); if (a) for (let k = 0; k < a.count; k++) a.setX(k, (1.95 - q!.getY(k)) * 0.9); });
  gente.add(f.root);
  pessoas.push({ f, nome, back, side, turn, gesto, danca: more.danca, fixo: more.fixo });
};
poe('flag-bearer', 0, 0, 0.4, 'flag');
poe('master', 1.2, 0.6, 0.85, 'play');
poe('violeiro', 0.95, -0.95, 0.8, 'play');
poe('lantern-man', 0.1, -1.7, 0.9, 'flag');
poe('accordion', 2.85, 0.35, 0.8, 'squeeze');
poe('second-viola', 2.1, -1.15, 0.9, 'play');
poe('drummer', 3.75, 0.6, 0.75, 'beat');
poe('tambourine', 3.3, -1.0, 0.85, 'shake');
poe('lantern-man', 4.7, -0.6, 0.95, 'flag', { variant: 1 });
poe('red-clown', 1.95, 2.05, 0.35, 'dance', { danca: 0 });
poe('yellow-clown', 5.2, 1.5, 0.5, 'dance', { danca: 2.1 });
poe('green-clown', 3.35, 2.2, 0.15, 'dance', { danca: 4.2 });
// The family, on the porch: they come out when they hear the violas.
const naVaranda = (x: number, z: number): readonly [number, number, number] => { const c = Math.cos(CASA.turn), s = Math.sin(CASA.turn); return [CASA.x + x * c + z * s, FLOOR, CASA.z - x * s + z * c]; };
poe('cook', 0, 0, CASA.turn + 0.1, 'clap', { fixo: naVaranda(-0.75, 3.7) });
poe('candle-child', 0, 0, CASA.turn + 0.2, 'candle', { fixo: naVaranda(-0.15, 4.05) });
poe('farmer', 0, 0, CASA.turn + 0.1, 'stand', { fixo: naVaranda(0.75, 3.3), variant: 1 });

const FIM = 9.2, PASSO = 1.5;
/** How far the flag still has to go, in metres, and how much they are walking. */
function falta(t: number): readonly [number, number] {
  const freia = 0.9, u = FIM - t;
  if (u <= 0) return [0, 0];
  if (u < freia) return [(PASSO * u * u) / (2 * freia), u / freia];
  return [PASSO * (u - freia / 2), 1];
}
const chegada = V(1.15, 0, 0.55);
const rumo = V(0.93, 0, 0.36).normalize(), lado = V(-rumo.z, 0, rumo.x);
function posa(t: number): void {
  relogio.value = t;
  const [d, anda] = falta(t);
  pessoas.forEach((p, i) => {
    const tt = t + i * 0.13;
    if (p.fixo) {
      const [x, y, z] = p.fixo, k = Math.min(1, Math.max(0, (t - 7.2 - (i - 12) * 0.35) / 0.9));
      const c = Math.cos(CASA.turn), s = Math.sin(CASA.turn);
      p.f.root.visible = k > 0; // they come from the door behind
      p.f.root.position.set(x - s * (1 - k) * 1.3, y, z - c * (1 - k) * 1.3);
      p.f.root.rotation.y = p.turn;
      p.f.pose(p.gesto, tt, k < 1 ? 0.8 : 0, 1.3);
      return;
    }
    const q = chegada.clone().addScaledVector(rumo, -d - p.back).addScaledVector(lado, p.side);
    let turn = p.turn + (Math.atan2(rumo.x, rumo.z) - p.turn) * 0.55 * anda;
    if (p.danca !== undefined) { const a = t * 1.3 + p.danca; q.x += Math.sin(a) * 0.28; q.z += Math.cos(a) * 0.16; turn += Math.sin(a * 1.0) * 0.55; }
    p.f.root.position.copy(q);
    p.f.root.rotation.y = turn;
    p.f.pose(p.gesto, tt, p.danca !== undefined ? anda * 0.5 : anda, PASSO * Math.max(0.35, anda));
  });
}

abre(posa, () => pessoas.filter((p) => p.f.root.visible).map((p) => {
  const cintura = p.f.person.rig.waist, peito = p.f.person.bones[BONE.chest]!;
  const luz = p.f.role === 'lantern-man' ? tela(peito, 0, 1.18 - cintura, 0.6) : p.f.role === 'candle-child' ? tela(peito, 0, 0.52 - cintura, 0.36) : null;
  return { ...rosto(p.nome, p.f.role, p.f.person, p.f.role.includes('clown')), luz };
}));
