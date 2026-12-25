// Desenho do mapa grande: a câmera, as estradas, os bosques e as setas que mostram para onde cada exército marcha.
import { ARENA, rng } from './sim.js';
import { CENTRO, CAMINHO, CASA, FUNDO, naTrilha } from './campo.js';
const TAU = Math.PI * 2, INK = '#0c0a10', clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const LONGE = 0.6, CERCO = 1.02, MARCHA = 0.9, MEIO = 0.98; // quanto a câmera aproxima: o mapa todo, um cerco, um exército na estrada e a briga do centro

// ---- câmera: mostra o mapa todo e chega perto do que está decidindo a guerra. Só lê a luta, então o mesmo vídeo sai sempre igual.
const camera = (v) => (v.cam ??= { x: ARENA.x + ARENA.w / 2, y: ARENA.y + ARENA.h / 2, z: LONGE, vx: 0, vy: 0, vz: 0, plano: { tipo: 'tudo', de: 0, ate: 2 } }); // começa mostrando o mapa todo
export function filmar(v, sim, dt) { // roda uma vez por quadro, com as medidas do mapa
  const C = camera(v), P = C.plano, t = sim.t;
  const cai = sim.events.find((e) => e.type === 'torrecai'), toma = sim.events.some((e) => e.type === 'centro'), esp = sim.events.find((e) => e.type === 'especial'), foi = sim.events.find((e) => e.type === 'exercito');
  const vai = (tipo, dura, o = {}) => { C.plano = { tipo, de: t, ate: t + dura, ...o }; };
  if (cai) vai('torre', 2.1, { h: sim.torres[cai.team], fixo: true, desde: t }); else if (esp && !P.fixo) vai('torre', 2.6, { h: sim.torres[esp.team], fixo: true, desde: t });
  else if (toma && P.tipo !== 'torre') { vai('centro', 1.1, { fixo: true }); C.saiu = { t, L: sim.soldados.filter((s) => s.vivo && s.team === foi.team && s.fase === 'ataque') }; } // tomou o centro: mostra, e depois acompanha a tropa até a torre
  else if (t > P.ate || (!P.fixo && P.tipo !== 'torre' && t > P.de + 2.4 && cerco(sim)?.nota > 13)) {
    const q = cerco(sim); if (C.saiu && t - C.saiu.t < 4) { vai('marcha', 5, { L: C.saiu.L }); C.saiu = null; } else if (q && q.nota > 7 && !(P.h === q.h && t - P.desde > 8)) vai('torre', q.nota > 13 ? 5 : 3.5, { h: q.h, desde: P.h === q.h ? P.desde : t }); else if (P.tipo === 'tudo' && (sim.noMeio ?? []).reduce((a, b) => a + b, 0) > 14) vai('centro', 5); else vai('tudo', t < 1 ? 7 : 3.2);
  }
  const { tipo, h, L } = C.plano; let x = ARENA.x + ARENA.w / 2, y = ARENA.y + ARENA.h / 2, z = LONGE; if (tipo === 'torre') { x = h.tx + h.dir * 170; y = h.ty - 60; z = CERCO; } else if (tipo === 'centro') { x = CENTRO.x; y = CENTRO.y - 30; z = MEIO; } else if (tipo === 'marcha') { const V = L.filter((s) => s.vivo); if (V.length > 2) { x = V.reduce((a, s) => a + s.x, 0) / V.length; y = V.reduce((a, s) => a + s.y, 0) / V.length - 40; z = MARCHA; } else C.plano.ate = Math.min(C.plano.ate, t); }
  const mola = (a, va, alvo, k) => { const w = k, f = (alvo - a) * w * w - 2 * w * va; va += f * dt; return [a + va * dt, va]; }; [C.x, C.vx] = mola(C.x, C.vx, x, 2.6); [C.y, C.vy] = mola(C.y, C.vy, y, 2.6); [C.z, C.vz] = mola(C.z, C.vz, z, 2.4);
}
function cerco(sim) { let best = null;  for (const h of sim.torres) if (h.vivo) { const n = h.invasores?.length ?? 0, nota = n < 3 ? 0 : n + h.treme * 5 + (1 - h.hp / h.max) * 12; if (nota > (best?.nota ?? 0)) best = { h, nota }; } return best; }
export function enquadrar(v, tela, z, F) { // z: 0 na luta, 1 já na festa do campeão. Devolve o zoom de agora
  const g = v.g, C = camera(v); let { x, y, z: s } = C, meio = tela.x + tela.w / 2, cy = tela.y + tela.h / 2; s = Math.max(LONGE, s); if (z > 0) { x = lerp(x, F ? F.x + F.lado * 30 : x, z); y = lerp(y, F ? F.y - 40 : y, z); s = lerp(s, 1.42, z); cy = lerp(cy, 1080, z); }
  const lw = tela.w / 2 / s, lh = tela.h / 2 / s; x = clamp(x, ARENA.x + lw, ARENA.x + ARENA.w - lw); if (z < 1) y = lerp(clamp(y, ARENA.y + lh, ARENA.y + ARENA.h - lh), y, z);
  g.translate(meio, cy); g.scale(s, s); g.translate(-x, -y); v.lente = clamp(1 / s, 0.8, 1.45); C.topo = { x, y: y - lh, w: lw * 2 }; return s;
}

// ---- o chão: um caminho por torre, todos dão na praça do centro; em volta, só mata fechada
function trilha(g, sim, folga) { // o contorno do chão livre, com uma folga para fora
  const { x, y, r } = CENTRO; g.lineCap = 'round'; g.lineWidth = (CAMINHO + folga) * 2; for (const h of sim.torres) { g.beginPath(); g.moveTo(h.tx, h.ty); g.lineTo(x, y); g.stroke(); g.beginPath(); g.ellipse(h.tx, h.ty, CASA + folga, (CASA + folga) * FUNDO, 0, 0, TAU); g.fill(); } g.beginPath(); g.ellipse(x, y, r + folga, (r + folga) * FUNDO, 0, 0, TAU); g.fill();
}
export function estradas(v, sim) {
  const g = v.g, { x, y, r } = CENTRO; if (!v.mato) { const n = (v.mato = new OffscreenCanvas(ARENA.w, ARENA.h)).getContext('2d'); n.translate(-ARENA.x, -ARENA.y); n.fillStyle = 'rgba(6,20,14,.8)'; n.fillRect(ARENA.x, ARENA.y, ARENA.w, ARENA.h); n.globalCompositeOperation = 'destination-out'; n.fillStyle = n.strokeStyle = 'rgba(0,0,0,.45)'; trilha(n, sim, 46); n.fillStyle = n.strokeStyle = '#000'; trilha(n, sim, 26); }
  g.drawImage(v.mato, ARENA.x, ARENA.y); g.save(); g.beginPath(); g.rect(ARENA.x, ARENA.y, ARENA.w, ARENA.h); g.clip(); g.lineCap = 'round';
  for (const [l, c] of [[150, 'rgba(226,200,150,.16)'], [104, 'rgba(255,232,188,.12)']]) { g.strokeStyle = c; g.lineWidth = l; for (const h of sim.torres) { const d = Math.hypot(h.tx - x, h.ty - y), k = 1 - 190 / d; g.beginPath(); g.moveTo(h.tx, h.ty); g.lineTo(x + (h.tx - x) * (1 - k), y + (h.ty - y) * (1 - k)); g.stroke(); } }
  for (const [q, c] of [[176, 'rgba(12,10,16,.4)'], [164, '#6f6980'], [152, '#544e60'], [104, '#6f6980'], [94, '#5d5769']]) { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, q, q * 0.8, 0, 0, TAU); g.fill(); }
  g.strokeStyle = 'rgba(12,10,16,.45)'; g.lineWidth = 5; g.beginPath(); for (let i = 0; i < 12; i++) { const k = (i / 12) * TAU; g.moveTo(x + Math.cos(k) * 104, y + Math.sin(k) * 83); g.lineTo(x + Math.cos(k) * 152, y + Math.sin(k) * 122); } g.stroke(); // a praça de pedra
  const anel = (q, l, c, k = 1) => { g.strokeStyle = c; g.lineWidth = l; g.beginPath(); g.ellipse(x, y, q, q * FUNDO, 0, -TAU / 4, -TAU / 4 + TAU * k); g.stroke(); }, m = sim.conquista.indexOf(Math.max(...sim.conquista)), k = sim.conquista[m]; g.lineCap = 'butt'; anel(r - 22, 26, 'rgba(12,10,16,.5)'); anel(r - 22, 16, 'rgba(255,255,255,.13)'); if (k > 0.02) anel(r - 22, 16, v.T[m].c, Math.min(1, k)); // o círculo enche com a cor de quem está tomando o centro
  g.restore();
}
function mastro(v, sim) { // a bandeira do centro fica com a cor do último que mandou ali
  const g = v.g, T = sim.dono >= 0 ? v.T[sim.dono] : { c: '#d9d4e4', d: '#8b8794' }, o = (k) => Math.sin(v.f * 0.12 + k * 3) * 7 * k, { x, y } = CENTRO; g.fillStyle = 'rgba(0,0,0,.4)'; g.beginPath(); g.ellipse(x, y, 34, 12, 0, 0, TAU); g.fill(); v.path('#6f6980', (g) => g.ellipse(x, y - 5, 25, 11, 0, 0, TAU), 7); v.path('#7a4a26', (g) => g.roundRect(x - 6, y - 178, 12, 176, 5), 7); v.path('#ffd35a', (g) => g.arc(x, y - 182, 10, 0, TAU), 6);
  g.save(); g.translate(x + 6, y - 168); v.path(T.c, (g) => { g.moveTo(0, 0); g.quadraticCurveTo(36, o(0.5), 84, 6 + o(1)); g.lineTo(66, 32 + o(0.8)); g.lineTo(84, 60 + o(1)); g.quadraticCurveTo(36, 52 + o(0.5), 0, 58); }, 7); g.restore();
}
export function setas(v) { for (const s of v.setas ?? []) { // o caminho que o exército vai fazer
  const g = v.g, T = v.T[s.team], P = s.P, D = [0]; for (let i = 1; i < P.length; i++) D.push(D[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const total = D.at(-1), n = Math.round(total / 130);
  for (let i = 0; i < n; i++) { const k = (i / n + s.t * 0.22) % 1, r = k * total, j = Math.max(0, D.findIndex((d) => d > r) - 1), q = (r - D[j]) / (D[j + 1] - D[j]), x = lerp(P[j][0], P[j + 1][0], q), y = lerp(P[j][1], P[j + 1][1], q); g.save(); g.globalAlpha = 0.9 * clamp(Math.min(k * 9, (1 - k) * 9, s.t * 5, (s.dura - s.t) * 3)); g.translate(x, y); g.rotate(Math.atan2(P[j + 1][1] - P[j][1], P[j + 1][0] - P[j][0])); g.scale(1.25, 1.25); v.path(T.c, (g) => { g.moveTo(-18, -25); g.lineTo(6, -25); g.lineTo(27, 0); g.lineTo(6, 25); g.lineTo(-18, 25); g.lineTo(2, 0); }, 8); g.restore(); }
} }
export function eventoMapa(v, e, sim) {
  const T = v.T[e.team]; if (e.type === 'centro') { v.rings.push({ x: e.x, y: e.y, r: 60, v: 1100, a: 1.3, c: T.c, w: 22 }); v.burst(e.x, e.y - 160, 30, T.c, 620, { s: 11, t: 0.9 }); v.shake = Math.max(v.shake, 10); if (!v.banner?.sub) v.banner = { s: `${T.name} tomou o centro!`, c: T.c, sub: 'Agora é ataque!', subC: '#fff', t: 0, life: 1.5, y: 470, z: 82 }; return true; }
  if (e.type !== 'exercito') return false; const h = sim.torres[e.para < 0 ? e.team : e.para], C = [CENTRO.x, CENTRO.y], B = [h.tx, h.ty], em = (k) => [C[0] + (B[0] - C[0]) * k, C[1] + (B[1] - C[1]) * k]; (v.setas ??= []).push({ team: e.team, t: 0, dura: e.para < 0 ? 2 : 3, P: e.para < 0 ? [em(0.76), em(0.3)] : [em(0.2), em(0.8)] }); return true;
}

// ---- bosques: árvores baixinhas, cada tipo desenhado uma vez só
const TIPOS = [['#1f6b45', '#2f9460', '#164d33'], ['#2a7a3c', '#43a856', '#1b5429'], ['#1d5f56', '#2c8a7b', '#134540']];
function arvore(v, k) { const A = (v.arvores ??= []); if (A[k]) return A[k]; const e = v.k * 1.1, c = new OffscreenCanvas(Math.ceil(150 * e), Math.ceil(190 * e)), g = v.g, n = c.getContext('2d'), [m, l, d] = TIPOS[k % 3]; n.scale(e, e); n.translate(75, 170); v.g = n;
  n.fillStyle = 'rgba(0,0,0,.42)'; n.beginPath(); n.ellipse(4, 0, 50, 15, 0, 0, TAU); n.fill(); v.path('#7a4a26', (g) => { g.moveTo(-10, 2); g.lineTo(-8, -40); g.lineTo(8, -40); g.lineTo(10, 2); }, 7);
  if (k < 3) { for (const [y, w, h] of [[-26, 48, 58], [-62, 39, 52], [-96, 29, 48]]) { v.path(m, (g) => { g.moveTo(-w, y); g.quadraticCurveTo(0, y + 13, w, y); g.lineTo(5, y - h); g.quadraticCurveTo(0, y - h - 6, -5, y - h); }, 7); n.fillStyle = l; n.beginPath(); n.moveTo(-w * 0.72, y - 3); n.lineTo(-3, y - h + 6); n.lineTo(-w * 0.12, y); n.fill(); } } // pinheiro
  else { const B = [[-27, -56, 27], [27, -58, 28], [0, -94, 34], [0, -62, 32]]; n.strokeStyle = INK; n.lineWidth = 8; for (const [x, y, r] of B) { n.beginPath(); n.arc(x, y, r, 0, TAU); n.stroke(); } n.fillStyle = m; for (const [x, y, r] of B) { n.beginPath(); n.arc(x, y, r, 0, TAU); n.fill(); } n.fillStyle = l; for (const [x, y, r] of [[-12, -106, 15], [-34, -64, 10], [18, -70, 11]]) { n.beginPath(); n.arc(x, y, r, 0, TAU); n.fill(); } n.fillStyle = d; for (const [x, y, r] of [[30, -44, 9], [2, -42, 10]]) { n.beginPath(); n.arc(x, y, r, 0, TAU); n.fill(); } } // copa redonda
  v.g = g; return (A[k] = c); }
export function bosques(v, sim) { // [altura no chão, desenhar], na mesma ordem dos soldados. Só mata onde ninguém pisa; perto da beira, árvore pequena, para não tampar a briga
  if (!v.mata) { const r = rng(sim.seed * 13 + 5), M = (v.mata = []), longe = (x, y) => naTrilha(sim.torres, x, y).fora; for (let y = ARENA.y + 40; y < ARENA.y + ARENA.h + 70; y += 62) for (let x = ARENA.x + 10; x < ARENA.x + ARENA.w + 20; x += 84) { const X = x + (r() - 0.5) * 46, Y = y + (r() - 0.5) * 30, k = Math.floor(r() * 6), s = 0.9 + r() * 0.35; if (longe(X, Y) < 44) continue; if (longe(X, Y - 125 * s) > 8 && longe(X, Y - 60) > 30) M.push([X, Y, k, s]); else if (longe(X, Y - 62) > 4) M.push([X, Y, k, s * 0.55]); } }
  const { x, y, w } = v.cam.topo, h = w * 1.4, F = sim.festa, some = F ? Math.max(0, 1 - (v.f - v.winAt) / 45) : 1, festa = (x, y) => F && Math.abs(x - F.x) < 410 && y > F.y - 170 && y < F.y + 330; /* a mata abre uma clareira para a festa */ return [[CENTRO.y, () => mastro(v, sim)], ...v.mata.filter(([X, Y]) => Math.abs(X - x) < w / 2 + 90 && Y > y - 10 && Y < y + h + 200).map(([x, y, k, s]) => [y, () => { const z = s * (festa(x, y) ? some : 1); if (z > 0.03) v.g.drawImage(arvore(v, k), x - 75 * z, y - 170 * z, 150 * z, 190 * z); }])];
}
