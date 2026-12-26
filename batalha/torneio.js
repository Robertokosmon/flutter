// Modo "Torneio": seis duelos, cada guerreiro contra cada um dos outros. Ganha a vaga quem vencer mais; no empate, quem
// terminou os duelos com mais vida. O primeiro da tabela enfrenta o Cavaleiro Negro, maior, mais forte e com muito mais vida.
import { Sim, RULES, ARENA, W, FPS, CELL, COLS, ROWS } from './sim.js';
export const NEGRO = 4; // número do Cavaleiro Negro entre os guerreiros
const CHAO = 5; // a cor dele no chão
export const TORNEIO = {
  entra: 1.1, vence: 1.2, tabela: 3.3, chega: 2.3, queda: 0.55, // segundos de cada parte entre as lutas
  forca: 3.3, ritmo: 1.3, arrasta: 3.5, blockChance: 0.3, retreatChance: 0.12, // nos duelos os golpes doem mais e ninguém enrola, para cada um durar uns 6 segundos
  fileira: 36, cerca: 178, // altura, a partir do muro de baixo: onde os outros assistem e onde fica a cerca
};
export const VILAO = { vida: 2500, porte: 1.42, massa: 3, ritmo: 0.82, alcance: 205, forca: 0.84, apanha: 2.9, arrasta: 14 }; // apanha: quanto o golpe do campeão pesa mais nele
const RODADAS = [[[0, 1], [2, 3]], [[0, 2], [1, 3]], [[0, 3], [1, 2]]];

export class SimTorneio extends Sim {
  constructor(seed) {
    super(seed); this.modo = 'torneio'; const mistura = (L) => { for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(this.r() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L; };
    const P = mistura([0, 1, 2, 3]); this.jogos = mistura(RODADAS.map((R) => mistura(R.map((j) => mistura(j.map((k) => P[k])))))).flat();
    this.tabela = [0, 1, 2, 3].map((team) => ({ team, v: 0, vida: 0, jogou: 0 })); this.vagas = mistura([0, 1, 2, 3]); // vagas: o lugar de cada um na fileira
    this.n = -1; this.etapa = 'abre'; this.etapaT = 0; this.confronto = []; this.negro = { ...this.warriors[0], team: NEGRO, alive: false, fora: true, x: W / 2, y: ARENA.y + ARENA.h * 0.4, hp: VILAO.vida, max: VILAO.vida, radius: 62, target: null, poder: 0, porte: VILAO.porte, massa: VILAO.massa, ritmo: VILAO.ritmo };
    this.warriors.push(this.negro); this.flag = this.item = null; for (const w of this.warriors) { w.target = null; w.max ??= RULES.hp; }
  }
  get cerca() { return ARENA.y + ARENA.h - TORNEIO.cerca; }
  get final() { return this.n >= 6; } // já é a luta contra o Cavaleiro Negro
  alive() { return this.confronto?.length ? this.warriors.filter((w) => w.alive && w.state !== 'caido' && this.confronto.includes(w.team)) : this.warriors.filter((w) => w.alive); }
  classificacao() { return [...this.tabela].sort((a, b) => b.v - a.v || b.vida - a.vida); }
  cor(t) { return t === NEGRO ? CHAO : t; }
  paint(x, y, rad, team, test) { super.paint(x, y, rad, team === NEGRO ? CHAO : team, test); }
  onda(o, w) { this.waves.push({ x: o.x, y: o.y, r: 0, from: this.cor(o.team), to: w.team }); }

  // ---- regras de cada luta ----
  alcance(w) { return w.porte ? VILAO.alcance : super.alcance(w); }
  aguenta(o, crit) { return !!o.porte && !crit; } // ele só balança com golpe crítico ou especial
  folga(a, b) { return a.porte || b.porte ? 138 : 112; }
  demora() { return Math.max(0, this.etapaT - (this.final ? VILAO.arrasta : TORNEIO.arrasta)) * 2; }
  chance(q) { return this.final ? super.chance(q) * 0.7 : TORNEIO[q]; }
  dano(w, o, d) { return d * (!this.final ? TORNEIO.forca : w.porte ? VILAO.forca : VILAO.apanha); }
  move(e, dt) { super.move(e, dt); if (e.livre) return; const f = this.cerca - 26, t = ARENA.y + (e.porte ? 285 : e.kind === 'warrior' ? 105 : 60); if (e.y > f) { e.y = f; e.vy = Math.min(0, e.vy); } else if (e.y < t) e.y = t; } // quem luta não passa da cerca
  retreat(w) { super.retreat(w); w.ry = Math.min(w.ry, this.cerca - 60); }
  spawnPoint(c) { const p = super.spawnPoint(c); p.y = Math.min(p.y, this.cerca - 50); return p; }
  knock(s, a, t, f) { if (!s.livre) super.knock(s, a, t, f); } // os escudeiros da fileira estão a salvo

  step() {
    this.events = []; this.frame++; if (this.parados()) return; if (this.over !== null && ++this.overFrames === 75 && this.over === NEGRO) this.emit('fala', { x: this.negro.x, y: this.negro.y, team: NEGRO, s: 'Quem é o próximo?', fim: true, dura: 2.2 }); if (this.freeze > 0) { this.freeze--; return; }
    let ts = 1; if (this.slow > 0) { this.slow--; ts = 0.3; } const dt = ts / FPS; this.t += dt; this.etapaT += dt;
    if (this.etapa === 'abre') this.chamar(); const E = this.etapa, L = this.alive();
    if (E === 'luta') {
      if (this.r() < 0.5) L.reverse(); for (const w of L) if (w.alive && w.state !== 'caido') this.warrior(w, dt); this.separate();
      if (this.final) { this.squire(this.squires[this.campeao], dt); this.spawns(dt); this.raiva(); }
    } else for (const w of L) { w.st += dt; w.hurt = Math.max(0, w.hurt - dt * 5); }
    if (E === 'entra') { this.entrando(dt); if (this.etapaT > TORNEIO.entra) this.comecar(); }
    else if (E === 'vence') { const v = this.warriors[this.venceu]; v.vx *= 0.9; v.vy *= 0.9; this.move(v, dt); if (this.etapaT > TORNEIO.vence) this.chamar(); }
    else if (E === 'tabela') { if (this.etapaT > TORNEIO.tabela) this.vilao(); }
    else if (E === 'chega') { this.entrando(dt); if (!this.caiu && this.etapaT > TORNEIO.queda) { this.caiu = true; this.negro.fora = false; this.negro.alive = true; this.emit('negrocai', { x: this.negro.x, y: this.negro.y, team: NEGRO }); this.paint(this.negro.x, this.negro.y, 330, NEGRO); this.slow = 14; } if (this.caiu && !this.falou && this.etapaT > TORNEIO.queda + 0.55) { this.falou = true; this.emit('fala', { x: this.negro.x, y: this.negro.y, team: NEGRO, s: ['Ajoelhe-se!', 'Você é o melhor?', 'Só sobrou isso?', 'Mais um para cair!'][Math.floor(this.r() * 4)] }); } if (this.etapaT > TORNEIO.chega) this.comecar(); }
    for (const w of this.warriors) if (w.alive && w.team !== NEGRO && !this.confronto.includes(w.team)) this.assistir(w, dt);
    for (const s of this.squires) if (!(this.final && s.team === this.campeao && E === 'luta')) this.acompanhar(s, dt);
    for (const w of this.warriors) if (w.state === 'caido') { w.st += dt; w.hurt = Math.max(0, w.hurt - dt * 5); } for (const w of this.warriors) w.deita = (w.deita ?? 0) + ((w.state === 'caido' ? 1 : 0) - (w.deita ?? 0)) * 0.2; // cai e levanta aos poucos
    this.marolas(dt);
  }

  // ---- entre uma luta e outra ----
  mudar(e) { this.etapa = e; this.etapaT = 0; }
  chamar() { // próximo duelo; depois do sexto, a tabela
    if (++this.n === 6) { this.campeao = this.classificacao()[0].team; this.confronto = []; this.mudar('tabela'); this.emit('classifica', { team: this.campeao }); return; }
    this.confronto = [...this.jogos[this.n]]; const giro = this.rand(-0.62, 0.62), cx = W / 2, cy = ARENA.y + ARENA.h * 0.48;
    this.confronto.forEach((t, i) => { const d = i ? 1 : -1; this.preparar(this.warriors[t], cx + d * 330 * Math.cos(giro), cy + d * 330 * Math.sin(giro), -d); });
    this.dividir(); this.mudar('entra'); this.emit('confronto', { n: this.n + 1, a: this.confronto[0], b: this.confronto[1] });
  }
  preparar(w, x, y, face) { Object.assign(w, { ritmo: w.porte ? VILAO.ritmo : this.final ? 1.12 : TORNEIO.ritmo, ix: x, iy: y, hp: w.max, hurt: 0, big: 0, fury: 0, shield: 0, cd: 0, chargeCd: 0.1 + this.r() * 0.35, blockDelay: 0, retarget: 0, target: null, olha: face }); this.setState(w, 'run'); }
  dividir() { // o chão começa meio a meio
    const [a, b] = this.confronto.map((t) => this.warriors[t]); for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const x = ARENA.x + (c + 0.5) * CELL, y = ARENA.y + (r + 0.5) * CELL; this.cells[r * COLS + c] = this.cor(Math.hypot(a.ix - x, a.iy - y) < Math.hypot(b.ix - x, b.iy - y) ? a.team : b.team); } this.waves = [];
  }
  vilao() { // ele cai do céu do outro lado
    const c = this.warriors[this.campeao], n = this.negro, d = this.r() < 0.5 ? 1 : -1; this.confronto = [this.campeao, NEGRO]; this.preparar(c, W / 2 - d * 270, ARENA.y + ARENA.h * 0.7, d); this.preparar(n, W / 2 + d * 170, ARENA.y + ARENA.h * 0.52, -d); n.x = n.ix; n.y = n.iy; n.face = -d; n.aim = d > 0 ? Math.PI : 0;
    for (let i = 0; i < this.cells.length; i++) this.cells[i] = c.team; this.waves = []; this.mudar('chega'); this.emit('negro', { x: n.x, y: n.y, team: NEGRO });
  }
  comecar() { const [a, b] = this.confronto.map((t) => this.warriors[t]); for (const [w, o] of [[a, b], [b, a]]) { w.livre = false; w.target = o; w.retarget = 99; w.vx = w.vy = 0; } if (this.final) { this.flagT = 3; this.itemT = 1.6; this.squires[this.campeao].livre = false; } this.mudar('luta'); this.emit('lutem', { x: W / 2, y: (a.y + b.y) / 2, final: this.final }); }
  andar(e, x, y, v, dt) { const dx = x - e.x, dy = y - e.y, d = Math.hypot(dx, dy); if (d < 3) { e.vx = e.vy = 0; return true; } const p = Math.min(d, v * dt); e.livre = true; e.vx = dx / d * v; e.vy = dy / d * v; e.x += dx / d * p; e.y += dy / d * p; e.walk += p * 0.034; if (Math.abs(dx) > 12) e.face = dx > 0 ? 1 : -1; return false; }
  virar(w, face) { w.face = face; w.aim = face > 0 ? 0 : Math.PI; }
  entrando(dt) { for (const t of this.confronto) { const w = this.warriors[t]; if (w.porte) continue; if (this.andar(w, w.ix, w.iy, 1080, dt)) this.virar(w, w.olha); else w.aim = w.face > 0 ? 0 : Math.PI; } }
  vaga(t) { return [ARENA.x + ARENA.w * (0.135 + 0.243 * this.vagas.indexOf(t)), ARENA.y + ARENA.h - TORNEIO.fileira]; }
  assistir(w, dt) { // na fileira, atrás da cerca, virado para a luta e pulando nos melhores golpes
    w.livre = true; w.hurt = 0; w.st += dt; const [x, y] = this.vaga(w.team), L = this.alive(); if (w.state !== 'win') w.state = 'run'; if (this.andar(w, x, y, 760, dt)) this.virar(w, (L[0] ? L.reduce((a, o) => a + o.x, 0) / L.length : W / 2) > x ? 1 : -1); else w.aim = w.face > 0 ? 0 : Math.PI;
    if (this.events.some((e) => (e.type === 'hit' && e.crit) || e.type === 'derruba' || e.type === 'solta')) w.torce = 0.75; w.torce = Math.max(0, (w.torce ?? 0) - dt); w.state = w.torce > 0 && !w.vx ? 'win' : 'run';
  }
  acompanhar(s, dt) { // o escudeiro fica na fileira; na final, o do campeão entra com ele
    const [x, y] = this.vaga(s.team), entra = this.final && s.team === this.campeao && this.etapa !== 'tabela', w = this.warriors[s.team]; if (this.over !== null && entra && w.alive) { this.squire(s, dt); return; } if (this.over !== null && entra) return; s.livre = true; if (this.andar(s, entra ? w.ix - w.olha * 95 : x + 74, entra ? w.iy + 45 : y + 4, 700, dt)) s.face = s.x < W / 2 ? 1 : -1;
  }
  raiva() { const n = this.negro; if (!this.furioso && n.alive && n.hp < n.max * 0.5) { this.furioso = true; n.fury = 5; this.emit('furia', { x: n.x, y: n.y, team: NEGRO }); this.emit('roar', { x: n.x, y: n.y - 120 }); } } // na metade da vida, ele perde a paciência

  kill(o, w) {
    o.hp = 0; this.freeze = 10; this.onda(o, w);
    if (!this.final) { // ninguém morre nos duelos: quem perde cai, levanta e volta para a fileira
      this.setState(o, 'caido'); this.setState(w, 'win'); this.slow = 30; this.venceu = w.team; const A = this.tabela[w.team], B = this.tabela[o.team]; A.v++; A.jogou++; B.jogou++; A.vida += Math.max(1, Math.round((w.hp * 100) / w.max));
      this.emit('derruba', { x: o.x, y: o.y, team: o.team, by: w.team, v: A.v }); this.mudar('vence'); return;
    }
    o.alive = false; o.state = 'dead'; const s = this.squires[this.campeao]; this.drop(s); this.flag = this.item = null; if (o.team === this.campeao) s.livre = true;
    this.slow = 80; this.over = w.team; this.resumo = w.porte ? 'Ninguém leva o ouro!' : 'O Cavaleiro Negro caiu!'; this.emit('death', { x: o.x, y: o.y, team: o.team, by: w.team }); this.emit('win', { x: w.x, y: w.y, team: w.team });
  }
}
