// Modo "Roguelike": duas cores entram numa masmorra. A cada sala limpa, cada uma escolhe 1 de 3 melhorias, que acumulam.
// No fim há um chefão. Se as duas sobrevivem, ganha quem matou mais; se não, ganha quem foi mais longe.
import { RULES, ARENA } from './sim.js';
import { SimDemonios, TIPOS, INFERNO } from './demonios.js';

export const MELHORIAS = {
  forca: { nome: 'Lâmina pesada', texto: '+35% de dano' },
  rapidez: { nome: 'Mãos rápidas', texto: 'Ataca 25% mais rápido' },
  vida: { nome: 'Coração de ferro', texto: '+350 de vida' },
  vampiro: { nome: 'Vampiro', texto: 'Cura ao matar' },
  raio: { nome: 'Raio', texto: 'Salta entre inimigos' },
  explosao: { nome: 'Explosão', texto: 'Quem morre explode' },
  escudo: { nome: 'Escudo de aço', texto: '3 bloqueios por sala' },
  espinhos: { nome: 'Espinhos', texto: 'Devolve cada golpe' },
  gigante: { nome: 'Arma gigante', texto: 'Alcance e dano enormes', rara: true },
};
// fila: [espectros, gárgulas, feras]; maximo: quantos ao mesmo tempo; ritmo: segundos entre um e outro
export const SALAS = [
  { fila: [8, 4, 0], maximo: 7, ritmo: 0.35 },
  { fila: [10, 5, 0], maximo: 9, ritmo: 0.35 },
  { fila: [10, 6, 1], maximo: 10, ritmo: 0.32 },
  { fila: [12, 7, 2], maximo: 12, ritmo: 0.28 },
  { chefe: true, maximo: 8, ritmo: 1.1 },
];
export const DUREZA = { base: 0.39, sala: 0.04 }; // quanto do dano normal os demônios dão aqui: soltos, os dois vivem cercados
export const CARTAS = { espera: 0.9, dura: 3.1, escolhe: [1.35, 1.75] }; // segundos
const PODER = { raio: 105, explosao: 130, espinhos: 170, vampiro: 28, curaSala: 160, raioCada: 3 };

export class SimMasmorra extends SimDemonios {
  montar() {
    const { x, y, w, h } = ARENA, L = this.lugar; this.modo = 'masmorra'; this.linha = 0; this.livre = true; // os dois andam pela sala inteira, caçando
   
    this.dupla = [L[0], L[1]]; // sorteada; a ordem é o lado de cada uma
    this.squires = []; this.rival = null; this.demons = []; this.kills = [0, 0, 0, 0]; this.itemT = Infinity; this.sala = 0; this.fase = 'luta'; this.faseT = 0; this.ofertas = null; this.melhorias = [0, 1, 2, 3].map(() => ({})); this.ultimo = null;
    this.warriors.forEach((o, i) => { const k = this.dupla.indexOf(i); o.target = null; o.retarget = 0; o.max = RULES.hp; if (k < 0) { o.fora = true; o.alive = false; o.hp = 0; } else { o.x = x + w * (k ? 0.66 : 0.34); o.y = y + h * 0.78; } });
    this.entrar();
  }
  entrar() { // sala nova: todo mundo no lugar e fila de demônios embaralhada
    const S = SALAS[this.sala], { y, h } = ARENA; this.demons = []; this.waves = []; this.fila = []; this.dureza = DUREZA.base + DUREZA.sala * this.sala; // cada sala bate mais forte
    this.spawnT = 0.3; this.reforco = 0;
    ['espectro', 'gargula', 'fera'].forEach((t, i) => { for (let k = 0; k < (S.fila?.[i] ?? 0); k++) this.fila.push(t); });
    for (let i = this.fila.length - 1; i > 0; i--) { const j = Math.floor(this.r() * (i + 1)); [this.fila[i], this.fila[j]] = [this.fila[j], this.fila[i]]; }
    for (const w of this.alive()) { w.vx = w.vy = 0; w.target = null; this.setState(w, 'run'); w.shield = 3 * (this.melhorias[w.team].escudo ?? 0); }
    this.cells.fill(INFERNO); for (const w of this.alive()) this.paint(w.x, w.y, 190, w.team); // a sala é dos demônios até ser conquistada
    this.emit('sala', { n: this.sala + 1, chefe: !!S.chefe });
    if (S.chefe) this.nasce('chefe', 540, y + h * (this.alive()[0].y > y + h / 2 ? 0.3 : 0.8)); else for (let i = 0; i < 4; i++) this.nasce(this.fila.pop());
  }
  nasce(tipo, px, py) { // sai do chão em qualquer ponto da sala, longe dos guerreiros e dos outros demônios
    if (px === undefined) { let bs = -1e9; const { x, y, w, h } = ARENA; for (let i = 0; i < 10; i++) { const X = x + w * this.rand(0.1, 0.9), Y = y + h * this.rand(0.2, 0.95), g = Math.min(...this.alive().map((o) => Math.hypot(o.x - X, o.y - Y))), e = Math.min(400, ...this.demons.map((o) => Math.hypot(o.x - X, o.y - Y))); const s = (g < 300 ? -900 : 0) - Math.abs(g - 430) * 0.4 + e + this.r() * 260; if (s > bs) { bs = s; px = X; py = Y; } } }
    super.nasce(tipo, px, py); const d = this.demons.at(-1); d.surge = tipo === 'chefe' ? 1.1 : 0.55; this.emit('portal', { x: d.x, y: d.y, s: d.s });
  }
  get chefe() { return this.demons.find((d) => d.tipo === 'chefe'); }

  ondas(dt) {
    const S = SALAS[this.sala], vivos = this.alive();
    if (!vivos.length) return this.fim();
    if (S.chefe) { // o chefe chama reforços quando perde um terço da vida
      const c = this.chefe; if (!c) return this.fim();
      if (c.hp < c.max * [0.67, 0.34, -1][this.reforco]) { this.reforco++; this.emit('roar', { x: c.x, y: c.y - 120 }); for (let i = 0; i < 4; i++) this.nasce('espectro'); }
      if ((this.spawnT -= dt) <= 0 && this.demons.length < S.maximo) { this.spawnT = S.ritmo; this.nasce(this.r() < 0.65 ? 'espectro' : 'gargula'); }
      return;
    }
    if (this.fila.length && (this.spawnT -= dt) <= 0 && this.demons.length < S.maximo) { this.spawnT = S.ritmo * this.rand(0.7, 1.3); this.nasce(this.fila.pop()); }
    if (!this.fila.length && !this.demons.length) { if (this.faseT === 0) this.emit('limpa', { n: this.sala + 1 }); if ((this.faseT += dt) > CARTAS.espera) this.abrirCartas(); }
  }

  abrirCartas() {
    this.fase = 'cartas'; this.faseT = 0; this.ofertas = {};
    for (const w of this.alive()) {
      const tem = this.melhorias[w.team], op = Object.keys(MELHORIAS).filter((k) => !(MELHORIAS[k].rara && (tem[k] || this.r() < 0.72))), tres = [];
      while (tres.length < 3) tres.push(op.splice(Math.floor(this.r() * op.length), 1)[0]);
      const pesa = (k) => 0.4 + this.r() + (k === 'vida' || k === 'vampiro' ? (1 - w.hp / w.max) * 1.3 : 0) + (MELHORIAS[k].rara ? 2 : 0) + (tem[k] ? 0.3 : 0);
      const nota = tres.map(pesa); this.ofertas[w.team] = { tres, escolha: nota.indexOf(Math.max(...nota)), feita: false };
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
    if (k === 'vida') { w.max += 350; w.hp += 350; } if (k === 'forca') w.forca = 1 + 0.35 * m[k]; if (k === 'rapidez') w.rapidez = 1 + 0.25 * m[k]; if (k === 'gigante') w.big = Infinity;
    w.hp = Math.min(w.max, w.hp + PODER.curaSala); this.emit('escolha', { team: w.team, kind: k, x: w.x, y: w.y });
  }

  aoAcertar(w, d) {
    const n = this.melhorias[w.team].raio; if (!n || (w.golpes = (w.golpes ?? 0) + 1) % PODER.raioCada) return;
    let de = d; const ja = new Set([d]), pontos = [[w.x, w.y - 60], [d.x, d.y - 50 * d.s]], alvos = [];
    for (let i = 0; i < 2 + n; i++) { const p = this.demons.filter((e) => e.hp > 0 && !ja.has(e) && Math.hypot(e.x - de.x, e.y - de.y) < 380).sort((a, b) => Math.hypot(a.x - de.x, a.y - de.y) - Math.hypot(b.x - de.x, b.y - de.y))[0]; if (!p) break; ja.add(p); alvos.push(p); pontos.push([p.x, p.y - 50 * p.s]); de = p; }
    this.emit('raio', { x: d.x, y: d.y, team: w.team, pontos }); for (const e of [d, ...alvos]) this.ferir(w, e, PODER.raio * n, -Math.PI / 2);
  }
  aoMatar(w, d) {
    const m = this.melhorias[w.team]; if (d.tipo === 'chefe') this.venceuChefe = true;
    if (m.vampiro && w.alive) w.hp = Math.min(w.max, w.hp + PODER.vampiro * m.vampiro);
    if (m.explosao) { const R = 150 + 25 * m.explosao; this.emit('explode', { x: d.x, y: d.y - 30, team: w.team, r: R }); for (const e of this.demons) if (e.hp > 0 && Math.hypot(e.x - d.x, e.y - d.y) < R + e.radius) this.ferir(w, e, PODER.explosao * m.explosao, Math.atan2(e.y - d.y, e.x - d.x)); }
  }
  aoApanhar(w, d) { const n = this.melhorias[w.team].espinhos; if (w.hp <= 0) this.ultimo = w; if (n) this.ferir(w, d, PODER.espinhos * n, Math.atan2(d.y - w.y, d.x - w.x)); }

  fim() {
    const V = this.alive().sort((a, b) => this.kills[b.team] - this.kills[a.team] || b.hp / b.max - a.hp / a.max), v = V[0] ?? this.ultimo;
    this.over = v.team; this.slow = 40; this.freeze = 6; this.titulo = V.length || this.venceuChefe ? 'venceu!' : 'foi mais longe!';
    this.resumo = !V.length ? (this.venceuChefe ? 'Levou o chefão junto' : SALAS[this.sala].chefe ? 'Caiu no chefão' : `Caiu na sala ${this.sala + 1}`) : V.length > 1 && this.kills[v.team] === this.kills[V[1].team] ? 'Empate em mortes, mais vida' : V.length > 1 ? `${this.kills[v.team]} demônios contra ${this.kills[V[1].team]}` : 'Derrotou o chefão';
    if (V.length) { for (const d of this.demons) this.emit('poof', { x: d.x, y: d.y, s: d.s }); this.demons = []; }
    this.emit('win', { x: v.x, y: v.y, team: this.over });
  }
}
