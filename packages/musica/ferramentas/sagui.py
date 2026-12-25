"""Cuts the voices of the marmosets out of the MarmAudio examples.

The recordings come from Audio_Examples.zip of https://zenodo.org/records/15017207 (CC BY 4.0).
Usage: python sagui.py <folder with the .wav files> <output folder>
"""
import json, subprocess, sys

import numpy as np
import soundfile as sf
from scipy.signal import butter, istft, resample_poly, sosfiltfilt, stft

src, out = sys.argv[1:3]
SR = 48000
# The calls sit around 7 kHz, which is thin and sharp on a computer speaker: played this much slower they stay a marmoset and get softer.
SLOWER = (4, 3)
# name: calls in a row, each with (recording, start, end, volume, silence after it)
VOICES = {
    'sagui-1': [('Twitter_211828', .2, 1.42, 1, 0)],
    'sagui-2': [('Twitter_748796', .27, 1.75, 1, 0)],
    'sagui-3': [('Twitter_245331', .15, 1.35, 1, 0)],
    'sagui-4': [('Trill_852106', .27, 1.1, 1, 0)],
    'sagui-5': [('Trill_73886', .3, .8, .8, .12), ('Trill_717061', .42, 1.05, 1, 0)],
    'sagui-6': [('Tsik_668216', .37, .6, .7, .07), ('Tsik_686420', .35, .55, 1, .1), ('Tsik_668216', .37, .6, .8, 0)],
    'sagui-7': [('Phee_506529', .25, 1.5, 1, 0)],
}


def call(name, start, end):
    x, rate = sf.read(f'{src}/{name}.wav', always_2d=True)
    x = sosfiltfilt(butter(4, [4200, 18000], 'band', fs=rate, output='sos'), x[:, 0])
    # The hiss of the room: what stays near the usual level of each band goes down.
    _, _, z = stft(x, rate, nperseg=1024, noverlap=768)
    level = np.abs(z)
    floor = np.percentile(level, 30, axis=1, keepdims=True)
    z *= np.clip((level / (floor * 4 + 1e-12) - 1) / 2, .04, 1)
    x = istft(z, rate, nperseg=1024, noverlap=768)[1][int(start * rate):int(end * rate)]
    x = resample_poly(x, SR * SLOWER[0], rate * SLOWER[1])
    rise, fall = int(.012 * SR), int(.07 * SR)
    x[:rise] *= np.linspace(0, 1, rise)
    x[-fall:] *= np.linspace(1, 0, fall) ** 1.5
    return x / np.abs(x).max()


def outdoors(x):
    """A little of the woods answering, so it does not sound shut in a room."""
    rng = np.random.default_rng(7)
    n = int(.5 * SR)
    tail = sosfiltfilt(butter(2, 5000, 'low', fs=SR, output='sos'), rng.standard_normal(n) * np.exp(-np.arange(n) / (.11 * SR)))
    tail[: int(.02 * SR)] = 0
    tail /= np.sqrt((tail ** 2).sum())
    x = np.concatenate([x, np.zeros(n)])
    return x + .3 * np.convolve(x, tail)[: len(x)]


lengths = {}
for voice, calls in VOICES.items():
    x = outdoors(np.concatenate([np.concatenate([call(name, a, b) * volume, np.zeros(int(gap * SR))]) for name, a, b, volume, gap in calls]))
    sf.write(f'{out}/{voice}.wav', x * .35 / np.abs(x).max(), SR)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{out}/{voice}.wav', '-c:a', 'libopus', '-b:a', '48k', f'{out}/{voice}.ogg'], check=True)
    lengths[voice] = round(len(x) / SR, 2)
print(json.dumps(lengths, indent=1))
