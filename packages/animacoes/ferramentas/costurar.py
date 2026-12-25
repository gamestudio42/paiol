# Costura a cena por cima das fotos: cada numero vira um retalho, com volume, sombra e ponto corrido.
import sys, os, json, glob, zlib, math, numpy as np, cv2
from roteiro import R, CENA, ponto
from tecidos import AQUI, E, P, GENTE, CHAPA, amostra, hexa
cv2.setNumThreads(1)
FOTOS = os.environ.get('FOTOS', AQUI + '/quadros'); W, H = 2560, 1440
RET = json.load(open(FOTOS + '/retalhos.json')); N = len(RET)
EHG = np.array([r['grupo'][:1] == 'p' and r['grupo'][1:2].isdigit() for r in RET]); DONO = np.array([int(r['grupo'][1:].split('.')[0]) if g else -1 for r, g in zip(RET, EHG)]); VARAL = np.array([r['grupo'].startswith('varal') for r in RET])
AREA = np.load(FOTOS + '/area.npy') if os.path.exists(FOTOS + '/area.npy') else np.zeros(N)
AREA = np.pad(AREA, (0, max(0, N - len(AREA))))
_maior = {}  # as duas pernas da calca saem do mesmo pano
for i, r in enumerate(RET): k = (DONO[i], r['cor']); _maior[k] = max(_maior.get(k, 0), AREA[i])
AREA = np.array([_maior[DONO[i], r['cor']] for i, r in enumerate(RET)])
CREME, LINHO = hexa('#fff4e4'), hexa('#f3e2cd'); VINHO = hexa('#3a0c2c')
rng = np.random.default_rng(1890); GRAO = rng.standard_normal((H, W)).astype(np.float32); yy, xx = np.mgrid[0:H, 0:W]
TRAMA = 1 + (((xx % 4 < 2) ^ (yy % 4 < 2)).astype(np.float32) - .5) * .05 + GRAO * .014
def ruido(s): n = cv2.GaussianBlur(np.random.default_rng(int(s * 10)).standard_normal((H // 4, W // 4)).astype(np.float32), (0, 0), s / 4); return cv2.resize(n / n.std(), (W, H), interpolation=cv2.INTER_CUBIC)
RUGA = ruido(18)
def tecido(i, noite=False):
    """(estampa, escala) de um numero"""
    r = RET[i]; c = r['cor']
    if c == '#2e2433' and noite: return 'noitinha', 1
    if c in P: return P[c]
    if (EHG[i] or c in ('#f0c23b',)) and c in GENTE and AREA[i] > 2600: return GENTE[c]
    if c == '#e2c88c': return 'palha', .3
    if c not in E: E[c] = np.broadcast_to(hexa(CHAPA.get(c, c)), (64, 64, 3)).copy()
    return c, 1
def cor(n, px, py, ids, noite=False):
    """cor de cada ponto; n, px, py sao vetores"""
    o = np.zeros((len(n), 3), np.float32); g = {}
    for i in ids: g.setdefault(tecido(i, noite), []).append(i)
    lut = np.zeros(N, np.int32)
    for k, l in enumerate(g.values()): lut[l] = k
    q = lut[n]; ordem = np.argsort(q, kind='stable'); cortes = np.searchsorted(q[ordem], np.arange(len(g) + 1))
    for k, (nome, esc) in enumerate(g):
        s = ordem[cortes[k]:cortes[k + 1]]; t = amostra(nome, esc); m = t.shape[0]
        u, v = px[s] % m, py[s] % m; a, b = u.astype(np.int32), v.astype(np.int32); f, h = (u - a)[:, None], (v - b)[:, None]; a2, b2 = (a + 1) % m, (b + 1) % m; a %= m; b %= m
        o[s] = (t[b, a] * (1 - f) + t[b, a2] * f) * (1 - h) + (t[b2, a] * (1 - f) + t[b2, a2] * f) * h
    return o
def bordas(n): b = np.zeros(n.shape, np.uint8); d = n[:, 1:] != n[:, :-1]; b[:, 1:] |= d; b[:, :-1] |= d; d = n[1:] != n[:-1]; b[1:] |= d; b[:-1] |= d; return b
def luz(a): gx = cv2.Sobel(a, cv2.CV_32F, 1, 0, scale=.125); gy = cv2.Sobel(a, cv2.CV_32F, 0, 1, scale=.125); return 1 + np.clip(gx * .62 + gy * .78, -.5, .5)
def lados(n, D, ids, dentro, ponto, vao, minimo, treme=0):
    """pontos corridos por dentro de cada retalho: (numero, tracos)"""
    out = []; ys, xs = np.nonzero(n)
    if not len(ys): return out
    alvo = np.where(D > dentro, n, 0)
    ordem = np.argsort(alvo.ravel(), kind='stable'); val = alvo.ravel()[ordem]
    for i in ids:
        a, b = np.searchsorted(val, [i, i + 1])
        if b - a < minimo: continue
        p = ordem[a:b]; y, x = p // n.shape[1], p % n.shape[1]; y0, x0 = y.min() - 2, x.min() - 2; m = np.zeros((y.max() - y0 + 3, x.max() - x0 + 3), np.uint8); m[y - y0, x - x0] = 1
        for c in cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0]:
            if len(c) < (ponto + vao) * 2.2: continue
            c = c[:, 0].astype(np.float32); k = np.ones(9, np.float32) / 9; c = np.stack([np.convolve(np.r_[c[-4:, j], c[:, j], c[:4, j]], k, 'valid') for j in (0, 1)], 1) + (x0, y0)
            c = np.vstack([c, c[:1]]); d = np.r_[0, np.cumsum(np.hypot(*np.diff(c, axis=0).T))]; q = max(2, round(d[-1] / (ponto + vao))); t = (np.arange(q)[:, None] + treme + np.linspace(0, ponto / (ponto + vao), 5)) * d[-1] / q
            t %= d[-1]; out.append((i, np.stack([np.interp(t, d, c[:, 0]), np.interp(t, d, c[:, 1])], -1)))
    return out
def fio(cv, tr, claro, esp, corte=None, ox=0, oy=0):
    """passa a linha: `tr` sao os tracos, `claro` diz a cor da linha de cada numero"""
    h, w = cv.shape[:2]; T = np.zeros((h, w), np.uint8); C = np.zeros((h, w, 3), np.uint8)
    for i, s in tr:
        q = np.round((s - (ox, oy)) * 16).astype(np.int32); c = claro(i); cv2.polylines(C, list(q), False, tuple(map(float, c)), int(esp) + 5, cv2.LINE_8, 4); cv2.polylines(T, list(q), False, 255, max(1, round(esp)), cv2.LINE_AA, 4)
    T = T.astype(np.float32) / 255
    if corte is not None: T *= corte
    so = np.roll(cv2.GaussianBlur(T, (0, 0), 2), (3, 2), (0, 1)); cv *= (1 - .45 * so)[..., None]
    f = luz(cv2.GaussianBlur(T, (0, 0), 1.1) * 4.5)[..., None]; cv *= 1 - T[..., None]; cv += C * f * T[..., None]
_fio = {}
def linha(i):
    if i not in _fio:
        c = amostra(*tecido(i)).reshape(-1, 3).mean(0) @ (.3, .59, .11); g = RET[i]['cor']
        _fio[i] = hexa('#fff6ee') if c < 178 else hexa('#d94a7d'); 
        if g.startswith('grama'): _fio[i] = hexa('#f4ffd8')
        if g == 'ouro': _fio[i] = hexa('#c0561f')
    return _fio[i]
def esp3(m, k): return cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * k + 1,) * 2))
def cola(tela, A, cor_, sombra=.45, desf=(9, 6), bl=8):
    """poe um pano (A de 0 a 1) sobre a tela, com sombra"""
    q = cv2.resize(A, (W // 4, H // 4), interpolation=cv2.INTER_AREA); s = cv2.resize(np.roll(cv2.GaussianBlur(q, (0, 0), bl / 4), (desf[0] // 4, desf[1] // 4), (0, 1)), (W, H)) * sombra
    s = (s * (1 - A))[..., None]; tela *= 1 - s; tela += VINHO * s; tela *= 1 - A[..., None]; tela += cor_ * A[..., None]
def abre(f): a = np.load(f); return a['n'].astype(np.int32), a['u'], a['v'], a['l']
# ---------- cenario ----------
FINO = ('casa', 'vizinha', 'casario', 'capela', 'cruzeiro', 'bica')  # pecas miudas: volume baixo e linha fina
GIRA = ('ceu', 'chao', 'casa', 'morro', 'serra', 'mangueira', 'arvore', 'figueira', 'casario', 'capela')
class Camada:
    def __init__(s, nome, noite=False, treme=0):
        n, u, v, l = abre(f'{FOTOS}/c-{nome}.npz'); s.n = n; s.ids = ids = [int(i) for i in np.unique(n) if i]; s.nome = nome
        s.m = n > 0; y, x = np.nonzero(s.m); k = n[y, x]; r = np.array([zlib.crc32(f"{RET[i]['grupo']}{RET[i]['cor']}".encode()) for i in range(N)]); an = (r % 628) / 100 * (nome in GIRA)
        an = np.where(np.array([q['cor'].startswith(('telhado', 'madeira', 'parede')) for q in RET]), -.12, an); ca, sa = np.cos(an)[k], np.sin(an)[k]
        c = np.zeros((H, W, 3), np.float32); c[y, x] = cor(k, (x * ca - y * sa + r[k] % 640).astype(np.float32), (x * sa + y * ca + r[k] // 640 % 640).astype(np.float32), ids, noite)
        D = cv2.distanceTransform(1 - bordas(n), cv2.DIST_L2, 5); s.D = D; fofo = 5 if nome in FINO else 13
        a = (3.5 if nome in FINO else 6.5) * (1 - np.exp(-D / fofo)) + RUGA * 1.1
        c *= (luz(a) * TRAMA * (.80 + .30 * l / 255.) * (1 - .34 * np.exp(-D / 1.6)))[..., None]; s.c = np.clip(c, 0, 262)
        p = dict(vizinha=(7, 5, 5), mato=(11, 13, 8)).get(nome, (9, 9, 6) if nome in FINO else (12, 15, 9)); s.t = lados(n, D, ids, p[0], p[1], p[2], 1500 if nome != 'vizinha' else 500, treme); s.esp = 3 if nome in FINO else 4.2
        s.cy = {i: 0 for i in ids}; cx = np.bincount(k, x, N) / np.maximum(1, np.bincount(k, minlength=N)); cy = np.bincount(k, y, N) / np.maximum(1, np.bincount(k, minlength=N)); s.cx, s.cy = cx, cy
    def pinta(s, tela, idade=None):
        """idade(i): desenhos desde que o retalho chegou; negativo ainda nao veio, 0 esta caindo"""
        c = s.c.copy()
        if idade is None: cor_, m = c, s.m; tr = s.t
        else:
            t = np.full(N, -1.); t[s.ids] = [idade(i) for i in s.ids]; k = t[s.n]; m = s.m & (k >= 1); cor_ = c; tr = [(i, q[:max(1, int(len(q) * min(1, (t[i] - 1) / 3)))]) for i, q in s.t if t[i] > 1]
        if tr: fio(cor_, tr, linha, s.esp)
        A = cv2.GaussianBlur(m.astype(np.float32), (0, 0), .7); fundo = s.nome == 'ceu'
        cola(tela, A, cor_, .3 if fundo or s.nome == 'rua' else .5)
        if idade is not None:
            c0 = s.m & (k >= 0) & (k < 1)
            if c0.any(): cola(tela, np.roll(c0, (-26, 10), (0, 1)).astype(np.float32), np.roll(s.c, (-26, 10), (0, 1)) * 1.04, .5, (40, 20), 20)
        return tela
ORDEM, INICIO, PRONTO, ACENDE = R['ORDEM'], R['INICIO'], R['PRONTO'], R['ACENDE'] or 10 ** 6
def quando(c, i):
    r = zlib.crc32(RET[i]['grupo'].encode()) % 100 / 100; x = c.cx[i] / W; y = c.cy[i] / H; o = INICIO[c.nome]
    if c.nome == 'ceu': return o + x * 4 + (.5 - y) * 1.5 + r * .8
    if c.nome in ('casa', 'casario', 'capela'): return o + (0 if y > .5 else 1.2) + x * 1.2 + (1.5 if RET[i]['cor'].startswith('telha') else 0) + r * .5
    if c.nome in ('mangueira', 'arvore', 'figueira'): return o + (0 if RET[i]['cor'] == 'tronco' else 2 + (1.5 if RET[i]['cor'] == 'fruta' else 0))
    if c.nome in ('cauda', 'sol', 'sol.miolo'): return o
    if c.nome in R['AVESSO']: return o + (1 - x) * 8
    return o + x * 2.4 + r * .8
def linho(): return LINHO * (TRAMA * luz(RUGA * .35) * (1 + .05 * np.sin(xx * .8) * np.sin(yy * .8)))[..., None]
def salva(p, t): np.save(p, np.clip(t, 0, 255).astype(np.uint8))
def fundos(so=None):
    cs = [Camada(n, noite=bool(R['ACENDE'])) for n in ORDEM]; base = linho(); feito = 0
    for k in range(0, PRONTO + 1) if so is None else so:
        t = base.copy()
        for j, c in enumerate(cs):
            q = {i: math.floor(k - quando(c, i)) for i in c.ids}
            if max(q.values()) < 0: continue
            c.pinta(t, q.__getitem__) if min(q.values()) < 4 else c.pinta(t)
        salva(f'{FOTOS}/b{k:03d}.npy', t)
def finais(v):
    # tres impressoes do fundo pronto, com os pontos um pouco fora do lugar, e a casa acesa
    t = linho(); acesa = None
    for n in ORDEM[:-1]: Camada(n, treme=[0, .07, -.07][v]).pinta(t)
    for noite in (True, False) if R['ACENDE'] else (True,): a = t.copy(); Camada(ORDEM[-1], noite, [0, .07, -.07][v]).pinta(a); salva(f"{FOTOS}/{'n' if noite else 'd'}{v}.npy", a)
# ---------- gente ----------
PELE = ('#633d27', '#6f4529', '#8a5a3a', '#a9744c', '#c08a62', '#e0ac86')
RX = W * .5 / math.tan(math.radians(12.8)) / 14.2 * H / W  # pixels por metro, perto da folia
def calor(tela, x, y, r, f):
    x0, x1, y0, y1 = max(0, int(x - r)), min(W, int(x + r)), max(0, int(y - r)), min(H, int(y + r))
    if x1 <= x0 or y1 <= y0: return
    g = np.clip(1 - np.hypot(xx[y0:y1, x0:x1] - x, yy[y0:y1, x0:x1] - y) / r, 0, 1).astype(np.float32) ** 2 * f; p = tela[y0:y1, x0:x1]; p += (255 - p) * np.array([.75, .5, .18], np.float32) * g[..., None]
def rosto(p, f, n):
    if f.get('palhaco') or f['frente'] < .22: return
    e = f['px'] / 165; pt = lambda q: (int(q[0] * 16), int(q[1] * 16)); L = cv2.LINE_AA; ve = lambda q: 0 <= int(q[0]) < W and 0 <= int(q[1]) < H and RET[n[int(q[1]), int(q[0])]]['grupo'] == f['nome'] + '.cabeca'
    for q in f['faces']:
        if ve(q):
            c = p[max(0, int(q[1] - 7.5 * e)):int(q[1] + 7.5 * e), max(0, int(q[0] - 7.5 * e)):int(q[0] + 7.5 * e)]; g = np.clip(1.25 - np.hypot(*np.meshgrid(np.linspace(-1.2, 1.2, c.shape[1]), np.linspace(-1.2, 1.2, c.shape[0]))), 0, 1)[..., None] * .5; c *= 1 - g; c += np.array([232, 82, 110]) * g
    for q in f['olhos']:
        if ve(q): cv2.circle(p, pt(q), int(3.5 * e * 16), (52, 18, 34), -1, L, 4); cv2.circle(p, pt((q[0] - 1.1 * e, q[1] - 1.3 * e)), int(1.1 * e * 16), (255, 246, 238), -1, L, 4)
    if not f['boca']: return
    a, b, c = f['boca']
    if ve(b) and f['papel'] not in ('master', 'full'): t = np.linspace(0, 1, 9)[:, None]; b = np.array(b) + (0, 3 * e); q = (1 - t) ** 2 * np.array(a) + 2 * t * (1 - t) * (2 * b - (np.array(a) + c) / 2) + t * t * np.array(c); cv2.polylines(p, [np.round(q * 16).astype(np.int32)], False, (150, 28, 62), max(2, round(2.8 * e)), L, 4)
def quadro(k):
    f = f'{FOTOS}/f{k:03d}'; n, u, v, l = abre(f + '.npz'); info = json.load(open(f + '.json'))['rostos']
    fundo = f'b{k:03d}' if k <= PRONTO else f"{'d' if k >= ACENDE else 'n'}{k % 3}"; t = np.load(f'{FOTOS}/{fundo}.npy').astype(np.float32)
    ehg, eva = EHG[n], VARAL[n]
    camadas = [(-1, eva, .3, 0)] if k >= 18 and VARAL.any() else []
    for p in sorted(info, key=lambda p: -p['dist']): i = int(p['nome'][1:]); camadas.append((i, DONO[n] == i, .5, 0 if i in R['SEM_HALO'] else 1))
    fr = {int(p['nome'][1:]): p for p in info}
    for i, M, so, halo in camadas:
        ys, xs = np.nonzero(M)
        if len(ys) < 40: continue
        y0, y1, x0, x1 = max(0, ys.min() - 60), min(H, ys.max() + 70), max(0, xs.min() - 60), min(W, xs.max() + 70); r = np.s_[y0:y1, x0:x1]
        m = M[r]; nn = np.where(m, n[r], 0); c = t[r]; fora = m
        frente = np.zeros(m.shape, bool)
        if halo or i < 0:
            g = esp3(m.astype(np.uint8), 7 if halo else 3).astype(np.float32); g = np.clip((cv2.GaussianBlur(g, (0, 0), 2.2) - .5) * 2.2 + .5, 0, 1)
            s = np.roll(cv2.GaussianBlur(g, (0, 0), 9), (13, 9), (0, 1)) * so * (1 - g); c *= (1 - s)[..., None]; c += VINHO * s[..., None]
            Dg = cv2.distanceTransform((g > .5).astype(np.uint8), cv2.DIST_L2, 3); co = CREME * (luz(3 * (1 - np.exp(-Dg / 3))) * TRAMA[r])[..., None]; c *= 1 - g[..., None]; c += co * g[..., None]
        else:
            atras = ~EHG[n[r]] & np.array([RET[j]['cor'] in ('parede', '#2e2433', 'madeira', '#2f6fb0') for j in range(N)])[n[r]]
            s = np.roll(cv2.GaussianBlur(m.astype(np.float32), (0, 0), 7), (9, 7), (0, 1)) * .45 * (~m & atras); c *= (1 - s)[..., None]; c += VINHO * s[..., None]
        ids = [int(j) for j in np.unique(nn) if j]; yk, xk = np.nonzero(m); nk = nn[yk, xk]; q = np.zeros(c.shape, np.float32); rr = (np.arange(N) * 7919 % 640)[nk]
        q[yk, xk] = cor(nk, u[r][yk, xk] / 256. * RX + rr, -v[r][yk, xk] / 256. * RX + rr * 3, ids)
        D = cv2.distanceTransform(1 - bordas(nn), cv2.DIST_L2, 5); q *= (luz(3.8 * (1 - np.exp(-D / 6)) + RUGA[r] * .5) * TRAMA[r] * (.74 + .36 * l[r] / 255.) * (1 - .42 * np.exp(-D / 1.5)))[..., None]
        tr = lados(nn, D, [j for j in ids if not (R['ROSTO_LISO'] and RET[j]['grupo'].endswith('.cabeca') and RET[j]['cor'] in PELE) and not (CENA == 'folia' and i == 0 and RET[j]['cor'] == '#8fc0e0')], 6.5, 8, 6, 900)
        if tr and i >= 0: fio(q, tr, linha, 2.7)
        if i in fr: g = np.zeros((H, W, 3), np.float32); g[r] = q; rosto(g, fr[i], n); q = g[r]
        A = cv2.GaussianBlur(m.astype(np.float32), (0, 0), .7)[..., None]; A = np.where(m[..., None], np.maximum(A, .5), A * (q.sum(-1, keepdims=True) > 0)); c *= 1 - A; c += q * A
    if CENA == 'folia' and k >= 24:
        f = min(1, (k - 24) / 6); calor(t, W * .455, H * .135, 330, .5 * f * (1 + .12 * math.sin(k * 1.3)))
    for p in info:
        if p.get('luz'): calor(t, *p['luz'], 210 if p['papel'] == 'lantern-man' else 110, .62 + .07 * math.sin(k * 2.1 + p['dist']))
    if k >= ACENDE:
        for x, y in ((.70, .54), (.845, .60)): calor(t, W * x, H * y, 330, .34 * min(1, (k - ACENDE + 1) / 3))
    if CENA == 'folia' and 20 <= k <= 26: a = (k - 20) / 6 * 6.3 - 1.2; e = 1 if k < 26 else 2.6; agulha(t, k, W * .455 + math.cos(a) * 95 * e, H * .135 + math.sin(a) * 78 * e, .55, (W * .80, -30), (260, 150))
    if CENA == 'tropeiro' and 17 <= k <= 26: e = min(1.05, (k - 16.4) / 8.4); agulha(t, k, *ponto(8 - e * 13.5, .05, -1.45 + 2.3 * e + .35 * math.sin(k * 2.4)), -.5, (W + 60, ponto(8, 0, -1.4)[1]), (330, 120))
    t *= MOLDE[..., None]; t += VIES * (1 - MOLDE[..., None]); cv2.imwrite(f'{FOTOS}/s{k:03d}.png', cv2.resize(np.clip(t, 0, 255).astype(np.uint8), (1600, 900), interpolation=cv2.INTER_AREA)[..., ::-1])
def agulha(t, k, x, y, inclina, fim, folga):
    """a agulha, com a ponta em x, y, e a linha que vai do olho dela ate `fim`"""
    dx, dy = math.cos(inclina), math.sin(inclina)
    q = np.array([[x + s * L * dx - w * dy, y + s * L * dy + w * dx] for s, L, w in ((1, 0, 0), (1, 40, 5), (1, 190, 7), (1, 205, 0), (1, 190, -7), (1, 40, -5))])
    m = np.zeros((H, W), np.uint8); cv2.fillPoly(m, [np.round(q * 16).astype(np.int32)], 255, cv2.LINE_AA, 4); m = m.astype(np.float32) / 255; cola(t, m, np.array([225, 226, 236], np.float32) * luz(cv2.GaussianBlur(m, (0, 0), 3) * 16)[..., None], .5, (24, 16), 8)
    o = np.array([x + 182 * dx, y + 182 * dy]); cv2.line(t, tuple(np.int32(o - np.array([dx, dy]) * 14)), tuple(np.int32(o)), (90, 30, 60), 4, cv2.LINE_AA); s = np.linspace(0, 1, 40)[:, None]; fim = np.array(fim); meio = o + (folga[0], folga[1] + 40 * math.sin(k * 2)); c = (1 - s) ** 2 * o + 2 * s * (1 - s) * meio + s * s * fim
    cv2.polylines(t, [np.round((c + (5, 9)) * 16).astype(np.int32)], False, (90, 40, 80), 5, cv2.LINE_AA, 4); cv2.polylines(t, [np.round(c * 16).astype(np.int32)], False, (255, 226, 235), 5, cv2.LINE_AA, 4)
def moldura():
    """vies de chita amarela em volta de tudo"""
    b = 50; d = np.minimum(np.minimum(xx, W - 1 - xx), np.minimum(yy, H - 1 - yy)).astype(np.float32); M = np.clip(d - b + .5, 0, 1)
    c = cor(np.zeros(W * H, np.int32) + 1, xx.ravel().astype(np.float32), yy.ravel().astype(np.float32), [1]) if 0 else np.tile(amostra('amarela', .32), (8, 13, 1))[:H, :W].copy(); dd = np.clip(np.minimum(d, b - d), 0, 99); c *= (luz(9 * (1 - np.exp(-dd / 9)) + RUGA) * TRAMA)[..., None]
    i = 36; L = [np.array([[a, i], [a + 7, i], [a + 15, i]]) for a in np.arange(60, W - 60, 24)]; L += [np.stack([q[:, 0], H - 1 - q[:, 1]], 1) for q in L]; V = [np.array([[i, a], [i, a + 7], [i, a + 15]]) for a in np.arange(60, H - 60, 24)]; L += V + [np.stack([W - 1 - q[:, 0], q[:, 1]], 1) for q in V]
    fio(c, [(0, np.array(L, np.float32))], lambda i: hexa('#c72d65'), 4.2); s = np.clip(1 - (d - b) / 16, 0, 1) * .4 * M; return M * (1 - s), c * (1 - M[..., None]) / np.maximum(1 - M * (1 - s), 1e-3)[..., None]
if __name__ == '__main__':
    q = sys.argv[1]; lista = eval(sys.argv[2]) if len(sys.argv) > 2 else None
    if q == 'area': 
        a = np.zeros(N)
        for f in sorted(glob.glob(FOTOS + '/f*.npz'))[::3]: a = np.maximum(a, np.bincount(np.load(f)['n'].ravel(), minlength=N)[:N])
        np.save(FOTOS + '/area.npy', a)
    elif q == 'fundos': fundos(lista)
    elif q == 'finais': [finais(v) for v in lista or range(3)]
    else:
        MOLDE, VIES = moldura()
        for k in lista: quadro(k)
