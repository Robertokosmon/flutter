// Balões que mudam de forma com a emoção: fala, grito, sussurro, medo e o balão escuro dos vilões. As palavras entre *asteriscos* saem maiores e coloridas.
import { W } from '../sim.js';
const TAU = Math.PI * 2, INK = '#0c0a10', FONT = 'Germania One', clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), back = (t) => { t = clamp(t) - 1; return 1 + 2.7 * t * t * t + 1.7 * t * t; };
export const TIPOS = { // letra, palavra forte, fundo, cor do texto (null: a cor escura de quem fala)
  fala: { z: 60, forte: 1.18, fundo: '#fff' }, grito: { z: 76, forte: 1.28, fundo: '#fff7d6' }, sussurro: { z: 52, forte: 1.1, fundo: '#e9e6f2', texto: '#4b4560' },
  medo: { z: 58, forte: 1.12, fundo: '#dff1ff' }, vilao: { z: 60, forte: 1.2, fundo: '#2a0d1f', texto: '#ffd9ea' }, golpe: { z: 82, forte: 1.35, fundo: '#2a0d1f', texto: '#fff' },
};
export const limpa = (s) => s.replace(/\*/g, '');
export const dura = (s) => Math.max(1.45, 0.85 + limpa(s).length * 0.05); // tempo para ler sem pressa
function linhas(g, b, E) { // quebra em linhas e guarda o lugar de cada palavra
  const L = [[]]; let l = 0; b.larg = 0; let forte = false; const max = b.max ?? 700;
  for (const p of b.s.split(' ')) {
    if (p.startsWith('*')) forte = true; const s = limpa(p), z = E.z * (forte ? E.forte : 1); g.font = `${z}px "${FONT}"`; const w = g.measureText(s).width, e = E.z * 0.27;
    if (l && l + e + w > max) { L.push([]); l = 0; } L.at(-1).push({ s, z, w, x: l ? l + e : 0, forte }); l += (l ? e : 0) + w; b.larg = Math.max(b.larg, l); L.at(-1).larg = l; if (/\*[.,!?…]*$/.test(p)) forte = false;
  } return L;
}
const FORMAS = {
  fala: (g, l, h) => g.roundRect(-l / 2, -h / 2, l, h, Math.min(h * 0.42, 54)),
  grito(g, l, h, f) { const n = 26; for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * TAU, c = Math.cos(a), s = Math.sin(a), k = (Math.abs(c) ** 3 + Math.abs(s) ** 3) ** (-1 / 3), r = i % 2 ? 1.0 : 1.2 + 0.07 * Math.sin(i * 5 + Math.floor(f / 5) * 2); g.lineTo(c * k * (l / 2) * (i % 2 ? 1.0 : 1 + (r - 1) * Math.min(1, h / l * 1.6)), s * k * (h / 2) * r); } },
  onda(g, l, h, f) { const n = 34; for (let i = 0; i < n; i++) { const a = (i / n) * TAU, c = Math.cos(a), s = Math.sin(a), k = (Math.abs(c) ** 4 + Math.abs(s) ** 4) ** (-1 / 4), o = (i % 2 ? 3 : -2) + Math.sin(f * 0.25 + i) * 3; g.lineTo(c * k * (l / 2 + o), s * k * (h / 2 + o)); } },
  espinho(g, l, h, f) { const n = 40; for (let i = 0; i < n; i++) { const a = (i / n) * TAU, c = Math.cos(a), s = Math.sin(a), k = (Math.abs(c) ** 5 + Math.abs(s) ** 5) ** (-1 / 5), o = i % 5 === 0 ? 20 : 0; g.lineTo(c * k * (l / 2 + o * 0.7), s * k * (h / 2 + o)); } },
};
export function balao(v, b, T) { // b: { s, tipo, t, dura, x, y } com (x, y) na boca de quem fala, já na tela
  const g = v.g, E = { ...(TIPOS[b.tipo] ?? TIPOS.fala) }, escuro = E.fundo === '#2a0d1f' && T.balao; if (escuro) [E.fundo, E.texto] = [T.balao[0], b.tipo === 'golpe' ? '#fff' : T.balao[1]]; const some = clamp((b.dura - b.t) * 9), k = back(b.t / 0.18) * some; if (k <= 0.02) return;
  const L = (b.linhas ??= linhas(g, b, E)), alt = E.z * 1.2, grita = b.tipo === 'grito' || b.tipo === 'golpe', l = b.larg + (grita ? 130 : 84), h = L.length * alt + (grita ? 74 : 40), cima = b.baixo ? 1 : -1;
  const x = clamp(b.x + (b.dx ?? 0), l / 2 + 34, W - l / 2 - 34), y = clamp(b.y + cima * (h / 2 + 44), 300 + h / 2, 1540 - h / 2), px = clamp(b.x - x, -l / 2 + 60, l / 2 - 60), treme = grita ? Math.max(0, 0.5 - b.t) * 16 : b.tipo === 'medo' ? 2 : 0;
  g.save(); g.translate(x + Math.sin(v.f * 1.9) * treme, y + Math.cos(v.f * 2.3) * treme); g.translate(px, -cima * h / 2); g.scale(k, k); g.translate(-px, cima * h / 2); if (grita) g.rotate(-0.025);
  const forma = (g) => (grita ? FORMAS.grito : b.tipo === 'medo' ? FORMAS.onda : b.tipo === 'vilao' ? FORMAS.espinho : FORMAS.fala)(g, l, h, v.f), bico = (g) => { const Y = -cima * (h / 2 - 8); g.moveTo(px - 26, Y); g.lineTo(clamp(b.x - x, -l / 2 - 20, l / 2 + 20), -cima * (h / 2 + (b.tipo === 'sussurro' ? 26 : 42))); g.lineTo(px + 26, Y); }, borda = b.tipo === 'grito' || b.tipo === 'golpe' ? T.c : null;
  if (grita) v.halo(0, 0, l * 0.75, T.c, 0.55); if (!b.solto) v.path(borda ?? INK, bico, borda ? 20 : 12); v.path(borda ?? INK, forma, borda ? 24 : 12); if (borda) { g.strokeStyle = borda; g.lineWidth = 13; g.lineJoin = 'round'; g.beginPath(); forma(g); g.closePath(); g.stroke(); } if (!b.solto) v.path(E.fundo, bico, 0); v.path(E.fundo, forma, 0);
  if (b.tipo === 'sussurro') { g.save(); g.setLineDash([16, 13]); g.strokeStyle = '#8d86a5'; g.lineWidth = 4; g.beginPath(); g.roundRect(-l / 2 + 9, -h / 2 + 9, l - 18, h - 18, Math.min(h * 0.36, 44)); g.stroke(); g.restore(); }
  let i = 0; L.forEach((P, n) => P.forEach((p) => { // as palavras entram uma a uma, no ritmo da fala
    const u = b.t - 0.08 - i++ * 0.085; if (u <= 0) return; const s = back(u / 0.14), X = -P.larg / 2 + p.x + p.w / 2, Y = (n - (L.length - 1) / 2) * alt + 3, treme = p.forte && grita ? Math.sin(v.f * 1.3 + i * 2) * 3 : b.tipo === 'medo' ? Math.sin(v.f * 0.9 + i) * 2 : 0; g.save(); g.translate(X, Y + treme); g.scale(s, s);
    v.label(p.s, 0, 0, p.z, p.forte ? (E.texto ? T.c : T.f ?? T.c) : E.texto ?? T.d, { lw: p.forte ? (E.texto ? 0.01 : p.z * 0.13) : 0.01 }); g.restore(); }));
  g.restore();
}
