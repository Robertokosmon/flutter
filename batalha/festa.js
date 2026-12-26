// Fim da luta: chove ouro, um baú cai ao lado do campeão e a princesa vem dar um beijo nele.
import { temArte, peca } from './arte.js';
import { ARENA, rng, W, DEITADO } from './sim.js';
const TAU = Math.PI * 2, INK = '#0c0a10', GOLD = '#ffd35a', PELE = '#f7cda6', CABELO = '#7a3f1d', clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => 1 - Math.pow(1 - clamp(t), 3), suave = (t) => { t = clamp(t); return t * t * (3 - 2 * t); }, back = (t) => { t = clamp(t) - 1; return 1 + 2.7 * t * t * t + 1.7 * t * t; };
export const FESTA = { moedas: 0.35, bau: 0.75, entra: 1.1, chega: 2.5, beijo: 3, solta: 3.75, fim: 6.8, atraso: 0.45, premio: 10000, rosas: 2.95 }; // segundos depois da vitória

// Parte da simulação: escolhe o campeão, abre espaço em volta dele e avisa cada momento (o som usa os mesmos avisos).
const AREA = () => (DEITADO ? [600, W - 600, ARENA.y + 330, ARENA.y + ARENA.h - 200] : [ARENA.x + 375, ARENA.x + ARENA.w - 375, ARENA.y + 330, ARENA.y + ARENA.h - 270]);
const pares = (F) => F.pares ?? [F]; // nas duplas podem ser dois campeões, cada um com a sua princesa
export function festejar(sim, fps) {
  if (sim.over === null || sim.over > 3) return; const n = sim.overFrames;
  if (!sim.festa) {
    const c = sim.centro, w = sim.herois ? sim.herois.find((h) => h.team === sim.over && h.vivo) ?? sim.soldados.filter((s) => s.vivo && s.team === sim.over).reduce((a, b) => (Math.hypot(a.x - c.x, a.y - c.y) <= Math.hypot(b.x - c.x, b.y - c.y) ? a : b)) : sim.warriors[sim.over];
    const esc = w.esc ?? (sim.torres ? 0.8 : sim.soldados ? 0.5 : 1), lado = w.x < W / 2 ? 1 : -1, [x0, x1, y0, yf] = AREA(), y1 = sim.grande ? yf - 230 : yf; sim.festa = { w, lado, esc, x0: w.x, y0: w.y, x: clamp(w.x, x0, x1) + (Math.abs(w.x - W / 2) < 60 ? -lado * 30 : 0), y: clamp(sim.grande ? Math.max(w.y, 1470 + 150) : w.y, y0, y1) }; // no mapa grande, na frente da catapulta
    if (sim.pontes) Object.assign(sim.festa, DEITADO ? { x: w.x < W / 2 ? 640 : W - 640 } : { y: clamp(w.y, 850, 930) }); // na margem, longe das torres e da água
    // ela vem do lado com mais espaço; a festa é em (x, y), longe das paredes
    const F = sim.festa, V = sim.cores ? sim.alive().sort((a, b) => a.x - b.x) : []; if (V.length === 2) { F.lado = 0; F.x = W / 2; F.x0 = (V[0].x + V[1].x) / 2; F.y0 = (V[0].y + V[1].y) / 2; F.y = clamp(F.y0, AREA()[2], AREA()[3]); F.pares = V.map((w, i) => ({ w, esc: 1, lado: i ? 1 : -1, x0: w.x, y0: w.y, x: W / 2 + (i ? 165 : -165), y: F.y, atraso: i * FESTA.atraso })); } // um de cada lado do baú
  }
  const { lado, esc } = sim.festa, F = sim.festa, P = pares(F), anda = suave((n / fps - 0.3) / 1.6); for (const p of P) { const { w } = p; w.x = lerp(p.x0, p.x, anda); w.y = lerp(p.y0, p.y, anda); w.vx = w.vy = 0; if (n / fps > FESTA.entra) w.face = p.lado; /* de frente para a princesa */ } const rx = (F.pares ? 440 : 330) * Math.sqrt(esc), ry = 180 * Math.sqrt(esc);
  for (const o of sim.soldados ?? [...sim.warriors, ...sim.squires]) {
    if (P.some((p) => p.w === o) || o.alive === false) continue; const dx = (o.x - F.x) / rx, dy = (o.y - F.y - 10) / ry, d = Math.hypot(dx, dy) || 0.01; if (d >= 1) continue;
    const p = Math.min(6, (1 - d) * 60); o.x = clamp(o.x + (dx / d || lado) * p, ARENA.x + 40, ARENA.x + ARENA.w - 40); o.y = clamp(o.y + (dy / d) * p * 0.6, ARENA.y + 80, ARENA.y + ARENA.h - 10);
  }
  const quando = (t) => n === Math.round(t * fps); if (quando(FESTA.moedas)) sim.emit('moedas', { x: F.x, y: F.y, team: sim.over }); if (quando(FESTA.bau)) sim.emit('bau', { x: ondeBau(F), y: F.y, team: sim.over });
  for (const p of P) for (const [type, t] of [['princesa', FESTA.entra], ['beijo', FESTA.beijo]]) if (quando(t + (p.atraso ?? 0))) sim.emit(type, { x: p.x, y: p.y, lado: p.lado, team: p.w.team });
}

const ondeBau = (F) => F.x - F.lado * 165 * Math.sqrt(F.esc);
// Parte do desenho. t: segundos desde a vitória.
const xis = (F, t) => F.x + F.lado * F.esc * lerp(560, t > FESTA.solta ? 84 + 14 * ease((t - FESTA.solta) * 3) : 84, suave((t - FESTA.entra) / (FESTA.chega - FESTA.entra)));
export const calmo = (t) => clamp(Math.min((t - FESTA.chega + 0.35) * 4, (FESTA.solta + 0.25 - t) * 4)); // para de pular na hora do beijo
export function comecar(v, sim) { // sorteia de uma vez onde cada moeda vai cair
  const r = rng(sim.frame + 5), { lado, esc } = sim.festa, w = sim.festa, k = Math.sqrt(esc); v.moedas = [];
  while (v.moedas.length < 210) {
    const x = w.x + (r() + r() - 1) * 430 * k, y = w.y + (r() * 330 - 110) * k, b = (y - w.y - 8) / (46 * k), c = x - ondeBau(w); r(); if (pares(w).some((p) => { const a = (x - p.x - p.lado * 45 * esc) / (150 * k); return a * a + b * b < 1; }) || (Math.abs(c) < 74 * k && Math.abs(y - w.y) < 34 * k)) continue;
    if (x > ARENA.x + 24 && x < ARENA.x + ARENA.w - 24 && y > ARENA.y + 40 && y < ARENA.y + ARENA.h - 8) v.moedas.push({ x, y, k, de: r() * 2.9, giro: r() * 8, dx: (r() - 0.5) * 60, tam: 0.8 + r() * 0.45 });
  }
}
function jogar(v, sim) { // as rosas que a plateia joga dos dois lados, a partir do beijo; cada uma vem do lado em que cai, para não passar na frente dos dois
  const r = rng(sim.seed * 3 + 11), F = sim.festa, k = Math.sqrt(F.esc), L = []; for (let n = 0; L.length < 34 && n < 900; n++) {
    const x = F.x + (r() + r() - 1) * 470 * k, y = F.y + (r() * 300 - 70) * k, b = (y - F.y - 8) / (50 * k), perto = pares(F).some((p) => { const a = (x - p.x - p.lado * 45 * F.esc) / (165 * k); return a * a + b * b < 1; }); if (perto || Math.abs(x - ondeBau(F)) < 90 * k && y < F.y + 34 * k || L.some((o) => Math.hypot(o.x - x, (o.y - y) * 1.6) < 62 * k)) continue;
    if (x > ARENA.x + 40 && x < ARENA.x + ARENA.w - 40 && y > ARENA.y + 60 && y < ARENA.y + ARENA.h - 14) L.push({ x, y, k, de: L.length < 9 ? r() * 0.35 : r() * 2.6, voa: 0.75 + r() * 0.3, vem: (x < F.x ? -1 : 1) * (420 + r() * 260) * k, gira: (r() < 0.5 ? -1 : 1) * (5 + r() * 5), a: r() * TAU, tam: 0.85 + r() * 0.3, cor: r() < 0.72 ? 0 : 1 });
  } return L;
}
const PETALAS = [['#e0163f', '#ff5570', '#8c0a2a'], ['#ff7ab8', '#ffb7d8', '#c43a80']]; // vermelha e cor-de-rosa
function rosa(v, cor) { // desenhada uma vez só, deitada, com a flor para a direita
  const C = (v.flores ??= []); if (C[cor]) return C[cor]; const e = v.k * 1.7, c = new OffscreenCanvas(Math.ceil(110 * e), Math.ceil(56 * e)), g = v.g, cg = c.getContext('2d'), [p, luz, funda] = PETALAS[cor]; cg.scale(e, e); cg.translate(55, 28); v.g = cg; cg.lineCap = 'round';
  for (const [s, l] of [[INK, 12], ['#2f9e4a', 6]]) { cg.strokeStyle = s; cg.lineWidth = l; cg.beginPath(); cg.moveTo(-44, 6); cg.quadraticCurveTo(-14, 7, 18, 0); cg.stroke(); } for (const [x, y, a] of [[-20, -3, -0.5], [-6, 13, 0.6]]) v.path('#3fc263', (g) => g.ellipse(x, y, 12, 6, a, 0, TAU), 4);
  v.path('#2f9e4a', (g) => { g.moveTo(6, -13); g.lineTo(20, -2); g.lineTo(6, 13); g.lineTo(26, 12); g.lineTo(26, -12); }, 4); v.path(p, (g) => { g.moveTo(10, 0); g.bezierCurveTo(8, -22, 34, -26, 46, -14); g.quadraticCurveTo(39, 0, 46, 14); g.bezierCurveTo(34, 26, 8, 22, 10, 0); }, 5); v.path(luz, (g) => g.ellipse(33, -6, 9, 8, 0.4, 0, TAU), 0);
  cg.strokeStyle = funda; cg.lineWidth = 3; cg.beginPath(); cg.arc(30, 1, 9, -1.9, 1.9); cg.stroke(); cg.beginPath(); cg.arc(33, 1, 4, 1.4, 4.9); cg.stroke(); v.g = g; return (C[cor] = c);
}
function moeda(v, face) { // oito posições do giro, desenhadas uma vez só
  const C = (v.ouro ??= []); if (C[face]) return C[face]; const e = v.k * 1.7, c = new OffscreenCanvas(Math.ceil(48 * e), Math.ceil(48 * e)), g = v.g, cg = c.getContext('2d'); cg.scale(e, e); cg.translate(24, 24); v.g = cg; const q = Math.abs(Math.cos((face / 8) * Math.PI)) * 0.86 + 0.14;
  if (temArte('moeda')) { v.path('#a8690c', (g) => g.ellipse(q < 0.9 ? 2.5 : 0, 1, 18.5 * q, 18.5, 0, 0, TAU), 5); cg.scale(q, 1); peca(cg, 'moeda'); v.g = g; return (C[face] = c); }
  v.path('#c98a12', (g) => g.ellipse(q < 0.9 ? 2.5 : 0, 1.5, 19 * q, 19, 0, 0, TAU), 5); v.path(GOLD, (g) => g.ellipse(0, 0, 19 * q, 19, 0, 0, TAU), 0); v.path('#ffe99a', (g) => g.ellipse(-1.5 * q, -1.5, 13 * q, 13, 0, 0, TAU), 0); v.path('#d99a1c', (g) => g.ellipse(0, 0, 5 * q, 8, 0, 0, TAU), 0); v.g = g; return (C[face] = c);
}
export function objetos(v, sim, t) { // [altura no chão, desenhar]: entram na mesma ordem dos bonecos
  const F = sim.festa, L = []; if (!F) return L; const { esc } = F, g = v.g, k = Math.sqrt(esc);
  for (const m of v.moedas ?? []) {
    const u = t - FESTA.moedas - m.de, cai = 0.62; if (u < 0) continue; const f = u - cai; let alto = 0, deita = 1;
    if (f < 0) alto = 1150 * (1 - (u / cai) ** 2); else if (f < 0.3) alto = Math.sin((f / 0.3) * Math.PI) * 54; else if (f < 0.46) alto = Math.sin(((f - 0.3) / 0.16) * Math.PI) * 14; if (f > 0.46) deita = 0.52; // quica duas vezes e deita
    const x = m.x + m.dx * clamp(f / 0.46) - m.dx, s = 40 * m.tam * m.k; L.push([m.y - (deita < 1 ? 14 : 0), () => { g.drawImage(moeda(v, deita < 1 ? 0 : Math.floor(m.giro + u * 22) % 8), x - s / 2, m.y - alto * m.k - s * deita, s, s * deita); if (deita < 1 && (v.f + Math.floor(m.giro * 40)) % 90 < 7) brilho(v, x, m.y - s * 0.3, 13 * m.k); }]);
  }
  if (t > FESTA.rosas) for (const m of (v.rosas ??= jogar(v, sim))) { // vem de fora em arco, girando, e deita no ouro
    const u = t - FESTA.rosas - m.de; if (u < 0) continue; const q = clamp(u / m.voa), quica = u > m.voa ? Math.sin(clamp((u - m.voa) / 0.22) * Math.PI) * 16 : 0, x = m.x + m.vem * (1 - q), alto = Math.sin((0.28 + 0.72 * q) * Math.PI) * 330 * m.k + quica * m.k, s = m.tam * m.k * 1.15;
    L.push([m.y, () => { g.save(); g.translate(x, m.y - 8 * m.k - alto); g.scale(s, s * lerp(1, 0.78, clamp((q - 0.9) * 10))); g.rotate(m.a + m.gira * (1 - q)); g.drawImage(rosa(v, m.cor), -55, -28, 110, 56); g.restore(); }]);
  }
  if (t > FESTA.bau) L.push([F.y - 6, () => bau(v, ondeBau(F), F.y - 6, k, t - FESTA.bau)]);
  for (const p of pares(F)) { const u = t - (p.atraso ?? 0), { w, lado } = p; if (u > FESTA.entra) L.push([p.y + 1, () => { princesa(v, xis(p, u), p.y, esc, -lado, u, p.atraso ? 1 : 0); if (u > FESTA.beijo + 0.1) marca(v, w.x + lado * 33 * esc, w.y - 108 * esc - (w.pulo ?? 0), esc * 0.95); }]); }
  return L;
}
function brilho(v, x, y, r) { v.path('#fffbe0', (g) => { for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, q = i % 2 ? r * 0.22 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } }, 0); }
function marca(v, x, y, s) { const g = v.g; g.save(); g.translate(x, y); g.scale(s, s); g.rotate(-0.15); labios(v, 1); g.restore(); }
function labios(v, k) { v.path('#e0163f', (g) => { g.moveTo(-13 * k, 0); g.quadraticCurveTo(-6 * k, -10 * k, 0, -4 * k); g.quadraticCurveTo(6 * k, -10 * k, 13 * k, 0); g.quadraticCurveTo(0, 13 * k, -13 * k, 0); }, 3); v.g.strokeStyle = '#7d0a22'; v.g.lineWidth = 2; v.g.beginPath(); v.g.moveTo(-10 * k, 0); v.g.quadraticCurveTo(0, 4 * k, 10 * k, 0); v.g.stroke(); }
function bau(v, x, y, k, u) {
  const g = v.g, alto = u < 0.28 ? 900 * (1 - (u / 0.28) ** 2) : Math.abs(Math.sin((u - 0.28) * 12)) * 26 * clamp(1 - (u - 0.28) * 3), abre = back((u - 0.5) / 0.25); g.fillStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.ellipse(x, y, 78 * k, 18 * k, 0, 0, TAU); g.fill();
  g.save(); g.translate(x, y - alto * k); g.scale(k, k); if (abre > 0) v.halo(0, -80, 190 * abre, '#ffcf4a', 0.8);
  if (temArte('bau')) { // a tampa cresce a partir da borda da caixa
    const parte = (y0, y1, s) => { g.save(); g.translate(0, -74); g.scale(1, s); g.translate(0, 74); g.beginPath(); g.rect(-120, y0, 240, y1 - y0); g.clip(); peca(g, 'bau'); g.restore(); }; parte(-220, -72, 0.3 + 0.7 * Math.max(0, abre)); parte(-74, 30, 1); g.restore(); return;
  }
  if (abre > 0) v.path('#5a3216', (g) => { g.moveTo(-68, -62); g.lineTo(-62, -62 - 62 * abre); g.quadraticCurveTo(0, -62 - 84 * abre, 62, -62 - 62 * abre); g.lineTo(68, -62); }); // tampa por dentro
  if (abre > 0) for (let i = 0; i < 17; i++) { const c = i < 8 ? [-56 + i * 16, -64] : i < 14 ? [-42 + (i - 8) * 17, -76] : [-20 + (i - 14) * 20, -88]; g.drawImage(moeda(v, i % 3), c[0] - 17, c[1] - 17 * abre, 34, 34); }
  v.path('#8a4e22', (g) => g.roundRect(-70, -64, 140, 64, 8)); g.fillStyle = '#6d3a17'; g.fillRect(-66, -36, 132, 5); g.fillStyle = GOLD; for (const c of [-60, 44]) g.fillRect(c, -62, 16, 59); if (abre <= 0) v.path('#9c5a29', (g) => { g.moveTo(-72, -62); g.quadraticCurveTo(-66, -108, 0, -108); g.quadraticCurveTo(66, -108, 72, -62); });
  v.path(GOLD, (g) => g.roundRect(-13, -70, 26, 30, 5), 5); g.fillStyle = INK; g.beginPath(); g.arc(0, -58, 4, 0, TAU); g.fill(); g.fillRect(-2, -58, 4, 11); g.restore();
}
const ROUPA = [[CABELO, '#ff6fb5', '#ffd3ea', '#f0559f', '#ff8cc6'], ['#f2c14e', '#8f7bff', '#ded6ff', '#6f58e8', '#b3a4ff']]; // a segunda princesa é loira, de lilás
function princesa(v, x, y, esc, face, t, qual = 0) { // face: para onde ela olha
  const [CABELO, saia, frente, corpo, manga] = ROUPA[qual], g = v.g, anda = clamp((FESTA.chega - t) * 6), passo = Math.sin(t * 15) * anda, beija = clamp(Math.min((t - FESTA.beijo + 0.3) / 0.25, (FESTA.solta - t) / 0.2)), feliz = t > FESTA.solta + 0.15 ? Math.abs(Math.sin((t - FESTA.solta) * 8)) * 16 : 0;
  g.fillStyle = 'rgba(0,0,0,.4)'; g.beginPath(); g.ellipse(x, y, 52 * esc, 14 * esc, 0, 0, TAU); g.fill(); v.halo(x, y - 80 * esc, 165 * esc, '#ff9ad2', 0.4);
  g.save(); g.translate(x, y - (Math.abs(passo) * 7 + feliz) * esc); g.scale(face * esc, esc); g.rotate(beija * 0.2 + passo * 0.03); if (beija) g.translate(6 * beija, -3 * beija);
  if (temArte('princesa-' + qual)) { peca(g, 'princesa-' + qual); g.restore(); return; }
  v.path(CABELO, (g) => { g.moveTo(16, -150); g.bezierCurveTo(-44, -166, -52, -112, -46, -84); g.quadraticCurveTo(-58, -58, -46, -36); g.quadraticCurveTo(-22, -44, -10, -78); }); // cabelo comprido
  v.path(saia, (g) => { g.moveTo(-17, -80); g.quadraticCurveTo(-30, -44, -60 - passo * 4, -6); g.quadraticCurveTo(-32, 5, 0, 0); g.quadraticCurveTo(32, 5, 60 - passo * 4, -6); g.quadraticCurveTo(30, -44, 17, -80); }); // vestido
  v.path(frente, (g) => { g.moveTo(-3, -74); g.quadraticCurveTo(-6, -34, -20, -3); g.quadraticCurveTo(8, 3, 36, -2); g.quadraticCurveTo(20, -36, 13, -74); }, 0);
  g.strokeStyle = GOLD; g.lineWidth = 6; g.beginPath(); g.moveTo(-54 - passo * 4, -9); g.quadraticCurveTo(-30, 0, 0, -5); g.quadraticCurveTo(30, 0, 54 - passo * 4, -9); g.stroke();
  v.path(corpo, (g) => { g.moveTo(-19, -96); g.lineTo(21, -96); g.lineTo(17, -66); g.lineTo(-16, -66); }, 6); g.fillStyle = GOLD; g.fillRect(-15, -71, 32, 6);
  const maoY = t > FESTA.solta ? -112 - feliz : -78; for (const s of [-1, 1]) { const a = s > 0 ? 34 : -8, my = maoY + (s > 0 ? 0 : 6) - beija * 6; g.lineCap = 'round'; for (const [c, l] of [[INK, 17], [PELE, 10]]) { g.strokeStyle = c; g.lineWidth = l; g.beginPath(); g.moveTo(s * 17, -88); g.lineTo(a, my); g.stroke(); } v.path(manga, (g) => g.ellipse(s * 19, -92, 12, 11, 0, 0, TAU), 5); }
  g.save(); g.translate(4, -122); v.path(PELE, (g) => g.roundRect(-30, -28, 60, 54, 25)); // rosto
  v.path(CABELO, (g) => { g.moveTo(31, -8); g.quadraticCurveTo(34, -44, -4, -42); g.quadraticCurveTo(-42, -40, -37, 12); g.quadraticCurveTo(-28, 14, -26, -4); g.quadraticCurveTo(4, -8, 14, -26); g.quadraticCurveTo(18, -12, 31, -8); }, 6);
  v.path(GOLD, (g) => { g.moveTo(-27, -34); g.lineTo(-29, -56); g.lineTo(-13, -46); g.lineTo(0, -68); g.lineTo(13, -46); g.lineTo(28, -56); g.lineTo(24, -32); g.quadraticCurveTo(0, -42, -27, -34); }, 6); g.fillStyle = '#ff3f8f'; g.beginPath(); g.arc(0, -48, 5, 0, TAU); g.fill();
  g.strokeStyle = INK; g.fillStyle = INK; g.lineCap = 'round'; for (const c of [-2, 20]) if (beija > 0.3 || t > FESTA.solta) { g.lineWidth = 4.5; g.beginPath(); g.arc(c, t > FESTA.solta ? 3 : -3, 7, t > FESTA.solta ? Math.PI * 1.1 : 0.15, t > FESTA.solta ? Math.PI * 1.9 : Math.PI - 0.15); g.stroke(); } else { g.beginPath(); g.ellipse(c, 0, 5, 7.5, 0, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(c + 1.6, -3, 2.2, 0, TAU); g.fill(); g.fillStyle = INK; g.lineWidth = 3; g.beginPath(); g.moveTo(c - 6, -7); g.quadraticCurveTo(c, -12, c + 7, -6); g.stroke(); }
  g.fillStyle = 'rgba(255,70,120,.45)'; g.beginPath(); g.ellipse(-8, 11, 6, 4, 0, 0, TAU); g.ellipse(25, 11, 5, 4, 0, 0, TAU); g.fill(); g.save(); g.translate(beija > 0.3 ? 27 : 12, 15); if (beija > 0.3) labios(v, 0.6); else { g.strokeStyle = '#c3123f'; g.lineWidth = 4; g.beginPath(); g.arc(0, -4, 7, 0.25, Math.PI - 0.25); g.stroke(); } g.restore();
  g.restore(); g.restore();
}
export function coracoes(v, sim, t) { // sobem do beijo
  for (const p of sim.festa ? pares(sim.festa) : []) subir(v, p, t - (p.atraso ?? 0));
}
function subir(v, F, t) {
  const u = t - FESTA.beijo; if (u < 0) return; const g = v.g, x = F.w.x + F.lado * 45 * F.esc, y = F.w.y - 185 * F.esc;
  for (let i = 0; i < 16; i++) { const k = (u - 0.25 - (i % 8) * 0.13 - (i > 7 ? 1.5 : 0)) / 1.6; if (k < 0 || k > 1) continue; const s = (0.32 + (i % 3) * 0.13) * back(k * 6) * Math.sqrt(F.esc); g.save(); g.globalAlpha = clamp((1 - k) * 2.5); g.translate(x + Math.sin(i * 2.4 + k * 5) * (30 + 95 * k) * F.esc, y - k * 210 * F.esc); g.scale(s, s); v.icon('heart', 0, 0, 1); g.restore(); }
  if (u < 0.95) { const s = back(u / 0.16) * Math.sqrt(F.esc); g.save(); g.globalAlpha = clamp((0.95 - u) * 5); if (F.atraso === undefined) g.translate(x + F.lado * 150 * Math.sqrt(F.esc), y + 10 * F.esc); else g.translate(x, y - 40); g.rotate(F.lado * 0.14); g.scale(s, s); v.label('Smack!', 0, 0, 74, '#ff7ec4'); g.restore(); }
}
export function contador(v, x, y, t) { // as moedas somando na tela
  const u = (t - FESTA.moedas - 0.3) / 2.7; if (u < 0) return; const n = Math.round((FESTA.premio * ease(u)) / 10) * 10, s = String(n).replace(/(\d)(?=(\d{3})+$)/g, '$1.') + ' moedas de ouro', g = v.g; v.label(s, x + 30, y, 62, GOLD); g.font = `62px "Germania One"`; const w = g.measureText(s).width; g.drawImage(moeda(v, u < 1 ? Math.floor(v.f / 3) % 8 : 0), x - w / 2 - 40, y - 33, 62, 62);
}
