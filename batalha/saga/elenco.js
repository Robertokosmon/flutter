// Quem aparece na saga: a princesa Aurora e as criadas, os guardiões das casas, as expressões e os enfeites de cada um.
import { ROUPA } from '../festa.js';
import { simbolo } from '../brasoes.js';
const TAU = Math.PI * 2, INK = '#0c0a10', GOLD = '#ffd35a', PELE = '#f7d3b5', clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), back = (t) => { t = clamp(t) - 1; return 1 + 2.7 * t * t * t + 1.7 * t * t; };
export const DAMAS = { // cabelo, saia, frente do vestido, corpete, manga, criada
  Aurora: ROUPA[0], Livia: ['#b3261e', '#c8334a', '#fff', '#8e1626', '#ffb3b0', true], Marina: ['#3b2a20', '#2fae66', '#fff', '#0f6a37', '#b6ffd0', true], Sofia: ['#f2c14e', '#e0a21a', '#fff', '#966a06', '#fff0ae', true],
};

// ---- expressões dos quatro cavaleiros (entram no lugar dos olhos bravos) ----
const risco = (g, l, pts) => { g.lineWidth = l; g.lineCap = g.lineJoin = 'round'; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
export const CARAS = {
  dor(v, x, y, d) { const g = v.g; g.strokeStyle = INK; for (const s of [-1, 1]) risco(g, 6, [[x + s * d + s * 8, y - 8], [x + s * d - s * 6, y], [x + s * d + s * 8, y + 7]]); }, // > <
  fechado(v, x, y, d) { const g = v.g; g.strokeStyle = INK; g.lineCap = 'round'; for (const s of [-1, 1]) { g.lineWidth = 5; g.beginPath(); g.arc(x + s * d, y - 3, 8, 0.2, Math.PI - 0.2); g.stroke(); } },
  feliz(v, x, y, d) { const g = v.g; g.strokeStyle = INK; g.lineCap = 'round'; for (const s of [-1, 1]) { g.lineWidth = 6; g.beginPath(); g.arc(x + s * d, y + 4, 8, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); } },
  calmo(v, x, y, d) { const g = v.g; for (const s of [-1, 1]) { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x + s * d, y, 8, 8, 0, 0, TAU); g.fill(); g.fillStyle = INK; g.beginPath(); g.arc(x + s * d + 3, y, 4.5, 0, TAU); g.fill(); } g.strokeStyle = INK; for (const s of [-1, 1]) risco(g, 5, [[x + s * d - 8, y - 12], [x + s * d + 8, y - 12]]); },
  susto(v, x, y, d) { const g = v.g; for (const s of [-1, 1]) { g.fillStyle = '#fff'; g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.arc(x + s * d, y, 11, 0, TAU); g.fill(); g.stroke(); g.fillStyle = INK; g.beginPath(); g.arc(x + s * d + 1, y, 3, 0, TAU); g.fill(); risco(g, 5, [[x + s * d - s * 2 - 6, y - 19 - (s < 0 ? -3 : 3)], [x + s * d - s * 2 + 6, y - 19 + (s < 0 ? -3 : 3)]]); } },
  tedio(v, x, y, d) { const g = v.g; for (const s of [-1, 1]) { const X = x + s * d; g.fillStyle = '#fff'; g.beginPath(); g.arc(X, y, 8, 0, Math.PI); g.fill(); g.fillStyle = INK; g.beginPath(); g.arc(X, y + 2, 4, 0, Math.PI); g.fill(); g.strokeStyle = INK; risco(g, 6, [[X - 10, y], [X + 10, y]]); } }, // olho pesado de quem está esperando
  triste(v, x, y, d) { CARAS.calmo(v, x, y + 1, d); const g = v.g; g.strokeStyle = INK; },
  furia(v, x, y, d) { const g = v.g; for (const s of [-1, 1]) { v.halo(x + s * d, y, 26, '#ffb020', 0.9); g.fillStyle = '#fff6c0'; g.beginPath(); g.ellipse(x + s * d, y, 9, 6, 0, 0, TAU); g.fill(); g.strokeStyle = INK; risco(g, 7, [[x + s * d + s * 10, y - 14], [x + s * d - s * 9, y - 4]]); } },
};
// ---- expressões das moças ----
function olho(g, x, y, r = 1) { g.fillStyle = INK; g.beginPath(); g.ellipse(x, y, 5 * r, 7.5 * r, 0, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x + 1.6, y - 3, 2.4 * r, 0, TAU); g.fill(); }
const boca = (g, h) => { g.fillStyle = '#8d0f2c'; g.strokeStyle = INK; g.lineWidth = 2.5; g.beginPath(); g.ellipse(12, 16, 7, h, 0, 0, TAU); g.fill(); g.stroke(); };
const lagrima = (v, x, y, k) => { const g = v.g; g.fillStyle = '#7fd4ff'; g.beginPath(); g.arc(x, y + k * 16, 4, 0, TAU); g.fill(); };
export const ROSTOS = {
  medo(v) { const g = v.g; olho(g, -2, 0, 1.15); olho(g, 20, 0, 1.15); g.strokeStyle = INK; risco(g, 3.5, [[-9, -9], [2, -15]]); risco(g, 3.5, [[16, -15], [27, -9]]); boca(g, 5); lagrima(v, 27, 6, (v.f % 50) / 50); },
  grito(v) { const g = v.g; g.strokeStyle = INK; risco(g, 4.5, [[-9, -7], [1, -1], [-9, 4]]); risco(g, 4.5, [[27, -7], [17, -1], [27, 4]]); boca(g, 9 + Math.sin(v.f * 0.6)); },
  brava(v) { const g = v.g; olho(g, -2, 1); olho(g, 20, 1); g.strokeStyle = INK; risco(g, 4.5, [[-11, -14], [3, -8]]); risco(g, 4.5, [[29, -14], [15, -8]]); boca(g, 4); },
  feliz(v) { const g = v.g; g.strokeStyle = INK; g.lineCap = 'round'; g.lineWidth = 4.5; for (const c of [-2, 20]) { g.beginPath(); g.arc(c, 3, 7, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); } g.fillStyle = 'rgba(255,70,120,.45)'; g.beginPath(); g.ellipse(-8, 11, 6, 4, 0, 0, TAU); g.ellipse(25, 11, 5, 4, 0, 0, TAU); g.fill(); g.fillStyle = '#8d0f2c'; g.beginPath(); g.arc(11, 12, 8, 0, Math.PI); g.fill(); },
};

// ---- marcas de quem apanha: a túnica e o elmo vão rachando ----
const RACHAS = [[[-20, -88], [-8, -74], [-16, -62], [-4, -50]], [[24, -80], [12, -68], [22, -58], [14, -40]], [[-30, -46], [-18, -40], [-22, -30]], [[-14, -160], [-4, -148], [-12, -138], [-2, -130]], [[30, -52], [20, -44], [30, -34]], [[2, -92], [6, -78], [-2, -66], [8, -56]]];
export function rachar(v, n) { const g = v.g; for (const p of RACHAS.slice(0, n)) { g.strokeStyle = INK; risco(g, 6, p); g.strokeStyle = 'rgba(255,255,255,.55)'; risco(g, 1.6, p.map(([x, y]) => [x + 3, y + 1])); } }
export function chamas(v, x, y, k, n = 9, larg = 70) { // labaredas em volta do corpo
  const g = v.g; for (let i = 0; i < n; i++) { const q = (i + 0.5) / n, s = k * (0.7 + 0.35 * Math.sin(v.f * 0.35 + i * 2.1) + 0.5 * Math.sin(q * Math.PI)); if (s <= 0.02) continue; g.save(); g.translate(x + (q - 0.5) * 2 * larg, y - 34 * s - Math.sin(q * Math.PI) * 14); g.scale(s, s * 1.25); simbolo(v, 0, 4); g.restore(); }
}
export function emoji(v, tipo, x, y, t, s = 1) { // sinais por cima da cabeça
  const g = v.g; g.save(); g.translate(x, y); const k = s * back(t / 0.18); g.scale(k, k);
  if (tipo === 'raiva') { g.strokeStyle = INK; const p = [[[-20, -6], [-7, -7], [-6, -20]], [[20, -6], [7, -7], [6, -20]], [[-20, 7], [-7, 8], [-6, 21]], [[20, 7], [7, 8], [6, 21]]], q = 1 + Math.sin(v.f * 0.3) * 0.12; g.scale(q, q); for (const l of p) risco(g, 13, l); g.strokeStyle = '#ff4354'; for (const l of p) risco(g, 6, l); }
  else if (tipo === 'suor') for (let i = 0; i < 3; i++) { const a = -0.7 + i * 0.7, d = 20 + ((v.f * 0.9 + i * 9) % 26); g.save(); g.rotate(a); g.translate(0, -d); v.path('#8fdcff', (g) => { g.moveTo(0, -11); g.quadraticCurveTo(9, 2, 0, 7); g.quadraticCurveTo(-9, 2, 0, -11); }, 4); g.restore(); }
  else if (tipo === 'coracao') { const q = 0.5 + Math.sin(v.f * 0.2) * 0.05; v.icon('heart', 0, 0, q); }
  else v.label(tipo, 0, 0, 92, '#ffd35a');
  g.restore();
}

// ---- rosas e pétalas ----
export function rosa(v, x, y, r, cor = '#ff6fae', luz = '#ffc3dc', funda = '#a01f5f') { // a flor aberta, vista de frente
  const g = v.g; g.save(); g.translate(x, y); g.scale(r / 30, r / 30); v.path(cor, (g) => { for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU, b = a + TAU / 6; if (!i) g.moveTo(Math.cos(a) * 24, Math.sin(a) * 24); g.quadraticCurveTo(Math.cos((a + b) / 2) * 44, Math.sin((a + b) / 2) * 44, Math.cos(b) * 24, Math.sin(b) * 24); } }, 6);
  g.fillStyle = luz; g.beginPath(); g.ellipse(-6, -8, 13, 10, 0.6, 0, TAU); g.fill(); g.strokeStyle = funda; g.lineCap = 'round'; g.lineWidth = 4; for (const [q, a, b] of [[19, 0.4, 2.4], [14, 2.8, 5], [9, 5.2, 7.6], [4, 1, 4.6]]) { g.beginPath(); g.arc(0, 0, q, a, b); g.stroke(); } g.restore();
}
function petala(v, cor) { // uma vez só, depois é carimbo
  const C = (v.petalas ??= {}); if (C[cor]) return C[cor]; const c = new OffscreenCanvas(72, 48), g = c.getContext('2d'), a = v.g; g.translate(36, 24); v.g = g; v.path(cor, (g) => { g.moveTo(-28, 0); g.bezierCurveTo(-16, -22, 18, -20, 28, -5); g.quadraticCurveTo(22, 0, 28, 6); g.bezierCurveTo(16, 21, -16, 20, -28, 0); }, 5); g.strokeStyle = 'rgba(255,255,255,.65)'; g.lineWidth = 3; g.beginPath(); g.moveTo(-16, -3); g.quadraticCurveTo(0, -11, 16, -8); g.stroke(); v.g = a; return (C[cor] = c);
}
export function petalaEm(v, x, y, giro, tam, cor = '#ff6fae') { const g = v.g; g.save(); g.translate(x, y); g.rotate(giro); g.scale(tam, tam * (0.55 + 0.45 * Math.abs(Math.cos(giro * 1.7)))); g.drawImage(petala(v, cor), -36, -24); g.restore(); }
const TONS = ['#ff6fae', '#ff9cc8', '#e8468e'];
export function redemoinho(v, cx, cy, t, { n = 60, raio = 230, alto = 330, vel = 5, tam = 0.8, frente = null, queima = 0, tons = TONS } = {}) { // pétalas girando em volta de um ponto. frente: true só as da frente, false só as de trás
  for (let i = 0; i < n; i++) {
    const h = (i * 0.618034) % 1, a = i * 2.399 + t * vel * (0.75 + 0.5 * ((i * 0.37) % 1)), r = raio * (0.55 + 0.6 * ((i * 0.77) % 1)) * (0.75 + 0.35 * Math.sin(h * Math.PI)), f = Math.sin(a) > 0; if (frente !== null && frente !== f) continue;
    const q = queima ? clamp(queima * 1.6 - ((i * 0.29) % 1) * 0.6) : 0; if (q >= 1) continue; petalaEm(v, cx + Math.cos(a) * r, cy - h * alto + Math.sin(a) * r * 0.3 + q * 60, a * 2 + i, tam * (0.6 + 0.6 * ((i * 0.53) % 1)) * (1 - q * 0.6), q > 0.5 ? '#4a4048' : q > 0 ? '#ff8a2a' : tons[i % 3]);
  }
}
export function brisa(v, t, n = 16, vento = 1, x0 = -60, x1 = 1140, y0 = 200, y1 = 1700, tons = TONS) { // pétalas soltas atravessando a tela
  const L = x1 - x0; for (let i = 0; i < n; i++) { const p = ((i * 0.618 + t * (0.1 + 0.07 * ((i * 0.41) % 1)) * vento) % 1 + 1) % 1; petalaEm(v, x1 - p * L, y0 + ((i * 0.377) % 1) * (y1 - y0) + Math.sin(t * 2 + i) * 40 + p * 90, t * 3 + i, 0.45 + 0.4 * ((i * 0.7) % 1), tons[i % 3]); }
}
export function espinhos(v, x, y, k, folga = 0) { // o cipó que sobe enrolando
  if (k <= 0) return; const g = v.g, n = 46, m = Math.floor(n * clamp(k)), P = (i) => { const q = i / n, a = q * TAU * 2.6 + 0.6; return [x + Math.cos(a) * (72 - 14 * q + folga), y + 6 - q * 175 + Math.sin(a) * 17, Math.sin(a) > -0.1]; };
  for (const [c, l] of [[INK, 19], ['#2f7d3e', 11]]) { g.strokeStyle = c; g.lineWidth = l; g.lineCap = 'round'; g.beginPath(); let pen = false; for (let i = 0; i <= m; i++) { const [a, b, f] = P(i); if (!f) { pen = false; continue; } if (pen) g.lineTo(a, b); else g.moveTo(a, b); pen = true; } g.stroke(); }
  for (let i = 2; i < m; i += 4) { const [a, b, f] = P(i); if (f) v.path('#d9f2c2', (g) => { g.moveTo(a - 6, b - 4); g.lineTo(a + 1, b - 21); g.lineTo(a + 7, b - 3); }, 4); } for (let i = 6; i < m; i += 11) { const [a, b, f] = P(i); if (f) rosa(v, a, b, 15); }
}

// ---- guardião da Casa 1: esguio, vaidoso, cabelo comprido e florete ----
export const ROSA = {
  name: 'Rosa', c: '#ff6fae', l: '#ffd3e6', d: '#a01f5f', floor: [92, 26, 58], faisca: '#ff9cc8',
  corpo(v, T, run) {
    const g = v.g, s = Math.sin(run), perna = (x, k) => { v.path('#fff', (g) => g.roundRect(x - 9, -52 - Math.max(0, k) * 12, 18, 40, 7)); v.path(T.d, (g) => { g.moveTo(x - 11, -22 - Math.max(0, k) * 12); g.lineTo(x + 11, -22 - Math.max(0, k) * 12); g.lineTo(x + 18, -Math.max(0, k) * 12); g.lineTo(x - 11, -Math.max(0, k) * 12); }, 6); }; perna(-14, s); perna(14, -s);
    for (const [x, y, a, r] of [[-52, -44, 0.5, 1], [-38, -26, 0.15, 1.05], [-58, -76, 0.95, 0.8]]) { g.save(); g.translate(x, y); g.rotate(a + s * 0.05); g.scale(r, r); v.path(T.d, (g) => { g.moveTo(16, -42); g.bezierCurveTo(-34, -34, -34, 30, 2, 38); g.quadraticCurveTo(26, 8, 16, -42); }, 7); g.restore(); } // capa de pétalas
    v.path('#7d1549', (g) => { g.moveTo(-14, -166); g.bezierCurveTo(-58, -160, -64, -110, -50 - s * 5, -62); g.quadraticCurveTo(-34, -72, -22, -96); }); // cabelo por trás
    v.path(T.c, (g) => { g.moveTo(-25, -112); g.quadraticCurveTo(0, -122, 25, -112); g.lineTo(16, -70); g.lineTo(34, -40); g.quadraticCurveTo(24, -32, 17, -42); g.quadraticCurveTo(8, -30, 0, -42); g.quadraticCurveTo(-9, -30, -17, -42); g.quadraticCurveTo(-24, -32, -34, -40); g.lineTo(-16, -70); }); // armadura justa com saia de pétalas
    g.strokeStyle = T.l; risco(g, 5, [[0, -112], [0, -76]]); g.fillStyle = GOLD; g.fillRect(-17, -76, 34, 9); rosa(v, -27, -106, 14, T.c, T.l, T.d); rosa(v, 27, -106, 14, T.c, T.l, T.d);
    g.save(); g.translate(4, -144); v.path(PELE, (g) => { g.moveTo(-26, -20); g.quadraticCurveTo(2, -34, 29, -20); g.quadraticCurveTo(32, 14, 8, 28); g.quadraticCurveTo(-24, 18, -26, -20); });
    v.path('#7d1549', (g) => { g.moveTo(-30, 16); g.bezierCurveTo(-48, -28, -30, -50, 2, -48); g.bezierCurveTo(36, -46, 38, -16, 33, 2); g.quadraticCurveTo(28, -18, 12, -26); g.quadraticCurveTo(-2, -8, -20, -10); g.quadraticCurveTo(-16, 6, -30, 16); }); rosa(v, -22, -27, 13, '#fff', '#ffe3ef', '#ff8cbd');
    if (v.cara) v.cara(v, 7, -1, 11); else { g.strokeStyle = INK; for (const c of [-4, 18]) { g.fillStyle = '#d42a7c'; g.beginPath(); g.ellipse(c, 1, 5, 5.5, 0, 0, TAU); g.fill(); risco(g, 5, [[c - 8, 0], [c, -5], [c + 9, -3]]); risco(g, 3, [[c + 7, -4], [c + 12, -9]]); } } // olhar de desdém, com cílios
    g.strokeStyle = '#a3123f'; g.lineWidth = 3.5; g.lineCap = 'round'; g.beginPath(); if (v.cara === CARAS.dor || v.cara === CARAS.susto) { g.fillStyle = '#4a0a1c'; g.ellipse(9, 18, 4.5, 6, 0, 0, TAU); g.fill(); } else { g.moveTo(1, 15); g.quadraticCurveTo(10, 19, 17, 11); } g.stroke(); g.restore();
  },
  arma(v) { v.path('#f4f7ff', (g) => { g.moveTo(14, -4); g.lineTo(150, 0); g.lineTo(14, 4); }, 6); v.path('#3fa35a', (g) => g.roundRect(-20, -5, 28, 10, 4)); rosa(v, 14, 0, 17); },
  escudo(v, T) { const g = v.g; g.strokeStyle = INK; risco(g, 11, [[-4, 6], [2, 44]]); g.strokeStyle = '#3fa35a'; risco(g, 5, [[-4, 6], [2, 44]]); rosa(v, -4, -4, 27, T.c, T.l, T.d); },
};
