// Simulação da batalha. Só regras: não desenha nada e é 100% determinística (mesma seed = mesma luta).
import { EXATAS } from './contas.js';
import { especial, acumula } from './especial.js';
import { avisar } from './provoca.js';
export const cede = () => new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); }); // deixa a página respirar; ao contrário do setTimeout, não fica lento com a aba em segundo plano
export const FPS = 60, CELL = 30;
// O tamanho do quadro muda com o formato: em pé (TikTok, Reels, Shorts) ou deitado (YouTube). Quem importa sempre lê o valor de agora.
export let W, H, ARENA, COLS, ROWS, DEITADO;
export function formato(deitado = false) {
  DEITADO = deitado; [W, H] = deitado ? [1920, 1080] : [1080, 1920]; ARENA = deitado ? { x: 45, y: 300, w: 1830, h: 750 } : { x: 45, y: 330, w: 990, h: 1170 }; COLS = ARENA.w / CELL; ROWS = ARENA.h / CELL;
}
formato();
const MUNDO = { W: 1740, H: 2700, ARENA: { x: 45, y: 330, w: 1650, h: 1950 } }; // o mapa grande: tem quase o triplo da área e não cabe na tela, quem mostra é a câmera
export let conta = Math; // no mapa grande as lutas vêm de uma lista pronta e têm que sair iguais em qualquer aparelho: lá valem as contas exatas
export function noMundo(f) { // roda f com as medidas do mapa grande no lugar das medidas da tela
  const tela = [W, H, ARENA, COLS, ROWS], antes = conta; conta = EXATAS; ({ W, H, ARENA } = MUNDO); COLS = ARENA.w / CELL; ROWS = ARENA.h / CELL; try { return f(); } finally { [W, H, ARENA, COLS, ROWS] = tela; conta = antes; }
}

// Tudo que vale a pena ajustar para mudar o ritmo da luta está aqui.
export const RULES = {
  hp: 1000, damage: [100, 160], critChance: 0.1, critMult: 1.7,
  speed: 300, chargeSpeed: 700, reach: 150, bigReach: 225, bigDamage: 1.6,
  windup: 0.24, swing: 0.2, recover: 0.26, cooldown: [0.25, 0.75], blockChance: 0.42, retreatChance: 0.36,
  flagHeal: 220, firstFlag: 3, flagEvery: 4, firstItem: 5.5, itemEvery: 3.2,
  bigWeaponTime: 5, furyTime: 4, shieldBlocks: 3,
  squireSpeed: 350, squireCarrySpeed: 285,
  troca: [4.5, 6.5], // com os quatro vivos, os rivais trocam a cada tantos segundos
  suddenDeath: 26, // a partir daqui o dano cresce, para a luta não arrastar
  longa: { dano: 0.56, decide: 56 }, // no vídeo em pé, que é uma luta só, ela dura mais: cada golpe tira menos e a pressa chega mais tarde. Nos rounds do vídeo deitado vale o de cima
};

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const dist = (a, b) => conta.hypot(a.x - b.x, a.y - b.y);
// bonecos são mais altos que largos: na vertical precisam de mais espaço
const gap = (a, b) => conta.hypot(a.x - b.x, (a.y - b.y) * 0.7);
const angDiff = (a, b) => Math.abs(conta.atan2(conta.sin(a - b), conta.cos(a - b)));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class Sim {
  constructor(seed, par = null) { // par: as duas cores pedidas (nas séries de rounds elas não mudam); sem par, a luta sorteia
    this.r = rng(seed); this.pedido = par; this.modo = 'arena';
    this.frame = 0; this.t = 0; this.freeze = 0; this.slow = 0;
    this.events = []; this.over = null; this.overFrames = 0; this.waves = [];
    const { x, y, w, h } = ARENA;
    // cada luta começa com as cores em cantos sorteados e com outro par de rivais
    const L = (this.lugar = this.lugares()); if (par) par.forEach((t, i) => { const j = L.indexOf(t); [L[i], L[j]] = [L[j], L[i]]; });
    this.rival = null; this.duplas();
    // roda em volta do centro com ângulo sorteado: às vezes cantos, às vezes cruz, às vezes torta
    const giro = DEITADO ? 0.3 + this.r() * 0.95 : this.r() * Math.PI / 2, px = [], py = [];
    for (let k = 0; k < 4; k++) { const a = giro + (k * Math.PI) / 2; const [ex, ey, lx, ly] = DEITADO ? [900, 340, 640, 235] : [488, 610, 350, 425]; px.push(x + w / 2 + clamp(conta.cos(a) * ex, -lx, lx)); py.push(y + h / 2 + 30 + clamp(conta.sin(a) * ey, -ly, ly)); }
    this.warriors = [0, 1, 2, 3].map((i) => ({
      kind: 'warrior', team: i, x: px[L[i]], y: py[L[i]], vx: 0, vy: 0, hp: RULES.hp, aim: px[L[i]] > W / 2 ? Math.PI : 0, face: px[L[i]] > W / 2 ? -1 : 1,
      state: 'run', st: 0, cd: 0, chargeCd: 0.2 + this.r() * 0.3, target: null, retarget: 0, big: 0, fury: 0, shield: 0,
      walk: this.r() * 6, hurt: 0, radius: 44, blockDelay: 0, poder: 0, strafe: this.r() < 0.5 ? 1 : -1, alive: true,
    }));
    this.squires = [0, 1, 2, 3].map((i) => ({
      kind: 'squire', team: i, x: px[L[i]] + (px[L[i]] > W / 2 ? 80 : -80), y: py[L[i]] + 60, vx: 0, vy: 0, face: px[L[i]] > W / 2 ? -1 : 1,
      down: 0, safe: 0, carry: null, walk: 0, radius: 26, alive: true, fade: 1,
    }));
    this.warriors.forEach((w, i) => { w.target = this.warriors[this.rival[i]]; w.retarget = 99; });
    this.flag = null; this.item = null;
    this.flagT = RULES.firstFlag; this.itemT = RULES.firstItem;
    this.bag = [];
    this.cells = new Int8Array(COLS * ROWS);
    for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++)
{ // cada laje começa com a cor de quem nasce mais perto
        const cx = x + (c + 0.5) * CELL, cy = y + (r + 0.5) * CELL, d = this.warriors.map((w) => conta.hypot(w.x - cx, w.y - cy)); this.cells[r * COLS + c] = d.indexOf(Math.min(...d));
      }
  }
  lugares() { const L = [0, 1, 2, 3]; for (let i = 3; i > 0; i--) { const j = Math.floor(this.r() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L; }
  aliado(a, b) { return a.team === b.team; } // no modo de duplas, os parceiros também são aliados
  dano(w, o, d) { return d * this.peso; }
  // ganchos do torneio: alcance de cada um, quem não cai com qualquer golpe, distância entre os corpos e há quanto tempo a luta se arrasta
  alcance(w) { return w.big > 0 ? RULES.bigReach : RULES.reach; }
  aguenta(o, crit) { return false; }
  folga(a, b) { return 112; }
  chance(q) { return RULES[q]; }
  senhor(s) { return this.warriors[s.team]; } // para quem o escudeiro leva o que pega
  cruza(w, o, x, y) { return false; } // arma contra arma pode virar medição de forças
  salva(o, w, dmg) { return false; } // o escudeiro pode se jogar na frente do golpe fatal
  demora() { return Math.max(0, this.t - (DEITADO ? RULES.suddenDeath : RULES.longa.decide)); }
  get peso() { return DEITADO ? 1 : RULES.longa.dano; } // quanto cada golpe tira
  // sorteia quem enfrenta quem, sempre diferente das duplas de antes
  duplas() {
    const op = [[1, 0, 3, 2], [2, 3, 0, 1], [3, 2, 1, 0]].filter((p) => !this.rival || p[0] !== this.rival[0]);
    let n = Math.floor(this.r() * op.length);
    if (this.warriors && this.r() < 0.75) { // quase sempre prefere duplas que não se cruzam, para os quatro não virarem um bolo
      const longe = op.map((p) => { const W = this.warriors, a = W[0], b = W[p[0]], [c, d] = W.filter((w) => w !== a && w !== b); return conta.hypot((a.x + b.x - c.x - d.x) / 2, (a.y + b.y - c.y - d.y) / 2); }); n = longe.indexOf(Math.max(...longe));
    }
    this.rival = op[n]; this.trocaT = this.rand(...RULES.troca);
  }
  rand(a, b) { return a + (b - a) * this.r(); }
  emit(type, d = {}) { this.events.push({ type, frame: this.frame, ...d }); }
  alive() { return this.warriors.filter((w) => w.alive); }

  paint(x, y, rad, team, test) {
    const c0 = Math.floor((x - rad - ARENA.x) / CELL), c1 = Math.floor((x + rad - ARENA.x) / CELL);
    const r0 = Math.floor((y - rad - ARENA.y) / CELL), r1 = Math.floor((y + rad - ARENA.y) / CELL);
    for (let r = Math.max(0, r0); r <= Math.min(ROWS - 1, r1); r++)
      for (let c = Math.max(0, c0); c <= Math.min(COLS - 1, c1); c++) {
        const cx = ARENA.x + (c + 0.5) * CELL - x, cy = ARENA.y + (r + 0.5) * CELL - y;
        if (cx * cx + cy * cy <= rad * rad && (!test || test(cx, cy))) this.cells[r * COLS + c] = team;
      }
  }

  parados() { if (!this.abre || this.frame > this.abre.dura * FPS) return false; avisar(this, FPS); return true; } // ainda estão se provocando

  step() {
    this.events = [];
    this.frame++;
    if (this.parados()) return;
    if (this.over !== null) this.overFrames++;
    if (this.freeze > 0) { this.freeze--; return; }
    let ts = 1;
    if (this.slow > 0) { this.slow--; ts = 0.3; }
    const dt = ts / FPS;
    this.t += dt;
    // a ordem muda a cada frame para nenhuma cor levar vantagem por agir primeiro
    const o0 = Math.floor(this.r() * 4), dir = this.r() < 0.5 ? 1 : 3;
    for (let k = 0; k < 4; k++) { const w = this.warriors[(o0 + k * dir) % 4]; if (w.alive) this.warrior(w, dt); }
    for (let k = 0; k < 4; k++) this.squire(this.squires[(o0 + k * dir) % 4], dt);
    if (this.over === null && (this.trocaT -= dt) <= 0 && this.alive().length === 4) { this.duplas(); for (const w of this.warriors) w.troca = this.warriors[this.rival[w.team]]; }
    this.separate();
    this.spawns(dt); this.marolas(dt);
  }
  marolas(dt) { // o chão de quem caiu muda de cor em onda
    for (const v of this.waves) {
      v.r += 1500 * dt;
      this.paint(v.x, v.y, v.r, v.to, (cx, cy) => {
        const c = Math.floor((v.x + cx - ARENA.x) / CELL), r = Math.floor((v.y + cy - ARENA.y) / CELL);
        return this.cells[r * COLS + c] === v.from;
      });
    }
    this.waves = this.waves.filter((v) => v.r < (DEITADO ? 2100 : 1700));
  }

  pickTarget(w) {
    let best = null, bs = 1e9;
    for (const o of this.alive()) {
      if (this.aliado(o, w)) continue;
      const busy = this.alive().filter((e) => e !== w && e !== o && e.target === o).length;
      const s = dist(w, o) + o.hp * 0.2 + this.r() * 300 + busy * 520 + (o === w.target ? 420 : 0) - (o.target === w && o !== w.target ? 260 : 0);
      if (s < bs) { bs = s; best = o; }
    }
    w.target = best; w.retarget = this.rand(1.8, 3.6);
  }

  setState(w, s) { w.state = s; w.st = 0; }

  warrior(w, dt) {
    const R = RULES;
    w.st += dt; w.cd -= dt; w.chargeCd -= dt; w.retarget -= dt;
    w.hurt = Math.max(0, w.hurt - dt * 5);
    w.big = Math.max(0, w.big - dt); w.fury = Math.max(0, w.fury - dt);
    const quick = (w.fury > 0 ? 1.55 : 1) * (w.ritmo ?? 1);
    if (this.over !== null) { w.vx *= 0.9; w.vy *= 0.9; w.state = 'win'; this.move(w, dt); return; }
    if (especial(this, w, dt, this.alive().filter((o) => !this.aliado(o, w)))) { this.paint(w.x, w.y, 62, w.team); return; }
    // troca de rival: larga o duelo e parte para cima do outro
    if (w.troca && w.state !== 'windup' && w.state !== 'swing') { if (w.troca.alive) { w.target = w.troca; w.retarget = 99; w.chargeCd = 0; if (w.state === 'retreat') this.setState(w, 'run'); } w.troca = null; }
    if (w.retarget > 10 && this.alive().length < 4) w.retarget = 0;
    if (!w.target || !w.target.alive || (w.retarget <= 0 && w.state === 'run')) this.pickTarget(w);
    const o = w.target; if (!o) return;
    const d = gap(w, o), a = conta.atan2(o.y - w.y, o.x - w.x);
    const reach = this.alcance(w);
    if (w.state !== 'swing' && w.state !== 'recover' && w.state !== 'retreat') {
      w.aim = a;
      if (Math.abs(conta.cos(a)) > 0.15) w.face = conta.cos(a) > 0 ? 1 : -1;
    }
    let ax = 0, ay = 0, sp = R.speed * quick;
    // reação ao golpe do inimigo: levanta o escudo
    if (w.blockDelay > 0) {
      w.blockDelay -= dt;
      if (w.blockDelay <= 0 && (w.state === 'run' || w.state === 'charge')) { this.setState(w, 'block'); w.blockFor = 0.42; }
    }
    switch (w.state) {
      case 'run':
        if (d > 280 && w.chargeCd <= 0) { this.setState(w, 'charge'); this.emit('charge', { x: w.x, y: w.y, team: w.team }); break; }
        if (d < reach * 0.85) {
          if (w.cd <= 0) { this.startAttack(w, o); break; }
          // respirando entre golpes: guarda alta, rodeando o rival
          ax = -conta.sin(a) * w.strafe - conta.cos(a) * 0.35; ay = conta.cos(a) * w.strafe - conta.sin(a) * 0.35; sp *= 0.6;
        } else { ax = conta.cos(a); ay = conta.sin(a); }
        break;
      case 'charge':
        ax = conta.cos(a); ay = conta.sin(a); sp = R.chargeSpeed;
        if (d < reach * 0.95) { w.chargeCd = this.rand(1.6, 3); this.startAttack(w, o, true); }
        else if (w.st > 0.75) { w.chargeCd = this.rand(1.2, 2.4); this.setState(w, 'run'); }
        break;
      case 'windup':
        if (w.st > (R.windup * (w.charged ? 0.6 : 1)) / quick) {
          this.setState(w, 'swing'); w.didHit = false;
          w.vx += conta.cos(w.aim) * 420; w.vy += conta.sin(w.aim) * 420;
          this.emit('swing', { x: w.x, y: w.y, team: w.team, big: w.big > 0 });
        }
        break;
      case 'swing':
        if (!w.didHit && w.st > 0.07) { w.didHit = true; this.resolveHit(w, reach); }
        if (w.state === 'swing' && w.st > R.swing) { this.setState(w, 'recover'); w.recoverFor = R.recover / quick; }
        break;
      case 'recover':
        if (w.st > w.recoverFor) { this.setState(w, 'run'); w.cd = this.rand(...R.cooldown) / quick; if (this.r() < 0.4) w.strafe *= -1; if (this.r() < this.chance('retreatChance')) this.retreat(w); }
        break;
      case 'retreat': { // abre distância para investir de novo
        const dx = w.rx - w.x, dy = w.ry - w.y, k = conta.hypot(dx, dy) || 1; ax = dx / k; ay = dy / k; sp *= 1.35;
        if (Math.abs(dx) > 30) w.face = dx > 0 ? 1 : -1; w.aim = conta.atan2(dy, dx);
        if (k < 50 || w.st > 1.25) { w.chargeCd = 0; w.cd = 0; this.setState(w, 'run'); }
        break; }
      case 'block':
        ax = conta.cos(a) * 0.3; ay = conta.sin(a) * 0.3;
        if (w.st > w.blockFor) this.setState(w, 'run');
        break;
      case 'stun':
        if (w.st > w.stunFor) { this.setState(w, 'run'); if (this.r() < this.chance('retreatChance') * 0.6) this.retreat(w); }
        break;
    }
    if (w.state === 'run' && this.alive().length === 4) { // cada duelo procura o seu espaço
      let ex = 0, ey = 0; for (const e of this.alive()) if (e !== w && e !== o) { const dx = w.x - e.x, dy = w.y - e.y, k = conta.hypot(dx, dy) || 1; if (k < 420) { const f = (1 - k / 420) * 0.9; ex += (dx / k) * f; ey += (dy / k) * f; } }
      ax += ex; ay += ey; const k = conta.hypot(ax, ay); if (k > 1) { ax /= k; ay /= k; }
    }
    const steer = w.state === 'charge' ? 14 : 9;
    if (['run', 'charge', 'block', 'retreat'].includes(w.state)) {
      w.vx += (ax * sp - w.vx) * Math.min(1, steer * dt); w.vy += (ay * sp - w.vy) * Math.min(1, steer * dt);
    } else { const f = conta.exp(-5.5 * dt); w.vx *= f; w.vy *= f; }
    this.move(w, dt);
    this.paint(w.x, w.y, 62, w.team);
  }

  retreat(w) {
    const { x, y, w: aw, h } = ARENA; let bs = -1;
    for (let i = 0; i < 6; i++) { // procura o espaço mais vazio da arena
      const px = x + aw * this.rand(0.12, 0.88), py = y + h * this.rand(0.16, 0.92);
      const s = Math.min(...this.alive().filter((o) => o !== w).map((o) => conta.hypot(o.x - px, o.y - py))) - conta.hypot(px - w.x, py - w.y) * 0.35;
      if (s > bs || i === 0) { bs = s; w.rx = px; w.ry = py; }
    }
    this.setState(w, 'retreat');
  }

  startAttack(w, o, charged = false) {
    this.setState(w, 'windup'); w.charged = charged;
    for (const e of this.alive()) {
      if (this.aliado(e, w) || dist(e, w) > 260 || e.target !== w && e !== o) continue;
      if (this.r() < this.chance('blockChance')) e.blockDelay = this.rand(0.03, 0.12);
    }
  }

  resolveHit(w, reach) {
    this.paint(w.x, w.y, reach + 30, w.team, (cx, cy) => angDiff(conta.atan2(cy, cx), w.aim) < 1.0);
    for (const o of this.alive()) {
      if (this.aliado(o, w) || !w.alive || o.state === 'especial') continue; // ninguém interrompe um especial
      const d = gap(w, o), a = conta.atan2(o.y - w.y, o.x - w.x);
      if (d > reach + 25 || angDiff(a, w.aim) > 1.05) continue;
      const mx = w.x + conta.cos(a) * d * 0.6, my = w.y + conta.sin(a) * d * 0.6 - 30;
      const push = (e, ang, f) => { f /= e.massa ?? 1; e.vx += conta.cos(ang) * f; e.vy += conta.sin(ang) * f; };
      if (o.shield > 0) { // escudo reforçado: bloqueia de qualquer lado e arremessa quem bateu
        o.shield--; push(w, a + Math.PI, 1050); this.setState(w, 'stun'); w.stunFor = 0.5;
        this.setState(o, 'block'); o.blockFor = 0.15; o.cd = 0; o.target = w;
        acumula(this, o, 'defende'); this.emit('superblock', { x: mx, y: my, team: o.team }); this.freeze = 4; continue;
      }
      const facing = angDiff(o.aim, a + Math.PI) < 1.3;
      if (facing && (o.state === 'swing' || (o.state === 'windup' && o.st > 0.12)) && o.target === w) {
        if (this.cruza(w, o, mx, my)) return;
        push(w, a + Math.PI, 620); push(o, a, 620); // arma contra arma
        for (const e of [w, o]) { this.setState(e, 'recover'); e.recoverFor = 0.3; e.didHit = true; }
        this.emit('clash', { x: mx, y: my, team: w.team }); this.freeze = 4; continue;
      }
      if (facing && o.state === 'block') {
        push(w, a + Math.PI, 420); push(o, a, 330);
        this.setState(w, 'recover'); w.recoverFor = 0.5; o.cd = 0; o.target = w; this.setState(o, 'run');
        acumula(this, o, 'defende'); this.emit('block', { x: mx, y: my, team: o.team }); this.freeze = 3; continue;
      }
      const crit = this.r() < RULES.critChance || (w.charged && this.r() < 0.25);
      let dmg = this.rand(...RULES.damage) * (crit ? RULES.critMult : 1) * (w.big > 0 ? RULES.bigDamage : 1);
      dmg *= 1 + this.demora() * 0.05;
      dmg = Math.round(this.dano(w, o, dmg));
      if (dmg >= o.hp && this.salva(o, w, dmg)) continue;
      o.hp -= dmg; o.hurt = 1; push(o, a, crit || w.big > 0 ? 1000 : 680);
      if (!this.aguenta(o, crit)) { this.setState(o, 'stun'); o.stunFor = crit ? 0.36 : 0.24; o.blockDelay = 0; }
      if (this.r() < 0.6) { o.target = w; o.retarget = 2; }
      this.emit('hit', { x: mx, y: my, tx: o.x, ty: o.y, team: w.team, victim: o.team, dmg, crit, a });
      this.freeze = crit ? 6 : 3; acumula(this, w, 'bate'); acumula(this, o, 'apanha');
      if (o.hp <= 0) this.kill(o, w);
    }
    for (const s of this.squires) {
      if (this.aliado(s, w) || !s.alive || s.down > 0 || s.safe > 0) continue;
      const a = conta.atan2(s.y - w.y, s.x - w.x);
      if (dist(w, s) < reach && angDiff(a, w.aim) < 0.95) this.knock(s, a, 1.8, 800);
    }
  }

  solta(w, E, alvos) { // o especial acerta todos em volta de uma vez
    for (const o of alvos) {
      if (o.state === 'especial' || !o.alive || this.over !== null) continue;
      const a = conta.atan2(o.y - w.y, o.x - w.x), dmg = Math.round(this.dano(w, o, this.rand(...E.dano) * (1 + this.demora() * 0.05))), f = E.empurra / (o.massa ?? 1); o.hp -= dmg; o.hurt = 1; o.vx += conta.cos(a) * f; o.vy += conta.sin(a) * f;
      this.setState(o, 'stun'); o.stunFor = E.tonto; o.blockDelay = 0; acumula(this, o, 'apanha'); this.emit('hit', { x: o.x, y: o.y - 40, tx: o.x, ty: o.y, team: w.team, victim: o.team, dmg, crit: true, a }); if (o.hp <= 0) this.kill(o, w);
    }
    for (const s of this.squires) if (!this.aliado(s, w) && s.alive && !(s.down > 0) && dist(w, s) < E.raio) this.knock(s, conta.atan2(s.y - w.y, s.x - w.x), 1.6, 900);
  }

  kill(o, w) {
    o.hp = 0; o.alive = false; o.state = 'dead';
    this.onda(o, w);
    const sq = this.squires[o.team]; this.drop(sq); sq.alive = false;
    this.emit('death', { x: o.x, y: o.y, team: o.team, by: w.team });
    this.freeze = 10; this.slow = 45;
    if (!this.alive().every((e) => this.aliado(e, w))) this.caiu?.(o); else {
      this.resumir?.(); this.over = w.team; this.slow = 80;
      for (const s of this.squires) this.drop(s);
      this.flag = this.item = null;
      this.emit('win', { x: w.x, y: w.y, team: w.team });
    }
  }

  onda(o, w) { this.waves.push({ x: o.x, y: o.y, r: 0, from: o.team, to: w.team }); }

  knock(s, a, time, force) {
    this.drop(s); s.down = time; s.safe = time + 0.8;
    s.vx += conta.cos(a) * force; s.vy += conta.sin(a) * force;
    this.emit('knock', { x: s.x, y: s.y, team: s.team });
  }
  drop(s) {
    if (!s.carry) return;
    s.carry.by = null; s.carry.x = s.x; s.carry.y = s.y; s.carry.lock = 0.35; s.carry = null;
  }

  squire(s, dt) {
    const lord = this.senhor(s), R = RULES;
    s.safe -= dt;
    if (!s.alive) { // o guerreiro caiu: o escudeiro foge da arena
      const ex = s.x < W / 2 ? -1 : 1; s.face = ex; s.vx = ex * 480; s.vy *= 0.9;
      s.x += s.vx * dt; s.y += s.vy * dt; s.walk += dt * 14;
      if (s.x < ARENA.x + 20 || s.x > ARENA.x + ARENA.w - 20) s.fade = Math.max(0, s.fade - dt * 5);
      return;
    }
    if (s.down > 0) { s.down -= dt; s.vx *= conta.exp(-5 * dt); s.vy *= conta.exp(-5 * dt); this.move(s, dt); return; }
    let gx = lord.x - lord.face * 95, gy = lord.y + 45, sp = R.squireSpeed, slack = 25;
    if (this.over !== null) { /* fica junto do vencedor */ }
    else if (s.carry) {
      gx = lord.x; gy = lord.y; sp = R.squireCarrySpeed; slack = 0;
      if (dist(s, lord) < 72) { this.deliver(s, lord); return; }
    } else {
      let best = 1e9;
      for (const it of [this.flag, this.item]) {
        if (!it) continue;
        if (it.by && this.aliado(it.by, s)) continue;
        const px = it.by ? it.by.x : it.x, py = it.by ? it.by.y : it.y;
        const need = it.kind === 'flag' ? (lord.hp / R.hp) * 260 : 160;
        const c = conta.hypot(px - s.x, py - s.y) + need + (it.by ? 120 : 0);
        if (c < best) { best = c; gx = px; gy = py; slack = 0; s.want = it; }
      }
      const it = best < 1e9 ? s.want : null;
      if (it && !it.by && it.lock <= 0 && conta.hypot(it.x - s.x, it.y - s.y) < 44) {
        it.by = s; s.carry = it; this.emit('grab', { x: s.x, y: s.y, team: s.team, kind: it.kind });
      } else if (it && it.by && it.by.safe <= 0 && dist(s, it.by) < 60) { // rasteira em quem carrega
        const v = it.by; this.knock(v, conta.atan2(v.y - s.y, v.x - s.x), 1.1, 420);
      }
    }
    let dx = gx - s.x, dy = gy - s.y; const d = conta.hypot(dx, dy) || 1;
    if (d < slack) { dx = dy = 0; } else { dx /= d; dy /= d; }
    if (this.over === null) for (const w of this.alive()) { // desvia dos guerreiros inimigos
      if (this.aliado(w, s)) continue;
      const wd = dist(w, s); if (wd < 190) { const k = (1 - wd / 190) * 1.7; dx += ((s.x - w.x) / wd) * k; dy += ((s.y - w.y) / wd) * k; }
    }
    s.vx += (dx * sp - s.vx) * Math.min(1, 9 * dt); s.vy += (dy * sp - s.vy) * Math.min(1, 9 * dt);
    if (Math.abs(s.vx) > 40) s.face = s.vx > 0 ? 1 : -1;
    this.move(s, dt);
  }

  deliver(s, w) {
    const it = s.carry; s.carry = null;
    if (it.kind === 'flag') {
      const heal = Math.min(RULES.flagHeal, RULES.hp - w.hp); w.hp += heal;
      this.flag = null; this.flagT = RULES.flagEvery;
      this.emit('flag', { x: w.x, y: w.y, team: w.team, heal: Math.round(heal) });
    } else {
      if (it.kind === 'weapon') w.big = RULES.bigWeaponTime;
      if (it.kind === 'shield') w.shield = RULES.shieldBlocks;
      if (it.kind === 'fury') w.fury = RULES.furyTime;
      this.item = null; this.itemT = RULES.itemEvery;
      this.emit('buff', { x: w.x, y: w.y, team: w.team, kind: it.kind });
    }
  }

  spawnPoint(center) {
    const { x, y, w, h } = ARENA; let best, bs = -1;
    for (let i = 0; i < 8; i++) { // o mais longe possível dos guerreiros
      const p = center ? { x: x + w * this.rand(0.3, 0.7), y: y + h * this.rand(0.32, 0.68) } : { x: x + w * this.rand(0.12, 0.88), y: y + h * this.rand(0.14, 0.9) };
      const s = Math.min(...this.alive().map((o) => dist(o, p))); if (s > bs) { bs = s; best = p; }
    }
    return best;
  }
  spawns(dt) {
    for (const it of [this.flag, this.item]) if (it) { it.lock -= dt; it.age += dt; if (it.by) { it.x = it.by.x; it.y = it.by.y; } }
    if (this.over !== null) return;
    if (!this.flag && (this.flagT -= dt) <= 0) {
      this.flag = { kind: 'flag', ...this.spawnPoint(true), by: null, lock: 0.3, age: 0 };
      this.emit('spawn', { x: this.flag.x, y: this.flag.y, kind: 'flag' });
    }
    if (!this.item && (this.itemT -= dt) <= 0) {
      if (!this.bag.length) { this.bag = ['weapon', 'shield', 'fury']; for (let i = 2; i > 0; i--) { const j = Math.floor(this.r() * (i + 1)); [this.bag[i], this.bag[j]] = [this.bag[j], this.bag[i]]; } }
      this.item = { kind: this.bag.pop(), ...this.spawnPoint(false), by: null, lock: 0.3, age: 0 };
      this.emit('spawn', { x: this.item.x, y: this.item.y, kind: this.item.kind });
    }
  }

  move(e, dt) {
    e.x += e.vx * dt; e.y += e.vy * dt; e.walk += conta.hypot(e.vx, e.vy) * dt * 0.034;
    const m = e.radius, { x, y, w, h } = ARENA;
    const top = e.kind === 'warrior' ? 105 : e.kind === 'demon' ? (DEITADO ? 110 : -40) : 60;
    if (e.x < x + m) { e.x = x + m; e.vx = Math.abs(e.vx) * 0.4; } if (e.x > x + w - m) { e.x = x + w - m; e.vx = -Math.abs(e.vx) * 0.4; }
    e.y = clamp(e.y, y + top, y + h - 14);
  }
  separate() {
    const L = this.alive();
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
      const a = L[i], b = L[j], d = gap(a, b) || 1, min = this.folga(a, b);
      if (d < min) { const k = (min - d) / 2 / d, dx = (b.x - a.x) * k, dy = (b.y - a.y) * k; a.x -= dx; a.y -= dy; b.x += dx; b.y += dy; this.move(a, 0); this.move(b, 0); }
    }
    const S = this.squires.filter((s) => s.alive);
    for (let i = 0; i < S.length; i++) for (let j = i + 1; j < S.length; j++) {
      const a = S[i], b = S[j], d = dist(a, b) || 1;
      if (d < 50) { const k = (50 - d) / 2 / d, dx = (b.x - a.x) * k, dy = (b.y - a.y) * k; a.x -= dx; a.y -= dy; b.x += dx; b.y += dy; this.move(a, 0); this.move(b, 0); }
    }
  }
}
