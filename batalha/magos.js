// Modo "Mago contra mago": o chão começa sem dono e cada magia pinta um pedaço. Quando não sobra chão livre,
// ganha quem dominou mais. Ninguém morre: quem é atingido fica tonto e perde tempo.
import { Sim, FPS, ARENA, CELL, COLS, ROWS, W, DEITADO } from './sim.js';
import { especial, acumula } from './especial.js';
const LIVRE = 4, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const MAGIA = { // em pé, onde é um duelo só, cada magia pinta menos chão e a luta dura mais
  andar: 235, get cad() { return DEITADO ? [0.5, 0.8] : [0.72, 1.1]; }, get prepara() { return DEITADO ? 0.2 : 0.26; }, esfera: { vel: 820, get raio() { return DEITADO ? 92 : 50; } }, raio: { alcance: 640, get larg() { return DEITADO ? 40 : 24; }, dura: 0.34 }, meteoro: { get raio() { return DEITADO ? 150 : 98; }, aviso: 0.95, cada: [6.5, 9] },
  tonto: 0.55, teleporte: { chance: 0.42, cada: 3.2, longe: 300 }, get duelos() { return DEITADO ? [0.5, 0.17] : [0.7, 0.42, 0.16]; }, duelo: { get dura() { return DEITADO ? 2.7 : 3.4; }, get explode() { return DEITADO ? 250 : 165; } }, get rastro() { return DEITADO ? 48 : 21; }, // duelos: quando sobra essa parte do chão, os dois raios se chocam
  atraso: 0.25, // quem está perdendo mira mais no chão do outro
};
export class SimMagos extends Sim {
  constructor(seed, par) {
    super(seed, par); this.total = COLS * ROWS; this.modo = 'magos'; this.magos = true; this.dupla = [this.lugar[0], this.lugar[1]]; this.rival = null; this.squires = []; this.kills = [0, 0, 0, 0]; this.esferas = []; this.meteoros = []; this.melhorias = {}; this.duelo = null; this.feitos = 0; this.tique = 0; this.avisos = [0.3, 0.1, 0.04];
    const giro = this.r() * Math.PI * 2; for (const w of this.warriors) { const l = this.dupla.indexOf(w.team); if (l < 0) { w.alive = false; w.fora = true; continue; } const a = giro + l * Math.PI, [x, y] = DEITADO ? [(l ? 1 : -1) * (430 + 170 * Math.abs(Math.cos(a))), Math.sin(a) * 180 + 45] : [Math.cos(a) * 300, Math.sin(a) * 380]; Object.assign(w, { x: W / 2 + x, y: ARENA.y + ARENA.h / 2 + 60 + y, hp: 1000, cd: 0.5 + this.r() * 0.3, target: null, tele: 1.5, chuva: this.rand(4, 7), ondula: this.r() * 6, magia: null }); w.face = w.x < W / 2 ? 1 : -1; w.aim = w.face > 0 ? 0 : Math.PI; }
    this.cells.fill(LIVRE); for (const t of this.dupla) { const w = this.warriors[t]; this.paint(w.x, w.y, 90, t); } this.contar();
  }
  contar() { const c = [0, 0, 0, 0, 0]; for (let i = 0; i < this.total; i++) c[this.cells[i]]++; this.campo = c; const [a, b] = this.dupla; this.restam = c[LIVRE]; for (const t of this.dupla) this.kills[t] = Math.round((c[t] / this.total) * 100); }
  outro(w) { return this.warriors[this.dupla[0] === w.team ? this.dupla[1] : this.dupla[0]]; }
  step() {
    this.events = []; this.frame++; if (this.parados()) return; if (this.over !== null) this.overFrames++; if (this.freeze > 0) { this.freeze--; return; }
    let ts = 1; if (this.slow > 0) { this.slow--; ts = 0.3; } const dt = ts / FPS; this.t += dt;
    const L = this.r() < 0.5 ? this.dupla : [...this.dupla].reverse(); for (const t of L) this.mago(this.warriors[t], dt);
    if (this.duelo) this.duelar(dt); this.voar(dt); this.separate(); if (this.over !== null) return;
    if (++this.tique % 12 === 0) this.fechar(); this.contar(); const f = this.restam / this.total;
    if (!this.acabando && !this.duelo && this.feitos < MAGIA.duelos.length && f <= MAGIA.duelos[this.feitos] && L.every((t) => ['run', 'conjura'].includes(this.warriors[t].state)) && dist(this.warriors[L[0]], this.warriors[L[1]]) > 330) this.comecarDuelo();
    if (this.avisos.length && f <= this.avisos[0] && this.restam) { this.avisos.shift(); const [a, b] = this.dupla, d = this.kills[a] - this.kills[b]; this.emit('faltamchao', { n: Math.max(1, Math.round(f * 100)), lider: d >= 0 ? a : b, dif: Math.abs(d) }); }
    if (!this.restam) this.acabando = true; // acabou o chão livre: ninguém lança mais nada e o que já está no ar ainda decide
    if (this.acabando && !this.duelo && !this.esferas.length && !this.meteoros.length && L.every((t) => this.warriors[t].state !== 'especial')) this.fim();
  }
  fechar() { // laje livre cercada é engolida pela cor em volta
    const C = this.cells, novo = []; for (let i = 0; i < this.total; i++) { if (C[i] !== LIVRE) continue; const c = i % COLS, r = (i / COLS) | 0, V = [c && C[i - 1], c < COLS - 1 && C[i + 1], r && C[i - COLS], r < ROWS - 1 && C[i + COLS]], v = V.filter((x, k) => x !== LIVRE && [c, c < COLS - 1, r, r < ROWS - 1][k]), viz = [c, c < COLS - 1, r, r < ROWS - 1].filter(Boolean).length; if (viz - v.length <= 1) { const q = v.filter((x) => x === v[0]).length; novo.push([i, q * 2 > v.length ? v[0] : q * 2 === v.length ? v[this.r() < 0.5 ? 0 : v.length - 1] : v.find((x) => x !== v[0])]); } }
    for (const [i, t] of novo) C[i] = t;
  }
  livres() { const L = []; for (let i = 0; i < this.total; i++) if (this.cells[i] === LIVRE) L.push(i); return L; }
  valor(x, y, raio, w) { // quanto vale pintar esse círculo
    const o = this.outro(w).team, atras = this.campo[w.team] < this.campo[o], c0 = Math.max(0, Math.floor((x - raio - ARENA.x) / CELL)), c1 = Math.min(COLS - 1, Math.floor((x + raio - ARENA.x) / CELL)), r0 = Math.max(0, Math.floor((y - raio - ARENA.y) / CELL)), r1 = Math.min(ROWS - 1, Math.floor((y + raio - ARENA.y) / CELL)), k = (0.55 + (atras ? MAGIA.atraso : 0)) * clamp((this.restam / this.total) * 2.4, 0.1, 1); let s = 0; // no fim, o que vale é o chão que sobrou
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) { const dx = ARENA.x + (c + 0.5) * CELL - x, dy = ARENA.y + (r + 0.5) * CELL - y; if (dx * dx + dy * dy > raio * raio) continue; const q = this.cells[r * COLS + c]; s += q === LIVRE ? 1 : q === o ? k : 0; } return s;
  }
  ponto(w, raio, alcance, n) { let best = null, bs = -1; const caca = this.restam < this.total * 0.3 && this.restam ? this.livres() : null; for (let i = 0; i < n; i++) { const a = this.r() * Math.PI * 2, d = this.rand(120, alcance), q = caca && i % 2 === 0 ? caca[Math.floor(this.r() * caca.length)] : -1, x = clamp(q >= 0 ? ARENA.x + ((q % COLS) + 0.5) * CELL : w.x + Math.cos(a) * d, ARENA.x + 40, ARENA.x + ARENA.w - 40), y = clamp(q >= 0 ? ARENA.y + (Math.floor(q / COLS) + 0.5) * CELL : w.y + Math.sin(a) * d, ARENA.y + 40, ARENA.y + ARENA.h - 30), s = this.valor(x, y, raio, w) + this.r() * 3; if (s > bs) { bs = s; best = { x, y, s }; } } return best; }
  move(w, dt) { super.move(w, dt); w.y = Math.max(w.y, ARENA.y + (DEITADO ? 215 : 255)); } // o chapéu não entra no placar
  mago(w, dt) {
    w.st += dt; w.cd -= dt; w.tele -= dt; w.chuva -= dt; w.hurt = Math.max(0, w.hurt - dt * 5); w.ondula += dt;
    if (this.over !== null) { w.vx = w.vy = 0; w.state = w.team === this.over ? 'win' : 'run'; return; } if (this.duelo) { w.vx *= 0.8; w.vy *= 0.8; this.move(w, dt); return; }
    const o = this.outro(w), a = Math.atan2(o.y - w.y, o.x - w.x), d = dist(w, o); if ((!this.acabando || w.state === 'especial') && especial(this, w, dt, [o])) return;
    if (w.state === 'stun') { const f = Math.exp(-5 * dt); w.vx *= f; w.vy *= f; if (w.st > w.stunFor) this.setState(w, 'run'); this.move(w, dt); return; }
    if (w.state === 'conjura' && w.st > MAGIA.prepara) { if (!w.fez) { w.fez = true; this.lancar(w, w.magia); } if (w.st > MAGIA.prepara + (w.magia.tipo === 'raio' ? MAGIA.raio.dura : 0.16)) { this.setState(w, 'run'); w.cd = this.rand(...MAGIA.cad); } }
    if (w.state === 'run' && w.cd <= 0 && !this.acabando) this.escolher(w, o, a, d);
    for (const e of this.esferas) if (e.team !== w.team && w.tele <= 0 && w.state === 'run' && Math.hypot(e.x - w.x, e.y - w.y) < 190 && (e.vx * (w.x - e.x) + e.vy * (w.y - e.y)) > 0) { w.tele = MAGIA.teleporte.cada * this.rand(0.7, 1.3); if (this.r() < MAGIA.teleporte.chance) this.teleportar(w); break; }
    // anda rodeando o outro, à procura de chão livre
    if (!w.rumo || (w.rumo.t -= dt) <= 0 || Math.hypot(w.rumo.x - w.x, w.rumo.y - w.y) < 40) w.rumo = { ...this.ponto(w, 110, 480, 7), t: this.rand(0.8, 1.6) };
    const rx = w.rumo.x - w.x, ry = w.rumo.y - w.y, k = Math.hypot(rx, ry) || 1, foge = d < 330 ? (1 - d / 330) * 2 : 0, ax = rx / k - Math.cos(a) * foge, ay = ry / k - Math.sin(a) * foge, m = Math.hypot(ax, ay) || 1, sp = MAGIA.andar * (w.state === 'conjura' ? 0.25 : 1);
    w.vx += ((ax / m) * sp - w.vx) * Math.min(1, 7 * dt); w.vy += ((ay / m) * sp - w.vy) * Math.min(1, 7 * dt); this.move(w, dt); this.paint(w.x, w.y, MAGIA.rastro, w.team);
    if (w.state === 'run') { w.aim = a; if (Math.abs(Math.cos(a)) > 0.15) w.face = Math.cos(a) > 0 ? 1 : -1; }
  }
  escolher(w, o, a, d) {
    const q = this.r(); let m;
    if (w.chuva <= 0) { const p = this.ponto(w, MAGIA.meteoro.raio, 900, 16); w.chuva = this.rand(...MAGIA.meteoro.cada); m = { tipo: 'meteoro', x: p.x, y: p.y }; }
    else if (q < 0.26 && d < 900) m = { tipo: 'esfera', n: 1, x: o.x + o.vx * (d / MAGIA.esfera.vel) * 0.7, y: o.y + o.vy * (d / MAGIA.esfera.vel) * 0.7 };
    else if (q < 0.62) { const p = this.ponto(w, MAGIA.esfera.raio, 640, 12); m = { tipo: 'esfera', n: this.r() < 0.24 ? 3 : 1, x: p.x, y: p.y }; }
    else { let bs = -1, b = a; for (let i = 0; i < 9; i++) { const g = i ? this.r() * Math.PI * 2 : a; let s = this.r() * 2 + (i ? 0 : 5); for (let r = 90; r < MAGIA.raio.alcance; r += 80) { const x = w.x + Math.cos(g) * r, y = w.y + Math.sin(g) * r; if (x < ARENA.x || x > ARENA.x + ARENA.w || y < ARENA.y || y > ARENA.y + ARENA.h) break; s += this.valor(x, y, 44, w); } if (s > bs) { bs = s; b = g; } } m = { tipo: 'raio', a: b, x: w.x + Math.cos(b) * 100, y: w.y + Math.sin(b) * 100 }; }
    w.magia = m; w.fez = false; w.aim = Math.atan2(m.y - w.y, m.x - w.x); if (Math.abs(Math.cos(w.aim)) > 0.1) w.face = Math.cos(w.aim) > 0 ? 1 : -1; this.setState(w, 'conjura');
  }
  lancar(w, m) {
    acumula(this, w, 'bate');
    if (m.tipo === 'esfera') for (let i = 0; i < m.n; i++) { const g = Math.atan2(m.y - w.y, m.x - w.x) + (i - (m.n - 1) / 2) * 0.5; this.esfera(w, g, Math.max(110, Math.hypot(m.x - w.x, m.y - w.y))); }
    if (m.tipo === 'raio') {
      const c = Math.cos(m.a), s = Math.sin(m.a), o = this.outro(w); let L = MAGIA.raio.alcance; const ox = o.x - w.x, oy = o.y - w.y, ao = ox * c + oy * s, lado = Math.abs(ox * s - oy * c), pega = ao > 0 && ao < L && lado < 62 && o.state !== 'especial';
      for (let r = 40; r < L; r += 22) { const x = w.x + c * r, y = w.y + s * r; if (x < ARENA.x + 10 || x > ARENA.x + ARENA.w - 10 || y < ARENA.y + 10 || y > ARENA.y + ARENA.h - 10) { L = r; break; } this.paint(x, y, MAGIA.raio.larg, w.team); }
      this.emit('relampago', { x: w.x, y: w.y, x1: w.x + c * L, y1: w.y + s * L, team: w.team }); if (pega) this.acertar(w, o, m.a, 0.9);
    }
    if (m.tipo === 'meteoro') { this.meteoros.push({ team: w.team, x: m.x, y: m.y, t: 0 }); this.emit('chama', { x: m.x, y: m.y, team: w.team }); }
  }
  esfera(w, g, longe) { const v = MAGIA.esfera.vel; this.esferas.push({ team: w.team, x: w.x + Math.cos(g) * 46, y: w.y + Math.sin(g) * 30, vx: Math.cos(g) * v, vy: Math.sin(g) * v, falta: longe, t: 0 }); this.emit('esfera', { x: w.x, y: w.y, team: w.team }); }
  acertar(w, o, a, k = 1) { if (o.state === 'especial' || o.t0 > this.t || this.over !== null) return; o.t0 = this.t + 1.1; o.hurt = 1; o.vx += Math.cos(a) * 760 * k; o.vy += Math.sin(a) * 760 * k; this.setState(o, 'stun'); o.stunFor = MAGIA.tonto * k; acumula(this, o, 'apanha'); this.emit('atinge', { x: o.x, y: o.y - 60, team: w.team, victim: o.team, a }); }
  estourar(e, raio = MAGIA.esfera.raio) { e.fim = true; this.paint(e.x, e.y, raio, e.team); this.emit('estouro', { x: e.x, y: e.y, team: e.team, r: raio }); }
  voar(dt) {
    for (const e of this.esferas) {
      if (e.fim) continue; e.t += dt; e.x += e.vx * dt; e.y += e.vy * dt; e.falta -= MAGIA.esfera.vel * dt; const o = this.warriors[e.team] && this.outro(this.warriors[e.team]);
      const i = this.esferas.find((x) => x.team !== e.team && !x.fim && Math.hypot(x.x - e.x, x.y - e.y) < 62); // duas esferas se chocam: cada uma pinta o seu lado
      if (i) { const x = (e.x + i.x) / 2, y = (e.y + i.y) / 2; for (const q of [e, i]) { q.fim = true; this.paint(x, y, DEITADO ? 125 : 90, q.team, (cx, cy) => cx * q.vx + cy * q.vy <= 0); } this.emit('choquemagia', { x, y, team: e.team, victim: i.team }); continue; }
      if (this.over === null && !this.duelo && Math.hypot(o.x - e.x, (o.y - e.y) * 0.8) < 62 && o.state !== 'especial') { this.estourar(e); this.acertar(this.warriors[e.team], o, Math.atan2(e.vy, e.vx)); continue; }
      if (e.falta <= 0 || e.x < ARENA.x + 16 || e.x > ARENA.x + ARENA.w - 16 || e.y < ARENA.y + 16 || e.y > ARENA.y + ARENA.h - 16) this.estourar(e);
    }
    this.esferas = this.esferas.filter((e) => !e.fim);
    for (const m of this.meteoros) { m.t += dt; if (m.t < MAGIA.meteoro.aviso) continue; m.fim = true; const w = this.warriors[m.team], o = this.outro(w), R = MAGIA.meteoro.raio; this.paint(m.x, m.y, R, m.team); this.emit('impacto', { x: m.x, y: m.y, team: m.team, r: R }); if (dist(m, o) < R) this.acertar(w, o, Math.atan2(o.y - m.y, o.x - m.x), 1.3); }
    this.meteoros = this.meteoros.filter((m) => !m.fim);
  }
  teleportar(w) { const x0 = w.x, y0 = w.y, o = this.outro(w); let b = null, bs = -1; for (let i = 0; i < 8; i++) { const a = this.r() * Math.PI * 2, x = clamp(w.x + Math.cos(a) * MAGIA.teleporte.longe, ARENA.x + 70, ARENA.x + ARENA.w - 70), y = clamp(w.y + Math.sin(a) * MAGIA.teleporte.longe, ARENA.y + (DEITADO ? 215 : 255), ARENA.y + ARENA.h - 40), s = Math.min(420, Math.hypot(x - o.x, y - o.y)) + this.valor(x, y, 80, w) * 6; if (s > bs) { bs = s; b = { x, y }; } } w.x = b.x; w.y = b.y; w.vx = w.vy = 0; w.rumo = null; this.paint(w.x, w.y, 80, w.team); this.emit('teleporte', { x: x0, y: y0, x1: w.x, y1: w.y, team: w.team }); }
  solta(w, E, alvos) { // o especial: além do golpe em volta, dez esferas saem em roda
    for (const o of alvos) this.acertar(w, o, Math.atan2(o.y - w.y, o.x - w.x), 1.4); for (let i = 0; i < 10; i++) this.esfera(w, (i / 10) * Math.PI * 2 + 0.2, i % 2 ? 560 : 410);
  }
  comecarDuelo() {
    const [a, b] = this.dupla.map((t) => this.warriors[t]), n = this.feitos++, f = (this.campo[b.team] - this.campo[a.team]) / this.total; for (const w of [a, b]) { this.setState(w, 'duelo'); w.vx = w.vy = 0; const o = this.outro(w); w.aim = Math.atan2(o.y - w.y, o.x - w.x); w.face = o.x > w.x ? 1 : -1; }
    this.esferas = []; this.meteoros = []; this.duelo = { a: a.team, b: b.team, t: 0, m: 0.5, n, vence: this.r() < clamp(0.5 + f * 0.9, 0.3, 0.7) ? a.team : b.team, f: [this.r() * 6, this.rand(2.6, 3.8), this.rand(5, 7)], finta: this.rand(0.16, 0.3) }; // quem está atrás tem um pouco mais de chance
    this.emit('duelo', { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, team: a.team, n, dura: MAGIA.duelo.dura });
  }
  duelar(dt) {
    const D = this.duelo, a = this.warriors[D.a], b = this.warriors[D.b], T = MAGIA.duelo.dura, s = D.vence === D.a ? 1 : -1; D.t += dt; const u = D.t / T, luta = Math.sin(D.f[0] + D.t * D.f[1]) * 0.14 + Math.sin(D.t * D.f[2]) * 0.05, finta = -s * D.finta * Math.sin(Math.min(1, Math.max(0, (u - 0.35) / 0.45)) * Math.PI), vira = Math.max(0, (u - 0.8) / 0.2) ** 2 * 0.62 * s; // o perdedor quase ganha antes da virada
    D.m = clamp(0.5 + luta * Math.min(1, u * 4) * (1 - Math.max(0, (u - 0.8) / 0.2)) + finta + vira, 0.06, 0.94); const L = Math.hypot(b.x - a.x, b.y - a.y), c = (b.x - a.x) / L, q = (b.y - a.y) / L; for (let r = 0; r < L; r += 26) this.paint(a.x + c * r, a.y + q * r, 46, r / L < D.m ? a.team : b.team);
    if (D.t < T) return; const w = s > 0 ? a : b, o = s > 0 ? b : a, g = Math.atan2(o.y - w.y, o.x - w.x); this.duelo = null; for (const e of [a, b]) { this.setState(e, 'run'); e.cd = 0.35; }
    for (let r = 0; r < L; r += 40) this.paint(w.x + Math.cos(g) * r, w.y + Math.sin(g) * r, DEITADO ? 74 : 50, w.team); this.paint(o.x, o.y, MAGIA.duelo.explode, w.team); this.emit('duelofim', { x: o.x, y: o.y, team: w.team, victim: o.team, r: MAGIA.duelo.explode }); o.t0 = 0; this.acertar(w, o, g, 2); this.freeze = 5; this.slow = 24;
  }
  fim() {
    const [a, b] = this.dupla, v = this.campo[a] > this.campo[b] ? a : b, p = Math.max(1, Math.min(99, Math.round((this.campo[v] / this.total) * 1000) / 10)), s = (x) => String(x).replace('.', ','); this.over = v; const n = Math.abs(this.campo[a] - this.campo[b]); this.resumo = n === 1 ? 'Por um quadradinho!' : n < 20 ? `Só ${n} quadradinhos a mais!` : `${s(p)}% a ${s(Math.round((100 - p) * 10) / 10)}% do campo`; this.slow = 40; this.freeze = 6; this.esferas = []; this.meteoros = [];
    this.emit('win', { x: this.warriors[v].x, y: this.warriors[v].y, team: v });
  }
}
