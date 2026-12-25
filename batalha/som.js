// Trilha e efeitos sonoros, sintetizados a partir dos eventos da luta. Nada de arquivo de áudio.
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
    flecha: whoosh(0.13, 1600, 7000), swing: [0, 1, 2, 3].map((i) => whoosh(0.2, 500 + 150 * i, 3200 + 300 * i)), hit: [0, 1, 2, 3, 4, 5].map(crunch),
    block: [0, 1, 2, 3].map((i) => metal(520 + 70 * i, 0.5, 11)), clash: [0, 1, 2, 3].map((i) => metal(880 + 120 * i, 0.9, 5)),
    crit: drum(48, 0.6, 6), sblock: metal(330, 1.2, 4), sdrum: drum(55), charge: whoosh(0.55, 120, 900), knock: drum(150, 0.2, 20),
    sflag: bell([784, 988], 0.6), sitem: bell([1175], 0.6), grab: bell([1318], 0.3), flag: bell([523, 659, 784, 1046], 1), buff: bell([392, 587, 784], 0.7, 0.05), buff2: metal(1250, 0.8, 6),
    d1: drum(38, 1.8, 2.4), d2: env(noise(1.2, 60, 1500), (t) => Math.exp(-t * 5)), d3: metal(210, 1.8, 2.5),
    big: drum(52, 0.8, 5.5), tom: drum(98, 0.35, 11), hat: env(noise(0.06, 5000, 12000), (t) => Math.exp(-t * 70)),
    claw: [0, 1, 2].map((i) => env(noise(0.24, 1400 + 300 * i, 7000), (t) => Math.exp(-t * 14) * (0.4 + 0.6 * Math.abs(Math.sin(t * 95))))),
    grito: [0, 1, 2, 3].map((i) => rugido(210 - 30 * i, 0.34, 9)), ronco: rugido(62, 1.3, 2.2), bip: bell([660], 0.35), gongo: metal(150, 2.4, 1.6), zap: env(noise(0.3, 1800, 9000), (t) => Math.exp(-t * 13) * (Math.sin(t * 700) > 0 ? 1 : 0.25)),
  });
}

// Devolve efeitos e música separados, para poder desligar só a música.
export function compor(roteiro, fps) {
  const b = banco(), dur = roteiro.total / fps, N = Math.floor(dur * SR), novo = () => [new Float32Array(N), new Float32Array(N)], fx = novo(), mu = novo(); r = rng(roteiro.seed);
  const put = (o, t, s, g = 1, x = 540) => { const a = Math.floor(t * SR), p = (0.5 + (x / 1080 - 0.5) * 0.6) * Math.PI / 2, l = g * Math.cos(p) * 1.41, d = g * Math.sin(p) * 1.41, n = Math.min(s.length, N - a), L = o[0], R = o[1]; for (let i = 0; i < n; i++) { L[a + i] += s[i] * l; R[a + i] += s[i] * d; } };
  const pick = (k) => b[k][Math.floor(r() * b[k].length)], mortes = [], salas = [], cartas = [], ev = roteiro.eventos; let win = dur;
  const livre = {}, cabe = (k, t, d) => { if (t < (livre[k] ?? -1)) return false; livre[k] = t + d; return true; }; // com 200 na tela, nem todo golpe faz barulho
  for (const e of ev) {
    const t = e.frame / fps, x = e.x ?? 540;
    switch (e.type) {
      case 'toque': if (cabe('t', t, 0.07)) { put(fx, t, pick('hit'), 0.26, x); if (r() < 0.4) put(fx, t, pick('swing'), 0.22, x); } break;
      case 'apara': if (cabe('a' + e.leve, t, 0.09)) put(fx, t, pick('block'), e.leve ? 0.14 : 0.26, x); break;
      case 'flecha': if (cabe('f', t, 0.06)) put(fx, t, b.flecha, 0.2, x); break;
      case 'bola': if (cabe('b', t, 0.1)) put(fx, t, b.charge, 0.22, x); break;
      case 'fogo': if (cabe('g', t, 0.08)) { put(fx, t, b.knock, 0.5, x); put(fx, t, b.d2, 0.16, x); } break;
      case 'baixa': if (cabe('m', t, 0.09)) put(fx, t, pick('hit'), 0.42, x); break;
      case 'marchar': put(fx, t, horn(146.8, 0.5), 0.5); put(fx, t + 0.42, horn(220, 1.1), 0.55); break;
      case 'choque': put(fx, t, b.d1, 1.1); for (let i = 0; i < 6; i++) put(fx, t + i * 0.05, pick('clash'), 0.4, 200 + 130 * i); break;
      case 'marco': mortes.push(t); put(fx, t, b.gongo, 0.55); break;
      case 'swing': put(fx, t, pick('swing'), e.big ? 0.5 : 0.3, x); break;
      case 'hit': put(fx, t, pick('hit'), e.crit ? 0.95 : 0.65, x); if (e.crit) put(fx, t, b.crit, 0.7, x); break;
      case 'dhit': put(fx, t, pick('hit'), e.crit ? 0.55 : 0.32, x); break;
      case 'dkill': put(fx, t, pick('hit'), 0.55, x); put(fx, t, pick('grito'), 0.42, x); if (e.tipo === 'fera') { put(fx, t, b.ronco, 0.8, x); put(fx, t, b.d1, 0.8); } break;
      case 'claw': put(fx, t, pick('claw'), e.forte ? 0.8 : 0.45, x); if (e.forte) put(fx, t, b.crit, 0.8, x); break;
      case 'roar': put(fx, t, b.ronco, 1, x); break;
      case 'raio': put(fx, t, b.zap, 0.4, x); break;
      case 'portal': put(fx, t, b.knock, 0.3, x); break;
      case 'explode': put(fx, t, b.crit, 0.6, x); put(fx, t, b.d2, 0.28, x); break;
      case 'sala': salas.push(t); if (e.n > 1) put(fx, t, b.gongo, 0.7); if (e.chefe) put(fx, t, b.ronco, 1.1); break;
      case 'limpa': put(fx, t, b.flag, 0.6); break;
      case 'cartas': cartas.push(t); for (let i = 0; i < 3; i++) put(fx, t + 0.12 + i * 0.1, b.grab, 0.3, 300 + 240 * i); break;
      case 'escolha': put(fx, t, b.buff, 0.7, x); put(fx, t, b.buff2, 0.35, x); break;
      case 'tick': put(fx, t, b.bip, 0.8); break;
      case 'block': put(fx, t, pick('block'), 0.5, x); break;
      case 'clash': put(fx, t, pick('clash'), 0.5, x); break;
      case 'superblock': put(fx, t, b.sblock, 0.7, x); put(fx, t, b.sdrum, 0.6, x); break;
      case 'charge': put(fx, t, b.charge, 0.35, x); break;
      case 'knock': put(fx, t, b.knock, 0.35, x); break;
      case 'spawn': put(fx, t, e.kind === 'flag' ? b.sflag : b.sitem, 0.35, x); break;
      case 'grab': put(fx, t, b.grab, 0.3, x); break;
      case 'flag': put(fx, t, b.flag, 0.75, x); break;
      case 'buff': put(fx, t, b.buff, 0.6, x); put(fx, t, b.buff2, 0.3, x); break;
      case 'death': mortes.push(t); put(fx, t, b.d1, 1.3); put(fx, t, b.d2, 0.6); put(fx, t, b.d3, 0.4); break;
      case 'win': win = t; if (roteiro.modo !== 'arena') put(fx, t, b.gongo, 0.9); break;
    }
  }
  // tambores de guerra que aceleram a cada morte
  const pat = [1, 0, 0, 0.5, 0, 0, 0.8, 0, 1, 0, 0.5, 0, 0.8, 0, 0.6, 0.6], full = [1, 0.3, 0.5, 0.6, 0.4, 0.3, 0.9, 0.4, 1, 0.4, 0.6, 0.4, 0.9, 0.5, 0.8, 0.8];
  for (let t = 0, i = 0; t < win - 0.05; i++) {
    const escolhendo = cartas.some((c) => t > c && t < c + 3), sala = salas.filter((d) => d <= t).length - 1;
    const lv = roteiro.modo === 'masmorra' ? (escolhendo ? 0 : Math.min(3, sala)) : roteiro.modo === 'guerra' ? (t < 2.3 ? 0 : Math.min(3, 1 + (mortes.filter((d) => d <= t).length >> 1))) : roteiro.modo === 'demonios' ? Math.min(3, Math.floor(t / 14)) : mortes.filter((d) => d <= t).length, st = 60 / (118 + 12 * lv) / 4, j = i % 16, v = (lv ? full : pat)[j];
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
  return { fx, mu };
}
export function mixar({ fx, mu }, musica) {
  const N = fx[0].length, f = Math.floor(0.35 * SR); let m = 1e-9;
  const out = [0, 1].map((c) => { const o = new Float32Array(N), a = fx[c], b = mu[c], g = musica ? 0.75 : 0; for (let i = 0; i < N; i++) { let v = Math.tanh((a[i] * 0.8 + b[i] * g) * 0.95); if (N - i < f) v *= (N - i) / f; o[i] = v; if (Math.abs(v) > m) m = Math.abs(v); } return o; });
  for (const o of out) for (let i = 0; i < N; i++) o[i] *= 0.89 / m; return out;
}
