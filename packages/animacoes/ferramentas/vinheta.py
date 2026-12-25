# A abertura da Gamestudio 42 em pano costurado. E a do Retomada, no mesmo tempo e com os mesmos movimentos: la a goiva talha o selo e o
# helicoptero sopra as lascas; aqui a agulha borda o selo e um canario sopra os fiapos. O selo e o oficial, sem mudar o desenho.
# uso: python3 ferramentas/vinheta.py quadros/ [desenho ...]
import sys, os, math, numpy as np, cv2
import mesa as M
from mesa import *
MOL = os.path.abspath(os.path.dirname(__file__) + '/../abertura/moldes') + '/'; s, W, H = 1.2, 1920, 1080
NT, NV, NB = 28, 18, 34; TOTAL = NT + NV + NB; CX, CY, R, RA = 800, 352, 274, 30.45; K = R / RA
molde = lambda n: cv2.imread(MOL + n + '.png', 0).astype(np.float32) / 255
sorte = lambda i, k: (math.sin(i * 127.1 + k * 311.7) * 43758.5453) % 1
mix = lambda a, b, t: a + (b - a) * t
px = lambda p: (CX + (p[0] - 32) * K, CY + (p[1] - 32) * K); U = lambda p: (32 + (p[0] - 140) / 3.35, 32 + (p[1] - 140) / 3.35)
ARO = [(32 + math.cos(-2.2 + i / 48 * 6.3) * RA, 32 + math.sin(-2.2 + i / 48 * 6.3) * RA) for i in range(49)]
TRACOS = [[U(p) for p in l] for l in ([(90, 98), (97, 108), (112, 114), (150, 122), (188, 121)], [(106, 104), (112, 88), (128, 81), (150, 81), (170, 92), (178, 112)], [(104, 116), (96, 138), (108, 142), (106, 152), (108, 178)], [(126, 116), (118, 134), (134, 140), (130, 158), (112, 178), (119, 202)], [(118, 180), (150, 156), (188, 134), (168, 184)])]
CAMINHOS = [ARO] + TRACOS; PLANO = [None] + [(j, i / q, (i + 1) / q) for j, q in enumerate((8, 2, 3, 2, 3, 3)) for i in range(q)]; FIM = len(PLANO) - 1; PLANO += [None] * (NT - len(PLANO))
def ate(l, f):
    l = np.array(l); c = np.r_[0, np.cumsum(np.hypot(*np.diff(l, axis=0).T))]; a = f * c[-1]; k = c < a
    return np.vstack([l[k], [[np.interp(a, c, l[:, 0]), np.interp(a, c, l[:, 1])]]])
PONTA = [px((14, -2)) if n == 0 else (1180, 560) if n == FIM + 1 else (2600, 1400) if n > FIM else px(ate(CAMINHOS[p[0]], p[2])[-1]) for n, p in enumerate(PLANO)]
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); GRAO = np.random.default_rng(42).standard_normal((H, W)).astype(np.float32); TRAMA = 1 + (((xx % 4 < 2) ^ (yy % 4 < 2)).astype(np.float32) - .5) * .05 + GRAO * .014
# ---------- pecas soltas ----------
E['jabpoa'] = poa('#451024', '#5c1a34', 44, 5); E['folhapoa'] = poa('#177f72', '#d8fff0', 40, 6); E['terrapoa'] = poa('#c4512a', '#ffe9d2', 40, 6)
def solta(faz):
    M.comeca(s, W, H); faz(); return M.tira()
def cobre(t, im, x, y, sombra=.45, desf=(12, 9), bl=9):
    """cola uma peca solta sobre a tela pronta, com sombra; x e y sao o canto dela"""
    h, w = im.shape[:2]; f = 40; x, y = int(round(x)), int(round(y)); X0, Y0, X1, Y1 = max(0, x - f), max(0, y - f), min(W, x + w + f), min(H, y + h + f)
    if X1 <= X0 or Y1 <= Y0: return
    A = np.zeros((h + 2 * f, w + 2 * f), np.float32); A[f:f + h, f:f + w] = im[..., 3] / 255; c = np.zeros(A.shape + (3,), np.float32); c[f:f + h, f:f + w] = im[..., :3]
    r = np.s_[Y0 - y + f:Y1 - y + f, X0 - x + f:X1 - x + f]; q = t[Y0:Y1, X0:X1]; so = np.roll(cv2.GaussianBlur(A, (0, 0), bl), desf, (0, 1))[r][..., None] * sombra; q *= 1 - so; q += hexa('#2a0618') * so; a = A[r][..., None]; q *= 1 - a; q += c[r] * a
def gira(im, x, y, ang, k=1.):
    """a peca girada em volta do proprio ponto 0,0 (que fica em -x, -y dentro dela): devolve imagem e novo canto"""
    h, w = im.shape[:2]; T = cv2.getRotationMatrix2D((-x, -y), -math.degrees(ang), k); q = np.array([[0, 0, 1], [w, 0, 1], [0, h, 1], [w, h, 1]]) @ T.T; a, b = np.floor(q.min(0)), np.ceil(q.max(0)); T[:, 2] -= a
    p = im.copy(); p[..., :3] *= p[..., 3:] / 255; p = cv2.warpAffine(p, T, (int(b[0] - a[0]), int(b[1] - a[1])), flags=cv2.INTER_AREA if k < .7 else cv2.INTER_LINEAR); p[..., :3] /= np.maximum(p[..., 3:] / 255, 1e-3); return p, a[0] + x, a[1] + y
O = (600, 300)  # onde fica o zero das pecas soltas na mesa
P = lambda *a: [(O[0] + u, O[1] + v) for u, v in a]
def faz_mao():
    E['pele'] = liso('#a4663f'); E['pele2'] = liso('#96593a'); E['aco'] = liso('#dfe3ee')
    cola(P((300, 60), (365, -22), (1000, 330), (1000, 640), (820, 560)), E['vermelha'], esc=.62, dentro=9, fofo=26, alto=20, extra=[P((420, 40), (1000, 400))])
    cola(curva(P((236, -30), (276, -66), (338, -70), (392, -24), (376, 48), (326, 84), (270, 60)), n=160), E['pele'], '#7a4326', dentro=0, fofo=22, alto=17)
    for u, v, l in ((268, 74, 62), (240, 50, 76), (222, 22, 84)): cola(curva(P((u, v - 6), (u + 8, v - 20), (u + l * .6, v - 22), (u + l, v - 8), (u + l * .7, v + 14), (u + 12, v + 13)), n=120), E['pele'], '#7a4326', dentro=0, fofo=11, alto=11, sombra=.55)
    cola(P((0, 0), (40, -20), (232, -92), (246, -90), (240, -78), (46, -11)), E['aco'], dentro=0, fofo=4, alto=8, ruga=0, trama=0)
    cola(curva(P((286, -62), (226, -92), (160, -80), (150, -60), (188, -50), (232, -40), (282, -16)), n=140), E['pele'], '#7a4326', dentro=0, fofo=12, alto=12)
    cola(curva(P((300, 22), (246, -8), (190, -48), (160, -50), (164, -28), (206, 6), (262, 40), (302, 48)), n=140), E['pele2'], '#7a4326', dentro=0, fofo=12, alto=12, sombra=.5)
    cola(P((296, 66), (352, -44), (396, -20), (346, 96)), E['nata'], '#d92b48', dentro=6, fofo=10, alto=12)
def faz_canario(asa, pousado=False):
    """voando para a esquerda; asa de -1 (embaixo) a 1 (em cima)"""
    def f():
        am = E['amarela']
        def pena(cx, cy, a, l, e, li='#fffafb', larg=.30):
            c, z = math.cos(a), math.sin(a); q = [(0, -l * .10), (l * .45, -l * larg), (l * .85, -l * larg * .55), (l, 0), (l * .8, l * larg * .5), (l * .4, l * larg * .55), (0, l * .10)]; g = lambda u, v: (O[0] + cx + u * c - v * z, O[1] + cy + u * z + v * c)
            cola(curva([g(u, v) for u, v in q], n=120), e, li, dentro=5, fofo=10, alto=10, extra=[[g(l * .15, l * v), g(l * .9, l * v * .6)] for v in (-.09, .06)])
        A = {1: -1.15, 0: -.35, -1: .75}[asa]
        if not pousado: pena(4, -18, A - .35, 150, E['poamar'], '#c4512a')
        cola(curva(P((52, 0), (128, 6), (178, -10), (170, 20), (132, 36), (60, 26)), n=120), E['anil'], dentro=5, esc=1, fofo=9, alto=9)
        cola(curva(P((-96, -34), (-60, -62), (-20, -50), (40, -34), (88, 0), (60, 34), (0, 44), (-52, 26), (-84, 0)), n=200), am, '#c4512a', esc=.42, dentro=6, fofo=16, alto=15)
        cola(P((-92, -34), (-132, -20), (-90, -12)), E['ceu6'], dentro=0, alto=6)
        if pousado: pena(-6, -14, .30, 118, E['poamar'], '#c4512a', .26); [cola(P((u, 38), (u + 5, 38), (u + 5, 62), (u, 62)), E['ceu6'], dentro=0, alto=4) for u in (-8, 14)]
        else: pena(0, -10, A, 165, E['poazul'])
        cola([(O[0] - 66 + 6 * math.cos(t), O[1] - 34 + 6 * math.sin(t)) for t in np.linspace(0, 6.28, 30)], E['jab'], dentro=0, alto=4, ruga=0)
    return f
# ---------- a linha dourada do selo ----------
def cetim(m, cor, alto=9, ang=.9, fofo=7):
    """bordado cheio: fios lado a lado, que brilham"""
    d = edt(m > .5).astype(np.float32); f = np.sin((xx * math.cos(ang) + yy * math.sin(ang)) * 1.25 + GRAO * .25); a = alto * (1 - np.exp(-d / fofo)) + f * .55
    c = hexa(cor) if isinstance(cor, str) else cor; return np.clip(c * (luz(a) * (1 + .07 * f) * (1 - .3 * np.exp(-d / 1.3)))[..., None], 0, 255)
def poe(t, m, c, sombra=.5, desf=(5, 4), bl=4):
    so = np.roll(cv2.GaussianBlur(m, (0, 0), bl), desf, (0, 1))[..., None] * sombra; t *= 1 - so; t += hexa('#1c0310') * so; t *= 1 - m[..., None]; t += c * m[..., None]
class Bloco:
    """o pano de jabuticaba com o que ja foi bordado"""
    def __init__(b):
        M.comeca(s, W, H); q = []
        for k in range(-9, 22): q += [[(k * 110 - 100, -20), (k * 110 + 840, 920)], [(k * 110 + 840, -20), (k * 110 - 100, 920)]]
        cola([(-20, -20), (1620, -20), (1620, 920), (-20, 920)], E['jabpoa'], '#7d2a4a', dentro=0, sombra=0, alto=0, ruga=1.5, extra=q); d = np.hypot((xx - CX * s) / 900, (yy - CY * s) / 720); b.fundo = M.C[..., :3] * (1.16 - .5 * np.clip(d - .1, 0, 1))[..., None]
        b.aro, b.rosto = molde('aro'), molde('rosto'); b.ouro = np.clip(cetim(np.maximum(b.aro, b.rosto), '#ffae2b') * np.float32((1.1, 1.06, 1)), 0, 255)
        b.raios = []
        for i in range(46):
            a = i / 46 * 6.283 + .04 * sorte(i, 3); r0 = R + 34 + 22 * sorte(i, 6); r1 = r0 + 60 + 190 * sorte(i, 7); b.raios.append((sorte(i, 5), tracejar([((CX + math.cos(a) * r) * s, (CY + math.sin(a) * r) * s) for r in (r0, r1)], 24, 13), ('#ff5a6e', '#ff8a4a', '#ffb4c8')[i % 3]))
    def pinta(b, n):
        t = b.fundo.copy(); f = np.clip((n - 8) / (FIM - 8), 0, 1)
        for c in ('#ff5a6e', '#ff8a4a', '#ffb4c8') if f else ():
            ps = [p for q, l, k in b.raios if q <= f and k == c for p in l]
            if ps: T = tracos(H, W, ps, 6.5); poe(t, T, hexa(c) * luz(cv2.GaussianBlur(T, (0, 0), 1.6) * 7)[..., None], .45, (3, 3), 3)
        if n < FIM:
            m = np.zeros((H, W), np.uint8); vai = {}
            for i in range(1, n + 1): vai[PLANO[i][0]] = PLANO[i][2]
            ma, mr = m.copy(), m.copy()
            for j, q in vai.items(): cv2.polylines(mr if j else ma, [np.round(np.array([px(p) for p in ate(CAMINHOS[j], q)]) * s * 16).astype(np.int32)], False, 255, int((8.4 if j else 5) * K * s), cv2.LINE_AA, 4)
            m = np.maximum(b.aro * (ma / 255.), b.rosto * (mr / 255.)).astype(np.float32)
        else: m = np.maximum(b.aro, b.rosto)
        poe(t, m, b.ouro); return t
# ---------- os fiapos ----------
CORES = ['#fff0d6', '#ffc93c', '#ff8fb0', '#7fd0c4']
FIAPOS = [dict(b=b, x0=PONTA[b][0], y0=PONTA[b][1], x=PONTA[b][0] + math.cos(a) * d, y=min(880, PONTA[b][1] + math.sin(a) * d * .8 + 26), r=11 + 15 * sorte(b * 13 + i, 33), g=6.283 * sorte(b * 13 + i, 34), t=(i + b) % 4, voa=1 + i % 3)
    for b in range(1, FIM + 1) for i in range(6) for a, d in [(6.283 * sorte(b * 13 + i, 31), 20 + 190 * sorte(b * 13 + i, 32) ** 1.3)]]
def fiapos(t, l):
    for k, cor in enumerate(CORES):
        m = np.zeros((H, W), np.uint8)
        for q in l:
            if q['t'] == k:
                a = np.linspace(0, 1, 14); r = q['r'] * (1 - .55 * a); w = q['g'] + a * (4.2 + q['r'] % 2); cv2.polylines(m, [np.round(np.stack([q['x'] + np.cos(w) * r, q['y'] + np.sin(w) * r], 1) * s * 16).astype(np.int32)], False, 255, 5, cv2.LINE_AA, 4)
        if m.any(): m = m.astype(np.float32) / 255; poe(t, m, hexa(cor) * luz(cv2.GaussianBlur(m, (0, 0), 1.4) * 6)[..., None], .55, (5, 4), 3)
def caidos(n):
    o = []
    for q in FIAPOS:
        if q['b'] <= n: t = min(1, (n - q['b'] + 1) / (q['voa'] + 1)); o.append({**q, 'x': mix(q['x0'], q['x'], t), 'y': mix(q['y0'], q['y'], t) - (130 * math.sin(math.pi * t) if t < 1 else 0), 'g': q['g'] + (1 - t) * 5})
    return o
ROTA = [(2350, 1290), (1980, 1080), (1640, 890), (1340, 710), (1110, 570), (950, 470), (840, 390), (740, 320), (620, 240), (440, 120), (170, -50), (-220, -290), (-720, -600)]
def ventania():
    q = [dict(l, vx=0., vy=0.) for l in FIAPOS]; F = [[dict(l) for l in q]]
    for n in range(1, NV):
        hx, hy = ROTA[min(n, len(ROTA) - 1)]
        for l in q:
            dx, dy = l['x'] - hx + .1, l['y'] - hy; d = math.hypot(dx, dy); f = 62 * math.exp(-(d / 520) ** 2) * (.7 + .6 * sorte(l['r'], 9)); l['vx'] += (dx / d - .35 * dy / d) * f; l['vy'] += (dy / d + .35 * dx / d) * f
            if n > 8: l['vx'] *= 1.3; l['vy'] *= 1.3
            l['x'] += l['vx']; l['y'] += l['vy']; l['g'] += math.hypot(l['vx'], l['vy']) / 45
        F.append([dict(l) for l in q])
    return F
def vento(t, n):
    """riscos de linha em volta do canario"""
    hx, hy = ROTA[min(n, len(ROTA) - 1)]; ps = []
    for i in range(22):
        a = i / 22 * 6.283 + n * .4; r = 300 + 240 * sorte(i + n * 7, 51); w = .1 + .16 * sorte(i + n * 7, 52); ps += tracejar([((hx + math.cos(a + w * j / 3) * (r + j * 9)) * s, (hy + math.sin(a + w * j / 3) * (r + j * 9)) * s) for j in range(7)], 22, 12)
    T = tracos(H, W, ps, 5); poe(t, T, hexa('#ffb4c8') * luz(cv2.GaussianBlur(T, (0, 0), 1.4) * 6)[..., None], .4, (3, 3), 3)
# ---------- o sol do estudio ----------
SX, SY, SR = 800, 330, 288; ABRE = [300, 360, 520, 760, 1080]; NOME, POUSA = 8, 15
def circulo(r, n=160, bico=0):
    return [(SX + (r + (bico if i % 2 else -bico)) * math.cos(t), SY + (r + (bico if i % 2 else -bico)) * math.sin(t)) for i, t in enumerate(np.linspace(0, 6.283185, n, endpoint=False))]
def faz_sol():
    M.comeca(s, W, H); E['fogo'] = liso('#ef5a3a'); E['fogo2'] = poa('#f4764a', '#ffab7a', 40, 6); E['fogo3'] = liso('#ff9a4a'); E['noite'] = poa('#a3194c', '#c9487a', 44, 6)
    cola([(-20, -20), (1620, -20), (1620, 920), (-20, 920)], E['noite'], dentro=0, sombra=0, alto=2)
    for r, e, l in ((820, 'ceu3', '#fffafb'), (690, 'fogo', '#fffafb'), (570, 'fogo2', '#fffafb'), (455, 'fogo3', '#c72d65'), (365, 'ceu4', '#d9502f')): cola(circulo(r), E[e], l, dentro=8, alto=10, fofo=16, extra=[circulo(r - 52) + circulo(r - 52)[:1]])
    cola(circulo(SR, 88, 5), E['poamar'], '#d9502f', dentro=0, alto=12, fofo=18, esc=1.1); cola(circulo(SR - 48), liso('#ffc93c'), '#d9502f', dentro=0, alto=4)
    def nuvem(x, y, k, e): cola(curva([(x + a * k, y + b * k) for a, b in ((0, 0), (20, -28), (60, -34), (90, -58), (140, -52), (165, -24), (205, -22), (218, 4), (110, 10))]), E[e], '#e2487c', dentro=5)
    nuvem(60, 250, 1.2, 'nata'); nuvem(1270, 200, 1.25, 'claro'); nuvem(250, 420, .8, 'claro'); nuvem(1190, 440, .75, 'nata')
    on = lambda y, a, f, ph: [(x, y + a * math.sin(x * f + ph) + a * .4 * math.sin(x * f * 2.3 + ph * 2)) for x in np.linspace(-20, 1620, 70)]
    for y, a, f, ph, e, li, n in ((640, 24, .0060, .6, 'mata2', '#fffafb', 2), (690, 20, .0052, 2.6, 'mata3', '#fffafb', 2), (740, 14, .0046, 4.4, 'jabpoa', '#ff8fb0', 4)):
        t = on(y, a, f, ph); cola(t + [(1620, 940), (-20, 940)], E[e], li, extra=[[(x, b + 30 * (i + 1)) for x, b in t] for i in range(n)], dentro=7, fofo=14, alto=10)
    t = M.C[..., :3].clip(0, 255).copy(); m = np.maximum(molde('sol-aro'), molde('sol-rosto')); poe(t, m, cetim(m, '#4a1226', 8), .4, (3, 3), 3); return t
def letreiro():
    """uma peca para cada letra do nome, em chita, e a borda que segura todas"""
    import json; m = molde('estudio'); est = ['poa', 'poazul', 'folhapoa', 'terrapoa'] * 3; o = []
    n, lab = cv2.connectedComponents((m > .35).astype(np.uint8)); pos = json.load(open(MOL + 'letras.json'))['estudio']; dono = {}
    for i in range(1, n):
        x = np.nonzero(lab == i)[1]; dono.setdefault(max((min(x.max(), b) - max(x.min(), a), j) for j, (c, a, b) in enumerate(pos) if c != ' ')[1], []).append(i)
    borda = np.clip(cv2.GaussianBlur((edt(m < .5) < 13).astype(np.float32), (0, 0), 1.2) * 2 - .5, 0, 1); b = pano(np.broadcast_to(hexa('#fffafb'), (H, W, 3)), borda, [q for c in contorno(borda, 4) for q in tracejar(c, 11, 7, True)], '#c72d65', esp=2.6, fofo=5, alto=7, ruga=.5)
    for k, j in enumerate(sorted(dono)):
        l = cv2.dilate(np.isin(lab, dono[j]).astype(np.uint8), np.ones((3, 3))) * m; e = est[k % len(est)]; p = pano(recorte(E[e], H, W, 90 * k, 60 * k, .5), l, fofo=8, alto=11, ruga=.4)
        a = np.argwhere(p[..., 3] > 2); (y0, x0), (y1, x1) = a.min(0), a.max(0) + 1; o.append((p[y0:y1, x0:x1].copy(), int(x0), int(y0)))
    return b, o
def quadros(pasta, so=None):
    quer = lambda k: so is None or k in so
    if any(quer(k) for k in range(NT + NV + 6)): B = Bloco()
    if any(quer(k) for k in range(NT)): mao = solta(faz_mao)
    if any(quer(k) for k in range(NT, NT + NV)): voa = {a: solta(faz_canario(a)) for a in (1, 0, -1)}; ar = ventania()
    if any(quer(k) for k in range(NT + NV, TOTAL)):
        SOL = faz_sol(); borda, letras = letreiro(); voa2 = {a: solta(faz_canario(a)) for a in (1, 0, -1)}; pousado = solta(faz_canario(0, True))
    z = np.array(O) * s
    for k in range(TOTAL):
        if not quer(k): continue
        if k < NT:
            t = B.pinta(min(k, FIM) if k <= FIM else FIM); fiapos(t, caidos(k)); x, y = PONTA[k]
            if x < 2000:
                im, a, b = gira(mao[0], mao[1] - z[0], mao[2] - z[1], .1 if k > FIM else (.05 if k % 2 else -.04)); 
                fim = np.array([(x + 236 * 1) * s, (y - 84) * s]); tq = np.linspace(0, 1, 40)[:, None]; meio = fim + (60 + 30 * math.sin(k * 2), 250); c = (1 - tq) ** 2 * fim + 2 * tq * (1 - tq) * meio + tq * tq * (W + 40, H * .93 + 20 * math.sin(k)); T = tracos(H, W, [c], 5.5)
                poe(t, T, hexa('#ffc93c') * luz(cv2.GaussianBlur(T, (0, 0), 1.4) * 6)[..., None], .5, (14, 10), 5); cobre(t, im, a + x * s, b + y * s, .5, (26, 18), 14)
        elif k < NT + NV:
            n = k - NT; t = B.pinta(FIM); 
            if 2 <= n < 12: vento(t, n)
            fiapos(t, [q for q in ar[n] if -60 < q['x'] < 1660 and -60 < q['y'] < 960]); x, y = ROTA[min(n, len(ROTA) - 1)]; a = (1, 0, -1, 0)[n % 4]; im, u, v = gira(voa[a][0], voa[a][1] - z[0], voa[a][2] - z[1], .52, 2.1); cobre(t, im, u + x * s, v + y * s, .42, (60, 44), 22)
        else:
            n = k - NT - NV; t = SOL.copy()
            if n < len(ABRE):
                f = B.pinta(FIM); r = ABRE[n]; m = np.zeros((H, W), np.uint8); cv2.fillPoly(m, [np.round(np.array(circulo(r, 2 * int(r * .42), 7)) * s * 16).astype(np.int32)], 255, cv2.LINE_AA, 4); m = m.astype(np.float32) / 255; d = edt(m > .5)
                e = np.exp(-d / 5)[..., None] * .9 * (d < 16)[..., None]; poe(f, m, t * (1 - e) + hexa('#fffafb') * e * TRAMA[..., None], .6, (18, 14), 16); t = f
            if n >= NOME:
                if n > NOME: por_ = borda; poe(t, por_[..., 3] / 255, por_[..., :3], .5, (9, 7), 7)
                for i, (im, x, y) in enumerate(letras):
                    c = NOME + 1 + i / 2.4
                    if n >= c + 1: cobre(t, im, x, y, .45, (5, 4), 4)
                    elif n >= c: cobre(t, im, x - 4, y - 34, .4, (40, 12), 12)
            px_, py_ = 1172, 738; q = n - POUSA
            if 0 <= q: 
                L = [(1720, 330), (1600, 380), (1490, 470), (1390, 570), (1290, 640), (1210, 712)]
                if q < len(L): x, y = L[q]; a = (1, 0, -1, 0)[q % 4]; im, u, v = gira(voa2[a][0], voa2[a][1] - z[0], voa2[a][2] - z[1], -.12, .82); cobre(t, im, u + x * s, v + y * s, .4, (30, 20), 12)
                else: im, u, v = gira(pousado[0], pousado[1] - z[0], pousado[2] - z[1], (0, .05, 0, 0, -.12, -.12, 0, 0)[q % 8], .82); cobre(t, im, u + px_ * s, v + (py_ + 4 * (q == len(L))) * s, .4, (8, 6), 6)
        cv2.imwrite(f'{pasta}/s{k:03d}.png', cv2.resize(t.clip(0, 255).astype(np.uint8), (1600, 900), interpolation=cv2.INTER_AREA)[..., ::-1])
if __name__ == '__main__': os.makedirs(sys.argv[1], exist_ok=True); cv2.setNumThreads(1); quadros(sys.argv[1], [int(a) for a in sys.argv[2:]] or None)
