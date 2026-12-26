// Modo "100 contra 100": dois exércitos iguais, com a mesma formação espelhada, lutam até sobrar um lado.
import { Sim, FPS, ARENA, CELL, COLS, ROWS, W, DEITADO, conta } from './sim.js';
import { ABERTURA, provocar, avisar } from './provoca.js';
import { especial, acumula } from './especial.js';

const raiz = (x, y) => Math.sqrt(x * x + y * y); // bem mais leve que conta.hypot
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const CLASSES = { // quantos: soma 100
  escudo: { quantos: 30, hp: 265, vel: 92, dano: [9, 15], alcance: 46, cad: 0.95, flecha: 0.72, corpo: 0.3 }, // flecha e corpo: chance de bloquear
  heroi: { quantos: 1, hp: 2600, vel: 122, dano: [52, 78], alcance: 84, cad: 0.72, flecha: 0.5, corpo: 0.25, varre: 4, esc: 0.82 }, // varre: quantos acerta num golpe só
  espada: { quantos: 29, hp: 170, vel: 128, dano: [16, 25], alcance: 50, cad: 0.75, flecha: 0, corpo: 0.12 },
  arco: { quantos: 25, hp: 82, vel: 88, dano: [22, 34], alcance: 600, cad: 2.1, flecha: 0, corpo: 0 },
  mago: { quantos: 15, hp: 78, vel: 80, dano: [30, 46], alcance: 460, cad: 3.6, flecha: 0, corpo: 0 },
};
export const GUERRA = { ousados: 0.55, frente: 12, espera: 2.3, golpe: 0.16, raio: 74, moral: 1.8, get pressa() { return DEITADO ? 24 : 50; }, apressa: 0.045, get folego() { return DEITADO ? 1 : 2.5; } }; // moral: quanto o lado em desvantagem bate mais forte; folego: em pé a guerra é uma só e dura mais, então todo mundo aguenta mais

// Cada formação devolve [classe, x, profundidade]: x a partir do centro, profundidade a partir da linha de frente.
const fila = (c, n, d, larg, f = () => 0) => Array.from({ length: n }, (_, i) => { const x = n > 1 ? (i / (n - 1) - 0.5) * larg : 0; return [c, x, d + f(x)]; });
const bloco = (cx, l) => l.map((c, i) => [c, cx + ((i % 5) - 2) * 42, Math.floor(i / 5) * 58]);
const rep = (c, n) => Array(n).fill(c);
const comHeroi = (f) => () => { // um espadachim do meio dá lugar ao herói, que fica à frente de todos
  const l = f(), meio = l.filter(([, x]) => Math.abs(x) < 70), i = l.indexOf(l.filter(([c]) => c === 'espada').reduce((a, b) => (Math.abs(b[1]) < Math.abs(a[1]) ? b : a))); l.splice(i, 1); return [['heroi', 0, Math.min(...(meio.length ? meio : l).map(([, , d]) => d)) - 48], ...l];
};
export const FORMACOES = Object.fromEntries(Object.entries({
  Muralha: () => [...fila('escudo', 15, 0, 900), ...fila('escudo', 15, 42, 850), ...fila('espada', 15, 100, 900), ...fila('espada', 15, 145, 850), ...fila('mago', 15, 205, 860), ...fila('arco', 13, 260, 900), ...fila('arco', 12, 305, 840)],
  Cunha: () => { const v = (x) => Math.abs(x) * 0.42; return [...fila('escudo', 30, 0, 900, v), ...fila('espada', 16, 58, 800, v), ...fila('espada', 14, 108, 700, v), ...fila('mago', 15, 170, 560, v), ...fila('arco', 13, 270, 640), ...fila('arco', 12, 315, 600)]; },
  'Meia-lua': () => { const l = (x) => 150 * (1 - (x / 450) ** 2); return [...fila('escudo', 30, 0, 900, l), ...fila('espada', 16, 52, 900, l), ...fila('espada', 14, 98, 860, l), ...fila('mago', 15, 150, 820, l), ...fila('arco', 25, 200, 900, (x) => l(x) * 0.75)]; },
  Blocos: () => [[8, 7, 4, 6], [7, 8, 4, 6], [7, 8, 4, 6], [8, 7, 3, 7]].flatMap(([e, s, m, a], i) => bloco(-363 + i * 242, [...rep('escudo', e), ...rep('espada', s), ...rep('mago', m), ...rep('arco', a)])),
  Flancos: () => [...[0, 1, 2].flatMap((k) => fila('escudo', 10, 40 + k * 46, 400)), ...[-1, 1].flatMap((s) => [0, 1, 2, 3, 4].flatMap((k) => fila('espada', 3, k * 46, 120).map(([c, x, d]) => [c, x + s * 370, d]))), ...fila('mago', 15, 200, 560), ...fila('arco', 13, 260, 860), ...fila('arco', 12, 305, 800)],
  Fortaleza: () => { const roda = (c, n, R) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2 - Math.PI / 2; return [c, conta.cos(a) * R * 1.55, 158 + conta.sin(a) * R]; }); return [...roda('escudo', 30, 158), ...roda('arco', 17, 108), ...roda('mago', 15, 66), ...fila('arco', 8, 158, 150), ...[-1, 1].flatMap((s) => [0, 1, 2, 3, 4].flatMap((k) => fila('espada', 3, 40 + k * 52, 110).map(([c, x, d]) => [c, x + s * 380, d])))]; },
}).map(([n, f]) => [n, comHeroi(f)]));

export class SimGuerra extends Sim {
  constructor(seed, par) {
    super(seed, par); this.preparar(seed);
  }
  preparar(seed) {
    this.modo = 'guerra'; this.dupla = [this.lugar[0], this.lugar[1]]; this.warriors = []; this.squires = []; this.kills = [0, 0, 0, 0]; this.tiros = []; this.rival = null;
    const nomes = Object.keys(FORMACOES); this.formacao = nomes[Math.floor(this.r() * nomes.length)]; const meio = ARENA.y + ARENA.h / 2 + 20, lugares = FORMACOES[this.formacao]();
    this.exercitos = this.dupla.map((team, lado) => { // lado 0 em cima (ou à esquerda, deitado), 1 embaixo (à direita): mesma formação, espelhada
      const dir = lado ? -1 : 1; return lugares.map(([classe, x, d], i) => ({ i, team, lado, dir, classe, ...(DEITADO ? { x: W / 2 - dir * (200 + d * 1.6), y: meio + 10 + x * 0.71 } : { x: W / 2 + x, y: meio - dir * (185 + d) }), vx: 0, vy: 0, hp: CLASSES[classe].hp * GUERRA.folego, cd: this.rand(0, 1) * CLASSES[classe].cad, st: 0, state: 'anda', alvo: null, re: this.r() * 0.4, face: DEITADO ? dir : x <= 0 ? 1 : -1, walk: this.r() * 6, hurt: 0, vivo: true, gana: this.rand(0.9, 1.1), ousado: classe !== 'escudo' && this.r() < GUERRA.ousados }));
    });
    this.herois = this.exercitos.map((E) => Object.assign(E[0], { alive: true, max: CLASSES.heroi.hp * GUERRA.folego, poder: 0, aim: 0, esc: CLASSES.heroi.esc, ousado: false, gana: 1 }));
    this.soldados = lugares.flatMap((_, i) => [this.exercitos[0][i], this.exercitos[1][i]]); this.vivos = [100, 100]; this.cont = this.dupla.map(() => Object.fromEntries(Object.entries(CLASSES).map(([k, c]) => [k, c.quantos]))); this.contato = 0; this.marcos = [[50, 25, 10], [50, 25, 10]];
    this.t = -ABERTURA.guerra.dura; provocar(this, 'guerra', seed);
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) this.cells[r * COLS + c] = this.dupla[(DEITADO ? ARENA.x + (c + 0.5) * CELL < W / 2 : ARENA.y + (r + 0.5) * CELL < meio) ? 0 : 1];
  }

  step() {
    this.events = []; this.frame++; if (this.over !== null) this.overFrames++;
    if (this.freeze > 0) { this.freeze--; return; }
    let ts = 1; if (this.slow > 0) { this.slow--; ts = 0.3; }
    const dt = ts / FPS; this.t += dt;
    if (this.t < GUERRA.espera) { avisar(this, FPS); return; } if (!this.marchou) { this.marchou = true; this.emit('marchar', { x: W / 2, y: 935 }); }
    const n = this.soldados.length, o = Math.floor(this.r() * n), p = this.r() < 0.5 ? 1 : n - 1; // ordem sorteada: nenhum lado age sempre primeiro
    for (let k = 0; k < n; k++) this.soldado(this.soldados[(o + k * p) % n], dt);
    this.voar(dt); if (this.frame % 2 === 0) this.espalhar();
    if (this.vivos[0] + this.vivos[1] < n) this.soldados = this.soldados.filter((s) => s.vivo);
    if (this.over === null && (!this.vivos[0] || !this.vivos[1])) this.fim();
  }

  mirar(s) { // o inimigo mais perto que ainda não está cercado
    let best = null, bs = 1e9; const longe = s.classe === 'arco' || s.classe === 'mago';
    for (const e of this.exercitos[1 - s.lado]) { if (!e.vivo) continue; const v = raiz(e.x - s.x, e.y - s.y) + (longe ? this.r() * 240 : (e.presos ?? 0) * (e.max ? 9 : 26)) - (s.max && e.max ? 260 : 0) + (s.ousado && CLASSES[e.classe].alcance < 100 ? 260 : 0); if (v < bs) { bs = v; best = e; } }
    if (s.alvo) s.alvo.presos--; if (best && !longe) best.presos = (best.presos ?? 0) + 1; s.alvo = best; if (longe && best) best.presos = best.presos ?? 0; if (longe && best) best.presos++; s.re = this.rand(0.35, 0.7);
  }

  soldado(s, dt) {
    if (!s.vivo) return; const C = CLASSES[s.classe], longe = C.alcance > 100, F = this.cont[s.lado], alcance = longe && F.escudo + F.espada < GUERRA.frente ? 130 : C.alcance; // sem linha de frente, arqueiro e mago também partem para cima
    s.st += dt; s.cd -= dt; s.re -= dt; s.hurt = Math.max(0, s.hurt - dt * 5);
    let ax = 0, ay = 0, vel = C.vel * s.gana; if (s.max && this.over === null && especial(this, s, dt, this.exercitos[1 - s.lado].filter((e) => e.vivo))) return;
    if (this.over === null) {
      if (!s.alvo?.vivo || s.re <= 0) this.mirar(s); const a = s.alvo; if (!a) return;
      const dx = a.x - s.x, dy = a.y - s.y, d = raiz(dx, dy) || 1; if (s.max && s.state !== 'ataque') s.aim = conta.atan2(dy, dx); if (!this.contato && !longe && d < 130) { this.contato = this.t; this.emit('choque', { x: (s.x + a.x) / 2, y: (s.y + a.y) / 2 }); }
      if (s.state === 'ataque') {
        if (!s.deu && s.st > GUERRA.golpe) { s.deu = true; if (s.max) this.varrer(s, C); else if (longe && d > 70) this.atirar(s, a, d); else if (d < C.alcance * 1.5 || longe) this.bater(s, a, dx / d, dy / d, longe ? [9, 15] : C.dano); }
        if (s.st > 0.4) { s.state = 'anda'; s.st = 0; }
      } else {
        if (Math.abs(dx) > 14) s.face = dx > 0 ? 1 : -1;
        if (d < alcance && s.cd <= 0) { s.state = 'ataque'; s.st = 0; s.deu = false; s.cd = C.cad * this.rand(0.85, 1.2); }
        else if (d > alcance * 0.85) { if (!this.contato && !longe) { if (DEITADO) ax = s.dir; else ay = s.dir; vel = 105; } else { ax = dx / d; ay = dy / d; if (s.classe === 'espada' && this.t - this.contato < 3) vel *= 1.5; } }
      }
    }
    const k = Math.min(1, 9 * dt); s.vx += (ax * vel - s.vx) * k; s.vy += (ay * vel - s.vy) * k; s.x += s.vx * dt; s.y += s.vy * dt; s.walk += raiz(s.vx, s.vy) * dt * 0.09;
    this.cercar(s); if (this.over === null) { const c = Math.floor((s.x - ARENA.x) / CELL), r = Math.floor((s.y - 4 - ARENA.y) / CELL); if (c >= 0 && c < COLS && r >= 0 && r < ROWS) this.cells[r * COLS + c] = s.team; }
  }
  cercar(s) { s.x = clamp(s.x, ARENA.x + 24, ARENA.x + ARENA.w - 24); s.y = clamp(s.y, ARENA.y + 66, ARENA.y + ARENA.h - 8); }

  atirar(s, a, d) {
    const fogo = s.classe === 'mago', dur = fogo ? 0.25 + d / 520 : 0.3 + d / 640, erro = fogo ? 14 : 24;
    this.tiros.push({ fogo, team: s.team, lado: s.lado, x0: s.x + s.face * 14, y0: s.y - (fogo ? 58 : 32), x1: a.x + a.vx * dur * 0.8 + this.rand(-erro, erro), y1: a.y + a.vy * dur * 0.8 + this.rand(-erro, erro), t: 0, dur, alto: d * (fogo ? 0.14 : 0.3) });
    this.emit(fogo ? 'bola' : 'flecha', { x: s.x, y: s.y, team: s.team });
  }
  voar(dt) {
    for (const f of this.tiros) {
      f.t += dt; if (f.t < f.dur || this.over !== null) continue; const I = this.exercitos[1 - f.lado], [a, b] = f.fogo ? CLASSES.mago.dano : CLASSES.arco.dano;
      if (f.fogo) { let n = 0; this.emit('fogo', { x: f.x1, y: f.y1, team: f.team }); for (const e of I) if (e.vivo && n < 6) { const dx = e.x - f.x1, dy = e.y - f.y1, d = raiz(dx, dy); if (d < GUERRA.raio) { n++; e.vx += (dx / (d || 1)) * 260; e.vy += (dy / (d || 1)) * 260; this.ferir(e, f.lado, this.rand(a, b), conta.atan2(dy, dx)); } } }
      else { let alvo = null, bs = 30; for (const e of I) if (e.vivo) { const d = raiz(e.x - f.x1, e.y - f.y1); if (d < bs) { bs = d; alvo = e; } } if (alvo) { if (this.r() < CLASSES[alvo.classe].flecha) this.emit('apara', { x: alvo.x, y: alvo.y - 26, leve: true }); else this.ferir(alvo, f.lado, this.rand(a, b), conta.atan2(f.y1 - f.y0, f.x1 - f.x0)); } }
      f.fim = true;
    }
    this.tiros = this.tiros.filter((f) => !f.fim && f.t < f.dur);
  }
  varrer(s, C) { // golpe do herói: largo, pega quem estiver na frente
    let n = 0; for (const e of this.exercitos[1 - s.lado]) { if (!e.vivo || n >= C.varre) continue; const dx = e.x - s.x, dy = e.y - s.y, d = raiz(dx, dy) || 1; if (d < C.alcance * 1.35 && conta.cos(conta.atan2(dy, dx) - s.aim) > 0.1) { n++; this.bater(s, e, dx / d, dy / d, C.dano); } }
    this.emit('swing', { x: s.x, y: s.y, team: s.team }); if (n) acumula(this, s, 'bate');
  }
  setState(s, q) { s.state = q; s.st = 0; }
  move(s, dt) { s.x += s.vx * dt; s.y += s.vy * dt; this.cercar(s); }
  solta(s, E, alvos) { // o especial do herói varre tudo em volta
    for (const e of alvos) { const a = conta.atan2(e.y - s.y, e.x - s.x), f = e.max ? 200 : E.empurra; e.vx += conta.cos(a) * f; e.vy += conta.sin(a) * f; this.ferir(e, s.lado, this.rand(...E.dano) * (e.max ? E.heroi : 1), a); }
  }
  bater(s, a, ux, uy, dano) {
    if (this.r() < CLASSES[a.classe].corpo) { this.emit('apara', { x: (s.x + a.x) / 2, y: (s.y + a.y) / 2 - 28 }); if (a.max) acumula(this, a, 'defende'); return; }
    const f = s.max ? 260 : a.max ? 25 : 110; a.vx += ux * f; a.vy += uy * f; this.emit('toque', { x: a.x, y: a.y - 28, team: s.team, a: conta.atan2(uy, ux) }); this.ferir(a, s.lado, this.rand(...dano), conta.atan2(uy, ux));
  }
  ferir(e, lado, dano, a) { // quem está em menor número luta com mais raiva; e no fim todo golpe pesa mais, para não arrastar
    if (!e.vivo || (e.max && e.state === 'especial')) return; const eu = this.vivos[lado], ele = this.vivos[1 - lado], raiva = 1 + GUERRA.moral * Math.max(0, 1 - eu / Math.max(1, ele)), pressa = 1 + Math.max(0, this.t - GUERRA.pressa) * GUERRA.apressa;
    e.hp -= dano * raiva * pressa; e.hurt = e.max ? 0.45 : 1; if (e.hp > 0) { if (e.max) acumula(this, e, 'apanha'); return; }
    e.vivo = false; if (e.max) { e.alive = false; e.hp = 0; } const L = e.lado; this.vivos[L]--; this.cont[L][e.classe]--; this.kills[this.dupla[lado]]++; if (e.alvo) e.alvo.presos--; this.emit('baixa', { x: e.x, y: e.y, team: e.team, classe: e.classe, a, face: e.face });
    if (e.max && this.vivos[L]) this.emit('heroicaiu', { x: e.x, y: e.y, team: e.team });
    if (this.vivos[L] === this.marcos[L][0]) this.emit('marco', { team: e.team, n: this.marcos[L].shift() });
  }

  espalhar() { // ninguém pisa em ninguém: vizinhos achados por uma grade de 44
    const V = this.soldados, n = V.length, C = Math.ceil(ARENA.w / 44) + 3, cab = (this.cab ??= new Int16Array(C * (Math.ceil(ARENA.h / 44) + 5))).fill(-1), prox = (this.prox ??= new Int16Array(400)), viz = [1, C, C + 1, C - 1];
    for (let i = 0; i < n; i++) { const s = V[i]; if (!s.vivo) continue; const k = Math.floor((s.y - ARENA.y) / 44) * C + Math.floor((s.x - ARENA.x) / 44) + 1; prox[i] = cab[k]; cab[k] = i; }
    const par = (a, b) => {
      const dx = b.x - a.x, dy = (b.y - a.y) * 0.9, min = (a.lado === b.lado ? 33 : 40) + (a.max || b.max ? 12 : 0), q = dx * dx + dy * dy; if (q >= min * min) return; const d = Math.sqrt(q) || 1, f = ((min - d) / d) * 0.35, pa = a.max ? 0.15 : a.classe === 'escudo' ? 0.7 : 1, pb = b.max ? 0.15 : b.classe === 'escudo' ? 0.7 : 1;
      a.x -= dx * f * pa; a.y -= dy * f * pa; b.x += dx * f * pb; b.y += dy * f * pb;
    };
    for (let k = 0; k < cab.length - C - 1; k++) for (let i = cab[k]; i >= 0; i = prox[i]) { for (let j = prox[i]; j >= 0; j = prox[j]) par(V[i], V[j]); for (const v of viz) for (let j = cab[k + v]; j >= 0; j = prox[j]) par(V[i], V[j]); }
    for (const s of V) if (s.vivo) this.cercar(s);
  }

  get centro() { const V = this.soldados.filter((s) => s.vivo), n = V.length || 1; return { x: V.reduce((a, s) => a + s.x, 0) / n, y: V.reduce((a, s) => a + s.y, 0) / n }; }
  fim() {
    const v = this.vivos[0] ? 0 : 1; this.over = this.dupla[v]; this.resumo = this.vivos[v] === 1 ? 'Sobrou só 1 de 100' : `Sobraram ${this.vivos[v]} de 100`; this.slow = 45; this.freeze = 6; this.final = this.centro; this.tiros = [];
    this.emit('win', { ...this.final, team: this.over });
  }
}
