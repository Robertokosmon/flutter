// Bonecos do 100 contra 100: um desenho por classe, simples e forte, para ler bem em tamanho pequeno.
import { temArte, peca, guerreiro, mao as punho } from './arte.js';
const INK = '#0c0a10', STEEL = '#cfd6e2', STEEL2 = '#8d97a9', SKIN = '#f0b98d', WOOD = '#8a5630', GOLD = '#ffd35a', TAU = Math.PI * 2;
export const CAIXA = { x: 125, y: 236, w: 270, h: 262, s: 0.47 }; // origem = pés
export const POSES = { anda: 6, ataque: 6 };

export function arco(v, puxa = 0) { // de pé, ponta para a direita, centrado na mão
  const g = v.g; if (temArte('arco')) {
    const x = -22 - puxa * 30; g.lineCap = g.lineJoin = 'round'; for (const [c, l] of [[INK, 9], ['#f0d9a8', 4]]) { g.strokeStyle = c; g.lineWidth = l; g.beginPath(); g.moveTo(-22, -58); g.lineTo(x, 0); g.lineTo(-22, 58); g.stroke(); }
    if (puxa > 0) { g.strokeStyle = INK; g.lineWidth = 11; g.beginPath(); g.moveTo(x, 0); g.lineTo(62, 0); g.stroke(); g.strokeStyle = '#f4f1ec'; g.lineWidth = 5; g.stroke(); v.path(STEEL, (g) => { g.moveTo(58, -10); g.lineTo(84, 0); g.lineTo(58, 10); }, 5); }
    g.save(); g.translate(16, 0); peca(g, 'arco'); g.restore(); return;
  }
  g.strokeStyle = '#f4f1ec'; g.lineWidth = 4; g.lineJoin = 'round'; g.beginPath(); g.moveTo(-8, -62); g.lineTo(-8 - puxa * 34, 0); g.lineTo(-8, 62); g.stroke();
  for (const [c, l] of [[INK, 22], [WOOD, 11]]) { g.strokeStyle = c; g.lineWidth = l; g.lineCap = 'round'; g.beginPath(); g.moveTo(-10, -64); g.quadraticCurveTo(48, 0, -10, 64); g.stroke(); }
  if (puxa > 0) { g.strokeStyle = INK; g.lineWidth = 11; g.beginPath(); g.moveTo(-8 - puxa * 34, 0); g.lineTo(56, 0); g.stroke(); g.strokeStyle = '#f4f1ec'; g.lineWidth = 5; g.stroke(); v.path(STEEL, (g) => { g.moveTo(52, -10); g.lineTo(76, 0); g.lineTo(52, 10); }, 5); }
}
export function cajado(v, T, brilho = 0, team = -1) {
  if (temArte('cajado-' + team)) { const g = v.g; g.save(); g.rotate(-Math.PI / 2); peca(g, 'cajado-' + team); g.restore(); if (brilho) { v.halo(0, -94, 44 + 34 * brilho, v.magico?.[0] ?? T.c, 0.9); v.halo(0, -94, 26 + 14 * brilho, v.magico?.[1] ?? '#ffffff', 0.9); } return; }
  v.path(WOOD, (g) => g.roundRect(-6, -78, 12, 150, 5)); v.path(GOLD, (g) => { g.moveTo(-20, -72); g.lineTo(20, -72); g.lineTo(12, -56); g.lineTo(-12, -56); }, 6); v.path(brilho ? v.magico?.[0] ?? '#ffb02a' : T.l, (g) => g.arc(0, -94, 21 + 7 * brilho, 0, TAU)); if (brilho) v.path(v.magico?.[1] ?? '#fff3c0', (g) => g.arc(0, -94, 14, 0, TAU), 0);
}
function base(v, T, run, longa) {
  const s = Math.sin(run), perna = (dx, k) => v.path('#2b2733', (g) => g.roundRect(dx - 13, -30 - Math.max(0, k) * 14, 26, 30, 8)); perna(-18, s); perna(18, -s);
  v.path(T.c, (g) => { g.moveTo(-34, -92); g.quadraticCurveTo(0, -108, 34, -92); g.lineTo(longa ? 48 : 38, longa ? -10 : -26); g.quadraticCurveTo(0, longa ? 0 : -12, longa ? -48 : -38, longa ? -10 : -26); });
  v.g.fillStyle = T.d; v.g.fillRect(-37, -50, 74, 12);
}
const mao = (v, x, y, team, giro = -1) => { if (!temArte('mao-' + team)) return v.path(SKIN, (g) => g.arc(x, y, 13, 0, TAU)); const g = v.g; g.save(); g.translate(x, y); g.rotate(giro); punho(g, team, giro); g.restore(); };

export function soldado(v, T, team, classe, pose, k) {
  const g = v.g, run = pose === 'anda' ? (k / POSES.anda) * TAU : 0, a = pose === 'ataque' ? k / (POSES.ataque - 1) : 0, bate = Math.sin(Math.PI * Math.min(1, a * 1.15)); g.save(); g.lineCap = 'round';
  if (classe === 'espada') {
    g.rotate(bate * 0.16); v.body(team, T, run, 0); g.save(); g.translate(20 + bate * 26, -62); const giro = pose === 'ataque' ? -2 + 3.1 * Math.min(1, a * 1.6) : -1.05 + Math.sin(run) * 0.1; g.rotate(giro); g.scale(1.12, 1.12); v.weapon(team); g.restore(); mao(v, 20 + bate * 26, -62, team, giro);
  } else if (classe === 'escudo') {
    g.rotate(bate * 0.12); if (temArte('lan-corpo-' + team)) guerreiro(g, team, run, 'lan-'); else { base(v, T, run); g.save(); g.translate(5, -116); v.path(SKIN, (g) => g.roundRect(-32, -26, 64, 50, 18)); v.path(STEEL, (g) => { g.moveTo(-38, 4); g.quadraticCurveTo(-42, -52, 0, -56); g.quadraticCurveTo(42, -52, 38, 4); g.lineTo(26, 4); g.lineTo(22, -12); g.lineTo(-10, -12); g.lineTo(-14, 22); g.lineTo(-36, 20); }); v.path(T.c, (g) => g.roundRect(-6, -74, 12, 26, 5), 6); v.eyes(9, -3, 11); g.restore(); }
    g.save(); g.translate(bate * 46, 0); if (temArte('lanca')) { g.translate(0, -70); peca(g, 'lanca'); } else { v.path(WOOD, (g) => g.roundRect(-46, -76, 150, 11, 5)); v.path(STEEL, (g) => { g.moveTo(100, -88); g.lineTo(136, -70); g.lineTo(100, -53); }); } g.restore();
    const e = (x) => (g) => { g.moveTo(-38 * x, -60 * x); g.quadraticCurveTo(0, -72 * x, 38 * x, -60 * x); g.lineTo(38 * x, 30 * x); g.quadraticCurveTo(26 * x, 58 * x, 0, 70 * x); g.quadraticCurveTo(-26 * x, 58 * x, -38 * x, 30 * x); };
    g.save(); g.translate(36 + bate * 18, -56); if (temArte('escudo-' + team)) { g.translate(6, 2); peca(g, 'escudo-' + team, 0.92); } else { v.path(STEEL, e(1)); v.path(T.c, e(0.8), 0); g.save(); g.translate(0, -6); g.scale(1.15, 1.15); v.brasao(T); g.restore(); } g.restore();
  } else if (classe === 'arco') {
    if (temArte('arq-corpo-' + team)) guerreiro(g, team, run, 'arq-'); else { v.path('#6b4022', (g) => { g.moveTo(-50, -106); g.lineTo(-26, -112); g.lineTo(-16, -44); g.lineTo(-36, -38); }); for (const x of [-46, -36]) v.path('#f4f1ec', (g) => g.rect(x, -126, 8, 18), 4); base(v, T, run);
    g.save(); g.translate(5, -116); v.path(SKIN, (g) => g.roundRect(-28, -26, 60, 50, 20)); v.path(T.d, (g) => { g.moveTo(-38, 34); g.quadraticCurveTo(-50, -34, -24, -52); g.lineTo(-44, -72); g.quadraticCurveTo(28, -66, 40, -14); g.quadraticCurveTo(10, -34, -12, -16); g.quadraticCurveTo(-22, 8, -12, 34); }); v.eyes(11, -5, 11); g.restore(); }
    const puxa = pose === 'ataque' ? (a < 0.4 ? 0.5 + a * 1.25 : 0) : 0; g.save(); g.translate(44, -66); if (pose === 'ataque') g.rotate(-0.22); arco(v, puxa); g.restore(); mao(v, 60, -68, team); if (puxa) mao(v, 34 - puxa * 34, -62, team);
  } else {
    if (temArte('mago-' + team)) { g.save(); g.rotate(Math.sin(run) * 0.045); g.translate(0, -Math.abs(Math.sin(run)) * 5); peca(g, 'mago-' + team); g.restore(); } else { base(v, T, run, true); v.path(T.l, (g) => { g.moveTo(-8, -40); g.lineTo(8, -40); g.lineTo(13, -6); g.lineTo(-13, -6); }, 0);
    g.save(); g.translate(5, -116); v.path(SKIN, (g) => g.roundRect(-30, -28, 60, 50, 18)); v.path('#f4f1ec', (g) => { g.moveTo(-30, 0); g.quadraticCurveTo(4, 14, 34, 2); g.quadraticCurveTo(36, 40, 10, 66); g.quadraticCurveTo(-34, 40, -30, 0); }, 6); v.eyes(8, -5, 11);
    v.path(T.d, (g) => { g.moveTo(-54, -14); g.quadraticCurveTo(0, -34, 54, -18); g.quadraticCurveTo(44, -32, 30, -34); g.quadraticCurveTo(20, -78, -22, -104); g.quadraticCurveTo(-14, -84, -28, -32); g.quadraticCurveTo(-48, -28, -54, -14); }); g.fillStyle = GOLD; g.fillRect(-27, -42, 56, 9); g.restore(); }
    const mx = temArte('mago-' + team) ? 10 : 0; g.save(); g.translate(48 + mx + bate * 14, -58 - bate * 22); g.rotate(bate * 0.3); cajado(v, T, pose === 'ataque' ? Math.max(0.3, bate) : 0, team); g.restore(); mao(v, 46 + mx + bate * 14, -56 - bate * 22, team);
  }
  g.restore();
}
export function emblema(v, T, team, classe) { // ícone da classe, centrado, ~100 de altura
  const g = v.g; if (classe === 'escudo') { g.scale(1.05, 1.05); v.shield(T, false); } else if (classe === 'espada') { g.rotate(-Math.PI / 4); g.translate(-52, 0); v.weapon(1); } else if (classe === 'arco') { g.scale(0.8, 0.8); g.translate(-10, 0); arco(v, 0.4); } else { g.rotate(0.35); g.scale(0.72, 0.72); g.translate(0, 16); cajado(v, T, 0, team); }
}
