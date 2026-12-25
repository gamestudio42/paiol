# O som das cenas. A viola e os bichos sao os gravados da musica do jogo (CC0, creditos em packages/musica/CREDITOS.md); sem eles, e para o resto
# (sanfona, tambor, sinos, passos, pano), o som e feito aqui. Nenhuma melodia e de outra pessoa.
import sys, os, re, wave, subprocess, numpy as np
from scipy.signal import lfilter, butter, sosfilt, fftconvolve
from roteiro import R, CENA
AQUI = os.path.abspath(os.path.dirname(__file__) + '/..'); TX = 44100; DURA = R['DESENHOS'] / 8; n_ = int(DURA * TX)
rng = np.random.default_rng(1890)
nota = lambda nome: 440 * 2 ** (({'C': -9, 'D': -7, 'E': -5, 'F': -4, 'G': -2, 'A': 0, 'B': 2}[nome[0]] + nome.count('#') + 12 * (int(nome[-1]) - 4)) / 12)
tempo = lambda s: np.arange(int(s * TX)) / TX
def passa(x, f, tipo='low', ordem=2): return sosfilt(butter(ordem, f, tipo, fs=TX, output='sos'), x)
class Mesa:
    """uma pista de dois lados, do tamanho da cena"""
    def __init__(s): s.x = np.zeros((2, n_ + TX * 3))
    def poe(s, t, som, forca=1., lado=0.):
        i = int(t * TX)
        if i < 0 or i >= n_: return
        a = (lado + 1) * np.pi / 4; j = min(s.x.shape[1], i + len(som)); s.x[0, i:j] += som[:j - i] * forca * np.cos(a); s.x[1, i:j] += som[:j - i] * forca * np.sin(a)
# ---------- gravacoes ----------
SONS = os.environ.get('SONS', AQUI + '/../../apps/game/public/som'); NOTAS_TS = os.environ.get('NOTAS', AQUI + '/../musica/src/notes.ts'); _gravado = {}
def gravado(nome):
    """uma gravacao da pasta de sons do jogo, em uma pista so; None se nao houver"""
    if nome not in _gravado:
        f = f'{SONS}/{nome}.ogg'; _gravado[nome] = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(TX), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(np.float64) if os.path.exists(f) else None
    return _gravado[nome]
VIOLA = [(int(a), float(b)) for a, b in re.findall(r'\[(\d+), ([\d.]+)\]', open(NOTAS_TS).read().split('VIOLA_NOTES')[1].split(';')[0])] if os.path.exists(NOTAS_TS) and gravado('viola') is not None else []
def bicho(nome, falta):
    """o bicho gravado, sem o silencio do comeco, ou o feito aqui"""
    y = gravado(nome)
    if y is None: return falta
    y = y / np.abs(y).max(); y = y[max(0, int(np.argmax(np.abs(y) > .08)) - 400):]; y = y[:int(3 * TX)]; return y * np.minimum(1, (len(y) - np.arange(len(y))) / (.2 * TX))
# ---------- instrumentos ----------
def corda(f, dura=1.6, brilho=.5, apaga=.996):
    """corda dedilhada: um estalo de ruido que da voltas e vai perdendo o agudo"""
    volta = TX / f - .5; N = int(volta); r = volta - N; m = int(dura * TX); e = np.zeros(m); k = rng.uniform(-1, 1, N); k = brilho * k + (1 - brilho) * np.convolve(np.r_[k[-3:], k, k[:3]], np.ones(7) / 7, 'valid'); p = max(2, int(N * .13)); e[:N] = k - np.roll(k, p) * .9
    a = np.zeros(N + 3); a[0] = 1; a[N:N + 3] -= apaga * np.convolve([1 - r, r], [.5, .5]); y = lfilter([1], a, e); y *= np.minimum(1, (m - np.arange(m)) / (TX * .05)); return y / (np.abs(y).max() + 1e-9)
def corpo(x): return x * .7 + passa(x, [95, 260], 'band') * .7 + passa(x, [380, 700], 'band') * .45
def viola(f, dura=1.6, forca=1.):
    """cordas em pares, como na viola caipira: o par das graves e em oitava"""
    if VIOLA:
        alvo = 69 + 12 * np.log2(f / 440); perto = min(abs(n - alvo) for n, _ in VIOLA); tomadas = [q for q in VIOLA if abs(abs(q[0] - alvo) - perto) < .01]; n, ini = tomadas[int(rng.integers(len(tomadas)))]
        g = gravado('viola')[int(ini * TX):int((ini + 3) * TX)]; r = f / (440 * 2 ** ((n - 69) / 12)); m = min(int(dura * TX), int((len(g) - 2) / r)); y = np.interp(np.arange(m) * r, np.arange(len(g)), g); y *= np.minimum(1, (m - np.arange(m)) / (TX * .12)); return y / np.sqrt((y[:TX // 2] ** 2).mean() + 1e-12) * .2 * forca
    a = corda(f, dura, .55); b = corda(f * (2 if f < 260 else 1.0022), dura, .65); y = a.copy(); y[int(.006 * TX):] += b[:len(b) - int(.006 * TX)] * .75; return corpo(y) * forca
def sanfona(f, dura):
    t = tempo(dura); y = 0
    for d in (.9975, 1.0025): fase = 2 * np.pi * f * d * t + .6 * np.sin(2 * np.pi * 5 * t) * .05; y = y + sum(np.sin(fase * h) / h ** 1.15 * (1.25 if h % 2 else .8) for h in range(1, 12) if f * h < 9000)
    e = np.minimum(1, t / .07) * np.minimum(1, (dura - t) / .09); return passa(y * e, 3800) * .28 * (1 + .1 * np.sin(2 * np.pi * 1.7 * t))
def caixa(forca=1.):
    t = tempo(.5); y = np.sin(2 * np.pi * (78 * t + 5.5 * (1 - np.exp(-t * 28)))) * np.exp(-t * 11) + passa(rng.standard_normal(len(t)), [250, 1400], 'band') * np.exp(-t * 38) * .5; return y * forca
def aro(): t = tempo(.09); return passa(rng.standard_normal(len(t)), [1500, 4200], 'band') * np.exp(-t * 75)
def pandeiro(longo=.11): t = tempo(longo); return passa(rng.standard_normal(len(t)), 6500, 'high') * np.exp(-t * 34) * .6 + sum(np.sin(2 * np.pi * f * t) for f in (7430, 8910, 10350)) * np.exp(-t * 42) * .09
def sino(f, dura=1.2, razoes=((1, 1, 5), (2.02, .55, 7), (2.74, .5, 8), (4.1, .3, 13), (5.43, .2, 18))):
    t = tempo(dura); return sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * q) for r, a, q in razoes) * np.minimum(1, t / .001) * np.minimum(1, (dura - t) / .05)
# ---------- pano, bichos e chao ----------
def retalho_(): t = tempo(.16); f = rng.uniform(110, 170); return np.sin(2 * np.pi * f * t * (1 - t)) * np.exp(-t * 34) * .55 + passa(rng.standard_normal(len(t)), [350, 1700], 'band') * np.exp(-t * 32) * .5
def linha(dura=.32): t = tempo(dura); return passa(rng.standard_normal(len(t)), [2600, 6500], 'band') * np.sin(np.pi * t / dura) ** 2 * (.6 + .4 * np.sin(2 * np.pi * 46 * t)) * .35
def casco(): t = tempo(.12); f = rng.uniform(290, 380); return np.sin(2 * np.pi * f * t) * np.exp(-t * 60) * .5 + passa(rng.standard_normal(len(t)), [200, 1100], 'band') * np.exp(-t * 48) * .7
def pe(): t = tempo(.1); return passa(rng.standard_normal(len(t)), [150, 800], 'band') * np.exp(-t * 45) * .6
def ave(base, voltas):
    """um passarinho: assobios curtos que sobem e descem"""
    p = []
    for _ in range(voltas): d = rng.uniform(.06, .12); t = tempo(d); f = base * rng.uniform(.9, 1.15); p += [np.sin(2 * np.pi * (f * t + f * rng.choice([-.8, .9]) * t ** 2)) * np.sin(np.pi * t / d) ** 1.5, np.zeros(int(rng.uniform(.03, .07) * TX))]
    return np.concatenate(p) * .3
def garganta(f, dura, formas=(900, 1900, 2900), aspero=.25):
    """voz de bicho: uma fonte com harmonicos, moldada por tres ressonancias. `f` e a altura ao longo do tempo, 0 a 1"""
    t = tempo(dura); alt = np.interp(t / dura, np.linspace(0, 1, len(f)), f); fase = 2 * np.pi * np.cumsum(alt * (1 + aspero * .06 * passa(rng.standard_normal(len(t)), 90))) / TX
    y = sum(np.sin(fase * h) / h ** .6 for h in range(1, 14)) + aspero * rng.standard_normal(len(t)); y = sum(passa(y, [c * .8, c * 1.25], 'band') * a for c, a in zip(formas, (1, .8, .4))); e = np.minimum(1, t / .015) * np.minimum(1, (dura - t) / .05); y *= e; return y / np.abs(y).max()
def sala(x, dura=1.1, quanto=.16):
    m = int(dura * TX); t = np.arange(m) / TX; o = x.copy()
    for c in (0, 1): h = passa(rng.standard_normal(m), 4200) * np.exp(-t * 5.5); h[:int(.012 * TX)] = 0; h /= np.sqrt((h ** 2).sum()); o[c] += fftconvolve(x[c], h)[:x.shape[1]] * quanto
    return o
def ar(f, forca): y = passa(rng.standard_normal(n_ + TX * 3), f, 'band'); return y * forca * (1 + .4 * np.sin(2 * np.pi * .13 * np.arange(len(y)) / TX))
def colcha(m, ate):
    """os retalhos caindo no lugar, e a linha que passa"""
    t = .3
    while t < ate: m.poe(t, retalho_(), .5 * rng.uniform(.6, 1), rng.uniform(-.6, .6)); t += rng.uniform(.06, .15)
    for t in np.arange(.5, ate + .2, .52): m.poe(t, linha(), .3, rng.uniform(-.5, .5))
def folia():
    fundo, musica = Mesa(), Mesa(); colcha(fundo, 2.9); fundo.x += ar([300, 900], .012)
    t = np.arange(fundo.x.shape[1]) / TX; grilo = np.sin(2 * np.pi * 4300 * t) * (np.sin(2 * np.pi * 17 * t) > .2) * (np.sin(2 * np.pi * .9 * t) > -.1); fundo.x += passa(grilo, [3800, 4800], 'band') * .010 * np.array([[1], [.6]])
    B = .6; T0 = 2.6; ACORDE = dict(D=('D3', 'A3', 'D4', 'F#4', 'A4'), G=('G2', 'B3', 'D4', 'G4', 'B4'), A=('A2', 'A3', 'C#4', 'E4', 'G4'))
    HARM = 'DDGADGAAD'; VOZ = [('F#5', 1), ('A5', 1), ('A5', .5), ('G5', .5), ('F#5', 1), ('B5', 1), ('A5', .5), ('G5', .5), ('E5', 2), ('F#5', .5), ('F#5', .5), ('A5', 1), ('B5', 1), ('A5', .5), ('G5', .5), ('A5', .5), ('G5', .5), ('E5', 1), ('E5', .5), ('G5', .5), ('C#5', 1), ('D5', 1.9)]
    TERCA = dict(zip(('F#5', 'A5', 'G5', 'B5', 'E5', 'C#5', 'D5'), ('D5', 'F#5', 'E5', 'G5', 'C#5', 'A4', 'A4')))
    for b, h in enumerate(HARM):
        t = T0 + b * 2 * B; c = ACORDE[h]
        if b == len(HARM) - 1:
            for i, x in enumerate(c): musica.poe(t + i * .028, viola(nota(x), 2.2), .34, -.25)
            musica.poe(t, caixa(1), .55, .1); musica.poe(t, pandeiro(.5), .2, .4); break
        musica.poe(t, viola(nota(c[0]), 1.3), .42, -.3)
        for i, (q, ns) in enumerate([(.5, (2, 3)), (1, (1,)), (1.25, (3,)), (1.5, (2, 4)), (1.75, (3,))]):
            for j, x in enumerate(ns): musica.poe(t + q * B + j * .012 + rng.uniform(0, .006), viola(nota(c[x]), 1.), .24, -.3 + .15 * (i % 2))
        for q in (0, .5, 1, 1.5): # a segunda viola repica por cima
            for j in (2, 3, 4): musica.poe(t + q * B + j * .01, viola(nota(c[j]) * (2 if j == 2 else 1), .5), .09 * (1.2 if q % 1 else .8), .45)
        for q, f in ((0, 1), (.75, .45), (1, .75), (1.5, .5)): musica.poe(t + q * B, caixa(f), .6, .1)
        for q in np.arange(0, 2, .25): musica.poe(t + q * B + rng.uniform(0, .004), pandeiro(), .20 if q % 1 == .5 else .09, .45); 
        for q in (.5, 1.25, 1.75): musica.poe(t + q * B, aro(), .13, .15)
    t = T0
    for x, d in VOZ: musica.poe(t, sanfona(nota(x), d * B * .97), .30, .2); musica.poe(t, sanfona(nota(TERCA[x]), d * B * .97), .22, .25); t += d * B
    # vem de longe: primeiro abafado e baixo, depois inteiro
    s = np.arange(musica.x.shape[1]) / TX; perto = np.clip((s - 2.6) / 6.4, 0, 1); longe = passa(musica.x, 900); m = (longe * (1 - perto) * 1.3 + musica.x * perto) * (.16 + .84 * perto ** 1.4)
    porta = tempo(.5); fundo.poe(6.6, bicho('cachorro', garganta((190, 260, 230, 330), .45, (700, 1500, 2600), .6) * np.exp(-porta[:int(.45 * TX)] * 3)), .05, .5)
    return sala(m, 1.2, .2) + fundo.x
def tropeiro():
    f, m = Mesa(), Mesa(); colcha(f, 3.1); f.x += ar([250, 800], .010)
    for t in np.r_[1.2, 2.3, np.arange(3.6, 16.5, 1.15)]: f.poe(t + rng.uniform(-.3, .3), ave(rng.choice([2900, 3500, 4200]), int(rng.integers(2, 6))), rng.uniform(.05, .11), rng.uniform(-.9, .9))
    galo = bicho('galo-1', np.concatenate([garganta((520, 640, 600), .17), np.zeros(int(.05 * TX)), garganta((640, 720), .13), np.zeros(int(.04 * TX)), garganta((760, 930, 900), .3), garganta((900, 880, 700, 480), .75)])); f.poe(3.0, galo, .15, .1)
    for t in (4.9, 5.05, 5.3, 7.7, 7.9, 12.9, 13.05, 13.35, 15.4): f.poe(t, garganta((430, 520, 400), .09, (1000, 2100, 3000), .4), .055, .3)
    # a tropa: cascos em quatro tempos, passos e o sino da madrinha; chega da direita
    passo, fim = 2 * np.pi, 10.3
    for i, atras in enumerate((2.0, 4.15, 6.3)):
        for t in np.arange(2.6 + i * .11, fim, .8 * 1.32 / 1.3 / 4): lado = np.clip((10.4 - t) * .13 + atras * .1 - .1, -.2, .9); perto = np.clip((t - 2.4) / 4.5, 0, 1); f.poe(t + rng.uniform(-.02, .02), casco(), .16 * perto * (1 - i * .15), lado)
    for t in np.arange(3.6, fim, .62): f.poe(t, pe(), .12, np.clip((10.4 - t) * .12 - .15, -.2, .8))
    for t in np.arange(5.6, 9.2, .29): f.poe(t, pe(), .07, -.6)
    for t in np.arange(2.2, fim + .3, .406): perto = np.clip((t - 1.8) / 5, .08, 1); f.poe(t + rng.uniform(-.03, .03), sino(1130 * rng.choice([1, 1, 1.006]), .8), .085 * perto * rng.uniform(.6, 1), np.clip((10.4 - t) * .13, 0, .8))
    for t in (11.7, 12.9, 14.3, 14.5, 16.0): f.poe(t, sino(1130, .7), .035, .05)
    for t in (9.55, 9.85): f.poe(t, garganta((420, 560, 330), .13, (750, 1500, 2600), .5), .15, .35)
    # a banca: a mesa, os tachos, os rolos de chita, os sacos de sal
    f.poe(11.05, retalho_(), .8, -.5); f.poe(11.1, linha(.4), .5, -.5)
    for d, h in ((0, 520), (.12, 690), (.21, 840)): f.poe(11.45 + d, sino(h, .7, ((1, 1, 9), (1.51, .7, 10), (2.3, .5, 13), (3.6, .4, 20))), .11, -.6)
    for d in (0, .08, .16, .24): f.poe(11.75 + d, retalho_(), .5, -.45)
    for d in (0, .15): f.poe(12.05 + d, caixa(.5), .4, -.35)
    # viola sozinha, ponteada, em la
    B = .7; T0 = 4.0; BRACO = dict(A=('A2', 'E3', 'A3', 'C#4', 'E4', 'A4'), D=('D3', 'A3', 'D4', 'F#4', 'A4', 'D5'), E=('E3', 'B3', 'D4', 'G#4', 'B4', 'E5')); CANTO = ['C#5', None, 'E5', None, 'F#5', None, 'E5', 'D5', 'G#4', None, 'B4', None, 'A4', None, 'C#5', 'E5', 'F#5', None, 'A5', 'F#5', 'E5', None, 'D5', 'B4', 'C#5', None, 'B4', 'G#4', 'A4', None, None, None]
    for b, h in enumerate('ADEAADEA'):
        c = BRACO[h]; t = T0 + b * 2 * B; g = .5 + .5 * min(1, b / 2)
        if t > DURA - 1.8: break
        m.poe(t, viola(nota(c[0]), 1.8), .30 * g, -.15)
        for q, x in ((.5, 2), (1, 1), (1.5, 3), (1.25, 2), (1.75, 2)): m.poe(t + q * B + rng.uniform(0, .008), viola(nota(c[x]), 1.2), .14 * g, -.2)
        for q in range(4):
            x = CANTO[b * 4 + q]
            if x: m.poe(t + q * B / 2, viola(nota(x), 1.5), .30 * g, .1); m.poe(t + q * B / 2 + .01, viola(nota(x) * 2 ** (-(4 if x[0] in 'CFG' else 3) / 12), 1.3), .15 * g, 0)
    for i, x in enumerate(('A2', 'E3', 'A3', 'C#4', 'E4', 'A4')): m.poe(T0 + 16 * B + i * .04, viola(nota(x), 1.8), .24, 0)
    return sala(m.x, 1., .16) + sala(f.x, .7, .08)
def asas(m, t0, t1, forca, de, para):
    for t in np.arange(t0, t1, .25): a = tempo(.2); m.poe(t, passa(rng.standard_normal(len(a)), [120, 750], 'band') * np.sin(np.pi * a / .2) ** 2, forca, de + (para - de) * (t - t0) / (t1 - t0))
def acorde(m, t, ns, forca, dura=2.4, abre=.03, lado=0.):
    for i, x in enumerate(ns): m.poe(t + i * abre, viola(nota(x), dura), forca, lado + .08 * i)
def estudio():
    """cada ponto do bordado e um som; o canario passa; o sol abre num acorde de viola; as letras sobem a escala"""
    f, m = Mesa(), Mesa(); f.x += ar([250, 800], .006); PONTOS = ['D4', None, 'F#4', None, 'A4', None, 'B4', None, 'A4', None, 'D5', None, 'B4', None, 'A4', 'F#4', None, 'A4', None, 'D5', None]
    acorde(m, .1, ('D3', 'A3'), .22, 2.8)
    for i, x in enumerate(PONTOS):
        t = (i + 1) / 8; f.poe(t, linha(.13), .55, .1); f.poe(t + .02, retalho_(), .22, .1)
        if x: m.poe(t, viola(nota(x), 1.6), .24, .05)
    acorde(m, 1.5, ('G2', 'D3', 'B3'), .16, 2.2)
    asas(f, 3.5, 5.3, .8, .8, -.8); f.poe(3.75, ave(3300, 4), .3, .5); f.poe(4.5, ave(3700, 3), .22, -.5); acorde(m, 4.1, ('A2', 'E4', 'G4'), .16, 1.8, .06)
    for d in (0, .125, .25, .375, .5): f.poe(5.75 + d, retalho_(), .8, rng.uniform(-.5, .5))
    acorde(m, 5.75, ('D3', 'A3', 'D4', 'F#4', 'A4', 'D5'), .34, 3.); f.poe(5.75, caixa(.7), .4)
    for i, x in enumerate(('A4', 'B4', 'D5', 'E5', 'F#5', 'E5', 'F#5', 'A5', 'B5', 'A5', 'F#5', 'A5')): t = 5.75 + (9 + i / 2.4) / 8; f.poe(t + .1, retalho_(), .4, -.4 + i * .07); m.poe(t + .1, viola(nota(x), 1.), .15, -.3 + i * .05)
    asas(f, 7.6, 8.4, .5, .8, .3); acorde(m, 7.75, ('G2', 'D3', 'G3', 'B3', 'D4'), .22, 2., .05); f.poe(8.7, ave(3500, 4), .3, .3); acorde(m, 8.75, ('D3', 'A3', 'D4', 'F#4'), .22, 1.8, .06)
    return sala(m.x, 1.2, .2) + sala(f.x, .6, .08)
def dedicatoria():
    """a mesma viola, sozinha e devagar"""
    f, m = Mesa(), Mesa(); f.x += ar([250, 800], .006); B = .5; ACORDES = [('D3', 'A3', 'F#4'), ('G2', 'B3', 'G4'), ('B2', 'F#3', 'D4'), ('A2', 'C#4', 'E4'), ('D3', 'A3', 'F#4')]; CANTO = [('F#4', 0), ('A4', 1), ('D5', 2), ('B4', 3), ('A4', 4.5), ('G4', 5), ('F#4', 6), ('A4', 7), ('B4', 8), ('C#5', 9), ('E5', 10), ('D5', 12)]
    for b, c in enumerate(ACORDES):
        t = .25 + b * 3 * B; m.poe(t, viola(nota(c[0]), 2.6), .26, -.2)
        for q, x in ((1, c[1]), (1.5, c[2]), (2, c[1])): m.poe(t + q * B, viola(nota(x), 1.6), .11, -.2)
    for x, q in CANTO: m.poe(.25 + q * B, viola(nota(x), 2.), .24, .12)
    acorde(m, .25 + 12 * B, ('D3', 'A3', 'D4', 'F#4', 'A4'), .15, 1.8, .07)
    for ini, dur in ((3, 11), (15, 10), (31, 6), (38, 5)):
        for k in range(ini, ini + dur): f.poe(k / 8, linha(.12), .30, (k - ini) / dur - .5)
    asas(f, 5., 5.75, .28, .8, .2); f.poe(6.1, ave(3400, 3), .16, .2); return sala(m.x, 1.4, .24) + sala(f.x, .6, .08)
def paiol():
    """um pano por vez, cada um com o seu som, e o nome do jogo no fim"""
    from chegada import quando; f, m = Mesa(), Mesa(); f.x += ar([250, 900], .010)
    for t in sorted(set(quando())): f.poe(t / 8 + .1, retalho_(), .55 * rng.uniform(.7, 1), rng.uniform(-.6, .6))
    for t in np.arange(.4, 8.2, .8): f.poe(t, linha(), .22, rng.uniform(-.5, .5))
    B = .5; ACORDE = dict(D=('D3', 'A3', 'D4', 'F#4', 'A4'), G=('G2', 'B3', 'D4', 'G4', 'B4'), A=('A2', 'A3', 'C#4', 'E4', 'G4')); CANTO = ['A4', None, 'D5', 'E5', 'F#5', None, 'E5', 'D5', 'B4', None, 'D5', None, 'B4', 'A4', None, None, 'A4', None, 'D5', 'E5', 'F#5', None, 'A5', None, 'G5', 'F#5', 'E5', None, 'C#5', None, 'E5', None]
    for b, h in enumerate('DDGDDDAA'):
        t = .5 + b * 2 * B; c = ACORDE[h]; m.poe(t, viola(nota(c[0]), 1.6), .30, -.25)
        for q, x in ((.5, 2), (1, 1), (1.25, 3), (1.5, 2), (1.75, 4)): m.poe(t + q * B, viola(nota(c[x]), 1.1), .13, -.25)
        if b > 1:
            for q in (0, 1.5): m.poe(t + q * B, caixa(.45), .3, .1)
            for q in np.arange(0, 2, .5): m.poe(t + q * B, pandeiro(), .10 if q % 1 else .05, .4)
        for q in range(4):
            x = CANTO[b * 4 + q]
            if x: m.poe(t + q * B / 2, viola(nota(x), 1.3), .27, .12)
    galo = bicho('galo-1', np.concatenate([garganta((520, 640, 600), .17), np.zeros(int(.05 * TX)), garganta((640, 720), .13), np.zeros(int(.04 * TX)), garganta((760, 930, 900), .3), garganta((900, 880, 700, 480), .75)])); f.poe(2.1, galo, .11, .5)
    if gravado('galinhas') is not None: f.poe(6.85, bicho('galinhas', None), .16, -.2)
    else: [f.poe(t, garganta((430, 520, 400), .09, (1000, 2100, 3000), .4), .07, -.2) for t in (6.9, 7.05, 7.3, 7.5)]
    for t in (1.4, 3.4, 4.6, 10.9): f.poe(t, ave(3300, 4), .12, rng.uniform(-.8, .8))
    f.poe(8.75, retalho_(), 1., 0); m.poe(8.75, viola(nota('A2'), 1.6), .3)
    for i, x in enumerate(('A4', 'C#5', 'E5', 'G5', 'A5')): t = (72 + 2 * i) / 8; f.poe(t, retalho_(), .7, -.4 + .2 * i); m.poe(t, viola(nota(x), 1.3), .30, -.3 + .15 * i)
    acorde(m, 10.25, ('D3', 'A3', 'D4', 'F#4', 'A4', 'D5'), .32, 1.7, .035); m.poe(10.25, caixa(.8), .45); m.poe(10.25, pandeiro(.4), .16, .4); return sala(m.x, 1.2, .2) + sala(f.x, .7, .1)
y = dict(folia=folia, tropeiro=tropeiro, estudio=estudio, dedicatoria=dedicatoria, paiol=paiol)[CENA]()[:, :n_]
y = passa(y, 45, 'high'); m = TX // 2; forte = np.sort([np.sqrt((y[:, i:i + m] ** 2).mean()) for i in range(0, n_ - m, m)])[-len(range(0, n_ - m, m)) // 2:]
y *= 10 ** (-18.5 / 20) / np.sqrt((forte ** 2).mean()); y = np.tanh(y * 1.2) / 1.2  # as duas cenas com a mesma altura, sem estourar
s = np.arange(n_) / TX; y *= np.minimum(1, s / .05) * np.clip((DURA - s) / .7, 0, 1)
saida = sys.argv[1] if len(sys.argv) > 1 else f'{AQUI}/cenas/{CENA}.wav'
with wave.open(saida, 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(TX); w.writeframes((np.clip(y, -1, 1).T * 32767).astype('<i2').tobytes())
