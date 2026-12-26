// Desenho do que só existe no torneio: a cerca, a tabela, o cartaz de cada duelo e o Cavaleiro Negro.
import { W, ARENA, FPS } from './sim.js';
import { TORNEIO, NEGRO } from './torneio.js';
import { barraPoder } from './brasoes.js';
const TAU = Math.PI * 2, OURO = '#ffd35a', FUNDO = '#1d1924', PEDRA = '#4c4657';
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, ease = (t) => 1 - Math.pow(1 - clamp(t), 3), back = (t) => { t = clamp(t) - 1; return 1 + 2.7 * t * t * t + 1.7 * t * t; };
const escudo = (v, t, x, y, s, gira = 0) => { const g = v.g; g.save(); g.translate(x, y); g.rotate(gira); g.scale(s, s); v.shield(v.T[t], false); g.restore(); };
const coroa = (v, x, y, s) => { const g = v.g; g.save(); g.translate(x, y); g.scale(s, s); v.path(OURO, (g) => { g.moveTo(-22, 12); g.lineTo(-27, -14); g.lineTo(-11, -3); g.lineTo(0, -21); g.lineTo(11, -3); g.lineTo(27, -14); g.lineTo(22, 12); }, 6); g.restore(); };
const pontos = (v, t, x, y, n, r, novo = 1) => { for (let i = 0; i < 3; i++) { const X = x + i * r * 2.75; v.path('#3a3345', (g) => g.arc(X, y, r, 0, TAU), 5); if (i < n) v.path(v.T[t].c, (g) => g.arc(X, y, Math.max(0.1, r * (i === n - 1 ? novo : 1)), 0, TAU), 0); } };

// ---- na arena ----
export function chaoDaFila(v, sim) { // a faixa de baixo, onde os outros assistem
  const g = v.g, y = sim.cerca; g.fillStyle = 'rgba(10,7,16,.55)'; g.fillRect(ARENA.x, y, ARENA.w, ARENA.y + ARENA.h - y); if (sim.final) { g.fillStyle = 'rgba(58,20,110,.2)'; g.fillRect(ARENA.x, ARENA.y, ARENA.w, y - ARENA.y); }
}
export function cerca(v, sim) { // estacas com bandeirinhas das quatro cores
  const g = v.g, y = sim.cerca, n = 9, passo = ARENA.w / n; g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(ARENA.x, y - 3, ARENA.w, 9);
  v.path('#5d3a1e', (g) => g.rect(ARENA.x - 4, y - 30, ARENA.w + 8, 11), 5);
  for (let i = 0; i < n; i++) { const a = ARENA.x + i * passo; g.strokeStyle = '#0c0a10'; g.lineWidth = 5; g.beginPath(); g.moveTo(a, y - 58); g.quadraticCurveTo(a + passo / 2, y - 40, a + passo, y - 58); g.stroke(); for (let j = 0; j < 3; j++) { const q = (j + 0.5) / 3, x = a + passo * q, z = y - 58 + 18 * 2 * q * (1 - q) + 1, b = Math.sin(v.f * 0.07 + i + j) * 3; v.path(v.T[(i * 3 + j) % 4].c, (g) => { g.moveTo(x - 13, z); g.lineTo(x + 13, z); g.lineTo(x + b, z + 27); }, 4); } }
  for (let i = 0; i <= n; i++) { const x = clamp(ARENA.x + i * passo, ARENA.x + 6, ARENA.x + ARENA.w - 6); v.path('#7a4a26', (g) => { g.moveTo(x - 7, y + 4); g.lineTo(x - 7, y - 60); g.lineTo(x, y - 72); g.lineTo(x + 7, y - 60); g.lineTo(x + 7, y + 4); }, 5); }
}
export const pulo = (sim, y) => 74 * Math.max(0, 1 - Math.abs(y - sim.cerca) / 95); // quem entra ou sai salta a cerca
export function queda(v, sim) { // a sombra cresce no chão e ele despenca
  const n = sim.negro, g = v.g, k = clamp(sim.etapaT / TORNEIO.queda), alto = 1300 * (1 - k * k); g.save(); g.fillStyle = `rgba(0,0,0,${0.25 + 0.45 * k})`; g.beginPath(); g.ellipse(n.x, n.y, 100 * k + 10, 32 * k + 3, 0, 0, TAU); g.fill(); g.beginPath(); g.rect(ARENA.x, ARENA.y - 20, ARENA.w, ARENA.h); g.clip(); g.translate(0, -alto); v.boneco({ ...n, state: 'charge' }, sim); g.restore();
}
export function escurece(v, sim) { // a chegada dele apaga a arena
  if (sim.etapa !== 'chega') return; const g = v.g, t = sim.etapaT, a = 0.62 * clamp(t * 5) * clamp((TORNEIO.chega - t) * 2.5); if (a <= 0) return; g.globalAlpha = a; g.fillStyle = '#07040e'; g.fillRect(ARENA.x, ARENA.y, ARENA.w, ARENA.h); g.globalAlpha = 1; if (sim.negro.alive) { v.halo(sim.negro.x, sim.negro.y - 120, 420, '#7a2fff', a); v.boneco(sim.negro, sim); }
}

// ---- acontecimentos ----
export function eventoTorneio(v, e, sim) { // devolve true se já cuidou de tudo
  const T = v.T[e.team];
  if (e.type === 'derruba') {
    const w = v.T[e.by]; v.burst(e.x, e.y - 40, 46, T.c, 820, { s: 11, t: 0.8 }); v.burst(e.x, e.y, 14, '#cfc4b5', 260, { s: 22, t: 0.7, g: -50, kind: 'dust' }); v.rings.push({ x: e.x, y: e.y, r: 20, v: 1000, a: 1.2, c: w.c, w: 20 }); v.shake = 24; v.flash = 0.35; v.pop[e.by] = 1; v.ganhou = v.f;
    v.banner = { s: `${w.name} venceu!`, c: w.c, sub: e.v > 1 ? `${e.v} vitórias` : 'Primeira vitória', subC: '#fff', t: 0, life: TORNEIO.vence + 0.25 }; return true;
  }
  if (e.type === 'lutem') { v.rings.push({ x: e.x, y: e.y, r: 20, v: 900, a: 0.9, c: '#fff1b0', w: 10 }); v.shake = Math.max(v.shake, 6); if (e.final) v.banner = { s: 'Luta final!', c: '#fff', t: 0, life: 0.9 }; return true; }
  if (e.type === 'confronto') { v.marks = []; v.banner = null; return true; }
  if (e.type === 'classifica') { v.banner = null; return true; }
  if (e.type === 'negro') { v.banner = { s: 'Cavaleiro Negro', c: T.c, sub: 'Agora é com o campeão', subC: '#fff', t: 0, life: TORNEIO.chega - 0.15, z: 124 }; return true; }
  if (e.type === 'negrocai') { v.shake = 44; v.flash = 0.4; v.burst(e.x, e.y, 40, '#4a4654', 520, { s: 34, t: 1, g: -80, kind: 'dust' }); v.burst(e.x, e.y - 20, 40, T.c, 900, { s: 11, t: 0.9 }); for (const [r, q] of [[30, 1300], [10, 850]]) v.rings.push({ x: e.x, y: e.y, r, v: q, a: 1.3, c: T.c, w: 24 }); return true; }
  return false;
}

// ---- placar ----
export function hudTorneio(v, sim) {
  const g = v.g, M = W / 2, [a, b] = sim.confronto, luta = sim.confronto.length === 2 && !(sim.etapa === 'chega' && !sim.negro.alive);
  if (luta) { // os dois da vez, frente a frente
    [a, b].forEach((t, i) => {
      const w = sim.warriors[t], T = v.T[t], L = 452, x = i ? M + 42 : M - 42 - L, r = clamp(w.hp / w.max), q = clamp(v.hp[t]), y = 164; v.label(T.name, i ? x + L : x, 132, 52, T.c, { align: i ? 'right' : 'left' }); v.path(FUNDO, (g) => g.roundRect(x, y, L, 32, 8), 8);
      g.fillStyle = '#fff'; g.fillRect(i ? x + 3 : x + L - 3 - (L - 6) * q, y + 3, (L - 6) * q, 26); g.fillStyle = r < 0.25 && v.f % 20 < 10 ? '#fff' : T.c; g.fillRect(i ? x + 3 : x + L - 3 - (L - 6) * r, y + 3, (L - 6) * r, 26); barraPoder(v, t, x + 3, y + 41, L - 6, 8, w.poder, '#fff0ae');
    }); v.label('x', M, 172, 62, '#fff');
  } else v.label(sim.etapa === 'abre' ? '6 duelos, 1 vaga na final' : sim.etapa === 'tabela' ? 'Quem vai para a final?' : 'Luta final', M, 164, 72, '#fff');
  const lw = 236, vao = 15, x0 = M - (lw * 4 + vao * 3) / 2, y = 226, m = Math.max(...sim.tabela.map((q) => q.v)), primeiro = sim.final ? sim.campeao : -1;
  sim.tabela.forEach((q, i) => { // a tabela o tempo todo à vista
    const x = x0 + i * (lw + vao), T = v.T[i], joga = sim.confronto.includes(i), k = 1 + v.pop[i] * 0.1, lider = sim.final ? i === primeiro : q.v > 0 && q.v === m; g.save(); if (sim.final && i !== primeiro) g.globalAlpha *= 0.4; g.translate(x + lw / 2, y + 36); g.scale(k, k); if (joga && !sim.final) v.halo(0, 0, 150, T.c, 0.45);
    v.path(joga || i === primeiro ? T.c : PEDRA, (g) => g.roundRect(-lw / 2, -36, lw, 72, 14), 6); v.path(FUNDO, (g) => g.roundRect(-lw / 2 + 6, -30, lw - 12, 60, 10), 0); escudo(v, i, -lw / 2 + 42, 1, 0.56); v.label(T.name, -lw / 2 + 76, -11, 33, T.c, { align: 'left', lw: 0.01 }); pontos(v, i, -lw / 2 + 87, 16, q.v, 9.5, back(clamp((v.f - (v.ganhou ?? -99)) / 18))); if (lider) coroa(v, lw / 2 - 30, -33, 0.92); g.restore();
  });
  const s = sim.final ? 'Final' : sim.etapa === 'abre' ? 'Torneio' : `Duelo ${Math.min(sim.n, 5) + 1} de 6`, z = sim.final ? 190 : 290; if (sim.etapa === 'tabela') return; g.save(); g.translate(M, 330); v.path(PEDRA, (g) => g.roundRect(-z / 2, -30, z, 60, 13)); v.path(FUNDO, (g) => g.roundRect(-z / 2 + 8, -22, z - 16, 44, 8), 0); v.label(s, 0, 2, 38, sim.final ? OURO : '#fff', { lw: 0.01 }); g.restore();
}
function vale(sim) { // no último duelo, o que está em jogo (só o que é certo)
  if (sim.n !== 5) return null; const T = sim.tabela, J = sim.confronto, garante = J.filter((t) => T.every((o) => o.team === t || T[t].v + 1 > o.v)); return garante.length === 2 ? ['Quem vencer vai à final!', OURO] : garante.length === 1 ? [garante[0], null] : null;
}
export function cartaz(v, sim) { // os escudos se chocam enquanto os dois entram
  if (sim.etapa !== 'entra') return; const g = v.g, t = sim.etapaT, bate = 0.3, u = t - bate, sai = clamp((TORNEIO.entra - t) / 0.18), y = 700, tr = u > 0 ? Math.exp(-u * 9) * 12 : 0; g.save(); g.globalAlpha = sai; g.translate(W / 2 + Math.sin(t * 90) * tr, Math.cos(t * 71) * tr);
  sim.confronto.forEach((c, i) => { const d = i ? 1 : -1, x = d * (u < 0 ? lerp(900, 130, (t / bate) ** 2) : lerp(130, 262, ease(u / 0.35))), T = v.T[c]; v.halo(x, y, 260, T.c, 0.7 * sai); escudo(v, c, x, y, 2.5, u < 0 ? 0 : d * 0.12 * Math.exp(-u * 6)); if (u > 0.05) { g.save(); g.globalAlpha = sai * clamp((u - 0.05) * 8); v.label(T.name, x, y + 172, 84, T.c); g.restore(); } });
  if (u > 0) { const k = back(u / 0.2); g.save(); g.translate(0, y); g.scale(k, k); v.label('x', 0, 0, 130, '#fff'); g.restore(); v.label(sim.n === 5 ? 'Último duelo!' : `Duelo ${sim.n + 1}`, 0, y - 205, 104, '#fff'); const q = vale(sim); if (q) v.label(q[1] ? q[0] : `Se o ${v.T[q[0]].name} vencer, vai à final!`, 0, y + 275, 62, q[1] ?? v.T[q[0]].c); }
  g.restore();
}
export function classificacao(v, sim) { // a tabela final, do último para o primeiro
  if (sim.etapa !== 'tabela') return; const g = v.g, t = sim.etapaT, some = clamp((TORNEIO.tabela - t) * 5), { x, y, w, h } = ARENA, L = sim.classificacao(), empate = L[0].v === L[1].v, luz = clamp((t - 1.55) * 4);
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.globalAlpha = 0.94 * clamp(t * 6) * some; g.fillStyle = '#0d0a12'; g.fillRect(x, y, w, h); g.globalAlpha = some; v.label('Classificação', W / 2, y + 120, 112, '#fff'); v.label('vitórias', W / 2 + 175, y + 222, 40, '#b9b2c6', { lw: 0.01 }); v.label('vida', W / 2 + 385, y + 222, 40, '#b9b2c6', { lw: 0.01 });
  L.forEach((q, i) => {
    const u = t - 0.15 - (3 - i) * 0.32; if (u < 0) return; const T = v.T[q.team], cy = y + 335 + i * 178, k = i ? 1 : 1 + 0.05 * luz * (1 + 0.25 * Math.sin(v.f * 0.2)); g.save(); g.globalAlpha = some * (i ? 1 - 0.55 * luz : 1); g.translate(W / 2 + (1 - Math.min(back(u / 0.28), 1.03)) * (i % 2 ? 1100 : -1100), cy); g.scale(k, k); if (!i && luz) v.halo(0, 0, 620, T.c, 0.6 * luz);
    v.path(!i && luz > 0.5 ? OURO : T.c, (g) => g.roundRect(-455, -72, 910, 144, 24), 9); v.path(FUNDO, (g) => g.roundRect(-446, -63, 892, 126, 17), 0); v.label(`${i + 1}º`, -385, 4, 80, i ? '#cfc7dc' : OURO); escudo(v, q.team, -275, 4, 1.12); v.label(T.name, -205, 4, 74, T.c, { align: 'left' }); pontos(v, q.team, 112, 4, q.v, 23); v.label(`${Math.round(q.vida / 3)}%`, 385, 4, 58, '#fff', { lw: 0.01 }); if (!i && luz) coroa(v, -385, -78, 1.5 * back(luz)); g.restore();
  });
  if (luz) { const k = back((t - 1.55) / 0.3); g.save(); g.translate(W / 2, y + 1045); g.scale(k, k); v.label(`${v.T[L[0].team].name} está na final!`, 0, 0, 92, v.T[L[0].team].c); if (empate) v.label('Empate! Decidiu a vida que sobrou.', 0, 74, 48, '#fff'); g.restore(); } g.restore();
}

// ---- o Cavaleiro Negro (mesma origem dos outros guerreiros: os pés) ----
export function corpoNegro(v, T, run) {
  const g = v.g, s = Math.sin(run), leg = (d, k) => { v.path('#221f2b', (g) => g.roundRect(d - 14, -32 - Math.max(0, k) * 12, 28, 32, 6)); v.path('#4b4559', (g) => g.roundRect(d - 14, -32 - Math.max(0, k) * 12, 28, 11, 4), 4); };
  v.path(T.d, (g) => { g.moveTo(-34, -96); g.quadraticCurveTo(-82, -46, -74 - s * 7, -4); g.lineTo(-60, -20); g.lineTo(-52 - s * 5, 0); g.lineTo(-40, -18); g.lineTo(-28, -4); g.lineTo(-14, -24); g.lineTo(0, -84); }); // capa rasgada
  leg(-19, s); leg(19, -s);
  v.path('#2f2a3a', (g) => { g.moveTo(-36, -94); g.quadraticCurveTo(0, -110, 36, -94); g.lineTo(40, -28); g.quadraticCurveTo(0, -12, -40, -28); }); v.path('#46405a', (g) => { g.moveTo(-4, -96); g.lineTo(27, -88); g.lineTo(22, -54); g.lineTo(4, -46); g.lineTo(-14, -56); g.lineTo(-18, -90); }, 0); g.fillStyle = T.c; g.fillRect(-39, -46, 78, 9); v.path('#d9d3e6', (g) => g.arc(6, -41, 11, 0, TAU), 5); g.fillStyle = '#0c0a10'; for (const x of [2, 10]) { g.beginPath(); g.arc(x, -42, 2.8, 0, TAU); g.fill(); }
  for (const d of [-1, 1]) v.path('#3a3448', (g) => { g.moveTo(d * 22, -100); g.quadraticCurveTo(d * 50, -108, d * 56, -76); g.lineTo(d * 26, -74); }); for (const d of [-1, 1]) v.path('#8d86a0', (g) => { g.moveTo(d * 36, -100); g.lineTo(d * 60, -124); g.lineTo(d * 52, -92); }, 5); // ombreiras com espinhos
  g.save(); g.translate(5, -118);
  for (const d of [-1, 1]) v.path('#8d86a0', (g) => { g.moveTo(d * 24, -34); g.quadraticCurveTo(d * 66, -38, d * 60, -90); g.quadraticCurveTo(d * 40, -62, d * 10, -50); }); // chifres
  v.path('#2a2534', (g) => { g.moveTo(-38, 26); g.lineTo(-41, -20); g.quadraticCurveTo(-30, -60, 2, -62); g.quadraticCurveTo(36, -58, 42, -20); g.lineTo(38, 22); g.lineTo(12, 42); g.quadraticCurveTo(-20, 42, -38, 26); }); v.path('#46405a', (g) => { g.moveTo(2, -60); g.lineTo(12, -58); g.lineTo(14, 40); g.lineTo(4, 40); }, 0); // elmo com a quina na frente
  g.fillStyle = '#08060c'; g.beginPath(); g.moveTo(-20, -19); g.lineTo(5, -7); g.lineTo(39, -21); g.lineTo(38, -5); g.lineTo(7, 6); g.lineTo(-17, -3); g.fill(); v.halo(-5, -8, 30, '#ff2020', 0.9); v.halo(24, -9, 30, '#ff2020', 0.9); g.fillStyle = '#ff3a3a'; g.beginPath(); g.moveTo(-14, -14); g.lineTo(2, -5); g.lineTo(-11, -4); g.moveTo(34, -16); g.lineTo(14, -5); g.lineTo(31, -6); g.fill();
  g.fillStyle = '#08060c'; for (const x of [-8, 0, 20, 28]) g.fillRect(x, 14, 4, 13); g.restore();
}
export function espadaNegra(v, T) { // larga e serrilhada, com o fio aceso
  v.path(T.c, (g) => { g.moveTo(14, -15); g.lineTo(44, -17); g.lineTo(50, -24); g.lineTo(60, -17); g.lineTo(84, -18); g.lineTo(90, -25); g.lineTo(100, -17); g.lineTo(128, -14); g.lineTo(152, 0); g.lineTo(128, 14); g.lineTo(14, 15); }); v.path('#231d30', (g) => { g.moveTo(14, -9); g.lineTo(124, -9); g.lineTo(142, 0); g.lineTo(124, 8); g.lineTo(14, 9); }, 0); v.path('#8d86a0', (g) => { g.moveTo(4, -32); g.lineTo(16, -26); g.lineTo(17, 26); g.lineTo(4, 32); g.lineTo(8, 0); }); v.path('#3a2a1c', (g) => g.roundRect(-24, -6, 32, 12, 4)); v.path('#d9d3e6', (g) => g.arc(-26, 0, 8, 0, TAU), 5);
}
export function fimDoTorneio(v, sim, k) { // o letreiro de quem venceu
  const T = v.T[v.winner], negro = v.winner === NEGRO, g = v.g, s = back(k / 0.35); g.save(); g.translate(W / 2, 400); g.scale(s, s); v.label(T.name, 0, -60, negro ? 136 : 170, T.c); v.label(negro ? 'venceu!' : 'é o campeão!', 0, 70, negro ? 120 : 112, '#fff'); v.label(sim.resumo, 0, 168, 64, OURO); g.restore();
}
