# Os panos da cena. As estampas sao as mesmas dos menus (tecidos/), mais algumas de noite, mato e roupa.
import os, re, numpy as np, cv2
from roteiro import CENA
AQUI = os.path.abspath(os.path.dirname(__file__) + '/..')
hexa = lambda h: np.array([int(h[i:i+2], 16) for i in (1, 3, 5)], np.float32)
_abre = lambda n: cv2.imread(f'{AQUI}/tecidos/{n}.png')[..., ::-1].astype(np.float32)
def liso(c): return np.broadcast_to(hexa(c), (64, 64, 3)).copy()
def poa(a, b, passo=40, r=8, n=640):
    y, x = np.mgrid[0:n, 0:n].astype(np.float32); d = 1e9
    for o in (0, passo / 2): d = np.minimum(d, np.hypot((x + o) % passo - passo / 2, (y + o) % passo - passo / 2))
    m = np.clip(r + .5 - d, 0, 1)[..., None]; return hexa(a) * (1 - m) + hexa(b) * m
def xadrez(a, b, q=20, n=640):
    k = ((np.arange(n) // q) % 2).astype(np.float32); m = ((k[:, None] + k[None]) / 2)[..., None]; return hexa(a) * (1 - m) + hexa(b) * m
def listra(cs, q=16, n=640): k = (np.arange(n) // q) % len(cs); return np.broadcast_to(np.stack([hexa(c) for c in cs])[k][None], (n, n, 3)).copy()
def chita(fundo, flor=None, base='azul', de='#1f4f9c', mistura=0.):
    """outra cor de fundo para a chita azul; `mistura` apaga as flores no fundo, para o que fica longe"""
    a = _abre(base); f = hexa(de); d = np.abs(a - f).max(-1); m = np.clip(d / 60, 0, 1)[..., None]
    o = hexa(fundo) * (1 - m) + a * m; return o * (1 - mistura) + hexa(fundo) * mistura
E = {n: _abre(n) for n in ('rosa', 'vermelha', 'azul', 'amarela', 'clara', 'xadrez', 'xverde', 'poa', 'poazul', 'poamar', 'listra', 'verde', 'pink', 'claro')}
E.update(chitaverde=chita('#14705f'), chitanoite=chita('#1b478f', mistura=.45), chitamato=chita('#2c7a5a', mistura=.45), chitavinho=chita('#7a1f4c', mistura=.3), chitacopa=chita('#1d6b4c', mistura=.12))
# nome do pano -> (estampa, escala). Quem nao esta aqui sai liso, na cor do modelo.
P = {}
CEU = [['#ffd564', '#ffdc7c', '#ffce55', '#ffd76c'], ['#ffc04f', '#ffc95e', '#ffb648', '#ffc356'], ['#ff9a4a', '#ffa558', '#f98e43', '#ffa04f'], ['#f4776b', '#f98579', '#ec6a68', '#f77fa3'], ['#7a68b4', '#8672be', '#6e60ab', '#8a6fb5'], ['#3a62b0', '#436cba', '#325aa6', '#4a70b8'], ['#1f4f9c', '#2857a5', '#1b478f', '#234f99']]
CLARO = lambda c, k: '#%02x%02x%02x' % tuple(int(v) for v in np.clip(hexa(c) + (255 - hexa(c)) * k, 0, 255))
for j, l in enumerate(CEU):
    for i, c in enumerate(l): E[f'ceu{j}.{i}'] = liso(c) if i in (0, 2) else poa(c, CLARO(c, .22), 44, 6) if i == 1 else xadrez(c, CLARO(c, .1), 26); P[f'ceu{j}.{i}'] = (f'ceu{j}.{i}', 1)
P['ceu6.0'] = P['ceu5.0'] = ('chitanoite', .5)
def tons(nome, cs, esc=.8):
    for i, (c, t) in enumerate(cs):
        n = f'{nome}{i}'; E[n] = liso(c) if t == 'l' else poa(c, CLARO(c, .28), 40, 6) if t == 'p' else xadrez(c, CLARO(c, .2), 22) if t == 'x' else listra([c, CLARO(c, .12)], 18) if t == 's' else E[t]
        P[n] = (n, esc)
tons('serra', [('#3f7fa6', 'l'), ('#38749b', 'p'), ('#4a8bb0', 'x'), ('#3f7aa3', 's')])
tons('morro', [('#2f8a78', 'p'), ('#3a9a82', 'l'), ('#27796d', 'x'), ('#44a287', 's'), ('', 'chitamato')], .6)
tons('mato', [('#1f6d55', 'l'), ('#277d5c', 'p'), ('#1a6150', 'x'), ('#2f8a62', 'l'), ('', 'chitaverde')], .45)
tons('grama', [('#8dbb5a', 'l'), ('#7fb055', 'p'), ('#99c465', 'x'), ('#86b55f', 's'), ('#76a850', 'l')], 1)
tons('terra', [('#d99a6c', 'l'), ('#e2a878', 'p'), ('#d08e62', 's')], 1)
tons('copa', [('', 'chitacopa'), ('#2f8f57', 'p'), ('#267c4d', 'x'), ('', 'chitaverde'), ('#3b9c5d', 'l')], .55)
tons('telhado', [('', 'vermelha'), ('#d4553f', 'p'), ('#c9443c', 'l'), ('#de6a4b', 'x'), ('', 'poa')], .5)
tons('bandeirinha', [('', 'rosa'), ('', 'poamar'), ('', 'poazul'), ('', 'vermelha'), ('', 'xverde'), ('', 'clara')], .22)
for n, c in dict(ouro='#ffd04a', branco='#fff6e2', cauda='#ffb4c8', cal='#fff1e2', parederosa='#ffb9c9', portinha='#8a3a5e', janela='#ffcf52', fruta='#ff9b3d', tronco='#8a5638', barbante='#fff1e2').items(): E[n] = liso(c); P[n] = (n, 1)
E['parede'] = poa('#ffe3e2', '#ffd0d6', 56, 5); P['parede'] = ('parede', 1)
E['madeira'] = listra(['#c98d57', '#c08350'], 10); P['madeira'] = ('madeira', .8); E['madeiravelha'] = listra(['#a98a68', '#9e7f5e'], 10); P['madeiravelha'] = ('madeiravelha', .8)
E['pedra'] = poa('#a58ea0', '#b7a2b0', 30, 6); P['pedra'] = ('pedra', .8); E['telha'] = liso('#c4503f'); P['telha'] = ('telha', 1)
E['palha'] = xadrez('#f0d493', '#dfbb70', 10); E['noitinha'] = liso('#4b2a52')
# roupa e coisas da gente, pela cor do modelo do jogo
GENTE = {'#f6efe0': ('clara', .2), '#8fc0e0': ('azulclaro', .3), '#f0d9a0': ('cremepoa', .3), '#e9a9a0': ('xadrez', .32), '#a8cfa0': ('xverde', .4), '#d8342b': ('vermelha', .2), '#f0c23b': ('amarela', .2), '#3f7f5a': ('chitaverde', .2), '#e2476a': ('rosa', .2), '#2f6fb0': ('azul', .2), '#e2c88c': ('palha', .4), '#7a3b52': ('poa', .3), '#fbf4e4': ('branco', 1), '#1c8a7a': ('chitaverde', .2), '#4b6079': ('jeans', .5), '#5a4632': ('sarja', .5), '#6b5a48': ('sarja2', .5), '#5d6b46': ('sarja3', .5)}
E['azulclaro'] = poa('#8ccbe6', '#f2fbff', 40, 8); E['cremepoa'] = poa('#ffdf94', '#e2487c', 44, 6)
for n, c in dict(jeans='#40639a', sarja='#7a4a58', sarja2='#8a5a3c', sarja3='#4d7a55').items(): E[n] = listra([c, CLARO(c, .1)], 10)
CHAPA = {'#2b2422': '#4a1226', '#33251b': '#4a1226', '#1f1712': '#38202a', '#2e2433': '#ffcf52', '#f3e6c4': '#fff0cf', '#d8342b': '#d92b48', '#f0c23b': '#ffd04a', '#e2476a': '#e2487c', '#2f6fb0': '#2f6fb0', '#1c8a7a': '#1c9384', '#3f7f5a': '#1c9384', '#fbf4e4': '#fff8ec', '#f6efe0': '#fff1e6', '#5f9a38': '#3b9c5d', '#4f8a3a': '#3b9c5d', '#6d4a28': '#8a4a3c'}
# ---------- so do tropeiro: manha no largo, pelo das mulas e o que ele traz ----------
if CENA == 'tropeiro':
    DIA = [['#ffe3a8', '#ffeabd', '#ffdc98', '#ffe6b2'], ['#ffd0a6', '#ffdab6', '#fbd9b0', '#ffc9b0'], ['#cfe6e6', '#dcefec', '#c3e0e6', '#d6eaea'], ['#a6d3e8', '#b4dbec', '#9bcbe4', '#aed8ea'], ['#7fbbe0', '#8ec5e5', '#74b2da', '#86c0e2'], ['#5b9fd4', '#6aaadb', '#5296cc', '#63a5d8'], ['#3f82c4', '#4c8dcc', '#3878ba', '#4688c8']]
    for j, l in enumerate(DIA):
        for i, c in enumerate(l): E[f'dia{j}.{i}'] = liso(c) if i in (0, 2) else poa(c, CLARO(c, .35), 44, 6) if i == 1 else xadrez(c, CLARO(c, .2), 26); P[f'dia{j}.{i}'] = (f'dia{j}.{i}', 1)
    P['dia6.0'] = P['dia5.2'] = ('azul', .5)
    P.update(miolo=('amarela', .6), nuvem0=('nuvem0', 1), nuvem1=('nuvem1', 1), cruz=('cruz', 1), toalha=('toalha', .5), barra=('vermelha', .3), ferro=('ferro', 1), ferroclaro=('ferroclaro', 1), saco=('saco', .5),
        rolo0=('vermelha', .22), rolo1=('azul', .22), rolo2=('amarela', .22), rolo3=('verde', .22), rolo4=('rosa', .22))
    E.update(nuvem0=poa('#fffaf2', '#f3e9f2', 50, 7), nuvem1=xadrez('#fffaf2', '#f6eee6', 24), cruz=listra(['#7a4632', '#84503a'], 10), toalha=xadrez('#fff3dc', '#f6b7a4', 24), ferro=poa('#4a3a4c', '#5d4b60', 40, 5), ferroclaro=liso('#7b687e'), saco=xadrez('#f6e8cc', '#e6d2ac', 10))
    # paredes caiadas e coloridas, com estampa miuda
    for h, a, b in (('#f5ecd9', '#fff4e2', '#ffe2d0'), ('#f3dfb4', '#ffe7ae', '#ffd98c'), ('#efc44a', '#ffd04a', '#ffdf80')): E[h] = poa(a, b, 56, 5); P[h] = (h, 1)
    for h, a, b in (('#7a5a42', '#96643f', '#a87650'), ('#a98258', '#cf9a5e', '#dcae78'), ('#93796a', '#b08a7c', '#bf9d90'), ('#6b4a30', '#7a4630', '#8a5540')): E['pelo' + h] = xadrez(a, b, 14); GENTE[h] = ('pelo' + h, .7)
    E['bau'] = listra(['#a5633a', '#b17044'], 12); GENTE['#8a5a35'] = ('bau', .6); GENTE['#3f6fb0'] = ('azul', .2); GENTE['#e8743b'] = ('poamar', .3)
    for c in ('#d6b878', '#c4a363'): GENTE[c] = ('palha', .4)
_pronto = {}
def amostra(nome, esc):
    if (nome, esc) not in _pronto:
        a = E[nome]; t = max(8, round(a.shape[0] * esc)); _pronto[nome, esc] = cv2.resize(a, (t, t), interpolation=cv2.INTER_AREA if t < a.shape[0] else cv2.INTER_LINEAR)
    return _pronto[nome, esc]
