// Modo "Batalha das pontes": um rio no meio e duas pontes. De cada lado, a torre principal com o herói e duas torres de guarda na frente.
// A principal só pode ser atacada depois que cair uma das guardas. Quando a principal cai, o exército dela cai junto e o herói pula para o chão
// e luta sozinho: se ele morre, acabou; se ele derruba a principal do outro, o outro herói também desce e os dois decidem no braço.
import { FPS, ARENA, CELL, COLS, ROWS, DEITADO } from './sim.js';
import { SimGuerra, GUERRA } from './guerra.js';
import { ABERTURA, provocar, avisar } from './provoca.js';
import { CENA } from './especial.js';

const eTorre = (a) => a.tx !== undefined; // torre de pé, com ou sem herói em cima; no chão, o herói é só um soldado muito forte
const raiz = (x, y) => Math.sqrt(x * x + y * y), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const PONTES = {
  principal: { get hp() { return DEITADO ? 1000 : 1500; }, e: 0.9, alcance: 340, cad: 1.05, dano: [14, 22], raio: 62 }, // e: tamanho do desenho; alcance, cad e dano: o tiro de quem está lá em cima
  guarda: { get hp() { return DEITADO ? 400 : 600; }, e: 0.68, alcance: 300, cad: 0.95, dano: [14, 22] },
  alto: 196, rx: 88, ry: 46, // tamanho de uma torre com e = 1: alto é onde o herói pisa; rx e ry, o chão que ela ocupa
  rio: 40, ponte: 78, // meia largura do rio e de cada ponte
  leva: 3, cada: 3.9, passo: 0.2, limite: 27, // quantos saem, a cada quantos segundos, o tempo entre um e outro, e o máximo de cada cor em campo
  investida: { primeira: 7, cada: 5.5, quantos: [7, 10], cresce: 0.7, vista: 0.3, hp: 1.5, vel: 1.12 }, // de tempos em tempos uma cor, alternando, solta um grupo grande por uma ponte só. cresce: quantos a mais a cada investida; vista: o quanto eles param para brigar no caminho
  reforco: 0.9, // cada torre perdida faz as levas de quem perdeu saírem mais depressa
  caminho: { fraca: 1.6, livre: 1.2, gente: 0.05, sorte: 0.8 }, // o que pesa na escolha da ponte: a guarda mais fraca, a guarda que já caiu, quantos inimigos e amigos estão lá, e o palpite
  defesa: { vigia: 270, sobra: 1.15 }, // quem está do lado de casa sempre defende primeiro. Com inimigo a essa distância da principal, voltam também os que já tinham atravessado, até ter esse tanto de defensor por invasor
  ritmo: [0.55, 0.72], garra: [35, 60, 2], // na torre a tropa bate mais depressa e mais fraco; entre esses segundos os golpes nela vão ficando mais fortes
  sozinho: { get hp() { return DEITADO ? 1250 : 1600; }, vel: 205, dano: [62, 92], alcance: 84, cad: 0.56, varre: 4, corpo: 0.28, flecha: 0.5, vista: 150, // o herói no chão: varre é quantos acerta num golpe só
    get couro() { return DEITADO ? 0.95 : 1.5; }, torre: 0.65, matou: 5.5, apanha: 0.05, alvos: 4, cura: 1, duelo: 1.15, cansa: [10, 0.06], // couro: quanto do golpe de um soldado ele sente; torre: quanto o golpe dele vale contra pedra; cura: o que recupera ao derrubar a principal; duelo: herói contra herói; cansa: depois de tantos segundos no chão, sente cada vez mais
    salto: 0.7, cratera: 230, dano0: [40, 80], levas: 1.5, espera: 1 }, // espera: antes disso ele não solta o especial; salto: segundos no ar; cratera e dano0: o tombo dele empurra quem está em volta; levas: o outro lado, já ganhando, solta gente mais devagar
  chega: 120, matou: 2.2, apanha: 0.05, golpe: { raio: 320, dano: [120, 200], empurra: 560, alvos: 5 }, // chega: de que distância arqueiro e mago acertam a torre; o resto: o que enche o especial do herói, e a força dele
};
export const TROPA = { // vista: a que distância um soldado larga o caminho para brigar
  espada: { hp: 150, vel: 160, dano: [20, 30], alcance: 50, cad: 0.75, flecha: 0, corpo: 0.12, vista: 150 },
  escudo: { hp: 250, vel: 132, dano: [12, 19], alcance: 48, cad: 0.95, flecha: 0.72, corpo: 0.3, vista: 130 },
  arco: { hp: 85, vel: 135, dano: [20, 31], alcance: 300, cad: 1.7, flecha: 0, corpo: 0, vista: 300 },
  mago: { hp: 80, vel: 126, dano: [22, 34], alcance: 250, cad: 2.8, flecha: 0, corpo: 0, vista: 250 },
};
const TIPOS = Object.keys(TROPA);
// O mapa em duas medidas: u atravessa o rio (em pé, de cima para baixo; deitado, da esquerda para a direita) e v acompanha a margem.
export const mapa = () => (DEITADO ? { rio: 960, longe: 765, perto: 400, meio: 780, faixas: [570, 950] } : { rio: 1043, longe: 403, perto: 250, meio: 540, faixas: [235, 845] });
export const xy = (u, v) => (DEITADO ? [u, v] : [v, u]);

export class SimPontes extends SimGuerra {
  preparar(seed) {
    this.modo = 'pontes'; this.pontes = true; this.dupla = [this.lugar[0], this.lugar[1]]; this.warriors = []; this.squires = []; this.rival = null; this.tiros = []; this.soldados = []; this.kills = [0, 0, 0, 0]; this.vivos = [0, 0, 0, 0]; this.contato = 0; this.ondas = []; const M = (this.mapa = mapa());
    const torre = (casa, faixa) => { // casa: 0 em cima (ou à esquerda), 1 embaixo; faixa: 0 ou 1, ou -1 na principal
      const team = this.dupla[casa], P = faixa < 0 ? PONTES.principal : PONTES.guarda, d = casa ? 1 : -1, [tx, ty] = xy(M.rio + d * (faixa < 0 ? M.longe : M.perto), faixa < 0 ? M.meio : M.faixas[faixa]), dir = DEITADO ? -d : faixa === 1 ? -1 : 1;
      return { id: casa * 3 + faixa + 1, team, lado: team, casa, faixa, i: 0, classe: faixa < 0 ? 'heroi' : 'arco', P, e: P.e, tx, ty, dir, x: tx, y: ty - PONTES.alto * P.e, vx: 0, vy: 0, hp: P.hp, max: P.hp, esc: faixa < 0 ? 0.75 : 0.5, vivo: true, alive: true, state: 'anda', st: 0, cd: 0.6 + this.r(), aim: dir > 0 ? 0 : Math.PI, face: dir, walk: 0, hurt: 0, poder: 0, cheio: 0, leva: 0.15 + this.r() * 0.5, fila: [], treme: 0, marcos: [0.75, 0.5, 0.25] };
    };
    this.herois = [torre(0, -1), torre(1, -1)]; this.guardas = [[torre(0, 0), torre(0, 1)], [torre(1, 0), torre(1, 1)]]; this.torres = [this.herois[0], ...this.guardas[0], this.herois[1], ...this.guardas[1]]; this.sede = [...this.herois]; this.desceu = [0, 0];
    this.exercitos = [[], [], [], []]; for (const h of this.herois) this.exercitos[h.team].push(h); this.invasores = [[], []]; this.investida = { t: PONTES.investida.primeira, casa: this.r() < 0.5 ? 0 : 1, n: 0 }; this.t = -ABERTURA.pontes.dura; provocar(this, 'pontes', seed); // exercitos: todos que já saíram de cada torre, pela cor
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) this.cells[r * COLS + c] = this.dupla[(DEITADO ? ARENA.x + (c + 0.5) * CELL : ARENA.y + (r + 0.5) * CELL) < M.rio ? 0 : 1];
  }

  step() {
    this.events = []; this.frame++; if (this.over !== null) this.overFrames++;
    if (this.freeze > 0) { this.freeze--; return; }
    let ts = 1; if (this.slow > 0) { this.slow--; ts = 0.3; }
    const dt = ts / FPS; this.t += dt; if (this.t < 0) { avisar(this, FPS); return; } if (!this.marchou) { this.marchou = true; const [x, y] = xy(this.mapa.rio, this.mapa.meio); this.emit('marchar', { x, y }); }
    if (this.over === null) this.investir(dt); this.vigiar(); const n = this.soldados.length, k0 = this.r() < 0.5 ? 0 : 3; for (let k = 0; k < 6; k++) this.torre(this.torres[(k0 + k) % 6], dt); // ordem sorteada: nenhum lado age sempre primeiro
    if (n) { const o = Math.floor(this.r() * n), p = this.r() < 0.5 ? 1 : n - 1; for (let k = 0; k < n; k++) this.soldado(this.soldados[(o + k * p) % n], dt); }
    this.voar(dt); if (this.frame % 2 === 0) { this.espalhar(); this.contornar(dt * 2); }
    for (const o of this.ondas) { o.r += 900 * dt; for (const s of this.soldados) if (s.vivo && !s.max && s.team === o.de && raiz(s.x - o.x, s.y - o.y) < o.r) this.cair(s, Math.atan2(s.y - o.y, s.x - o.x)); for (const h of this.torres) if (h.vivo && h.team === o.de && raiz(h.tx - o.x, h.ty - o.y) < o.r) { h.hp = 0; h.vivo = h.alive = false; this.emit('desaba', { x: h.tx, y: h.ty, team: h.team }); } for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const i = r * COLS + c; if (this.cells[i] === o.de && raiz(ARENA.x + (c + 0.5) * CELL - o.x, ARENA.y + (r + 0.5) * CELL - o.y) < o.r) this.cells[i] = o.para; } } this.ondas = this.ondas.filter((o) => o.r < 2100); this.soldados = this.soldados.filter((s) => s.vivo); // no fim, tudo de quem perdeu cai e o chão muda de dono
  }

  investir(dt) {
    const I = this.investida, P = PONTES.investida; if ((I.t -= dt) > 0 || this.desceu[0] || this.desceu[1] || this.herois.some((h) => h.state === 'especial')) return; I.t += P.cada; const h = this.herois[I.casa], faixa = this.caminho(I.casa), n = Math.round(this.rand(...P.quantos) + (I.n++ >> 1) * P.cresce), [x, y] = this.porta(h, faixa); I.casa = 1 - I.casa;
    for (let i = 0; i < n; i++) h.fila.push({ t: 0.35 + i * 0.09, classe: i % 3 === 0 ? 'escudo' : TIPOS[Math.floor(this.r() * TIPOS.length)], faixa, investe: true }); h.fila.sort((a, b) => a.t - b.t); this.emit('investida', { x, y, team: h.team, casa: h.casa, faixa, n });
  }
  torre(h, dt) {
    h.treme = Math.max(0, h.treme - dt * 5); h.st += dt; if (!h.vivo || this.over !== null) return; const P = h.P, principal = h.faixa < 0;
    if (h.state === 'especial') { if (!h.soltou && h.st > CENA.solta) this.soltar(h); if (h.st > CENA.fim) this.setState(h, 'anda'); return; }
    if (principal) {
      if ((h.leva -= dt) <= 0 && this.vivos[h.team] + h.fila.length + PONTES.leva > PONTES.limite) h.leva = 0; else if (h.leva <= 0) { // campo cheio: espera caber a leva inteira
        h.leva += PONTES.cada * (this.desceu[1 - h.casa] ? PONTES.sozinho.levas : PONTES.reforco ** this.kills[this.dupla[1 - h.casa]]); const faixa = this.caminho(h.casa), [x, y] = this.porta(h, faixa); for (let i = 0; i < PONTES.leva; i++) h.fila.push({ t: i * PONTES.passo, classe: TIPOS[Math.floor(this.r() * TIPOS.length)], faixa }); this.emit('leva', { x, y, team: h.team, casa: h.casa, faixa }); }
      for (const f of h.fila) f.t -= dt; while (h.fila[0]?.t <= 0) this.nascer(h, h.fila.shift());
      if (h.poder >= 100) { h.cheio += dt; const perto = this.invasores[h.casa].filter((s) => s.vivo && this.ate(s, h) < PONTES.golpe.raio - 50).length; if (perto >= (h.cheio > 6 ? 2 : PONTES.golpe.alvos) && !this.herois.some((o) => o.state === 'especial')) { this.setState(h, 'especial'); h.poder = 0; h.soltou = false; this.freeze = Math.max(this.freeze, CENA.carga); this.emit('especial', { x: h.tx, y: h.ty, team: h.team }); return; } }
    }
    if (h.state === 'ataque') { if (!h.deu && h.st > GUERRA.golpe) { h.deu = true; const a = h.mira; if (a.vivo) this.tiros.push({ fogo: principal, torreta: h, team: h.team, x0: h.x + h.face * 24, y0: h.y - (principal ? 64 : 34), x1: a.x + a.vx * 0.3, y1: a.y + a.vy * 0.3, t: 0, dur: 0.4, alto: 26 }); this.emit(principal ? 'bola' : 'flecha', { x: h.x, y: h.y, team: h.team }); } if (h.st > 0.42) this.setState(h, 'anda'); return; }
    if ((h.cd -= dt) > 0) return; let best = null, bs = P.alcance; for (const s of this.soldados) if (s.vivo && s.team !== h.team) { const d = this.ate(s, h); if (d < bs) { bs = d; best = s; } }
    if (best) { h.mira = best; h.deu = false; h.cd = P.cad * this.rand(0.9, 1.15); h.aim = Math.atan2(best.y - h.y, best.x - h.x); h.face = best.x > h.x ? 1 : -1; this.setState(h, 'ataque'); }
  }
  soltar(h) {
    const G = PONTES.golpe, x = h.tx ?? h.x, y = h.ty ?? h.y; h.soltou = true; this.slow = Math.max(this.slow, 16); this.emit('solta', { x, y, team: h.team, raio: G.raio }); this.paint(x, y, G.raio * 0.8, h.team);
    for (const s of this.soldados) if (s.vivo && s.team !== h.team && this.ate(s, h) < G.raio) { const a = Math.atan2(s.y - y, s.x - x); s.vx += Math.cos(a) * G.empurra; s.vy += Math.sin(a) * G.empurra; this.ferir(s, h.team, this.rand(...G.dano), a); }
  }
  ate(s, h) { return raiz(s.x - (h.tx ?? h.x), (s.y - (h.ty ?? h.y)) * 1.25); }
  u(s) { return DEITADO ? s.x : s.y; }
  v(s) { return DEITADO ? s.y : s.x; }
  faixaDe(s) { const { faixas: [a, b] } = this.mapa, v = this.v(s); return v < (a + b) / 2 ? 0 : 1; }
  caminho(casa) { // o melhor caminho para a leva: a ponte que leva à guarda mais fraca, com menos inimigo e mais companhia
    const C = PONTES.caminho, eu = this.dupla[casa], V = [0, 0], N = [0, 0]; for (const s of this.invasores[casa]) V[this.faixaDe(s)]++; for (const s of this.soldados) if (s.team === eu && s.margem === casa) N[this.faixaDe(s)]++; const F = [0, 1].map((k) => V[k] * PONTES.defesa.sobra - N[k]); if (Math.max(...F) > 0) return F[1] > F[0] ? 1 : 0; // invasão mal defendida: a leva sai para aquele lado
    let melhor = 0, nota = -1e9;
    for (const k of [0, 1]) { const g = this.guardas[1 - casa][k]; let q = (g.vivo ? C.fraca * (1 - g.hp / g.max) : C.fraca + C.livre) + this.r() * C.sorte; for (const s of this.soldados) if (this.faixaDe(s) === k) q += s.team === eu ? C.gente * 0.6 : -C.gente; if (q > nota) { nota = q; melhor = k; } }
    return melhor;
  }
  porta(h, faixa) { const M = this.mapa, d = h.casa ? -1 : 1; return xy(this.u({ x: h.tx, y: h.ty }) + d * (DEITADO ? 130 : 95), M.meio + (faixa ? 1 : -1) * (DEITADO ? 55 : 120)); } // onde eles aparecem: na frente da principal, já do lado que escolheram
  nascer(h, { classe, faixa, investe = false }) {
    const E = this.exercitos[h.team], [x, y] = this.porta(h, faixa), I = PONTES.investida, s = { i: E.length, investe, team: h.team, lado: h.team, casa: h.casa, margem: h.casa, faixa, ponte: -1, desvio: this.rand(-1, 1) * (PONTES.ponte - 26), classe, x: x + this.rand(-20, 20), y: y + this.rand(-12, 12), vx: 0, vy: 0, hp: TROPA[classe].hp * (investe ? I.hp : 1), cd: this.rand(0, 0.5), st: 0, state: 'anda', alvo: null, re: 0, face: h.dir, walk: this.r() * 6, hurt: 0, vivo: true, gana: this.rand(0.92, 1.08) * (investe ? I.vel : 1) };
    E.push(s); this.soldados.push(s); this.vivos[h.team]++; this.emit('sai', { x: s.x, y: s.y, team: h.team, classe });
  }

  vigiar() { // primeiro defender: quem passou para o nosso lado, e quem de nós cuida disso
    for (const casa of [0, 1]) {
      const eu = this.dupla[casa], h = this.sede[casa], V = this.soldados.filter((s) => s.vivo && s.team !== eu && s.margem === casa), P = [0, 0]; this.invasores[casa] = V; for (const s of V) P[this.faixaDe(s)]++; let n = 0; const casaL = [], fora = [];
      for (const s of this.soldados) if (s.vivo && s.team === eu) { const D = V.length > 0 && s.margem === casa && P[this.faixaDe(s)] > 0; if (D) { n++; this.chamar(s); } else { (s.margem === casa ? casaL : fora).push(s); } } // quem está no caminho deles larga tudo e defende
      const quer = Math.ceil(V.length * PONTES.defesa.sobra), perto = (L) => L.map((s) => [Math.min(...V.map((e) => raiz(e.x - s.x, e.y - s.y))), s]).sort((a, b) => a[0] - b[0]).map((x) => x[1]); let sobram = casaL; if (V.length && n < quer) { const L = perto(casaL); for (const s of L.slice(0, quer - n)) this.chamar(s); sobram = L.slice(quer - n); n += L.length - sobram.length; } for (const s of sobram) s.defende = false; // faltou gente: vem quem está do outro lado do campo
      const cerco = V.filter((s) => this.ate(s, h) < PONTES.defesa.vigia).length, falta = Math.ceil(cerco * PONTES.defesa.sobra) - n; let voltam = []; if (falta > 0) { voltam = perto(fora).slice(0, falta); for (const s of voltam) this.chamar(s); } for (const s of fora) if (!voltam.includes(s)) s.defende = false; // a principal em perigo chama até os que já tinham atravessado
    }
  }
  chamar(s) { if (!s.defende) s.re = 0; s.defende = true; }
  alvoDe(s) { const g = this.guardas[1 - s.casa][s.faixa]; return g.vivo ? g : this.sede[1 - s.casa].vivo ? this.sede[1 - s.casa] : this.herois[1 - s.casa]; } // primeiro a guarda do caminho dele; depois a principal, e o herói que pulou dela
  mirar(s) {
    const C = TROPA[s.classe], longe = C.alcance > 100; let best = null, bs = Infinity; s.re = this.rand(0.3, 0.6);
    if (s.defende) { for (const e of this.invasores[s.casa]) { if (!e.vivo) continue; const v = raiz(e.x - s.x, e.y - s.y); if (v < bs) { bs = v; best = e; } } if (best) { s.alvo = best; return; } }
    bs = C.vista * (s.investe ? PONTES.investida.vista : 1); for (const e of this.soldados) { if (!e.vivo || e.team === s.team || (!longe && e.margem !== s.margem && e.ponte < 0 && s.ponte < 0)) continue; const v = raiz(e.x - s.x, e.y - s.y) + (longe ? this.r() * 90 : 0); if (v < bs) { bs = v; best = e; } } // sem ponte no meio, espada não alcança a outra margem
    s.alvo = best ?? this.alvoDe(s);
  }
  passagem(s, X, Y) { // para onde andar agora: direto, ou pela ponte quando o alvo está do outro lado
    const M = this.mapa, u = this.u(s), v = this.v(s), U = DEITADO ? X : Y, V = DEITADO ? Y : X, L = PONTES.rio; if (s.ponte < 0 && u < M.rio === U < M.rio) return [X, Y];
    const vai = U > M.rio ? 1 : -1; if (s.ponte >= 0) return Math.abs(U - M.rio) < L + 10 ? [X, Y] : xy(M.rio + vai * (L + 40), clamp(v, M.faixas[s.ponte] - PONTES.ponte + 24, M.faixas[s.ponte] + PONTES.ponte - 24)); // já está na ponte: segue em frente
    const k = s.defende ? (Math.abs(v - M.faixas[0]) < Math.abs(v - M.faixas[1]) ? 0 : 1) : s.faixa, c = M.faixas[k]; if (Math.abs(v - c) < PONTES.ponte - 18 && Math.abs(u - M.rio) < L + 70) return xy(M.rio + vai * (L + 40), v); return xy(M.rio - vai * (L + 34), c + s.desvio);
  }
  soldado(s, dt) {
    if (!s.vivo) return; if (s.max) { this.lutar(s, dt); return; } const C = TROPA[s.classe], longe = C.alcance > 100; s.st += dt; s.cd -= dt; s.re -= dt; s.hurt = Math.max(0, s.hurt - dt * 5); let ax = 0, ay = 0, vel = C.vel * s.gana;
    if (this.over === null) {
      if (!s.alvo?.vivo || s.re <= 0) this.mirar(s); const a = s.alvo; if (!a) return; const T = eTorre(a), X = T ? a.tx : a.x, Y = T ? a.ty : a.y, dx = X - s.x, dy = Y - s.y, q = raiz(dx, dy) || 1, d = T ? this.ate(s, a) - PONTES.rx * a.e + 8 : q;
      if (!this.contato && !longe && !T && d < 90) { this.contato = this.t; this.emit('choque', { x: (s.x + a.x) / 2, y: (s.y + a.y) / 2 }); }
      if (s.state === 'ataque') {
        if (!s.deu && s.st > GUERRA.golpe) { s.deu = true; if (longe && (T || d > 70)) this.atirar(s, a, q); else if (T) { this.emit('lasca', { x: s.x + (dx / q) * 40, y: s.y - 40, team: s.team, a: Math.atan2(dy, dx) }); this.ferir(a, s.team, this.rand(...C.dano), 0); } else if (d < C.alcance * 1.5 || longe) this.bater(s, a, dx / q, dy / q, longe ? [9, 15] : C.dano); }
        if (s.st > 0.4) this.setState(s, 'anda');
      } else {
        if (Math.abs(dx) > 14) s.face = dx > 0 ? 1 : -1; const A = T ? Math.min(C.alcance, PONTES.chega) : C.alcance;
        if (d < A && s.cd <= 0) { this.setState(s, 'ataque'); s.deu = false; s.cd = C.cad * (T ? PONTES.ritmo[0] : 1) * this.rand(0.85, 1.2); } else if (d > A * 0.85) { const [px, py] = this.passagem(s, X, Y), l = raiz(px - s.x, py - s.y) || 1; ax = (px - s.x) / l; ay = (py - s.y) / l; }
      }
    }
    s.quer = [ax, ay]; const k = Math.min(1, 9 * dt); s.vx += (ax * vel - s.vx) * k; s.vy += (ay * vel - s.vy) * k; s.x += s.vx * dt; s.y += s.vy * dt; s.walk += raiz(s.vx, s.vy) * dt * 0.09;
    this.cercar(s); if (this.over === null) { const c = Math.floor((s.x - ARENA.x) / CELL), r = Math.floor((s.y - 4 - ARENA.y) / CELL); if (c >= 0 && c < COLS && r >= 0 && r < ROWS) this.cells[r * COLS + c] = s.team; }
  }
  cercar(s) { // dentro da arena e fora da água: o rio só se passa pelas pontes
    super.cercar(s); if (s.state === 'salto' || s.margem === undefined) return; const M = this.mapa, L = PONTES.rio, eu = DEITADO ? 'x' : 'y', ev = DEITADO ? 'y' : 'x', d = s[eu] - M.rio;
    if (Math.abs(d) >= L) { s.ponte = -1; const m = d < 0 ? 0 : 1; if (m !== s.margem && !s.passou) { s[eu] = M.rio + (s.margem ? 1 : -1) * L; return; } s.margem = m; s.passou = false; return; } // passou: veio por uma ponte
    if (s.ponte < 0) { const k = Math.abs(s[ev] - M.faixas[0]) < PONTES.ponte ? 0 : Math.abs(s[ev] - M.faixas[1]) < PONTES.ponte ? 1 : -1; if (k < 0) { s[eu] = M.rio + (s.margem ? 1 : -1) * L; return; } s.ponte = k; s.passou = true; }
    s[ev] = clamp(s[ev], M.faixas[s.ponte] - PONTES.ponte + 18, M.faixas[s.ponte] + PONTES.ponte - 18);
  }
  contornar(dt) { // ninguém atravessa uma torre de pé: dá a volta
    for (const h of this.torres) if (h.vivo) { const rx = PONTES.rx * h.e, ry = PONTES.ry * h.e; for (const s of this.soldados) {
      const dx = (s.x - h.tx) / rx, dy = (s.y - h.ty + 12 * h.e) / ry, d = raiz(dx, dy) || 0.01; if (d >= 1) continue; s.x = h.tx + (dx / d) * rx; s.y = h.ty - 12 * h.e + (dy / d) * ry;
      if (s.alvo !== h && s.quer && (s.quer[0] || s.quer[1])) { const c = s.quer[0] * dy - s.quer[1] * dx, g = Math.abs(c) > 0.12 ? Math.sign(c) : s.i % 2 ? 1 : -1; s.x += (dy / d) * g * 120 * dt; s.y -= (dx / d) * g * 120 * dt; } this.cercar(s); } }
  }

  atirar(s, a, d) {
    const fogo = s.classe === 'mago', T = eTorre(a) ? a : null, dur = fogo ? 0.25 + d / 520 : 0.3 + d / 640, erro = T ? 22 : fogo ? 14 : 22;
    this.tiros.push({ fogo, team: s.team, torre: T, x0: s.x + s.face * 14, y0: s.y - (fogo ? 58 : 32), x1: (T ? T.tx : a.x + a.vx * dur * 0.8) + this.rand(-erro, erro), y1: (T ? T.ty - 96 * T.e : a.y + a.vy * dur * 0.8) + this.rand(-erro, erro), t: 0, dur, alto: d * (fogo ? 0.14 : 0.3) }); this.emit(fogo ? 'bola' : 'flecha', { x: s.x, y: s.y, team: s.team });
  }
  voar(dt) {
    for (const f of this.tiros) {
      f.t += dt; if (f.t < f.dur || this.over !== null) continue; f.fim = true; const dano = f.torreta ? f.torreta.P.dano : f.fogo ? TROPA.mago.dano : TROPA.arco.dano, a = Math.atan2(f.y1 - f.y0, f.x1 - f.x0);
      if (f.fogo) this.emit('fogo', { x: f.x1, y: f.y1, team: f.team }); if (f.torre) { if (!f.fogo) this.emit('lasca', { x: f.x1, y: f.y1, team: f.team, a, leve: true }); this.ferir(f.torre, f.team, this.rand(...dano), a); continue; }
      if (f.fogo) { let n = 0; for (const e of this.soldados) if (e.vivo && e.team !== f.team && n < 5) { const dx = e.x - f.x1, dy = e.y - f.y1, d = raiz(dx, dy); if (d < PONTES.principal.raio) { n++; e.vx += (dx / (d || 1)) * 200; e.vy += (dy / (d || 1)) * 200; this.ferir(e, f.team, this.rand(...dano), Math.atan2(dy, dx)); } } continue; }
      let alvo = null, bs = 34; for (const e of this.soldados) if (e.vivo && e.team !== f.team) { const d = raiz(e.x - f.x1, e.y - f.y1); if (d < bs) { bs = d; alvo = e; } } if (!alvo) continue;
      if (this.r() < (alvo.max ? PONTES.sozinho : TROPA[alvo.classe]).flecha) this.emit('apara', { x: alvo.x, y: alvo.y - 26, leve: true }); else this.ferir(alvo, f.team, this.rand(...dano), a);
    }
    this.tiros = this.tiros.filter((f) => !f.fim && f.t < f.dur);
  }
  ferir(e, team, dano, a) {
    if (!e.vivo || this.over !== null) return; if (eTorre(e)) return this.rachar(e, team, dano); if (e.max) return this.sangrar(e, team, dano, a);
    e.hp -= dano; e.hurt = 1; if (e.hp > 0) return; this.cair(e, a); { const h = this.herois[this.dupla.indexOf(team)]; this.encher(h, eTorre(h) ? PONTES.matou : PONTES.sozinho.matou); }
  }
  cair(s, a) { s.vivo = false; this.vivos[s.team]--; this.emit('baixa', { x: s.x, y: s.y, team: s.team, classe: s.classe, a, face: s.face }); }
  encher(h, n) { if (!h.vivo || h.poder >= 100) return; h.poder = Math.min(100, h.poder + n); if (h.poder >= 100) { h.cheio = 0; this.emit('cheio', { x: h.x, y: h.y, team: h.team }); } }
  aberta(casa) { return this.guardas[casa].some((g) => !g.vivo); } // com as duas guardas de pé, ninguém toca na principal
  rachar(h, team, dano) {
    if (this.herois.some((o) => o.state === 'especial') || (h.faixa < 0 && !this.aberta(h.casa))) return; const G = PONTES.garra;
    dano *= PONTES.ritmo[1] * (1 + G[2] * clamp((this.t - G[0]) / (G[1] - G[0]), 0, 1)); h.hp -= dano; h.treme = 1; const guarda = h.faixa >= 0; this.emit('golpe', { x: h.tx, y: h.ty, team: h.team, por: team, n: Math.round(dano), id: h.id }); this.encher(this.herois[h.casa], dano * PONTES.apanha);
    if (h.hp > 0) { if (h.hp < h.max * h.marcos[0]) this.emit('racha', { x: h.tx, y: h.ty, team: h.team, guarda, resta: h.marcos.shift() }); return; }
    h.hp = 0; h.vivo = h.alive = false; h.caiu = this.t; this.kills[team]++; this.emit('torrecai', { x: h.tx, y: h.ty, team: h.team, por: team, guarda, id: h.id }); if (guarda) { this.freeze = 6; this.slow = 24; return; }
    this.ondas.push({ x: h.tx, y: h.ty, r: -180, de: h.team, para: team }); this.freeze = 8; this.slow = 40; this.descer(h, team);
  }

  descer(h, team) { // a principal caiu: no lugar dela ficam as ruínas, e o herói pula para o chão
    const S = PONTES.sozinho, c = h.casa, d = c ? -1 : 1, M = this.mapa, ruina = { ...h, fila: [] }, [x, y] = xy(this.u({ x: h.tx, y: h.ty }) + d * (DEITADO ? 175 : 130), M.meio); this.sede[c] = ruina; this.torres[this.torres.indexOf(h)] = ruina; const fraca = (k) => { const g = this.guardas[1 - c][k]; return g.vivo ? g.hp : 0; };
    Object.assign(h, { id: 6 + c, hp: S.hp, max: S.hp, vivo: true, alive: true, fila: [], treme: 0, classe: 'heroi', state: 'salto', st: 0, cd: 0.1, re: 0, alvo: null, margem: c, ponte: -1, faixa: fraca(1) < fraca(0) ? 1 : 0, desvio: 0, gana: 1, defende: false, quer: [0, 0], de: [h.x, h.ty], ate: [x, y], alto: h.ty - h.y, topo: h.ty - h.y, soltou: true, poder: Math.max(h.poder, 60), cheio: 0 });
    h.y = h.ty; delete h.tx; delete h.ty; this.desceu[c] = this.t; this.soldados.push(h); this.vivos[h.team]++; h.face = DEITADO ? d : h.dir; this.emit('pula', { x, y, team: h.team, duelo: this.desceu[1 - c] > 0 });
    const o = this.herois[1 - c]; if (this.desceu[1 - c] && o.vivo) { o.hp = Math.min(o.max, o.hp + S.hp * S.cura); this.desceu[1 - c] = this.t; o.re = 0; } // quem virou o jogo recupera fôlego para o duelo final
  }
  lutar(h, dt) { // o herói no chão: varre quem está na frente, solta o especial no meio deles e vai atrás da torre do outro
    const S = PONTES.sozinho; h.st += dt; h.cd -= dt; h.re -= dt; h.hurt = Math.max(0, h.hurt - dt * 5); let ax = 0, ay = 0;
    if (h.state === 'salto') {
      const k = Math.min(1, h.st / S.salto); h.x = h.de[0] + (h.ate[0] - h.de[0]) * k; h.y = h.de[1] + (h.ate[1] - h.de[1]) * k; h.alto = h.topo * (1 - k * k) + 300 * k * (1 - k); if (k < 1) return;
      h.alto = 0; this.setState(h, 'anda'); this.emit('pousa', { x: h.x, y: h.y, team: h.team, duelo: this.desceu[1 - h.casa] > 0 }); this.slow = Math.max(this.slow, 14); this.paint(h.x, h.y, 170, h.team);
      for (const s of this.soldados) if (s.vivo && s.team !== h.team && s.state !== 'salto') { const d = this.ate(s, h); if (d < S.cratera) { const a = Math.atan2(s.y - h.y, s.x - h.x), f = s.max ? 260 : 620; s.vx += Math.cos(a) * f; s.vy += Math.sin(a) * f; this.ferir(s, h.team, this.rand(...S.dano0), a); } } return;
    }
    if (h.state === 'especial') { if (!h.soltou && h.st > CENA.solta) this.soltar(h); if (h.st > CENA.fim) { this.setState(h, 'anda'); h.cd = 0; } }
    else if (this.over === null) {
      if (h.poder >= 100 && h.state !== 'ataque' && this.t - this.desceu[h.casa] > S.salto + S.espera) { h.cheio += dt; const L = this.soldados.filter((s) => s.vivo && s.team !== h.team && s.state !== 'salto' && this.ate(s, h) < PONTES.golpe.raio - 70); if ((L.length >= (h.cheio > 3 ? 1 : S.alvos) || L.some((s) => s.max)) && !this.herois.some((o) => o.state === 'especial')) { this.setState(h, 'especial'); h.poder = 0; h.soltou = false; h.vx = h.vy = 0; this.freeze = Math.max(this.freeze, CENA.carga); this.emit('especial', { x: h.x, y: h.y, team: h.team }); return; } }
      if (!h.alvo?.vivo || h.re <= 0) { h.re = this.rand(0.25, 0.5); let bs = S.vista; const o = this.herois[1 - h.casa]; h.alvo = this.alvoDe(h); if (!eTorre(o)) h.alvo = o; else for (const s of this.soldados) if (s.vivo && s.team !== h.team && (s.margem === h.margem || s.ponte >= 0 || h.ponte >= 0)) { const d = raiz(s.x - h.x, s.y - h.y); if (d < bs) { bs = d; h.alvo = s; } } }
      const a = h.alvo, T = eTorre(a), X = T ? a.tx : a.x, Y = T ? a.ty : a.y, dx = X - h.x, dy = Y - h.y, q = raiz(dx, dy) || 1, d = T ? this.ate(h, a) - PONTES.rx * a.e : q; if (h.state !== 'ataque') { h.aim = Math.atan2(dy, dx); if (Math.abs(dx) > 14) h.face = dx > 0 ? 1 : -1; }
      if (h.state === 'ataque') { if (!h.deu && h.st > GUERRA.golpe) { h.deu = true; this.varrer(h, S); if (T && a.vivo) { this.emit('lasca', { x: h.x + (dx / q) * 60, y: h.y - 60, team: h.team, a: h.aim }); this.ferir(a, h.team, this.rand(...S.dano) * S.torre, 0); } } if (h.st > 0.34) this.setState(h, 'anda'); }
      else if (d < S.alcance && h.cd <= 0) { this.setState(h, 'ataque'); h.deu = false; h.cd = S.cad * this.rand(0.9, 1.15); } else if (d > S.alcance * 0.8) { const [px, py] = this.passagem(h, X, Y), l = raiz(px - h.x, py - h.y) || 1; ax = (px - h.x) / l; ay = (py - h.y) / l; }
    }
    h.quer = [ax, ay]; const k = Math.min(1, 9 * dt); h.vx += (ax * S.vel - h.vx) * k; h.vy += (ay * S.vel - h.vy) * k; h.x += h.vx * dt; h.y += h.vy * dt; h.walk += raiz(h.vx, h.vy) * dt * 0.05; this.cercar(h); if (this.over === null && h.vivo) this.paint(h.x, h.y - 4, 44, h.team);
  }
  varrer(h, S) { // golpe largo do herói: pega quem estiver na frente
    let n = 0; for (const e of this.soldados) { if (!e.vivo || e.team === h.team || n >= S.varre) continue; const dx = e.x - h.x, dy = e.y - h.y, d = raiz(dx, dy) || 1; if (d < S.alcance * 1.4 && Math.cos(Math.atan2(dy, dx) - h.aim) > 0) { n++; this.bater(h, e, dx / d, dy / d, S.dano); } } this.emit('swing', { x: h.x, y: h.y, team: h.team });
  }
  bater(s, a, ux, uy, dano) {
    const C = a.max ? PONTES.sozinho : TROPA[a.classe]; if (a.state === 'salto') return; if (this.r() < C.corpo) { this.emit('apara', { x: (s.x + a.x) / 2, y: (s.y + a.y) / 2 - 28 }); return; }
    const f = s.max ? (a.max ? 330 : 300) : a.max ? 12 : 110; a.vx += ux * f; a.vy += uy * f; this.emit('toque', { x: a.x, y: a.y - 28, team: s.team, a: Math.atan2(uy, ux) }); this.ferir(a, s.team, this.rand(...dano), Math.atan2(uy, ux));
  }
  sangrar(h, team, dano, a) { // o herói no chão apanha. Soldado quase não o arranha; outro herói, sim
    if (h.state === 'salto' || h.state === 'especial') return; const S = PONTES.sozinho, o = this.herois[1 - h.casa], [folego, sobe] = S.cansa; dano *= (eTorre(o) ? S.couro : S.duelo) * (1 + Math.max(0, this.t - this.desceu[h.casa] - folego) * sobe); h.hp -= dano; h.hurt = 0.45; if (h.hp > 0) { this.encher(h, dano * (eTorre(o) ? S.apanha : S.apanha * 1.6)); return; }
    h.hp = 0; this.cair(h, a); h.alive = false; this.emit('heroicaiu', { x: h.x, y: h.y, team: h.team }); this.ondas.push({ x: h.x, y: h.y, r: 0, de: h.team, para: team }); this.fim(o);
  }
  fim(h) { // o que diz o placar: a torre que resistiu, ou o herói que sobrou
    const p = Math.max(1, Math.round((h.hp / h.max) * 100)), x = h.tx ?? h.x, y = h.ty ?? h.y; this.over = h.team; this.resumo = eTorre(h) ? `Torre com ${p}% de vida` : `Herói com ${p}% de vida`; this.slow = 45; this.freeze = 10; this.tiros = []; this.final = { x: h.x, y: h.y }; h.fila = []; h.state = 'anda'; this.emit('win', { x, y, team: h.team });
  }
}
