"""Monta efeitos.mp3 + efeitos.json com os sons gerados no ElevenLabs (Sound Effects v3).

Uso: python3 efeitos.py <pasta com bola0.mp3, raio0.mp3...> <saída>
Cada som é cortado no instante do golpe, reforçado nos médios (alto-falante de celular não toca graves) e guardado no pico;
o volume com que entra no vídeo vai no json: [começo, duração, ganho]."""
import json, subprocess, sys
from pathlib import Path
import numpy as np
from scipy.signal import butter, sosfilt, lfilter

SR = 48000
FONTE, SAIDA = Path(sys.argv[1]), Path(sys.argv[2])
n = lambda s: int(round(s * SR))
hp = lambda x, f, o=2: sosfilt(butter(o, f, 'hp', fs=SR, output='sos'), x)


def ler(nome):
    b = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(FONTE / f'{nome}.mp3'), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return hp(np.frombuffer(b, np.float32).astype(float), 32)


def corta(nome, de, ate, sai=0.08, entra=0.002):
    x = ler(nome)[n(de):n(ate)].copy(); e, s = n(entra), n(sai)
    x[:e] *= np.linspace(0, 1, e); x[-s:] *= np.linspace(1, 0, s) ** 1.5; return x


def tom(x, v):  # mais rápido e agudo (v > 1) ou mais lento e grave (v < 1)
    return np.interp(np.arange(0, len(x) - 1, v), np.arange(len(x)), x)


def soma(*ps):  # (som, instante, ganho)
    o = np.zeros(max(n(t) + len(x) for x, t, _ in ps))
    for x, t, g in ps: o[n(t):n(t) + len(x)] += g * x / abs(x).max()
    return o


def celular(x, alvo=-9.0):  # sobe os médios até sobrar som num alto-falante pequeno, e satura de leve
    e = lambda y: 10 * np.log10((y ** 2).sum() + 1e-12); a = hp(x, 300)
    falta = np.clip(alvo - (e(a) - e(x)), 0, 14); y = x + (10 ** (falta / 20) - 1) * a; y /= abs(y).max(); return np.tanh(1.8 * y)


def forca(x):  # volume percebido: o trecho de 0,1 s mais forte, com o peso do ouvido (BS.1770)
    y = lfilter([1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, 0.73248077421585], x)
    y = lfilter([1, -2, 1], [1, -1.99004745483398, 0.99007225036621], y); w = n(0.1)
    p = np.convolve(np.pad(y, (0, w)) ** 2, np.ones(w) / w, 'valid'); return 10 * np.log10(p.max() + 1e-12)


def feixe(dura=2.72):  # os dois raios travados: quatro pedaços emendados, nivelados, que sobem de tom e de força até o fim
    ps = [ler('feixe0')[n(.32):n(1.42)], ler('feixe1')[n(.5):n(1.6)], ler('feixe0')[n(.7):n(1.8)], ler('feixe1')[n(.9):n(2.1)]]; lig = n(.22); o = ps[0]
    for p in ps[1:]:
        r = np.sin(np.linspace(0, np.pi / 2, lig)); m = o[-lig:] * r[::-1] + p[:lig] * r; o = np.concatenate([o[:-lig], m, p[lig:]])
    w = n(.12); env = np.sqrt(np.convolve(o ** 2, np.ones(w) / w, 'same')); o = o / (env + 0.15 * env.max())
    N = n(dura); u = np.arange(N) / N; vel = 1 + 0.32 * u ** 1.5; pos = np.cumsum(vel); o = np.interp(pos, np.arange(len(o)), o)
    assert pos[-1] < len(ps[0]) * 4 + n(.1) - 3 * lig
    o *= (0.42 + 0.58 * u ** 1.6) * np.minimum(1, np.arange(N) / n(.03)); f = n(.03); o[-f:] *= np.linspace(1, 0, f); return o


def volta(x, liga):  # emenda o fim no começo, para repetir sem buraco
    k = n(liga); r = np.sin(np.linspace(0, np.pi / 2, k)); y = x[:-k].copy(); y[:k] = x[-k:] * r[::-1] + y[:k] * r; return y


def campo():  # multidão lutando ao longe: as duas gravações juntas, com os estalos segurados
    x = ler('campo0'); y = ler('campo1'); m = min(len(x), len(y)); s = x[:m] / x.std() + 0.8 * np.roll(y[:m], m // 2) / y.std(); s = np.tanh(s * 0.45); return volta(s, .4)


# nome: (som, força em relação ao pico do banco, em dB K). As forças seguem o som sintetizado que cada um substitui.
S = {}
def poe(nome, x, f, cel=True): S[nome] = ((celular(x) if cel else x / abs(x).max()), f)

for i, (a, b) in enumerate([(0, .5), (.12, .6), (.045, .5), (0, .45)]): poe(f'golpe{i}', corta(f'golpe{i}', a, b), -5.5)
for i, (a, b) in enumerate([(.06, .5), (0, .4), (0, .6), (0, .45)]): poe(f'escudo{i}', corta(f'escudo{i}', a, b, .15), -9)
for i, (a, b) in enumerate([(.145, .75), (.105, .7), (0, .6), (0, .6)]): poe(f'espadas{i}', corta(f'espadas{i}', a, b, .2), -6)
for i, (a, b) in enumerate([(0, .3), (0, .26), (0, .24), (0, .33)]): poe(f'giro{i}', corta(f'giro{i}', a, b, .06, .015), -10.5)
poe('critico0', corta('critico0', .245, .85), -6); poe('critico1', corta('critico1', 0, .75), -6)
poe('bloqueio', soma((tom(corta('escudo3', 0, .8, .2), .72), 0, 1), (tom(corta('espadas3', 0, .9, .3), .8), .01, .8), (corta('golpe3', 0, .45), 0, .7)), -7)
poe('morte0', corta('morte0', .26, 1.35, .3), -5); poe('morte1', corta('morte1', .19, 1.3, .3), -5)
poe('carga0', corta('carga0', .08, .675, .012, .05), -8); poe('carga1', corta('carga1', .08, .675, .012, .05), -8)
poe('esp0', soma((corta('fogo1', .01, 1.5, .3), 0, 1), (corta('fogo0', .16, 1.4, .3), .16, .7)), -6)
poe('esp1', soma((corta('luz0', .1, 1.7, .3), 0, .9), (corta('luz1', 0, 1.6, .3), .02, 1)), -6)
poe('esp2', soma((corta('raizes1', .4, 1.4, .3), 0, 1), (corta('raizes0', .98, 1.6, .2), .42, .8), (corta('golpe0', 0, .5), 0, .55)), -6)
poe('esp3', soma((corta('laminas0', .33, 1.15, .25), 0, 1), (corta('laminas1', .68, 1.35, .25), .2, .9), (tom(corta('laminas0', .33, 1.15, .25), 1.22), .42, .8), (corta('espadas0', .145, 1, .4), 0, .5)), -6)
for i, (a, b) in enumerate([(.31, .68), (.2, .5), (.21, .52)]): poe(f'garra{i}', corta(f'garra{i}', a, b, .1), -11)
for i, b in enumerate([.42, .46, .44, .5]): poe(f'demonio{i}', tom(corta(f'demonio{i}', 0, b, .2), [.72, .8, .66, .76][i]), -12)  # mais grave: é demônio, não passarinho
poe('rugido0', tom(corta('rugido0', .05, 1.8, .3), .86), -7.5); poe('rugido1', tom(corta('rugido1', .03, 2, .3), .86), -7.5)
poe('flecha0', corta('flecha0', .07, .34), -9.5); poe('flecha1', corta('flecha1', 0, .28), -9.5)
poe('bola0', corta('bola0', 0, .7, .2), -10); poe('bola1', corta('bola1', 0, .7, .2), -10)
poe('choque0', corta('choque0', .245, 1.3, .3), -4); poe('choque1', corta('choque1', .355, 1.4, .3), -4)
for i, (a, b) in enumerate([(0, .42), (0, .36), (.05, .5)]): poe(f'conjura{i}', corta(f'conjura{i}', a, b, .1, .004), -12)
for i, (a, b) in enumerate([(0, .6), (0, .5), (.09, .6), (0, .5)]): poe(f'estouro{i}', corta(f'estouro{i}', a, b, .12), -8)
for i, (a, b) in enumerate([(.22, .8), (.255, .75), (.1, .75)]): poe(f'raio{i}', corta(f'raio{i}', a, b, .15), -8)
poe('colide0', corta('colide0', .15, 1.05, .25), -6); poe('colide1', corta('colide1', .18, 1.05, .25), -6)
for i in (0, 1): poe(f'queda{i}', corta(f'meteoro{i}', 0, .93, .25)[::-1] * np.linspace(.6, 1, n(.93)), -10.5)  # veio como explosão: ao contrário vira o rugido que cresce até o impacto
poe('cratera0', corta('cratera0', 0, 1.2, .3), -4); poe('cratera1', soma((corta('cratera1', .02, 1.1, .3), 0, 1), (corta('estouro0', 0, .6), 0, .7)), -4)
poe('salto0', corta('teleporte0', .3, .62, .03, .05), -10); poe('salto1', corta('teleporte1', .12, .6, .1, .04), -10)
poe('feixe', feixe(), -7); poe('fimduelo0', corta('fimduelo0', 0, 2.1, .5), -2); poe('fimduelo1', corta('fimduelo1', 0, 1.6, .5), -2)
poe('moedas0', corta('moedas0', 1.55, 2.8, .15, .15), -14, False); poe('moedas1', corta('moedas1', 1.03, 3.05, .3, .03), -13, False)
poe('torcida0', corta('torcida0', .05, 3, .8, .05), -10); poe('torcida1', corta('torcida1', .1, 2.6, .8, .05), -10)
poe('campo', campo(), -20, False)

folga, junta, mapa, t = 0.05, [np.zeros(n(.2))], {}, 0.2
junta[0][n(.1)] = .95; t0 = .1  # o estalo que marca o ponto zero, como nas músicas
for k, (x, f) in S.items():
    x = 0.8 * x / abs(x).max(); mapa[k] = [round(t - t0, 5), round(len(x) / SR, 5), round(10 ** ((f - forca(x)) / 20), 3)]
    junta += [x, np.zeros(n(folga))]; t += len(x) / SR + folga; t = round(t * SR) / SR
o = np.concatenate(junta).astype(np.float32)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '96k', str(SAIDA / 'efeitos.mp3')], input=o.tobytes(), check=True)
(SAIDA / 'efeitos.json').write_text(json.dumps({'trechos': mapa}))
print(len(S), 'sons,', round(len(o) / SR, 1), 's,', (SAIDA / 'efeitos.mp3').stat().st_size // 1024, 'KB')
