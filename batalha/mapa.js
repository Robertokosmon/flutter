// Desenho do mapa grande: a câmera, as estradas, a mata, a catapulta e as setas que mostram para onde cada exército marcha.
import { temArte, peca } from './arte.js';
import { ARENA, rng } from './sim.js';
import { CAMPO, CENTRO, CAMINHO, CASA, FUNDO, naTrilha } from './campo.js';
const TAU = Math.PI * 2, INK = '#0c0a10', clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const LONGE = 0.6, ZOOM = { tudo: LONGE, centro: 1.3, briga: 1.75, pedra: 1, torre: 1.02, saida: 1.15, marcha: 1.3 }; // quanto a câmera aproxima em cada tomada
const RONDA = ['briga', 'marcha', 'briga', 'saida', 'marcha', 'tudo'], DURA = { briga: 2.4, marcha: 2.6, saida: 2.2, tudo: 2.2 }, FICA = 4.2, SEGUE = 10; // entre uma volta e outra ao círculo (que dura FICA segundos), uma tomada diferente, nesta ordem; SEGUE: de quantos em quantos segundos, no mínimo, a câmera acompanha uma pedra

// ---- câmera: mostra o mapa todo e chega perto do que está decidindo a guerra. Só lê a luta, então o mesmo vídeo sai sempre igual.
const camera = (v) => (v.cam ??= { x: ARENA.x + ARENA.w / 2, y: ARENA.y + ARENA.h / 2, z: LONGE, vx: 0, vy: 0, vz: 0, plano: { tipo: 'tudo', de: 0, ate: 1 } }); // começa mostrando o mapa todo
export function filmar(v, sim, dt) { // roda uma vez por quadro, com as medidas do mapa
  const C = camera(v), P = C.plano, t = sim.t;
  const cai = sim.events.find((e) => e.type === 'torrecai'), toma = sim.events.some((e) => e.type === 'centro'), tiro = sim.events.find((e) => e.type === 'catapulta'), vai = (tipo, dura, o = {}) => { C.plano = { tipo, de: t, ate: t + dura, ...o }; }, presa = P.fixo && t < P.ate;
  if (toma) C.mostra = true; if (cai) vai('torre', 2.1, { h: sim.torres[cai.team], fixo: true }); else if (toma && !(presa && P.tipo !== 'centro')) vai('centro', 1.4, { fixo: true }); // dominou a catapulta: mostra, e depois segue o primeiro tiro
  else if (tiro && !presa && (sim.torres[tiro.para].hp < 170 || (t - P.de > 1.7 && t - (C.seguiu ?? 0) > (C.mostra ? 5 : SEGUE)))) { vai('pedra', CAMPO.catapulta.voo + 1, { p: sim.pedras.at(-1), fixo: true }); C.mostra = false; C.seguiu = t; } // vai junto com a pedra até a torre. A que pode derrubar sempre aparece
  else if (t > P.ate) { if (P.tipo === 'centro') { for (let k = 0; k < RONDA.length; k++) { const tipo = RONDA[(C.volta = ((C.volta ?? -1) + 1) % RONDA.length)], o = achar(sim, tipo); if (o) { vai(tipo, DURA[tipo], o); break; } } } else if (sim.dentro.some((n) => n > 1)) vai('centro', FICA); else { const o = !C.abriu && achar(sim, 'marcha'); C.abriu ||= !!o; if (o) vai('marcha', 3.4, o); else vai('tudo', 0.5); } } // o foco é o círculo: toda tomada volta para ele
  const Q = C.plano, { tipo, h } = Q; let x = ARENA.x + ARENA.w / 2, y = ARENA.y + ARENA.h / 2; if (tipo === 'torre' || tipo === 'saida') { x = h.tx + h.dir * (tipo === 'torre' ? 170 : 130); y = h.ty - 60; } else if (tipo === 'centro') { x = CENTRO.x; y = CENTRO.y - 50; }
  else if (tipo === 'pedra') { const k = clamp((t - Q.p.sai) / CAMPO.catapulta.voo * 1.12 + 0.06); x = lerp(CENTRO.x, Q.p.h.tx + Q.p.h.dir * 90, k); y = lerp(CENTRO.y - 90, Q.p.h.ty - 80, k) - Math.sin(Math.PI * k) * 170; }
  else if (tipo === 'marcha' || tipo === 'briga') { const L = tipo === 'marcha' ? Q.L.filter((s) => s.vivo) : sim.soldados.filter((s) => s.vivo && Math.hypot(s.x - Q.x, s.y - Q.y) < 150); if (L.length) { const k = tipo === 'marcha' ? 1 : 0.05; Q.x = lerp(Q.x, L.reduce((a, s) => a + s.x, 0) / L.length, k); Q.y = lerp(Q.y, L.reduce((a, s) => a + s.y, 0) / L.length, k); } x = Q.x; y = Q.y - 40; }
  const z = ZOOM[tipo], pressa = tipo === 'pedra' ? 6 : tipo === 'marcha' ? 3.6 : 2.8;
  v.dentro = (v.dentro ?? [0, 0, 0, 0]).map((n, i) => n + (sim.dentro[i] - n) * 0.08);
  const mola = (a, va, alvo, k) => { const w = k, f = (alvo - a) * w * w - 2 * w * va; va += f * dt; return [a + va * dt, va]; }; [C.x, C.vx] = mola(C.x, C.vx, x, pressa); [C.y, C.vy] = mola(C.y, C.vy, y, pressa); [C.z, C.vz] = mola(C.z, C.vz, z, 2.7);
}
function achar(sim, tipo) { // o que filmar em cada tomada; nada, se não há o que mostrar agora
  const V = sim.soldados.filter((s) => s.vivo); if (tipo === 'tudo') return {};
  if (tipo === 'briga') { const L = V.filter((s) => sim.noCirculo(s) && s.alvo); let m = null, mn = 3; for (const s of L) { const P = L.filter((o) => Math.hypot(o.x - s.x, o.y - s.y) < 110), n = P.filter((o) => o.state === 'ataque').length + (new Set(P.map((o) => o.team)).size > 1 ? 2 : -9); if (n > mn) { mn = n; m = s; } } return m && { x: m.x, y: m.y }; } // onde tem mais gente trocando golpe
  const G = sim.torres.filter((h) => h.vivo).map((h) => { const L = V.filter((s) => s.team === h.team && (tipo === 'saida' ? !s.marcha : s.marcha && !s.entrou && Math.hypot(s.x - CENTRO.x, s.y - CENTRO.y) > 520)); return { h, L }; }).filter(({ L }) => L.length >= (tipo === 'saida' ? 2 : 3)).sort((a, b) => b.L.length - a.L.length)[0]; if (!G) return null; // a maior tropa saindo da torre, ou já na estrada
  return tipo === 'saida' ? { h: G.h } : { L: G.L, x: G.L[0].x, y: G.L[0].y };
}
export const aVista = (v, x, y, m = 0) => { const q = v.cam.topo; return Math.abs(x - q.x) < q.w / 2 + m && y > q.y - m && y < q.y + q.h + m; }; // está aparecendo na tela?
export function enquadrar(v, tela, z, F) { // z: 0 na luta, 1 já na festa do campeão. Devolve o zoom de agora
  const g = v.g, C = camera(v); let { x, y, z: s } = C, meio = tela.x + tela.w / 2, cy = tela.y + tela.h / 2; s = Math.max(LONGE, s); if (z > 0) { x = lerp(x, F ? F.x + F.lado * 30 : x, z); y = lerp(y, F ? F.y - 40 : y, z); s = lerp(s, 1.42, z); cy = lerp(cy, 1080, z); }
  const lw = tela.w / 2 / s, lh = tela.h / 2 / s; x = clamp(x, ARENA.x + lw, ARENA.x + ARENA.w - lw); if (z < 1) y = lerp(clamp(y, ARENA.y + lh, ARENA.y + ARENA.h - lh), y, z);
  g.translate(meio, cy); g.scale(s, s); g.translate(-x, -y); v.lente = clamp(1 / s, 0.8, 1.45); C.topo = { x, y: y - lh, w: lw * 2, h: lh * 2 }; return s;
}

// ---- o chão: um caminho por torre, todos dão na praça do centro; em volta, só mata fechada
function trilha(g, sim, folga) { // o contorno do chão livre, com uma folga para fora
  const { x, y, r } = CENTRO; g.lineCap = 'round'; g.lineWidth = (CAMINHO + folga) * 2; for (const h of sim.torres) { g.beginPath(); g.moveTo(h.tx, h.ty); g.lineTo(x, y); g.stroke(); g.beginPath(); g.ellipse(h.tx, h.ty, CASA + folga, (CASA + folga) * FUNDO, 0, 0, TAU); g.fill(); } g.beginPath(); g.ellipse(x, y, r + folga, (r + folga) * FUNDO, 0, 0, TAU); g.fill();
}
const ANEL = { q: CENTRO.r + 14, l: 66 }; // o anel das cores: o raio do meio da faixa e a grossura. Cresce para fora, para a tropa não tapar
export function estradas(v, sim) {
  const g = v.g, { x, y, r } = CENTRO; if (!v.mato) { const n = (v.mato = new OffscreenCanvas(ARENA.w, ARENA.h)).getContext('2d'); n.translate(-ARENA.x, -ARENA.y); n.fillStyle = 'rgba(6,20,14,.8)'; n.fillRect(ARENA.x, ARENA.y, ARENA.w, ARENA.h); n.globalCompositeOperation = 'destination-out'; n.fillStyle = n.strokeStyle = 'rgba(0,0,0,.45)'; trilha(n, sim, 46); n.fillStyle = n.strokeStyle = '#000'; trilha(n, sim, 26); }
  g.drawImage(v.mato, ARENA.x, ARENA.y); g.save(); g.beginPath(); g.rect(ARENA.x, ARENA.y, ARENA.w, ARENA.h); g.clip(); g.lineCap = 'round';
  for (const [l, c] of [[150, 'rgba(226,200,150,.16)'], [104, 'rgba(255,232,188,.12)']]) { g.strokeStyle = c; g.lineWidth = l; for (const h of sim.torres) { const d = Math.hypot(h.tx - x, h.ty - y), k = 1 - 190 / d; g.beginPath(); g.moveTo(h.tx, h.ty); g.lineTo(x + (h.tx - x) * (1 - k), y + (h.ty - y) * (1 - k)); g.stroke(); } }
  for (const [q, c] of [[176, 'rgba(12,10,16,.4)'], [164, '#6f6980'], [152, '#544e60'], [104, '#6f6980'], [94, '#5d5769']]) { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, q, q * 0.8, 0, 0, TAU); g.fill(); }
  g.strokeStyle = 'rgba(12,10,16,.45)'; g.lineWidth = 5; g.beginPath(); for (let i = 0; i < 12; i++) { const k = (i / 12) * TAU; g.moveTo(x + Math.cos(k) * 104, y + Math.sin(k) * 83); g.lineTo(x + Math.cos(k) * 152, y + Math.sin(k) * 122); } g.stroke(); // a praça de pedra
  const anel = (q, l, c, a = 0, b = 1) => { g.strokeStyle = c; g.lineWidth = l; g.beginPath(); g.ellipse(x, y, q, q * FUNDO, 0, TAU * (a - 0.25), TAU * (b - 0.25)); g.stroke(); }; g.lineCap = 'butt'; anel(ANEL.q, ANEL.l + 16, '#14111b'); anel(ANEL.q, ANEL.l, '#3a3546');
  const D = (v.dentro ??= [0, 0, 0, 0]), total = D.reduce((a, b) => a + b); if (total > 0.5) { let a = 0; const ordem = sim.torres.map((h) => h.team).sort((p, q) => [3, 0, 2, 1][sim.lugar[p]] - [3, 0, 2, 1][sim.lugar[q]]); ordem.forEach((t) => { const k = D[t] / total; if (k > 0.004) anel(ANEL.q, ANEL.l, v.T[t].c, a, a + k); a += k; }); anel(ANEL.q + ANEL.l * 0.3, 7, 'rgba(255,255,255,.28)'); a = 0; for (const t of ordem) { if (D[t] / total > 0.004 && D[t] / total < 0.996) anel(ANEL.q, ANEL.l, '#14111b', a - 0.004, a + 0.004); a += D[t] / total; } } // o círculo é dividido entre as cores: quem tem mais gente dentro ocupa mais. Cada uma fica do lado da sua torre
  g.restore();
}
function mastro(v, sim) { // no meio da praça: a catapulta, com a bandeira de quem manda nela
  const g = v.g, T = sim.dono >= 0 ? v.T[sim.dono] : { c: '#d9d4e4', d: '#8b8794' }, o = (k) => Math.sin(v.f * 0.12 + k * 3) * 7 * k, { x, y } = CENTRO, K = CAMPO.catapulta, foi = sim.pedras.at(-1), q = foi ? sim.t - foi.sai : 9, lado = (foi?.h ?? sim.mira)?.dir === 1 ? -1 : 1; // dir: para onde a torre olha; o braço joga a pedra para o lado dela
  const solta = q < 0.14 ? q / 0.14 : clamp(1 - (q - 0.5) / 1.4), ang = lerp(-0.62, 0.95, sim.dono < 0 ? 0.3 : q < 9 ? solta : 0), pau = '#8a5a30', esc = '#5f3b1d';
  g.fillStyle = 'rgba(0,0,0,.42)'; g.beginPath(); g.ellipse(x, y + 4, 84, 30, 0, 0, TAU); g.fill();
  g.save(); g.translate(x - lado * 8, y - 40); v.path('#7a4a26', (g) => g.roundRect(-6, -168, 12, 172, 5), 7); v.path('#ffd35a', (g) => g.arc(0, -172, 10, 0, TAU), 6); g.translate(6, -158); v.path(T.c, (g) => { g.moveTo(0, 0); g.quadraticCurveTo(42, o(0.5), 98, 7 + o(1)); g.lineTo(77, 37 + o(0.8)); g.lineTo(98, 70 + o(1)); g.quadraticCurveTo(42, 60 + o(0.5), 0, 67); }, 7); g.restore();
  if (temArte('cat-base')) { // o braço gira por trás da armação; a pedra some da concha quando voa
    g.save(); g.translate(x, y + 12); g.scale(lado * 1.08, 1.08); g.save(); g.translate(9, -80.7); g.rotate(ang * 0.82 + 0.2); peca(g, 'cat-braco'); if (sim.dono >= 0 && (q > 1.1 || !foi)) { g.translate(-68.7, -50.9); peca(g, 'cat-pedra'); } g.restore(); peca(g, 'cat-base'); g.restore(); return;
  }
  g.save(); g.translate(x, y); g.scale(lado, 1); const roda = (a, b) => { v.path(esc, (g) => g.arc(a, b, 20, 0, TAU), 7); v.path('#b9b4c6', (g) => g.arc(a, b, 7, 0, TAU), 5); };
  v.path(esc, (g) => g.roundRect(-64, -40, 124, 15, 5), 7); roda(-46, -26); roda(44, -26); // o lado de trás
  g.save(); g.translate(4, -52); g.rotate(ang); v.path(pau, (g) => g.roundRect(-92, -8, 118, 16, 7), 7); v.path(T.d ?? T.c, (g) => { g.moveTo(-118, -16); g.lineTo(-84, -16); g.quadraticCurveTo(-86, 14, -101, 14); g.quadraticCurveTo(-116, 14, -118, -16); }, 7); if (sim.dono >= 0 && (q > 1.1 || !foi)) { v.path('#6f6980', (g) => g.arc(-101, -20, 17, 0, TAU), 6); } g.restore(); // o braço e a pedra na concha
  v.path(pau, (g) => { g.moveTo(-22, -16); g.lineTo(-2, -74); g.lineTo(14, -74); g.lineTo(34, -16); g.lineTo(18, -16); g.lineTo(6, -52); g.lineTo(-6, -16); }, 7); v.path(T.c, (g) => g.arc(6, -62, 9, 0, TAU), 6);
  v.path(pau, (g) => g.roundRect(-68, -20, 132, 17, 6), 7); roda(-48, -4); roda(46, -4); g.restore();
}
export function pedras(v, sim) { // as pedras de fogo no ar: fazem um arco do centro até a torre
  const g = v.g; for (const p of sim.pedras) { const K = CAMPO.catapulta, k = clamp((sim.t - p.sai) / K.voo), T = v.T[p.team], em = (k) => [lerp(CENTRO.x, p.h.tx, k), lerp(CENTRO.y - 120, p.h.ty - 110, k) - Math.sin(Math.PI * k) * 330]; const [x, y] = em(k);
    g.fillStyle = `rgba(0,0,0,${0.15 + 0.2 * Math.abs(k - 0.5)})`; g.beginPath(); g.ellipse(lerp(CENTRO.x, p.h.tx, k), lerp(CENTRO.y, p.h.ty, k), 30, 13, 0, 0, TAU); g.fill();
    for (let i = 9; i > 0; i--) { const [a, b] = em(Math.max(0, k - i * 0.016)); g.globalAlpha = 0.75 * (1 - i / 10); g.fillStyle = i % 2 ? T.c : '#ffb13b'; g.beginPath(); g.arc(a + Math.sin(v.f + i * 2) * 4, b, 31 - i * 2.4, 0, TAU); g.fill(); } g.globalAlpha = 1;
    g.fillStyle = T.c; g.beginPath(); g.arc(x, y, 36, 0, TAU); g.fill(); g.fillStyle = '#ffe08a'; g.beginPath(); g.arc(x, y, 30, 0, TAU); g.fill(); g.save(); g.translate(x, y); g.rotate(v.f * 0.2); if (temArte('cat-pedra')) peca(g, 'cat-pedra', 1.75); else { v.path('#6f6980', (g) => { for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU, r = 22 + (i % 3) * 3; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); }, 6); g.fillStyle = '#9a94ab'; g.beginPath(); g.arc(-6, -7, 6, 0, TAU); g.fill(); } g.restore(); }
}
export function setas(v) { for (const s of v.setas ?? []) { // o caminho que o exército vai fazer
  const g = v.g, T = v.T[s.team], P = s.P, D = [0]; for (let i = 1; i < P.length; i++) D.push(D[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const total = D.at(-1), n = Math.round(total / 130);
  for (let i = 0; i < n; i++) { const k = (i / n + s.t * 0.22) % 1, r = k * total, j = Math.max(0, D.findIndex((d) => d > r) - 1), q = (r - D[j]) / (D[j + 1] - D[j]), x = lerp(P[j][0], P[j + 1][0], q), y = lerp(P[j][1], P[j + 1][1], q); g.save(); g.globalAlpha = 0.9 * clamp(Math.min(k * 9, (1 - k) * 9, s.t * 5, (s.dura - s.t) * 3)); g.translate(x, y); g.rotate(Math.atan2(P[j + 1][1] - P[j][1], P[j + 1][0] - P[j][0])); g.scale(1.25, 1.25); v.path(T.c, (g) => { g.moveTo(-18, -25); g.lineTo(6, -25); g.lineTo(27, 0); g.lineTo(6, 25); g.lineTo(-18, 25); g.lineTo(2, 0); }, 8); g.restore(); }
} }
export function eventoMapa(v, e, sim) {
  const T = v.T[e.team]; if (e.type === 'centro') { v.rings.push({ x: e.x, y: e.y, r: 60, v: 1100, a: 1.3, c: T.c, w: 22 }); v.burst(e.x, e.y - 200, 30, T.c, 620, { s: 11, t: 0.9 }); v.shake = Math.max(v.shake, 10); if (!v.banner?.sub) v.banner = { s: `${T.name} dominou!`, c: T.c, sub: 'A catapulta é dele!', subC: '#fff', t: 0, life: 1.6, y: 470, z: 96 }; return true; }
  if (e.type === 'catapulta') { v.burst(e.x, e.y - 90, 12, '#cfc4b5', 260, { s: 14, t: 0.5, g: -40, kind: 'dust' }); v.shake = Math.max(v.shake, 6); return true; }
  if (e.type === 'pedrada') { v.burst(e.x, e.y - 100, 34, '#ffb13b', 760, { s: 12, t: 0.8 }); v.burst(e.x, e.y - 100, 22, T.c, 640, { s: 11, t: 0.8 }); v.burst(e.x, e.y - 60, 16, '#5a5566', 300, { s: 30, t: 1, g: -90, kind: 'dust' }); v.rings.push({ x: e.x, y: e.y - 60, r: 30, v: 820, a: 1.2, c: '#fff', w: 18 }, { x: e.x, y: e.y - 60, r: 10, v: 620, a: 1.1, c: T.c, w: 14 }); v.shake = Math.max(v.shake, 20); return true; }
  if (e.type !== 'exercito') return false; const h = sim.torres[e.team], em = (k) => [CENTRO.x + (h.tx - CENTRO.x) * k, CENTRO.y + (h.ty - CENTRO.y) * k]; (v.setas ??= []).push({ team: e.team, t: 0, dura: 3, P: [em(0.76), em(0.34)] }); return true;
}

// ---- bosques: árvores baixinhas, cada tipo desenhado uma vez só
const TIPOS = [['#1a5a3a', '#267a4f', '#123f2a'], ['#236533', '#368a46', '#164522'], ['#184f48', '#247265', '#103a35']];
function arvore(v, k) { const A = (v.arvores ??= []); if (A[k]) return A[k]; const e = v.k * 1.1, c = new OffscreenCanvas(Math.ceil(150 * e), Math.ceil(190 * e)), g = v.g, n = c.getContext('2d'), [m, l, d] = TIPOS[k % 3]; n.scale(e, e); n.translate(75, 170); v.g = n;
  n.fillStyle = 'rgba(0,0,0,.42)'; n.beginPath(); n.ellipse(4, 0, 50, 15, 0, 0, TAU); n.fill(); v.path('#7a4a26', (g) => { g.moveTo(-10, 2); g.lineTo(-8, -40); g.lineTo(8, -40); g.lineTo(10, 2); }, 7);
  if (k < 3) { for (const [y, w, h] of [[-26, 48, 58], [-62, 39, 52], [-96, 29, 48]]) { v.path(m, (g) => { g.moveTo(-w, y); g.quadraticCurveTo(0, y + 13, w, y); g.lineTo(5, y - h); g.quadraticCurveTo(0, y - h - 6, -5, y - h); }, 7); n.fillStyle = l; n.beginPath(); n.moveTo(-w * 0.72, y - 3); n.lineTo(-3, y - h + 6); n.lineTo(-w * 0.12, y); n.fill(); } } // pinheiro
  else { const B = [[-27, -56, 27], [27, -58, 28], [0, -94, 34], [0, -62, 32]]; n.strokeStyle = INK; n.lineWidth = 8; for (const [x, y, r] of B) { n.beginPath(); n.arc(x, y, r, 0, TAU); n.stroke(); } n.fillStyle = m; for (const [x, y, r] of B) { n.beginPath(); n.arc(x, y, r, 0, TAU); n.fill(); } n.fillStyle = l; for (const [x, y, r] of [[-12, -106, 15], [-34, -64, 10], [18, -70, 11]]) { n.beginPath(); n.arc(x, y, r, 0, TAU); n.fill(); } n.fillStyle = d; for (const [x, y, r] of [[30, -44, 9], [2, -42, 10]]) { n.beginPath(); n.arc(x, y, r, 0, TAU); n.fill(); } } // copa redonda
  v.g = g; return (A[k] = c); }
function moita(v, k) { const A = (v.moitas ??= []); if (A[k]) return A[k]; const e = v.k * 1.1, c = new OffscreenCanvas(Math.ceil(120 * e), Math.ceil(90 * e)), g = v.g, n = c.getContext('2d'), [m, l, d] = TIPOS[k % 3]; n.scale(e, e); n.translate(60, 76); v.g = n; n.fillStyle = 'rgba(0,0,0,.4)'; n.beginPath(); n.ellipse(3, 0, 46, 11, 0, 0, TAU); n.fill();
  if (k === 3) { v.path('#6f6980', (g) => { g.moveTo(-38, 3); g.lineTo(-31, -24); g.lineTo(-9, -39); g.lineTo(15, -31); g.lineTo(34, -12); g.lineTo(39, 4); g.closePath(); }, 7); n.fillStyle = '#8d87a0'; n.beginPath(); n.moveTo(-26, -21); n.lineTo(-8, -33); n.lineTo(9, -27); n.lineTo(-4, -17); n.fill(); } // pedra
  else { const B = [[-25, -14, 19], [25, -14, 19], [0, -26, 23], [0, -11, 20]]; n.strokeStyle = INK; n.lineWidth = 8; for (const [x, y, r] of B) { n.beginPath(); n.arc(x, y, r, 0, TAU); n.stroke(); } n.fillStyle = m; for (const [x, y, r] of B) { n.beginPath(); n.arc(x, y, r, 0, TAU); n.fill(); } n.fillStyle = l; for (const [x, y, r] of [[-7, -34, 10], [-29, -19, 7], [21, -21, 7]]) { n.beginPath(); n.arc(x, y, r, 0, TAU); n.fill(); } n.fillStyle = d; n.beginPath(); n.arc(9, -8, 7, 0, TAU); n.fill(); }
  v.g = g; return (A[k] = c); }
function plantar(sim) { // [x, y, desenho, tamanho, é moita?]. A beira do caminho é fechada com moitas e pedras; atrás delas vêm as árvores, pequenas onde a copa taparia a briga
  const r = rng(sim.seed * 13 + 5), M = [], fora = (x, y) => Math.min(naTrilha(sim.torres, x, y).fora, Math.hypot(x - CENTRO.x, (y - CENTRO.y) / FUNDO) - ANEL.q - ANEL.l / 2 - 14), /* o mato também não tapa o anel */ { x: X0, y: Y0, w, h } = ARENA;
  for (let y = Y0 + 50; y < Y0 + h + 60; y += 34) for (let x = X0 + 10; x < X0 + w + 20; x += 50) { const X = x + (r() - 0.5) * 22, Y = y + (r() - 0.5) * 16, k = r() < 0.16 ? 3 : Math.floor(r() * 3), f = fora(X, Y); if (f > 24 && f < 84 && fora(X, Y - 34) > 6) M.push([X, Y, k, 0.8 + r() * 0.3, 1]); }
  for (let y = Y0 + 40; y < Y0 + h + 70; y += 54) for (let x = X0 + 10; x < X0 + w + 20; x += 74) { const X = x + (r() - 0.5) * 40, Y = y + (r() - 0.5) * 26, k = Math.floor(r() * 6), s = 0.9 + r() * 0.35; if (fora(X, Y) < 58) continue; const s2 = [s, s * 0.75, s * 0.52].find((s) => fora(X, Y - 125 * s) > 8 && fora(X, Y - 62 * s) > 14); if (s2) M.push([X, Y, k, s2, 0]); }
  return M;
}
export function bosques(v, sim) { // [altura no chão, desenhar], na mesma ordem dos soldados
  v.mata ??= plantar(sim);
  const { x, y, w } = v.cam.topo, h = w * 1.4, F = sim.festa, some = F ? Math.max(0, 1 - (v.f - v.winAt) / 45) : 1, festa = (x, y) => F && Math.abs(x - F.x) < 410 && y > F.y - 170 && y < F.y + 330; /* a mata abre uma clareira para a festa */ return [[CENTRO.y, () => mastro(v, sim)], ...v.mata.filter(([X, Y]) => Math.abs(X - x) < w / 2 + 90 && Y > y - 10 && Y < y + h + 200).map(([x, y, k, s, m]) => [y, () => { const z = s * (festa(x, y) ? some : 1); if (z <= 0.03) return; if (m) v.g.drawImage(moita(v, k), x - 60 * z, y - 76 * z, 120 * z, 90 * z); else v.g.drawImage(arvore(v, k), x - 75 * z, y - 170 * z, 150 * z, 190 * z); }])];
}
