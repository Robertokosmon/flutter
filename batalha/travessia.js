// Desenho do que só existe na Batalha da ponte: o rio, a ponte, o caminho, as setas da investida, o placar e os avisos.
import { W, ARENA, DEITADO, conta } from './sim.js';
import { PONTES } from './pontes.js';
import { eventoTorre } from './castelo.js';
import { emblema } from './exercito.js';
const TAU = Math.PI * 2, INK = '#0c0a10', clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), DELES = ['do Vermelho', 'do Azul', 'do Verde', 'do Amarelo'];

// As peças são desenhadas em (v, u): v acompanha a margem e u atravessa o rio. No vídeo deitado, os eixos trocam.
function noMapa(v, f) { const g = v.g; g.save(); g.beginPath(); g.rect(ARENA.x, ARENA.y, ARENA.w, ARENA.h); g.clip(); if (DEITADO) g.transform(0, 1, 1, 0, 0, 0); f(g); g.restore(); }
const margem = () => (DEITADO ? [ARENA.y, ARENA.h] : [ARENA.x, ARENA.w]);

export function caminhos(v, sim) { // a estrada de uma torre à outra, pela ponte
  const M = sim.mapa; noMapa(v, (g) => {
    const linha = () => { g.beginPath(); g.moveTo(M.meio, M.rio - M.longe); g.lineTo(M.meio, M.rio + M.longe); }; g.lineJoin = 'round'; g.lineCap = 'round';
    for (const [l, c] of [[218, 'rgba(12,10,16,.3)'], [198, 'rgba(236,214,170,.17)'], [140, 'rgba(255,236,196,.1)']]) { g.strokeStyle = c; g.lineWidth = l; linha(); g.stroke(); }
  });
}
export function rio(v, sim) {
  const M = sim.mapa, L = PONTES.rio, P = PONTES.ponte, [a, l] = margem(); noMapa(v, (g) => {
    g.fillStyle = INK; g.fillRect(a, M.rio - L - 15, l, L * 2 + 30); g.fillStyle = '#6f6980'; g.fillRect(a, M.rio - L - 11, l, L * 2 + 22); g.fillStyle = '#4c4657'; for (let i = 0; i * 54 < l; i++) for (const d of [-1, 1]) g.fillRect(a + i * 54 + (d > 0 ? 27 : 0), M.rio + d * (L + 5.5) - 5.5, 4, 11); // as margens de pedra
    g.fillStyle = INK; g.fillRect(a, M.rio - L - 1, l, L * 2 + 2); g.fillStyle = '#1b5f8f'; g.fillRect(a, M.rio - L + 3, l, L * 2 - 6); g.fillStyle = '#2f86b8'; g.fillRect(a, M.rio - L * 0.55, l, L * 1.1); g.fillStyle = '#3f9acb'; g.fillRect(a, M.rio - L * 0.2, l, L * 0.4); g.lineCap = 'round';
    for (let i = 0; i < l / 26; i++) { const k = (i * 0.618) % 1, q = a + ((i * 47 + v.f * (0.8 + k * 0.9)) % (l + 80)) - 40, u = M.rio + (k - 0.5) * (L * 2 - 22); g.strokeStyle = i % 3 ? 'rgba(160,220,245,.5)' : 'rgba(255,255,255,.75)'; g.lineWidth = i % 3 ? 5 : 4; g.beginPath(); g.moveTo(q, u); g.quadraticCurveTo(q + 13, u - 7 * conta.sin(v.f * 0.05 + i), q + 26, u); g.stroke(); } // a correnteza
    const f = M.meio, T = sim.dona.casa >= 0 ? v.T[sim.dupla[sim.dona.casa]] : null, n = 9, h = (L * 2 + 46) / n; v.brilho = Math.max(0, (v.brilho ?? 0) - 0.03); // a ponte; os corrimãos ficam da cor de quem manda nela
    g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(f - P - 10, M.rio - L + 2, P * 2 + 20, L * 2 - 4); g.fillStyle = INK; g.fillRect(f - P, M.rio - L - 26, P * 2, L * 2 + 52);
    for (let i = 0; i < n; i++) { const y = M.rio - L - 23 + i * h; g.fillStyle = ['#9c6a3a', '#8a5a30', '#a87443'][i % 3]; g.fillRect(f - P + 4, y + 1.5, P * 2 - 8, h - 3); g.fillStyle = 'rgba(255,230,180,.16)'; g.fillRect(f - P + 4, y + 1.5, P * 2 - 8, 3.5); g.fillStyle = 'rgba(12,10,16,.5)'; g.fillRect(f + [-50, 34, -8][i % 3], y + 1.5, 3, h - 3); g.fillStyle = 'rgba(40,20,8,.55)'; for (const d of [-1, 1]) g.fillRect(f + d * (P - 28) - 2.5, y + h / 2 - 2.5, 5, 5); }
    if (T) { g.globalAlpha = 0.16 + 0.5 * v.brilho; g.fillStyle = T.c; g.fillRect(f - P + 4, M.rio - L - 22, P * 2 - 8, L * 2 + 44); g.globalAlpha = 1; }
    for (const d of [-1, 1]) { v.path(T?.c ?? '#d8a94a', (g) => g.roundRect(f + d * P - 10, M.rio - L - 34, 20, L * 2 + 68, 8), 8); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(f + d * P - 5, M.rio - L - 28, 4, L * 2 + 56); for (const e of [-1, 1]) v.path(T?.l ?? '#f0c766', (g) => g.arc(f + d * P, M.rio + e * (L + 29), 17, 0, TAU), 7); }
  });
  for (const s of v.setas ?? []) setas(v, sim, s);
}
function setas(v, sim, s) { // por onde a investida vai passar
  const M = sim.mapa, d = s.casa ? -1 : 1, T = v.T[s.team], P = [[M.meio, M.rio - d * (M.longe - 120)], [M.meio, M.rio], [M.meio, M.rio + d * (M.longe - 150)]], D = [0]; for (let i = 1; i < P.length; i++) D.push(D[i - 1] + conta.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  noMapa(v, (g) => { const n = 7; for (let i = 0; i < n; i++) { const k = (i / n + s.t * 0.55) % 1, r = k * D[2], j = r < D[1] ? 0 : 1, q = (r - D[j]) / (D[j + 1] - D[j]), x = P[j][0] + (P[j + 1][0] - P[j][0]) * q, y = P[j][1] + (P[j + 1][1] - P[j][1]) * q; g.save(); g.globalAlpha = clamp(Math.min(k * 6, (1 - k) * 6, s.t * 6, (s.dura - s.t) * 4)); g.translate(x, y); g.rotate(conta.atan2(P[j + 1][1] - P[j][1], P[j + 1][0] - P[j][0])); v.path(T.c, (g) => { g.moveTo(-20, -27); g.lineTo(6, -27); g.lineTo(28, 0); g.lineTo(6, 27); g.lineTo(-20, 27); g.lineTo(0, 0); }, 8); v.path(T.l, (g) => { g.moveTo(-10, -20); g.lineTo(3, -20); g.lineTo(20, 0); g.lineTo(12, 0); }, 0); g.restore(); } });
}
export function passarSetas(v, dt) { if (v.setas) { for (const s of v.setas) s.t += dt; v.setas = v.setas.filter((s) => s.t < s.dura); } }

const aviso = () => (DEITADO ? { y: 470, z: 92 } : { y: 842, z: 78 }); // longe da ponte
export function eventoPonte(v, e, sim) { // devolve true quando o aviso já foi desenhado aqui
  const T = v.T[e.team], letreiro = (s, c, sub, life = 1.3) => { v.banner = { s, c, sub, subC: '#fff', t: 0, life, ...aviso() }; }, livre = !v.banner?.sub; // um aviso com legenda não é atropelado por outro menor
  if (e.type === 'investida') { (v.setas ??= []).push({ ...e, t: 0, dura: 2.3 }); v.rings.push({ x: e.x, y: e.y - 20, r: 30, v: 620, a: 1.1, c: T.c, w: 14 }); v.shake = Math.max(v.shake, 9); if (livre) letreiro(`Investida ${DELES[v.id(e.team)]}!`, T.c, null, 1.15); }
  else if (e.type === 'ponte') { v.brilho = 1; v.shake = Math.max(v.shake, 8); if (livre) letreiro(`A ponte é ${DELES[v.id(e.team)]}!`, T.c, null, 1.1); }
  else if (e.type === 'reforco') { v.rings.push({ x: e.x, y: e.y - 40, r: 30, v: 900, a: 1.3, c: T.c, w: 22 }, { x: e.x, y: e.y - 40, r: 10, v: 560, a: 1.2, c: '#fff', w: 14 }); v.burst(e.x, e.y - 30, 30, T.c, 640, { s: 10, t: 0.8 }); v.shake = Math.max(v.shake, 16); const sub = { 0.55: 'Metade da torre já foi!', 0.25: 'A torre está por um fio!' }[e.resta]; if (sub || livre) letreiro(`Reforço ${DELES[v.id(e.team)]}!`, T.c, sub, sub ? 1.6 : 1); }
  else if (e.type === 'racha') { v.burst(e.x, e.y - 110, 26, '#aaa5b8', 520, { s: 11, t: 0.8 }); v.shake = Math.max(v.shake, 14); }
  else if (e.type === 'torrecai') { eventoTorre(v, e, sim); Object.assign(v.banner, aviso()); }
  else return false; return true;
}
export function hudPontes(v, sim) { // de cada lado: a cor, quantos soldados em campo e a vida da torre; no meio, quem manda na ponte
  const g = v.g, bw = 470, gap = 36, x0 = (W - bw * 2 - gap) / 2, y = 184; sim.torres.forEach((h, c) => {
    const i = h.team, T = v.T[i], x = x0 + c * (bw + gap), lx = (d) => (c ? x + bw - d : x + d), w = bw, l = w - 8, k = clamp(h.hp / h.max), q = clamp(v.hp[i]), de = (z) => (c ? x + 4 + l * (1 - z) : x + 4), pisca = h.vivo && k < 0.25 && v.f % 20 < 10; v.label(T.name, lx(4), y, 66, T.c, { align: c ? 'right' : 'left' });
    g.save(); g.translate(lx(bw - 104), y - 4); g.scale(0.46, 0.46); emblema(v, T, i, 'escudo'); g.restore(); v.label(String(sim.vivos[i]), lx(bw - 40), y, 60, '#fff'); v.path('#1d1924', (g) => g.roundRect(x, y + 42, w, 48, 9), 9); g.fillStyle = '#fff'; g.fillRect(de(q), y + 46, l * q, 40); g.fillStyle = pisca ? '#fff' : T.c; g.fillRect(de(k), y + 46, l * k, 40); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(de(k), y + 46, l * k, 12);
    v.label(h.vivo ? String(Math.ceil(h.hp)) : 'caiu', x + bw / 2, y + 68, 46, h.vivo ? '#fff' : '#ff7a86');
  });
}
