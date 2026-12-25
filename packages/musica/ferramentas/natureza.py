"""Recorta e limpa as gravações do Freesound (lista em CREDITOS.md). Uso: python natureza.py <pasta com <id>.mp3> <saída> [só estes nomes]"""
import json, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfiltfilt

SR = 48000
src, out = sys.argv[1:3]
os.makedirs(out, exist_ok=True)

# nome: (gravação, começo, duração, corte grave, corte agudo, nível em dB, kbps)
LOOPS = {
    'amanhecer': (426276, 4, 44, 350, 5200, -31, 64),
    'dia': (426275, 2, 48, 350, 5200, -32, 64),
    'tarde': (414413, 8, 34, 300, 12000, -33, 56),
    'noite': (777702, 20, 44, 180, 12000, -31, 64),
    'noite-seca': (645706, 12, 44, 250, 12000, -32, 64),
    'chuva': (865323, 20, 30, 140, 12000, -28, 72),
    'vento': (575380, 3, 48, 90, 7000, -31, 48),
    'fogo': (637523, 3, 26, 120, 13000, -30, 64),
    'agua': (474288, 2, 28, 220, 12000, -31, 56),
}
# nome: (gravação, começo, fim, corte grave, corte agudo, pico, entrada, saída)
SHOTS = {
    'galo-1': (21711, 0.03, 2.03, 300, 9000, .5, .01, .15),
    'galo-2': (200339, 1.35, 3.35, 300, 9000, .5, .02, .2),
    'galinhas': (724216, 0.0, 9.5, 260, 9000, .4, .3, 1.2),
    'boi': (513565, 2.9, 4.95, 90, 2600, .5, .15, .3),
    'carro-de-boi': (36139, 9.0, 33.0, 160, 7000, .45, 3.0, 5.0),
    'trovao': (107518, 9.0, 27.0, 30, 700, .7, .6, 5.0),
    'cachorro': (581478, 0.05, 1.6, 200, 4000, .35, .03, .5),
    # The same dog: alone twice, two in a row and three in a row.
    'latido-1': (449490, 1.40, 1.88, 120, 9000, .5, .01, .15),
    'latido-2': (449490, 4.02, 4.52, 120, 9000, .5, .01, .15),
    'latido-3': (449490, 7.10, 8.08, 120, 9000, .5, .01, .15),
    'latido-4': (449490, 7.10, 8.66, 120, 9000, .5, .01, .18),
    'machado': (753925, 1.7, 2.9, 90, 9000, .5, .02, .3),
    'bigorna': (386130, 0.0, .75, 200, 9000, .4, .002, .2),
    'cascos': (571312, 2.0, 9.0, 120, 6000, .4, .8, 1.5),
    'sino': (153580, 20.0, 25.0, 170, 3400, .5, .004, 1.8),
    'quero-quero': (240518, 0.0, 2.3, 700, 9000, .35, .02, .1),
    'pomba': (735366, .85, 3.5, 250, 2500, .4, .05, .3),
    'bem-te-vi-1': (762877, 1.04, 2.35, 1700, 10000, .4, .02, .25),
    # The same bird leaving the first word out, as they do.
    'bem-te-vi-2': (762877, 1.37, 2.35, 1700, 10000, .4, .02, .25),
    # Whole songs of the same bird, from the first note to the last.
    'canario-1': (791284, .6, 8.5, 3800, 11000, .35, .08, .25),
    'canario-2': (791284, 10.8, 21.4, 3800, 11000, .35, .15, .3),
    'canario-3': (791284, 28.0, 32.85, 3800, 11000, .35, .1, .25),
    'canario-4': (791284, 36.95, 40.65, 3800, 11000, .35, .08, .25),
    'seriema-1': (560319, 18.0, 27.5, 1200, 9000, .4, .05, 1.2),
    'seriema-2': (560319, 46.0, 55.0, 1200, 9000, .4, .25, 1.2),
}


def read(id, start, seconds, low, high, stereo):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{src}/{id}.mp3', '-ss', str(start), '-t', str(seconds), '-ar', str(SR), '-ac', '2' if stereo else '1', '-f', 'f32le', '-'], capture_output=True).stdout
    x = np.frombuffer(raw, np.float32).astype(float).reshape(-1, 2 if stereo else 1)
    x = sosfiltfilt(butter(2, low, 'high', fs=SR, output='sos'), x, axis=0)
    return sosfiltfilt(butter(3, high, 'low', fs=SR, output='sos'), x, axis=0)


def write(name, x, kbps):
    sf.write(f'{out}/{name}.wav', x, SR)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{out}/{name}.wav', '-c:a', 'libopus', '-b:a', f'{kbps}k', f'{out}/{name}.ogg'], check=True)


def loop(item):
    name, (id, start, seconds, low, high, db, kbps) = item
    fade = 4
    x = read(id, start, seconds, low, high, True)
    n = fade * SR
    t = np.linspace(0, np.pi / 2, n)[:, None]
    # The end melts into the beginning, so it turns with no seam.
    y = x[n:].copy()
    y[-n:] = y[-n:] * np.cos(t) + x[:n] * np.sin(t)
    y *= 10 ** (db / 20) / np.sqrt((y ** 2).mean())
    y = np.tanh(y * 1.3) / 1.3
    write(name, y, kbps)
    return name, round(len(y) / SR, 4)


def shot(item):
    name, (id, a, b, low, high, peak, rise, fall) = item
    x = read(id, a, b - a, low, high, False)[:, 0]
    x[: int(rise * SR)] *= np.linspace(0, 1, int(rise * SR))
    x[-int(fall * SR):] *= np.linspace(1, 0, int(fall * SR)) ** 1.5
    write(name, x * peak / np.abs(x).max(), 48)
    return name, round(len(x) / SR, 4)


only = sys.argv[3:]
if only:
    LOOPS, SHOTS = ({k: v for k, v in d.items() if k in only} for d in (LOOPS, SHOTS))
with ThreadPoolExecutor(4) as pool:
    print(json.dumps({'loops': dict(pool.map(loop, LOOPS.items())), 'shots': dict(pool.map(shot, SHOTS.items()))}, indent=1))
