// Modo "Contra demônios": dois guerreiros, um de cada cor, cercados pela horda. Os demônios pulam o muro e brotam do chão.
// Cada um tem o seu bote: a fera se agacha e salta em cima, a gárgula cai do alto e o espectro atravessa num zigue-zague.
// A horda tem tamanho certo. Quando cai o último demônio, ganha quem matou mais entre os vivos (empate: quem tem mais vida).
import { especial, acumula } from './especial.js';
import { Sim, RULES, FPS, ARENA, COLS, ROWS, W, DEITADO } from './sim.js';

export const INFERNO = 4; // "cor" dos demônios no chão
export const CAOS = {
  // Três levas pequenas. fila: [espectros, gárgulas] e, por último, as feras; juntos: quantos em campo ao mesmo tempo
  levas: [{ fila: [5, 3], feras: 1, juntos: 3 }, { fila: [5, 4], feras: 1, juntos: 4 }, { fila: [4, 4], feras: 2, juntos: 4 }],
  dureza: { espectro: 3.3, gargula: 2.8, fera: 2 }, porte: 1.16, // poucos e fortes: quantas vezes mais vida que no roguelike, e o quanto são maiores
  tutano: 0.55, esquiva: 0.3, // chance de não parar com o golpe que levou; e de o espectro pular para trás depois dele
  linha: 0, forca: 1, intervalo: [0.35, 0.8], atacam: 2, // atacam: quantos vão para cima do mesmo guerreiro de uma vez; os outros ficam rondando
  dano: [105, 165], windup: 0.15, recover: 0.13, cooldown: [0.02, 0.22], bloqueio: 0.3,
  itemEspera: 6, itemDura: 8,
  acerto: { vida: 560, golpe: 1, demora: 4, tonto: 1.5, furia: 5, respiro: 0.7 }, // entre uma leva e outra os dois guerreiros se enfrentam. Ninguém morre: quem leva a melhor começa a próxima leva em fúria, e o outro, tonto
};
export const TONTO = { espectro: 0.25, gargula: 0.75, fera: 0.55, chefe: 1.1 }; // segundos parado depois de apanhar de cada um
export const TIPOS = { // cada demônio tem uma especialidade
  espectro: { hp: 130, vel: 430, dano: [55, 88], s: 0.74, windup: 0.2, espera: [0.35, 0.8], bote: { de: 170, ate: 420, agacha: 0.16, dur: 0.24, alto: 26, passa: 170, volta: [1.6, 3.2] } }, // o mais rápido
  gargula: { hp: 312, vel: 240, dano: [190, 285], s: 0.92, windup: 0.42, espera: [0.7, 1.4], forte: true, bote: { de: 230, ate: 560, agacha: 0.32, dur: 0.6, alto: 210, volta: [3, 5] } }, // bate mais forte e atordoa
  chefe: { hp: 4400, vel: 125, dano: [150, 220], s: 2.05, windup: 0.5, espera: [0.45, 0.9], forte: true, pesado: true, arte: 'fera', vale: 5, bote: { de: 300, ate: 900, agacha: 0.5, dur: 0.62, alto: 170, volta: [4.5, 7] } }, // só no roguelike
  fera: { hp: 1200, vel: 250, dano: [88, 138], s: 1.4, windup: 0.45, espera: [0.5, 1], pesado: true, bote: { de: 210, ate: 620, agacha: 0.34, dur: 0.44, alto: 130, volta: [2.2, 3.8] } }, // tem mais vida, não recua e fica furiosa
};
const gap = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * 0.7);
const angDiff = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
const lerp = (a, b, t) => a + (b - a) * t;

export class SimDemonios extends Sim {
  constructor(seed, par) {
    super(seed, par); this.modo = 'demonios'; this.linha = CAOS.linha; this.livre = true; this.montar();
  }
  montar() {
    const { x, y, w, h } = ARENA; this.total = CAOS.levas.reduce((n, L) => n + L.fila[0] + L.fila[1] + L.feras, 0); this.nascidos = this.abatidos = 0; this.leva = -1; this.folego = 0; this.acerto = null; this.porte = CAOS.porte; this.dureza = CAOS.dureza;
    this.squires = []; this.demons = []; this.kills = [0, 0, 0, 0]; this.itemT = 4;
    this.dupla = this.lugar.slice(0, 2); this.rival = null; // cores sorteadas; a ordem é o lado de cada uma
    this.warriors.forEach((o, i) => { const k = this.dupla.indexOf(i); o.target = null; o.retarget = 0; o.hp = o.max = CAOS.acerto.vida; o.forca = CAOS.forca; if (k < 0) { o.fora = true; o.alive = false; o.hp = 0; return; } o.x = x + w * (k ? 0.64 : 0.36); o.y = y + h * 0.6; o.face = k ? 1 : -1; o.aim = k ? 0 : Math.PI; }); // de costas um para o outro
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const d = Math.hypot(c + 0.5 - COLS / 2, (r + 0.5 - ROWS * 0.58) * 0.9); this.cells[r * COLS + c] = d > 9 ? INFERNO : this.dupla[c < COLS / 2 ? 0 : 1]; }
    this.proxima(); const giro = this.r() * 6; for (let i = 0; i < 3; i++) { const a = giro + (i / 3) * Math.PI * 2; this.poe(this.fila.shift(), x + w / 2 + Math.cos(a) * w * 0.4, y + h * 0.56 + Math.sin(a) * h * 0.34); }
  }
  proxima() { // a fila da leva seguinte, embaralhada; a fera fecha a leva
    const L = CAOS.levas[++this.leva], F = [...Array(L.fila[0]).fill('espectro'), ...Array(L.fila[1]).fill('gargula')]; for (let i = F.length - 1; i > 0; i--) { const j = Math.floor(this.r() * (i + 1)); [F[i], F[j]] = [F[j], F[i]]; } this.fila = [...F, ...Array(L.feras).fill('fera')]; this.spawnT = 0.3; this.folego = 0;
  }
  outro(w) { return this.warriors[this.dupla[this.dupla[0] === w.team ? 1 : 0]]; }
  get restam() { return this.total - this.abatidos; }
  contar(antes) { // avisa quando a horda está acabando, e quem está na frente
    const n = this.restam, m = [50, 25, 10, 5, 4, 3, 2, 1].filter((k) => k < this.total * 0.6).find((k) => n <= k && antes > k); if (!m || !n) return;
    const [a, b] = this.alive().sort((p, q) => this.kills[q.team] - this.kills[p.team]); this.emit('faltam', { n, chefe: this.demons[0]?.tipo === 'chefe', lider: a?.team, dif: a && b ? this.kills[a.team] - this.kills[b.team] : null });
  }

  poe(tipo, x, y) {
    const T = TIPOS[tipo], s = T.s * (this.porte ?? 1), hp = T.hp * (this.dureza?.[tipo] ?? 1); this.nascidos++;
    const d = { kind: 'demon', tipo, s, hp, max: hp, x, y, z: 0, vx: 0, vy: 0, state: 'walk', st: 0, cd: 0.2, bote: this.rand(0.4, 1.6), giro: this.r() < 0.5 ? 1 : -1, target: null, retarget: 0, walk: this.r() * 6, hurt: 0, braco: 1, aim: Math.PI / 2, radius: 34 * s, estreia: tipo === 'fera' || tipo === 'chefe' };
    this.demons.push(d); return d;
  }
  nasce(tipo) { // metade pula o muro, metade brota do chão; nunca em cima de um guerreiro
    const { x, y, w, h } = ARENA, lado = this.r(), pula = tipo === 'fera' || this.r() < 0.6, fundo = this.rand(70, 210); let X, Y, X0, Y0;
    if (pula) { if (lado < 0.36) { X0 = x - 70; X = x + fundo; } else if (lado < 0.72) { X0 = x + w + 70; X = x + w - fundo; } else { X = X0 = x + w * this.rand(0.1, 0.9); Y0 = y - 60; Y = y + 90 + fundo; } Y ??= Y0 = y + h * this.rand(0.2, 0.95); }
    else { let bs = -1e9; for (let i = 0; i < 8; i++) { const a = x + w * this.rand(0.07, 0.93), b = y + h * this.rand(0.16, 0.96), g = Math.min(...this.alive().map((o) => Math.hypot(o.x - a, o.y - b))), q = (g < 230 ? -900 : 0) - Math.abs(g - 380) * 0.4 + this.r() * 300; if (q > bs) { bs = q; X = a; Y = b; } } }
    const d = this.poe(tipo, X, Y); if (!pula) { d.surge = 0.5; this.emit('portal', { x: X, y: Y, s: d.s }); return; }
    d.x = X0; d.y = Y0; this.salta(d, X, Y, 0.55, 190, false);
  }
  salta(d, X, Y, dur, alto, ataca = true) { d.state = 'salto'; d.st = 0; d.voo = { x: d.x, y: d.y, X, Y, dur, alto, ataca }; d.aim = Math.atan2(Y - d.y, X - d.x); if (ataca) this.emit('bote', { x: d.x, y: d.y, s: d.s, tipo: d.tipo }); }

  step() {
    this.events = []; this.frame++; if (this.parados()) return;
    if (this.over !== null) this.overFrames++;
    if (this.freeze > 0) { this.freeze--; return; }
    let ts = 1; if (this.slow > 0) { this.slow--; ts = 0.3; }
    const dt = ts / FPS, antes = this.restam; if (this.over === null) this.t += dt;
    if (this.pausa(dt)) return;
    const o0 = Math.floor(this.r() * 4), dir = this.r() < 0.5 ? 1 : 3; // ordem sorteada: nenhuma cor leva vantagem
    for (let k = 0; k < 4; k++) { const w = this.warriors[(o0 + k * dir) % 4]; if (!w.alive) continue; if (this.acerto) this.warrior(w, dt); else this.guerreiro(w, dt); }
    for (const d of this.demons) this.demonio(d, dt);
    this.demons = this.demons.filter((d) => d.hp > 0);
    this.separate(); this.afasta(); this.itens(dt);
    for (const v of this.waves) {
      v.r += 1500 * dt;
      this.paint(v.x, v.y, v.r, v.to, (cx, cy) => this.cells[Math.floor((v.y + cy - ARENA.y) / 30) * COLS + Math.floor((v.x + cx - ARENA.x) / 30)] === v.from);
    }
    this.waves = this.waves.filter((v) => v.r < W + 620);
    if (this.over === null) { this.contar(antes); this.ondas(dt); }
  }
  pausa() { return false; }
  aoAcertar() {} // ganchos usados pelo roguelike
  aoMatar() {}

  ondas(dt) { // quem entra na arena, quando os dois se acertam e quando a luta acaba
    const [A, B] = this.dupla, dif = this.kills[A] - this.kills[B]; for (const t of this.dupla) this.warriors[t].rapidez = 1 + Math.min(0.4, Math.max(0, t === A ? -dif : dif) * 0.08); // quem fica para trás luta com mais raiva: a contagem segue aberta
    if (this.acerto) { this.acerto.t += dt; return; } if (!this.restam) return this.fim();
    if (this.fila.length) { if ((this.spawnT -= dt * (this.demons.length < 2 ? 2 : 1)) <= 0 && this.demons.length < CAOS.levas[this.leva].juntos) { this.spawnT = this.rand(...CAOS.intervalo); this.nasce(this.fila.shift()); } return; }
    if (!this.demons.length && (this.folego += dt) > CAOS.acerto.respiro) this.acertar();
  }

  // Acerto de contas: a arena esvazia e os dois guerreiros se enfrentam, com as regras do todos contra todos.
  acertar() {
    this.acerto = { t: 0 }; this.item = null; for (const w of this.alive()) { w.hp = w.max; w.target = this.outro(w); w.retarget = 1; w.chargeCd = this.rand(0, 0.2); w.cd = 0; w.blockDelay = 0; w.big = w.fury = w.shield = 0; w.poder = Math.min(w.poder, 60); this.setState(w, 'run'); }
    this.emit('acerto', { x: W / 2, y: ARENA.y + ARENA.h / 2 });
  }
  pickTarget(w) { w.target = this.outro(w); w.retarget = 1; }
  dano(w, o, d) { return d * CAOS.acerto.golpe; }
  demora() { return this.acerto ? Math.max(0, this.acerto.t - CAOS.acerto.demora) * 14 : 0; }
  kill(o, w) { // ninguém morre: quem perdeu fica tonto e o outro sai em fúria
    const Q = CAOS.acerto; o.hp = 1; this.setState(o, 'stun'); o.stunFor = Q.tonto; o.vx *= 1.6; o.vy *= 1.6; w.fury = Q.furia; this.acerto = null; for (const e of [o, w]) { e.target = null; e.retarget = 0; } this.freeze = 9; this.slow = 30; this.emit('acertou', { x: o.x, y: o.y, team: w.team, victim: o.team }); this.proxima();
  }

  fim() { // empate: quem causou mais dano
    const [v, p] = this.dupla.map((t) => this.warriors[t]).sort((a, b) => this.kills[b.team] - this.kills[a.team] || (b.feito ?? 0) - (a.feito ?? 0)), A = this.kills[v.team], B = this.kills[p.team];
    this.over = v.team; this.item = null; this.slow = 40; this.freeze = 6; this.resumo = A === B ? `Empate em ${A}, mais dano` : `${A} a ${B}`;
    for (const d of this.demons) this.emit('poof', { x: d.x, y: d.y, s: d.s }); this.demons = [];
    this.emit('win', { x: v.x, y: v.y, team: this.over });
  }

  guerreiro(w, dt) {
    const C = CAOS, { y, h } = ARENA, topo = y + h * this.linha;
    w.st += dt; w.cd -= dt; w.chargeCd -= dt; w.retarget -= dt; w.hurt = Math.max(0, w.hurt - dt * 5);
    w.big = Math.max(0, w.big - dt); w.fury = Math.max(0, w.fury - dt);
    if (this.over !== null) { w.vx *= 0.88; w.vy *= 0.88; w.state = w.team === this.over ? 'win' : 'run'; this.move(w, dt); return; }
    if (especial(this, w, dt, this.demons.filter((d) => d.hp > 0 && !(d.surge > 0)))) { this.paint(w.x, w.y, 62, w.team); return; }
    const quick = (w.fury > 0 ? 1.55 : 1) * (w.rapidez ?? 1), reach = w.big > 0 ? RULES.bigReach : RULES.reach;
    if (w.state === 'run' && (w.retarget <= 0 || !w.target || w.target.hp <= 0)) {
      let bs = 1e9; w.target = null; w.retarget = this.rand(0.3, 0.7);
      for (const d of this.demons) {
        const dono = this.warriors.some((o) => o !== w && o.alive && o.target === d) ? (this.dureza ? 420 : 130) : 0; if (d.z > 70 || d.surge > 0) continue;
        const s = gap(w, d) + Math.hypot(d.x - ARENA.x - ARENA.w / 2, d.y - ARENA.y - ARENA.h * 0.58) * 0.4 + dono + this.r() * 110; if (s < bs) { bs = s; w.target = d; }
      }
    }
    const o = w.target, d = o ? gap(w, o) - o.radius * 0.6 : 1e9; let ax = 0, ay = 0, sp = RULES.speed * 1.12 * quick * (w.pernas ?? 1), a = o ? Math.atan2(o.y - w.y, o.x - w.x) : -Math.PI / 2;
    const it = this.item, querItem = it && gap(w, it) < 330;
    if (w.state !== 'swing' && w.state !== 'recover') { w.aim = a; if (Math.abs(Math.cos(a)) > 0.12) w.face = Math.cos(a) > 0 ? 1 : -1; }
    const ir = (px, py) => { const dx = px - w.x, dy = py - w.y, k = Math.hypot(dx, dy) || 1; if (k > 18) { ax = dx / k; ay = dy / k; } };
    switch (w.state) {
      case 'run':
        if (o && d < reach * 0.82 && w.cd <= 0) { this.setState(w, 'windup'); w.charged = false; break; }
        if (querItem) ir(it.x, it.y);
        else if (o && d > 210 && d < 800 && w.chargeCd <= 0) { this.setState(w, 'charge'); this.emit('charge', { x: w.x, y: w.y, team: w.team }); }
        else if (o) { if (d > reach * 0.7) ir(o.x, o.y); }
        break;
      case 'charge':
        if (!o || o.hp <= 0 || w.st > 0.6) { this.setState(w, 'run'); w.chargeCd = 1.2; break; }
        ir(o.x, o.y); sp = RULES.chargeSpeed * (w.pernas ?? 1); if (d < reach * 0.85) { w.chargeCd = this.rand(1.4, 2.6); this.setState(w, 'windup'); w.charged = true; } break;
      case 'windup': if (w.st > C.windup / quick) { this.setState(w, 'swing'); w.didHit = false; w.vx += Math.cos(w.aim) * 300; w.vy += Math.sin(w.aim) * 300; this.emit('swing', { x: w.x, y: w.y, team: w.team, big: w.big > 0 }); } break;
      case 'swing': if (!w.didHit && w.st > 0.06) { w.didHit = true; this.golpe(w, reach); } if (w.st > RULES.swing * 0.85) { this.setState(w, 'recover'); w.recoverFor = C.recover / quick; } break;
      case 'recover': if (w.st > w.recoverFor) { this.setState(w, 'run'); w.cd = this.rand(...C.cooldown) / quick; w.retarget = 0; } break;
      case 'block': if (w.st > 0.22) this.setState(w, 'run'); break;
      case 'stun': if (w.st > w.stunFor) this.setState(w, 'run'); break;
    }
    if (['run', 'charge', 'block'].includes(w.state)) { const k = Math.min(1, (w.state === 'charge' ? 14 : 10) * dt); w.vx += (ax * sp - w.vx) * k; w.vy += (ay * sp - w.vy) * k; }
    else { const f = Math.exp(-5.5 * dt); w.vx *= f; w.vy *= f; }
    this.move(w, dt); if (w.y < topo) { w.y = topo; w.vy = Math.max(0, w.vy); }
    this.paint(w.x, w.y, 62, w.team);
  }

  golpe(w, reach) {
    this.paint(w.x, w.y, reach + 20, w.team, (cx, cy) => angDiff(Math.atan2(cy, cx), w.aim) < 1);
    for (const d of this.demons) {
      const a = Math.atan2(d.y - w.y, d.x - w.x); if (d.hp <= 0 || d.surge > 0 || d.z > 70 || gap(w, d) > reach + 15 + d.radius * 0.7 || angDiff(a, w.aim) > 1.1) continue;
      const crit = this.r() < 0.12 + (w.critico ?? 0) || (w.charged && this.r() < 0.3); this.aoAcertar(w, d); acumula(this, w, 'bate');
      const f = (crit ? 760 : 460) / (d.s * d.s); d.vx += Math.cos(a) * f; d.vy += Math.sin(a) * f; if (!TIPOS[d.tipo].pesado && d.state !== 'windup' && (crit || !this.dureza || this.r() > CAOS.tutano)) { d.state = 'stun'; d.st = 0; } // quem já armou a garra não é interrompido
      this.ferir(w, d, this.rand(...CAOS.dano) * (crit ? 1.7 : 1) * (w.big > 0 ? 1.7 : 1) * (w.forca ?? 1), a, crit);
      if (this.dureza && d.tipo === 'espectro' && d.hp > 0 && ['walk', 'stun'].includes(d.state) && this.r() < CAOS.esquiva) { const g = a + this.rand(-0.7, 0.7), q = this.rand(210, 300); d.bote = 0.15; this.salta(d, d.x + Math.cos(g) * q, d.y + Math.sin(g) * q, 0.22, 40, false); } // apanhou, pulou para trás, e já volta no bote
    }
  }
  solta(w, E, alvos) {
    if (this.acerto) return super.solta(w, E, alvos);
    for (const d of alvos) { const a = Math.atan2(d.y - w.y, d.x - w.x), f = E.empurra / (d.s * d.s); d.vx += Math.cos(a) * f; d.vy += Math.sin(a) * f; if (!TIPOS[d.tipo].pesado) { d.state = 'stun'; d.st = 0; } this.ferir(w, d, this.rand(...E.dano), a, true); }
  }
  ferir(w, d, dano, a, crit = false) {
    if (d.hp <= 0 || d.surge > 0) return; w.feito = (w.feito ?? 0) + Math.min(d.hp, dano); d.hp -= dano; d.hurt = 1; if (d.tipo === 'fera' && !d.raiva && d.hp > 0 && d.hp < d.max * 0.5) { d.raiva = true; d.estreia = true; }
    if (d.hp > 0) { this.emit('dhit', { x: d.x, y: d.y - 45 * d.s, team: w.team, a, crit }); if (crit) this.freeze = Math.max(this.freeze, 2); return; }
    const vale = TIPOS[d.tipo].vale ?? 1; this.kills[w.team] += vale; this.abatidos++; this.freeze = Math.max(this.freeze, d.tipo === 'fera' ? 6 : 2);
    this.emit('dkill', { x: d.x, y: d.y, team: w.team, tipo: d.tipo, s: d.s, a, total: this.kills[w.team], vira: Math.cos(a) < 0 ? 1 : -1, ...(vale > 1 && { vale }) }); this.paint(d.x, d.y, 75 * d.s, w.team); this.aoMatar(w, d);
    if (!this.item && this.itemT <= 0) {
      if (!this.bag.length) { this.bag = ['weapon', 'shield', 'fury']; for (let i = 2; i > 0; i--) { const j = Math.floor(this.r() * (i + 1)); [this.bag[i], this.bag[j]] = [this.bag[j], this.bag[i]]; } }
      this.item = { kind: this.bag.pop(), x: d.x, y: Math.max(d.y, ARENA.y + ARENA.h * (this.linha + 0.04)), by: null, age: 0 }; this.emit('spawn', { x: this.item.x, y: this.item.y, kind: this.item.kind });
    }
  }

  itens(dt) {
    if (this.over !== null) return; const it = this.item; if (!it) { this.itemT -= dt; return; }
    it.age += dt; const w = this.alive().filter((o) => gap(o, it) < 62).sort((a, b) => gap(a, it) - gap(b, it))[0];
    if (w && it.age > 0.35) {
      if (it.kind === 'weapon') w.big = RULES.bigWeaponTime; if (it.kind === 'shield') w.shield = RULES.shieldBlocks; if (it.kind === 'fury') w.fury = RULES.furyTime; this.emit('buff', { x: w.x, y: w.y, team: w.team, kind: it.kind });
    }
    if ((w && it.age > 0.35) || it.age > CAOS.itemDura) { this.item = null; this.itemT = CAOS.itemEspera; }
  }

  demonio(d, dt) {
    if (d.hp <= 0) return; if (d.surge > 0) { d.surge -= dt; return; } const T = TIPOS[d.tipo], B = T.bote; // ainda saindo do chão
    d.st += dt; d.cd -= dt; d.bote -= dt; d.retarget -= dt; d.hurt = Math.max(0, d.hurt - dt * 6);
    if (d.state === 'salto') return this.voar(d); d.z = Math.max(0, d.z - 900 * dt);
    if (!d.target?.alive || (d.retarget <= 0 && d.state === 'walk')) {
      let bs = 1e9; d.target = null; d.retarget = this.rand(1, 2.2);
      for (const w of this.alive()) { const s = gap(d, w) + this.r() * 260 + this.demons.filter((e) => e !== d && e.target === w).length * (this.dureza ? 160 : 55); if (s < bs) { bs = s; d.target = w; } }
    }
    const w = d.target, vel = T.vel * (d.raiva ? 1.35 : 1); let ax = 0, ay = 0, sp = vel;
    if (w) {
      const g = gap(d, w), alc = 88 + 34 * d.s; if (['walk', 'windup', 'agacha', 'ruge'].includes(d.state)) d.aim = Math.atan2(w.y - d.y, w.x - d.x);
      const c = Math.cos(d.aim), s = Math.sin(d.aim);
      switch (d.state) {
        case 'walk': {
          if (d.estreia) { d.estreia = false; d.state = 'ruge'; d.st = 0; this.emit('roar', { x: d.x, y: d.y - 120 * d.s }); break; } // a fera entra rugindo, e ruge de novo quando fica furiosa
          const vez = this.over === null && this.demons.filter((e) => e !== d && e.target === w && ['windup', 'agacha', 'salto', 'claw'].includes(e.state)).length < (this.dureza ? CAOS.atacam : 3);
          if (vez && B && d.bote <= 0 && g > B.de && g < B.ate) { d.state = 'agacha'; d.st = 0; break; }
          if (vez && g < alc * 0.9 && d.cd <= 0) { d.state = 'windup'; d.st = 0; d.braco *= -1; break; }
          const longe = alc * (vez ? 1.25 : 1.9);
          if (d.cd > 0 || !vez ? g < longe * 1.35 : g < alc * 0.9) { // ronda a presa, de lado, sem dar as costas
            const p = Math.max(-1, Math.min(1, (g - longe) / 60)); ax = c * p - s * d.giro; ay = s * p + c * d.giro; const k = Math.hypot(ax, ay) || 1; ax /= k; ay /= k; sp = vel * 0.75; if (this.r() < 0.008) d.giro *= -1;
          } else { const z = d.tipo === 'espectro' ? Math.sin(this.t * 7 + d.giro * 2) * 0.95 : 0; ax = c - s * z; ay = s + c * z; const k = Math.hypot(ax, ay); ax /= k; ay /= k; } // o espectro vem em zigue-zague
          break; }
        case 'ruge': if (d.st > 0.7) { d.state = 'walk'; d.st = 0; d.bote = 0; } break;
        case 'agacha': if (d.st > B.agacha) { const k = B.dur * 0.55, q = B.passa ?? -55 * d.s; d.bote = this.rand(...B.volta) * (d.raiva ? 0.6 : 1); this.salta(d, w.x + w.vx * k + c * q, w.y + w.vy * k + s * q, B.dur, B.alto); } break;
        case 'windup': if (d.st > T.windup * (d.raiva ? 0.75 : 1)) { d.state = 'claw'; d.st = 0; d.vx += c * 260; d.vy += s * 260; if (g < alc * 1.25) this.garra(d, w); } break;
        case 'claw': if (d.st > 0.2) { if (T.pesado && !d.dobra && this.over === null && g < alc * 1.3) { d.dobra = true; d.state = 'windup'; d.st = T.windup * 0.45; d.braco *= -1; break; } d.dobra = false; d.state = 'walk'; d.st = 0; d.cd = this.rand(...T.espera) * (d.raiva ? 0.6 : 1); } break; // a fera bate com uma mão e depois com a outra
        case 'stun': if (d.st > 0.26) { d.state = 'walk'; d.st = 0; } break;
      }
    }
    if (d.state === 'walk') { d.vx += (ax * sp - d.vx) * Math.min(1, 9 * dt); d.vy += (ay * sp - d.vy) * Math.min(1, 9 * dt); } else { const f = Math.exp(-6 * dt); d.vx *= f; d.vy *= f; }
    this.move(d, dt); this.paint(d.x, d.y, 34 * d.s, INFERNO);
  }
  teto(d) { return ARENA.y + (d.tipo === 'chefe' ? (DEITADO ? 390 : 420) : 170 * d.s); } // nem a cabeça some atrás do placar
  move(e, dt) { super.move(e, dt); if (e.kind === 'demon') { const t = this.teto(e); if (e.y < t) { e.y = t; e.vy = Math.max(0, e.vy); } } }
  voar(d) { // o bote: um arco no ar, e a pancada na chegada (o espectro corta quem estiver no caminho)
    const V = d.voo, k = Math.min(1, d.st / V.dur), { x, y, w, h } = ARENA, m = d.radius, X = Math.max(x + m, Math.min(x + w - m, V.X)), Y = Math.max(this.teto(d), Math.min(y + h - 14, V.Y));
    d.vx = (X - V.x) / V.dur; d.vy = (Y - V.y) / V.dur; d.x = V.x + (X - V.x) * k; d.y = V.y + (Y - V.y) * k; d.z = 4 * V.alto * k * (1 - k);
    const bate = (raio) => { for (const o of this.alive()) if (gap(d, o) < raio && this.over === null) { d.aim = Math.atan2(o.y - d.y, o.x - d.x || Math.cos(d.aim)); V.ataca = false; this.garra(d, o); } };
    if (V.ataca && d.tipo === 'espectro') { const a = d.aim; bate(78); if (d.state === 'salto') d.aim = a; }
    if (k < 1 || d.state !== 'salto') return;
    d.z = 0; d.vx *= 0.25; d.vy *= 0.25; d.state = 'claw'; d.st = 0; d.cd = this.rand(...TIPOS[d.tipo].espera); d.dobra = true; if (d.tipo !== 'espectro') { this.emit('pisa', { x: d.x, y: d.y, s: d.s, forte: V.ataca }); if (V.ataca) bate(72 + 42 * d.s); }
  }

  garra(d, w) {
    if (w.state === 'especial') return; // ninguém interrompe um especial
    const a = d.aim, mx = (d.x + w.x) / 2, my = (d.y + w.y) / 2 - 45, volta = (f) => { d.vx -= Math.cos(a) * f; d.vy -= Math.sin(a) * f; d.state = 'stun'; d.st = 0; };
    if (w.shield > 0) { w.shield--; volta(900 / d.s); acumula(this, w, 'defende'); this.emit('superblock', { x: mx, y: my, team: w.team }); return; }
    if (['run', 'recover'].includes(w.state) && this.r() < CAOS.bloqueio) { w.aim = a + Math.PI; this.setState(w, 'block'); volta(420 / d.s); acumula(this, w, 'defende'); this.emit('block', { x: mx, y: my, team: w.team }); return; }
    this.levar(w, d, a); acumula(this, w, 'apanha');
  }
  levar(w, d, a, menos = 1) { // o golpe entrou: não tira vida, deixa tonto e joga longe. menos: a armadura do roguelike
    const { forte = false } = TIPOS[d.tipo], tonto = !(this.t < w.firme); w.hurt = 1;
    if (tonto) { const f = (forte ? 800 : 260) * menos; w.vx += Math.cos(a) * f; w.vy += Math.sin(a) * f; this.setState(w, 'stun'); w.stunFor = TONTO[d.tipo] * menos; w.firme = this.t + w.stunFor + 0.8; if (forte) this.freeze = 2; } // depois de um tombo, um respiro
    this.emit('claw', { x: w.x, y: w.y - 55, tx: w.x, ty: w.y, a, victim: w.team, dmg: 0, tonto: tonto && w.stunFor > 0.3, forte: forte && tonto });
  }

  afasta() { // demônios não se empilham nem atravessam guerreiros
    const D = this.demons.filter((d) => d.state !== 'salto'), sep = (a, b, min, ka) => { const d = gap(a, b) || 1; if (d >= min) return; const k = (min - d) / d, dx = (b.x - a.x) * k, dy = (b.y - a.y) * k; a.x -= dx * ka; a.y -= dy * ka; b.x += dx * (1 - ka); b.y += dy * (1 - ka); this.move(a, 0); this.move(b, 0); };
    for (let i = 0; i < D.length; i++) { for (let j = i + 1; j < D.length; j++) sep(D[i], D[j], 52 * (D[i].s + D[j].s) * 1.05, 0.5); for (const w of this.alive()) sep(w, D[i], 50 + 34 * D[i].s, 0.15); }
  }
}
