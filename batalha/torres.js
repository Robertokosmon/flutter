// Modo "Guerra de torres": uma torre em cada canto, de onde saem soldados sorteados, de 3 em 3. Torre no chão, cor fora. A última de pé vence.
import { FPS, ARENA, CELL, COLS, ROWS, W, conta } from './sim.js';
import { SimGuerra, GUERRA } from './guerra.js';
import { ABERTURA, provocar, avisar } from './provoca.js';
import { CENA } from './especial.js';

const raiz = (x, y) => Math.sqrt(x * x + y * y), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const TORRE = {
  hp: 1000, alto: 196, rx: 88, ry: 46, // tamanho: alto é onde o herói pisa; rx e ry, o chão que ela ocupa
  ousados: 0.9, furia: [4, 18], teima: 4, // ousados: quantos vão direto na torre, e entre que segundos isso sobe até ser todo mundo; teima: quantas levas seguidas vão na mesma torre
  leva: 3, cada: 2.3, passo: 0.24, limite: 24, // quantos saem, a cada quantos segundos, o tempo entre um e outro, e o máximo de cada cor em campo
  defesa: { vigia: 250, volta: 430, sobra: 1.3 }, // defender vem antes de atacar. vigia: inimigo a essa distância da torre é invasor; volta: todo soldado até essa distância larga tudo e defende; sobra: se faltar gente, os de longe também voltam, até ter esse tanto de defensor por invasor
  foco: 10, reforco: 0.7, // foco: o quanto as cores se juntam contra a torre mais fraca; reforco: quem derruba uma torre solta as levas mais depressa
  ritmo: [0.55, 0.72], // na torre a tropa espera menos entre os golpes, mas cada um tira menos: a vida desce aos poucos
  garra: [15, 45, 1], // entre esses segundos os golpes na torre vão ficando mais fortes, até o dobro
  chega: 120, longe: 1, // arqueiro e mago também têm que chegar perto da torre; longe: quanto o tiro deles vale nela
  alcance: 330, cad: 1.15, dano: [10, 16], raio: 62, // o tiro do herói, lá de cima
  onda: 1600, olho: 1, // até onde vai a onda da torre que cai; olho: quanto cada um enxerga longe
  matou: 2, apanha: 0.06, golpe: { raio: 330, dano: [130, 210], empurra: 560, alvos: 5 }, // o que enche o especial do herói, e a força dele
};
export const TROPA = { // vista: a que distância um soldado larga a torre para brigar com outro soldado
  espada: { hp: 150, vel: 150, dano: [20, 30], alcance: 50, cad: 0.75, flecha: 0, corpo: 0.12, vista: 72 },
  escudo: { hp: 250, vel: 118, dano: [12, 19], alcance: 48, cad: 0.95, flecha: 0.72, corpo: 0.3, vista: 63 },
  arco: { hp: 85, vel: 122, dano: [20, 31], alcance: 330, cad: 1.7, flecha: 0, corpo: 0, vista: 138 },
  mago: { hp: 80, vel: 112, dano: [22, 34], alcance: 270, cad: 2.8, flecha: 0, corpo: 0, vista: 114 },
};
const TIPOS = Object.keys(TROPA);

export class SimTorres extends SimGuerra {
  get K() { return TORRE; } // o ajuste fino; o mapa grande troca
  get nome() { return 'torres'; }
  canto(l) { const { x, y, w, h } = ARENA; return [l % 2 ? x + w - 118 : x + 118, l < 2 ? y + 338 : y + h - 34]; } // lugar: em que canto cada cor nasce
  rumar(s, a, ux, uy) { return [ux, uy]; } // sem obstáculos no meio, todo mundo vai reto
  preparar(seed) {
    this.modo = this.nome; this.warriors = []; this.squires = []; this.rival = null; this.tiros = []; this.soldados = []; this.kills = [0, 0, 0, 0]; this.vivos = [0, 0, 0, 0]; this.contato = 0; this.ondas = [];
    this.torres = this.herois = [0, 1, 2, 3].map((team) => {
      const [tx, ty] = this.canto(this.lugar[team]), dir = tx < W / 2 ? 1 : -1;
      return { team, lado: team, i: 0, classe: 'heroi', tx, ty, dir, x: tx, y: ty - this.K.alto, vx: 0, vy: 0, hp: this.K.hp, max: this.K.hp, esc: 0.8, vivo: true, alive: true, state: 'anda', st: 0, cd: 0.6 + this.r(), aim: dir > 0 ? 0 : Math.PI, face: dir, walk: 0, hurt: 0, poder: 0, cheio: 0, leva: 0.15 + this.r() * 0.5, fila: [], treme: 0, marcos: [0.75, 0.5, 0.25] };
    });
    this.exercitos = this.torres.map((h) => [h]); this.t = -ABERTURA[this.nome].dura; provocar(this, this.nome, seed); // exercitos: todos que já saíram de cada torre
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) this.cells[r * COLS + c] = this.lugar.indexOf((c < COLS / 2 ? 0 : 1) + (r < ROWS / 2 + 2 ? 0 : 2));
  }

  step() {
    this.events = []; this.frame++; if (this.over !== null) this.overFrames++;
    if (this.freeze > 0) { this.freeze--; return; }
    let ts = 1; if (this.slow > 0) { this.slow--; ts = 0.3; }
    const dt = ts / FPS; this.t += dt; if (this.t < 0) { avisar(this, FPS); return; } if (!this.marchou) { this.marchou = true; this.emit('marchar', { x: W / 2, y: 935 }); }
    this.vigiar(); const n = this.soldados.length, k0 = Math.floor(this.r() * 4); for (let k = 0; k < 4; k++) this.torre(this.torres[(k0 + k) % 4], dt); // ordem sorteada: nenhuma cor age sempre primeiro
    if (n) { const o = Math.floor(this.r() * n), p = this.r() < 0.5 ? 1 : n - 1; for (let k = 0; k < n; k++) this.soldado(this.soldados[(o + k * p) % n], dt); }
    this.voar(dt); if (this.frame % 2 === 0) { this.espalhar(); this.contornar(); }
    for (const o of this.ondas) { o.r += 900 * dt; for (const s of this.soldados) if (s.vivo && s.team === o.de && raiz(s.x - o.x, s.y - o.y) < o.r) this.cair(s, conta.atan2(s.y - o.y, s.x - o.x)); for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const i = r * COLS + c; if (this.cells[i] === o.de && raiz(ARENA.x + (c + 0.5) * CELL - o.x, ARENA.y + (r + 0.5) * CELL - o.y) < o.r) this.cells[i] = o.para; } } this.ondas = this.ondas.filter((o) => o.r < this.K.onda); this.soldados = this.soldados.filter((s) => s.vivo); // o chão de quem caiu muda de dono
  }

  torre(h, dt) {
    h.treme = Math.max(0, h.treme - dt * 5); h.st += dt; if (!h.vivo || this.over !== null) return;
    if (h.state === 'especial') { if (!h.soltou && h.st > CENA.solta) this.soltar(h); if (h.st > CENA.fim) this.setState(h, 'anda'); return; }
    this.levas(h, dt);
    const perto = this.soldados.filter((s) => s.vivo && s.team !== h.team && this.ate(s, h) < this.K.golpe.raio - 60).length; if (h.poder >= 100) { h.cheio += dt; if (perto >= (h.cheio > 3 ? 2 : this.K.golpe.alvos) && !this.torres.some((o) => o.state === 'especial')) { this.setState(h, 'especial'); h.poder = 0; h.soltou = false; this.freeze = Math.max(this.freeze, CENA.carga); this.emit('especial', { x: h.tx, y: h.ty, team: h.team }); return; } }
    if (h.state === 'ataque') { if (!h.deu && h.st > GUERRA.golpe) { h.deu = true; const a = h.mira; if (a.vivo) this.tiros.push({ fogo: true, heroi: true, team: h.team, x0: h.x + h.face * 30, y0: h.y - 70, x1: a.x + a.vx * 0.3, y1: a.y + a.vy * 0.3, t: 0, dur: 0.4, alto: 26 }); this.emit('bola', { x: h.x, y: h.y, team: h.team }); } if (h.st > 0.42) this.setState(h, 'anda'); return; }
    if ((h.cd -= dt) > 0) return; let best = null, bs = this.K.alcance; for (const s of this.soldados) if (s.vivo && s.team !== h.team) { const d = this.ate(s, h); if (d < bs) { bs = d; best = s; } }
    if (best) { h.mira = best; h.deu = false; h.cd = this.K.cad * this.rand(0.9, 1.15); h.aim = conta.atan2(best.y - h.y, best.x - h.x); h.face = best.x > h.x ? 1 : -1; this.setState(h, 'ataque'); }
  }
  levas(h, dt) { // solta a tropa
    const { tipos = TIPOS } = this.K; if ((h.leva -= dt) <= 0 && this.vivos[h.team] + h.fila.length + this.K.leva > this.K.limite) h.leva = 0; else if (h.leva <= 0) { // campo cheio: espera caber a leva inteira
      h.leva += this.K.cada * conta.pow(this.K.reforco, this.kills[h.team]); if (!h.rumo?.vivo || h.teima-- <= 0) { h.rumo = this.escolher(h.team); h.teima = this.K.teima - 1; } const { rumo } = h; for (let i = 0; i < this.K.leva; i++) h.fila.push({ t: i * this.K.passo, classe: tipos[Math.floor(this.r() * tipos.length)], rumo }); this.emit('leva', { x: h.tx, y: h.ty, team: h.team }); }
    for (const f of h.fila) f.t -= dt; while (h.fila[0]?.t <= 0) { this.nascer(h, h.fila.shift()); }
  }
  soltar(h) {
    const G = this.K.golpe; h.soltou = true; this.slow = Math.max(this.slow, 16); this.emit('solta', { x: h.tx, y: h.ty, team: h.team, raio: G.raio }); this.paint(h.tx, h.ty, G.raio * 0.8, h.team);
    for (const s of this.soldados) if (s.vivo && s.team !== h.team && this.ate(s, h) < G.raio) { const a = conta.atan2(s.y - h.ty, s.x - h.tx); s.vx += conta.cos(a) * G.empurra; s.vy += conta.sin(a) * G.empurra; this.ferir(s, h.team, this.rand(...G.dano), a); }
  }
  furia() { return clamp((this.t - this.K.furia[0]) / (this.K.furia[1] - this.K.furia[0]), 0, 1); } // com o tempo a tropa larga a briga do meio e vai toda para a torre
  ate(s, h) { return raiz(s.x - h.tx, (s.y - h.ty) * 1.25); }
  escolher(team) { // que torre a leva vai atacar: quase sempre a de um vizinho, às vezes a do outro lado
    const eu = this.torres[team], L = this.torres.filter((h) => h.vivo && h.team !== team); if (!L.length) return null; const P = L.map((h) => (1 + this.K.foco * (1 - h.hp / h.max)) / raiz(h.tx - eu.tx, h.ty - eu.ty)); let q = this.r() * P.reduce((a, b) => a + b); for (let i = 0; i < L.length; i++) if ((q -= P[i]) <= 0) return L[i]; return L.at(-1);
  }
  nascer(h, { classe, rumo }) {
    const E = this.exercitos[h.team], s = { i: E.length, team: h.team, lado: h.team, classe, rumo, x: h.tx + h.dir * 34 + this.rand(-14, 14), y: h.ty + 14, vx: h.dir * 120, vy: 0, hp: TROPA[classe].hp, cd: this.rand(0, 0.5), st: 0, state: 'anda', alvo: null, re: 0.25 + this.r() * 0.3, face: h.dir, walk: this.r() * 6, hurt: 0, vivo: true, gana: this.rand(0.92, 1.08), ousado: this.r() < this.K.ousados + (1 - this.K.ousados) * this.furia(), sai: 0.35 }; // ousado: vai direto na torre
    E.push(s); this.soldados.push(s); this.vivos[h.team]++; this.emit('sai', { x: s.x, y: s.y, team: h.team, classe });
  }

  vigiar() { // quem está atacando cada torre, e quem fica para defender
    for (const h of this.torres) {
      if (!h.vivo) { h.invasores = []; continue; } const V = this.soldados.filter((s) => s.vivo && s.team !== h.team && this.torres[s.team].vivo && this.ate(s, h) < this.K.defesa.vigia); h.invasores = V; const meus = this.soldados.filter((s) => s.vivo && s.team === h.team); if (!V.length) { for (const s of meus) s.defende = false; continue; }
      const L = meus.map((s) => [this.ate(s, h), s]).sort((a, b) => a[0] - b[0]), quer = Math.ceil(V.length * this.K.defesa.sobra); L.forEach(([d, s], i) => { const D = d < this.K.defesa.volta || i < quer; if (D && !s.defende) s.re = 0; s.defende = D; });
    }
  }
  mirar(s) { // o inimigo mais perto que dá para ver; se não tem ninguém, a torre
    const C = TROPA[s.classe], vista = s.ousado && C.alcance < 100 ? 80 - 25 * this.furia() : C.vista * (1 - 0.45 * this.furia()), olho = vista * this.K.olho; let best = null, bs = olho; s.re = this.rand(0.3, 0.6); if (s.defende) { let m = Infinity; for (const e of this.torres[s.team].invasores) { const v = raiz(e.x - s.x, e.y - s.y); if (e.vivo && v < m) { m = v; best = e; } } if (best) { s.alvo = best; return; } } if (!s.rumo?.vivo) s.rumo = this.escolher(s.team);
    for (const e of this.soldados) { if (!e.vivo || e.team === s.team) continue; const v = raiz(e.x - s.x, e.y - s.y) + (C.alcance > 100 ? this.r() * 120 : 0); if (v < bs) { bs = v; best = e; } }
    if (!best) for (const h of this.torres) if (h.vivo && h.team !== s.team && this.ate(s, h) < 230) best = h; s.alvo = best ?? s.rumo;
  }
  soldado(s, dt) {
    if (!s.vivo) return; const C = TROPA[s.classe], longe = C.alcance > 100; s.st += dt; s.cd -= dt; s.re -= dt; s.sai -= dt; s.hurt = Math.max(0, s.hurt - dt * 5); let ax = 0, ay = 0, vel = C.vel * s.gana;
    if (this.over === null && this.torres[s.team].vivo) {
      if (!s.alvo?.vivo || s.re <= 0) this.mirar(s); const a = s.alvo; if (!a) return; const T = !!a.max, dx = (T ? a.tx : a.x) - s.x, dy = (T ? a.ty : a.y) - s.y, q = raiz(dx, dy) || 1, d = T ? this.ate(s, a) - this.K.rx + 8 : q;
      if (!this.contato && !longe && !T && d < 90) { this.contato = this.t; this.emit('choque', { x: (s.x + a.x) / 2, y: (s.y + a.y) / 2 }); }
      if (s.state === 'ataque') {
        if (!s.deu && s.st > GUERRA.golpe) { s.deu = true; if (longe && (T || d > 70)) this.atirar(s, a, q); else if (T) { this.emit('lasca', { x: s.x + (dx / q) * 40, y: s.y - 40, team: s.team, a: conta.atan2(dy, dx) }); this.ferir(a, s.team, this.rand(...C.dano), 0); } else if (d < C.alcance * 1.5 || longe) this.bater(s, a, dx / q, dy / q, longe ? [9, 15] : C.dano); }
        if (s.st > 0.4) this.setState(s, 'anda');
      } else {
        if (Math.abs(dx) > 14) s.face = dx > 0 ? 1 : -1;
        const A = T ? Math.min(C.alcance, this.K.chega) : C.alcance; if (d < A && s.cd <= 0) { this.setState(s, 'ataque'); s.deu = false; s.cd = C.cad * (T ? this.K.ritmo[0] : 1) * this.rand(0.85, 1.2); } else if (d > A * 0.85) [ax, ay] = this.rumar(s, a, dx / q, dy / q, q);
      }
    }
    const k = Math.min(1, 9 * dt); s.vx += (ax * vel - s.vx) * k; s.vy += (ay * vel - s.vy) * k; s.x += s.vx * dt; s.y += s.vy * dt; s.walk += raiz(s.vx, s.vy) * dt * 0.09;
    this.cercar(s); if (this.over === null) this.pisar(s);
  }
  pisar(s) { const c = Math.floor((s.x - ARENA.x) / CELL), r = Math.floor((s.y - 4 - ARENA.y) / CELL); if (c >= 0 && c < COLS && r >= 0 && r < ROWS) this.cells[r * COLS + c] = s.team; }
  contornar() { // ninguém atravessa uma torre de pé
    for (const h of this.torres) if (h.vivo) for (const s of this.soldados) { if (s.sai > 0 && s.team === h.team) continue; const dx = (s.x - h.tx) / this.K.rx, dy = (s.y - h.ty + 12) / this.K.ry, d = raiz(dx, dy) || 0.01; if (d >= 1) continue; s.x = h.tx + (dx / d) * this.K.rx; s.y = h.ty - 12 + (dy / d) * this.K.ry; this.cercar(s); }
  }

  atirar(s, a, d) {
    const fogo = s.classe === 'mago', T = a.max ? a : null, dur = fogo ? 0.25 + d / 520 : 0.3 + d / 640, erro = T ? 30 : fogo ? 14 : 22;
    this.tiros.push({ fogo, team: s.team, torre: T, x0: s.x + s.face * 14, y0: s.y - (fogo ? 58 : 32), x1: (T ? T.tx : a.x + a.vx * dur * 0.8) + this.rand(-erro, erro), y1: (T ? T.ty - 96 : a.y + a.vy * dur * 0.8) + this.rand(-erro, erro), t: 0, dur, alto: d * (fogo ? 0.14 : 0.3) }); this.emit(fogo ? 'bola' : 'flecha', { x: s.x, y: s.y, team: s.team });
  }
  voar(dt) {
    for (const f of this.tiros) {
      f.t += dt; if (f.t < f.dur || this.over !== null) continue; f.fim = true; const dano = f.heroi ? this.K.dano : f.fogo ? TROPA.mago.dano : TROPA.arco.dano, a = conta.atan2(f.y1 - f.y0, f.x1 - f.x0);
      if (f.fogo) this.emit('fogo', { x: f.x1, y: f.y1, team: f.team }); if (f.torre) { if (!f.fogo) this.emit('lasca', { x: f.x1, y: f.y1, team: f.team, a, leve: true }); this.ferir(f.torre, f.team, this.rand(...dano) * this.K.longe, a); continue; }
      if (f.fogo) { let n = 0; for (const e of this.soldados) if (e.vivo && e.team !== f.team && n < 5) { const dx = e.x - f.x1, dy = e.y - f.y1, d = raiz(dx, dy); if (d < this.K.raio) { n++; e.vx += (dx / (d || 1)) * 240; e.vy += (dy / (d || 1)) * 240; this.ferir(e, f.team, this.rand(...dano), conta.atan2(dy, dx)); } } continue; }
      let alvo = null, bs = 32; for (const e of this.soldados) if (e.vivo && e.team !== f.team) { const d = raiz(e.x - f.x1, e.y - f.y1); if (d < bs) { bs = d; alvo = e; } } if (!alvo) continue;
      if (this.r() < TROPA[alvo.classe].flecha) this.emit('apara', { x: alvo.x, y: alvo.y - 26, leve: true }); else this.ferir(alvo, f.team, this.rand(...dano), a);
    }
    this.tiros = this.tiros.filter((f) => !f.fim && f.t < f.dur);
  }
  ferir(e, team, dano, a) {
    if (!e.vivo || this.over !== null) return; if (e.max) return this.rachar(e, team, dano);
    e.hp -= dano; e.hurt = 1; if (e.hp > 0) return; this.cair(e, a); this.encher(this.torres[team], this.K.matou);
  }
  cair(s, a) { s.vivo = false; this.vivos[s.team]--; this.emit('baixa', { x: s.x, y: s.y, team: s.team, classe: s.classe, a, face: s.face }); }
  encher(h, n) { if (!h.vivo || h.poder >= 100) return; h.poder = Math.min(100, h.poder + n); if (h.poder >= 100) { h.cheio = 0; this.emit('cheio', { x: h.x, y: h.y, team: h.team }); } }
  rachar(h, team, dano) { // a torre apanha
    if (this.torres.some((o) => o.state === 'especial')) return; // no instante de um especial nenhuma torre cai, para o golpe sempre sair
    if (!this.torres[team].vivo) return; dano *= this.K.ritmo[1] * (1 + this.K.garra[2] * clamp((this.t - this.K.garra[0]) / (this.K.garra[1] - this.K.garra[0]), 0, 1)); h.hp -= dano; h.treme = 1; this.emit('golpe', { x: h.tx, y: h.ty, team: h.team, por: team, n: Math.round(dano) }); this.encher(h, dano * this.K.apanha); if (h.hp > 0) { if (h.hp < h.max * h.marcos[0]) this.emit('racha', { x: h.tx, y: h.ty, team: h.team, resta: h.marcos.shift() }); return; }
    h.hp = 0; h.vivo = h.alive = false; h.caiu = this.t; h.fila = []; this.kills[team]++; this.emit('torrecai', { x: h.tx, y: h.ty, team: h.team, por: team }); this.ondas.push({ x: h.tx, y: h.ty, r: -180, de: h.team, para: team }); // primeiro a torre desaba; depois a onda vai derrubando os soldados que sobraram
    const V = this.torres.filter((o) => o.vivo); if (V.length === 1) this.fim(V[0]); else { this.freeze = 8; this.slow = 40; }
  }
  fim(h) { this.over = h.team; this.resumo = `Torre com ${Math.max(1, Math.round((h.hp / h.max) * 100))}% de vida`; this.slow = 45; this.freeze = 10; this.tiros = []; this.final = { x: h.x, y: h.y }; h.fila = []; h.state = 'anda'; this.emit('win', { x: h.tx, y: h.ty, team: h.team }); }
}
