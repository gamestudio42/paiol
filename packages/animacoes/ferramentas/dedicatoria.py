# A dedicatoria, bordada em linho entre as duas aberturas. O texto fica em abertura/dedicatoria.json (rode moldes.mjs depois de mudar).
# uso: python3 ferramentas/dedicatoria.py quadros/ [desenho ...]
import json
from vinheta import *
TOTAL = 64; TEXTO = json.load(open(MOL + '../dedicatoria.json')); LET = json.load(open(MOL + 'letras.json'))
COR = ['#c72d65', '#177f72', '#4a1226', '#c4512a']; TEMPO = [(3, 11), (15, 10), (31, 6), (38, 5)]  # quando cada linha comeca, e em quantos desenhos se borda
FLORES = [lambda: folha(110, 800, 130, -.9), lambda: folha(160, 830, 150, -.2), lambda: folha(80, 760, 110, -1.7), lambda: flor(112, 800, 98, 6, 'pink', 'clara'), lambda: flor(262, 842, 60, 5, 'poamar', 'ceu4', l='#c72d65'), lambda: flor(66, 640, 46, 5, 'azulf', 'claro', rot=.3),
    lambda: folha(1490, 120, 130, 2.3), lambda: folha(1450, 90, 140, 2.9), lambda: folha(1530, 150, 110, 1.5), lambda: flor(1492, 108, 92, 6, 'vermelha', 'claro', rot=.2, l='#ffe1ea'), lambda: flor(1346, 74, 56, 5, 'azulf', 'clara', rot=.4), lambda: flor(1540, 262, 48, 5, 'poamar', 'ceu4', l='#c72d65')]
E['azulf'] = E['poazul']; E['linho'] = liso('#fbeeda')
def pano_():
    """o linho, com o vies de chita em volta"""
    M.comeca(s, W, H); cola([(-20, -20), (1620, -20), (1620, 920), (-20, 920)], E['amarela'], dentro=0, sombra=0, alto=0, esc=.42)
    cola([(38, 38), (1562, 38), (1562, 862), (38, 862)], E['linho'], '#c72d65', dentro=14, alto=9, fofo=12, ruga=.45, trama=.06); return M.C[..., :3].clip(0, 255).copy()
def ramo(t, f):
    """um raminho bordado embaixo do nome"""
    if f <= 0: return
    c = np.array([(800 + u, 536 + 10 * math.sin(u / 60)) for u in np.linspace(-150, 150, 60)]); c = c[:max(2, int(60 * f))]; T = tracos(H, W, [c * s], 5); poe(t, T, hexa('#3b9c5d') * luz(cv2.GaussianBlur(T, (0, 0), 1.4) * 6)[..., None], .35, (3, 3), 2)
    for i, u in enumerate((-120, -72, 0, 72, 120)):
        if (u + 150) / 300 <= f:
            v = 536 + 10 * math.sin(u / 60); m = np.zeros((H, W), np.uint8)
            if u: cv2.ellipse(m, (int((u + 800) * s), int((v - 12 * (-1) ** i) * s)), (17, 8), 35 * (-1) ** i, 0, 360, 255, -1, cv2.LINE_AA)
            else: [cv2.ellipse(m, (int((800 + 13 * math.cos(a)) * s), int((v + 13 * math.sin(a)) * s)), (13, 9), math.degrees(a), 0, 360, 255, -1, cv2.LINE_AA) for a in np.arange(0, 6.28, 6.283 / 5)]
            m = m.astype(np.float32) / 255; poe(t, m, cetim(m, '#3b9c5d' if u else '#e2487c', 6, 1.2, 4), .35, (3, 3), 2)
def quadros(pasta, so=None):
    base = pano_(); linhas = [(molde(f'linha{i}'), cetim(molde(f'linha{i}'), COR[i], (11, 8, 6, 5)[i], .9, (7, 5, 4, 3)[i])) for i in range(len(TEXTO))]; z = np.array(O) * s
    M.comeca(s, W, H); pecas = []; 
    for f in FLORES: M.comeca(s, W, H); f(); pecas.append(M.tira())
    def ag(): E['aco'] = liso('#dfe3ee'); cola(P((0, 0), (40, -20), (232, -92), (246, -90), (240, -78), (46, -11)), E['aco'], dentro=0, fofo=4, alto=8, ruga=0, trama=0)
    agulha = solta(ag); bica = solta(faz_canario(0, True)); voa = {a: solta(faz_canario(a)) for a in (1, 0, -1)}
    for k in range(TOTAL):
        if so is not None and k not in so: continue
        t = base.copy()
        for j, (im, x, y) in enumerate(pecas):
            c = 1 + (j % 6) * 1.5 + (j // 6) * 3
            if k > c: cobre(t, im, x, y, .42, (8, 6), 7)
            elif k > c - 1: cobre(t, im, x - 6, y - 40, .4, (44, 16), 14)
        ponta = None
        for (m, c), (ini, dur), i in zip(linhas, TEMPO, range(9)):
            f = (k - ini) / dur
            if f <= 0: continue
            if f >= 1: poe(t, m, c, .35, (4, 3), 2); continue
            a, b = LET[f'linha{i}'][0][1], LET[f'linha{i}'][-1][2]; x = a + (b - a) * f; g = np.clip((x - xx - (yy - TEXTO[i][2] * s) * .2) / 3, 0, 1); poe(t, m * g, c, .35, (4, 3), 2); ponta = (x / s, TEXTO[i][2] + TEXTO[i][3] * .3 * math.sin(k * 2.2))
        ramo(t, (k - 26) / 4)
        if ponta:
            x, y = ponta; fim = np.array([(x + 232) * s, (y - 88) * s]); q = np.linspace(0, 1, 40)[:, None]; meio = fim + (120, 200 + 40 * math.sin(k)); T = tracos(H, W, [(1 - q) ** 2 * fim + 2 * q * (1 - q) * meio + q * q * np.array((W + 40, H * .6))], 5)
            poe(t, T, hexa(COR[0]) * luz(cv2.GaussianBlur(T, (0, 0), 1.4) * 6)[..., None], .35, (12, 9), 5); im, u, v = gira(agulha[0], agulha[1] - z[0], agulha[2] - z[1], .08 * math.sin(k * 2.2)); cobre(t, im, u + x * s, v + y * s, .4, (18, 13), 7)
        n = k - 40; L = [(1500, 420), (1400, 380), (1290, 330), (1200, 290), (1130, 252), (1098, 226)]  # o canario da outra abertura vem pousar no nome
        if 0 <= n:
            if n < len(L): x, y = L[n]; a = (1, 0, -1, 0)[n % 4]; im, u, v = gira(voa[a][0], voa[a][1] - z[0], voa[a][2] - z[1], .1, .7)
            else: x, y = 1092, 215; im, u, v = gira(bica[0], bica[1] - z[0], bica[2] - z[1], (0, .05, 0, 0, -.14, -.14, 0, 0)[n % 8], .7)
            cobre(t, im, u + x * s, v + y * s, .38, (8, 6), 6)
        cv2.imwrite(f'{pasta}/s{k:03d}.png', cv2.resize(t.clip(0, 255).astype(np.uint8), (1600, 900), interpolation=cv2.INTER_AREA)[..., ::-1])
if __name__ == '__main__': os.makedirs(sys.argv[1], exist_ok=True); cv2.setNumThreads(1); quadros(sys.argv[1], [int(a) for a in sys.argv[2:]] or None)
