"""Sintetiza a trilha e os efeitos a partir dos eventos da luta. Uso: audio.py eventos.json saida.wav"""
import json, sys, wave
import numpy as np
SR = 44100
rs = np.random.default_rng(7)
def tt(d): return np.arange(int(d * SR)) / SR
def band(x, lo, hi):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); X[(f < lo) | (f > hi)] = 0; return np.fft.irfft(X, len(x))
def noise(d, lo, hi):
    n = band(rs.standard_normal(int(d * SR)), lo, hi); return n / (np.abs(n).max() + 1e-9)
def drum(f=62, d=0.6, k=7):
    t = tt(d); return np.sin(2 * np.pi * (f * t + f * 0.9 * (1 - np.exp(-t * 28)) / 28 * 2)) * np.exp(-t * k) + noise(d, 100, 1800) * np.exp(-t * 45) * 0.35
def metal(base, d=0.7, k=7):
    t = tt(d); s = sum(np.sin(2 * np.pi * base * r * t + rs.uniform(0, 6)) * np.exp(-t * k * (0.6 + r * 0.35)) / (1 + i * 0.35) for i, r in enumerate([1, 1.47, 2.09, 2.56, 3.41, 4.2, 5.43]))
    return s / 3 + noise(d, 3000, 12000) * np.exp(-t * 60) * 0.7
def bell(fs, d=0.9, gap=0.07):
    o = np.zeros(int((d + gap * len(fs)) * SR))
    for i, f in enumerate(fs):
        t = tt(d); n = (np.sin(2 * np.pi * f * t) + 0.35 * np.sin(4 * np.pi * f * t)) * np.exp(-t * 6); a = int(i * gap * SR); o[a:a + len(n)] += n
    return o * 0.4
def horn(f, d):
    t = tt(d); v = 1 + 0.004 * np.sin(2 * np.pi * 5.2 * t); ph = 2 * np.pi * f * np.cumsum(v) / SR
    return sum(np.sin(ph * h) / h ** 1.25 for h in range(1, 9)) * np.minimum(1, t / 0.06) * np.minimum(1, (d - t) / 0.18) * 0.4
def whoosh(d, lo, hi):
    return noise(d, lo, hi) * np.sin(np.pi * tt(d) / d) ** 2
data = json.load(open(sys.argv[1])); dur = data['total'] / data['fps']; N = int((dur + 1) * SR)
fx, mu = np.zeros((N, 2)), np.zeros((N, 2))
def put(buf, t, s, g=1.0, x=540):
    a = int(t * SR)
    if a >= N: return
    s = s[:N - a]; p = 0.5 + (x / 1080 - 0.5) * 0.6; buf[a:a + len(s), 0] += s * g * np.cos(p * np.pi / 2) * 1.41; buf[a:a + len(s), 1] += s * g * np.sin(p * np.pi / 2) * 1.41
def crunch():
    t = tt(0.3); return np.tanh((noise(0.3, 150, 2600) * np.exp(-t * 22) + np.sin(2 * np.pi * 95 * t) * np.exp(-t * 16)) * 2)
bank = {'swing': [whoosh(0.2, 500 + 150 * i, 3200 + 300 * i) for i in range(4)], 'hit': [crunch() for _ in range(6)], 'block': [metal(520 + 70 * i, 0.5, 11) for i in range(4)], 'clash': [metal(880 + 120 * i, 0.9, 5) for i in range(4)]}
pick = lambda k: bank[k][rs.integers(len(bank[k]))]
win = next(e['frame'] for e in data['events'] if e['type'] == 'win') / data['fps']
deaths = [e['frame'] / data['fps'] for e in data['events'] if e['type'] == 'death']
for e in data['events']:
    t, x, k = e['frame'] / data['fps'], e.get('x', 540), e['type']
    if k == 'swing': put(fx, t, pick('swing'), 0.5 if e['big'] else 0.3, x)
    elif k == 'hit':
        put(fx, t, pick('hit'), 0.95 if e['crit'] else 0.65, x)
        if e['crit']: put(fx, t, drum(48, 0.6, 6), 0.7, x)
    elif k == 'block': put(fx, t, pick('block'), 0.5, x)
    elif k == 'clash': put(fx, t, pick('clash'), 0.5, x)
    elif k == 'superblock': put(fx, t, metal(330, 1.2, 4), 0.7, x); put(fx, t, drum(55), 0.6, x)
    elif k == 'charge': put(fx, t, whoosh(0.55, 120, 900), 0.35, x)
    elif k == 'knock': put(fx, t, drum(150, 0.2, 20), 0.35, x)
    elif k == 'spawn': put(fx, t, bell([784, 988] if e['kind'] == 'flag' else [1175], 0.6), 0.35, x)
    elif k == 'grab': put(fx, t, bell([1318], 0.3), 0.3, x)
    elif k == 'flag': put(fx, t, bell([523, 659, 784, 1046], 1.0), 0.75, x)
    elif k == 'buff': put(fx, t, bell([392, 587, 784], 0.7, 0.05), 0.6, x); put(fx, t, metal(1250, 0.8, 6), 0.3, x)
    elif k == 'death': put(fx, t, drum(38, 1.8, 2.4), 1.3); put(fx, t, noise(1.2, 60, 1500) * np.exp(-tt(1.2) * 5), 0.6); put(fx, t, metal(210, 1.8, 2.5), 0.4)
# trilha: tambores de guerra que aceleram a cada morte
pat = [1, 0, 0, .5, 0, 0, .8, 0, 1, 0, .5, 0, .8, 0, .6, .6]; full = [1, .3, .5, .6, .4, .3, .9, .4, 1, .4, .6, .4, .9, .5, .8, .8]
big, tom, hat = drum(52, 0.8, 5.5), drum(98, 0.35, 11), noise(0.06, 5000, 12000) * np.exp(-tt(0.06) * 70); t, i = 0.0, 0
while t < win - 0.05:
    lv = sum(d <= t for d in deaths); step = 60 / (118 + 12 * lv) / 4; j = i % 16
    if pat[j] > .7: put(mu, t, big, 0.6 * pat[j])
    if (full if lv else pat)[j] and pat[j] <= .7: put(mu, t, tom, 0.33 * (full if lv else pat)[j], 300 + 480 * (i % 2))
    if lv >= 2: put(mu, t, hat, 0.12)
    if i % 64 == 0: put(mu, t, horn([73.4, 73.4, 87.3, 65.4][(i // 64) % 4], min(step * 60, max(0.4, win - t))), 0.34)
    if i % 128 == 112: put(mu, t, horn(146.8, step * 7), 0.22); put(mu, t + step * 8, horn(174.6, step * 7), 0.22)
    t += step; i += 1
w = win + 0.55
for dt, f, d in [(0, 293.7, .22), (.24, 293.7, .22), (.48, 293.7, .22), (.72, 440, 1.7)]:
    for m, g in [(1, .4), (.5, .4), (1.26 if d > 1 else 1.0, .18)]: put(mu, w + dt, horn(f * m, d), g)
    put(mu, w + dt, big, 0.7)
mix = fx * 0.8 + mu * 0.75
mix = np.tanh(mix * 0.95); mix = mix[:int(dur * SR)]; f = int(0.35 * SR); mix[-f:] *= np.linspace(1, 0, f)[:, None]; mix *= 0.89 / np.abs(mix).max()
with wave.open(sys.argv[2], 'wb') as o: o.setnchannels(2); o.setsampwidth(2); o.setframerate(SR); o.writeframes((mix * 32767).astype('<i2').tobytes())
