// Os símbolos de cada cor (fogo, cruz, árvore, meia-lua): no escudo e no golpe especial.
import { NOMES, CENA } from './especial.js';
import { W, ARENA } from './sim.js';
const TAU = Math.PI * 2, INK = '#0c0a10', clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (t) => 1 - Math.pow(1 - clamp(t), 3), back = (t) => { t = clamp(t) - 1; return 1 + 2.7 * t * t * t + 1.7 * t * t; };
const chama = (k) => (g) => { g.moveTo(-2 * k, 30 * k); g.bezierCurveTo(-26 * k, 28 * k, -27 * k, 2 * k, -14 * k, -10 * k); g.quadraticCurveTo(-13 * k, 0, -6 * k, 1 * k); g.bezierCurveTo(-13 * k, -16 * k, 0, -22 * k, 0, -36 * k); g.bezierCurveTo(14 * k, -26 * k, 11 * k, -14 * k, 14 * k, -8 * k); g.quadraticCurveTo(18 * k, -10 * k, 18 * k, -16 * k); g.bezierCurveTo(32 * k, 2 * k, 24 * k, 29 * k, -2 * k, 30 * k); };
const lua = (g) => { g.arc(0, 0, 27, 0.22 * Math.PI, 1.62 * Math.PI); g.bezierCurveTo(-13, -14, -9, 17, 17, 17); };
export function simbolo(v, team, lw = 5, aco = false) { // centrado em (0,0), uns 60 de altura
  const g = v.g;
  if (team === 0) { v.path(aco ? '#fff' : '#ff9a1f', chama(1), lw); g.save(); g.translate(0, 9); v.path(aco ? '#bfeaff' : '#fff0a0', chama(0.52), 0); g.restore(); }
  else if (team === 1) v.path('#fff', (g) => { g.moveTo(-6, -32); g.lineTo(6, -32); g.lineTo(6, -13); g.lineTo(23, -13); g.lineTo(23, -1); g.lineTo(6, -1); g.lineTo(6, 32); g.lineTo(-6, 32); g.lineTo(-6, -1); g.lineTo(-23, -1); g.lineTo(-23, -13); g.lineTo(-6, -13); }, lw);
  else if (team === 2) { v.path('#7a4a26', (g) => { g.moveTo(-5, 4); g.lineTo(5, 4); g.quadraticCurveTo(5, 22, 13, 31); g.lineTo(-13, 31); g.quadraticCurveTo(-5, 22, -5, 4); }, lw); v.path(aco ? '#fff' : '#d8ffb8', (g) => { g.moveTo(-14, 10); g.arc(-15, -2, 12, 0.5 * Math.PI, 1.4 * Math.PI); g.arc(-9, -18, 12, 0.9 * Math.PI, 1.6 * Math.PI); g.arc(7, -21, 12, 1.2 * Math.PI, 0.05 * Math.PI); g.arc(15, -3, 13, 1.65 * Math.PI, 0.5 * Math.PI); }, lw); }
  else if (team === 5) { v.path('#efe9ff', (g) => { g.moveTo(-14, 30); g.lineTo(-15, 14); g.bezierCurveTo(-36, 6, -30, -32, 0, -32); g.bezierCurveTo(30, -32, 36, 6, 15, 14); g.lineTo(14, 30); }, lw); g.fillStyle = INK; for (const x of [-11, 11]) { g.beginPath(); g.ellipse(x, -4, 7.5, 9, 0, 0, TAU); g.fill(); } g.beginPath(); g.moveTo(0, 5); g.lineTo(-4, 13); g.lineTo(4, 13); g.fill(); for (const x of [-7, 0, 7]) g.fillRect(x - 1.5, 20, 3, 10); } // caveira
  else v.path(aco ? '#fff' : '#fffbe6', lua, lw);
}

export const COR = [['#ff7a1a', '#ffd23a'], ['#6fb4ff', '#ffffff'], ['#3fd06a', '#d8ffb8'], ['#ffc928', '#fffbe6'], null, ['#8a3dff', '#e3d2ff']];
export function aoEspecial(v, e, solta) { // recebe os eventos 'especial' e 'solta'
  v.golpes = (v.golpes ?? []).filter((x) => x.team !== e.team || x.solta); v.golpes.push({ ...e, solta, t: 0, dura: solta ? 0.95 : 0.8 });
  const [a, b] = COR[v.id(e.team)]; if (!solta) return;
  v.shake = 30; v.flash = Math.max(v.flash, 0.35); v.rings.push({ x: e.x, y: e.y - 30, r: 30, v: 1050, a: 1, c: a, w: 22 }, { x: e.x, y: e.y - 30, r: 10, v: 760, a: 1, c: b, w: 12 });
  v.burst(e.x, e.y - 40, 34, a, 900, { s: 10, t: 0.7 }); v.burst(e.x, e.y - 40, 20, b, 700, { s: 6, t: 0.6 }); v.burst(e.x, e.y, 12, '#cfc4b5', 360, { s: 26, t: 0.8, g: -60, kind: 'dust' });
}
export function passar(v, dt) { if (!v.golpes) return; for (const x of v.golpes) x.t += dt; v.golpes = v.golpes.filter((x) => x.t < x.dura); v.escuro = clamp((v.escuro ?? 0) + (v.golpes.some((x) => !x.solta) ? 9 : -4) * dt); }
export function noChao(v) { for (const x of v.golpes ?? []) if (x.solta) GOLPE[v.id(x.team)](v, x); } // por baixo dos bonecos
export function carregando(v, sim, area) { // a luta para e escurece: só quem vai soltar o golpe fica aceso
  const g = v.g; if (v.escuro > 0) { g.globalAlpha = 0.66 * v.escuro; g.fillStyle = '#07050c'; g.fillRect(area.x, area.y, area.w, area.h); g.globalAlpha = 1; }
  for (const x of v.golpes ?? []) {
    const w = sim.herois?.find((h) => h.team === x.team) ?? sim.warriors[x.team], [a, b] = COR[v.id(x.team)]; if (x.solta) { if (x.t < 0.7) nome(v, x, 1 - clamp((x.t - 0.5) * 5)); continue; } if (!w.alive) continue; const k = clamp(x.t / 0.5), cy = w.y - 60;
    v.halo(w.x, cy, 160 + 190 * k, a, 0.9); g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.5 * k; g.fillStyle = a; g.translate(w.x, cy);
    for (let i = 0; i < 10; i++) { const q = (i / 10) * TAU + v.f * 0.035; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(q - 0.09) * 330 * k, Math.sin(q - 0.09) * 330 * k); g.lineTo(Math.cos(q + 0.09) * 330 * k, Math.sin(q + 0.09) * 330 * k); g.fill(); } g.restore();
    g.fillStyle = b; for (let i = 0; i < 14; i++) { const q = i * 2.4, r = 260 * (1 - ((x.t * 2.2 + i * 0.137) % 1)); g.beginPath(); g.arc(w.x + Math.cos(q) * r, cy + Math.sin(q) * r, 6, 0, TAU); g.fill(); }
    v.boneco(w, sim); g.save(); if (w.tx) g.translate(w.x + w.dir * 175, w.y - 60); else g.translate(w.x, w.y - (sim.magos ? 320 : 262 * (w.porte ? 1.38 : 1))); const s = 2.1 * back(x.t / 0.22); g.scale(s, s); simbolo(v, v.id(x.team), 4); g.restore(); nome(v, x, 1);
  }
}
function nome(v, x, a) { const g = v.g, s = x.solta ? 1 : 0.7 + 0.3 * back(x.t / 0.2); g.save(); g.globalAlpha = a; g.translate(clamp(x.x, 290, W - 290), x.y - 385 < ARENA.y + (v.banner ? 310 : 160) ? x.y + 95 : x.y - 385 * (v.sim?.warriors[x.team]?.porte ? 1.15 : 1)); g.scale(s, s); v.label(NOMES[v.id(x.team)], 0, 0, 92, COR[v.id(x.team)][1]); g.restore(); }

const GOLPE = [
  (v, x) => { // roda de labaredas que se abre
    const k = x.t / x.dura, R = x.raio * ease(k * 1.7), some = clamp((1 - k) * 2.2), g = v.g; v.halo(x.x, x.y - 20, R * 1.25, '#ff5a1a', 0.85 * some);
    for (const [n, r, s] of [[16, 1, 2.1], [11, 0.62, 1.7]]) for (let i = 0; i < n; i++) { const q = (i / n) * TAU + r, t = s * some * (0.85 + 0.25 * Math.sin(v.f * 0.6 + i * 2)); g.save(); g.translate(x.x + Math.cos(q) * R * r, x.y + Math.sin(q) * R * r * 0.86 - 30 * t * 0.6); g.scale(t, t * 1.15); simbolo(v, 0, 3); g.restore(); }
  },
  (v, x) => { // uma cruz de luz do tamanho do golpe
    const k = x.t / x.dura, R = x.raio * 1.18 * ease(k * 2.2), some = clamp((1 - k) * 1.8), g = v.g; v.halo(x.x, x.y - 20, R, '#3d8bff', 0.9 * some); g.save(); g.translate(x.x, x.y - 20); g.globalCompositeOperation = 'lighter';
    for (const [larg, c, al] of [[150, '#2f6fe0', 0.5], [92, '#7fbaff', 0.7], [40, '#ffffff', 0.95]]) { g.globalAlpha = al * some; g.fillStyle = c; const l = larg * (0.35 + 0.65 * some) / 2; g.fillRect(-l, -R, l * 2, R * 2); g.fillRect(-R, -l, R - l, l * 2); g.fillRect(l, -l, R - l, l * 2); } g.restore();
  },
  (v, x) => { // raízes rasgam o chão e uma árvore cresce no meio
    const k = x.t / x.dura, R = x.raio * 1.05 * ease(k * 2) * (k > 0.75 ? 1 - (k - 0.75) * 1.6 : 1), some = clamp((1 - k) * 4), g = v.g; v.halo(x.x, x.y - 20, R, '#2fd873', 0.7 * some); g.save(); g.globalAlpha = some; g.translate(x.x, x.y); g.lineCap = 'round';
    for (let i = 0; i < 11; i++) { const q = (i / 11) * TAU + 0.2, n = 9, P = Array.from({ length: n + 1 }, (_, j) => { const r = (R * j) / n, a = q + Math.sin(j * 1.1 + i * 1.7) * 0.13; return [Math.cos(a) * r, Math.sin(a) * r * 0.9]; });
      for (const [ex, c] of [[8, INK], [0, i % 2 ? '#8a5630' : '#6e4122']]) for (let j = 0; j < n; j++) { g.strokeStyle = c; g.lineWidth = 26 * (1 - j / n) + 5 + ex; g.beginPath(); g.moveTo(...P[j]); g.lineTo(...P[j + 1]); g.stroke(); }
      for (const j of [4, 6, 9]) { g.save(); g.translate(...P[j]); g.rotate(q + (j % 2 ? 1 : -1)); v.path(j === 6 ? '#8cf08a' : '#2fbf5e', (g) => { g.moveTo(0, 0); g.quadraticCurveTo(14, -18, 38, 0); g.quadraticCurveTo(14, 18, 0, 0); }, 4); g.restore(); } } g.restore();
    g.save(); g.globalAlpha = some; g.translate(x.x, x.y - 70 * 3 * ease(k * 2) * 0.55); const s = 4.4 * ease(k * 2.2); g.scale(s, s); simbolo(v, 2, 3); g.restore();
  },
  (v, x) => { // três luas giram cortando tudo em volta
    const k = x.t / x.dura, R = x.raio * 0.86 * ease(k * 2), some = clamp((1 - k) * 3), g = v.g; v.halo(x.x, x.y - 30, R * 1.3, '#ffc928', 0.7 * some); g.save(); g.translate(x.x, x.y - 30);
    for (let i = 0; i < 3; i++) { const q = k * 8.5 + (i * TAU) / 3; g.save(); g.globalCompositeOperation = 'lighter'; for (let j = 0; j < 9; j++) { g.globalAlpha = some * 0.6 * (1 - j / 9); g.strokeStyle = j < 4 ? '#fffbe6' : '#ffc928'; g.lineWidth = 58 * (1 - j / 10); g.beginPath(); g.arc(0, 0, R, q - (j + 1) * 0.15, q - j * 0.15); g.stroke(); } g.restore();
      g.save(); g.globalAlpha = some; g.translate(Math.cos(q) * R, Math.sin(q) * R); g.rotate(q + Math.PI * 1.35 + k * 6); g.scale(3, 3); simbolo(v, 3, 3); g.restore(); } g.restore();
  },
  null,
  (v, x) => { // a noite toma o chão e espadas de sombra saem da terra
    const k = x.t / x.dura, R = x.raio * ease(k * 2.1), some = clamp((1 - k) * 2.6), g = v.g; g.save(); g.globalAlpha = 0.75 * some; g.fillStyle = '#0b0416'; g.beginPath(); g.ellipse(x.x, x.y, R, R * 0.82, 0, 0, TAU); g.fill(); g.restore(); v.halo(x.x, x.y - 20, R * 1.2, '#7a2fff', 0.8 * some);
    for (const [n, r, s] of [[12, 0.94, 1], [8, 0.55, 1.25]]) for (let i = 0; i < n; i++) { const q = (i / n) * TAU + r * 3, sobe = ease(clamp((k - (1 - r) * 0.1) * 5)) * some, X = x.x + Math.cos(q) * R * r, Y = x.y + Math.sin(q) * R * r * 0.82, h = 150 * s * sobe; if (h < 3) continue; v.path(i % 2 ? '#8a3dff' : '#c9a6ff', (g) => { g.moveTo(X - 15 * s, Y); g.lineTo(X - 11 * s, Y - h * 0.72); g.lineTo(X + Math.cos(q) * 12, Y - h); g.lineTo(X + 11 * s, Y - h * 0.72); g.lineTo(X + 15 * s, Y); }, 5); }
  },
];
export function barraPoder(v, team, x, y, w, h, p, cor) { // enche até o golpe especial; cheia, pisca
  const g = v.g, cheia = p >= 100, k = clamp(p / 100); g.fillStyle = '#1d1924'; g.fillRect(x - 3, y - 3, w + 6, h + 6); g.fillStyle = '#4a4157'; g.fillRect(x, y, w, h); g.fillStyle = cheia ? (v.f % 14 < 7 ? '#fff' : cor) : cor; g.fillRect(x, y, w * k, h);
}
export function medalha(v, team, x, y, p, cor) { // roguelike: o símbolo com o poder enchendo em volta
  const g = v.g, cheia = p >= 100, s = cheia ? 1.06 + 0.06 * Math.sin(v.f * 0.4) : 1; if (cheia) v.halo(x, y, 95, cor, 0.8); g.save(); g.translate(x, y); g.scale(s, s); v.path('#1d1924', (g) => g.arc(0, 0, 46, 0, TAU), 6);
  g.lineCap = 'butt'; g.lineWidth = 10; g.strokeStyle = '#4a4157'; g.beginPath(); g.arc(0, 0, 38, 0, TAU); g.stroke(); g.strokeStyle = cheia ? '#fff' : cor; g.beginPath(); g.arc(0, 0, 38, -TAU / 4, -TAU / 4 + TAU * clamp(p / 100)); g.stroke(); g.scale(0.72, 0.72); simbolo(v, team, 5); g.restore();
}
