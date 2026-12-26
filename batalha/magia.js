// Desenho do "Mago contra mago": os dois magos, as esferas, os raios, os meteoros e o duelo de raios.
import { W, FPS, ARENA } from './sim.js';
import { MAGIA } from './magos.js';
import { soldado } from './exercito.js';
import { simbolo, COR } from './brasoes.js';
const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, ease = (t) => 1 - Math.pow(1 - clamp(t), 3), E = 1.16, num = (v) => String(v).replace('.', ',');
export const ponta = (w) => [w.x + w.face * 92 * E, w.y - 170 * E]; // a pedra do cajado, de braço esticado

export function mago(v, w, sim) {
  const g = v.g, T = v.T[w.team], s = w.state, anda = s === 'run', sp = Math.hypot(w.vx, w.vy); let sobe = 6 + Math.sin(v.f * 0.07 + w.team) * 5; // flutua um pouco
  if (s === 'win') w.pulo = sobe = Math.abs(Math.sin(v.f * 0.13)) * 34 * (1 - (w.calma ?? 0));
  g.fillStyle = 'rgba(0,0,0,.42)'; g.beginPath(); g.ellipse(w.x, w.y, 54 - sobe * 0.4, 16, 0, 0, TAU); g.fill(); v.halo(w.x, w.y - 70, 175, T.c, s === 'conjura' || s === 'duelo' ? 0.65 : 0.4);
  const mira = ['conjura', 'duelo', 'especial', 'win'].includes(s), k = s === 'conjura' ? lerp(1.2, 2.2, ease(w.st / 0.16)) : mira ? 2.2 : (w.walk ?? 0) * 0.95 % 6; w.walk = (w.walk ?? 0) + sp / 2600;
  const boneco = () => { v.magico = COR[w.team]; soldado(v, T, sim.cores?.[w.team] ?? w.team, 'mago', mira ? 'ataque' : 'anda', mira ? k : anda || s === 'stun' ? k * 6 % 6 : 0); v.magico = null; };
  g.save(); g.translate(w.x, w.y - sobe); g.scale(w.face * E, E); g.rotate(s === 'stun' ? -0.3 : s === 'duelo' ? 0.06 + Math.sin(v.f * 1.3) * 0.02 : sp / 3400);
  if (w.hurt > 0.05) {
    if (!v.tmp) { v.tmp = new OffscreenCanvas(280, 300); v.tg = v.tmp.getContext('2d'); } const t = v.tg; t.clearRect(0, 0, 280, 300); t.save(); t.translate(140, 270); v.g = t; boneco(); t.globalCompositeOperation = 'source-atop'; t.globalAlpha = w.hurt * 0.85; t.fillStyle = '#fff'; t.fillRect(-140, -270, 280, 300); t.restore(); v.g = g; g.drawImage(v.tmp, -140, -270);
  } else boneco();
  g.restore();
  if (s === 'conjura' && w.st < MAGIA.prepara) { const [x, y] = ponta(w), q = w.st / MAGIA.prepara; v.halo(x, y - sobe, 130 * q, COR[w.team][0], 1); }
}
export function chaoMagico(v, sim) { // alvo do meteoro, pintado no chão
  const g = v.g; for (const m of sim.meteoros) { const k = clamp(m.t / MAGIA.meteoro.aviso), R = MAGIA.meteoro.raio, c = v.T[m.team].c; g.save(); g.translate(m.x, m.y); g.globalAlpha = 0.22 + 0.2 * k; g.fillStyle = c; g.beginPath(); g.arc(0, 0, R * k, 0, TAU); g.fill(); g.globalAlpha = 0.95; g.strokeStyle = c; g.lineWidth = 7; g.setLineDash([26, 15]); g.lineDashOffset = -v.f * 2; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.stroke(); g.restore(); }
}
function bola(v, x, y, r, team, gira) { // bola de energia com o símbolo da cor dentro
  const g = v.g, [a, b] = COR[team], p = 1 + Math.sin(v.f * 0.5 + x * 0.01) * 0.07; v.halo(x, y, r * 3.2, v.T[team].c, 0.95); v.path(v.T[team].c, (g) => g.arc(x, y, r * p, 0, TAU), 6); g.globalAlpha = 0.85; v.path(b, (g) => g.arc(x, y, r * 0.72 * p, 0, TAU), 0); g.globalAlpha = 1; g.save(); g.translate(x, y); g.rotate(gira); const s = r / 46; g.scale(s, s); simbolo(v, team, 6); g.restore(); return a;
}
export function noAr(v, sim) {
  const g = v.g;
  for (const e of sim.esferas) { // esfera com rastro
    const c = v.T[e.team].c, a = Math.atan2(e.vy, e.vx), y = e.y - 62; g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 7; i > 0; i--) { g.globalAlpha = 0.34 * (1 - i / 8); g.fillStyle = c; g.beginPath(); g.arc(e.x - Math.cos(a) * i * 17, y - Math.sin(a) * i * 17, 30 * (1 - i / 9), 0, TAU); g.fill(); } g.restore();
    g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(e.x, e.y, 26, 9, 0, 0, TAU); g.fill(); bola(v, e.x, y, 30, e.team, v.f * 0.12);
  }
  for (const m of sim.meteoros) { const k = clamp(m.t / MAGIA.meteoro.aviso), q = k * k, x = m.x + (1 - q) * 330, y = m.y - (1 - q) * 1150; if (k < 0.12) continue; g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 9; i > 0; i--) { g.globalAlpha = 0.4 * (1 - i / 10); g.fillStyle = i % 2 ? v.T[m.team].c : COR[m.team][1]; g.beginPath(); g.arc(x + i * 11, y - i * 38, 62 * (1 - i / 12), 0, TAU); g.fill(); } g.restore(); bola(v, x, y, 58, m.team, v.f * 0.2); }
}
function feixe(v, p, q, c, k, sem) { // raio grosso e tremido entre dois pontos
  const g = v.g, L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = -(q[1] - p[1]) / L, ny = (q[0] - p[0]) / L, n = Math.max(2, Math.round(L / 46)); g.save(); g.globalCompositeOperation = 'lighter'; g.lineJoin = g.lineCap = 'round';
  for (const [w, cor, al, amp, s] of [[74, c, 0.3, 5, 0], [40, c, 0.75, 9, 1], [17, '#ffffff', 1, 11, 1], [6, '#ffffff', 0.9, 44, 2], [6, c, 1, 52, 3]]) { g.strokeStyle = cor; g.globalAlpha = al; g.lineWidth = w * k; g.beginPath(); g.moveTo(...p); for (let i = 1; i < n; i++) { const z = Math.sin(i * 12.99 + (v.f >> 1) * 7.7 + s * 31 + sem) * amp, u = i / n; g.lineTo(lerp(p[0], q[0], u) + nx * z, lerp(p[1], q[1], u) + ny * z); } g.lineTo(...q); g.stroke(); } g.restore();
}
export function dueloDeRaios(v, sim) {
  const D = sim.duelo; v.sombra = clamp((v.sombra ?? 0) + (D ? 0.08 : -0.08)); const g = v.g; if (v.sombra > 0) { g.globalAlpha = 0.5 * v.sombra; g.fillStyle = '#07050c'; g.fillRect(ARENA.x, ARENA.y, ARENA.w, ARENA.h); g.globalAlpha = 1; } if (!D) return;
  const a = sim.warriors[D.a], b = sim.warriors[D.b], p = ponta(a), q = ponta(b), m = [lerp(p[0], q[0], D.m), lerp(p[1], q[1], D.m)], k = ease(D.t / 0.2) * (1 + Math.sin(v.f * 0.9) * 0.08); for (const w of [a, b].sort((x, y) => x.y - y.y)) mago(v, w, sim);
  feixe(v, p, m, v.T[D.a].c, k, 0); feixe(v, q, m, v.T[D.b].c, k, 9); const r = (74 + Math.sin(v.f * 0.7) * 12) * k; v.halo(m[0], m[1], r * 3.4, '#ffffff', 0.8); v.halo(m[0], m[1], r * 4.4, v.T[D.m > 0.5 ? D.a : D.b].c, 0.7);
  v.path('#fff', (g) => { for (let i = 0; i < 22; i++) { const u = (i / 22) * TAU + v.f * 0.07, R = r * (i % 2 ? 0.55 : 1 + 0.18 * Math.sin(v.f + i * 5)); g.lineTo(m[0] + Math.cos(u) * R, m[1] + Math.sin(u) * R); } }, 0);
  if (v.f % 2) { v.burst(m[0], m[1], 3, v.T[D.a].c, 620, { s: 8, t: 0.5 }); v.burst(m[0], m[1], 3, v.T[D.b].c, 620, { s: 8, t: 0.5 }); } v.shake = Math.max(v.shake, 7);
}
export function eventoMagico(v, e, sim) { // devolve true se o evento é daqui
  const T = v.T[e.team];
  switch (e.type) {
    case 'esfera': v.burst(e.x, e.y - 60, 5, T.l, 260, { s: 6, t: 0.3 }); return true;
    case 'estouro': v.burst(e.x, e.y - 20, 18, T.c, 560, { s: 11, t: 0.5 }); v.burst(e.x, e.y - 20, 6, '#ffffff', 420, { s: 6, t: 0.35 }); v.rings.push({ x: e.x, y: e.y, r: e.r * 0.35, v: e.r * 5, a: 1, c: T.c, w: 16 }); v.shake = Math.max(v.shake, 5); return true;
    case 'relampago': { const w = sim.warriors[e.team], [x, y] = ponta(w), P = Array.from({ length: 6 }, (_, i) => [lerp(x, e.x1, i / 5), lerp(y, e.y1, i / 5)]); v.bolts.push({ p: P, c: T.c, t: 0 }, { p: P, c: T.l, t: 0.05 }); v.burst(e.x1, e.y1, 14, T.l, 560, { s: 7, t: 0.4 }); v.flash = Math.max(v.flash, 0.1); v.shake = Math.max(v.shake, 8); return true; }
    case 'choquemagia': v.burst(e.x, e.y - 50, 22, T.c, 800, { s: 11, t: 0.6 }); v.burst(e.x, e.y - 50, 22, v.T[e.victim].c, 800, { s: 11, t: 0.6 }); v.rings.push({ x: e.x, y: e.y - 50, r: 20, v: 900, a: 1.1, c: '#ffffff', w: 16 }); v.shake = Math.max(v.shake, 14); return true;
    case 'impacto': v.burst(e.x, e.y - 20, 40, T.c, 900, { s: 14, t: 0.8 }); v.burst(e.x, e.y, 14, '#cfc4b5', 320, { s: 26, t: 0.8, g: -80, kind: 'dust' }); v.rings.push({ x: e.x, y: e.y, r: e.r * 0.4, v: e.r * 6, a: 1.2, c: T.c, w: 24 }); v.shake = Math.max(v.shake, 20); v.flash = Math.max(v.flash, 0.16); return true;
    case 'teleporte': for (const [x, y] of [[e.x, e.y], [e.x1, e.y1]]) { v.burst(x, y - 70, 18, T.l, 380, { s: 8, t: 0.5, g: -200 }); v.rings.push({ x, y: y - 60, r: 90, v: -160, a: 1, c: T.c, w: 14 }); } return true;
    case 'atinge': v.burst(e.x, e.y, 20, v.T[e.victim].c, 620, { a: e.a, s: 8, t: 0.5 }); v.text('Tonto!', e.x, e.y - 160, '#fff1b0', 60, { life: 0.8 }); v.shake = Math.max(v.shake, 12); return true;
    case 'duelo': v.banner = { s: 'Duelo de raios!', c: '#ffffff', t: 0, life: 1.5 }; v.flash = 0.35; return true;
    case 'duelofim': v.burst(e.x, e.y - 40, 70, T.c, 1100, { s: 14, t: 1 }); v.burst(e.x, e.y - 40, 24, '#ffffff', 800, { s: 8, t: 0.6 }); v.rings.push({ x: e.x, y: e.y, r: 30, v: 1300, a: 1.4, c: T.c, w: 28 }); v.shake = 34; v.flash = 0.55; v.banner = { s: T.name + ' venceu o duelo!', c: T.c, t: 0, life: 1.4 }; return true;
    case 'faltamchao': v.banner = { s: `Só falta ${e.n}% do chão!`, c: '#ffffff', sub: e.dif ? `${T0(v, e.lider)} na frente por ${e.dif}%` : 'Tudo empatado!', subC: e.dif ? v.T[e.lider].c : '#ffd35a', t: 0, life: 1.6 }; return true;
    case 'chama': return true;
  }
  return false;
}
const T0 = (v, t) => v.T[t].name;
export function hudMagos(v, sim, medalha) { // quanto do chão é de cada um, e quanto ainda está livre
  const g = v.g, bw = 470, gap = 36, x0 = (W - bw * 2 - gap) / 2, y = 204, L = bw * 2 + gap, [a, b] = sim.dupla, N = sim.total, q = sim.campo, casas = Math.abs(q[a] - q[b]) < 20 ? 100 : 10, pc = (t) => (sim.over === null ? sim.kills[t] : num(Math.round((q[t] / N) * 100 * casas) / casas)) + '%';
  sim.dupla.forEach((i, c) => { const T = v.T[i], x = x0 + c * (bw + gap); v.label(T.name, x + 2, y, 60, T.c, { align: 'left' }); v.label(pc(i), x + bw - 4, y - 4, sim.over === null ? 84 : 66, q[i] >= q[c ? a : b] ? '#fff' : '#ffb0b0', { align: 'right' }); });
  v.cabos = [a, b].map((t, i) => lerp(v.cabos?.[i] ?? 0, q[t] / N, 0.14)); const [p, r] = v.cabos.map((k) => k * (L - 6)); v.path('#1d1924', (g) => g.roundRect(x0, y + 44, L, 36, 8), 8); g.fillStyle = '#5b5468'; g.fillRect(x0 + 3, y + 47, L - 6, 30); g.fillStyle = v.T[a].c; g.fillRect(x0 + 3, y + 47, p, 30); g.fillStyle = v.T[b].c; g.fillRect(x0 + L - 3 - r, y + 47, r, 30); v.path('#fff', (g) => g.roundRect(W / 2 - 3, y + 38, 6, 48, 3), 5); // a marca do meio: quem passar dela ganhou
  if (v.winAt) return; sim.dupla.forEach((i, c) => medalha(v, i, c ? x0 + L - 50 : x0 + 50, 340, sim.warriors[i].poder, v.T[i].c));
  const f = Math.ceil((sim.restam / N) * 100), fim = f <= 15; g.save(); g.translate(W / 2, 336); v.path('#4c4657', (g) => g.roundRect(-250, -40, 500, 80, 16)); v.path('#1d1924', (g) => g.roundRect(-240, -31, 480, 62, 11), 0); v.label(!f ? 'Último lance!' : f === 1 ? 'Falta 1% do chão' : `Faltam ${f}% do chão`, 0, 2, 50, fim ? '#ff4354' : '#fff', { lw: 0.01 }); g.restore();
}
