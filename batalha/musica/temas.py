"""Grava as músicas: python3 temas.py <pasta das gravações> <pasta do coral> <saída> [nomes]
Todas têm os mesmos trechos (I, P, A1, A2, B1, B2, K, C1, C2, X, V, E), então o som.js monta qualquer uma do tamanho da luta.
Aqui moram as cinco mais novas: andamento, tom, acordes, melodia, levada e quem canta mudam de uma para outra."""
import sys, os, json, subprocess, re
import numpy as np, soundfile as sf
from concurrent.futures import ProcessPoolExecutor
import compor as c
from compor import Bloco, SR, CAUDA, SAIDA, n, dentro, fundo, estouro

for i, nomes in enumerate(('C', 'C# Db', 'D', 'D# Eb', 'E', 'F', 'F# Gb', 'G', 'G# Ab', 'A', 'A# Bb', 'B Cb')):
    for q in nomes.split():
        c.NOME[q] = i if q != 'Cb' else -1; r = i + 36 if i < 9 else i + 24
        for s, t in (('', 4), ('m', 3), ('5', 0)): c.AC.setdefault(q + s, (r, t))
AC = c.AC
le = lambda s: [(a, float(d)) for a, d in (x.split(':') for x in s.split())] # "D5:2 A4:1.5" vira notas (ou acordes) com a duração em tempos
def andar(s): # acordes com o tempo em que cada um entra
    t = 0; L = []
    for a, d in le(s): L.append((a, t, d)); t += d
    return L
TETO = {'trompa': 76, 'tbn': 67, 'vlc': 74, 'vla': 84, 'tpt': 84, 'vln': 93, 'aah': 82, 'ooh': 82, 'violino': 96, 'flauta': 98, 'doce': 86, 'piano': 100, 'harpa': 98, 'sino': 84}
def canta(b, mel, t0, partes):
    """cada instrumento canta na oitava pedida, ou na de baixo se a frase inteira não couber no alcance dele"""
    N = le(mel); alto = max(n(a) for a, _ in N if a != '-')
    for inst, o, v, bus, pan, voz in partes:
        while alto + 12 * o > TETO.get(inst, 90): o -= 1
        c.melodia(b, N, t0, [(inst, o, v, bus, pan, voz)])

# ---------- levadas: o motor de cada música ----------
def galope(b, a, t0, v, tempos): # 12 por 8: tá-ca-tá, o cavalo correndo
    r, t = AC[a]; r = r if r >= 36 else r + 12; t = t or 7
    for q in range(int(tempos)):
        for k, g in ((0, 1.), (1, .55), (2, .8)):
            m = r + (12 if k == 2 else 0) + (7 if q % 4 == 3 and k == 2 else 0); b.nota('vlcS', m, t0 + q + k / 3, .3, v * g, 'cordasS', -.25 if k else .25); b.nota('vlaS', r + (12, 12 + t, 19)[k], t0 + q + k / 3, .3, v * g * .9, 'cordasS', .2)
        b.nota('cbS', r if r <= 43 else r - 12, t0 + q, .3, v, 'grave', .1); b.nota('cbS', r if r <= 43 else r - 12, t0 + q + 2 / 3, .3, v * .8, 'grave', .1)
def marcha(b, a, t0, v, tempos): # pesada, em semicolcheias que mordem a terça
    r, t = AC[a]; r = r if r >= 36 else r + 12; t = t or 7; P = (0, 0, 12, 0, t, 0, 0, 12, 0, 0, 7, 0, t, 0, 12, 7)
    for i in range(int(tempos * 4)):
        g = v * (1. if i % 16 in (0, 4, 8, 10, 12) else .6); b.nota('vlcS', r + P[i % 16], t0 + i / 4, .25, g, 'cordasS', -.25 if i % 2 else .3); b.nota('vlaS', r + 12 + P[i % 16], t0 + i / 4, .25, g * .8, 'cordasS', .15)
        if i % 4 in (0, 2): b.nota('cbS', r if r <= 43 else r - 12, t0 + i / 4, .4, g, 'grave', .1)
def pianada(b, a, t0, v, tempos): # piano em ondas, com as cordas empurrando de leve
    r = AC[a][0]; L = dentro(a, 57, 80)[:6]; o = (0, 2, 1, 3, 2, 4, 3, 2, 1, 3, 2, 4, 5, 4, 3, 1)
    for q in np.arange(0, tempos, 2): b.nota('piano', r, t0 + q, 2, v * .95, 'piano', -.15, 1, .5); b.nota('piano', r + 12, t0 + q, 2, v * .8, 'piano', -.1, 1, .5)
    for i in range(int(tempos * 4)):
        b.nota('piano', L[min(o[i % 16], len(L) - 1)], t0 + i / 4, .7, v * (.95 if i % 4 == 0 else .7), 'piano', .15, 1, .35)
        if i % 2 == 0: b.nota('vlaS', dentro(a, 52, 66)[(i // 2) % 3], t0 + i / 4, .4, v * .65, 'cordasS', .25); b.nota('vlcS', r if r >= 36 else r + 12, t0 + i / 4, .4, v * (.85 if i % 4 == 0 else .55), 'cordasS', -.2)
def bordao(b, a, t0, v, tempos): # nota presa no grave e golpes tortos por cima: navio e tambor
    r = AC[a][0]; r = r if r >= 36 else r + 12; b.nota('vlc', r, t0, tempos, v * .8, 'cordas', -.3, 2, .3); b.nota('vlc', r + 7, t0, tempos, v * .7, 'cordas', .3, 2, .3)
    for i in range(int(tempos * 4)):
        a_ = i % 16 in (0, 3, 6, 8, 11, 14)
        if a_ or i % 2 == 0: b.nota('vlcS', r + (12 if i % 16 in (3, 11) else 7 if i % 16 in (6, 14) else 0), t0 + i / 4, .35, v * (1. if a_ else .5), 'cordasS', -.2); b.nota('vlaS', r + 12 + (7 if i % 16 in (3, 6, 11, 14) else 0), t0 + i / 4, .35, v * (.85 if a_ else .45), 'cordasS', .25)
        if a_: b.nota('cbS', r if r <= 43 else r - 12, t0 + i / 4, .4, v, 'grave', .1)
def serpente(b, a, t0, v, tempos): # três, três, dois, com o semitom que dá o cheiro de deserto
    r, t = AC[a]; r = r if r >= 36 else r + 12; viz = 1 if a in ('E', 'G', 'D') else 7; P = (0, 0, viz, 0, 0, 12, 0, 0, 0, viz, 0, 0, 12, 0, 7, viz)
    for i in range(int(tempos * 4)):
        g = v * (1. if i % 16 in (0, 3, 6, 8, 11, 14) else .6); b.nota('vlcS', r + P[i % 16], t0 + i / 4, .25, g, 'cordasS', -.25 if i % 2 else .25); b.nota('vlaS', r + 12 + P[i % 16], t0 + i / 4, .25, g * .85, 'cordasS', .2)
        if i % 16 in (0, 6, 8, 14): b.nota('cbS', r if r <= 43 else r - 12, t0 + i / 4, .4, v, 'grave', .1); b.nota('pizzS', r + 12, t0 + i / 4, .4, v, 'harpa', -.3)

# ---------- o brilho por cima ----------
def correria(passo, inst='vlnS', bus='cordasS', pan=-.35, lo=69, hi=86):
    def f(b, a, t0, v, tempos, sobe=0):
        L = dentro(a, lo + sobe, hi + sobe)[:5]; o = (0, 1, 2, 3, 2, 1, 1, 2, 3, 4, 3, 2) if passo == 3 else (0, 2, 1, 3, 2, 4, 3, 2, 0, 2, 1, 3, 4, 3, 2, 1)
        for i in range(int(tempos * passo)): b.nota(inst, L[min(o[i % len(o)], len(L) - 1)], t0 + i / passo, .9 if inst == 'harpa' else .25, v * (1. if i % passo == 0 else .7), bus, pan, 1, .4 if inst == 'harpa' else .22)
    return f
def soma(*fs):
    def f(*a, **k): [g(*a, **k) for g in fs]
    return f

# ---------- tambores ----------
def bat(b, L, t0, v): # [(tambor, tempos, força, grupo, lado)]
    for k, qs, g, bus, pan in L:
        for i, q in enumerate(qs): b.bate(k, t0 + q, v * (g if isinstance(g, (int, float)) else g[i % len(g)]), bus, pan)
Q16 = np.arange(16) / 4; T12 = np.arange(12) / 3
def tb_galope(b, t0, nv, v=1.):
    bat(b, [('gran', (0, 2), 1, 'perc', 0), ('taiko', (0, 1.667, 2, 3.667) if nv < 3 else (0, .667, 1.667, 2, 2.667, 3, 3.667), (1, .8, .95, .8), 'perc', -.15), ('tom', T12[::2], (.8, .5, .6), 'perc', -.4), ('tomA', T12[1::2], (.45, .6, .5), 'perc', .4)], t0, v)
    if nv >= 2: bat(b, [('caixa', (1, 3), 1, 'caixa', .05), ('caixaP', T12, (.85, .5, .7), 'caixa', .1), ('seco', (1, 3), .8, 'perc', .1)], t0, v)
    if nv >= 3: bat(b, [('caixa', (.667, 1.667, 2.667, 3.333, 3.667), .7, 'caixa', .05), ('bigorna', (1, 3), .5, 'bigorna', .35)], t0, v)
def tb_marcha(b, t0, nv, v=1.):
    bat(b, [('gran', (0, 2.5), (1.1, .85), 'perc', 0), ('taiko', (0, 1.5, 2.5, 3) if nv < 3 else (0, .75, 1.5, 2, 2.5, 3, 3.5), (1.1, .75, .95, .8), 'perc', -.15), ('bigorna', (1, 3), .55, 'bigorna', .35)], t0, v)
    if nv >= 2: bat(b, [('caixa', (1, 3), 1.05, 'caixa', .05), ('tom', Q16[::2], (.75, .4), 'perc', -.4), ('tomA', Q16[1::2], (.35, .55), 'perc', .4)], t0, v)
    if nv >= 3: bat(b, [('caixaP', Q16, (.8, .45, .6, .45), 'caixa', .1), ('seco', (0, 1, 2, 3), .9, 'perc', 0)], t0, v)
def tb_esperanca(b, t0, nv, v=1.):
    bat(b, [('gran', (0,), 1, 'perc', 0), ('taiko', (0, 1.5, 3) if nv < 3 else (0, 1.5, 2, 3, 3.5), (1, .75, .8), 'perc', -.15), ('caixaP', Q16, (.6, .35, .45, .35), 'caixa', .1)], t0, v)
    if nv >= 2: bat(b, [('caixa', (1, 3), .85, 'caixa', .05), ('tom', (.5, 1.5, 2.5, 3.5), .55, 'perc', -.4), ('tomA', (.75, 2.75, 3.25), .5, 'perc', .4)], t0, v)
    if nv >= 3: bat(b, [('tomA', Q16, (.8, .45, .5, .45), 'perc', .4), ('seco', (0, 1, 2, 3), .8, 'perc', 0)], t0, v)
def tb_norte(b, t0, nv, v=1.):
    bat(b, [('moldura', (0, 1.5, 2, 3.5), (1.05, .8, .95, .8), 'mao', -.1), ('taiko', (0, 2) if nv < 2 else (0, .75, 1.5, 2, 2.75, 3.5), (1, .7, .85), 'perc', -.2), ('molduraA', (1, 2.5, 3), (.8, .6, .8), 'mao', .4), ('gran', (0,), 1, 'perc', 0)], t0, v)
    if nv >= 2: bat(b, [('palmas', (1, 3), .85, 'mao', .2), ('seco', (1, 3), .95, 'perc', .1), ('tom', Q16[::2], (.7, .45), 'perc', -.4)], t0, v)
    if nv >= 3: bat(b, [('tomA', Q16, (.8, .45, .55, .65), 'perc', .4), ('caixa', (1, 3), .8, 'caixa', .05), ('palmas', (1.5, 3.5), .6, 'mao', -.3)], t0, v)
def tb_areias(b, t0, nv, v=1.):
    bat(b, [('dum', (0, 2), 1.05, 'mao', 0), ('tek', (.5, 1.5, 3), (.8, .85, .95), 'mao', .3), ('ka', (.75, 1.25, 1.75, 2.25, 2.5, 2.75, 3.25, 3.5, 3.75), (.5, .4, .55), 'mao', -.3), ('gran', (0,), 1, 'perc', 0), ('taiko', (0, 1.5, 2) if nv < 3 else (0, .75, 1.5, 2, 2.75, 3.5), (1, .75, .85), 'perc', -.15)], t0, v)
    if nv >= 2: bat(b, [('pandeiro', Q16[::2], (.6, .4, .85, .4), 'mao', .45), ('seco', (1, 3), .85, 'perc', .1), ('tom', (0, .75, 1.5, 2, 2.75, 3.5), .75, 'perc', -.4), ('chim', (1, 3), .4, 'metal', -.5)], t0, v)
    if nv >= 3: bat(b, [('tomA', Q16, (.8, .45, .55, .6), 'perc', .4), ('caixa', (1, 3), .85, 'caixa', .05)], t0, v)

# ---------- as músicas ----------
HERO = [('trompa', 0, 1.1, 'metais', -.3, 3), ('tbn', -1, .85, 'metalG', .3, 2), ('vlc', 0, .8, 'cordas', .3, 1), ('vla', 0, .8, 'cordas', 0, 1)]
GLORIA = [('tpt', 0, 1.1, 'metais', .15, 3), ('trompa', 0, 1., 'metais', -.35, 3), ('vln', 1, 1.5, 'cordas', -.3, 2), ('vla', 0, 1.1, 'cordas', .2, 1), ('aah', 0, 1.1, 'coro', .1, 2), ('tbn', -1, .8, 'metalG', .3, 2)]
TEMAS = {
    'cavalgada': dict(bpm=132, tons=('A', 'D'), passo=1 / 3, ritmo=galope, brilho=correria(3), bat=tb_galope, orgao=False, coroB=0,
        A='Am:4 G:4 F:4 G:4', AM='A3:1.67 E4:.33 A4:2 G4:1.67 D4:.33 B4:2 A4:1.67 F4:.33 C5:2 B4:2 D5:2',
        B1=('Am:4 Em:4 F:4 C:4', 'A4:1.67 B4:.33 C5:1 B4:.67 A4:.33 G4:1.67 A4:.33 B4:2 A4:1.67 B4:.33 C5:1 D5:.67 C5:.33 E5:3 D5:.67 C5:.33'),
        B2=('F:4 G:4 Am:4 A:4', 'F5:1.67 E5:.33 C5:1 A4:1 D5:1.67 C5:.33 B4:1 D5:1 E5:1.67 D5:.33 C5:1 A4:1 E5:2 C#5:2'),
        K=('Bm:4 G:4 Em:4 A:4', 'F#4:3 E4:1 D4:3 G4:1 G4:2 B4:2 A4:2 C#5:2'), solo=[('trompa', 0, 1.1, 'metais', -.2, 2), ('flauta', 1, .8, 'solo', .3, 1)],
        C1=('D:4 A:4 Bm:4 G:4', 'F#5:1.67 E5:.33 D5:1 F#5:1 E5:3 A4:.67 C#5:.33 D5:1.67 C#5:.33 B4:1 D5:1 B4:2 D5:1 E5:1'),
        C2=('D:4 A:4 G:4 A:4', 'F#5:1.67 G5:.33 A5:2 E5:1.67 F#5:.33 E5:1 C#5:1 D5:1 E5:.67 F#5:.33 G5:2 E5:2 A5:2'),
        X=('G:4 A:4 Bm:4 A:4', 'D5:4 E5:4 F#5:4 A5:3.4'), V=('D:2 G:1 A:1 D:9', 'F#4:.67 A4:.67 D5:.66 D5:1 E5:1 F#5:9'), B=HERO, C=GLORIA, abre='trompa'),
    'requiem': dict(bpm=100, tons=('C', 'Eb'), passo=.25, ritmo=marcha, brilho=soma(correria(4, 'orgao', 'orgao', .2, 60, 77), correria(4)), bat=tb_marcha, orgao=True, coroB=.85,
        A='Cm:4 Ab:4 Fm:4 G:4', AM='C4:2 Eb4:2 C4:2 Ab3:2 F4:2 Ab4:2 G4:4',
        B1=('Cm:4 Gm:2 Ab:2 Fm:4 G:4', 'Eb5:1 D5:1 Eb5:1 C5:1 D5:1 Bb4:1 C5:2 C5:1 Eb5:1 F5:1 Eb5:1 D5:2 B4:2'),
        B2=('Cm:4 Fm:4 Ab:4 Bb:4', 'G5:2 Eb5:1 D5:1 C5:2 F5:2 Eb5:2 C5:2 D5:2 F5:2'),
        K=('Ebm:4 Cb:4 Abm:4 Bb:4', 'Bb4:4 B4:2 Eb5:2 Eb5:2 B4:2 Bb4:2 D5:2'), solo=[('ooh', 0, 1.2, 'coro', .1, 3), ('aah', -1, .9, 'coro', -.2, 2), ('violino', 1, .55, 'solo', .3, 1)],
        C1=('Ebm:4 Bbm:2 Cb:2 Abm:4 Bb:4', 'Gb5:1 F5:1 Gb5:1 Eb5:1 F5:1 Db5:1 Eb5:2 Eb5:1 Gb5:1 Ab5:1 Gb5:1 F5:2 D5:2'),
        C2=('Ebm:4 Abm:4 Cb:4 Bb:4', 'Bb5:2 Gb5:1 F5:1 Eb5:2 Ab5:2 Gb5:2 Eb5:2 D5:2 F5:2'),
        X=('Cb:4 Db:4 Ebm:4 Bb:4', 'Eb5:4 F5:4 Gb5:4 Bb5:3.4'), V=('Eb:2 Ab:2 Eb:9', 'G5:2 Ab5:2 G5:9'),
        B=[('aah', 0, 1.35, 'coro', 0, 4), ('aah', -1, 1.2, 'coro', .3, 3), ('trompa', 0, 1.05, 'metais', -.3, 3), ('tbn', -1, .95, 'metalG', .3, 2), ('vlc', 0, .8, 'cordas', .3, 1)], C=GLORIA + [('aah', -1, 1.1, 'coro', -.3, 3)], abre='aah'),
    'esperanca': dict(bpm=112, tons=('D', 'E'), passo=.25, ritmo=pianada, brilho=correria(4, 'harpa', 'harpa', .4, 74, 93), bat=tb_esperanca, orgao=False, coroB=.5,
        A='G:4 A:4 Bm:4 D:4', AM='B4:3 A4:1 C#5:3 B4:1 D5:3 C#5:1 A4:4',
        B1=('G:4 A:4 Bm:4 D:4', 'D5:2 B4:1 D5:1 E5:2 C#5:1 A4:1 F#5:3 E5:1 D5:2 A4:2'),
        B2=('Em:4 Bm:4 G:4 B:4', 'G5:2 F#5:1 E5:1 F#5:2 D5:2 B4:2 D5:1 G5:1 F#5:2 D#5:2'),
        K=('C#m:4 A:4 E:4 B:4', 'E4:2 G#4:2 C#5:3 B4:1 B4:2 G#4:2 F#4:2 B4:2'), solo=[('violino', 1, 1.2, 'solo', -.15, 1), ('piano', 0, .9, 'piano', .1, 1), ('vlc', 0, .8, 'cordas', .3, 1)],
        C1=('A:4 B:4 C#m:4 E:4', 'E5:2 C#5:1 E5:1 F#5:2 D#5:1 B4:1 G#5:3 F#5:1 E5:2 B4:2'),
        C2=('F#m:4 C#m:4 A:4 B:4', 'A5:2 G#5:1 F#5:1 G#5:2 E5:2 C#5:2 E5:1 A5:1 F#5:2 B5:2'),
        X=('A:4 B:4 C#m:4 B:4', 'E5:4 F#5:4 G#5:4 B5:3.4'), V=('E:2 A:1 B:1 E:9', 'E5:1 G#5:1 A5:1 F#5:1 G#5:9'),
        B=[('violino', 0, 1.25, 'solo', -.15, 1), ('vln', 0, 1.15, 'cordas', -.35, 2), ('trompa', 0, .85, 'metais', .3, 2), ('vlc', 0, 1., 'cordas', .3, 2), ('vla', 0, .8, 'cordas', 0, 1)], C=[('violino', 1, .9, 'solo', -.1, 1)] + GLORIA, abre='violino'),
    'norte': dict(bpm=108, tons=('D', 'F'), passo=.25, ritmo=bordao, brilho=correria(2, 'harpa', 'harpa', .35, 62, 84), bat=tb_norte, orgao=False, coroB=.7,
        A='Dm:4 F:4 C:4 G:4', AM='D4:1 A3:.5 D4:.5 F4:2 F4:1 C4:.5 F4:.5 A4:2 G4:1 E4:.5 G4:.5 C5:2 B4:2 G4:2',
        B1=('Dm:4 C:4 G:4 Dm:4', 'D5:1 A4:.5 D5:.5 F5:1 D5:1 E5:1 C5:.5 D5:.5 E5:2 D5:1 B4:.5 A4:.5 G4:1 B4:1 A4:2 F4:1 D4:1'),
        B2=('F:4 G:4 Bb:4 C:4', 'C5:1.5 A4:.5 F5:2 D5:1.5 B4:.5 G4:1 B4:1 D5:1.5 C5:.5 Bb4:1 D5:1 E5:2 G5:2'),
        K=('Fm:4 Eb:4 Bb:4 C:4', 'F4:2 C5:1 Bb4:1 G4:2 Bb4:2 F4:2 D5:2 G4:2 C5:2'), solo=[('aah', -1, 1.3, 'coro', -.2, 4), ('ooh', -1, 1.1, 'coro', .3, 3), ('doce', 1, .9, 'solo', .2, 1)],
        C1=('Fm:4 Eb:4 Bb:4 Fm:4', 'F5:1 C5:.5 F5:.5 Ab5:1 F5:1 G5:1 Eb5:.5 F5:.5 G5:2 F5:1 D5:.5 C5:.5 Bb4:1 D5:1 C5:2 Ab4:1 F4:1'),
        C2=('Ab:4 Bb:4 Db:4 C:4', 'Eb5:1.5 C5:.5 Ab5:2 F5:1.5 D5:.5 Bb4:1 D5:1 F5:1.5 Eb5:.5 Db5:1 F5:1 E5:2 G5:2'),
        X=('Db:4 Eb:4 Fm:4 C:4', 'F5:4 G5:4 Ab5:4 G5:3.4'), V=('F:2 Eb:2 F:9', 'C5:1 F5:1 G5:2 A5:9'),
        B=[('aah', -1, 1.35, 'coro', 0, 4), ('ooh', 0, .9, 'coro', -.3, 2), ('trompa', 0, 1.05, 'metais', -.3, 3), ('tbn', -1, .95, 'metalG', .3, 2), ('doce', 1, .85, 'solo', .3, 1), ('violino', 0, .7, 'solo', -.4, 1)], C=GLORIA + [('aah', -1, 1.2, 'coro', -.3, 3), ('doce', 1, .7, 'solo', .4, 1)], abre='doce'),
    'areias': dict(bpm=136, tons=('E', 'G'), passo=.25, ritmo=serpente, brilho=correria(4), bat=tb_areias, orgao=False, coroB=.5,
        A='E:4 F:4 Dm:4 E:4', AM='E4:3 F4:1 A4:3 G4:1 F4:2 D4:2 E4:2 G#4:2',
        B1=('E:4 F:4 Dm:4 E:4', 'B4:1.5 C5:.5 B4:.5 A4:.5 G#4:1 A4:1.5 C5:.5 A4:1 F4:1 F4:1 A4:1 D5:1 C5:.5 A4:.5 B4:1 G#4:.5 A4:.5 E4:2'),
        B2=('Am:4 G:4 F:4 D:4', 'E5:1.5 D5:.5 C5:1 A4:1 D5:1.5 C5:.5 B4:1 G4:1 C5:1.5 B4:.5 A4:1 C5:1 A4:2 D5:1 F#5:1'),
        K=('Cm:4 Ab:4 Fm:4 G:4', 'G4:2 Eb5:1 D5:1 C5:3 Eb5:1 C5:2 Ab4:2 B4:2 D5:2'), solo=[('doce', 0, 1.2, 'solo', .2, 1), ('violino', 0, .8, 'solo', -.3, 1)],
        C1=('G:4 Ab:4 Fm:4 G:4', 'D5:1.5 Eb5:.5 D5:.5 C5:.5 B4:1 C5:1.5 Eb5:.5 C5:1 Ab4:1 Ab4:1 C5:1 F5:1 Eb5:.5 C5:.5 D5:1 B4:.5 C5:.5 G5:2'),
        C2=('Cm:4 Bb:4 Ab:4 G:4', 'G5:1.5 F5:.5 Eb5:1 C5:1 F5:1.5 Eb5:.5 D5:1 Bb4:1 Eb5:1.5 D5:.5 C5:1 Eb5:1 D5:2 G5:2'),
        X=('Ab:4 Bb:4 Cm:4 G:4', 'Eb5:4 F5:4 G5:4 B5:3.4'), V=('C:2 Db:2 C:9', 'G5:2 Ab5:2 G5:9'),
        B=[('violino', 0, 1.15, 'solo', -.2, 1), ('doce', 1, .8, 'solo', .3, 1), ('trompa', 0, 1.05, 'metais', -.3, 3), ('tbn', -1, .8, 'metalG', .3, 2), ('vla', 0, .9, 'cordas', 0, 1)], C=GLORIA + [('violino', 1, .7, 'solo', -.3, 1)], abre='doce'),
}

# ---------- os trechos, iguais em forma para todas ----------
def rufos(b, S, ate, v=1., forte=True):
    p = S['passo']; b.rufo('tomA', ate - 2, ate, p, .45 * v, 1. * v, pan=.3)
    if forte: b.rufo('caixa', ate - 1, ate, p, .55 * v, 1. * v, 'caixa')
def intro(S):
    b = Bloco(5, 1); t = 36 + c.NOME[S['tons'][0]] % 12; t = t if t <= 43 else t - 12; f = 20
    for q in (0, 10): b.nota('cb', fundo(t), q, 10, .85, 'grave', 0, 1, .6, .5); b.nota('vlcT', t if t >= 36 else t + 12, q, 10, .6 + q * .03, 'cordas', -.2, 1, .6, .5); b.nota('vlcT', t + 7 if t >= 36 else t + 19, q, 10, .45 + q * .03, 'cordas', .3, 1, .6, .5)
    b.nota('vlnT', t + 36, 10, 10, .5, 'cordas', -.4, 1, .1, 2.5); b.nota('vlnT', t + 43, 14, 6, .55, 'cordas', .3, 1, .1, 1.8); c.coro(b, S['tons'][0] + '5', 8, 12, .6, 48, 64, 'ooh', 2.)
    for q in range(20): b.bate('taiko', q, .35 + .4 * (q / 20) ** 2); b.bate('bumbo', q, .4 + .35 * (q / 20) ** 2) if q % 2 == 0 else None
    if S['bat'] is tb_areias or S['bat'] is tb_norte: [S['bat'](b, q, 1, .35 + .12 * i) for i, q in enumerate((4, 8, 12))]
    if S['ritmo'] is pianada: [pianada(b, S['A'].split(':')[0], q, .45 + .1 * i, 4) for i, q in enumerate((4, 8, 12, 16))]
    k, L = 0, [] # o começo do tema, sozinho, chama a batalha
    for a, d in le(S['B1'][1]):
        if k >= 7.9: break
        L.append(f'{a}:{d}'); k += d
    canta(b, ' '.join(L), 11, {'trompa': [('trompa', 0, 1.05, 'metais', -.2, 3)], 'aah': [('aah', 0, 1.2, 'coro', 0, 4), ('aah', -1, 1.1, 'coro', .2, 3)], 'violino': [('violino', 0, 1.3, 'solo', -.1, 1)], 'doce': [('doce', 1, 1.2, 'solo', .1, 1)]}[S['abre']])
    b.rufo('tomA', 18, 20, S['passo'], .35, .9, pan=.3); b.rufo('caixaP', 17, 20, S['passo'] / 2, .15, .9, 'caixa'); b.sobe('sobe4', f, 1.1); return b
def pre(S):
    b = Bloco(4, 2); a = S['tons'][0] + '5'
    for i in range(4): t = i * 4; S['ritmo'](b, S['A'].split(':')[0], t, .85 + .04 * i, 4); S['bat'](b, t, 1, .95); c.golpes(b, S['A'].split(':')[0], t, (0, .75, 1.5) if i == 3 and S['passo'] == .25 else (0,), .9)
    return b
def a_(S, dois):
    b = Bloco(4, 3 + dois)
    if dois: estouro(b, 0, .7)
    for a, t, d in andar(S['A']):
        S['ritmo'](b, a, t, 1., d); c.baixo(b, a, t, d, .75, False); c.golpes(b, a, t, (0,) if S['ritmo'] is pianada else (0, 1.667, 3) if S['passo'] < .34 and S['passo'] > .3 else (0, .75, 1.5), .9)
        if dois: S['brilho'](b, a, t, .7, d); c.cama(b, a, t, d, .55)
        if S['coroB'] and dois: c.coro(b, a, t, d, S['coroB'] * .7, 50, 67, 'ooh', .15)
    for i in range(4): S['bat'](b, i * 4, 2 if dois or i > 1 else 1)
    if dois: canta(b, S['AM'], 0, [('trompa', 0, 1.25, 'metais', -.25, 3), ('vlc', 0, 1.1, 'cordas', .25, 2)])
    rufos(b, S, 16, .9 + .1 * dois, dois); b.sobe('sobe2', 16, .8 + .2 * dois); return b
def tema(S, q):
    b = Bloco(4, 5 if q == 'B1' else 6); ac, mel = S[q]; estouro(b, 0)
    for a, t, d in andar(ac):
        S['ritmo'](b, a, t, .9, d); S['brilho'](b, a, t, .72, d); c.baixo(b, a, t, d, .95, S['orgao']); c.cama(b, a, t, d, .65)
        if q == 'B2' or S['coroB'] > .6: c.coro(b, a, t, d, max(.6, S['coroB'] * .8), 50, 67, 'aah', .12)
    for i in range(4): S['bat'](b, i * 4, 2)
    canta(b, mel, 0, S['B'])
    if q == 'B2': canta(b, ' '.join(mel.split()[-2:]), 16 - sum(d for _, d in le(' '.join(mel.split()[-2:]))), [('tpt', 0, .9, 'metais', .2, 2)]); b.sobe('sobe4', 16, 1.1)
    else: b.sobe('sobe2', 16, .7)
    rufos(b, S, 16, 1.05 if q == 'B2' else .95); return b
def respiro(S):
    b = Bloco(4, 7); ac, mel = S['K']; b.bate('gongo', 0, .9, 'metal'); b.bate('bumbo', 0, 1.)
    for i, (a, t, d) in enumerate(andar(ac)):
        c.coro(b, a, t, d, .6 + .1 * i, 50, 69, 'ooh' if i < 2 else 'aah', .3); c.cama(b, a, t, d, .75, 48, 67); b.nota('cb', fundo(AC[a][0]), t, d, .85, 'grave', 0, 1, .4, .1); b.nota('vlnT', dentro(a, 76, 88)[0], t, d, .45 + .12 * i, 'cordas', -.3, 1, .3, .2)
        if S['ritmo'] is pianada: pianada(b, a, t, .8, d)
        elif S['orgao']: [b.nota('orgao', m, t, d, .6, 'orgao') for m in [AC[a][0]] + dentro(a, 52, 68)[:3]]; b.nota('sino', dentro(a, 70, 82)[0], t, 4, .8, 'sinos', .3)
        else: correria(2, 'harpa', 'harpa', .3, 60, 84)(b, a, t, .85, d)
        if S['bat'] in (tb_norte, tb_areias) and i < 3: bat(b, [('moldura', (0, 1.5, 2, 3.5), (.8, .5, .7, .5), 'mao', 0)] if S['bat'] is tb_norte else [('dum', (0, 2), .75, 'mao', 0), ('tek', (.5, 1.5, 3), .5, 'mao', .3)], t, 1.)
    canta(b, mel, 0, S['solo'])
    for q in (0, 1.5, 4, 5.5, 8, 9.5, 10, 11.5): b.bate('taiko', q, .55); b.bate('bumbo', q, .55)
    p = S['passo']; b.rufo('taiko', 12, 16, 2 * p, .5, 1.); b.rufo('tom', 13, 16, p, .4, 1., pan=-.3); b.rufo('caixa', 14, 16, p / 2, .3, 1., 'caixa'); b.sobe('sobe4', 16, 1.2); return b
def climax(S, q):
    b = Bloco(4, 8 if q == 'C1' else 9); ac, mel = S[q]; estouro(b, 0, 1.15); b.bate('gongo', 0, .6, 'metal'); b.bate('prato', 8, .8, 'metal')
    for a, t, d in andar(ac):
        S['ritmo'](b, a, t, 1., d); S['brilho'](b, a, t, .8, d, sobe=2); c.baixo(b, a, t, d, 1.05, True); c.coro(b, a, t, d, .95, 52, 71); c.golpes(b, a, t, (0,) if d < 4 else (0, 1.667, 3) if .3 < S['passo'] < .34 else (0, .75, 1.5, 2.75), .8); b.nota('sino', [m for m in range(70, 82) if m % 12 == AC[a][0] % 12][0], t, 4, .8, 'sinos', .3)
    for i in range(4): S['bat'](b, i * 4, 3)
    canta(b, mel, 0, S['C']); rufos(b, S, 16, 1.1); b.sobe('sobe2' if q == 'C1' else 'sobe4', 16, 1.05); return b
def empurrao(S): # tudo sobe, para no silêncio, e o golpe da vitória cai no compasso seguinte
    b = Bloco(4, 10); ac, mel = S['X']; p = S['passo']; estouro(b, 0)
    for i, (a, t, d) in enumerate(andar(ac)):
        fim = i == 3; d = 3.4 if fim else 4; c.baixo(b, a, t, d, 1. + .05 * i, True); c.coro(b, a, t, d, .9 + .08 * i, 52, 74); S['brilho'](b, a, t, .85, 3 if fim else 4, sobe=2); S['ritmo'](b, a, t, 1., 3 if fim else 4)
        q = (0, 1, 2, 3) if i < 2 else np.arange(0, 4 if i == 2 else 3.35, 2 * p); c.golpes(b, a, t, q, .95)
        for u in q: b.bate('taiko', t + u, 1.); b.bate('gran' if u % 1 == 0 else 'seco', t + u, 1.)
        b.bate('prato', t, .8, 'metal')
    canta(b, mel, 0, [('tpt', 0, 1.15, 'metais', .15, 3), ('vln', 0, 1.1, 'cordas', -.3, 2), ('trompa', -1, 1.1, 'metais', -.35, 3), ('aah', 0, 1.1, 'coro', 0, 2)])
    b.rufo('tomA', 0, 8, p, .4, .8, pan=.3); b.rufo('tom', 0, 8, p, .4, .8, pan=-.3); b.rufo('tomA', 8, 15.4, p, .7, 1.2, pan=.3); b.rufo('caixa', 8, 12, p, .5, .8, 'caixa'); b.rufo('caixa', 12, 15.4, p / 2, .6, 1.2, 'caixa'); b.sobe('sobe4', 15.45, 1.3); return b
def vitoria(S):
    b = Bloco(4, 11); ac, mel = S['V']; b.bate('gongo', 0, 1., 'metal'); estouro(b, 0, 1.3); b.bate('taiko', 0, 1.2); L = andar(ac); f = L[-1][1]
    for a, t, d in L:
        c.baixo(b, a, t, d, 1.1, True); c.coro(b, a, t, d, 1.1, 52, 76); c.cama(b, a, t, d, .9, 52, 76, 'vla'); [b.nota('vln', m, t, d, .9, 'cordas', -.3, 1, .4) for m in dentro(a, 76, 88)[:3]]
        c.golpes(b, a, t, (0,), 1.1); b.bate('taiko', t, 1.1); b.bate('gran', t, 1.); b.bate('caixa', t, .9, 'caixa'); b.nota('sino', dentro(a, 70, 82)[-1], t, 5, 1., 'sinos', .3)
    canta(b, mel, 0, [('tpt', 0, 1.15, 'metais', .15, 3), ('trompa', -1, 1.1, 'metais', -.3, 3), ('aah', 0, 1., 'coro', 0, 2), ('vln', 0, .9, 'cordas', -.3, 1)])
    p = S['passo']; b.rufo('tomA', f - 2, f, p, .6, 1.1, pan=.3); b.rufo('caixa', f - 1, f, p / 2, .5, 1.1, 'caixa'); estouro(b, f, 1.2); r = AC[L[-1][0]][0]; b.nota('vlcT', r if r >= 36 else r + 12, f, 9, .9, 'cordas'); b.bate('timpR', f, .8, 'perc', 0, c.NOME[S['tons'][1]] - 2 if c.NOME[S['tons'][1]] < 8 else c.NOME[S['tons'][1]] - 14, 4.); return b
def golpe(S): r = AC[S['tons'][0]][0]; b = Bloco(1, 12); estouro(b, 0, 1.2); b.bate('taiko', 0, 1.2); b.bate('gongo', 0, .7, 'metal'); b.nota('tuba', r, 0, 2, 1., 'metalG'); b.nota('tbn', r + (12 if r < 38 else 0), 0, 2, .9, 'metalG', .2, 2); return b
FORMA = {'E': golpe, 'I': intro, 'P': pre, 'A1': lambda S: a_(S, 0), 'A2': lambda S: a_(S, 1), 'B1': lambda S: tema(S, 'B1'), 'B2': lambda S: tema(S, 'B2'), 'K': respiro, 'C1': lambda S: climax(S, 'C1'), 'C2': lambda S: climax(S, 'C2'), 'X': empurrao, 'V': vitoria}

def faz(q):
    musica, nome = q; S = TEMAS.get(musica); c.BPM = S['bpm'] if S else 140; c.T = 60 / c.BPM; perto = lambda k: (c.NOME[k] - 2 + 6) % 12 - 6; c.AFINA = tuple(map(perto, S['tons'])) if S else None # tambores afinados no tom da música
    b = FORMA[nome](S) if S else (c.GRITOS if musica == 'gritos' else c.TRECHOS)[nome](); m, med = c.mixar(b, c.sala()); return nome, b.dur, m.astype('float32'), med
def grava(musica, R):
    grito = musica == 'gritos'; G = 0 if grito else .145 / np.sqrt((np.concatenate([m for q, _, m, _ in R if q in ('B1', 'C1')]) ** 2).mean()); out = [np.zeros((SR // 4, 2), 'float32')]; out[0][1200] = .95 # estalo: marca o ponto zero do arquivo
    pos = SR // 4; mapa = {}; INI = int(.2 * SR); F = {}
    for nome, d, m, med in R:
        y = c.master(m, .3 / np.sqrt(np.sort((m ** 2).mean(1))[-int(.5 * SR):].mean()) if grito else G); y = y[: INI + int((d + CAUDA) * SR)].astype('float32'); z = int(.6 * SR); y[-z:] *= (np.linspace(1, 0, z) ** 2)[:, None]
        mapa[nome] = [round((pos - 1200) / SR, 5), round(len(y) / SR, 5)]; out += [y, np.zeros((2400, 2), 'float32')]; pos += len(y) + 2400; F[nome] = y; q = y[INI:INI + int(d * SR)]; print(musica, nome, 'rms %.1f pico %.2f' % (20 * np.log10(np.sqrt((q ** 2).mean())), np.abs(q).max()), med)
    p = f'{SAIDA}/{musica}'; np.savez(p + '.npz', **F); sf.write(p + '.wav', np.concatenate(out), SR, subtype='PCM_16'); json.dump({'bpm': TEMAS[musica]['bpm'] if musica in TEMAS else 140, 'antes': .2, 'trechos': mapa}, open(p + '.json', 'w'))
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', p + '.wav', '-c:a', 'libmp3lame', '-b:a', '160k', p + '.mp3'], check=True); print(musica, os.path.getsize(p + '.mp3'))

if __name__ == '__main__':
    os.makedirs(SAIDA, exist_ok=True); quais = sys.argv[4:] or ['gritos', 'sangue', *TEMAS]; L = [(m, t) for m in quais for t in (FORMA if m in TEMAS else c.GRITOS if m == 'gritos' else c.TRECHOS)]
    with ProcessPoolExecutor(4) as p: R = list(p.map(faz, L))
    for m in quais: grava(m, [r for q, r in zip(L, R) if q[0] == m])
