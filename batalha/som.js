// Som da luta: efeitos a partir dos eventos (gravados, ou sintetizados se o arquivo não carregar), e a trilha de orquestra montada do tamanho de cada luta.
import { rng } from './sim.js';
export const SR = 48000;
const TAU = Math.PI * 2;
let r = rng(7);
const buf = (d, f) => { const n = Math.floor(d * SR), o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = f(i / SR); return o; };
const add = (...xs) => { const o = new Float32Array(Math.max(...xs.map((x) => x.length))); for (const x of xs) for (let i = 0; i < x.length; i++) o[i] += x[i]; return o; };
const env = (x, f) => { for (let i = 0; i < x.length; i++) x[i] *= f(i / SR); return x; };
function biquad(x, tipo, fc) { // filtro passa-alta / passa-baixa
  const w = (TAU * Math.min(fc, SR * 0.45)) / SR, c = Math.cos(w), al = Math.sin(w) / 1.414, a0 = 1 + al, s = tipo === 'lp' ? 1 - c : 1 + c;
  const b0 = s / 2 / a0, b1 = (tipo === 'lp' ? s : -s) / a0, a1 = (-2 * c) / a0, a2 = (1 - al) / a0; let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) { const v = x[i], y = b0 * v + b1 * x1 + b0 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = v; y2 = y1; y1 = y; x[i] = y; } return x;
}
function noise(d, lo, hi) {
  const x = buf(d, () => r() * 2 - 1); biquad(biquad(biquad(biquad(x, 'hp', lo), 'hp', lo), 'lp', hi), 'lp', hi);
  let m = 1e-9; for (const v of x) m = Math.max(m, Math.abs(v)); for (let i = 0; i < x.length; i++) x[i] /= m; return x;
}
const drum = (f = 62, d = 0.6, k = 7) => add(buf(d, (t) => Math.sin(TAU * (f * t + (f * 1.8 * (1 - Math.exp(-t * 28))) / 28)) * Math.exp(-t * k)), env(noise(d, 100, 1800), (t) => Math.exp(-t * 45) * 0.35));
const metal = (b, d = 0.7, k = 7) => add(...[1, 1.47, 2.09, 2.56, 3.41, 4.2, 5.43].map((q, i) => { const p = r() * 6; return buf(d, (t) => (Math.sin(TAU * b * q * t + p) * Math.exp(-t * k * (0.6 + q * 0.35))) / (1 + i * 0.35) / 3); }), env(noise(d, 3000, 12000), (t) => Math.exp(-t * 60) * 0.7));
const bell = (fs, d = 0.9, gap = 0.07) => buf(d + gap * fs.length, (t) => fs.reduce((s, f, i) => { const u = t - i * gap; return u < 0 || u > d ? s : s + (Math.sin(TAU * f * u) + 0.35 * Math.sin(2 * TAU * f * u)) * Math.exp(-u * 6) * 0.4; }, 0));
function horn(f, d) { let ph = 0; return buf(d, (t) => { ph += (TAU * f * (1 + 0.004 * Math.sin(TAU * 5.2 * t))) / SR; let s = 0; for (let h = 1; h < 9; h++) s += Math.sin(ph * h) / Math.pow(h, 1.25); return s * Math.min(1, t / 0.06) * Math.min(1, (d - t) / 0.18) * 0.4; }); }
const whoosh = (d, lo, hi) => env(noise(d, lo, hi), (t) => Math.sin((Math.PI * t) / d) ** 2);
const crunch = () => { const n = noise(0.3, 150, 2600); return env(n, () => 1).map((v, i) => { const t = i / SR; return Math.tanh((v * Math.exp(-t * 22) + Math.sin(TAU * 95 * t) * Math.exp(-t * 16)) * 2); }); };

// voz de demônio: serrote grave que desce, com tremor e chiado
function rugido(f, d, k) { let p = 0; const n = noise(d, 200, 2200), x = buf(d, (t) => { p += (f * (1 - 0.45 * (t / d)) * (1 + 0.09 * Math.sin(t * 170))) / SR; return Math.tanh(((p % 1) * 2 - 1) * 1.6) * Math.min(1, t * 60) * Math.exp(-t * k); }); for (let i = 0; i < x.length; i++) x[i] = x[i] * 0.6 + n[i] * Math.exp((-i / SR) * k) * 0.4; return biquad(x, 'lp', 2400); }

let B; // banco de sons: criado uma vez só
function banco() {
  return (B ??= {
    bolha: buf(0.08, (t) => { const f = 340 + 3800 * t; return Math.sin(TAU * f * t) * Math.sin((Math.PI * t) / 0.08) ** 2; }), moeda: [2093, 2349, 2637, 3136, 3520].map((f) => env(add(metal(f / 1.47, 0.35, 13), bell([f, f * 1.5], 0.3, 0.035)), (t) => Math.exp(-t * 9))),
    beijo: buf(0.3, (t) => (t < 0.13 ? Math.sin(TAU * (900 + 5200 * t) * t) * 0.35 * (t / 0.13) ** 2 * (0.6 + 0.4 * Math.sin(t * 520)) : 0) + (t > 0.13 ? Math.sin(TAU * (1500 * (t - 0.13) - 3600 * (t - 0.13) ** 2)) * Math.exp(-(t - 0.13) * 42) : 0)), // o estalo do beijo
    flecha: whoosh(0.13, 1600, 7000), swing: [0, 1, 2, 3].map((i) => whoosh(0.2, 500 + 150 * i, 3200 + 300 * i)), hit: [0, 1, 2, 3, 4, 5].map(crunch),
    block: [0, 1, 2, 3].map((i) => metal(520 + 70 * i, 0.5, 11)), clash: [0, 1, 2, 3].map((i) => metal(880 + 120 * i, 0.9, 5)),
    crit: drum(48, 0.6, 6), sblock: metal(330, 1.2, 4), sdrum: drum(55), charge: whoosh(0.55, 120, 900), knock: drum(150, 0.2, 20),
    sflag: bell([784, 988], 0.6), sitem: bell([1175], 0.6), grab: bell([1318], 0.3), flag: bell([523, 659, 784, 1046], 1), buff: bell([392, 587, 784], 0.7, 0.05), buff2: metal(1250, 0.8, 6),
    d1: drum(38, 1.8, 2.4), d2: env(noise(1.2, 60, 1500), (t) => Math.exp(-t * 5)), d3: metal(210, 1.8, 2.5),
    big: drum(52, 0.8, 5.5), tom: drum(98, 0.35, 11), hat: env(noise(0.06, 5000, 12000), (t) => Math.exp(-t * 70)),
    carga: add(env(noise(0.62, 300, 5200), (t) => (t / 0.62) ** 2.2 * Math.min(1, (0.62 - t) * 30) * 0.5), (() => { let p = 0; return buf(0.62, (t) => { p += (TAU * (90 + 620 * (t / 0.62) ** 2)) / SR; return Math.sin(p) * (t / 0.62) * Math.min(1, (0.62 - t) * 30) * 0.35; }); })()),
    especial: [ // fogo, luz, raízes, lâminas
      env(noise(1.3, 90, 2600), (t) => Math.min(1, t * 40) * Math.exp(-t * 2.8) * (0.7 + 0.3 * Math.sin(t * 61) * Math.sin(t * 23))), add(bell([523, 784, 1046, 1568], 1.3, 0.03), bell([262, 392], 1.3, 0)),
      add(...[0, 0.07, 0.13, 0.21, 0.3].map((q, i) => { const c = crunch(), o = new Float32Array(Math.floor(q * SR) + c.length); o.set(c.map((v) => v * (0.8 - i * 0.1)), Math.floor(q * SR)); return o; }), drum(44, 1, 4)), add(...[0, 0.11, 0.22, 0.33].map((q, i) => { const c = metal(1500 + 260 * i, 0.8, 5), o = new Float32Array(Math.floor(q * SR) + c.length); o.set(c.map((v) => v * 0.8), Math.floor(q * SR)); return o; })),
    ],
    claw: [0, 1, 2].map((i) => env(noise(0.24, 1400 + 300 * i, 7000), (t) => Math.exp(-t * 14) * (0.4 + 0.6 * Math.abs(Math.sin(t * 95))))),
    grito: [0, 1, 2, 3].map((i) => rugido(210 - 30 * i, 0.34, 9)), ronco: rugido(62, 1.3, 2.2), bip: bell([660], 0.35), gongo: metal(150, 2.4, 1.6), zap: env(noise(0.3, 1800, 9000), (t) => Math.exp(-t * 13) * (Math.sin(t * 700) > 0 ? 1 : 0.25)),
  });
}

// Os sons gravados (musica/efeitos) entram no lugar dos sintetizados que têm par, e trazem outros só deles.
const PAR = { golpe: 'hit', escudo: 'block', espadas: 'clash', giro: 'swing', critico: 'crit', bloqueio: 'sblock', carga: 'carga', garra: 'claw', demonio: 'grito', rugido: 'ronco', flecha: 'flecha', raio: 'zap' };
function gravados(ef) {
  if (ef.banco) return ef.banco; const g = {};
  for (const [nome, [ini, dur, ganho]] of Object.entries(ef.trechos)) { const a = ef.zero + Math.round(ini * SR); (g[nome.replace(/\d$/, '')] ??= []).push(ef.c[0].slice(a, a + Math.round(dur * SR)).map((v) => v * ganho)); }
  const novo = { ...banco(), novos: g, especial: g.esp }; for (const [k, v] of Object.entries(PAR)) novo[v] = g[k]; return (ef.banco = novo);
}

// Devolve efeitos e música separados, para poder desligar só a música.
export function compor(roteiro, fps, trilha = null, ef = trilha?.efeitos) {
  const b = ef ? gravados(ef) : banco(), G = b.novos, dur = roteiro.total / fps, N = Math.floor(dur * SR), novo = () => [new Float32Array(N), new Float32Array(N)], fx = novo(), mu = novo(), plano = planejar(roteiro, fps, trilha?.bpm), tom = trilha ? plano.vel : 1; r = rng(roteiro.seed);
  const put = (o, t, s, g = 1, x = 540) => { if (Array.isArray(s)) s = s[Math.floor(r() * s.length)]; const a = Math.max(0, Math.floor(t * SR)), p = (0.5 + (x / 1080 - 0.5) * 0.6) * Math.PI / 2, l = g * Math.cos(p) * 1.41, d = g * Math.sin(p) * 1.41, n = Math.min(s.length, N - a), L = o[0], R = o[1]; for (let i = 0; i < n; i++) { L[a + i] += s[i] * l; R[a + i] += s[i] * d; } };
  const cor = (t) => roteiro.cores?.[t] ?? t, X = (x) => (x === undefined ? 540 : (x * 1080) / (roteiro.larg ?? 1080)); // no quadro deitado, a tela inteira também vai de um ouvido ao outro
  const pick = (k) => b[k][Math.floor(r() * b[k].length)], mortes = [], ondas = [], salas = [], cartas = [], ev = roteiro.eventos; let win = dur;
  const livre = {}, cabe = (k, t, d) => { if (t < (livre[k] ?? -1)) return false; livre[k] = t + d; return true; }; // com 200 na tela, nem todo golpe faz barulho
  for (const e of ev) {
    const t = e.frame / fps, x = X(e.x);
    switch (e.type) {
      case 'toque': if (cabe('t', t, 0.07)) { put(fx, t, pick('hit'), 0.26, x); if (r() < 0.4) put(fx, t, pick('swing'), 0.22, x); } break;
      case 'apara': if (cabe('a' + e.leve, t, 0.09)) put(fx, t, pick('block'), e.leve ? 0.14 : 0.26, x); break;
      case 'flecha': if (cabe('f', t, 0.06)) put(fx, t, b.flecha, 0.2, x); break;
      case 'bola': if (G) { if (cabe('b', t, 0.1)) put(fx, t, G.conjura, 0.6, x); break; } if (cabe('b', t, 0.1)) put(fx, t, b.charge, 0.22, x); break;
      case 'fogo': if (G) { if (cabe('g', t, 0.08)) put(fx, t, G.bola, 0.7, x); break; } if (cabe('g', t, 0.08)) { put(fx, t, b.knock, 0.5, x); put(fx, t, b.d2, 0.16, x); } break;
      case 'baixa': if (cabe('m', t, 0.09)) put(fx, t, pick('hit'), 0.42, x); break;
      case 'heroi': put(fx, t, b.charge, 0.3, x); if (trilha) { const [voz, alt] = [['H1', 1], ['H2', 1], ['H1', 1.13], ['H2', 0.87]][e.lado]; trecho(fx, trilha.vozes, alt, voz, t + 0.12, ['arena', 'duplas', 'torres', 'torneio'].includes(roteiro.modo) ? 0.6 : 0.8); }; break;
      case 'grito': put(fx, t, b.d1, 0.7); if (trilha) trecho(fx, trilha.vozes, 1, roteiro.modo === 'guerra' ? 'G' + (e.lado + 1) : 'G4', t, 1.5); else for (let i = 0; i < 14; i++) put(fx, t + r() * 0.12, pick('grito'), 0.3, 100 + 880 * r()); break;
      case 'marchar': if (trilha) trecho(fx, trilha.vozes, 1, 'G3', t, 1.1); put(fx, t, horn(146.8 * tom, 0.5), 0.5); put(fx, t + 0.42, horn(220 * tom, 1.1), 0.55); break;
      case 'centro': put(fx, t, horn(261.6 * tom, 0.9), 0.4, x); put(fx, t + 0.05, b.d1, 0.7, x); put(fx, t + 0.3, b.d1, 0.6, x); break;
      case 'catapulta': put(fx, t, pick('block'), 0.5, x); put(fx, t, b.knock, 0.8, x); put(fx, t + 0.04, pick('swing'), 0.8, x); if (G) put(fx, t + 0.05, G.bola, 0.7, x); break;
      case 'pedrada': if (G) { put(fx, t, G.cratera, 0.85, x); put(fx, t, b.d2, 0.5, x); } else { put(fx, t, b.d1, 0.9, x); put(fx, t, b.crit, 0.5, x); } break;
      case 'exercito': if (e.para < 0 && !cabe('x', t, 1)) break; put(fx, t, horn(196 * tom, 0.6), 0.26, x); put(fx, t + 0.05, b.d1, 0.35, x); break;
      case 'investida': put(fx, t, horn(220 * tom, 0.75), 0.42, x); put(fx, t + 0.05, b.d1, 0.6, x); break;
      case 'leva': if (cabe('l', t, 0.35)) put(fx, t, b.knock, 0.3, x); break;
      case 'lasca': if (cabe('p', t, 0.09)) put(fx, t, pick('block'), e.leve ? 0.12 : 0.24, x); break;
      case 'racha': put(fx, t, b.crit, 0.6, x); put(fx, t, b.d2, 0.35, x); break;
      case 'desaba': put(fx, t, b.d2, 0.6, x); break;
      case 'torrecai': mortes.push(t); if (G) { put(fx, t, G.cratera, 1.2, x); put(fx, t + 0.12, G.morte, 0.9, x); put(fx, t, b.d1, 1); put(fx, t + 0.1, b.gongo, 0.4); break; } put(fx, t, b.d1, 1.3); put(fx, t, b.d2, 0.7, x); put(fx, t, b.crit, 0.6, x); put(fx, t, b.gongo, 0.5); break;
      case 'choque': if (G) { put(fx, t, G.choque, 1); put(fx, t, b.d1, 0.7); campo(t); break; } put(fx, t, b.d1, 1.1); for (let i = 0; i < 6; i++) put(fx, t + i * 0.05, pick('clash'), 0.4, 200 + 130 * i); break;
      case 'marco': mortes.push(t); put(fx, t, b.gongo, 0.55); break;
      case 'swing': put(fx, t, pick('swing'), e.big ? 0.5 : 0.3, x); break;
      case 'hit': put(fx, t, pick('hit'), e.crit ? 0.95 : 0.65, x); if (e.crit) put(fx, t, b.crit, 0.7, x); break;
      case 'dhit': put(fx, t, pick('hit'), e.crit ? 0.55 : 0.32, x); break;
      case 'dkill': if (G) { const g = cabe('k', t, 0.04) ? 1 : 0.4; put(fx, t, b.hit, 0.55 * g, x); put(fx, t, b.grito, 0.8 * g, x); if (e.tipo === 'fera') { put(fx, t, b.ronco, 0.9, x); put(fx, t, G.morte, 0.6, x); } break; } { const g = cabe('k', t, 0.04) ? 1 : 0.4; put(fx, t, pick('hit'), 0.55 * g, x); put(fx, t, pick('grito'), 0.42 * g, x); } // vários de uma vez não estouram o som
        if (e.tipo === 'fera') { put(fx, t, b.ronco, 0.8, x); put(fx, t, b.d1, 0.8); } break;
      case 'claw': put(fx, t, pick('claw'), e.forte ? 0.8 : 0.45, x); if (e.forte) put(fx, t, b.crit, 0.8, x); break;
      case 'roar': put(fx, t, b.ronco, 1, x); break;
      case 'bote': if (cabe('b', t, 0.12)) { put(fx, t, pick('swing'), 0.4, x); if (e.tipo !== 'espectro') put(fx, t, b.ronco, 0.4, x); } break;
      case 'pisa': if (cabe('t', t, 0.08)) put(fx, t, b.d2, e.forte ? 0.4 : 0.22, x); break;
      case 'raio': put(fx, t, b.zap, 0.4, x); break;
      case 'portal': put(fx, t, b.knock, 0.3, x); break;
      case 'explode': if (G) { put(fx, t, G.bola, 0.9, x); put(fx, t, b.crit, 0.4, x); break; } put(fx, t, b.crit, 0.6, x); put(fx, t, b.d2, 0.28, x); break;
      case 'sala': salas.push(t); if (e.n > 1) put(fx, t, b.gongo, 0.7); if (e.chefe) put(fx, t, b.ronco, 1.1); break;
      case 'limpa': put(fx, t, b.flag, 0.6); break;
      case 'cartas': cartas.push(t); for (let i = 0; i < 3; i++) put(fx, t + 0.12 + i * 0.1, b.grab, 0.3, 300 + 240 * i); break;
      case 'escolha': put(fx, t, b.buff, 0.7, x); put(fx, t, b.buff2, 0.35, x); break;
      case 'cheio': put(fx, t, b.buff, 0.45, x); break;
      case 'especial': put(fx, t, b.carga, 1.05, x); if (trilha) trecho(fx, trilha.vozes, [1, 1.08, 1.18, 0.9, 0.68][cor(e.team)], cor(e.team) % 2 ? 'H2' : 'H1', t + 0.1, 0.8); break;
      case 'solta': if (cor(e.team) > 3) { put(fx, t, b.especial[3], 0.8, x); put(fx, t, b.d1, 1.1, x); put(fx, t, b.ronco, 0.9, x); break; } if (G) { put(fx, t, b.especial[cor(e.team)], 1.15, x); put(fx, t, b.d1, 0.8, x); break; } put(fx, t, b.d1, 1.05, x); put(fx, t, b.d2, 0.5, x); put(fx, t, b.especial[cor(e.team)], 0.8, x); break;
      case 'faltam': if (e.n > 5) put(fx, t, b.gongo, 0.5); else put(fx, t, b.bip, 0.9); break;
      case 'fala': put(fx, t, b.bolha, 0.16, x); break;
      case 'onda': ondas.push(t); put(fx, t, b.gongo, 0.9); put(fx, t + 0.15, b.ronco, 0.8); put(fx, t, b.d1, 0.8); break;
      case 'ondafim': put(fx, t, b.buff, 0.6); if (G) put(fx, t, G.torcida[0], 0.6); break;
      case 'esquiva': put(fx, t, pick('swing'), 0.6, x); put(fx, t + 0.05, b.charge, 0.3, x); break;
      case 'contra': put(fx, t, b.sblock, 0.8, x); put(fx, t, pick('clash'), 0.6, x); break;
      case 'salta': put(fx, t, b.charge, 0.4, x); break;
      case 'esmaga': put(fx, t, b.d1, e.forte ? 1.2 : 0.7, x); put(fx, t, b.crit, e.forte ? 0.9 : 0.5, x); break;
      case 'enfurece': put(fx, t, b.ronco, 0.8, x); break;
      case 'final': mortes.push(t); put(fx, t, b.carga, 0.7, x); if (G) put(fx, t + 0.5, G.torcida[0], 0.45); break;
      case 'risco': put(fx, t, pick('swing'), 1, x); put(fx, t, b.crit, 0.9, x); break;
      case 'disputa': case 'passa': put(fx, t, b.bip, 0.8); if (G && e.type === 'passa') put(fx, t, G.torcida[0], 0.5); break;
      case 'pula': put(fx, t, pick('swing'), 0.7, x); put(fx, t, b.charge, 0.4, x); break;
      case 'pousa': put(fx, t, b.d1, 1.2, x); put(fx, t, b.d2, 0.6, x); put(fx, t, b.gongo, e.duelo ? 0.8 : 0.5, x); break;
      case 'heroicaiu': if (G) { mortes.push(t); put(fx, t, G.morte, 1.1, x); put(fx, t, b.d1, 0.8); put(fx, t, b.gongo, 0.4); break; } mortes.push(t); put(fx, t, b.d1, 1.2); put(fx, t, b.d2, 0.5); put(fx, t, b.gongo, 0.5); break;
      case 'moedas': if (G) { put(fx, t + 0.6, G.moedas[1], 1, 420); put(fx, t + 1.9, G.moedas[0], 0.9, 680); for (let i = 0; i < 45; i++) put(fx, t + 0.6 + 2.9 * (i / 45) + r() * 0.06, b.moeda[Math.floor(r() * 5)], 0.05 + 0.08 * r(), 140 + 800 * r()); break; } for (let i = 0; i < 90; i++) { const q = t + 0.6 + 2.9 * (i / 90) + r() * 0.06; put(fx, q, b.moeda[Math.floor(r() * 5)], (0.1 + 0.16 * r()) * (i > 70 ? (90 - i) / 20 : 1), 140 + 800 * r()); } break;
      case 'bau': put(fx, t + 0.28, b.knock, 0.9, x); put(fx, t + 0.28, b.tom, 0.5, x); for (let i = 0; i < 12; i++) put(fx, t + 0.5 + i * 0.03, b.moeda[i % 5], 0.22, x); break;
      case 'princesa': put(fx, t, bell([587, 740, 880, 1175, 1480, 1760], 0.9, 0.075), 0.32, x); break;
      case 'beijo': if (G) { put(fx, t, b.beijo, 1.5, x); put(fx, t + 0.16, bell([1175, 1480, 1760, 2349], 1.1, 0.09), 0.4, x); if (cabe('v', t, 2)) put(fx, t + 0.25, G.torcida[0], 1); break; } put(fx, t, b.beijo, 1.5, x); put(fx, t + 0.16, bell([1175, 1480, 1760, 2349], 1.1, 0.09), 0.4, x); if (trilha && cabe('v', t, 2)) trecho(fx, trilha.vozes, 1, 'G4', t + 0.35, 1); break; // e a plateia comemora
      case 'block': put(fx, t, pick('block'), 0.5, x); break;
      case 'clash': put(fx, t, pick('clash'), 0.5, x); break;
      case 'superblock': put(fx, t, b.sblock, 0.7, x); put(fx, t, b.sdrum, 0.6, x); break;
      case 'charge': put(fx, t, b.charge, 0.35, x); break;
      case 'knock': put(fx, t, b.knock, 0.35, x); break;
      case 'spawn': put(fx, t, e.kind === 'flag' ? b.sflag : b.sitem, 0.35, x); break;
      case 'grab': put(fx, t, b.grab, 0.3, x); break;
      case 'flag': put(fx, t, b.flag, 0.75, x); break;
      case 'buff': put(fx, t, b.buff, 0.6, x); put(fx, t, b.buff2, 0.3, x); break;
      case 'death': if (G) { mortes.push(t); put(fx, t, G.morte, 1.2, x); put(fx, t, b.d1, 0.9); put(fx, t, b.d3, 0.25); break; } mortes.push(t); put(fx, t, b.d1, 1.3); put(fx, t, b.d2, 0.6); put(fx, t, b.d3, 0.4); break;
      // magos
      case 'esfera': if (G) { if (cabe('e', t, 0.05)) put(fx, t, G.conjura, 0.8, x); break; } if (cabe('e', t, 0.05)) put(fx, t, b.charge, 0.34, x); break;
      case 'estouro': if (G) { if (cabe('o', t, 0.07)) put(fx, t, G.estouro, 0.8, x); break; } if (cabe('o', t, 0.07)) { put(fx, t, b.knock, 0.62, x); put(fx, t, b.d2, 0.22, x); } break;
      case 'relampago': if (G) { put(fx, t, b.zap, 0.9, x); put(fx, t + 0.05, b.zap, 0.35, X(e.x1)); break; } put(fx, t, b.zap, 0.75, x); put(fx, t + 0.05, b.zap, 0.5, X(e.x1)); put(fx, t + 0.02, b.d2, 0.3, x); break;
      case 'choquemagia': if (G) { put(fx, t, G.colide, 1, x); put(fx, t, b.zap, 0.4, x); break; } put(fx, t, b.crit, 0.7, x); put(fx, t, b.zap, 0.6, x); put(fx, t, b.d2, 0.4, x); break;
      case 'chama': if (G) { put(fx, t + 0.02, G.queda, 0.8, x); break; } put(fx, t + 0.1, env(noise(0.95, 200, 2400), (q) => (q / 0.95) ** 2 * (0.8 + 0.2 * Math.sin(q * 70))), 0.4, x); break;
      case 'impacto': if (G) { put(fx, t, G.cratera, 1, x); put(fx, t, b.d1, 0.5, x); break; } put(fx, t, b.d1, 0.9, x); put(fx, t, b.d2, 0.4, x); put(fx, t, b.crit, 0.45, x); break;
      case 'teleporte': if (G) { put(fx, t - 0.1, G.salto, 0.8, x); break; } put(fx, t, bell([880, 1318, 1760, 2637], 0.5, 0.03), 0.4, x); break;
      case 'atinge': if (G) { put(fx, t, b.hit, 0.7, x); put(fx, t, b.zap, 0.45, x); break; } put(fx, t, pick('hit'), 0.8, x); put(fx, t, b.crit, 0.45, x); break;
      case 'duelo': if (G) { put(fx, t, b.gongo, 0.45); put(fx, t, b.zap, 0.6, x); put(fx, t, G.feixe[0], 1.15); put(fx, t + e.dura - 0.6, b.carga, 0.8, x); break; } put(fx, t, b.gongo, 0.6); put(fx, t, b.carga, 0.8, x); for (let q = 0; q < e.dura; q += 0.09) put(fx, t + q, b.zap, 0.26 + 0.3 * (q / e.dura), 300 + 480 * r()); break;
      case 'duelofim': if (G) { put(fx, t, G.fimduelo, 1.1, x); put(fx, t, b.especial[e.team], 0.5, x); put(fx, t, b.d1, 0.6); break; } put(fx, t, b.d1, 1.3); put(fx, t, b.d2, 0.6); put(fx, t, b.especial[e.team], 0.8, x); break;
      case 'faltamchao': put(fx, t, b.gongo, 0.5); break;
      case 'vinganca': put(fx, t + 0.35, b.ronco, 0.5, x); put(fx, t + 0.35, b.buff, 0.5, x); break;
      // torneio
      case 'confronto': put(fx, t, b.charge, 0.35, 200); put(fx, t, b.charge, 0.35, 880); put(fx, t + 0.3, pick('clash'), 0.55); put(fx, t + 0.3, b.d1, 0.5); break;
      case 'lutem': put(fx, t, b.gongo, e.final ? 0.8 : 0.45); if (e.final) put(fx, t, b.d1, 0.9); break;
      case 'derruba': mortes.push(t); put(fx, t, b.d1, 0.9); put(fx, t, b.crit, 0.5, x); if (G) { put(fx, t, G.morte, 0.6, x); put(fx, t + 0.15, G.torcida[0], 0.45); } else put(fx, t, b.d2, 0.4, x); break;
      case 'classifica': for (let i = 0; i < 4; i++) put(fx, t + 0.15 + i * 0.32, b.knock, 0.6, i % 2 ? 760 : 320); put(fx, t + 1.55, b.flag, 0.8); put(fx, t + 1.55, b.d1, 0.7); if (G) put(fx, t + 1.6, G.torcida[0], 0.55); break;
      case 'ameaca': put(fx, t, b.d1, 1); put(fx, t + 0.1, b.ronco, 1.1); put(fx, t + 0.35, b.gongo, 0.5); break;
      case 'salvou': put(fx, t, b.sblock, 0.8, x); put(fx, t, pick('hit'), 0.9, x); put(fx, t, b.sdrum, 0.7, x); if (G) put(fx, t + 0.12, G.torcida[1], 0.75); break;
      case 'sangue': for (let i = 0; i < 6; i++) { put(fx, t + 0.15 + i * 0.8, b.sdrum, 1.05 - i * 0.08); put(fx, t + 0.38 + i * 0.8, b.sdrum, 0.7 - i * 0.05); } put(fx, t, b.buff, 0.4, x); break; // o coração
      case 'trava': put(fx, t, pick('clash'), 0.8, x); for (let q = 0.1; q < e.dura; q += 0.13) put(fx, t + q, pick(r() < 0.5 ? 'block' : 'clash'), 0.12 + 0.2 * (q / e.dura), x + 60 * (r() - 0.5)); put(fx, t + e.dura - 0.6, b.carga, 0.9, x); if (G) put(fx, t + 0.2, G.torcida[0], 0.4); break;
      case 'travafim': put(fx, t, b.crit, 1, x); put(fx, t, b.d1, 0.9); put(fx, t, pick('clash'), 0.8, x); if (G) put(fx, t + 0.1, G.torcida[1], 0.5); break;
      case 'tudo': put(fx, t, b.d1, 0.9); put(fx, t + 0.25, b.d1, 1); put(fx, t, horn(146.8 * tom, 0.9), 0.45); break;
      case 'tomba': put(fx, t, b.d1, 1.2, x); put(fx, t + 0.35, b.ronco, 0.8, x); if (G) put(fx, t + 0.3, G.torcida[1], 0.9); break;
      case 'reforco': put(fx, t, horn(196 * tom, 0.5), 0.5); put(fx, t + 0.4, horn(293.7 * tom, 1.1), 0.55); put(fx, t, b.d1, 0.7); if (G) put(fx, t + 0.2, G.torcida[1], 0.8); break;
      case 'negro': put(fx, t, b.gongo, 0.8); put(fx, t, b.charge, 0.5, x); break;
      case 'negrocai': put(fx, t, b.d1, 1.3); put(fx, t, b.d2, 0.7, x); put(fx, t + 0.25, b.ronco, 1.1, x); if (G) put(fx, t, G.cratera, 1.1, x); break;
      case 'win': win = t; if (G) put(fx, t + 0.15, G.torcida[1], 0.8); if (roteiro.modo !== 'arena' && roteiro.modo !== 'duplas' && !trilha) put(fx, t, b.gongo, 0.9); break;
    }
  }
  function campo(t) { // o barulho da batalha ao fundo, do choque das tropas até a vitória
    const fim = ev.find((e) => e.type === 'win'), ate = fim ? fim.frame / fps : dur, s = G.campo[0], a = Math.floor(t * SR), z = Math.min(N, Math.floor((ate + 0.5) * SR));
    for (let i = a, j = 0; i < z; i++, j++) { const g = Math.min(1, j / (0.4 * SR), (z - i) / (0.6 * SR)); fx[0][i] += s[j % s.length] * g; fx[1][i] += s[(j + (s.length >> 1)) % s.length] * g; }
  }
  if (trilha) { orquestra(mu, trilha, plano); for (const c of cartas) abafar(mu, c, Math.min(win, c + 3)); const tabela = ev.find((e) => e.type === 'classifica'), chega = ev.find((e) => e.type === 'negrocai'); if (tabela && chega) abafar(mu, tabela.frame / fps, chega.frame / fps); } else tambores();
  return { fx, mu };

  function tambores() { // reserva, se o arquivo da orquestra não carregar: tambores de guerra que aceleram a cada morte
    const avanco = (ev.find((e) => e.type === 'marchar')?.frame ?? 0) / fps;
      const pat = [1, 0, 0, 0.5, 0, 0, 0.8, 0, 1, 0, 0.5, 0, 0.8, 0, 0.6, 0.6], full = [1, 0.3, 0.5, 0.6, 0.4, 0.3, 0.9, 0.4, 1, 0.4, 0.6, 0.4, 0.9, 0.5, 0.8, 0.8];
    for (let t = 0, i = 0; t < win - 0.05; i++) {
      const escolhendo = cartas.some((c) => t > c && t < c + 3), sala = salas.filter((d) => d <= t).length - 1;
      const lv = roteiro.modo === 'masmorra' ? (escolhendo ? 0 : Math.min(3, sala)) : roteiro.modo === 'guerra' ? (t < avanco ? 0 : Math.min(3, 1 + (mortes.filter((d) => d <= t).length >> 1))) : roteiro.modo === 'demonios' ? Math.min(3, ondas.filter((d) => d <= t).length) : roteiro.modo === 'magos' ? Math.min(3, Math.floor(t / 10)) : mortes.filter((d) => d <= t).length, st = 60 / (118 + 12 * lv) / 4, j = i % 16, v = (lv ? full : pat)[j];
      if (pat[j] > 0.7) put(mu, t, b.big, 0.6 * pat[j]); else if (v) put(mu, t, b.tom, 0.33 * v, 300 + 480 * (i % 2));
      if (lv >= 2) put(mu, t, b.hat, 0.12);
      if (i % 64 === 0) put(mu, t, horn([73.4, 73.4, 87.3, 65.4][(i / 64) % 4], Math.min(st * 60, Math.max(0.4, win - t))), 0.34);
      if (i % 128 === 112) { put(mu, t, horn(146.8, st * 7), 0.22); put(mu, t + st * 8, horn(174.6, st * 7), 0.22); }
      t += st;
    }
    for (const [d, f, l] of [[0, 293.7, 0.22], [0.24, 293.7, 0.22], [0.48, 293.7, 0.22], [0.72, 440, 1.7]]) {
      for (const [m, g] of [[1, 0.4], [0.5, 0.4], [l > 1 ? 1.26 : 1, 0.18]]) put(mu, win + 0.55 + d, horn(f * m, l), g);
      put(mu, win + 0.55 + d, b.big, 0.7);
    }
  }
}

// ---- orquestra: trechos gravados (musica/), montados do tamanho exato da luta ----
export const MUSICAS = { sangue: 'Sangue e Aço', cavalgada: 'Cavalgada', requiem: 'Réquiem', esperanca: 'Última Esperança', norte: 'Filhos do Norte', areias: 'Areias de Fogo' };
const guardadas = new Map(); // só os gritos, os efeitos e a última música ficam na memória
const baixar = (nome) => { let q = guardadas.get(nome); if (!q) { guardadas.set(nome, (q = (async () => {
  const [mapa, mp3] = await Promise.all(['json', 'mp3'].map(async (x) => { const q = await fetch(`musica/${nome}.${x}`); if (!q.ok) throw new Error('música: ' + q.status); return x === 'json' ? q.json() : q.arrayBuffer(); }));
  const a = await new OfflineAudioContext(2, 1, SR).decodeAudioData(mp3), c = [a.getChannelData(0), a.getChannelData(a.numberOfChannels - 1)]; let zero = 0; while (Math.abs(c[0][zero]) < 0.4 && zero < SR) zero++; // o estalo do começo marca o ponto zero
  if (zero >= SR) throw new Error('música sem marca'); return { ...mapa, nome, c, zero };
})())); q.catch(() => guardadas.delete(nome)); } return q; };
export async function carregarTrilha(nome = 'sangue') {
  if (!MUSICAS[nome]) nome = 'sangue'; for (const k of guardadas.keys()) if (k !== nome && k !== 'gritos' && k !== 'efeitos') guardadas.delete(k);
  try { const [m, vozes, efeitos] = await Promise.all([baixar(nome), baixar('gritos'), baixar('efeitos').catch((e) => { console.warn(e); return null; })]); return { ...m, vozes, efeitos }; } catch (e) { console.warn(e); return null; }
}

const VALE = { torneio: ['hit', 'block', 'clash', 'superblock'], arena: ['hit', 'block', 'clash', 'superblock'], demonios: ['dhit', 'dkill'], masmorra: ['dhit', 'dkill'], guerra: ['choque'], duplas: ['hit', 'block', 'clash', 'superblock'], magos: ['estouro', 'atinge', 'choquemagia', 'impacto'], torres: ['choque'], campo: ['choque'], pontes: ['choque'] };
// A música explode no primeiro choque e o golpe final cai na vitória: conta quantos compassos cabem e ajusta a velocidade um tiquinho.
export function planejar(roteiro, fps, bpm = 140) {
  const seg = (k) => k.frame / fps, win = seg(roteiro.eventos.find((e) => e.type === 'win') ?? { frame: roteiro.total }), choque = roteiro.eventos.find((e) => VALE[roteiro.modo].includes(e.type) && seg(e) > 1.6), bar = 240 / bpm;
  let entra = Math.min(choque ? seg(choque) : 3, 8.5, win - bar * 4), n = Math.max(4, Math.round((win - entra) / bar)); const vel = Math.max(0.95, Math.min(1.05, (n * bar) / (win - entra))); entra = win - (n * bar) / vel;
  const q = n >> 2, L = { 1: 'X', 2: 'C1 X', 3: 'B1 C1 X', 4: 'B1 B2 C1 X', 5: 'A2 B1 B2 C1 X', 6: 'A1 B1 B2 C1 C2 X', 7: 'A1 A2 B1 B2 C1 C2 X', 8: 'A1 A2 B1 B2 K C1 C2 X', 9: 'A1 A2 B1 A2 B2 K C1 C2 X', 10: 'A1 A2 B1 A2 B1 B2 K C1 C2 X' };
  const meio = L[q] ?? 'A1 A2 B1 ' + 'A1 A2 B1 '.repeat(Math.floor((q - 10) / 3)) + ['', 'A2 ', 'A1 A2 '][(q - 10) % 3] + 'A2 B1 B2 K C1 C2 X';
  return { win, entra, vel, compasso: bar / vel, resto: n % 4, trechos: meio.split(' ') };
}
function trecho(o, T, vel, nome, t, g = 1, de = 0, liga = 0.004) { // toca o trecho com o tempo 'de' (segundos da gravação) caindo em t
  const [ini, dur] = T.trechos[nome], fim = T.zero + Math.floor((ini + dur) * SR) - 3, x0 = T.zero + (ini + T.antes + de) * SR, a = Math.max(0, Math.ceil((de ? t - 0.02 : t - T.antes / vel) * SR)), N = o[0].length;
  for (let k = 0; k < 2; k++) { const s = T.c[k], d = o[k]; for (let i = a; i < N; i++) { const q = x0 + (i - t * SR) * vel, j = Math.floor(q); if (j >= fim) break; if (j < 1) continue; const f = q - j, y0 = s[j - 1], y1 = s[j], y2 = s[j + 1], y3 = s[j + 2], e = Math.min(1, (i - a) / (liga * SR)); d[i] += g * e * (y1 + 0.5 * f * (y2 - y0 + f * (2 * y0 - 5 * y1 + 4 * y2 - y3 + f * (3 * (y1 - y2) + y3 - y0)))); } }
}
function orquestra(o, T, p) {
  const poe = (...a) => trecho(o, T, p.vel, ...a);
  const c = p.compasso, C = (240 / T.bpm); poe('E', 0.03, 0.55); poe('I', 0, 1, Math.max(0.001, 5 * C - p.entra * p.vel), 0.4); poe('E', p.entra, 0.8);
  let t = p.entra; if (p.resto) { poe('P', t, 1, (4 - p.resto) * C); t += p.resto * c; }
  for (const n of p.trechos) { poe(n, t); t += 4 * c; }
  for (const d of o) for (let i = Math.floor((p.win - 0.27) * SR), f = Math.floor(p.win * SR); i < f; i++) d[i] *= 1 - 0.9 * Math.min(1, (i / SR - p.win + 0.27) / 0.07); // o vácuo antes do golpe final
  poe('V', p.win);
}
export function amostra(T) { // a música sozinha, para a pessoa ouvir antes de escolher: entrada, tema, refrão e final
  const c = 240 / T.bpm, L = 'P A1 A2 B1 K C1 C2 X V'.split(' '), N = Math.ceil((0.3 + L.length * 4 * c) * SR), o = [new Float32Array(N), new Float32Array(N)]; L.forEach((n, i) => trecho(o, T, 1, n, 0.25 + i * 4 * c));
  for (const d of o) for (let i = 0; i < N; i++) d[i] = 0.8 * Math.tanh(d[i]) * Math.min(1, (N - i) / (0.4 * SR)); return o;
}
function abafar(o, de, ate) { // enquanto escolhem cartas, a música parece vir de outra sala
  const a = Math.floor((de - 0.1) * SR), b = Math.min(o[0].length, Math.floor((ate + 0.25) * SR)); for (const x of o) { let y1 = 0, y2 = 0; for (let i = Math.max(0, a); i < b; i++) { const t = i / SR, m = Math.max(0, Math.min(1, (t - de + 0.1) / 0.25, (ate + 0.25 - t) / 0.3)); y1 += 0.055 * (x[i] - y1); y2 += 0.055 * (y1 - y2); x[i] = x[i] * (1 - m) + y2 * 0.85 * m; } }
}
// Série de rounds: o cartão de cada round (escudos que se chocam, gongo) e depois a luta, num som só, do tamanho do vídeo.
export async function comporSerie(luta, fps, musica, trilhaDe, saida, aviso = () => {}) { // saida: os dois canais já do tamanho certo
  const N = saida[0].length; for (const s of saida) s.fill(0);
  for (const [i, R] of luta.rounds.entries()) {
    if ((await aviso(i)) === false) return false; const T = await trilhaDe(i), cauda = R.serie.final ? 0 : 1.7, som = mixar(compor({ ...R.roteiro, total: R.roteiro.total + cauda * fps }, fps, T), musica), a = Math.round(((R.ini + R.card) / fps) * SR), fim = (R.roteiro.total / fps - 0.5) * SR; // a música da vitória ainda soa enquanto o cartão seguinte entra
    vinheta(saida, Math.round((R.ini / fps) * SR), R.card / fps, R.serie, T?.efeitos); for (let c = 0; c < 2; c++) for (let k = 0, n = Math.min(som[c].length, N - a); k < n; k++) { const v = saida[c][a + k] + som[c][k] * (cauda && k > fim ? Math.max(0, 1 - (k - fim) / ((cauda + 0.5) * SR)) ** 2 : 1); saida[c][a + k] = v > 0.89 || v < -0.89 ? Math.sign(v) * (0.89 + 0.08 * Math.tanh((Math.abs(v) - 0.89) * 8)) : v; }
  }
  for (const s of saida) for (let k = 0; k < N; k++) s[k] *= 0.66; // o YouTube toca tudo perto de -14 LUFS: já sai nesse volume, sem picos estourados
  return true;
}
function vinheta(o, a, dura, S, ef) {
  const b = ef ? gravados(ef) : banco(), G = b.novos, N = o[0].length, um = (s) => (Array.isArray(s) ? s[S.vez % s.length] : s), put = (t, s, g) => { s = um(s); const i0 = a + Math.floor(t * SR); for (let i = 0, n = Math.min(s.length, N - i0); i < n; i++) { o[0][i0 + i] += s[i] * g; o[1][i0 + i] += s[i] * g; } };
  put(0, b.charge, 0.4); put(0.36, b.clash, 0.55); put(0.36, b.d1, 0.55); put(0.5, b.gongo, 0.5); if (S.decide && G) put(0.9, G.torcida[0], 0.45); if (S.decide || S.quase >= 0 || S.vez === 0) put(dura - 0.62, b.carga, 0.45);
}
export function mixar({ fx, mu }, musica) { // com a orquestra tocando, os golpes ficam um degrau abaixo dela
  const N = fx[0].length, f = Math.floor(0.35 * SR); let m = 1e-9;
  const out = [0, 1].map((c) => { const o = new Float32Array(N), a = fx[c], b = mu[c], g = musica ? 1 : 0, h = musica ? 0.46 : 0.8; for (let i = 0; i < N; i++) { let v = Math.tanh((a[i] * h + b[i] * g) * 0.95); if (N - i < f) v *= (N - i) / f; o[i] = v; if (Math.abs(v) > m) m = Math.abs(v); } return o; });
  for (const o of out) for (let i = 0; i < N; i++) o[i] *= 0.89 / m; return out;
}
