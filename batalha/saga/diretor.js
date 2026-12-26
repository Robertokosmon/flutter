// O que toda cena da saga usa: atores com marcações de tempo, câmera, cenários guardados, letreiros e a montagem do episódio.
import { W, H, FPS, RULES } from '../sim.js';
import { TEAMS } from '../draw.js';
import { CARAS, chamas, rachar, espinhos, emoji } from './elenco.js';
import { dura, limpa } from './baloes.js';
export const TAU = Math.PI * 2, INK = '#0c0a10', GOLD = '#ffd35a', clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
export const suave = (t) => { t = clamp(t); return t * t * (3 - 2 * t); }, seco = (t) => 1 - Math.pow(1 - clamp(t), 3), back = (t) => { t = clamp(t) - 1; return 1 + 2.7 * t * t * t + 1.7 * t * t; };
export function trilho(K, t) { // K: [tempo, valores...]; entre uma marca e outra, desliza
  if (t <= K[0][0]) return K[0].slice(1); for (let i = 1; i < K.length; i++) if (t < K[i][0]) { const [a, ...p] = K[i - 1], [b, ...q] = K[i], k = suave((t - a) / (b - a)); return p.map((v, j) => lerp(v, q[j], k)); } return K.at(-1).slice(1);
}
export const no = (K, t) => trilho(K, t)[0];
const prende = (a, lo, hi) => (lo > hi ? (lo + hi) / 2 : clamp(a, lo, hi));
export function camera(v, x, y, z, meio = 960, livre = false) { // sem 'livre', a câmera nunca passa da beirada do cenário
  const g = v.g, q = v.f * 2.1; if (!livre) { x = prende(x, W / 2 / z - 45, W + 45 - W / 2 / z); y = prende(y, meio / z - 45, H + 45 - (H - meio) / z); } g.translate(W / 2 + Math.sin(q) * v.shake, meio + Math.cos(q * 1.3) * v.shake); g.scale(z, z); g.translate(-x, -y);
}
export function fundo(v, nome, pinta, q = 1.2, F = 80) { // cenário parado: desenhado uma vez só, com uma folga em volta para a câmera tremer
  const C = (v.cenarios ??= {}); if (!C[nome]) { const e = v.k * q, c = new OffscreenCanvas(Math.ceil((W + 2 * F) * e), Math.ceil((H + 2 * F) * e)), g = v.g; v.g = c.getContext('2d'); v.g.scale(e, e); v.g.translate(F, F); pinta(v, v.g); v.g = g; C[nome] = c; } v.g.drawImage(C[nome], -F, -F, W + 2 * F, H + 2 * F);
}

export class Ator { // as marcações são feitas em ordem de tempo; em(t) devolve o boneco pronto para desenhar em qualquer instante
  constructor(nome, team, esc, x, y, face = 1) { Object.assign(this, { nome, team, esc, x, y }); this.M = []; this.E = [[0, 'run']]; this.L = { face: [[0, face]], cara: [[0, null]], semEscudo: [[0, false]], semArma: [[0, false]], big: [[0, 0]], fogo: [[0, 0]], rachas: [[0, 0]], sinal: [[0, null]], cipo: [[0, 0]], alfa: [[0, 1]], tomba: [[0, 0]], voo: [[0, 0]], pedra: [[0, 0]] }; this.D = []; }
  anda(t, d, x, y = null, jeito = suave) { this.M.push({ t, d, x, y, jeito }); return this; }
  faz(t, estado) { this.E.push([t, estado]); return this; }
  poe(t, o) { for (const k in o) this.L[k].push([t, o[k]]); return this; }
  apanha(t) { this.D.push(t); return this; }
  valor(k, t) { const L = this.L[k]; if (['fogo', 'cipo', 'alfa', 'tomba', 'voo', 'pedra'].includes(k)) return no(L, t); let v = L[0][1]; for (const [a, b] of L) if (a <= t) v = b; return v; }
  em(t, alvo = null) {
    let { x, y } = this, passo = 0, vel = 0; for (const m of this.M) { if (t < m.t) break; const q = m.jeito(clamp((t - m.t) / m.d)), X = lerp(x, m.x, q), Y = lerp(y, m.y ?? y, q); passo += Math.hypot(X - x, Y - y); if (t < m.t + m.d) vel = Math.hypot(m.x - x, (m.y ?? y) - y) / m.d; x = X; y = Y; }
    let est = this.E[0]; for (const e of this.E) if (e[0] <= t) est = e; const face = alvo ? (alvo.x >= x ? 1 : -1) : this.valor('face', t); let hurt = 0; for (const d of this.D) if (t >= d) hurt = Math.max(hurt, 1 - (t - d) / 0.28);
    return { ator: this, team: this.team, x, y, esc: this.esc, face, aim: alvo ? Math.atan2((alvo.y - y) * 0.6, alvo.x - x) : face > 0 ? 0 : Math.PI, state: est[1], st: t - est[0], walk: vel ? (passo / this.esc) / 27 : 0, vx: Math.min(vel, 1000), vy: 0, hurt, big: this.valor('big', t), fury: this.valor('fogo', t) > 0.5 ? 1 : 0, shield: 0, alive: true, t, ...Object.fromEntries(['cara', 'semEscudo', 'semArma', 'fogo', 'rachas', 'sinal', 'cipo', 'alfa', 'tomba', 'voo', 'pedra'].map((k) => [k, this.valor(k, t)])) };
  }
}
export function golpe(E, t, A, B, { dano = 0, crit = false, defende = false, recua = 0, ar = false } = {}) { // uma troca de golpes completa: quem bate, quem apanha ou defende, e os avisos para o som e para as faíscas
  A.faz(t - 0.3, 'windup').faz(t - 0.06, 'swing').faz(t + 0.14, 'recover').faz(t + 0.5, 'run'); E.push({ t: t - 0.06, type: 'swing', de: A, big: crit }); if (ar) return;
  if (defende) { B.faz(t - 0.22, 'block').faz(t + 0.3, 'run'); E.push({ t, type: 'block', em: B, de: A }); } else { B.apanha(t); if (crit) B.faz(t, 'stun').faz(t + 0.6, 'run'); E.push({ t, type: 'hit', em: B, de: A, crit, dano }); }
  if (recua) { const p = B.em(t); B.anda(t, 0.3, p.x + recua, null, seco); }
}
export function atuar(v, w) { // desenha um ator com tudo o que ele carrega
  if (w.alfa <= 0.01) return; const g = v.g, { x, y, esc, t } = w, fala = v.falando?.[w.ator.nome] ?? 0, alto = v.T[w.team].alto ?? 232; g.save(); g.globalAlpha *= w.alfa; g.translate(x, y); g.scale(esc, esc); if (w.voo > 1) { g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(0, 0, 40, 12, 0, 0, TAU); g.fill(); g.translate(0, -w.voo); }
  if (w.fogo > 0.02) { v.halo(0, -80, 250 * w.fogo, '#ff7a1a', 0.8); chamas(v, 0, -10, 1.15 * w.fogo, 9, 74); }
  const m = g.getTransform(); (v.bocas ??= {})[w.ator.nome] = [m.e / v.k, (m.f - alto * esc * (m.d / esc)) / v.k]; if (w.tomba) { g.translate(-30 * w.tomba * w.face, -26 * w.tomba); g.rotate(-1.42 * w.tomba * w.face); v.bocas[w.ator.nome][1] += 150 * esc * w.tomba; }
  if (fala) { const q = Math.sin(v.f * 0.5) * 0.028 * fala; g.scale(1 - q, 1 + q); } else { const q = Math.sin(v.f * 0.07 + x) * 0.008; g.scale(1 - q, 1 + q); }
  if (w.state === 'joelho') g.translate(0, 14); v.cara = CARAS[w.cara] ?? null; v.pedra = w.pedra; v.racha = w.rachas ? (a) => rachar(a, w.rachas) : null; v.fighter({ ...w, x: 0, y: 0, caido: w.tomba > 0.3 || w.voo > 1 }, {}); v.cara = v.racha = null; v.pedra = 0; if (w.cipo > 0) espinhos(v, 0, 0, w.cipo);
  if (w.fogo > 0.02) chamas(v, 0, 14, 0.62 * w.fogo, 7, 62); if (w.sinal) emoji(v, w.sinal, (alto > 240 ? 96 : 74) * w.face, 27 - alto, 1, 1); g.restore();
}
export const emCena = (v, ...L) => L.sort((a, b) => a.y - b.y).forEach((w) => atuar(v, w));
export function numeros(v) { for (const t of v.texts) { const k = t.t / t.life, s = back(t.t / 0.16); v.g.save(); v.g.globalAlpha = clamp((1 - k) * 3); v.g.translate(t.x + t.vx * t.t, t.y - seco(k) * 90); v.g.scale(s, s); v.label(t.s, 0, 0, t.size, t.color); v.g.restore(); } }
export function letreiro(v, partes, x, y, z, t, dur, { cor = '#fff', gira = 0, larg = 1000 } = {}) { // letra grande que entra com tranco. partes: [[texto, cor], ...]
  const g = v.g, k = back(t / 0.2) * clamp((dur - t) * 7); if (t < 0 || k <= 0.02) return; g.save(); g.translate(x, y); g.rotate(gira); g.font = `${z}px "Germania One"`; const L = partes.map(([s]) => g.measureText(s).width), l = L.reduce((a, b) => a + b, 0), e = Math.min(1, larg / l) * (0.7 + 0.3 * k); g.globalAlpha = clamp(k); g.scale(e, e);
  let X = -l / 2; partes.forEach(([s], i) => { v.label(s, X, 0, z, 'rgba(0,0,0,0)', { align: 'left' }); X += L[i]; }); X = -l / 2; partes.forEach(([s, c], i) => { v.label(s, X, 0, z, c ?? cor, { align: 'left', lw: 0.01 }); X += L[i]; }); g.restore();
}
export function raios(v, x, y, cor, a, n = 40) { // riscos de velocidade vindo das beiradas
  if (a <= 0) return; const g = v.g; g.save(); g.globalAlpha = a; g.fillStyle = cor; for (let i = 0; i < n; i++) { const q = (i / n) * TAU + Math.sin(i * 7.3 + Math.floor(v.f / 3)) * 0.05, r = 330 + 170 * Math.abs(Math.sin(i * 3.7 + Math.floor(v.f / 3))), l = 0.012 + 0.02 * Math.abs(Math.sin(i * 1.9)); g.beginPath(); g.moveTo(x + Math.cos(q) * r, y + Math.sin(q) * r); g.lineTo(x + Math.cos(q - l) * 1900, y + Math.sin(q - l) * 1900); g.lineTo(x + Math.cos(q + l) * 1900, y + Math.sin(q + l) * 1900); g.fill(); } g.restore();
}
export const escuro = (v, a, cor = '#07050c') => { if (a <= 0.01) return; const g = v.g; g.save(); g.setTransform(v.k, 0, 0, v.k, 0, 0); g.globalAlpha = clamp(a); g.fillStyle = cor; g.fillRect(0, 0, W, H); g.restore(); };

export const COR_DE = { Vermelho: TEAMS[0], Azul: TEAMS[1], Verde: TEAMS[2], Amarelo: TEAMS[3], Aurora: { c: '#ff6fb5', d: '#8a2360' }, Livia: { c: '#ff4354', d: '#8e1626' }, Marina: { c: '#2fd873', d: '#0f6a37' }, Sofia: { c: '#ffc928', d: '#7c5804' } };
export function montar(ep) { // junta as cenas numa luta igual às outras, para o player, o som e o gravador
  let ini = 0; const eventos = [], falas = [], cenas = ep.cenas().map((c) => { c.ini = ini; const q = (t) => Math.round((ini + t) * FPS);
    for (const e of c.eventos ?? []) { const p = e.em?.em(e.at ?? e.t), d = e.de?.em(e.at ?? e.t); eventos.push({ ...e, frame: q(e.t), x: e.x ?? p?.x ?? d?.x ?? 540, y: e.y ?? p?.y ?? d?.y ?? 1300 }); }
    for (const f of c.falas ?? []) { f.dura ??= dura(f.s); f.cena = c; f.ini = ini + f.t; falas.push(f); eventos.push({ type: 'fala', frame: q(f.t), x: f.x ?? 540, quem: f.quem, s: limpa(f.s) }); if (f.tipo === 'grito' && f.voz !== undefined) eventos.push({ type: 'heroi', lado: f.voz, frame: q(f.t), x: 540 }); }
    ini += c.dur; return c; });
  eventos.sort((a, b) => a.frame - b.frame); const total = Math.round(ini * FPS), acha = (k) => eventos.find((e) => e[k])?.frame / FPS;
  return { saga: ep.n, seed: ep.n, modo: 'saga', titulo: ep.titulo, guardiao: ep.guardiao, casa: ep.casa, heroi: ep.heroi, intocado: ep.intocado, total, eventos, falas, cenas, larg: W, entra: acha('explode'), abafa: ep.abafa.map(([a, x, b, y, g]) => { const T = (n, t) => cenas.find((c) => c.nome === n).ini + t; return { de: T(a, x), ate: T(b, y), g }; }), rounds: [{ ini: 0, card: 0, total }] };
}
