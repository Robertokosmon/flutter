// Modo "Torneio": seis duelos, cada guerreiro contra cada um dos outros. Ganha a vaga quem vencer mais; no empate, quem
// terminou os duelos com mais vida. O primeiro da tabela enfrenta o Cavaleiro Negro, maior, mais forte e com muito mais vida.
import { Sim, RULES, ARENA, W, FPS, CELL, COLS, ROWS } from './sim.js';
export const NEGRO = 4; // número do Cavaleiro Negro entre os guerreiros
const CHAO = 5; // a cor dele no chão
export const TORNEIO = {
  duelo: [35, 55], // segundos: o sorteio só aceita torneios em que os seis duelos cabem aqui
  ameaca: 2.3, entra: 1.1, vence: 1.5, tabela: 3.5, chega: 2.3, queda: 0.55, // segundos de cada parte entre as lutas
  forca: 0.85, ritmo: 1.25, blockChance: 0.36, retreatChance: 0.2,
  folego: 53, decide: 41, aperta: 0.35, // quem perde vida antes da hora aguenta mais, para a luta ser disputada até uns 40 segundos; depois de 'decide', cada segundo dói mais
  bandeira: 4, item: 2.2, // segundos até a primeira bandeira e o primeiro item de cada luta
  salva: 0.6, longe: 340, // chance de o escudeiro se jogar na frente do golpe fatal (uma vez por luta) e a distância que ele alcança
  sangue: 0.27, // com essa parte da vida, "sangue nos olhos": bate mais rápido e o poder enche
  trava: { chance: 0.6, dura: 1.9, espera: 7, cada: 14, dano: 130 }, // medindo forças: até duas vezes por duelo, três na final
  fileira: 36, cerca: 178, // altura, a partir do muro de baixo: onde os outros assistem e onde fica a cerca
};
export const VILAO = { vida: 3300, porte: 1.42, massa: 3, ritmo: 0.82, alcance: 205, doOutro: 200, forca: 1.35, apanha: 1.3, teto: 290, balanca: 4, folego: 52, decide: 44, tomba: 1.7 }; // doOutro: alcance do campeão contra ele (o corpo grande deixa os dois mais longe); teto: nenhum golpe tira mais que isso; balanca: a cada tantos golpes ele cambaleia
const RODADAS = [[[0, 1], [2, 3]], [[0, 2], [1, 3]], [[0, 3], [1, 2]]];

export class SimTorneio extends Sim {
  constructor(seed) {
    super(seed); this.modo = 'torneio'; const mistura = (L) => { for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(this.r() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L; };
    const P = mistura([0, 1, 2, 3]); this.jogos = mistura(RODADAS.map((R) => mistura(R.map((j) => mistura(j.map((k) => P[k])))))).flat();
    this.tabela = [0, 1, 2, 3].map((team) => ({ team, v: 0, vida: 0, jogou: 0 })); this.vagas = mistura([0, 1, 2, 3]); // vagas: o lugar de cada um na fileira
    this.n = -1; this.etapa = 'abre'; this.etapaT = 0; this.trava = null; this.travas = 0; this.ajuda = false; this.confronto = []; this.negro = { ...this.warriors[0], team: NEGRO, alive: false, fora: true, x: W / 2, y: ARENA.y + ARENA.h * 0.4, hp: VILAO.vida, max: VILAO.vida, radius: 62, target: null, poder: 0, porte: VILAO.porte, massa: VILAO.massa, ritmo: VILAO.ritmo };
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
  aliado(a, b) { return a.team === b.team || (this.final && a.team !== NEGRO && b.team !== NEGRO); } // contra o Cavaleiro Negro, as quatro cores estão juntas
  senhor(s) { return this.final ? this.warriors[this.campeao] : this.warriors[s.team]; }
  joga(s) { return this.final ? s.team === this.campeao || this.ajuda : this.confronto.includes(s.team); } // este escudeiro está na luta
  alcance(w) { return w.porte ? VILAO.alcance : this.final ? Math.max(VILAO.doOutro, super.alcance(w)) : super.alcance(w); }
  aguenta(o, crit) { if (!o.porte) return false; o.levou = (o.levou ?? 0) + 1; return !crit && o.levou % VILAO.balanca !== 0; } // ele só cambaleia com golpe crítico, especial ou depois de apanhar bastante
  folga(a, b) { return a.porte || b.porte ? 138 : 112; }
  get relogio() { return (this.frame - this.f0) / FPS; } // segundos de vídeo desde o começo da luta, com pausas e câmera lenta
  demora() { return Math.max(0, this.relogio - (this.final ? VILAO : TORNEIO).decide) * TORNEIO.aperta / 0.05; }
  chance(q) { return this.final ? super.chance(q) * 0.7 : TORNEIO[q]; }
  dano(w, o, d) {
    d *= !this.final ? TORNEIO.forca : w.porte ? VILAO.forca : VILAO.apanha; const falta = 1 - this.relogio / (this.final ? VILAO : TORNEIO).folego - o.hp / o.max; // está perdendo rápido demais?
    if (falta > 0) d *= Math.max(0.16, 1 - falta * 2.7); return o.porte ? Math.min(d, VILAO.teto) : d;
  }
  move(e, dt) { super.move(e, dt); if (e.livre) return; const f = this.cerca - 26, t = ARENA.y + (e.porte ? 285 : e.kind === 'warrior' ? 105 : 60); if (e.y > f) { e.y = f; e.vy = Math.min(0, e.vy); } else if (e.y < t) e.y = t; } // quem luta não passa da cerca
  retreat(w) { super.retreat(w); w.ry = Math.min(w.ry, this.cerca - 60); }
  spawnPoint(c) { const p = super.spawnPoint(c); p.y = Math.min(p.y, this.cerca - 50); return p; }
  knock(s, a, t, f) { if (!s.livre) super.knock(s, a, t, f); } // os escudeiros da fileira estão a salvo
  salva(o, w, dmg) { // o escudeiro leva o golpe no lugar do guerreiro
    if (o.porte || o.salvo || this.etapa !== 'luta') return false; const d = (s) => Math.hypot(s.x - o.x, s.y - o.y), s = this.squires.filter((s) => this.joga(s) && this.senhor(s) === o && !s.livre && !(s.down > 0) && d(s) < TORNEIO.longe).sort((a, b) => d(a) - d(b))[0];
    if (!s || this.r() > TORNEIO.salva) return false; const a = Math.atan2(o.y - w.y, o.x - w.x); o.salvo = true; s.x = (w.x + o.x) / 2; s.y = (w.y + o.y) / 2 + 6; s.safe = 0; this.knock(s, a + (this.r() < 0.5 ? 1 : -1) * 0.9, 2.4, 1000);
    w.vx -= Math.cos(a) * 900 / (w.massa ?? 1); w.vy -= Math.sin(a) * 900 / (w.massa ?? 1); this.setState(w, 'stun'); w.stunFor = 0.7; this.setState(o, 'run'); o.cd = 0; o.target = w; o.vx += Math.cos(a) * 260; o.vy += Math.sin(a) * 260; if (this.r() < 0.5) o.fury = Math.max(o.fury, 2.5);
    this.freeze = 12; this.slow = 26; this.emit('salvou', { x: s.x, y: s.y, team: o.team, by: s.team, rival: w.team }); return true;
  }
  squire(s, dt) { // com o guerreiro nas últimas, ele larga a busca e fica por perto, pronto para se jogar
    const o = this.senhor(s), guarda = o.sangue && !o.salvo && !s.carry && this.over === null && (!this.final || s.team === this.campeao); if (!guarda) { super.squire(s, dt); return; }
    const { flag, item } = this; this.flag = this.item = null; super.squire(s, dt); this.flag = flag; this.item = item;
  }
  cruza(w, o, x, y) { // as armas travam e os dois empurram; quem está pior tem um pouco mais de chance
    const V = TORNEIO.trava; if (this.travas >= (this.final ? 3 : 2) || this.etapaT < V.espera + this.travas * V.cada || this.r() > V.chance) return false; const [a, b] = w.x < o.x ? [w, o] : [o, w], p = 0.5 + (b.hp / b.max - a.hp / a.max) * 0.25, ganha = this.r() < p ? a : b, m = a.porte || b.porte ? 92 : 70;
    this.travas++; this.trava = { a, b, ganha, t: 0, x: Math.max(ARENA.x + 230, Math.min(ARENA.x + ARENA.w - 230, x)), y: Math.max(ARENA.y + (m > 80 ? 560 : 430), Math.min(this.cerca - 60, (a.y + b.y) / 2)), m, f: 0, fase: this.r() * 6 };
    for (const e of [a, b]) { this.setState(e, 'trava'); e.vx = e.vy = 0; e.blockDelay = 0; } this.freeze = 5; this.emit('trava', { x, y, team: w.team, dura: V.dura }); return true;
  }
  medir(dt) {
    const Q = this.trava, V = TORNEIO.trava, { a, b } = Q; Q.t += dt; const k = Math.min(1, Q.t / V.dura), lado = Q.ganha === a ? 1 : -1; Q.f = Math.sin(Q.fase + Q.t * 5.2) * 0.55 * (1 - k * k) + lado * Math.max(0, k * 1.7 - 0.7); // -1 a 1: para que lado a força pende
    const cx = Q.x + Q.f * 62; for (const [e, s] of [[a, -1], [b, 1]]) { const x = cx + s * Q.m, g = Math.min(1, 14 * dt); e.st += dt; e.hurt = Math.max(0, e.hurt - dt * 5); e.x += (x - e.x) * g; e.y += (Q.y - e.y) * g; e.face = -s; e.aim = s < 0 ? 0 : Math.PI; this.paint(e.x, e.y, 62, e.team); }
    if (k < 1) return; const w = Q.ganha, o = w === a ? b : a, ang = w === a ? 0 : Math.PI, f = 1500 / (o.massa ?? 1), dmg = Math.min(Math.round(this.dano(w, o, V.dano)), Math.floor(o.hp) - 30); this.trava = null; // nunca derruba: a luta acaba num golpe
    if (dmg > 0) { o.hp -= dmg; this.emit('hit', { x: o.x, y: o.y - 40, tx: o.x, ty: o.y, team: w.team, victim: o.team, dmg, crit: true, a: ang }); } o.hurt = 1; o.vx = Math.cos(ang) * f; o.vy = 0; this.setState(o, 'stun'); o.stunFor = 0.75; this.setState(w, 'run'); w.cd = 0.15; w.chargeCd = 0.35; w.target = o; this.freeze = 8; this.slow = 14; this.emit('travafim', { x: cx, y: Q.y, team: w.team, victim: o.team });
  }
  emocao() { if (this.over !== null) return; if (!this.decidiu && this.relogio > (this.final ? VILAO : TORNEIO).decide) { this.decidiu = true; this.emit('tudo', { x: W / 2, y: ARENA.y + 500 }); }
    // quem está quase caindo reage; na metade da vida do Cavaleiro Negro, os outros escudeiros entram
    for (const w of this.alive()) if (!w.porte && !w.sangue && w.hp > 0 && w.hp < w.max * TORNEIO.sangue) { w.sangue = true; w.fury = Math.max(w.fury, 3); w.poder = Math.min(99, w.poder + 25); this.emit('sangue', { x: w.x, y: w.y, team: w.team }); }
    if (this.final && this.furioso && !this.ajuda && this.etapaT - this.raivaT > 1.6 && this.over === null) { this.ajuda = true; for (const s of this.squires) if (s.team !== this.campeao) { s.livre = true; s.entra = 1.1; } this.emit('reforco', { x: W / 2, y: this.cerca, team: this.campeao }); }
  }

  step() {
    this.events = []; this.frame++; if (this.parados()) return; if (this.over !== null && ++this.overFrames === 75 && this.over === NEGRO) this.emit('fala', { x: this.negro.x, y: this.negro.y, team: NEGRO, s: 'Quem é o próximo?', fim: true, dura: 2.2 }); if (this.freeze > 0) { this.freeze--; return; }
    let ts = 1; if (this.slow > 0) { this.slow--; ts = 0.3; } const dt = ts / FPS; this.t += dt; this.etapaT += dt;
    if (this.etapa === 'abre') { if (!this.avisou) { this.avisou = true; this.emit('ameaca', { team: NEGRO, dura: TORNEIO.ameaca }); } if (this.etapaT > TORNEIO.ameaca) this.chamar(); } const E = this.etapa, L = this.alive();
    if (E === 'luta') {
      if (this.r() < 0.5) L.reverse(); if (this.trava) this.medir(dt); else { for (const w of L) if (w.alive && w.state !== 'caido' && !this.trava && this.etapa === 'luta') this.warrior(w, dt); if (!this.trava) this.separate(); }
      if (this.etapa === 'luta') { for (const s of this.squires) if (this.joga(s)) { if (s.entra > 0) { s.entra -= dt; if (this.andar(s, ARENA.x + ARENA.w * (0.2 + 0.2 * s.team), this.cerca - 70, 620, dt) || s.y < this.cerca - 50) { s.entra = 0; s.livre = false; } } else this.squire(s, dt); } if (!this.decidiu) this.spawns(dt); if (this.final) this.raiva(); this.emocao(); }
    } else if (E !== 'abre') for (const w of L) { w.st += dt; w.hurt = Math.max(0, w.hurt - dt * 5); }
    if (E === 'entra') { this.entrando(dt); if (this.etapaT > TORNEIO.entra) this.comecar(); }
    else if (E === 'vence') { const v = this.warriors[this.venceu]; v.vx *= 0.9; v.vy *= 0.9; this.move(v, dt); if (this.etapaT > TORNEIO.vence) this.chamar(); }
    else if (E === 'tabela') { if (this.etapaT > TORNEIO.tabela) this.vilao(); }
    else if (E === 'tomba') { const c = this.warriors[this.campeao]; c.vx *= 0.9; c.vy *= 0.9; this.move(c, dt); if (this.etapaT > VILAO.tomba && this.over === null) this.acabou(this.negro, c); }
    else if (E === 'chega') { this.entrando(dt); if (!this.caiu && this.etapaT > TORNEIO.queda) { this.caiu = true; this.negro.fora = false; this.negro.alive = true; this.emit('negrocai', { x: this.negro.x, y: this.negro.y, team: NEGRO }); this.paint(this.negro.x, this.negro.y, 330, NEGRO); this.slow = 14; } if (this.caiu && !this.falou && this.etapaT > TORNEIO.queda + 0.55) { this.falou = true; this.emit('fala', { x: this.negro.x, y: this.negro.y, team: NEGRO, s: ['Ajoelhe-se!', 'Você é o melhor?', 'Só sobrou isso?', 'Mais um para cair!'][Math.floor(this.r() * 4)] }); } if (this.etapaT > TORNEIO.chega) this.comecar(); }
    for (const w of this.warriors) if (w.alive && w.team !== NEGRO && !this.confronto.includes(w.team)) this.assistir(w, dt);
    for (const s of this.squires) if (!(this.etapa === 'luta' && this.joga(s))) this.acompanhar(s, dt);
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
  preparar(w, x, y, face) { Object.assign(w, { ritmo: w.porte ? VILAO.ritmo : this.final ? 1.12 : TORNEIO.ritmo, ix: x, iy: y, hp: w.max, hurt: 0, big: 0, fury: 0, shield: 0, salvo: false, sangue: false, cd: 0, chargeCd: 0.1 + this.r() * 0.35, blockDelay: 0, retarget: 0, target: null, olha: face }); this.setState(w, 'run'); }
  dividir() { // o chão começa meio a meio
    const [a, b] = this.confronto.map((t) => this.warriors[t]); for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const x = ARENA.x + (c + 0.5) * CELL, y = ARENA.y + (r + 0.5) * CELL; this.cells[r * COLS + c] = this.cor(Math.hypot(a.ix - x, a.iy - y) < Math.hypot(b.ix - x, b.iy - y) ? a.team : b.team); } this.waves = [];
  }
  vilao() { // ele cai do céu do outro lado
    const c = this.warriors[this.campeao], n = this.negro, d = this.r() < 0.5 ? 1 : -1; this.confronto = [this.campeao, NEGRO]; this.preparar(c, W / 2 - d * 270, ARENA.y + ARENA.h * 0.7, d); this.preparar(n, W / 2 + d * 170, ARENA.y + ARENA.h * 0.52, -d); n.x = n.ix; n.y = n.iy; n.face = -d; n.aim = d > 0 ? Math.PI : 0;
    for (let i = 0; i < this.cells.length; i++) this.cells[i] = c.team; this.waves = []; this.mudar('chega'); this.emit('negro', { x: n.x, y: n.y, team: NEGRO });
  }
  comecar() { const [a, b] = this.confronto.map((t) => this.warriors[t]); for (const [w, o] of [[a, b], [b, a]]) { w.livre = false; w.target = o; w.retarget = 99; w.vx = w.vy = 0; } this.flag = this.item = this.trava = null; this.decidiu = false; this.f0 = this.frame; this.travas = 0; this.flagT = TORNEIO.bandeira; this.itemT = TORNEIO.item; for (const s of this.squires) if (this.joga(s)) { s.livre = false; s.down = s.safe = 0; s.vx = s.vy = 0; } this.mudar('luta'); this.emit('lutem', { x: W / 2, y: (a.y + b.y) / 2, final: this.final }); }
  andar(e, x, y, v, dt) { const dx = x - e.x, dy = y - e.y, d = Math.hypot(dx, dy); if (d < 3) { e.vx = e.vy = 0; return true; } const p = Math.min(d, v * dt); e.livre = true; e.vx = dx / d * v; e.vy = dy / d * v; e.x += dx / d * p; e.y += dy / d * p; e.walk += p * 0.034; if (Math.abs(dx) > 12) e.face = dx > 0 ? 1 : -1; return false; }
  virar(w, face) { w.face = face; w.aim = face > 0 ? 0 : Math.PI; }
  entrando(dt) { for (const t of this.confronto) { const w = this.warriors[t]; if (w.porte) continue; if (this.andar(w, w.ix, w.iy, 1080, dt)) this.virar(w, w.olha); else w.aim = w.face > 0 ? 0 : Math.PI; } }
  vaga(t) { return [ARENA.x + ARENA.w * (0.135 + 0.243 * this.vagas.indexOf(t)), ARENA.y + ARENA.h - TORNEIO.fileira]; }
  assistir(w, dt) { // na fileira, atrás da cerca, virado para a luta e pulando nos melhores golpes
    w.livre = true; w.hurt = 0; w.st += dt; const [x, y] = this.vaga(w.team), L = this.alive(); if (w.state !== 'win') w.state = 'run'; if (this.andar(w, x, y, 760, dt)) this.virar(w, (L[0] ? L.reduce((a, o) => a + o.x, 0) / L.length : W / 2) > x ? 1 : -1); else w.aim = w.face > 0 ? 0 : Math.PI;
    if (this.events.some((e) => (e.type === 'hit' && e.crit) || e.type === 'derruba' || e.type === 'solta')) w.torce = 0.75; w.torce = Math.max(0, (w.torce ?? 0) - dt); w.state = w.torce > 0 && !w.vx ? 'win' : 'run';
  }
  acompanhar(s, dt) { // o escudeiro entra e sai junto com o seu guerreiro; quem não está na luta fica na fileira
    const [x, y] = this.vaga(s.team), entra = this.joga(s) && !['tabela', 'abre'].includes(this.etapa), w = this.warriors[s.team], perto = entra && this.etapa === 'vence'; if (s.down > 0) { s.down -= dt; s.vx *= 0.92; s.vy *= 0.92; super.move(s, dt); return; }
    s.livre = true; const [gx, gy] = perto ? [w.x - w.face * 95, Math.min(this.cerca - 30, w.y + 45)] : entra ? [w.ix - w.olha * 95, w.iy + 45] : [x + 74, y + 4]; if (this.andar(s, gx, gy, perto ? 420 : entra ? 1000 : 760, dt)) s.face = perto ? w.face : s.x < W / 2 ? 1 : -1;
  }
  raiva() { const n = this.negro; if (!this.furioso && n.alive && n.hp < n.max * 0.5) { this.furioso = true; this.raivaT = this.etapaT; n.fury = 5; this.emit('furia', { x: n.x, y: n.y, team: NEGRO }); this.emit('roar', { x: n.x, y: n.y - 120 }); } } // na metade da vida, ele perde a paciência

  kill(o, w) {
    o.hp = 0; this.freeze = 10; this.onda(o, w); for (const s of this.squires) this.drop(s); this.flag = this.item = null;
    if (!this.final) { // ninguém morre nos duelos: quem perde cai, levanta e volta para a fileira
      this.setState(o, 'caido'); this.setState(w, 'win'); w.fury = w.big = w.shield = 0; this.slow = 36; this.venceu = w.team; const A = this.tabela[w.team], B = this.tabela[o.team]; A.v++; A.jogou++; B.jogou++; A.vida += Math.max(1, Math.round((w.hp * 100) / w.max));
      this.emit('derruba', { x: o.x, y: o.y, team: o.team, by: w.team, v: A.v }); this.mudar('vence'); return;
    }
    if (o.porte) { this.setState(o, 'caido'); this.setState(w, 'win'); w.fury = w.big = w.shield = 0; this.slow = 50; this.emit('tomba', { x: o.x, y: o.y, team: w.team }); this.mudar('tomba'); return; } // ele cambaleia e cai antes de a luta acabar
    this.acabou(o, w);
  }
  acabou(o, w) {
    o.alive = false; o.state = 'dead';
    this.slow = 80; this.over = w.team; this.resumo = w.porte ? 'Ninguém leva o ouro!' : 'O Cavaleiro Negro caiu!'; this.emit('death', { x: o.x, y: o.y, team: o.team, by: w.team }); this.emit('win', { x: w.x, y: w.y, team: w.team });
  }
}
