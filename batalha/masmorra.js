// Modo "Roguelike": corrida entre duas cores numa masmorra. Ninguém morre: quem apanha fica tonto e perde tempo.
// A cada sala limpa, cada uma escolhe 1 de 3 melhorias (ataque, defesa ou velocidade), que acumulam. Ganha quem matar mais.
import { RULES, ARENA, W, DEITADO } from './sim.js';
import { SimDemonios, TIPOS, INFERNO } from './demonios.js';

export const MELHORIAS = {
  forca: { tipo: 'Ataque', nome: 'Lâmina pesada', texto: '+35% de dano' },
  critico: { tipo: 'Ataque', nome: 'Golpe mortal', texto: '+20% de golpe crítico' },
  raio: { tipo: 'Ataque', nome: 'Raio', texto: 'Salta entre inimigos' },
  explosao: { tipo: 'Ataque', nome: 'Explosão', texto: 'Quem morre explode' },
  gigante: { tipo: 'Ataque', nome: 'Arma gigante', texto: 'Alcance e dano enormes', rara: true },
  escudo: { tipo: 'Defesa', nome: 'Escudo de aço', texto: '3 bloqueios por sala' },
  armadura: { tipo: 'Defesa', nome: 'Armadura', texto: 'Fica menos tonto' },
  espinhos: { tipo: 'Defesa', nome: 'Espinhos', texto: 'Devolve cada golpe' },
  rapidez: { tipo: 'Velocidade', nome: 'Mãos rápidas', texto: 'Ataca 25% mais rápido' },
  botas: { tipo: 'Velocidade', nome: 'Botas de vento', texto: 'Corre 30% mais rápido' },
  furia: { tipo: 'Velocidade', nome: 'Fúria', texto: 'Acende a cada 6 mortes' },
};
const TONTO = { espectro: 0.25, gargula: 0.75, fera: 0.55, chefe: 1.1 }; // segundos parado depois de apanhar
// fila: [espectros, gárgulas, feras]; maximo: quantos ao mesmo tempo; ritmo: segundos entre um e outro
export const SALAS = [
  { fila: [8, 4, 0], maximo: 7, ritmo: 0.35 },
  { fila: [10, 5, 0], maximo: 9, ritmo: 0.35 },
  { fila: [10, 6, 1], maximo: 10, ritmo: 0.32 },
  { fila: [11, 6, 2], maximo: 12, ritmo: 0.28 },
  { chefe: true, fila: [13, 5, 0], maximo: 8, ritmo: 1.1 },
];
export const TOTAL = SALAS.reduce((n, S) => n + S.fila.reduce((a, b) => a + b) + (S.chefe ? 1 : 0), 0); // demônios da masmorra inteira
export const RAIVA = { passo: 0.07, teto: 0.6 };
export const CARTAS = { espera: 0.9, dura: 3.1, escolhe: [1.35, 1.75] }; // segundos
const PODER = { raio: 105, explosao: 130, espinhos: 170, raioCada: 3, furiaCada: 6 };

export class SimMasmorra extends SimDemonios {
  montar() {
    const { x, y, w, h } = ARENA, L = this.lugar; this.modo = 'masmorra'; this.linha = 0; this.livre = true; // os dois andam pela sala inteira, caçando
   
    this.dupla = [L[0], L[1]]; // sorteada; a ordem é o lado de cada uma
    this.total = TOTAL; this.nascidos = this.abatidos = 0; this.squires = []; this.rival = null; this.demons = []; this.kills = [0, 0, 0, 0]; this.itemT = Infinity; this.sala = 0; this.fase = 'luta'; this.faseT = 0; this.ofertas = null; this.melhorias = [0, 1, 2, 3].map(() => ({}));
    this.warriors.forEach((o, i) => { const k = this.dupla.indexOf(i); o.target = null; o.retarget = 0; o.max = RULES.hp; if (k < 0) { o.fora = true; o.alive = false; o.hp = 0; } else { o.x = x + w * (k ? 0.66 : 0.34); o.y = y + h * 0.78; } });
    this.entrar();
  }
  entrar() { // sala nova: todo mundo no lugar e fila de demônios embaralhada
    const S = SALAS[this.sala], { y, h } = ARENA; this.demons = []; this.waves = []; this.fila = [];
    this.spawnT = 0.3; this.reforco = 0;
    ['espectro', 'gargula', 'fera'].forEach((t, i) => { for (let k = 0; k < (S.fila[i]); k++) this.fila.push(t); });
    for (let i = this.fila.length - 1; i > 0; i--) { const j = Math.floor(this.r() * (i + 1)); [this.fila[i], this.fila[j]] = [this.fila[j], this.fila[i]]; }
    for (const w of this.alive()) { w.vx = w.vy = 0; w.target = null; this.setState(w, 'run'); w.shield = 3 * (this.melhorias[w.team].escudo ?? 0); }
    this.cells.fill(INFERNO); for (const w of this.alive()) this.paint(w.x, w.y, 190, w.team); // a sala é dos demônios até ser conquistada
    this.emit('sala', { n: this.sala + 1, chefe: !!S.chefe });
    if (S.chefe) this.nasce('chefe', W / 2, y + h * (this.alive()[0].y > y + h / 2 ? 0.3 : 0.8)); else for (let i = 0; i < 4; i++) this.nasce(this.fila.pop());
  }
  nasce(tipo, px, py) { // sai do chão em qualquer ponto da sala, longe dos guerreiros e dos outros demônios
    if (px === undefined) { let bs = -1e9; const { x, y, w, h } = ARENA; for (let i = 0; i < 10; i++) { const X = x + w * this.rand(0.1, 0.9), Y = y + h * this.rand(0.2, 0.95), g = Math.min(...this.alive().map((o) => Math.hypot(o.x - X, o.y - Y))), e = Math.min(400, ...this.demons.map((o) => Math.hypot(o.x - X, o.y - Y))); const s = (g < 300 ? -900 : 0) - Math.abs(g - 430) * 0.4 + e + this.r() * 260; if (s > bs) { bs = s; px = X; py = Y; } } }
    super.nasce(tipo, px, py); const d = this.demons.at(-1); d.surge = tipo === 'chefe' ? 1.1 : 0.55; this.emit('portal', { x: d.x, y: d.y, s: d.s });
  }
  get chefe() { return this.demons.find((d) => d.tipo === 'chefe'); }

  ondas(dt) {
    const [a, b] = this.dupla, dif = this.kills[a] - this.kills[b]; // quem fica para trás luta com mais raiva, para a corrida seguir aberta
    for (const t of this.dupla) this.warriors[t].rapidez = (1 + 0.25 * (this.melhorias[t].rapidez ?? 0)) * (1 + Math.min(RAIVA.teto, Math.max(0, t === a ? -dif : dif) * RAIVA.passo));
    const S = SALAS[this.sala];
    if (S.chefe) { // o chefe chama reforços quando perde um terço da vida
      const c = this.chefe; if (!this.restam) return this.fim();
      if (c && c.hp < c.max * [0.67, 0.34, -1][this.reforco]) { this.reforco++; this.emit('roar', { x: c.x, y: c.y - 120 }); for (let i = 0; i < 4 && this.fila.length; i++) this.nasce(this.fila.pop()); }
      if (this.fila.length && (this.spawnT -= dt) <= 0 && this.demons.length < S.maximo) { this.spawnT = S.ritmo; this.nasce(this.fila.pop()); }
      return;
    }
    if (this.fila.length && (this.spawnT -= dt) <= 0 && this.demons.length < S.maximo) { this.spawnT = S.ritmo * this.rand(0.7, 1.3); this.nasce(this.fila.pop()); }
    if (!this.fila.length && !this.demons.length) { if (this.faseT === 0) this.emit('limpa', { n: this.sala + 1 }); if ((this.faseT += dt) > CARTAS.espera) this.abrirCartas(); }
  }

  abrirCartas() {
    this.fase = 'cartas'; this.faseT = 0; this.ofertas = {};
    for (const w of this.alive()) {
      // sempre uma carta de cada tipo
      const tem = this.melhorias[w.team], tres = ['Ataque', 'Defesa', 'Velocidade'].map((t) => { const op = Object.keys(MELHORIAS).filter((k) => MELHORIAS[k].tipo === t && !(MELHORIAS[k].rara && (tem[k] || this.r() < 0.6))); return op[Math.floor(this.r() * op.length)]; });
      const nota = tres.map((k) => this.r() + (MELHORIAS[k].rara ? 0.6 : 0) + (tem[k] ? 0.15 : 0)); this.ofertas[w.team] = { tres, escolha: nota.indexOf(Math.max(...nota)), feita: false };
    }
    this.emit('cartas', { n: this.sala + 1 });
  }
  pausa(dt) { // enquanto as cartas estão na tela a luta para
    if (this.fase !== 'cartas') return false; this.faseT += dt;
    this.dupla.forEach((t, i) => { const o = this.ofertas[t]; if (o && !o.feita && this.faseT > CARTAS.escolhe[i]) { o.feita = true; this.ganhar(this.warriors[t], o.tres[o.escolha]); } });
    if (this.faseT > CARTAS.dura) { this.fase = 'luta'; this.faseT = 0; this.ofertas = null; this.sala++; this.entrar(); }
    return true;
  }
  ganhar(w, k) {
    const m = this.melhorias[w.team]; m[k] = (m[k] ?? 0) + 1;
    if (k === 'forca') w.forca = 1 + 0.35 * m[k]; if (k === 'critico') w.critico = 0.2 * m[k]; if (k === 'botas') w.pernas = 1 + 0.3 * m[k]; if (k === 'gigante') w.big = Infinity;
    this.emit('escolha', { team: w.team, kind: k, x: w.x, y: w.y });
  }

  afasta() { super.afasta(); const c = this.chefe, topo = ARENA.y + (DEITADO ? 390 : 420); if (c && c.y < topo) { c.y = topo; c.vy = Math.max(0, c.vy); } } // o chefão é alto: não sobe até o placar
  aoAcertar(w, d) {
    const n = this.melhorias[w.team].raio; if (!n || (w.golpes = (w.golpes ?? 0) + 1) % PODER.raioCada) return;
    let de = d; const ja = new Set([d]), pontos = [[w.x, w.y - 60], [d.x, d.y - 50 * d.s]], alvos = [];
    for (let i = 0; i < 2 + n; i++) { const p = this.demons.filter((e) => e.hp > 0 && !ja.has(e) && Math.hypot(e.x - de.x, e.y - de.y) < 380).sort((a, b) => Math.hypot(a.x - de.x, a.y - de.y) - Math.hypot(b.x - de.x, b.y - de.y))[0]; if (!p) break; ja.add(p); alvos.push(p); pontos.push([p.x, p.y - 50 * p.s]); de = p; }
    this.emit('raio', { x: d.x, y: d.y, team: w.team, pontos }); for (const e of [d, ...alvos]) this.ferir(w, e, PODER.raio * n, -Math.PI / 2);
  }
  aoMatar(w, d) {
    const m = this.melhorias[w.team]; w.mortes = (w.mortes ?? 0) + 1;
    if (m.furia && w.mortes % PODER.furiaCada === 0) { w.fury = RULES.furyTime * (0.6 + 0.4 * m.furia); this.emit('furia', { x: w.x, y: w.y, team: w.team }); }
    if (m.explosao) { const R = 150 + 25 * m.explosao; this.emit('explode', { x: d.x, y: d.y - 30, team: w.team, r: R }); for (const e of this.demons) if (e.hp > 0 && Math.hypot(e.x - d.x, e.y - d.y) < R + e.radius) this.ferir(w, e, PODER.explosao * m.explosao, Math.atan2(e.y - d.y, e.x - d.x)); }
  }
  levar(w, d, a) { // não tira vida: deixa tonto e joga longe
    const m = this.melhorias[w.team], { forte = false } = TIPOS[d.tipo], menos = 0.5 ** (m.armadura ?? 0); w.hurt = 1;
    const tonto = !(this.t < w.firme); if (tonto) { const f = (forte ? 800 : 260) * menos; w.vx += Math.cos(a) * f; w.vy += Math.sin(a) * f; this.setState(w, 'stun'); w.stunFor = TONTO[d.tipo] * menos; w.firme = this.t + w.stunFor + 0.8; if (forte) this.freeze = 2; } // depois de um tombo, um respiro
    this.emit('claw', { x: w.x, y: w.y - 55, tx: w.x, ty: w.y, a, victim: w.team, dmg: 0, tonto: tonto && w.stunFor > 0.3, forte: forte && tonto });
    if (m.espinhos) this.ferir(w, d, PODER.espinhos * m.espinhos, Math.atan2(d.y - w.y, d.x - w.x));
  }
  ferir(w, d, dano, a, crit) { if (d.hp > 0 && !(d.surge > 0)) w.dano = (w.dano ?? 0) + Math.min(d.hp, dano); super.ferir(w, d, dano, a, crit); }

  fim() { // empate: quem causou mais dano
    const [v, p] = this.dupla.map((t) => this.warriors[t]).sort((a, b) => this.kills[b.team] - this.kills[a.team] || b.dano - a.dano), A = this.kills[v.team], B = this.kills[p.team];
    this.over = v.team; this.slow = 40; this.freeze = 6; this.resumo = A === B ? `Empate em ${A}, mais dano` : `${A} a ${B}`;
    for (const d of this.demons) this.emit('poof', { x: d.x, y: d.y, s: d.s }); this.demons = [];
    this.emit('win', { x: v.x, y: v.y, team: this.over });
  }
}
