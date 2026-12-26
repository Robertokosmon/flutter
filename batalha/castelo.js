// Desenho do que só existe na Guerra de torres: a torre de cada cor (inteira, rachada, em ruínas), o placar e os avisos.
import { W } from './sim.js';
import { simbolo, barraPoder } from './brasoes.js';
import { emblema } from './exercito.js';
import { temArte, peca, faixa } from './arte.js';
const TAU = Math.PI * 2, INK = '#0c0a10', clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const DELA = ['vermelha', 'azul', 'verde', 'amarela'], PEDRA = '#8f8a9e', CLARA = '#aaa5b8', ESCURA = '#625d72', CAIXA = { x: 150, y: 330, w: 300, h: 400 }; // origem = meio da base

function pedras(g, L, c) { g.fillStyle = c; for (const [x, y, l, h] of L) { g.beginPath(); g.roundRect(x, y, l, h, 5); g.fill(); } }
function corpo(v, T, team, dano) { // dano: 0 inteira, 1 a 3 cada vez mais rachada
  const g = v.g; if (temArte('torre-' + dano)) { torre(v, T, dano); g.save(); g.translate(dano > 2 ? -28 : 0, -96); g.scale(0.5, 0.5); simbolo(v, team, 5); g.restore(); return; }
  v.path(ESCURA, (g) => { g.moveTo(-92, 4); g.lineTo(-80, -34); g.lineTo(80, -34); g.lineTo(92, 4); g.quadraticCurveTo(0, 22, -92, 4); }); // alicerce
  v.path(PEDRA, (g) => { g.moveTo(-74, -28); g.lineTo(-64, -168); g.lineTo(64, -168); g.lineTo(74, -28); g.quadraticCurveTo(0, -14, -74, -28); });
  g.save(); g.beginPath(); g.moveTo(-72, -28); g.lineTo(-62, -168); g.lineTo(62, -168); g.lineTo(72, -28); g.closePath(); g.clip(); g.fillStyle = 'rgba(12,10,16,.26)'; g.fillRect(26, -170, 60, 150); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(-80, -170, 34, 150);
  pedras(g, [[-58, -150, 26, 13], [-26, -72, 24, 12], [38, -120, 24, 13], [-62, -96, 22, 12], [30, -62, 28, 13], [-60, -52, 20, 11]], CLARA); pedras(g, [[36, -152, 20, 11], [-60, -122, 18, 11], [44, -88, 22, 12]], ESCURA); g.restore();
  v.path('#2a1a10', (g) => { g.moveTo(-28, -16); g.lineTo(-28, -44); g.quadraticCurveTo(-28, -72, 0, -72); g.quadraticCurveTo(28, -72, 28, -44); g.lineTo(28, -16); }); // o portão, aberto
  g.save(); g.beginPath(); g.roundRect(-23, -66, 46, 52, 18); g.clip(); v.halo(0, -26, 62, '#ff9a3a', 0.75); g.strokeStyle = '#4a4157'; g.lineWidth = 5; g.beginPath(); for (const x of [-12, 0, 12]) { g.moveTo(x, -72); g.lineTo(x, -51); } g.moveTo(-24, -54); g.lineTo(24, -54); g.stroke(); g.restore();
  v.path(T.c, (g) => { g.moveTo(-27, -152); g.lineTo(27, -152); g.lineTo(27, -92); g.lineTo(0, -78); g.lineTo(-27, -92); }, 6); g.save(); g.translate(0, -113); g.scale(0.62, 0.62); simbolo(v, team, 5); g.restore(); // estandarte
  if (dano) { const R = [[[-48, -160], [-36, -132], [-50, -112], [-34, -88], [-44, -66]], [[52, -104], [36, -84], [48, -62], [34, -40]]], S = [[[46, -164], [34, -140], [50, -122]], [[-20, -92], [-38, -48], [-52, -36]], [[8, -164], [30, -148]]]; g.lineCap = 'round'; g.lineJoin = 'round';
    for (const L of dano > 1 ? [...R, ...S] : R) for (const [c, l, d] of [['rgba(255,255,255,.35)', 5, 2.5], [INK, dano > 1 ? 7 : 5, 0]]) { g.strokeStyle = c; g.lineWidth = l; g.beginPath(); L.forEach(([x, y], i) => (i ? g.lineTo(x + d, y + d) : g.moveTo(x + d, y + d))); g.stroke(); } if (dano > 2) for (const [x, y, s] of [[-58, -36, 17], [54, -146, 14]]) v.path('#1d1924', (g) => { g.moveTo(x - s, y); g.lineTo(x - s * 0.3, y - s); g.lineTo(x + s, y - s * 0.5); g.lineTo(x + s * 0.6, y + s * 0.7); }, 4); }
  v.path(ESCURA, (g) => g.ellipse(0, -196, 84, 25, 0, 0, TAU)); // o piso, lá em cima
}
function torre(v, T, dano) { const g = v.g; g.save(); g.scale(1.18, 1); peca(g, 'torre-' + dano); faixa(g, 'faixa-' + dano, T.c); g.restore(); }
function muralha(v, T, dano) { // as ameias da frente, que cobrem os pés do herói
  if (temArte('torre-' + dano)) { const g = v.g; g.save(); g.beginPath(); g.rect(-150, -330, 300, 142); g.clip(); torre(v, T, dano); g.restore(); return; }
  v.path(PEDRA, (g) => { g.moveTo(-88, -198); g.quadraticCurveTo(0, -152, 88, -198); g.lineTo(76, -160); g.quadraticCurveTo(0, -132, -76, -160); });
  v.g.fillStyle = T.c; v.g.beginPath(); v.g.moveTo(-81, -181); v.g.quadraticCurveTo(0, -138, 81, -181); v.g.lineTo(79, -172); v.g.quadraticCurveTo(0, -129, -79, -172); v.g.fill();
  for (const [x, y, i] of [[-76, -208, 0], [-41, -194, 1], [0, -188, 2], [41, -194, 3], [76, -208, 4]]) { if ((dano > 1 && i === 1) || (dano > 2 && i === 4)) continue; v.path(i % 2 ? CLARA : PEDRA, (g) => g.roundRect(x - 13, y - 14, 26, 30, 4), 6); }
}
function ruina(v, T) {
  if (temArte('ruina')) { const g = v.g; g.save(); g.scale(1.12, 1.12); peca(g, 'ruina'); g.restore(); } else pedregulhos(v);
  const g = v.g; g.save(); g.translate(14, -62); g.rotate(0.5); v.path('#7a4a26', (g) => g.roundRect(-5, -52, 10, 78, 4), 6); v.path(T.d, (g) => { g.moveTo(5, -50); g.lineTo(52, -40); g.lineTo(38, -28); g.lineTo(50, -12); g.lineTo(5, -18); }, 6); g.restore(); // a bandeira caída
}
function pedregulhos(v) {
  const P = (x, y, s, c, r = 0) => { const g = v.g; g.save(); g.translate(x, y); g.rotate(r); v.path(c, (g) => { g.moveTo(-s, s * 0.6); g.lineTo(-s * 0.8, -s * 0.5); g.lineTo(s * 0.1, -s * 0.8); g.lineTo(s, -s * 0.2); g.lineTo(s * 0.8, s * 0.7); }, 6); g.restore(); };
  P(-56, -40, 28, ESCURA); P(48, -44, 30, ESCURA, 0.4); v.path(PEDRA, (g) => { g.moveTo(-70, -8); g.lineTo(-62, -74); g.lineTo(-44, -62); g.lineTo(-30, -92); g.lineTo(-14, -58); g.lineTo(6, -66); g.lineTo(20, -34); g.lineTo(58, -44); g.lineTo(72, -6); g.quadraticCurveTo(0, 12, -70, -8); });
  P(-72, -8, 21, CLARA, 0.2); P(-22, 2, 25, PEDRA, -0.3); P(30, 0, 22, CLARA, 0.5); P(74, -6, 19, PEDRA, -0.2); P(4, -24, 18, CLARA, 0.8);
}
function foto(v, nome, desenha) { const C = (v.torres ??= {}); if (C[nome]) return C[nome]; const e = v.k * 1.2, c = new OffscreenCanvas(Math.ceil(CAIXA.w * e), Math.ceil(CAIXA.h * e)), cg = c.getContext('2d'), g = v.g; cg.scale(e, e); cg.translate(CAIXA.x, CAIXA.y); v.g = cg; desenha(); v.g = g; return (C[nome] = c); } // cada desenho é feito uma vez só
const cola = (v, c, x, y) => v.g.drawImage(c, x - CAIXA.x, y - CAIXA.y, CAIXA.w, CAIXA.h);
const estrago = (h) => (h.hp > h.max * 0.75 ? 0 : h.hp > h.max * 0.5 ? 1 : h.hp > h.max * 0.25 ? 2 : 3);

function vigia(v, h, x, y) { // o arqueiro da torre de guarda, em cima dela
  const g = v.g; g.save(); g.translate(x, y - 200); g.scale(1.55, 1.55); g.translate(-x, -y); v.tropa({ i: h.id, team: h.team, lado: h.team, classe: 'arco', x, y, vx: 0, vy: 0, face: h.face, state: h.state, st: h.st, walk: 0, hurt: 0, vivo: true }, 0); g.restore();
}
export function torres(v, sim) { // [altura no chão, desenhar]
  const g = v.g, L = sim.torres.flatMap((h) => {
    const T = v.T[h.team], d = estrago(h), t = h.treme > 0 ? Math.sin(v.f * 2.3) * 4 * h.treme : 0, x = h.tx + t, y = h.ty; if (!h.vivo) return [noTamanho(g, h, [y - 20, () => { sombra(g, h.tx, y); cola(v, foto(v, 'r' + h.team, () => ruina(v, T)), h.tx, y); }])];
    const L = [[y, () => { sombra(g, h.tx, y); v.halo(h.tx, y - 90, 210, T.c, 0.35); cola(v, foto(v, 'c' + h.team + d, () => corpo(v, T, h.team, d)), x, y); bandeira(v, T, x, y); if (d) fumaca(v, h, d); }]], frente = () => { cola(v, foto(v, 'm' + h.team + d, () => muralha(v, T, d)), x, y); };
    if (h.faixa >= 0) return [...L, [y + 0.1, () => vigia(v, h, x, y)], [y + 0.2, frente]].map((l) => noTamanho(g, h, l)); if (h.e) { const [a, b] = [noTamanho(g, h, L[0]), noTamanho(g, h, [y + 0.2, frente])]; return v.winAt && h.team === v.winner ? [a, b, [Math.max(h.y, y + 0.3), () => v.heroi(h, sim)]] : [a, [y + 0.1, () => v.heroi(h, sim)], b]; }
    if (v.winAt && h.team === v.winner) return [...L, [y + 0.2, frente], [Math.max(h.y, y + 0.3), () => v.heroi(h, sim)]]; return [...L, [y + 0.1, () => v.heroi(h, sim)], [y + 0.2, frente]];
  }); return L;
}
const noTamanho = (g, h, [z, f]) => (h.e ? [z, () => { g.save(); g.translate(h.tx, h.ty); g.scale(h.e, h.e); g.translate(-h.tx, -h.ty); f(); g.restore(); }] : [z, f]);
function sombra(g, x, y) { g.fillStyle = 'rgba(0,0,0,.42)'; g.beginPath(); g.ellipse(x, y - 4, 108, 32, 0, 0, TAU); g.fill(); }
function bandeira(v, T, x, y) { const g = v.g, o = (k) => Math.sin(v.f * 0.12 + k * 3) * 5 * k; g.save(); g.translate(x - 66, y - 206); v.path('#7a4a26', (g) => g.roundRect(-4, -112, 8, 116, 3), 6); v.path(T.c, (g) => { g.moveTo(4, -108); g.quadraticCurveTo(-18, -108 + o(0.5), -40, -100 + o(1)); g.lineTo(-30, -88 + o(0.8)); g.lineTo(-42, -74 + o(1)); g.quadraticCurveTo(-18, -76 + o(0.5), 4, -72); }, 6); g.restore(); }
function fumaca(v, h, d) { const g = v.g; for (let i = 0; i < d * 3; i++) { const k = (v.f * 0.011 + i * 0.27 + h.team * 0.1) % 1, x = h.tx + (i % 2 ? 44 : -40) + Math.sin(k * 5 + i) * 12, y = h.ty - 120 - k * 150; g.globalAlpha = 0.4 * Math.sin(k * Math.PI); g.fillStyle = '#2b2733'; g.beginPath(); g.arc(x, y, 12 + 24 * k, 0, TAU); g.fill(); } g.globalAlpha = 1; for (const [x, y, i] of [[-46, -92, 0], [44, -132, 1], [18, -60, 2]].slice(0, [0, 0, 1, 3][d])) { const s = 0.75 + 0.14 * Math.sin(v.f * 0.4 + i * 2); v.halo(h.tx + x, h.ty + y, 58, '#ff7a1a', 0.7); g.save(); g.translate(h.tx + x, h.ty + y); g.scale(s, s * 1.15); simbolo(v, 0, 4); g.restore(); } }
export function vidaTorres(v, sim) { if (!v.winAt) for (const h of sim.torres) if (h.vivo) vida(v, h, v.T[h.team]); } // por cima dos soldados, para nunca sumir atrás deles
function vida(v, h, T) { // a barra embaixo da torre, com o número
  const g = v.g, e = v.lente ?? 1; if (e !== 1) { g.save(); g.translate(h.tx, h.ty + 2); g.scale(e, e); g.translate(-h.tx, -h.ty - 2); } const w = 172, x = h.tx - w / 2, y = h.ty + 2, r = clamp(h.hp / h.max), pisca = r < 0.25 && v.f % 20 < 10; v.path('#1d1924', (g) => g.roundRect(x - 3, y, w + 6, 30, 7), 7); g.fillStyle = '#fff'; g.fillRect(x, y + 3, w * clamp(v.hp[h.team]), 24); g.fillStyle = pisca ? '#fff' : T.c; g.fillRect(x, y + 3, w * r, 24); v.label(String(Math.max(1, Math.ceil(h.hp))), h.tx, y + 16, 30, '#fff'); if (e !== 1) g.restore();
}

export function eventoTorre(v, e, sim) { // devolve true quando o aviso já foi desenhado aqui
  const T = v.T[e.team];
  if (e.type === 'leva') v.rings.push({ x: e.x, y: e.y - 30, r: 20, v: 260, a: 0.8, c: T.c, w: 7 });
  else if (e.type === 'sai') v.burst(e.x, e.y, 3, '#cfc4b5', 120, { s: 13, t: 0.4, g: -40, kind: 'dust' });
  else if (e.type === 'lasca') v.burst(e.x, e.y, e.leve ? 2 : 4, '#b9b4c6', 330, { a: e.a + Math.PI, s: 6, t: 0.4 });
  else if (e.type === 'golpe') { const i = (v.lascas = (v.lascas ?? 0) + 1); v.text('-' + e.n, e.x + [-58, 40, -16, 64][i % 4], e.y - 70 - (i % 3) * 26, '#fff', e.n > 22 ? 36 : 29, { life: 0.6 }); }
  else if (e.type === 'racha') { v.burst(e.x, e.y - 110, 26, '#aaa5b8', 520, { s: 11, t: 0.8 }); v.burst(e.x, e.y - 60, 9, '#4a4654', 200, { s: 26, t: 0.9, g: -110, kind: 'dust' }); v.shake = Math.max(v.shake, 15); if (e.resta < 0.3) v.banner = { s: `Torre ${DELA[v.id(e.team)]}: por um fio!`, c: T.c, t: 0, life: 1.2, y: 929, z: 80 }; }
  else if (e.type === 'torrecai') {
    const P = v.T[e.por]; v.burst(e.x, e.y - 100, 70, '#aaa5b8', 900, { s: 14, t: 1.1 }); v.burst(e.x, e.y - 100, 34, T.c, 800, { s: 11, t: 0.9 }); v.burst(e.x, e.y - 50, 34, '#5a5566', 360, { s: 38, t: 1.5, g: -90, kind: 'dust' }); v.rings.push({ x: e.x, y: e.y - 40, r: 30, v: 1300, a: 1.3, c: '#fff', w: 24 }, { x: e.x, y: e.y - 40, r: 10, v: 900, a: 1.2, c: T.c, w: 18 });
    v.shake = 38; v.flash = 0.6; v.banner = { s: `Caiu a torre ${DELA[v.id(e.team)]}!`, c: T.c, sub: `${P.name} derrubou`, subC: P.c, t: 0, life: 1.8, y: 929, z: 92 };
  } else return false; return true;
}
export function hudTorres(v, sim) { // a vida de cada torre, quantos soldados estão em campo e o especial enchendo
  const g = v.g, bw = 228, gap = 20, x0 = (W - bw * 4 - gap * 3) / 2, y = 208;
  sim.torres.forEach((h, i) => { const T = v.T[i], x = x0 + i * (bw + gap); g.save(); if (!h.vivo) g.globalAlpha = 0.4; v.label(T.name, x + 2, y + 2, 36, h.vivo ? T.c : '#8b8794', { align: 'left' });
    if (h.vivo) { g.save(); g.translate(x + bw - 60, y - 3); g.scale(0.32, 0.32); emblema(v, T, i, 'escudo'); g.restore(); const n = sim.dentro?.[i] ?? sim.vivos[i], topo = sim.dentro && n > 0 && n === Math.max(...sim.dentro); v.label(String(n), x + bw - 22, y - 1, topo ? 54 : 42, topo ? '#ffd35a' : '#fff'); } // no mapa grande conta só quem está dentro do círculo
    if (sim.dono === i && h.vivo) { const o = (k) => Math.sin(v.f * 0.14 + k * 3) * 2.5; g.save(); g.translate(x + bw / 2 - 26, y - 78 + Math.abs(Math.sin(v.f * 0.1)) * -5); v.path('#7a4a26', (g) => g.roundRect(-3, 0, 6, 50, 3), 6); g.translate(3, 3); v.path(T.c, (g) => { g.moveTo(0, 0); g.quadraticCurveTo(24, o(0.5), 54, 3 + o(1)); g.lineTo(43, 16); g.lineTo(54, 30 + o(1)); g.quadraticCurveTo(24, 27 + o(0.5), 0, 28); }, 6); g.restore(); } // quem está com a bandeira do centro
    v.path('#1d1924', (g) => g.roundRect(x, y + 28, bw, 26, 7), 8); if (v.hp[i] > 0.01) { g.fillStyle = '#fff'; g.fillRect(x + 3, y + 31, (bw - 6) * clamp(v.hp[i]), 20); } g.fillStyle = T.c; g.fillRect(x + 3, y + 31, (bw - 6) * clamp(h.hp / h.max), 20); g.restore();
    if (h.vivo) { if (sim.dentro) { const k = sim.dono === i ? 1 : sim.conquista[i]; v.path('#1d1924', (g) => g.roundRect(x, y + 61, bw, 15, 5), 6); g.fillStyle = sim.dono === i ? '#ffd35a' : '#fff0ae'; g.fillRect(x + 3, y + 64, (bw - 6) * k, 9); } else barraPoder(v, i, x + 3, y + 64, bw - 6, 9, h.poder, '#fff0ae'); } else v.label('caiu', x + bw / 2, y + 42, 32, '#ff7a86'); });
}
