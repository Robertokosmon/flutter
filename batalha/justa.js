// Desenho do que só existe no torneio: a cerca, a tabela, o cartaz de cada duelo e o Cavaleiro Negro.
import { W, ARENA, FPS } from './sim.js';
import { TORNEIO, NEGRO } from './torneio.js';
import { barraPoder } from './brasoes.js';
import { temArte, guerreiro } from './arte.js';
const TAU = Math.PI * 2, OURO = '#ffd35a', FUNDO = '#1d1924', PEDRA = '#4c4657';
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, ease = (t) => 1 - Math.pow(1 - clamp(t), 3), back = (t) => { t = clamp(t) - 1; return 1 + 2.7 * t * t * t + 1.7 * t * t; };
const escudo = (v, t, x, y, s, gira = 0) => { const g = v.g; g.save(); g.translate(x, y); g.rotate(gira); g.scale(s, s); v.shield(v.T[t], false); g.restore(); };
const coroa = (v, x, y, s) => { const g = v.g; g.save(); g.translate(x, y); g.scale(s, s); v.path(OURO, (g) => { g.moveTo(-22, 12); g.lineTo(-27, -14); g.lineTo(-11, -3); g.lineTo(0, -21); g.lineTo(11, -3); g.lineTo(27, -14); g.lineTo(22, 12); }, 6); g.restore(); };
const pontos = (v, t, x, y, n, r, novo = 1) => { for (let i = 0; i < 3; i++) { const X = x + i * r * 2.75; v.path('#3a3345', (g) => g.arc(X, y, r, 0, TAU), 5); if (i < n) v.path(v.T[t].c, (g) => g.arc(X, y, Math.max(0.1, r * (i === n - 1 ? novo : 1)), 0, TAU), 0); } };

// ---- na arena ----
export function chaoDaFila(v, sim) { // a faixa de baixo, onde os outros assistem
  const g = v.g, y = sim.cerca; g.fillStyle = 'rgba(10,7,16,.55)'; g.fillRect(ARENA.x, y, ARENA.w, ARENA.y + ARENA.h - y); if (sim.trava) { g.fillStyle = `rgba(7,4,14,${0.6 * clamp(sim.trava.t * 5)})`; g.fillRect(ARENA.x, ARENA.y, ARENA.w, y - ARENA.y); } if (sim.final) { g.fillStyle = 'rgba(58,20,110,.2)'; g.fillRect(ARENA.x, ARENA.y, ARENA.w, y - ARENA.y); }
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

// ---- câmera e tensão ----
const livre = (y) => (y < ARENA.y + 470 ? ARENA.y + 760 : ARENA.y + 150); // o letreiro sai de cima de quem luta no alto
const chega = (v, x, y, s, dura) => { v.foco = { x, y, s, t: dura }; }; // a câmera se aproxima por um instante
export function camera(v, sim) { // roda uma vez por quadro: perto quando os dois estão perto, mais perto nos grandes momentos
  const C = (v.lente2 ??= { x: W / 2, y: 900, s: 1 }), L = sim.etapa === 'luta' || sim.etapa === 'vence' ? sim.confronto.map((t) => sim.warriors[t]).filter((w) => w.alive) : [], Q = sim.trava; let s = 1, x = W / 2, y = ARENA.y + ARENA.h / 2, k = 0.05;
  if (L.length === 2) { x = (L[0].x + L[1].x) / 2; y = (L[0].y + L[1].y) / 2 - 60; s = Math.hypot(L[0].x - L[1].x, L[0].y - L[1].y) < 330 ? 1.1 : 1; } if (Q) { s = 1.2 + 0.2 * clamp(Q.t / TORNEIO.trava.dura); k = 0.1; }
  if (v.foco && (v.foco.t -= 1 / FPS) > 0 && L.length) { ({ x, y, s } = v.foco); y -= 60; k = 0.16; } if (!L.length || sim.etapaT < 0.2) k = 0.14;
  C.s = lerp(C.s, s, k); C.x = lerp(C.x, x, k); C.y = lerp(C.y, y, k); if (C.s < 1.004 && s === 1) C.s = 1;
}
export function comCamera(v, sim, cena) { // mostra só a arena, aproximada; o muro e o nome ficam parados por cima
  const C = v.lente2, g = v.g; v.vista = null; if (!C || C.s === 1) return cena(); const { x, y, w, h } = ARENA, cx = clamp(C.x, x + w / 2 / C.s, x + w - w / 2 / C.s), cy = clamp(C.y, y + h / 2 / C.s, y + h - h / 2 / C.s);
  v.vista = [cx - w / 2 / C.s, cx + w / 2 / C.s, cy - h / 2 / C.s]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x + w / 2, y + h / 2); g.scale(C.s, C.s); g.translate(-cx, -cy); cena(); g.restore(); v.vista = null; v.walls(); v.placa();
}
export function tensao(v, sim) { // batida do coração nas bordas quando alguém está por um fio
  const g = v.g, { x, y, w, h } = ARENA, perto = sim.nivel !== undefined ? sim.over === null && sim.restam === 1 : sim.over === null && sim.etapa === 'luta' && sim.alive().some((o) => o.sangue && o.hp < o.max * 0.35); v.medo = lerp(v.medo ?? 0, perto ? 1 : 0, 0.06); if (v.medo < 0.02) return;
  const b = (v.f % 48) / 48, p = Math.max(Math.exp(-b * 9), 0.7 * Math.exp(-Math.abs(b - 0.28) * 16)), G = g.createRadialGradient(x + w / 2, y + h / 2, h * 0.36, x + w / 2, y + h / 2, h * 0.76); G.addColorStop(0, 'rgba(255,20,40,0)'); G.addColorStop(1, `rgba(255,20,40,${(0.2 + 0.4 * p) * v.medo})`); g.fillStyle = G; g.fillRect(x, y, w, h);
}
export function forcas(v, sim) { // as armas travadas: faíscas e o cabo de guerra das cores
  const Q = sim.trava; if (!Q) return; const g = v.g, A = Q.a.cor ?? v.T[Q.a.team], B = Q.b.cor ?? v.T[Q.b.team], X = Q.x + Q.f * 62, alto = Q.a.porte || Q.b.porte ? 1.2 : 1, Y = Q.y - 88 * alto, k = clamp(Q.t / TORNEIO.trava.dura); v.halo(X, Y, 150 + 90 * k, '#fff1b0', 0.6 + 0.4 * Math.sin(v.f * 1.1));
  if (v.f % 2 === 0) v.burst(X, Y, 3 + Math.floor(k * 5), v.f % 4 ? '#fff1b0' : '#ffffff', 620 + 400 * k, { s: 4 + 3 * k, t: 0.35 }); v.shake = Math.max(v.shake, 3 + 9 * k);
  const L = 400, x = clamp(X, ARENA.x + 270, ARENA.x + ARENA.w - 270) - L / 2, y = Q.y + 46, m = L * (0.5 + clamp(Q.f, -1, 1) * 0.5); v.path(FUNDO, (g) => g.roundRect(x - 6, y - 6, L + 12, 44, 14), 8); g.fillStyle = A.c; g.fillRect(x, y, m, 32); g.fillStyle = B.c; g.fillRect(x + m, y, L - m, 32); v.path('#fff', (g) => g.roundRect(x + m - 7, y - 12, 14, 56, 6), 5);
}
export function ameaca(v, sim) { // logo na abertura, a sombra de quem espera o campeão
  if (sim.etapa !== 'abre' || !sim.avisou) return; const t = sim.etapaT, D = TORNEIO.ameaca, a = clamp(t * 6) * clamp((D - t) * 4), g = v.g, { x, y, w, h } = ARENA; if (a <= 0) return; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.globalAlpha = 0.93 * a; g.fillStyle = '#07040e'; g.fillRect(x, y, w, h); g.globalAlpha = a;
  v.halo(W / 2, y + 620, 620, '#7a2fff', 0.55); g.save(); g.translate(W / 2, y + 1130 - 40 * clamp(t / D)); const s = 4.3 + 0.5 * (t / D); g.scale(s, s); if (temArte('corpo-5')) guerreiro(g, 5, 0); else corpoNegro(v, v.T[NEGRO], Math.sin(t * 2) * 0.2); g.restore();
  const G = g.createLinearGradient(0, y + 620, 0, y + h); G.addColorStop(0, 'rgba(7,4,14,0)'); G.addColorStop(0.75, 'rgba(7,4,14,.96)'); g.fillStyle = G; g.fillRect(x, y, w, h); if (t > 0.35) { const k = back((t - 0.35) / 0.3); g.translate(W / 2, y + 985); g.scale(k, k); v.label('O campeão enfrenta', 0, -36, 84, '#fff'); v.label('o Cavaleiro Negro', 0, 62, 112, v.T[NEGRO].c); } g.restore();
}

// ---- acontecimentos ----
export function eventoTorneio(v, e, sim) { // devolve true se já cuidou de tudo
  if (['salvou', 'sangue', 'trava', 'reforco', 'tudo', 'tomba'].includes(e.type)) v.baloes = []; // nos grandes momentos, ninguém fala por cima
  const T = v.T[e.team];
  if (e.type === 'derruba') {
    chega(v, e.x, e.y, 1.3, 1); const w = v.T[e.by]; v.burst(e.x, e.y - 40, 46, T.c, 820, { s: 11, t: 0.8 }); v.burst(e.x, e.y, 14, '#cfc4b5', 260, { s: 22, t: 0.7, g: -50, kind: 'dust' }); v.rings.push({ x: e.x, y: e.y, r: 20, v: 1000, a: 1.2, c: w.c, w: 20 }); v.shake = 24; v.flash = 0.35; v.pop[e.by] = 1; v.ganhou = v.f;
    v.banner = { s: `${w.name} venceu!`, c: w.c, sub: e.v > 1 ? `${e.v} vitórias` : 'Primeira vitória', subC: '#fff', t: 0, life: TORNEIO.vence + 0.25, y: livre(e.y) }; return true;
  }
  if (e.type === 'lutem') { v.rings.push({ x: e.x, y: e.y, r: 20, v: 900, a: 0.9, c: '#fff1b0', w: 10 }); v.shake = Math.max(v.shake, 6); if (e.final) v.banner = { s: 'Luta final!', c: '#fff', t: 0, life: 0.9 }; return true; }
  if (e.type === 'salvou') { v.burst(e.x, e.y - 40, 40, T.c, 900, { s: 10, t: 0.7 }); v.burst(e.x, e.y - 40, 16, '#ffffff', 700, { s: 6, t: 0.4 }); v.burst(e.x, e.y, 12, '#cfc4b5', 260, { s: 20, t: 0.6, g: -50, kind: 'dust' }); v.rings.push({ x: e.x, y: e.y - 30, r: 20, v: 1100, a: 1.3, c: '#ffffff', w: 20 }); v.shake = 26; v.flash = 0.45; chega(v, e.x, e.y, 1.34, 1.1); v.banner = { s: 'O escudeiro salvou!', c: v.T[e.by].c, sub: 'Ele se jogou na frente', subC: '#fff', t: 0, life: 1.35, z: 112, y: livre(e.y) }; return true; }
  if (e.type === 'sangue') { v.text('Sangue nos olhos!', e.x, e.y - 255, '#ff4354', 62, { life: 1.3, m: 235 }); v.rings.push({ x: e.x, y: e.y - 50, r: 30, v: 560, a: 1.1, c: '#ff2020', w: 16 }); v.shake = Math.max(v.shake, 10); chega(v, e.x, e.y, 1.16, 0.7); return true; }
  if (e.type === 'trava') { v.banner = { s: 'Medindo forças!', c: '#fff', t: 0, life: 1.3, z: 118 }; v.burst(e.x, e.y - 30, 30, '#fff1b0', 900, { s: 5, t: 0.5 }); v.shake = 14; v.flash = 0.25; return true; }
  if (e.type === 'travafim') { v.burst(e.x, e.y - 60, 50, '#fff1b0', 1100, { s: 6, t: 0.6 }); v.burst(e.x, e.y - 60, 34, T.c, 900, { s: 11, t: 0.8 }); v.rings.push({ x: e.x, y: e.y - 50, r: 20, v: 1200, a: 1.3, c: T.c, w: 24 }); v.shake = 32; v.flash = 0.45; return true; }
  if (e.type === 'win') v.banner = null; // o letreiro da vitória não divide a tela com outro
  if (e.type === 'tudo') { v.banner = { s: 'Tudo ou nada!', c: '#ff4354', sub: 'Agora cada golpe dói mais', subC: '#fff', t: 0, life: 1.5, z: 118 }; v.shake = 14; return true; }
  if (e.type === 'tomba') { v.banner = null; v.text('O gigante caiu!', e.x, Math.max(ARENA.y + 200, e.y - 300), OURO, 84, { life: 1.6, m: 235 }); v.shake = 26; v.rings.push({ x: e.x, y: e.y - 40, r: 30, v: 700, a: 1.2, c: v.T[e.team].c, w: 20 }); chega(v, e.x, e.y, 1.2, 1.3); return true; }
  if (e.type === 'reforco') { v.banner = { s: 'Todos contra ele!', c: '#fff', sub: 'Os escudeiros entraram', subC: OURO, t: 0, life: 1.7, z: 118 }; v.shake = 16; for (const s of sim.squires) if (s.team !== e.team) v.rings.push({ x: s.x, y: s.y - 30, r: 16, v: 520, a: 1, c: v.T[s.team].c, w: 12 }); return true; }
  if (e.type === 'ameaca') { v.shake = 26; return true; }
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
      g.fillStyle = '#fff'; g.fillRect(i ? x + 3 : x + L - 3 - (L - 6) * q, y + 3, (L - 6) * q, 26); g.fillStyle = r < 0.25 && v.f % 20 < 10 ? '#fff' : T.c; g.fillRect(i ? x + 3 : x + L - 3 - (L - 6) * r, y + 3, (L - 6) * r, 26); barraPoder(v, t, x + 3, y + 41, L - 6, 8, w.poder, '#fff0ae'); if (!w.porte && sim.etapa === 'luta') { g.save(); g.translate(0, -34); v.gains(sim, w, i ? M + 172 : M - 172); g.restore(); }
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
