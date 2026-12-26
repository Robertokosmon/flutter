// Desenho do que só existe nas ondas de demônios: letreiros, câmera, cortes no ar, rastro da esquiva, vida e tontura do demônio e o placar do fim.
import { W, ARENA, FPS } from './sim.js';
import { INFERNO } from './demonios.js';
import { ONDAS, NOMES_FINAIS } from './ondas.js';
const TAU = Math.PI * 2, OURO = '#ffd35a', SANGUE = '#ff4354', FUNDO = '#1d1924';
const NOMES = { espectro: 'Espectro', gargula: 'Gárgula', fera: 'Fera' }, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, ease = (t) => 1 - Math.pow(1 - clamp(t), 3), back = (t) => { t = clamp(t) - 1; return 1 + 2.7 * t * t * t + 1.7 * t * t; };
const foca = (v, x, y, s, dura) => { v.foco = { x, y, s, t: dura }; }, letreiro = (v, s, c, sub, subC, life, z) => { v.banner = { s, c, sub, subC, t: 0, life, z }; };

export function eventoDuelo(v, e, sim) { // devolve true se já cuidou de tudo
  const T = v.T[e.team]; if (['onda', 'ondafim', 'final', 'trava', 'faltam', 'fraco'].includes(e.type)) v.baloes = []; // nos grandes momentos, ninguém fala por cima
  switch (e.type) {
    case 'onda': letreiro(v, `Onda ${e.n}`, e.n === e.de ? SANGUE : '#fff', ['Um contra um!', 'Eles estão mais fortes!', 'A última! Tudo ou nada!'][e.n - 1], OURO, 1.7, 170); v.shake = 14; return true;
    case 'ondafim': { const [a, b] = sim.dupla; letreiro(v, `Onda ${e.n} vencida!`, '#7dff9b', e.lider === null ? `Empate: ${e.a} a ${e.b}` : `${v.T[e.lider].name} na frente: ${Math.max(e.a, e.b)} a ${Math.min(e.a, e.b)}`, e.lider === null ? OURO : v.T[e.lider].c, 1.5, 108); for (const t of [a, b]) v.burst(sim.warriors[t].x, sim.warriors[t].y - 60, 26, v.T[t].c, 620, { s: 9, t: 0.8, up: 200 }); return true; }
    case 'dano': v.text('-' + e.n, e.x + (v.r() - 0.5) * 70, e.y, e.crit ? '#ffffff' : T.l, e.crit ? 78 : 46, { life: e.crit ? 0.8 : 0.55 }); return true;
    case 'combo': v.text(e.n + ' golpes!', e.x, e.y - 260, T.c, 58 + Math.min(e.n, 20) * 1.6, { life: 0.9, m: 170 }); return true;
    case 'esquiva': v.text('Esquivou!', e.x, e.y - 225, '#8fe9ff', 62, { life: 0.8, m: 170 }); v.burst(e.x, e.y, 12, '#cfc4b5', 300, { s: 18, t: 0.5, g: -50, kind: 'dust' }); return true;
    case 'contra': v.text('Contra-ataque!', e.x, e.y - 175, OURO, 74, { life: 0.95, m: 235 }); v.burst(e.x, e.y, 46, '#fff1b0', 1100, { s: 6, t: 0.5 }); v.rings.push({ x: e.x, y: e.y, r: 14, v: 1000, a: 1.2, c: '#fff1b0', w: 18 }); v.shake = Math.max(v.shake, 18); v.flash = Math.max(v.flash, 0.18); foca(v, e.x, e.y, 1.14, 0.5); return true;
    case 'salta': v.burst(e.x, e.y, 12, '#cfc4b5', 280, { s: 20, t: 0.5, g: -60, kind: 'dust' }); return true;
    case 'esmaga': v.burst(e.x, e.y, 22, '#8a7f73', 520, { s: 20, t: 0.6, g: -90, kind: 'dust' }); v.burst(e.x, e.y - 10, 22, T.c, 800, { s: 9, t: 0.5 }); for (const q of e.forte ? [1300, 850, 500] : [820]) v.rings.push({ x: e.x, y: e.y, r: 16, v: q, a: 1.1, c: T.c, w: e.forte ? 22 : 13 }); v.shake = Math.max(v.shake, e.forte ? 34 : 17); (v.fendas ??= []).push({ x: e.x, y: e.y, t: 0, s: e.forte ? 1.5 : 0.9, a: v.r() * TAU }); return true;
    case 'enfurece': v.text('Enfurecido!', e.x, e.y - 215 * e.s, SANGUE, 62, { life: 1.1, m: 190 }); v.burst(e.x, e.y - 60 * e.s, 26, '#ff2020', 640, { s: 8, t: 0.7 }); return true;
    case 'fraco': v.text('Acaba com ele!', e.x, e.y - 220 * e.s, '#fff', 68, { life: 1, m: 230 }); v.shake = Math.max(v.shake, 12); return true;
    case 'final': foca(v, e.x, e.y - 40, 1.36, 1.25); v.breu = 1; v.nomeFinal = { s: NOMES_FINAIS[v.id(e.team)], c: T.c, x: e.x, y: e.y - 250 * e.s }; return true;
    case 'risco': (v.riscos ??= []).push({ ...e, c: T.c, t: 0 }); v.flash = Math.max(v.flash, 0.22); v.shake = Math.max(v.shake, 14); return true;
    case 'dkill': if (v.nomeFinal) { v.text(v.nomeFinal.s, v.nomeFinal.x, v.nomeFinal.y, T.c, 92, { life: 1.1, m: 270 }); v.nomeFinal = null; } v.flash = Math.max(v.flash, 0.3); v.burst(e.x, e.y - 60 * e.s, 60, T.c, 1100, { s: 10, t: 0.9 }); v.burst(e.x, e.y - 60 * e.s, 26, '#ff2020', 760, { s: 9, t: 0.8 }); v.shake = Math.max(v.shake, 28); return false; // o resto é igual ao de sempre
    case 'disputa': v.text('Disputa!', e.x, e.y - 240, OURO, 76, { life: 1.1, m: 170 }); return true;
    case 'passa': letreiro(v, `${T.name} passou à frente!`, T.c, null, null, 1.3, 88); return true;
    case 'trava': letreiro(v, 'Medindo forças!', '#fff', null, null, 1.3, 112); v.burst(e.x, e.y - 60, 34, '#fff1b0', 900, { s: 5, t: 0.5 }); v.shake = 16; v.flash = 0.22; return true;
    case 'travafim': v.burst(e.x, e.y - 60, 50, '#fff1b0', 1100, { s: 6, t: 0.6 }); v.burst(e.x, e.y - 60, 34, e.team === INFERNO ? '#ff2020' : T.c, 900, { s: 11, t: 0.8 }); v.rings.push({ x: e.x, y: e.y - 50, r: 20, v: 1200, a: 1.3, c: e.team === INFERNO ? '#ff2020' : T.c, w: 24 }); v.shake = 32; v.flash = 0.4; v.text(e.team === INFERNO ? 'O demônio venceu!' : 'Venceu na força!', e.x, e.y - 260, e.team === INFERNO ? SANGUE : T.c, 70, { life: 1.1, m: 270 }); return true;
    case 'win': v.banner = null; v.foco = null; v.breu = 0; return false;
  }
  return false;
}
export function passarDuelo(v, sim, dt) { // câmera, rastros e marcas; uma vez por quadro
  const C = (v.lente2 ??= { x: W / 2, y: ARENA.y + ARENA.h / 2, s: 1 }), Q = sim.trava, d = sim.disputa && sim.demons.find((o) => o.hp > 0); let s = 1, x = W / 2, y = ARENA.y + ARENA.h / 2, k = 0.06;
  if (d && sim.demons.length === 1) { s = 1.13; x = d.x; y = d.y - 60; } if (Q) { s = 1.2 + 0.18 * clamp(Q.t / ONDAS.trava.dura); x = Q.x; y = Q.y - 60; k = 0.1; } if (v.foco && (v.foco.t -= dt) > 0) { ({ x, y, s } = v.foco); k = 0.15; }
  C.s = lerp(C.s, s, k); C.x = lerp(C.x, x, k); C.y = lerp(C.y, y, k); if (C.s < 1.004 && s === 1) C.s = 1;
  v.breu = sim.warriors.some((w) => w.state === 'final') ? lerp(v.breu ?? 0, 1, 0.2) : (v.breu ?? 0) * 0.86;
  v.trilhas ??= {}; for (const t of sim.dupla) { const w = sim.warriors[t], L = (v.trilhas[t] ??= []); L.unshift({ x: w.x, y: w.y, voa: w.voa }); L.length = Math.min(L.length, 9); }
  v.riscos = (v.riscos ?? []).filter((r) => (r.t += dt) < 0.42); v.fendas = (v.fendas ?? []).filter((f) => (f.t += dt) < 3.5);
}
export function chaoDoDuelo(v, sim) { // penumbra da onda, rachaduras das pancadas e a sombra que cai no golpe final
  const g = v.g, { x, y, w, h } = ARENA; g.save(); g.globalAlpha = 0.05 + 0.07 * sim.nivel; g.fillStyle = '#d01818'; g.fillRect(x, y, w, h); g.restore();
  for (const f of v.fendas ?? []) { g.save(); g.globalAlpha = 0.7 * clamp((3.5 - f.t) * 1.2); g.translate(f.x, f.y); g.scale(f.s, f.s * 0.5); g.strokeStyle = '#08060c'; g.lineWidth = 9; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); for (let i = 0; i < 7; i++) { const a = f.a + (i / 7) * TAU, b = a + (i % 2 ? 0.28 : -0.24), R = 95 + 34 * (i % 3); g.moveTo(Math.cos(a) * 16, Math.sin(a) * 16); g.lineTo(Math.cos(b) * R * 0.55, Math.sin(b) * R * 0.55); g.lineTo(Math.cos(a) * R, Math.sin(a) * R); } g.stroke(); g.restore(); }
  if (v.breu > 0.02) { g.globalAlpha = 0.6 * v.breu; g.fillStyle = '#07040e'; g.fillRect(x, y, w, h); g.globalAlpha = 1; }
}
export function rastro(v, w, sim) { // cópias apagadas atrás de quem esquiva, salta ou dá o golpe final
  if (!['esquiva', 'final', 'pulo'].includes(w.state)) return; const g = v.g; for (const [n, a] of [[7, 0.13], [4, 0.22], [2, 0.3]]) { const p = v.trilhas?.[w.team]?.[n]; if (!p || Math.hypot(p.x - w.x, p.y - w.y) < 14) continue; g.save(); g.globalAlpha = a; v.fighter({ ...w, x: p.x, y: p.y, voa: p.voa, hurt: 0 }, sim); g.restore(); }
}
export function porCima(v, sim) { // cortes, estrelas, nome e vida de cada demônio
  const g = v.g; for (const r of v.riscos ?? []) { const k = r.t / 0.42, a = Math.atan2(r.y1 - r.y, r.x1 - r.x), L = Math.hypot(r.x1 - r.x, r.y1 - r.y) + 150, e = ease(k * 3); g.save(); g.globalCompositeOperation = 'lighter'; g.translate((r.x + r.x1) / 2, (r.y + r.y1) / 2 - 78); g.rotate(a); for (const [q, c] of [[34, r.c], [13, '#ffffff']]) { g.fillStyle = c; g.globalAlpha = (1 - k) * (q > 20 ? 0.8 : 1); g.beginPath(); g.moveTo(-L / 2, 0); g.quadraticCurveTo(0, -q * (1 - k * 0.7), -L / 2 + L * e, 0); g.quadraticCurveTo(0, q * (1 - k * 0.7), -L / 2, 0); g.fill(); } g.restore(); }
  for (const d of sim.demons) {
    if (d.hp <= 0 || d.surge > 0) continue; const y = Math.max((v.vista?.[2] ?? ARENA.y) + 92, d.y - (d.z ?? 0) - 205 * d.s), w = 190, x = clamp(d.x, ARENA.x + w / 2 + 14, ARENA.x + ARENA.w - w / 2 - 14) - w / 2, T = v.T[d.dono], k = clamp(d.hp / d.max); d.branca = Math.max(k, lerp(d.branca ?? 1, k, 0.08));
    if (d.tonto > 0.3 || d.fraco) for (let i = 0; i < 4; i++) { const a = v.f * 0.15 + (i * TAU) / 4, X = d.x + Math.cos(a) * 62 * d.s, Y = d.y - 172 * d.s + Math.sin(a) * 16; v.path(OURO, (g) => { for (let n = 0; n < 10; n++) { const q = (n / 10) * TAU - TAU / 4, r = n % 2 ? 7 : 17; g.lineTo(X + Math.cos(q) * r, Y + Math.sin(q) * r); } }, 5); }
    if (d.preso) continue; v.path(FUNDO, (g) => g.roundRect(x - 4, y - 4, w + 8, 28, 8), 7); g.fillStyle = '#fff'; g.fillRect(x, y, w * d.branca, 20); g.fillStyle = d.fraco && v.f % 14 < 7 ? '#fff' : d.raiva ? '#ff2020' : '#e0384a'; g.fillRect(x, y, w * k, 20); g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(x, y, w * k, 6);
    v.label(NOMES[d.tipo], x + w / 2, y - 22, 36, d.raiva ? '#ff8a8a' : '#e9e2f5'); if (d.disputado) continue; v.path(T.c, (g) => g.arc(x - 3, y + 10, 13, 0, TAU), 5); // a bolinha diz de quem é o duelo
  }
}
export function placarFinal(v, sim, k) { // quantos demônios cada um matou, contando até o número certo
  const g = v.g, u = clamp((k - 0.25) / 0.9), y = 498, L = [sim.over, sim.dupla.find((t) => t !== sim.over)]; if (k < 0.15) return; g.save(); g.globalAlpha = clamp((k - 0.15) * 6);
  v.path('#4c4657', (g) => g.roundRect(W / 2 - 385, y - 98, 770, 196, 30), 9); v.path(FUNDO, (g) => g.roundRect(W / 2 - 374, y - 87, 748, 174, 22), 0); v.label('Demônios mortos', W / 2, y - 98, 58, OURO);
  L.forEach((t, i) => { const T = v.T[t], x = W / 2 + (i ? 190 : -190), n = Math.round(sim.kills[t] * ease(u)), z = i ? 1 : 1 + 0.22 * back(clamp((k - 1.1) / 0.3)); g.save(); g.translate(x - 78, y + 14); g.scale(1.05, 1.05); v.shield(T, false); g.restore(); g.save(); g.translate(x + 48, y + 14); g.scale(z, z); v.label(String(n), 0, 0, i ? 112 : 124, i ? '#cfc7dc' : T.c); g.restore(); }); v.label('x', W / 2, y + 14, 62, '#fff'); g.restore();
}
