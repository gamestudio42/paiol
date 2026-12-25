"""Faz as cordas da viola caipira a partir de gravações CC0 de guitarra acústica de corpo oco.

A viola tem cinco pares de cordas de aço. Nos pares graves uma corda soa uma oitava acima da outra; nos agudos as
duas são iguais, com um fio de desafinação. Cada nota daqui é um par desses, tocado com o polegar, com o corpo de
madeira por cima. Uso: python viola.py <pasta Samples da Karoryfer> <pasta de saída>
"""
import json, os, sys
import numpy as np
import soundfile as sf
from scipy.signal import butter, fftconvolve, resample_poly, sosfilt

SR = 48000
rng = np.random.default_rng(1890)
NAMES = ['c', 'db', 'd', 'eb', 'e', 'f', 'gb', 'g', 'ab', 'a', 'bb', 'b']
src, out = sys.argv[1:3]


def sample(midi, take, force='mf', guitar='green'):
    """As gravações usam a oitava escrita da guitarra, uma acima da que soa."""
    path = f'{src}/{guitar}/ord/twang_{NAMES[midi % 12]}{midi // 12}_{force}_rr{take}.wav'
    if not os.path.exists(path):
        return None
    x, sr = sf.read(path)
    x = x if x.ndim == 1 else x.mean(1)
    # Every take starts at its attack.
    start = np.argmax(np.abs(x) > np.abs(x).max() * 0.06)
    return resample_poly(x[max(0, start - 60):], SR // 300, sr // 300)


def nearest(midi, take):
    for off in (0, -1, 1, -2, 2, -3, 3):
        x = sample(midi + off, take)
        if x is not None:
            return bend(x, 2 ** (-off / 12))
    raise SystemExit(f'sem amostra perto de {midi}')


def bend(x, rate):
    t = np.arange(0, len(x) - 1, rate)
    return np.interp(t, np.arange(len(x)), x)


def steel(freq, seconds, bright):
    """Uma corda fina de aço, calculada: um estalo que dá voltas e vai perdendo brilho."""
    n = int(seconds * SR)
    k = np.arange(1, int(min(40, 11000 / freq)) + 1)
    stiff = 1 + 0.00018 * k * k
    decay = 0.55 + 0.35 * (freq / 440) + 0.16 * k ** 1.25 * (1.3 - bright)
    loud = np.sin(np.pi * k * 0.13) / k ** (1.35 - bright * 0.45)
    t = np.arange(n) / SR
    phase = rng.uniform(0, 0.6, len(k))
    y = np.zeros(n)
    for i in range(len(k)):
        f = freq * k[i] * stiff[i]
        if f < 15000:
            y += loud[i] * np.exp(-t * decay[i]) * np.sin(2 * np.pi * f * t + phase[i])
    return y * np.minimum(1, t / 0.0012)


def body():
    """Pinho e jacarandá: as ressonâncias da caixa."""
    n = int(0.12 * SR)
    t = np.arange(n) / SR
    h = np.zeros(n)
    for f, a, d in [(118, .9, 34), (228, 1, 44), (292, .5, 60), (418, .6, 70), (560, .42, 85), (735, .4, 100), (980, .3, 130), (1420, .25, 160), (2300, .2, 220)]:
        h += a * np.exp(-t * d) * np.sin(2 * np.pi * f * t)
    h += 0.5 * rng.normal(0, 1, n) * np.exp(-t * 260)
    h *= 0.35 / np.sqrt((h ** 2).sum())
    h[0] += 1
    return h


BODY = body()
hp = butter(2, 95, 'high', fs=SR, output='sos')
air = butter(1, 2600, 'high', fs=SR, output='sos')
mud = butter(2, [190, 420], 'band', fs=SR, output='sos')


def fit(x, n):
    x = x[:n]
    return np.pad(x, (0, n - len(x)))


def level(x):
    return x / (np.sqrt((x[: SR // 2] ** 2).mean()) + 1e-9)


def course(midi, take, seconds):
    n = int(seconds * SR)
    freq = 440 * 2 ** ((midi - 69) / 12)
    cents = rng.uniform(3, 6)
    gap = int(rng.uniform(0.007, 0.013) * SR)
    first = level(fit(nearest(midi, take), n))
    paired = midi < 60
    other = midi + 12 if paired else midi
    second = level(fit(bend(nearest(other, take % 2 + 1), 2 ** (cents / 1200)), n))
    wire = level(steel(440 * 2 ** ((other - 69 - cents / 200) / 12), seconds, 0.75))
    low = level(steel(freq * 2 ** (cents / 2400), seconds, 0.55))
    y = first * 0.8 + low * 0.28
    y[gap:] += (second * (0.42 if paired else 0.55) + wire * (0.3 if paired else 0.36))[:-gap]
    y = sosfilt(hp, fftconvolve(y, BODY)[:n])
    y = y - 0.35 * sosfilt(mud, y) + 0.55 * sosfilt(air, y)
    # The thumb on the steel, just before the note.
    nail = rng.normal(0, 1, 500) * np.exp(-np.arange(500) / 70)
    y[:500] += sosfilt(air, nail) * 0.35
    return y


def close(y, tail=0.35):
    n = int(tail * SR)
    y = y.copy()
    y[-n:] *= np.linspace(1, 0, n) ** 1.6
    y[:24] *= np.linspace(0, 1, 24)
    return y


def pack(name, notes, make, seconds, rate):
    """Todas as notas em fila num arquivo só, com um silêncio entre elas, e a lista de onde cada uma começa."""
    gap = np.zeros(int(0.06 * SR))
    parts, index, at = [], [], 0.0
    for midi, take in notes:
        y = close(make(midi, take, seconds))
        y /= np.abs(y).max() / 0.7 * 1.0
        # Same loudness for every note, not the same peak.
        y *= 0.105 / np.sqrt((y[: int(SR * 0.6)] ** 2).mean())
        y = np.tanh(y * 1.05)
        parts += [y, gap]
        index.append([midi, round(at, 4), seconds])
        at += seconds + 0.06
    audio = np.concatenate(parts)
    sf.write(f'{out}/{name}.wav', audio, SR)
    os.system(f'ffmpeg -v error -y -i {out}/{name}.wav -c:a libopus -b:a {rate}k -vbr on -application audio {out}/{name}.ogg')
    return index


def plain(midi, take, seconds):
    """O bordão do violão, sem par."""
    n = int(seconds * SR)
    y = level(fit(nearest(midi, take), n)) + 0.25 * level(steel(440 * 2 ** ((midi - 69) / 12), seconds, 0.2))
    y = fftconvolve(y, BODY)[:n]
    return sosfilt(butter(2, 1500, 'low', fs=SR, output='sos'), y)


os.makedirs(out, exist_ok=True)
index = {
    'viola': pack('viola', [(m, r) for m in range(45, 88, 2) for r in (1, 2)], course, 3.0, 72),
    'bordao': pack('bordao', [(m, 1) for m in (40, 43, 46, 49, 52, 55)], plain, 2.2, 56),
}
json.dump(index, open(f'{out}/cordas.json', 'w'))
