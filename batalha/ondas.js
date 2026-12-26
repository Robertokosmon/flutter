// Modo "Contra demônios": três ondas, e em cada uma um guerreiro contra um demônio de cada vez. Os demônios têm muita vida.
// O guerreiro mostra o que sabe: combo de três golpes, esquiva, contra-ataque, salto, medição de forças e um golpe final só dele.
// Ninguém morre. Quem acaba com o seu demônio primeiro pega o próximo da onda; o último da onda pode ser disputado pelos dois.
import { especial, acumula } from './especial.js';
import { SimDemonios, TIPOS, INFERNO, CAOS, gap, angDiff } from './demonios.js';
import { FPS, RULES, ARENA, COLS, ROWS } from './sim.js';

export const ONDAS = {
  levas: [ // quem vem em cada onda (os quatro primeiros são embaralhados) e quanto a mais de vida eles têm
    { fila: ['espectro', 'gargula', 'gargula', 'espectro'], forca: 1 },
    { fila: ['gargula', 'fera', 'espectro', 'gargula'], forca: 1.12 },
    { fila: ['gargula', 'fera', 'espectro', 'fera', 'fera'], forca: 1.2 },
  ],
  vida: { espectro: 1300, gargula: 1650, fera: 2050 }, porte: { espectro: 1.5, gargula: 1.36, fera: 1.12 }, // vida e tamanho neste modo
  entrada: 0.7, respiro: 0.55, limpa: 2.2, recado: 0.75, // recado: o aviso de quem está na frente espera o nome do golpe final sair da tela; segundos: do letreiro da onda até eles saírem do chão; entre um demônio e outro; de festa no fim da onda
  faixa: [0.43, 0.83], // altura da arena em que cada duelo acontece: um em cima, outro embaixo
  reacao: { esquiva: 0.36, apara: 0.24, bloqueia: 0.06, trava: 0.3 }, // o que o guerreiro faz quando vê o golpe armado; o resto das vezes, apanha. trava: chance de medir forças, uma vez por demônio pesado
  combo: { prepara: [0.13, 0.1, 0.2], volta: [0.06, 0.06, 0.24], forca: [0.85, 1, 1.7], empurra: [230, 230, 780], pausa: [0.2, 0.6] },
  pulo: { dur: 0.42, alto: 150, de: 250, ate: 620, cada: [3, 5.5], dano: 1.9, raio: 165 },
  contra: 1.7, tonto: 0.85, // quanto dói o golpe depois da esquiva ou do contra-ataque; segundos que o demônio aparado fica aberto
  trava: { dura: 1.9, ganha: 0.66, dano: 330, tonto: 1.1 },
  tombo: { chance: 0.6, dura: 0.95, passo: 0.4, folga: 0.8 }, // apanhar: chance de ir ao chão com golpe pesado, por quanto tempo, e o respiro depois
  raiva: 0.45, furia: 2, // com quanto de vida o demônio se enfurece; quantos seguidos sem cair acendem a fúria do guerreiro
  atras: 0.07, // quem está perdendo luta mais depressa, por demônio de diferença
};
export const FINAIS = ['salto', 'corte', 'duplo', 'salto']; // golpe final de cada cor
export const NOMES_FINAIS = ['Machadada!', 'Corte certeiro!', 'Corte duplo!', 'Esmagada!'];
const LIVRES = ['run', 'block', 'recover', 'windup'], INTOCAVEL = ['especial', 'final', 'pulo', 'esquiva', 'trava'], clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;

export class SimOndas extends SimDemonios {
  montar() {
    const { x, y, w, h } = ARENA; this.modo = 'demonios'; this.total = ONDAS.levas.reduce((n, L) => n + L.fila.length, 0); this.nascidos = this.abatidos = 0;
    this.squires = []; this.demons = []; this.kills = [0, 0, 0, 0]; this.rival = null; this.trava = null; this.lider = null;
    this.dupla = this.lugar.slice(0, 2); // cores sorteadas; a primeira luta em cima e a segunda embaixo
    this.warriors.forEach((o, i) => { const k = this.dupla.indexOf(i); Object.assign(o, { target: null, max: RULES.hp, combo: 0, seguidos: 0, passo: 0, voa: 0, deita: 0, puloCd: this.rand(1, 3), firme: 0 }); if (k < 0) { o.fora = true; o.alive = false; o.hp = 0; return; } o.x = x + w * (k ? 0.68 : 0.32); o.y = y + h * ONDAS.faixa[k]; o.face = k ? -1 : 1; o.aim = k ? Math.PI : 0; });
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const d = Math.hypot(c + 0.5 - COLS / 2, (r + 0.5 - ROWS * 0.56) * 0.8); this.cells[r * COLS + c] = d > 11 ? INFERNO : this.dupla[r < ROWS * 0.56 ? 0 : 1]; }
    this.nivel = -1; this.proxima(); this.entrou = true; this.dupla.forEach((t, k) => this.entra(t, x + w * (k ? 0.26 : 0.74), y + h * ONDAS.faixa[k]));
  }
  proxima() {
    const F = [...ONDAS.levas[++this.nivel].fila]; for (let i = 3; i > 0; i--) { const j = Math.floor(this.r() * (i + 1)); [F[i], F[j]] = [F[j], F[i]]; }
    this.fila = F; this.naOnda = F.length; this.fase = 'anuncia'; this.faseT = 0; this.entrou = false; this.avisou = false; this.disputa = false; this.espera = [0, 0, 0, 0];
  }
  casa(t) { return [ARENA.x + ARENA.w / 2, ARENA.y + ARENA.h * ONDAS.faixa[this.dupla.indexOf(t)]]; }
  dele(t) { return this.demons.find((d) => d.dono === t && d.hp > 0); }
  entra(t, px, py) { // o próximo da fila sai do chão, do lado mais vazio da faixa deste guerreiro
    const tipo = this.fila.shift(), w = this.warriors[t], abre = px !== undefined; if (!abre) { const [cx, cy] = this.casa(t); px = cx + (w.x > cx ? -1 : 1) * ARENA.w * this.rand(0.2, 0.32); py = cy + this.rand(-50, 50); }
    const d = this.poe(tipo, px, py); d.dono = t; d.s *= ONDAS.porte[tipo]; d.radius = 34 * d.s; d.hp = d.max = ONDAS.vida[tipo] * ONDAS.levas[this.nivel].forca; d.estreia = true; d.tonto = 0; d.golpes = 0; d.y = Math.max(d.y, this.teto(d));
    if (!abre) { d.surge = 0.55; this.emit('portal', { x: d.x, y: d.y, s: d.s }); } w.combo = 0; return d;
  }

  // ---- as ondas ----
  contar() {
    const [a, b] = this.dupla, A = this.kills[a], B = this.kills[b]; if (this.abatidos === this.contados) return; const antes = this.lider; this.contados = this.abatidos; this.naOnda = this.demons.filter((d) => d.hp > 0).length + this.fila.length; if (A !== B) this.lider = A > B ? a : b;
    if (this.restam === 1 || (this.restam && antes !== null && this.lider !== antes)) this.recado = this.t + ONDAS.recado;
  }
  ondas(dt) {
    const [A, B] = this.dupla, dif = this.kills[A] - this.kills[B]; for (const t of this.dupla) this.warriors[t].rapidez = 1 + Math.min(0.35, Math.max(0, t === A ? -dif : dif) * ONDAS.atras);
    this.faseT += dt; if (this.trava) this.forcar(dt); if (this.recado && this.t > this.recado && !this.trava) { this.recado = 0; if (this.restam === 1) this.emit('faltam', { n: 1, lider: this.lider, dif: Math.abs(dif) }); else if (dif && this.fase === 'luta') this.emit('passa', { team: this.lider, x: 0, y: 0 }); }
    if (this.fase === 'anuncia') {
      if (!this.avisou) { this.avisou = true; this.emit('onda', { n: this.nivel + 1, de: ONDAS.levas.length, tem: this.naOnda }); }
      if (!this.entrou && this.faseT > ONDAS.entrada) { this.entrou = true; for (const t of this.dupla) this.entra(t); } if (this.entrou) this.fase = 'luta'; return;
    }
    if (this.fase === 'limpa') { if (!this.festejou && this.faseT > ONDAS.recado) { this.festejou = true; this.emit('ondafim', { n: this.nivel + 1, team: A, a: this.kills[A], b: this.kills[B], lider: dif ? this.lider : null }); } if (this.faseT > ONDAS.limpa) this.proxima(); return; }
    for (const t of this.r() < 0.5 ? this.dupla : [B, A]) if (this.fila.length && !this.dele(t) && this.warriors[t].state !== 'final' && (this.espera[t] += dt) > ONDAS.respiro) { this.espera[t] = 0; this.entra(t); }
    if (this.fila.length || this.demons.some((d) => d.hp > 0)) return;
    if (this.nivel === ONDAS.levas.length - 1) return this.fim(); this.fase = 'limpa'; this.faseT = 0; this.festejou = false;
  }
  fim() { // o total é ímpar: nunca empata
    const [v, p] = this.dupla.map((t) => this.warriors[t]).sort((a, b) => this.kills[b.team] - this.kills[a.team]); this.over = v.team; this.slow = 40; this.freeze = 6; this.resumo = `${this.kills[v.team]} a ${this.kills[p.team]}`;
    for (const w of [v, p]) w.deita = w.voa = 0; this.emit('win', { x: v.x, y: v.y, team: this.over });
  }

  // ---- o guerreiro ----
  escolhe(w) { // o seu; se a onda está no fim e ele já acabou, vai disputar o do outro
    const d = this.dele(w.team); if (d) return d.surge > 0 ? null : d; if (this.fila.length || this.fase !== 'luta') return null;
    const o = this.demons.find((e) => e.hp > 0 && !(e.surge > 0)); if (o && !this.disputa) { this.disputa = true; o.disputado = true; this.emit('disputa', { x: o.x, y: o.y, team: w.team }); } return o ?? null;
  }
  guerreiro(w, dt) {
    if (this.over !== null) return super.guerreiro(w, dt); if (this.trava && this.trava.w !== w) dt *= 0.35; // enquanto um mede forças, o resto quase para
    w.st += dt; w.cd -= dt; w.puloCd -= dt; w.hurt = Math.max(0, w.hurt - dt * 5); w.fury = Math.max(0, w.fury - dt); w.deita = w.state === 'stun' && w.tombo ? Math.min(1, w.st * 7) * clamp((w.stunFor - w.st) * 5, 0, 1) : 0;
    if (w.state === 'trava') { w.vx = w.vy = 0; return; } if (w.state === 'final') return this.finalizar(w, dt); if (w.state === 'pulo') return this.pular(w);
    const o = this.escolhe(w), C = ONDAS.combo, quick = (w.fury > 0 ? 1.35 : 1) * (w.rapidez ?? 1), reach = RULES.reach + (o ? o.radius * 0.35 : 0); w.target = o;
    if (w.state === 'especial' || (o && !o.fraco && !o.preso && !this.trava && this.t > (this.calma ?? 0) && !this.alive().some((e) => e.state === 'final'))) if (especial(this, w, dt, o && !o.fraco ? [o] : [])) { this.paint(w.x, w.y, 62, w.team); return; }
    const d = o ? gap(w, o) - o.radius * 0.6 : 1e9, a = o ? Math.atan2(o.y - w.y, o.x - w.x) : 0; let ax = 0, ay = 0, sp = RULES.speed * 1.15 * quick;
    if (o && !['swing', 'recover', 'esquiva', 'stun'].includes(w.state)) { w.aim = a; if (Math.abs(Math.cos(a)) > 0.12) w.face = Math.cos(a) > 0 ? 1 : -1; }
    const ir = (px, py, folga = 18) => { const dx = px - w.x, dy = py - w.y, k = Math.hypot(dx, dy) || 1; if (k > folga) { ax += dx / k; ay += dy / k; } }, [cx, cy] = this.casa(w.team);
    switch (w.state) {
      case 'run':
        if (!o) { ir(w.x < cx ? cx - 170 : cx + 170, cy, 30); const e = this.dele(w.team); w.face = (e ? e.x > w.x : w.x < cx) ? 1 : -1; w.aim = w.face > 0 ? 0 : Math.PI; sp *= 0.7; break; }
        if (o.preso) { if (d < 190) { ax = -Math.cos(a); ay = -Math.sin(a); sp *= 0.5; } break; } // o outro já está acabando com ele
        if (o.fraco) { if (d < 330 && !this.trava && !(this.restam === 1 && (this.recado || this.contados !== this.abatidos)) && !this.alive().some((e) => e.state === 'final' || e.state === 'especial')) this.executar(w, o); else if (d > 200) ir(o.x, o.y); sp *= 1.5; break; }
        if (d < reach * 0.84 && w.cd <= 0) { w.passo = 0; w.charged = false; this.setState(w, 'windup'); break; }
        if (w.cd <= 0 && w.puloCd <= 0 && d > ONDAS.pulo.de && d < ONDAS.pulo.ate && o.state !== 'salto' && !(o.z > 40)) { w.puloCd = this.rand(...ONDAS.pulo.cada); this.salte(w, o); break; }
        if (w.cd > 0 && d < 250) { const p = clamp((d - 165) / 60, -1, 1), g = w.strafe; ax = Math.cos(a) * p - Math.sin(a) * g; ay = Math.sin(a) * p + Math.cos(a) * g; sp *= 0.7; } else ir(o.x, o.y); // mede o bicho, rodeando
        ax += clamp((cx - w.x) / 420, -0.6, 0.6); if (!o.disputado) ay += clamp((cy - w.y) / 260, -0.7, 0.7); break; // cada duelo fica na sua faixa
      case 'windup': if (w.st > (w.contra ? 0.07 : C.prepara[w.passo]) / quick) { this.setState(w, 'swing'); w.didHit = false; const f = w.passo === 2 ? 560 : 340; w.vx += Math.cos(w.aim) * f; w.vy += Math.sin(w.aim) * f; this.emit('swing', { x: w.x, y: w.y, team: w.team, big: w.passo === 2 }); } break;
      case 'swing': if (!w.didHit && w.st > 0.06) { w.didHit = true; this.golpe(w, reach); } if (w.state === 'swing' && w.st > RULES.swing * 0.85) { this.setState(w, 'recover'); w.recoverFor = C.volta[w.passo] / quick; } break;
      case 'recover':
        if (w.st <= w.recoverFor) break; w.contra = false; if (w.passo < 2 && o && !o.fraco && d < reach + 90) { w.passo++; w.charged = w.passo === 2; this.setState(w, 'windup'); break; } // emenda o combo
        this.setState(w, 'run'); w.passo = 0; w.cd = this.rand(...C.pausa) / quick; if (this.r() < 0.5) w.strafe *= -1; break;
      case 'block': if (w.st > 0.3) { w.apara = false; this.setState(w, 'run'); } break;
      case 'esquiva': if (w.st > 0.22) { w.vx *= 0.2; w.vy *= 0.2; w.cd = 0; if (o && !o.fraco && d < reach + 110) { w.aim = a; w.face = Math.cos(a) > 0 ? 1 : -1; w.passo = 1; w.contra = true; w.charged = true; this.setState(w, 'windup'); } else this.setState(w, 'run'); } break;
      case 'stun': if (w.st > w.stunFor) { if (w.tombo) { w.puloCd = 0; w.cd = 0; } w.tombo = false; this.setState(w, 'run'); } break; // levanta querendo o troco
    }
    if (w.state === 'run' || w.state === 'block') { const m = Math.hypot(ax, ay), k = Math.min(1, 10 * dt); if (m > 1) { ax /= m; ay /= m; } w.vx += (ax * sp - w.vx) * k; w.vy += (ay * sp - w.vy) * k; } else if (w.state !== 'esquiva') { const f = Math.exp(-5.5 * dt); w.vx *= f; w.vy *= f; }
    this.move(w, dt); this.paint(w.x, w.y, 62, w.team);
  }
  golpe(w, reach) {
    this.paint(w.x, w.y, reach + 20, w.team, (cx, cy) => angDiff(Math.atan2(cy, cx), w.aim) < 1); const C = ONDAS.combo, forte = w.passo === 2 || w.contra;
    for (const d of this.demons) {
      if (d !== w.target && !d.disputado) continue; const a = Math.atan2(d.y - w.y, d.x - w.x); if (d.hp <= 0 || d.surge > 0 || d.fraco || d.preso || d.z > 90 || gap(w, d) > reach + 30 + d.radius * 0.7 || angDiff(a, w.aim) > 1.2) continue;
      const crit = forte || this.r() < 0.1, parede = (ARENA.x + ARENA.w / 2 - d.x) * Math.cos(a) < -230 ? 0.35 : 1, f = (C.empurra[w.passo] / d.s) * parede; // perto da parede, empurra menos: o duelo não gruda no canto
      d.vx += Math.cos(a) * f; d.vy += Math.sin(a) * f; w.combo++; acumula(this, w, 'bate'); if (w.combo % 5 === 0) this.emit('combo', { x: w.x, y: w.y, team: w.team, n: w.combo });
      if (forte) d.tonto = Math.max(d.tonto, TIPOS[d.tipo].pesado ? 0.2 : 0.38); else if (!['windup', 'agacha', 'claw'].includes(d.state) && !TIPOS[d.tipo].pesado) { d.state = 'stun'; d.st = 0.1; } // golpe leve não interrompe garra armada
      this.ferir(w, d, this.rand(...CAOS.dano) * C.forca[w.passo] * (w.contra ? ONDAS.contra : 1) * (w.fury > 0 ? 1.2 : 1), a, crit); if (crit) this.freeze = Math.max(this.freeze, 3);
    }
  }
  salte(w, o) { this.setState(w, 'pulo'); w.p0 = { x: w.x, y: w.y }; w.dur = ONDAS.pulo.dur; w.vx = w.vy = 0; this.emit('salta', { x: w.x, y: w.y, team: w.team }); }
  pular(w) { // salto com a arma erguida, e a pancada na chegada
    const P = ONDAS.pulo, k = Math.min(1, w.st / w.dur), o = w.target, lado = Math.sign(w.p0.x - (o?.x ?? w.x)) || 1; if (o && k < 0.8) w.alvo = { x: o.x + lado * (70 + o.radius * 0.5), y: o.y + 6 }; w.alvo ??= { ...w.p0 };
    w.x = lerp(w.p0.x, w.alvo.x, k); w.y = lerp(w.p0.y, w.alvo.y, k); w.voa = 4 * P.alto * k * (1 - k); this.move(w, 0); if (k < 1) return;
    w.voa = 0; w.alvo = null; this.setState(w, 'recover'); w.recoverFor = 0.16; w.passo = 0; this.emit('esmaga', { x: w.x - lado * 60, y: w.y, team: w.team }); this.paint(w.x, w.y, P.raio, w.team);
    for (const d of this.demons) if (d.hp > 0 && !(d.surge > 0) && !d.fraco && !d.preso && gap(w, d) < P.raio + d.radius) { const a = Math.atan2(d.y - w.y, d.x - w.x); d.vx += (Math.cos(a) * 520) / d.s; d.vy += (Math.sin(a) * 520) / d.s; d.tonto = Math.max(d.tonto, 0.4); w.combo++; acumula(this, w, 'bate'); this.ferir(w, d, this.rand(...CAOS.dano) * P.dano, a, true); this.freeze = Math.max(this.freeze, 4); }
  }

  // ---- o golpe final ----
  ferir(w, d, dano, a, crit = false) { // o último golpe nunca é qualquer um: sem vida, o demônio cambaleia e espera o golpe final
    if (d.hp <= 0 || d.surge > 0 || d.fraco) return; d.odeia = w.team; if (!d.raiva && d.hp - dano < d.max * ONDAS.raiva && d.hp > dano) { d.raiva = true; d.estreia = true; this.emit('enfurece', { x: d.x, y: d.y, s: d.s }); }
    this.emit('dano', { x: d.x, y: d.y - 120 * d.s, team: w.team, n: Math.round(dano), crit }); if (d.hp > dano) return super.ferir(w, d, dano, a, crit);
    d.hp = 1; d.hurt = 1; d.fraco = true; d.z = 0; this.emit('dhit', { x: d.x, y: d.y - 45 * d.s, team: w.team, a, crit: true }); this.emit('fraco', { x: d.x, y: d.y, s: d.s, team: w.team });
  }
  executar(w, d) {
    d.preso = true; const tipo = FINAIS[w.team], lado = Math.sign(d.x - w.x) || 1; this.setState(w, 'final'); w.vx = w.vy = 0; w.apara = w.contra = false; w.face = lado; w.aim = lado > 0 ? 0 : Math.PI; w.fin = { tipo, d, lado, x: w.x, y: w.y, n: 0 }; this.slow = Math.max(this.slow, 26);
    this.emit('final', { x: d.x, y: d.y, s: d.s, team: w.team, tipo });
  }
  finalizar(w) {
    const F = w.fin, d = F.d, t = w.st, longe = 125 + d.radius, passa = (de, ate, k) => { w.x = lerp(de, ate, k); w.y = lerp(F.y, d.y + 4, Math.min(1, k * 1.5)); this.move(w, 0); }, risca = (n, de, ate) => { if (F.n >= n) return; F.n = n; this.emit('risco', { x: de, y: w.y, x1: ate, y1: d.y, team: w.team }); }, L = F.lado, A = d.x - L * longe, B = d.x + L * longe;
    if (F.tipo === 'salto') { const T = 0.5, k = Math.min(1, t / T), q = k * k * (3 - 2 * k); w.x = lerp(F.x, d.x - L * (62 + d.radius * 0.5), q); w.y = lerp(F.y, d.y + 8, q); w.voa = 4 * 250 * k * (1 - k); this.move(w, 0); if (k < 1) return; w.voa = 0; this.emit('esmaga', { x: d.x, y: d.y, team: w.team, forte: true }); return this.matar(w, d, L); }
    if (t < 0.16) { passa(F.x, A, t / 0.16); return; } if (t < 0.24) { risca(1, A, B); passa(A, B, (t - 0.16) / 0.08); return; }
    if (F.tipo === 'corte') { passa(A, B, 1); if (t > 0.42) this.matar(w, d, L); return; } // passa por ele, para de costas, e só então o bicho cai
    if (t < 0.32) { passa(A, B, 1); w.face = -L; w.aim = L > 0 ? Math.PI : 0; return; } if (t < 0.4) { risca(2, B, A); passa(B, A, (t - 0.32) / 0.08); return; } passa(B, A, 1); if (t > 0.5) this.matar(w, d, -L);
  }
  matar(w, d, lado) {
    d.preso = d.fraco = false; super.ferir(w, d, d.max * 2, lado > 0 ? 0 : Math.PI, true); this.freeze = Math.max(this.freeze, 8); this.setState(w, 'recover'); w.recoverFor = 0.35; w.passo = 2; w.cd = 0.1; w.fin = null; this.calma = this.t + 0.9; w.puloCd = Math.min(w.puloCd, 1);
    if (++w.seguidos >= ONDAS.furia) { w.seguidos = 0; w.fury = RULES.furyTime; this.emit('furia', { x: w.x, y: w.y, team: w.team }); }
  }

  // ---- o demônio ----
  teto(d) { return ARENA.y + 225 * d.s + 45; } // o nome e a vida dele cabem sempre na tela
  move(e, dt) { super.move(e, dt); const m = e.kind === 'demon' ? 95 * e.s : 110; e.x = clamp(e.x, ARENA.x + m, ARENA.x + ARENA.w - m); if (e.kind === 'warrior') e.y = Math.max(e.y, ARENA.y + 285); }
  presa(d) { const o = this.warriors[d.dono]; return d.disputado && d.odeia !== undefined ? this.warriors[d.odeia] : o; } // disputado, vai em quem bateu por último
  demonio(d, dt) {
    if (d.hp <= 0) return; if (this.trava) { if (this.trava.d === d) { d.vx = d.vy = 0; return; } dt *= 0.35; } if (d.surge > 0) return super.demonio(d, dt);
    d.target = this.presa(d); d.retarget = 9; const w = d.target;
    if (d.preso || d.fraco || (d.tonto > 0 && d.state !== 'salto')) { d.tonto -= dt; d.hurt = Math.max(0, d.hurt - dt * 6); d.z = 0; d.state = 'stun'; d.st = 0.05 + 0.03 * Math.sin(this.t * 9); d.plano = null; d.dobra = false; const f = Math.exp(-6 * dt); d.vx *= d.preso ? 0 : f; d.vy *= d.preso ? 0 : f; this.move(d, dt); if (!d.preso && !d.fraco && d.tonto <= 0) { d.state = 'walk'; d.st = 0; d.cd = this.rand(0, 0.25); } return; }
    if (w.state === 'stun' && w.tombo) d.cd = Math.max(d.cd, 0.25); const antes = d.state; super.demonio(d, dt); if (d.state !== 'salto') d.vx += clamp((this.casa(d.dono)[0] - d.x) / 300, -1, 1) * 700 * dt; if (d.state === 'walk' && !d.disputado) d.vy += clamp((this.casa(d.dono)[1] - d.y) / 260, -1, 1) * 420 * dt;
    d.cd -= dt * (d.raiva ? 0.9 : 0.5); d.bote -= dt * 0.4; // sozinho com a presa, ataca muito mais
    if (d.state !== antes && (d.state === 'windup' || d.state === 'agacha')) d.plano = this.planejar(w, d);
    if (!d.plano) return; const falta = d.state === 'windup' ? TIPOS[d.tipo].windup * (d.raiva ? 0.75 : 1) - d.st : d.state === 'salto' && d.voo.ataca ? d.voo.dur * 0.62 - d.st : 9; if (falta < 0.09) { const p = d.plano; d.plano = null; this.reagir(w, d, p); }
  }
  planejar(w, d) {
    const R = ONDAS.reacao, q = this.r(), mais = (w.rapidez ?? 1) > 1.1 ? 0.05 : 0; if (d.state === 'windup' && d.tipo !== 'espectro' && !d.travou && !d.disputado && !this.trava && this.r() < R.trava) return 'trava';
    return q < R.esquiva + mais ? 'esquiva' : q < R.esquiva + R.apara + mais ? 'apara' : q < R.esquiva + R.apara + R.bloqueia + mais ? 'bloqueia' : null;
  }
  reagir(w, d, plano) {
    if (!LIVRES.includes(w.state) || gap(w, d) > 330 || this.over !== null) return; const a = Math.atan2(d.y - w.y, d.x - w.x);
    if (plano === 'trava') { if (!this.trava && !this.alive().some((e) => ['final', 'especial'].includes(e.state))) this.travar(w, d); return; }
    w.aim = a; w.face = Math.cos(a) > 0 ? 1 : -1; if (plano !== 'esquiva') { w.apara = plano === 'apara'; this.setState(w, 'block'); return; }
    const [, cy] = this.casa(w.team), lado = (w.y > cy ? -1 : 1) * (Math.cos(a) > 0 ? 1 : -1), g = a + lado * 0.95; this.setState(w, 'esquiva'); w.vx = Math.cos(g) * 1150; w.vy = Math.sin(g) * 1150; this.slow = Math.max(this.slow, 12); acumula(this, w, 'defende'); this.emit('esquiva', { x: w.x, y: w.y, team: w.team }); // passa por baixo da garra e sai do outro lado
  }
  garra(d, w) {
    if (INTOCAVEL.includes(w.state) || d.preso || d.fraco || d.surge > 0) return; const a = d.aim, mx = (d.x + w.x) / 2, my = (d.y + w.y) / 2 - 55;
    if (w.state !== 'block') return this.levar(w, d, a); acumula(this, w, 'defende');
    if (w.apara) { w.apara = false; w.contra = true; w.cd = 0; w.passo = 1; w.charged = true; this.setState(w, 'windup'); d.tonto = ONDAS.tonto; d.vx -= Math.cos(a) * 420; d.vy -= Math.sin(a) * 420; this.freeze = Math.max(this.freeze, 5); this.slow = Math.max(this.slow, 12); this.emit('contra', { x: mx, y: my, team: w.team }); return; }
    w.vx += Math.cos(a) * 520; w.vy += Math.sin(a) * 520; this.emit('block', { x: mx, y: my, team: w.team });
  }
  levar(w, d, a) {
    const Q = ONDAS.tombo; w.hurt = 1; if (this.t < w.firme) { this.emit('claw', { x: w.x, y: w.y - 55, tx: w.x, ty: w.y, a, victim: w.team, dmg: 0 }); return; }
    const forte = d.tipo !== 'espectro' && this.r() < Q.chance, f = forte ? 1150 : 380; w.combo = 0; w.contra = w.apara = false; w.tombo = forte; if (forte) w.seguidos = 0; w.vx += Math.cos(a) * f; w.vy += Math.sin(a) * f; this.setState(w, 'stun'); w.stunFor = forte ? Q.dura : Q.passo; w.firme = this.t + w.stunFor + Q.folga; this.freeze = Math.max(this.freeze, forte ? 5 : 2);
    acumula(this, w, 'apanha'); this.emit('claw', { x: w.x, y: w.y - 55, tx: w.x, ty: w.y, a, victim: w.team, dmg: 0, tonto: forte, forte });
  }

  // ---- medindo forças ----
  travar(w, d) {
    const T = ONDAS.trava, E = { team: INFERNO, porte: 1.2, cor: { c: '#a79cc4' } }, esq = w.x < d.x, x = clamp((w.x + d.x) / 2, ARENA.x + 230, ARENA.x + ARENA.w - 230), y = (w.y + d.y) / 2, m = 58 + 22 * d.s; d.travou = true; d.state = 'windup'; d.st = 0.1; d.z = 0; d.plano = null; this.setState(w, 'trava'); w.contra = w.apara = false; w.face = esq ? 1 : -1; w.aim = esq ? 0 : Math.PI; d.aim = esq ? Math.PI : 0;
    this.trava = { w, d, a: esq ? w : E, b: esq ? E : w, m: esq ? -m : m, x, y, t: 0, f: 0, ganha: this.r() < T.ganha, s: [this.r() * 6, this.rand(3, 4.5)] }; this.emit('trava', { x, y, team: w.team, dura: T.dura });
  }
  forcar(dt) { // quem vai perder quase ganha antes da virada
    const Q = this.trava, T = ONDAS.trava, u = Math.min(1, (Q.t += dt) / T.dura), { w, d } = Q, s = (Q.ganha ? 1 : -1) * (Q.a === w ? 1 : -1); Q.f = clamp(Math.sin(Q.s[0] + Q.t * Q.s[1]) * 0.16 * Math.min(1, u * 5) - s * 0.62 * Math.sin(clamp((u - 0.25) / 0.6, 0, 1) * Math.PI) + s * Math.max(0, (u - 0.8) / 0.2) ** 2, -1, 1);
    w.x = Q.x + Q.m + Q.f * 40; d.x = Q.x - Q.m + Q.f * 40; w.y = d.y = Q.y; if (u < 1) return; this.trava = null; const a = Math.atan2(0, d.x - w.x); this.freeze = 6; this.slow = Math.max(this.slow, 14); d.state = 'walk'; d.st = 0;
    if (Q.ganha) { d.tonto = T.tonto; d.vx = Math.cos(a) * 950; w.cd = 0; w.contra = true; this.setState(w, 'run'); acumula(this, w, 'defende'); this.emit('travafim', { x: Q.x, y: Q.y, team: w.team }); this.ferir(w, d, T.dano, a, true); return; }
    w.firme = 0; this.emit('travafim', { x: Q.x, y: Q.y, team: INFERNO }); w.combo = w.seguidos = 0; w.tombo = true; w.vx = -Math.cos(a) * 1300; this.setState(w, 'stun'); w.stunFor = ONDAS.tombo.dura; w.firme = this.t + w.stunFor + ONDAS.tombo.folga; w.hurt = 1; d.cd = 0.4;
  }
}
