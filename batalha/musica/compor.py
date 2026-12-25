"""Os instrumentos, a mesa de som e a primeira música (Sangue e Aço: 140 bpm, ré menor; o clímax sobe para mi menor).
Quem grava tudo é o temas.py. Cada trecho (bloco) sai separado, e o som.js monta a música do tamanho da luta.
Gravações: VSCO 2 CE e VCSL (CC0). Coral: FluidR3 (MIT), uma nota por arquivo (aah_60.wav...)."""
import sys, os, re, glob, json, subprocess
import numpy as np, soundfile as sf
from scipy.signal import fftconvolve, butter, sosfilt
from scipy.ndimage import maximum_filter1d, uniform_filter1d
from concurrent.futures import ProcessPoolExecutor

SR = 48000; BPM = 140; T = 60 / BPM; CAUDA = 2.6
FONTE, CORO, SAIDA = sys.argv[1:4]
V, C = FONTE + '/vsco-2-ce/', FONTE + '/vcsl/'
NOME = {'C': 0, 'C#': 1, 'D': 2, 'D#': 3, 'E': 4, 'F': 5, 'F#': 6, 'G': 7, 'G#': 8, 'A': 9, 'A#': 10, 'B': 11, 'Bb': 10, 'Eb': 3}
def n(s): g = re.match(r'([A-G][#b]?)(-?\d)', s); return NOME[g[1]] + 12 * (int(g[2]) + 1)

# ---------- instrumentos ----------
def lista(pasta, oit=12, forte=True):
    L = {}
    for p in sorted(glob.glob(glob.escape(pasta) + '/*.wav')):
        g = re.search(r'_([A-G]#?)(-?\d)(?:_v(\d))?(?=[_.])', os.path.basename(p))
        if g: L.setdefault(n(g[1] + g[2]) + oit, {}).setdefault(int(g[3] or 1), []).append(p)
    return {m: v[max(v)] if forte else v[min(v)] for m, v in L.items()}
S = V + 'Strings/'; B = V + 'Brass/'
INST = {
    'vln': lista(S + 'Violin Section/susVib'), 'vlnS': lista(S + 'Violin Section/Spic'), 'vlnT': lista(S + 'Violin Section/Trem'),
    'vla': lista(S + 'Viola Section/susvib'), 'vlaS': lista(S + 'Viola Section/spic'), 'vlc': lista(S + 'Cello Section/susvib'), 'vlcS': lista(S + 'Cello Section/spic'), 'vlcT': lista(S + 'Cello Section/trem'),
    'cb': lista(S + 'Solo Contrabass/SusVib'), 'cbS': lista(S + 'Solo Contrabass/Spic'),
    'trompa': lista(B + 'F Horn/sus'), 'trompaS': lista(B + 'F Horn/stac'), 'tpt': lista(B + 'Trumpet/sus'), 'tptS': lista(B + 'Trumpet/stac'),
    'tbn': lista(B + 'Tenor Trombone/sus'), 'tbnS': lista(B + 'Tenor Trombone/stac'), 'tuba': lista(B + 'Tuba/sus'), 'tubaS': lista(B + 'Tuba/stac'),
    'orgao': lista(C + 'Aerophones/Edge-blown Aerophones/Pipe Organ/Loud', 12), 'sino': lista(C + 'Idiophones/Struck Idiophones/Tubular Bells 1', 12),
    'piano': lista(C + 'Chordophones/Zithers/Grand Piano, Steinway B/Sus', 0), 'harpa': lista(S + 'Harp', 0), 'violino': {m: [p for p in L if p.endswith('_f.wav')] for m, L in lista(S + 'Solo Violin/Arco Vib', 0).items()},
    'flauta': lista(V + 'Woodwinds/Flute/susvib'), 'doce': lista(C + 'Aerophones/Edge-blown Aerophones/Baroque Tenor Recorder/SusVib'), 'pizzS': lista(S + 'Cello Section/pizzT'),
    'aah': {int(p.split('_')[-1][:-4]): [p] for p in glob.glob(CORO + '/aah_*.wav')}, 'ooh': {int(p.split('_')[-1][:-4]): [p] for p in glob.glob(CORO + '/ooh_*.wav')},
}
P1 = V + 'VSCO 1 Percussion/'; M = C + 'Membranophones/Struck Membranophones/'
PERC = {
    'bumbo': [V + 'Percussion/BDrumNewhit_v7_rr1_Sum.wav', V + 'Percussion/BDrumNewhit_v7_rr2_Sum.wav'], 'gran': [P1 + 'drums/bass/bdrum_fff_1.wav', P1 + 'drums/bass/bdrum_fff_2.wav', P1 + 'drums/bass/bdrum3_fff_1.wav'],
    'taiko': [P1 + 'drums/other/ethnic/giant/mallet/EthnicLargeMallet_hit_ff_1.wav', P1 + 'drums/other/ethnic/giant/mallet/EthnicLargeMallet_hit_ff_2.wav'],
    'seco': sorted(glob.glob(P1 + 'drums/bass/bdrum_muted_ff*.wav')), 'tom': sorted(glob.glob(P1 + 'drums/tenor/tenor_lower/tenor_ff*.wav')), 'tomA': sorted(glob.glob(P1 + 'drums/tenor/tenor_higher/tenorH_ff*.wav')),
    'caixa': [P1 + 'drums/snare/drum3_marching/' + f for f in ('snare3_f_1.wav', 'snare3_f_2.wav', 'snare3_fff_1.wav')], 'caixaP': sorted(glob.glob(P1 + 'drums/snare/drum3_marching/snare3_p_*.wav')),
    'prato': [P1 + 'varMetal/Cymbals/clash/crash_hit_fff_loose.wav', P1 + 'varMetal/Cymbals/clash/crash_hit_fff_loose_2.wav'], 'pratoB': [C + 'Idiophones/Struck Idiophones/Clash Cymbals 1/cymbal_crash1_ff3.wav'],
    'gongo': [P1 + 'varMetal/Gong/gong/gong_hit_fff.wav'], 'bigorna': [V + 'Percussion/Anvil_Hit1_v3_Sum.wav'],
    'sobe2': [C + 'Idiophones/Struck Idiophones/Suspended Cymbal 1/susCymb1_cresc_2s.wav'], 'sobe4': [C + 'Idiophones/Struck Idiophones/Suspended Cymbal 1/susCymb1_cresc_4s.wav'],
    'moldura': [M + f'Frame Drum/HDrumL_Hit_v3_rr{i}_Sum.wav' for i in (1, 2)], 'molduraA': [M + f'Frame Drum/HDrumS_HitMuted_v3_rr{i}_Sum.wav' for i in (1, 2)], 'dum': [M + f'Darbuka/Darbuka_1_hit_vl2_rr{i}.wav' for i in (1, 2)], 'tek': [M + f'Darbuka/Darbuka_{q}_hit_vl2_rr{i}.wav' for q in (3, 4) for i in (1, 2)], 'ka': [M + f'Darbuka/Darbuka_{q}_hit_vl1_rr{i}.wav' for q in (3, 4) for i in (1, 2)],
    'palmas': [C + f'Idiophones/Struck Idiophones/Claps/Clap_rr{i}.wav' for i in range(1, 7)], 'pandeiro': [C + f'Idiophones/Struck Idiophones/Tambourine 1/Tamb1_Hit_v{i}_rr1_Mid.wav' for i in (1, 2)], 'chim': [C + 'Idiophones/Struck Idiophones/Finger Cymbals/Fing_Cymb.wav'],
    'timpR': [V + 'Percussion/Timpani/Rolls/Timpani3_Roll_v5_rr1_Sum.wav'],
}
if not os.path.exists(PERC['gongo'][0]): PERC['gongo'] = glob.glob(P1 + 'varMetal/Gong/**/gong_hit_fff.wav', recursive=True)

CACHE = {}; TOM = {}; AFINA = None
TORTO = {'violino': {67: 16, 76: 26, 84: -20, 88: 24, 91: -34}, 'piano': {90: 30}, 'harpa': {93: -18}} # quanto cada gravação está fora do tom, em centésimos
def afina(p):
    """quantos semitons faltam para a nota do tambor virar ré ou lá"""
    if p not in TOM:
        x, sr, _ = ler(p, True); y = x[int(.02 * sr):int(.5 * sr)].mean(1); F = np.abs(np.fft.rfft(y * np.hanning(len(y)), 1 << 18)); f = np.fft.rfftfreq(1 << 18, 1 / sr); k = (f > 55) & (f < 400); m = 69 + 12 * np.log2(f[k][np.argmax(F[k])] / 440)
        TOM[p] = min(((a - m + 6) % 12 - 6 for a in (2, 9)), key=abs)
    return TOM[p]
def ler(p, curto=False):
    """grava sem o silêncio do começo, no mesmo volume para todos; devolve também quanto a nota demora para 'falar'"""
    if p in CACHE: return CACHE[p]
    x, sr = sf.read(p, always_2d=True, dtype='float32'); x = np.repeat(x, 2, 1) if x.shape[1] == 1 else x[:, :2]
    e = uniform_filter1d(np.abs(x).max(1), int(sr * .004)); pk = e.max(); a = int(np.argmax(e > pk * .03)); x = x[a:]; e = e[a:]
    w = uniform_filter1d((x ** 2).mean(1), int(sr * (.08 if curto else .35))); x = x / (np.sqrt(w.max()) + 1e-9) * .1
    fala = int(np.argmax(e > pk * .45)) / sr
    CACHE[p] = (x, sr, min(fala, .11)); return CACHE[p]

def toca(x, sr, razao, dur=None):
    """muda a altura por interpolação cúbica"""
    m = int(len(x) / razao / sr * SR); m = min(m, int(dur * SR)) if dur else m; q = np.arange(m) * razao * sr / SR; i = q.astype(int); f = (q - i)[:, None].astype('float32')
    i = np.clip(i, 1, len(x) - 3); a, b, c, d = x[i - 1], x[i], x[i + 1], x[i + 2]; return b + .5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)))

class Bloco:
    def __init__(s, compassos, semente, folga=0.): # folga: segundos antes do tempo zero (notas que falam antes do tempo)
        s.dur = compassos * 4 * T; s.ini = .2; s.N = int((s.ini + s.dur + CAUDA + 1.2) * SR); s.r = np.random.default_rng(semente); s.bus = {}; s.rr = {}; s.sobe_tom = (AFINA or (0, 2))[7 <= semente <= 11] # do respiro em diante a música sobe de tom, e os tambores vão junto
    def soma(s, bus, y, t, g, pan):
        o = s.bus.setdefault(bus, np.zeros((s.N, 2), 'float32')); a = int((s.ini + t) * SR)
        if a < 0: y = y[-a:]; a = 0
        y = y[:s.N - a]; k = (pan + 1) * np.pi / 4; o[a:a + len(y), 0] += y[:, 0] * g * np.cos(k) * 1.414; o[a:a + len(y), 1] += y[:, 1] * g * np.sin(k) * 1.414
    def nota(s, inst, m, beat, dur, vel=1., bus=None, pan=0., vozes=1, solta=.22, abre=0.):
        """vozes: quantos músicos tocam juntos, cada um com um tiquinho de diferença"""
        L = INST[inst]; curto = inst.endswith('S'); base = min(L, key=lambda k: (abs(k - m) + (.4 if k > m else 0)))
        for v in range(vozes):
            alt = sorted(L, key=lambda k: abs(k - m))[min(v, 1)] if vozes > 1 and v % 2 else base # outra gravação para a segunda voz
            if abs(alt - m) > 4: alt = base
            fs = L[alt]; k = (inst, alt); s.rr[k] = s.rr.get(k, -1) + 1; x, sr, fala = ler(fs[s.rr[k] % len(fs)], curto)
            cents = (0 if vozes == 1 else (v - (vozes - 1) / 2) * 7) + s.r.normal(0, 1.5); cents -= TORTO.get(inst, {}).get(alt, 0); razao = 2 ** ((m - alt + cents / 100) / 12); d = dur * T
            y = toca(x, sr, razao, (.75 if curto else d + solta)).copy(); a = max(int(.003 * SR), int(abre * SR)); a = min(a, len(y)); y[:a] *= np.linspace(0, 1, a)[:, None]
            z = min(len(y), int((.25 if curto else solta) * SR)); y[-z:] *= (np.linspace(1, 0, z) ** 1.6)[:, None]
            s.soma(bus or inst, y, beat * T - fala * (.9 if not abre else .3) + s.r.normal(0, .004) + v * .006, vel ** 1.4 * s.r.uniform(.93, 1.05) / vozes ** .6, pan + (0 if vozes == 1 else (v / (vozes - 1) - .5) * .5))
    def bate(s, k, beat, vel=1., bus='perc', pan=0., tom=0., dur=None):
        L = PERC[k]; s.rr[k] = s.rr.get(k, -1) + 1; p = L[s.rr[k] % len(L)]; x, sr, fala = ler(p, True); tom += afina(p) + s.sobe_tom if k in ('taiko', 'seco', 'tom', 'tomA', 'moldura', 'dum') else 0; y = toca(x, sr, 2 ** ((tom + s.r.normal(0, .06)) / 12), dur or 5.).copy(); z = int(min(.4, len(y) / SR / 2) * SR); y[-z:] *= np.linspace(1, 0, z)[:, None]
        s.soma(bus, y, beat * T + s.r.normal(0, .0025), vel ** 1.5 * s.r.uniform(.94, 1.04), pan)
    def sobe(s, k, fim, vel=1., bus='metal'):
        """prato que cresce e estoura exatamente no tempo 'fim'"""
        x, sr, _ = ler(PERC[k][0]); e = uniform_filter1d(np.abs(x).max(1), int(.05 * sr)); p = int(np.argmax(e > e.max() * .9)); y = x[:p + int(.25 * sr)].copy(); z = int(.25 * sr); y[-z:] *= (np.linspace(1, 0, z) ** 2)[:, None]; y = toca(y, sr, 1.); s.soma(bus, y, fim * T - p / sr, vel, 0)
    def rufo(s, k, de, ate, passo, v0, v1, bus='perc', pan=0.):
        q = np.arange(de, ate - 1e-6, passo)
        for i, b in enumerate(q): s.bate(k, b, v0 + (v1 - v0) * (i / max(1, len(q) - 1)) ** 1.3, bus, pan)

# ---------- harmonia ----------
AC = {'Dm': (38, 3), 'Bb': (34, 4), 'F': (41, 4), 'C': (36, 4), 'Gm': (43, 3), 'A': (33, 4), 'B': (35, 4), 'Em': (40, 3), 'G': (43, 4), 'D': (38, 4), 'Am': (45, 3), 'E': (40, 4), 'D5': (38, 0)} # baixo e terça
def tons(c): r, t = AC[c]; return [r % 12, (r + (t or 7)) % 12, (r + 7) % 12]
def dentro(c, lo, hi): return [m for m in range(lo, hi + 1) if m % 12 in tons(c)]
ACENTO = (0, 3, 6, 8, 11, 14)

def ostinato(b, c, t0, v=1., tempos=4, viola=True):
    r, t = AC[c]; r = r if r >= 36 else r + 12; t = t or 7; alto = {0: r, 3: r + 12, 6: r + 7, 8: r + 12, 11: r + 12 + (t if t != 7 else 7), 14: r + 7}
    for i in range(tempos * 4):
        a = i in alto; m = alto.get(i, r); g = v * (1. if a else .62)
        b.nota('vlcS', m, t0 + i / 4, .25, g, 'cordasS', -.25 if i % 2 else .3)
        if viola: b.nota('vlaS', m + 12, t0 + i / 4, .25, g * .9, 'cordasS', .15)
        if i % 2 == 0: b.nota('cbS', r if r <= 43 else r - 12, t0 + i / 4, .25, g * .9, 'grave', .1)
def arpejo(b, c, t0, v=1., lo=69, hi=86, tempos=4):
    L = dentro(c, lo, hi)[:5]; o = [0, 2, 1, 3, 2, 4, 3, 2, 0, 2, 1, 3, 4, 3, 2, 1]
    for i in range(tempos * 4): b.nota('vlnS', L[min(o[i], len(L) - 1)], t0 + i / 4, .25, v * (1 if i in ACENTO else .68), 'cordasS', -.35)
def fundo(r): return r - 12 if r - 12 >= 28 else r # o contrabaixo desce até o mi
def baixo(b, c, t0, dur=4., v=1., orgao=False):
    r = AC[c][0]; b.nota('cb', fundo(r), t0, dur, v, 'grave'); b.nota('tuba', r if r >= 34 else r + 12, t0, dur, v * .8, 'metalG')
    b.nota('tbn', r + 12 if r < 41 else r, t0, dur, v * .85, 'metalG', .25, 2)
    if orgao: b.nota('orgao', r if r >= 36 else r + 12, t0, dur, v, 'orgao'); [b.nota('orgao', m, t0, dur, v * .55, 'orgao') for m in dentro(c, 52, 68)[:4]]
def coro(b, c, t0, dur=4., v=1., lo=55, hi=76, som='aah', abre=.05):
    for i, m in enumerate(dentro(c, lo, hi)): b.nota(som, m, t0, dur, v * (.9 if i % 2 else 1), 'coro', (-.6, .55, -.25, .3, -.45, .45, 0)[i % 7], 2, .5, abre)
def cama(b, c, t0, dur=4., v=1., lo=50, hi=69, inst='vla'):
    for i, m in enumerate(dentro(c, lo, hi)): b.nota(inst, m, t0, dur, v, 'cordas', (-.4, .3, 0, .5)[i % 4], 1, .3, .03)
def golpes(b, c, t0, onde, v=1.):
    r = AC[c][0]; r = r if r >= 34 else r + 12
    for q in onde:
        for m in (r, r + 7, r + 12): b.nota('tbnS' if m > 40 else 'tubaS', m, t0 + q, .4, v, 'metalG', .2)
        for m in dentro(c, 57, 70)[:3]: b.nota('trompaS', m, t0 + q, .4, v * .9, 'metais', -.3)
def melodia(b, notas, t0, partes):
    """notas: [(nome, duração em tempos)]; partes: [(instrumento, oitava, força, bus, pan, vozes)]"""
    t = t0
    for nome, d in notas:
        if nome != '-':
            for inst, o, v, bus, pan, voz in partes: b.nota(inst, n(nome) + 12 * o, t, d * .97, v, bus, pan, voz, .16)
        t += d

# ---------- percussão ----------
def tambores(b, t0, nivel, v=1.):
    """nivel 1: marcha; 2: guerra; 3: tudo"""
    for q in ((0, 1.), (1.5, .8), (2.5, .85)) if nivel < 3 else ((0, 1.), (.75, .75), (1.5, .9), (2, .8), (2.75, .8), (3.5, .9)): b.bate('taiko', t0 + q[0], v * q[1], pan=-.15); b.bate('gran' if q[0] == 0 else 'seco', t0 + q[0], v * q[1])
    for i in range(16):
        a = i in ACENTO
        if nivel >= 2 or a: b.bate('tom' if i % 4 < 2 else 'tomA', t0 + i / 4, v * ((.85 if a else .42) if nivel >= 2 else .6), 'perc', .4 if i % 2 else -.4)
    if nivel >= 2:
        for q in (1, 3): b.bate('caixa', t0 + q, v * .95, 'caixa', .05); b.bate('bigorna', t0 + q, v * (.5 if nivel == 2 else .6), 'bigorna', .35)
    if nivel >= 3:
        for i in range(16): b.bate('caixaP', t0 + i / 4, v * (.6 if i % 4 else .8), 'caixa', .1)
def estouro(b, t0, v=1.): b.bate('prato', t0, v, 'metal'); b.bate('pratoB', t0, v * .7, 'metal', .4); b.bate('gran', t0, 1.1 * v); b.bate('bumbo', t0, 1.1 * v)

# ---------- os trechos ----------
TEMA = [('D4', 2), ('A4', 1.5), ('G4', .5), ('F4', 2), ('D4', 1), ('F4', 1), ('A4', 1.5), ('Bb4', .5), ('C5', 2), ('G4', 3), ('E4', .5), ('F4', .5)]
TEMA2 = [('A4', 2), ('D5', 1.5), ('C5', .5), ('Bb4', 2), ('A4', 1), ('G4', 1), ('G4', 1.5), ('A4', .5), ('Bb4', 1), ('D5', 1), ('C#5', 2), ('D#5', 2)]
SOBE = lambda L: [(['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'][(n(a) + 2) % 12] + str((n(a) + 2) // 12 - 1), d) for a, d in L]

def intro(): # 5 compassos: o som.js corta o começo, o estouro fica sempre no fim
    b = Bloco(5, 1); f = 20
    for t in (0, 10): b.nota('cb', 38, t, 10, .8, 'grave', 0, 1, .6, .5); b.nota('vlcT', 38, t, 10, .6 + t * .03, 'cordas', -.2, 1, .6, .5); b.nota('vlcT', 45, t, 10, .45 + t * .03, 'cordas', .3, 1, .6, .5)
    b.nota('vlnT', 74, 10, 10, .5, 'cordas', -.4, 1, .1, 2.5); b.nota('vlnT', 81, 14, 6, .55, 'cordas', .3, 1, .1, 1.8); coro(b, 'D5', 8, 12, .55, 50, 62, 'ooh', 2.)
    for q in range(20): b.bate('taiko', q, .35 + .4 * (q / 20) ** 2); b.bate('bumbo', q, .4 + .35 * (q / 20) ** 2) if q % 2 == 0 else None
    melodia(b, [('D3', 1.5), ('A3', 2.5), ('D3', .75), ('A3', .75), ('D4', 2.5)], 11, [('trompa', 0, .95, 'metais', -.2, 3), ('tbn', 0, .5, 'metalG', .3, 1)])
    b.rufo('tomA', 18, 20, .25, .35, .9, pan=.3); b.rufo('caixaP', 17, 20, .125, .15, .9, 'caixa'); b.sobe('sobe4', f, 1.1); return b
def pre(): # 4 compassos de galope em ré: entra inteiro ou só o final
    b = Bloco(4, 2)
    for k in range(4):
        t = k * 4; ostinato(b, 'D5', t, .85 + .04 * k); tambores(b, t, 1, .95); b.nota('cb', 38, t, 4, .8, 'grave'); golpes(b, 'D5', t, (0, .75, 1.5) if k == 3 else (0,), .9)
    return b
def a1():
    b = Bloco(4, 3)
    for k, c in enumerate(('Dm', 'Bb', 'F', 'C')): t = k * 4; ostinato(b, c, t); tambores(b, t, 1 if k < 2 else 2); baixo(b, c, t, 4, .7); golpes(b, c, t, (0, .75, 1.5))
    b.rufo('tomA', 14, 16, .25, .4, .9, pan=.3); b.sobe('sobe2', 16, .8); return b
def a2():
    b = Bloco(4, 4); estouro(b, 0, .7)
    for k, c in enumerate(('Dm', 'Bb', 'F', 'C')): t = k * 4; ostinato(b, c, t); arpejo(b, c, t, .7, 62, 79); tambores(b, t, 2); baixo(b, c, t, 4, .8); golpes(b, c, t, (0, .75, 1.5, 2.75))
    melodia(b, [('D4', 3), ('E4', 1), ('F4', 3), ('G4', 1), ('A4', 3), ('F4', 1), ('G4', 4)], 0, [('trompa', 0, 1.35, 'metais', -.25, 3), ('vlc', 0, 1.1, 'cordas', .25, 2)]); b.rufo('tomA', 14, 16, .25, .5, 1., pan=.3); b.rufo('caixa', 15, 16, .25, .6, 1., 'caixa'); b.sobe('sobe2', 16, 1.); return b
def tema(b, notas, acordes, v=1.):
    estouro(b, 0)
    for c, t, d in acordes: ostinato(b, c, t, .9, int(d)); arpejo(b, c, t, .75, 69, 86, int(d)); baixo(b, c, t, d, .95); cama(b, c, t, d, .6)
    for k in range(4): tambores(b, k * 4, 2, v)
    melodia(b, notas, 0, [('trompa', 0, 1.1, 'metais', -.3, 3), ('tbn', -1, .85, 'metalG', .3, 2), ('vlc', 0, .8, 'cordas', .3, 1), ('vla', 0, .8, 'cordas', 0, 1)])
def b1():
    b = Bloco(4, 5); tema(b, TEMA, [('Dm', 0, 4), ('Bb', 4, 4), ('F', 8, 4), ('C', 12, 4)]); b.rufo('tomA', 14, 16, .25, .5, 1., pan=.3); b.sobe('sobe2', 16, .7); return b
def b2():
    b = Bloco(4, 6); tema(b, TEMA2, [('Dm', 0, 4), ('Bb', 4, 4), ('Gm', 8, 4), ('A', 12, 2), ('B', 14, 2)])
    for m, t, d in ((69, 0, 8), (70, 8, 4), (69, 12, 2), (71, 14, 2)): b.nota('aah', m, t, d, .7, 'coro', .2, 2, .4, .3); b.nota('aah', m - 12, t, d, .7, 'coro', -.3, 2, .4, .3)
    melodia(b, [('C#5', 2), ('D#5', 2)], 12, [('tpt', 0, .9, 'metais', .2, 2)]); b.rufo('caixa', 14, 16, .25, .5, 1.1, 'caixa'); b.rufo('tomA', 13, 16, .25, .5, 1.1, pan=.3); b.sobe('sobe4', 16, 1.1); return b
def k(): # respiro: coral e cordas, e o bicho pegando de novo no fim
    b = Bloco(4, 7); b.bate('gongo', 0, .9, 'metal'); b.bate('bumbo', 0, 1.)
    for i, c in enumerate(('C', 'D', 'Em', 'B')): t = i * 4; coro(b, c, t, 4, .75 + .1 * i, 52, 74, 'aah', .25); cama(b, c, t, 4, .7, 48, 67); b.nota('cb', fundo(AC[c][0]), t, 4, .8, 'grave', 0, 1, .4, .1)
    for i, m in enumerate((79, 78, 83, 83)): b.nota('vlnT', m, i * 4, 4, .5 + .12 * i, 'cordas', -.3, 1, .3, .2)
    melodia(b, [('E4', 3), ('G4', 1), ('F#4', 3), ('A4', 1), ('G4', 2), ('B4', 2), ('B4', 4)], 0, [('vlc', 0, 1., 'cordas', .25, 2), ('trompa', 0, .5, 'metais', -.3, 1)])
    for q in (0, 1.5, 4, 5.5, 8, 9.5, 10, 11.5): b.bate('taiko', q, .6); b.bate('bumbo', q, .6)
    b.rufo('taiko', 12, 16, .5, .5, 1.); b.rufo('tom', 13, 16, .25, .4, 1., pan=-.3); b.rufo('caixa', 14, 16, .125, .3, 1., 'caixa'); b.sobe('sobe4', 16, 1.2); return b
def climax(b, notas, acordes):
    estouro(b, 0, 1.15); b.bate('gongo', 0, .6, 'metal')
    for c, t in acordes:
        ostinato(b, c, t, 1.); arpejo(b, c, t, .8, 71, 88); baixo(b, c, t, 4, 1.05, True); coro(b, c, t, 4, .95, 52, 71); tambores(b, t, 3, 1.); golpes(b, c, t, (0, .75, 1.5, 2.75), .8); b.nota('sino', [m for m in range(70, 82) if m % 12 == AC[c][0] % 12][0], t, 4, .8, 'sinos', .3)
    b.bate('prato', 8, .8, 'metal')
    melodia(b, notas, 0, [('tpt', 0, 1.1, 'metais', .15, 3), ('trompa', 0, 1., 'metais', -.35, 3), ('vln', 1, 1.5, 'cordas', -.3, 2), ('vla', 0, 1.2, 'cordas', .2, 1), ('aah', 0, 1.1, 'coro', .1, 2), ('aah', 1, .6, 'coro', -.1, 2), ('tbn', -1, .8, 'metalG', .3, 2)])
def c1(): b = Bloco(4, 8); climax(b, SOBE(TEMA), [('Em', 0), ('C', 4), ('G', 8), ('D', 12)]); b.rufo('tomA', 14, 16, .25, .6, 1.1, pan=.3); b.sobe('sobe2', 16, 1.); return b
def c2(): b = Bloco(4, 9); climax(b, SOBE(TEMA2)[:-2] + [('D#5', 2), ('F#5', 2)], [('Em', 0), ('C', 4), ('Am', 8), ('B', 12)]); b.rufo('tomA', 13, 16, .25, .6, 1.1, pan=.3); b.rufo('caixa', 14, 16, .125, .4, 1.1, 'caixa'); b.sobe('sobe4', 16, 1.1); return b
def x(): # empurrão final: tudo sobe, para meio tempo no silêncio, e o golpe da vitória cai no compasso seguinte
    b = Bloco(4, 10); estouro(b, 0)
    for i, c in enumerate(('C', 'D', 'B', 'B')):
        t = i * 4; d = 3.4 if i == 3 else 4; baixo(b, c, t, d, 1. + .05 * i, True); coro(b, c, t, d, .9 + .08 * i, 52, 74); arpejo(b, c, t, .85, 71, 88, 4 if i < 3 else 3)
        ostinato(b, c, t, 1., 4 if i < 3 else 3)
        golpes(b, c, t, (0, 1, 2, 3) if i < 2 else np.arange(0, 4 if i == 2 else 3.1, .5), .95)
        for q in ((0, 1, 2, 3) if i < 2 else np.arange(0, 4 if i == 2 else 3.4, .5)): b.bate('taiko', t + q, 1.); b.bate('gran' if q % 1 == 0 else 'seco', t + q, 1.)
        b.bate('prato', t, .8, 'metal')
    melodia(b, [('E5', 4), ('F#5', 4), ('A5', 4), ('B5', 3.4)], 0, [('tpt', 0, 1.15, 'metais', .15, 3), ('vln', 0, 1.1, 'cordas', -.3, 2), ('trompa', -1, 1.1, 'metais', -.35, 3), ('aah', 0, 1.1, 'coro', 0, 2)])
    b.rufo('tomA', 0, 8, .25, .4, .8, pan=.3); b.rufo('tom', 0, 8, .25, .4, .8, pan=-.3); b.rufo('tomA', 8, 15.4, .25, .7, 1.2, pan=.3); b.rufo('caixa', 8, 12, .25, .5, .8, 'caixa'); b.rufo('caixa', 12, 15.4, .125, .6, 1.2, 'caixa'); b.sobe('sobe4', 15.45, 1.3); return b
def v(): # vitória em mi maior: E, C, D, E
    b = Bloco(4, 11); b.bate('gongo', 0, 1., 'metal'); estouro(b, 0, 1.3); b.bate('taiko', 0, 1.2)
    for c, t, d in (('E', 0, 2), ('C', 2, 1), ('D', 3, 1), ('E', 4, 9)):
        f = c == 'E'; baixo(b, c, t, d, 1.1, True); coro(b, c, t, d, 1.1, 52, 76); cama(b, c, t, d, .9, 52, 76, 'vla'); [b.nota('vln', m, t, d, .9, 'cordas', -.3, 1, .4) for m in dentro(c, 76, 88)[:3]]
        golpes(b, c, t, (0,), 1.1); b.bate('taiko', t, 1.1); b.bate('gran', t, 1.); b.bate('caixa', t, .9, 'caixa'); b.nota('sino', 76 if f else 72 if c == 'C' else 74, t, 5, 1., 'sinos', .3)
    melodia(b, [('G#4', .67), ('B4', .67), ('E5', .66), ('G5', 1), ('A5', 1), ('B5', 9)], 0, [('tpt', 0, 1.15, 'metais', .15, 3), ('trompa', -1, 1.1, 'metais', -.3, 3), ('aah', 0, 1., 'coro', 0, 2)]); melodia(b, [('G#5', 9)], 4, [('tpt', 0, .9, 'metais', .3, 2)])
    b.rufo('tomA', 2, 4, .25, .6, 1.1, pan=.3); b.rufo('caixa', 3, 4, .125, .5, 1.1, 'caixa'); estouro(b, 4, 1.2); b.nota('vlcT', 40, 4, 9, .9, 'cordas'); s = b; s.bate('timpR', 4, .8, 'perc', 0, 2, 4.); return b
def e_golpe(): b = Bloco(1, 12); estouro(b, 0, 1.2); b.bate('taiko', 0, 1.2); b.bate('gongo', 0, .7, 'metal'); b.nota('tuba', 38, 0, 2, 1., 'metalG'); b.nota('tbn', 38, 0, 2, .9, 'metalG', .2, 2); return b # golpe avulso: abre o vídeo e marca o primeiro choque
# ---------- gritos de guerra: poucos homens gravados, somados até virar um exército ----------
HOMENS = sorted(glob.glob(FONTE + '/gritos/*yell*.wav')); LONGOS = [FONTE + f'/gritos/{q}.wav' for q in ('3yell16', '3yell6', '3yell9', '2yell6', '3yell1', 'yell10', 'yell2', 'yell11', '2yell4', 'yell5', '3yell2', 'yell4', '3yell10')]
def voz(b, p, t, grave, vel, pan=0., bus='tropa', dur=None):
    x, sr, _ = ler(p); y = toca(x, sr, 2 ** (-grave / 12), dur).copy(); z = min(len(y), int(.25 * SR)); y[-z:] *= np.linspace(1, 0, z)[:, None]; b.soma(bus, y, t, vel, pan)
def tropa(semente, quantos, longo, grave):
    b = Bloco(2 if longo else 1, semente); r = b.r
    for i in range(quantos): L = LONGOS if longo or i % 3 == 0 else HOMENS; voz(b, L[r.integers(len(L))], max(-.03, r.normal(.03, .035)) + (r.uniform(0, .5) if longo and i % 2 else 0), grave + r.normal(0, 1.5), r.uniform(.5, 1) / quantos ** .5, r.uniform(-.9, .9))
    for t in ((0,) if not longo else (0, 1, 2, 3)): b.bate('taiko', t, .9); b.bate('gran', t, .9)
    return b
def chefe(semente, p, grave): b = Bloco(1, semente); voz(b, FONTE + f'/gritos/{p}.wav', 0, grave, 1., 0, 'chefe'); return b
def g1(): return tropa(21, 42, False, 4.5)
def g2(): return tropa(22, 42, False, 6)
def g3(): return tropa(23, 64, True, 5)
def g4(): return tropa(26, 9, False, 4)
def h1(): return chefe(24, 'yell4', 4)
def h2(): return chefe(25, '3yell11', 6)
TRECHOS = {'E': e_golpe, 'I': intro, 'P': pre, 'A1': a1, 'A2': a2, 'B1': b1, 'B2': b2, 'K': k, 'C1': c1, 'C2': c2, 'X': x, 'V': v}
GRITOS = {'G1': g1, 'G2': g2, 'G3': g3, 'G4': g4, 'H1': h1, 'H2': h2}

# ---------- mesa de som ----------
# volume de cada grupo (dB) e quanto vai para a reverberação da sala
MESA = {'piano': (4, .3), 'harpa': (2, .36), 'solo': (5, .42), 'mao': (7, .18), 'perc': (10.5, .2), 'caixa': (3, .22), 'bigorna': (1, .25), 'metal': (5, .25), 'grave': (0, .12), 'metalG': (-1, .28), 'metais': (4, .3), 'cordasS': (-1, .2), 'cordas': (2, .34), 'coro': (-.5, .42), 'orgao': (-5, .4), 'sinos': (2, .45), 'tropa': (6, .34), 'chefe': (5, .3)}
CORTE = {'piano': 60, 'harpa': 110, 'solo': 170, 'mao': 60, 'cordasS': 90, 'cordas': 120, 'metais': 140, 'coro': 170, 'caixa': 150, 'sinos': 250, 'metal': 250, 'bigorna': 500, 'metalG': 45, 'orgao': 45, 'tropa': 110, 'chefe': 110}
def sala():
    r = np.random.default_rng(5); m = int(2.4 * SR); t = np.arange(m) / SR; h = np.zeros((m, 2))
    for lo, hi, rt in ((120, 500, 2.3), (500, 2500, 2.), (2500, 8000, 1.1)): h += sosfilt(butter(2, [lo, hi], 'band', fs=SR, output='sos'), r.normal(size=(m, 2)), axis=0) * (10 ** (-3 * t / rt))[:, None]
    a = int(.022 * SR); h = np.concatenate([np.zeros((a, 2)), h])[:m]; h[a:a + 400] *= np.linspace(0, 1, 400)[:, None]
    for q, g in ((.011, .5), (.017, -.4), (.026, .35), (.037, .3)): h[int(q * SR), 0] += g * 6; h[int((q + .004) * SR), 1] += g * 6
    return h / np.sqrt((h ** 2).sum(0)) * .9
def mixar(b, ir, so=None):
    p = np.abs(b.bus.get('perc', np.zeros((b.N, 2)))).max(1) * 10 ** (MESA['perc'][0] / 20); p = uniform_filter1d(maximum_filter1d(p, int(.03 * SR)), int(.03 * SR)); abre = (1 - .38 * np.clip(p / (np.percentile(p, 98) + 1e-9), 0, 1))[:, None] # a orquestra abre espaço para cada batida
    seco = np.zeros((b.N, 2)); envio = np.zeros((b.N, 2)); med = {}
    for k, y in b.bus.items():
        g, rv = MESA[k]; y = y * 10 ** (g / 20)
        if k in CORTE: y = sosfilt(butter(2, CORTE[k], 'high', fs=SR, output='sos'), y, axis=0)
        if k not in ('perc', 'caixa', 'metal', 'bigorna', 'tropa', 'chefe'): y = y * abre
        if so and k not in so: continue
        med[k] = int(round(20 * np.log10(float(np.sqrt((y ** 2).mean())) + 1e-9))); seco += y * (1 - rv * .4); envio += y * rv
    m = seco + np.stack([fftconvolve(envio[:, i], ir[:, i])[:b.N] for i in (0, 1)], 1); m = sosfilt(butter(2, 32, 'high', fs=SR, output='sos'), m, axis=0)
    return m + .7 * sosfilt(butter(1, 4500, 'high', fs=SR, output='sos'), m, axis=0), med # brilho
def master(m, ganho):
    m = m * ganho; e = np.abs(m).max(1); a = int(.012 * SR); lento = np.sqrt(np.maximum(0, uniform_filter1d((m ** 2).mean(1).astype('float64'), int(.12 * SR)))); red = np.minimum(1, (.2 / np.maximum(lento, 1e-6)) ** .35) # cola do conjunto
    m = m * red[:, None]; m = np.tanh(m * 1.15) / np.tanh(1.15) # calor e teto
    p = maximum_filter1d(np.abs(m).max(1), a); g = np.minimum(1, .93 / np.maximum(p, 1e-6)); return m * uniform_filter1d(g, a)[:, None]
