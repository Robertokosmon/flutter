// Desenho do que só existe na Batalha das pontes: o rio, as pontes, os caminhos, as setas da investida, o placar e os avisos.
import { W, ARENA, DEITADO, conta } from './sim.js';
import { PONTES } from './pontes.js';
import { medalha } from './brasoes.js';
import { emblema } from './exercito.js';
const TAU = Math.PI * 2, INK = '#0c0a10', clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), DELES = ['do Vermelho', 'do Azul', 'do Verde', 'do Amarelo'], DELA = ['vermelha', 'azul', 'verde', 'amarela'];

// As peças são desenhadas em (v, u): v acompanha a margem e u atravessa o rio. No vídeo deitado, os eixos trocam.
function noMapa(v, f) { const g = v.g; g.save(); g.beginPath(); g.rect(ARENA.x, ARENA.y, ARENA.w, ARENA.h); g.clip(); if (DEITADO) g.transform(0, 1, 1, 0, 0, 0); f(g); g.restore(); }
const margem = () => (DEITADO ? [ARENA.y, ARENA.h] : [ARENA.x, ARENA.w]);

export function caminhos(v, sim) { // a estrada de cada principal até a do outro lado, passando pelas guardas e pelas pontes
  const M = sim.mapa; noMapa(v, (g) => {
    const linha = () => { g.beginPath(); for (const f of M.faixas) { g.moveTo(M.meio, M.rio - M.longe); g.lineTo(f, M.rio - M.longe); g.lineTo(f, M.rio + M.longe); g.lineTo(M.meio, M.rio + M.longe); } }; g.lineJoin = 'round'; g.lineCap = 'round';
    for (const [l, c] of [[92, 'rgba(12,10,16,.32)'], [78, 'rgba(236,214,170,.2)'], [54, 'rgba(255,236,196,.12)']]) { g.strokeStyle = c; g.lineWidth = l; linha(); g.stroke(); }
  });
}
export function rio(v, sim) {
  const M = sim.mapa, L = PONTES.rio, P = PONTES.ponte, [a, l] = margem(); noMapa(v, (g) => {
    g.fillStyle = INK; g.fillRect(a, M.rio - L - 15, l, L * 2 + 30); g.fillStyle = '#6f6980'; g.fillRect(a, M.rio - L - 11, l, L * 2 + 22); g.fillStyle = '#4c4657'; for (let i = 0; i * 54 < l; i++) for (const d of [-1, 1]) g.fillRect(a + i * 54 + (d > 0 ? 27 : 0), M.rio + d * (L + 5.5) - 5.5, 4, 11); // as margens de pedra
    g.fillStyle = INK; g.fillRect(a, M.rio - L - 1, l, L * 2 + 2); g.fillStyle = '#1b5f8f'; g.fillRect(a, M.rio - L + 3, l, L * 2 - 6); g.fillStyle = '#2f86b8'; g.fillRect(a, M.rio - L * 0.5, l, L); g.lineCap = 'round';
    for (let i = 0; i < l / 46; i++) { const k = (i * 0.618) % 1, q = a + ((i * 83 + v.f * (0.8 + k * 0.9)) % (l + 80)) - 40, u = M.rio + (k - 0.5) * (L * 2 - 22); g.strokeStyle = i % 3 ? 'rgba(160,220,245,.5)' : 'rgba(255,255,255,.75)'; g.lineWidth = i % 3 ? 5 : 4; g.beginPath(); g.moveTo(q, u); g.quadraticCurveTo(q + 13, u - 7 * conta.sin(v.f * 0.05 + i), q + 26, u); g.stroke(); } // a correnteza
    for (const f of M.faixas) {
      g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(f - P - 9, M.rio - L + 2, P * 2 + 18, L * 2 - 4); const n = 7, h = (L * 2 + 46) / n; g.fillStyle = INK; g.fillRect(f - P, M.rio - L - 26, P * 2, L * 2 + 52);
      for (let i = 0; i < n; i++) { const y = M.rio - L - 23 + i * h; g.fillStyle = ['#9c6a3a', '#8a5a30', '#a87443'][i % 3]; g.fillRect(f - P + 4, y + 1.5, P * 2 - 8, h - 3); g.fillStyle = 'rgba(255,230,180,.16)'; g.fillRect(f - P + 4, y + 1.5, P * 2 - 8, 3.5); g.fillStyle = 'rgba(40,20,8,.55)'; for (const d of [-1, 1]) g.fillRect(f + d * (P - 26) - 2.5, y + h / 2 - 2.5, 5, 5); }
      for (const d of [-1, 1]) { v.path('#d8a94a', (g) => g.roundRect(f + d * P - 8, M.rio - L - 32, 16, L * 2 + 64, 7), 7); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(f + d * P - 4, M.rio - L - 26, 4, L * 2 + 52); for (const e of [-1, 1]) v.path('#f0c766', (g) => g.arc(f + d * P, M.rio + e * (L + 27), 13, 0, TAU), 6); } // corrimãos dourados
    }
  });
  for (const s of v.setas ?? []) setas(v, sim, s);
}
function setas(v, sim, s) { // por onde a investida vai passar
  const M = sim.mapa, d = s.casa ? -1 : 1, T = v.T[s.team], f = M.faixas[s.faixa], u0 = M.rio - d * (M.longe - 70), P = [[M.meio + (f - M.meio) * 0.35, u0], [f, u0 + d * 60], [f, M.rio + d * (M.perto - 95)]], D = [0]; for (let i = 1; i < P.length; i++) D.push(D[i - 1] + conta.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  noMapa(v, (g) => { const n = 7; for (let i = 0; i < n; i++) { const k = (i / n + s.t * 0.55) % 1, r = k * D[2], j = r < D[1] ? 0 : 1, q = (r - D[j]) / (D[j + 1] - D[j]), x = P[j][0] + (P[j + 1][0] - P[j][0]) * q, y = P[j][1] + (P[j + 1][1] - P[j][1]) * q; g.save(); g.globalAlpha = clamp(Math.min(k * 6, (1 - k) * 6, s.t * 6, (s.dura - s.t) * 4)); g.translate(x, y); g.rotate(conta.atan2(P[j + 1][1] - P[j][1], P[j + 1][0] - P[j][0])); v.path(T.c, (g) => { g.moveTo(-20, -27); g.lineTo(6, -27); g.lineTo(28, 0); g.lineTo(6, 27); g.lineTo(-20, 27); g.lineTo(0, 0); }, 8); v.path(T.l, (g) => { g.moveTo(-10, -20); g.lineTo(3, -20); g.lineTo(20, 0); g.lineTo(12, 0); }, 0); g.restore(); } });
}
export function passarSetas(v, sim, dt) { if (v.setas) { for (const s of v.setas) s.t += dt; v.setas = v.setas.filter((s) => s.t < s.dura); } for (const h of [...sim.torres, ...sim.herois.filter((h) => h.tx === undefined)]) { v.vidas ??= {}; v.vidas[h.id] = (v.vidas[h.id] ?? 1) + (h.hp / h.max - (v.vidas[h.id] ?? 1)) * 0.07; } }

const aviso = () => (DEITADO ? { y: 745, z: 92 } : { y: 880, z: 72 }); // longe das pontes;
export function eventoPonte(v, e, sim) { // devolve true quando o aviso já foi desenhado aqui
  const T = v.T[e.team];
  if (e.type === 'pula') { v.burst(e.x, e.y - 40, 10, '#fff', 260, { s: 6, t: 0.5 }); return true; }
  if (e.type === 'pousa') { // o herói caiu no chão: agora é ele sozinho, ou os dois heróis no braço
    v.burst(e.x, e.y, 30, '#cfc4b5', 520, { s: 26, t: 0.9, g: -60, kind: 'dust' }); v.burst(e.x, e.y - 20, 26, T.c, 760, { s: 11, t: 0.7 }); v.rings.push({ x: e.x, y: e.y - 20, r: 20, v: 1000, a: 1.3, c: '#fff', w: 20 }, { x: e.x, y: e.y - 20, r: 10, v: 700, a: 1.2, c: T.c, w: 16 }); v.shake = 34; v.flash = 0.4;
    v.banner = { ...(e.duelo ? { s: 'Herói contra herói!', c: '#fff', sub: 'Quem cair, perde!', subC: '#ffd35a' } : { s: `${T.name} sozinho!`, c: T.c, sub: 'Um herói contra um exército!', subC: '#fff' }), t: 0, life: 1.7, ...aviso() }; return true;
  }
  if (e.type === 'investida') { (v.setas ??= []).push({ ...e, t: 0, dura: 2.3 }); v.rings.push({ x: e.x, y: e.y - 20, r: 30, v: 620, a: 1.1, c: T.c, w: 14 }); v.shake = Math.max(v.shake, 9); if (!v.banner?.sub) v.banner = { s: `Investida ${DELES[v.id(e.team)]}!`, c: T.c, t: 0, life: 1.15, ...aviso() }; }
  else if (e.type === 'racha' && !e.guarda) return false;
  else if (e.type === 'racha') { v.burst(e.x, e.y - 80, 18, '#aaa5b8', 460, { s: 9, t: 0.7 }); v.shake = Math.max(v.shake, 9); }
  else if (e.type === 'desaba') { v.burst(e.x, e.y - 60, 34, '#aaa5b8', 700, { s: 12, t: 0.9 }); v.burst(e.x, e.y - 30, 16, '#5a5566', 280, { s: 32, t: 1.2, g: -90, kind: 'dust' }); v.shake = Math.max(v.shake, 18); }
  else if (e.type === 'torrecai' && e.guarda) {
    const casa = sim.dupla.indexOf(e.team), uma = sim.guardas[casa].filter((g) => !g.vivo).length === 1; v.burst(e.x, e.y - 70, 46, '#aaa5b8', 760, { s: 12, t: 1 }); v.burst(e.x, e.y - 70, 24, T.c, 680, { s: 10, t: 0.8 }); v.burst(e.x, e.y - 30, 20, '#5a5566', 300, { s: 32, t: 1.2, g: -90, kind: 'dust' }); v.rings.push({ x: e.x, y: e.y - 40, r: 20, v: 900, a: 1.2, c: T.c, w: 16 });
    v.shake = 24; v.flash = 0.35; v.banner = { s: `Caiu a guarda ${DELA[v.id(e.team)]}!`, c: T.c, sub: uma ? 'A torre principal está aberta!' : 'Só resta a principal!', subC: '#fff', t: 0, life: 1.7, ...aviso() };
  } else return false; return true;
}

function cadeado(v, x, y, s) { const g = v.g; g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = INK; g.lineWidth = 13; g.beginPath(); g.arc(0, -8, 11, Math.PI, 0); g.stroke(); g.strokeStyle = '#e8e3f2'; g.lineWidth = 6; g.stroke(); v.path('#ffd35a', (g) => g.roundRect(-17, -8, 34, 27, 6), 6); g.fillStyle = INK; g.beginPath(); g.arc(0, 5, 4.5, 0, TAU); g.fill(); g.restore(); }
export function vidaPontes(v, sim) { // por cima dos soldados, para nunca sumir atrás deles
  if (v.winAt) return; const g = v.g; for (const h of sim.torres) if (h.vivo) {
    const T = v.T[h.team], pr = h.faixa < 0, w = pr ? 168 : 122, a = pr ? 28 : 24, x = h.tx - w / 2, y = h.ty + 2, r = clamp(h.hp / h.max), pisca = r < 0.25 && v.f % 20 < 10; v.path('#1d1924', (g) => g.roundRect(x - 3, y, w + 6, a, 7), 7); g.fillStyle = '#fff'; g.fillRect(x, y + 3, w * clamp(v.vidas?.[h.id] ?? 1), a - 6); g.fillStyle = pisca ? '#fff' : T.c; g.fillRect(x, y + 3, w * r, a - 6);
    v.label(String(Math.max(1, Math.ceil(h.hp))), h.tx, y + a / 2 + 1, pr ? 29 : 25, '#fff'); if (pr && !sim.aberta(h.casa)) cadeado(v, x - 6, y + a / 2 - 2, 0.86); }
  for (const h of sim.herois) if (h.vivo && h.tx === undefined && h.state !== 'salto') { const T = v.T[h.team], w = 132, x = h.x - w / 2, y = h.y - 196, r = clamp(h.hp / h.max); v.path('#1d1924', (g) => g.roundRect(x - 3, y, w + 6, 22, 7), 7); g.fillStyle = '#fff'; g.fillRect(x, y + 3, w * clamp(v.vidas?.[h.id] ?? 1), 16); g.fillStyle = r < 0.25 && v.f % 20 < 10 ? '#fff' : T.c; g.fillRect(x, y + 3, w * r, 16); }
}
export function hudPontes(v, sim) { // de cada lado: a cor, quantos soldados, a principal (com cadeado enquanto as guardas protegem) e as duas guardas
  const g = v.g, bw = 470, gap = 36, x0 = (W - bw * 2 - gap) / 2, y = 176; sim.dupla.forEach((i, c) => {
    const T = v.T[i], x = x0 + c * (bw + gap), h = sim.herois[c], m = c ? -1 : 1, lx = (d) => (c ? x + bw - d : x + d), barra = (h, d, y, w, a) => { const X = c ? lx(d) - w : lx(d); v.path('#1d1924', (g) => g.roundRect(X, y, w, a, 7), 8); const l = w - 6, k = clamp(h.hp / h.max), q = clamp(v.vidas?.[h.id] ?? 1), de = (z) => (c ? X + 3 + l * (1 - z) : X + 3); g.fillStyle = '#fff'; g.fillRect(de(q), y + 3, l * q, a - 6); g.fillStyle = T.c; g.fillRect(de(k), y + 3, l * k, a - 6); };
    v.label(T.name, lx(108), y, 60, T.c, { align: c ? 'right' : 'left' }); g.save(); g.translate(lx(bw - 92), y - 4); g.scale(0.42, 0.42); emblema(v, T, i, 'escudo'); g.restore(); v.label(String(sim.vivos[i]), lx(bw - 36), y, 54, '#fff'); medalha(v, i, lx(48), y + 30, h.poder, T.c);
    barra(h, 108, y + 38, bw - 108, 34); if (h.vivo) v.label(String(Math.ceil(h.hp)), lx(108 + (bw - 108) / 2), y + 56, 34, '#fff'); if (!sim.aberta(c)) cadeado(v, lx(bw - 26), y + 56, 0.95);
    if (sim.desceu[c]) { v.label(!h.vivo ? 'caiu' : sim.desceu[1 - c] ? 'duelo final!' : 'lutando sozinho!', lx(108 + (bw - 108) / 2), y + 99, 34, h.vivo ? '#ffd35a' : '#ff7a86'); return; }
    sim.guardas[c].forEach((t, k) => { const w = (bw - 108 - 14) / 2, d = 108 + (c ? 1 - k : k) * (w + 14); g.save(); if (!t.vivo) g.globalAlpha = 0.45; barra(t, d, y + 86, w, 24); g.restore(); v.label(t.vivo ? 'guarda' : 'caiu', lx(d + w / 2), y + 99, 25, t.vivo ? '#fff' : '#ff7a86'); });
  });
}
