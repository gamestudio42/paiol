# A abertura do Paiol: a roca da tela inicial costurada retalho por retalho, ate virar a propria tela inicial, com o nome do jogo no lugar em que o menu o mostra.
# uso: python3 ferramentas/chegada.py quadros/ [desenho ...]
import sys, os, numpy as np, cv2
import mesa as M, roca
from mesa import *
MOL = os.path.abspath(os.path.dirname(__file__) + '/../abertura/moldes') + '/'; TOTAL = 96; s, W, H = 1.5, 2400, 1350
# (primeiro retalho, desenho em que ele chega, desenho em que chega o ultimo da parte)
PARTES = [(0, 0, 0), (1, 2, 9), (6, 11, 11), (7, 12, 14), (11, 15, 20), (18, 21, 24), (25, 25, 28), (33, 29, 34), (42, 35, 40), (47, 41, 43), (58, 44, 47), (67, 48, 53), (87, 54, 57), (102, 58, 60), (114, 61, 66), (138, 0, 0)]
NOME = 69  # a borda do nome; depois vem uma letra a cada dois desenhos
def quando():
    t = []
    for (a, x, y), (b, *_) in zip(PARTES, PARTES[1:]): t += list(np.floor(np.linspace(x, y, b - a)).astype(int)) if b - a > 1 else [x]
    return t
def cobre(t, im, x, y, sombra, desf, bl):
    im = im.astype(np.float32); h, w = im.shape[:2]; f = 70; x, y = int(x), int(y); X0, Y0, X1, Y1 = max(0, x - f), max(0, y - f), min(W, x + w + f), min(H, y + h + f)
    if X1 <= X0 or Y1 <= Y0: return
    A = np.zeros((h + 2 * f, w + 2 * f), np.float32); A[f:f + h, f:f + w] = im[..., 3] / 255; c = np.zeros(A.shape + (3,), np.float32); c[f:f + h, f:f + w] = im[..., :3]
    r = np.s_[Y0 - y + f:Y1 - y + f, X0 - x + f:X1 - x + f]; q = t[Y0:Y1, X0:X1]; so = np.roll(cv2.GaussianBlur(A, (0, 0), bl), desf, (0, 1))[r][..., None] * sombra; q *= 1 - so; q += hexa('#3a0c1c') * so; a = A[r][..., None]; q *= 1 - a; q += c[r] * a
def nome():
    """o nome do jogo como esta nos menus: a borda sozinha e cada letra solta, ja no tamanho e no lugar da tela inicial"""
    L = cv2.cvtColor(cv2.imread(MOL + 'logo.webp', -1), cv2.COLOR_BGRA2RGBA).astype(np.float32); ls = [cv2.imread(f'{MOL}paiol{k}.png', 0).astype(np.float32) / 255 for k in range(5)]
    borda = np.max(ls, 0); f2 = np.clip(cv2.GaussianBlur((edt(borda < .5) < 33).astype(np.float32), (0, 0), 1.2) * 2 - .5, 0, 1) * 255; a = np.argwhere(f2 > 8); y0, x0 = np.maximum(0, a.min(0) - 4); h, w = L.shape[:2]; ls = [l[y0:y0 + h, x0:x0 + w] for l in ls]; assert ls[0].shape == (h, w)
    m = np.clip(cv2.dilate(np.max(ls, 0), np.ones((9, 9))) * 1.0, 0, 1)[..., None]; claro = pano(np.broadcast_to(hexa('#fffafb'), (h, w, 3)), np.ones((h, w), np.float32), alto=0, ruga=.5)
    vazio = L.copy(); vazio[..., :3] = L[..., :3] * (1 - m) + claro[..., :3] * m; k = 740 * s / w; T = (round(w * k), round(h * k)); g = lambda i: cv2.resize(i, T, interpolation=cv2.INTER_CUBIC).clip(0, 255); X, Y = int(W / 2 - T[0] / 2), int(81 * s)
    # cada letra leva a propria sombra: entre ela e a borda vale o que esta no logotipo pronto
    peso = [cv2.GaussianBlur(cv2.dilate(l, np.ones((13, 13))), (0, 0), 1.5)[..., None] for l in ls]; return g(vazio), [g(np.dstack([L[..., :3], l * 255])) for l in ls], [np.clip(g(np.repeat(p, 3, 2) * 255) / 255, 0, 1) for p in peso], g(L), X, Y
def quadros(pasta, so=None):
    M.comeca(s, W, H, True); roca.monta(); D = M.DIARIO; t = quando(); assert len(t) == len(D), (len(t), len(D)); luz_ = roca.clareia(); vazio, letras, peso, pronto, X, Y = nome()
    M.comeca(s, W, H); cola([(-20, -20), (1620, -20), (1620, 920), (-20, 920)], liso('#f3e2cd'), dentro=0, sombra=0, alto=0, ruga=.5, trama=.09); tela = M.C[..., :3].clip(0, 255).copy(); feito = 0
    for k in range(TOTAL):
        while feito < len(D) and t[feito] < k: im, x, y, (a, b, c, d), p = D[feito]; al = p[..., 3:] / 255.; q = tela[b:d, a:c]; q *= 1 - al; q += p[..., :3] * al; feito += 1
        if so is not None and k not in so: continue
        f = tela.copy()
        for j in range(feito, len(D)):
            if t[j] != k: break
            im, x, y, cx, p = D[j]
            if im is None: continue
            g = im.shape[1] > 1800; cobre(f, im, x - (0 if g else 14), y - (30 if g else 52), .42, (46, 30), 16)  # caindo: ainda fora do lugar, com a sombra longe
        f *= luz_
        if k == NOME: cobre(f, vazio, X, Y - 60, .4, (60, 30), 22)
        elif k > NOME:
            v = vazio.copy(); cai = None
            for i in range(5):
                c = NOME + 2 + 2 * i
                if k > c: v[..., :3] = v[..., :3] * (1 - peso[i]) + pronto[..., :3] * peso[i]
                elif k == c: cai = i
            if k > NOME + 11: v = pronto
            cobre(f, v, X, Y + (6 if k == NOME + 1 else 0), .55, (10, 7), 12)
            if cai is not None: cobre(f, letras[cai], X - 8, Y - 46, .45, (44, 18), 12)
        cv2.imwrite(f'{pasta}/s{k:03d}.png', cv2.resize(f.clip(0, 255).astype(np.uint8), (1600, 900), interpolation=cv2.INTER_AREA)[..., ::-1])
if __name__ == '__main__': os.makedirs(sys.argv[1], exist_ok=True); cv2.setNumThreads(1); quadros(sys.argv[1], [int(a) for a in sys.argv[2:]] or None)
