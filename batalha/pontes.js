// Modo "Batalha da ponte": um rio no meio, uma ponte só e uma torre de cada lado. É exército contra exército, sem herói: a torre solta a tropa,
// a tropa atravessa a ponte e derruba a torre do outro lado. De tempos em tempos sai uma investida, e torre muito ferida solta um reforço.
import { FPS, ARENA, CELL, COLS, ROWS, DEITADO } from './sim.js';
import { SimGuerra, GUERRA } from './guerra.js';
import { ABERTURA, provocar, avisar } from './provoca.js';

const eTorre = (a) => a.tx !== undefined, raiz = (x, y) => Math.sqrt(x * x + y * y), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const PONTES = {
  get hp() { return DEITADO ? 2500 : 4400; }, e: 1, rx: 88, ry: 46, // vida da torre, tamanho do desenho e, com e = 1, o chão que ela ocupa
  rio: 62, get ponte() { return DEITADO ? 140 : 190; }, // meia largura do rio e da ponte
  leva: 4, cada: 3, passo: 0.2, get limite() { return DEITADO ? 17 : 20; }, // quantos saem, a cada quantos segundos, o tempo entre um e outro, e o máximo de cada cor em campo
  investida: { primeira: 8, cada: 8, quantos: [8, 11], cresce: 0.4, vista: 0.2, hp: 1.7, vel: 1.12 }, // de tempos em tempos uma cor, alternando, solta um grupo grande. cresce: quantos a mais a cada vez; vista: o quanto eles param para brigar no caminho
  reforco: { marcos: [0.85, 0.7, 0.55, 0.4, 0.25, 0.1], quantos: [7, 9], hp: 1.35, alarme: 0.7, get guarda() { return DEITADO ? 28 : 20; } }, // com essa vida a torre abre os portões: é a chance de virar. alarme: com inimigo em volta da torre, as levas saem mais depressa; guarda: por quantos segundos o reforço fica na sua margem antes de atacar
  defesa: { perto: 230, vigia: 250, sobra: 1.2 }, // defender vem antes de atacar. perto: invasor a essa distância, o soldado de casa larga tudo; sobra: quantos defensores por invasor; vigia: inimigo a essa distância da torre chama até quem já atravessou
  ritmo: [0.55, 0.72], get garra() { return DEITADO ? [50, 95, 1.5] : [65, 115, 1.5]; }, // na torre a tropa bate mais depressa e mais fraco; entre esses segundos os golpes nela vão ficando mais fortes
  chega: 120, raio: 62, posse: 1, // de que distância arqueiro e mago acertam a torre; até onde queima a bola do mago; segundos mandando na ponte para ela mudar de cor
};
export const TROPA = { // vista: a que distância um soldado larga o caminho para brigar
  espada: { hp: 150, vel: 160, dano: [20, 30], alcance: 50, cad: 0.75, flecha: 0, corpo: 0.12, vista: 150 },
  escudo: { hp: 250, vel: 132, dano: [12, 19], alcance: 48, cad: 0.95, flecha: 0.72, corpo: 0.3, vista: 130 },
  arco: { hp: 85, vel: 135, dano: [20, 31], alcance: 290, cad: 1.7, flecha: 0, corpo: 0, vista: 290 },
  mago: { hp: 80, vel: 126, dano: [22, 34], alcance: 240, cad: 2.8, flecha: 0, corpo: 0, vista: 240 },
};
const TIPOS = Object.keys(TROPA);
// O mapa em duas medidas: u atravessa o rio (em pé, de cima para baixo; deitado, da esquerda para a direita) e v acompanha a margem.
export const mapa = () => (DEITADO ? { rio: 960, longe: 640, meio: 790 } : { rio: 1056, longe: 414, meio: 540 });
export const xy = (u, v) => (DEITADO ? [u, v] : [v, u]);

export class SimPontes extends SimGuerra {
  preparar(seed) {
    this.modo = 'pontes'; this.pontes = true; this.dupla = [this.lugar[0], this.lugar[1]]; this.warriors = []; this.squires = []; this.herois = []; this.rival = null; this.tiros = []; this.soldados = []; this.kills = [0, 0, 0, 0]; this.vivos = [0, 0, 0, 0]; this.contato = 0; this.ondas = []; const M = (this.mapa = mapa());
    this.torres = this.dupla.map((team, casa) => { // casa: 0 em cima (ou à esquerda), 1 embaixo
      const [tx, ty] = xy(M.rio + (casa ? 1 : -1) * M.longe, M.meio); return { team, lado: team, casa, e: PONTES.e, tx, ty, x: tx, y: ty, dir: casa ? -1 : 1, hp: PONTES.hp, max: PONTES.hp, vivo: true, leva: 0.15 + this.r() * 0.5, fila: [], treme: 0, marcos: [0.75, 0.5, 0.25], pede: [...PONTES.reforco.marcos] };
    });
    this.exercitos = [[], [], [], []]; this.invasores = [[], []]; this.investida = { t: PONTES.investida.primeira, casa: this.r() < 0.5 ? 0 : 1, n: 0 }; this.dona = { casa: -1, quer: -1, t: 0 }; this.t = -ABERTURA.pontes.dura; provocar(this, 'pontes', seed); // exercitos: todos que já saíram de cada torre, pela cor; dona: quem manda na ponte
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) this.cells[r * COLS + c] = this.dupla[(DEITADO ? ARENA.x + (c + 0.5) * CELL : ARENA.y + (r + 0.5) * CELL) < M.rio ? 0 : 1];
  }
  get centro() { const [x, y] = xy(this.mapa.rio, this.mapa.meio); return { x, y }; } // no fim, o campeão é quem está mais perto da ponte

  step() {
    this.events = []; this.frame++; if (this.over !== null) this.overFrames++;
    if (this.freeze > 0) { this.freeze--; return; }
    let ts = 1; if (this.slow > 0) { this.slow--; ts = 0.3; }
    const dt = ts / FPS; this.t += dt; if (this.t < 0) { avisar(this, FPS); return; } if (!this.marchou) { this.marchou = true; this.emit('marchar', this.centro); }
    if (this.over === null) { this.investir(dt); this.mandar(dt); } this.vigiar(); const n = this.soldados.length, k0 = this.r() < 0.5 ? 0 : 1; for (const k of [k0, 1 - k0]) this.torre(this.torres[k], dt); // ordem sorteada: nenhum lado age sempre primeiro
    if (n) { const o = Math.floor(this.r() * n), p = this.r() < 0.5 ? 1 : n - 1; for (let k = 0; k < n; k++) this.soldado(this.soldados[(o + k * p) % n], dt); }
    this.voar(dt); if (this.frame % 2 === 0) { this.espalhar(); this.contornar(dt * 2); }
    for (const o of this.ondas) { o.r += 900 * dt; for (const s of this.soldados) if (s.vivo && s.team === o.de && raiz(s.x - o.x, s.y - o.y) < o.r) this.cair(s, Math.atan2(s.y - o.y, s.x - o.x)); for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const i = r * COLS + c; if (this.cells[i] === o.de && raiz(ARENA.x + (c + 0.5) * CELL - o.x, ARENA.y + (r + 0.5) * CELL - o.y) < o.r) this.cells[i] = o.para; } } this.ondas = this.ondas.filter((o) => o.r < 2100); this.soldados = this.soldados.filter((s) => s.vivo); // no fim, a tropa de quem perdeu cai e o chão muda de dono
  }

  // ---- a tropa que sai ----
  investir(dt) {
    const I = this.investida, P = PONTES.investida; if ((I.t -= dt) > 0) return; I.t += P.cada; const h = this.torres[I.casa], n = Math.round(this.rand(...P.quantos) + (I.n++ >> 1) * P.cresce); I.casa = 1 - I.casa;
    this.soltar(h, n, 0.35, { investe: true }); this.emit('investida', { x: h.tx, y: h.ty, team: h.team, casa: h.casa, n });
  }
  soltar(h, n, espera, extra) { for (let i = 0; i < n; i++) h.fila.push({ t: espera + i * 0.09, classe: i % 3 === 0 ? 'escudo' : TIPOS[Math.floor(this.r() * TIPOS.length)], ...extra }); h.fila.sort((a, b) => a.t - b.t); }
  torre(h, dt) {
    h.treme = Math.max(0, h.treme - dt * 5); if (!h.vivo || this.over !== null) return;
    if ((h.leva -= dt / (this.invasores[h.casa].length > 2 ? PONTES.reforco.alarme : 1)) <= 0 && this.vivos[h.team] + h.fila.length + PONTES.leva > PONTES.limite) h.leva = 0; else if (h.leva <= 0) { // campo cheio: espera caber a leva inteira
      h.leva += PONTES.cada; for (let i = 0; i < PONTES.leva; i++) h.fila.push({ t: i * PONTES.passo, classe: TIPOS[Math.floor(this.r() * TIPOS.length)] }); this.emit('leva', { x: h.tx, y: h.ty, team: h.team, casa: h.casa, n: PONTES.leva }); }
    for (const f of h.fila) f.t -= dt; while (h.fila[0]?.t <= 0) this.nascer(h, h.fila.shift());
  }
  nascer(h, { classe, investe = false, reforco = false }) { // sai pelo portão, abre para um dos lados da torre e segue para a ponte
    const E = this.exercitos[h.team], I = PONTES.investida, g = E.length % 2 ? 1 : -1, a = this.rand(-1, 1), hp = TROPA[classe].hp * (investe ? I.hp : reforco ? PONTES.reforco.hp : 1);
    const s = { i: E.length, investe, guarda: reforco ? PONTES.reforco.guarda : 0, team: h.team, lado: h.team, casa: h.casa, margem: h.casa, ponte: -1, desvio: this.rand(-1, 1) * (PONTES.ponte - 26), posto: DEITADO ? [Math.cos(a), Math.sin(a)] : [g * Math.cos(a * 0.55), Math.sin(a * 0.55)], classe, x: h.tx + this.rand(-16, 16), y: h.ty + 16, vx: 0, vy: 0, hp, cd: this.rand(0, 0.5), st: 0, state: 'anda', alvo: null, re: 0, face: g, walk: this.r() * 6, hurt: 0, vivo: true, gana: this.rand(0.92, 1.08) * (investe ? I.vel : 1) }; // posto: de que lado da torre inimiga ele vai bater, sempre onde dá para ver
    s.rumo = DEITADO ? [h.dir, g * 0.35] : h.casa ? [g, -0.12] : [g * 0.75, 0.66]; s.sai = DEITADO ? 0.6 : h.casa ? 0.72 : 0.5; E.push(s); this.soldados.push(s); this.vivos[h.team]++; this.emit('sai', { x: s.x, y: s.y, team: h.team, classe });
  }

  // ---- quem manda na ponte ----
  mandar(dt) {
    const N = [0, 0], D = this.dona; for (const s of this.soldados) if (s.vivo && s.ponte >= 0) N[s.casa]++; const k = N[0] >= N[1] + 3 ? 0 : N[1] >= N[0] + 3 ? 1 : D.casa; if (k !== D.quer) { D.quer = k; D.t = 0; }
    if (k !== D.casa && (D.t += dt) > PONTES.posse) { D.casa = k; this.emit('ponte', { ...this.centro, team: this.dupla[k], casa: k }); }
  }

  // ---- defender primeiro, depois atacar ----
  ate(s, h) { return raiz(s.x - h.tx, (s.y - h.ty) * 1.25); }
  u(s) { return DEITADO ? s.x : s.y; }
  v(s) { return DEITADO ? s.y : s.x; }
  vigiar() { // quem passou para o nosso lado, e quem de nós cuida disso
    const Q = PONTES.defesa; for (const casa of [0, 1]) {
      const eu = this.dupla[casa], h = this.torres[casa], V = this.soldados.filter((s) => s.vivo && s.team !== eu && s.margem === casa && s.ponte < 0); this.invasores[casa] = V; const meus = this.soldados.filter((s) => s.vivo && s.team === eu); if (!V.length) { for (const s of meus) s.defende = false; continue; }
      const L = meus.map((s) => [Math.min(...V.map((e) => raiz(e.x - s.x, e.y - s.y))), s]).sort((a, b) => a[0] - b[0]), quer = Math.ceil(V.length * Q.sobra), cerco = Math.ceil(V.filter((s) => this.ate(s, h) < Q.vigia).length * Q.sobra); let n = 0; const fora = [];
      for (const [d, s] of L) { if (s.margem !== casa) { fora.push(s); continue; } const D = d < Q.perto || n < quer; if (D) n++; this.chamar(s, D); }
      for (const s of fora) { const D = n < cerco; if (D) n++; this.chamar(s, D); } // a torre em perigo chama até os que já tinham atravessado
    }
  }
  chamar(s, D) { if (D && !s.defende) s.re = 0; s.defende = D; }
  mirar(s) {
    const C = TROPA[s.classe], longe = C.alcance > 100; let best = null, bs = Infinity; s.re = this.rand(0.3, 0.6);
    if (s.defende) { for (const e of this.invasores[s.casa]) { if (!e.vivo) continue; const v = raiz(e.x - s.x, e.y - s.y); if (v < bs) { bs = v; best = e; } } if (best) { s.alvo = best; return; } }
    bs = C.vista * (s.investe ? PONTES.investida.vista : 1); for (const e of this.soldados) { if (!e.vivo || e.team === s.team || (!longe && e.margem !== s.margem && e.ponte < 0 && s.ponte < 0)) continue; const v = raiz(e.x - s.x, e.y - s.y) + (longe ? this.r() * 90 : 0); if (v < bs) { bs = v; best = e; } } // fora da ponte, espada não alcança a outra margem
    s.alvo = best ?? this.torres[1 - s.casa];
  }
  passagem(s, X, Y) { // para onde andar agora: direto, ou pela ponte quando o alvo está do outro lado
    const M = this.mapa, u = this.u(s), v = this.v(s), U = DEITADO ? X : Y, V = DEITADO ? Y : X, L = PONTES.rio, B = PONTES.ponte; if (s.ponte < 0 && u < M.rio === U < M.rio) return [X, Y];
    const vai = U > M.rio ? 1 : -1; if (s.ponte >= 0) return Math.abs(U - M.rio) < L + 10 ? [X, Y] : xy(M.rio + vai * (L + 40), clamp(v, M.meio - B + 24, M.meio + B - 24)); // já está na ponte: segue em frente
    if (Math.abs(v - M.meio) < B - 18 && Math.abs(u - M.rio) < L + 70) return xy(M.rio + vai * (L + 40), v); return xy(M.rio - vai * (L + 34), M.meio + s.desvio);
  }
  lugarDe(s, h, folga) { return [h.tx + (DEITADO ? h.dir : 1) * s.posto[0] * (PONTES.rx * h.e + folga), h.ty - 12 * h.e + (DEITADO ? 1 : h.casa ? 1 : -1) * s.posto[1] * (PONTES.ry * h.e + folga)]; } // o posto dele em volta da torre inimiga
  aVista(s, h) { return DEITADO || Math.abs(s.x - h.tx) > PONTES.rx * h.e * 0.72; } // ninguém bate escondido atrás da torre

  soldado(s, dt) {
    if (!s.vivo) return; const C = TROPA[s.classe], longe = C.alcance > 100; s.st += dt; s.cd -= dt; s.re -= dt; s.guarda -= dt; s.hurt = Math.max(0, s.hurt - dt * 5); let ax = 0, ay = 0, vel = C.vel * s.gana;
    if (this.over === null && s.sai > 0) { s.sai -= dt; [ax, ay] = s.rumo; s.face = ax > 0 ? 1 : -1; }
    else if (this.over === null) {
      if (!s.alvo?.vivo || s.re <= 0) this.mirar(s); const a = s.alvo; if (!a?.vivo) return; const T = eTorre(a), [X, Y] = T && s.guarda > 0 && s.margem === s.casa ? xy(this.mapa.rio + (s.casa ? 1 : -1) * (PONTES.rio + 60), this.mapa.meio + s.desvio) : T ? this.lugarDe(s, a, longe ? 85 : 26) : [a.x, a.y], dx = (T ? a.tx : X) - s.x, dy = (T ? a.ty : Y) - s.y, q = raiz(dx, dy) || 1, d = T ? this.ate(s, a) - PONTES.rx * a.e + 8 : q;
      if (!this.contato && !longe && !T && d < 90) { this.contato = this.t; this.emit('choque', { x: (s.x + a.x) / 2, y: (s.y + a.y) / 2 }); }
      if (s.state === 'ataque') {
        if (!s.deu && s.st > GUERRA.golpe) { s.deu = true; if (longe && (T || d > 70)) this.atirar(s, a, q); else if (T) { this.emit('lasca', { x: s.x + (dx / q) * 40, y: s.y - 40, team: s.team, a: Math.atan2(dy, dx) }); this.ferir(a, s.team, this.rand(...C.dano), 0); } else if (d < C.alcance * 1.5 || longe) this.bater(s, a, dx / q, dy / q, longe ? [9, 15] : C.dano); }
        if (s.st > 0.4) this.setState(s, 'anda');
      } else {
        const A = T ? Math.min(C.alcance, PONTES.chega) : C.alcance, ve = !T || this.aVista(s, a), [px, py] = this.passagem(s, X, Y), l = raiz(px - s.x, py - s.y) || 1, mx = d < A * 1.6 ? dx : px - s.x; if (Math.abs(mx) > 14) s.face = mx > 0 ? 1 : -1;
        if (d < A && ve && s.cd <= 0) { this.setState(s, 'ataque'); s.deu = false; s.cd = C.cad * (T ? PONTES.ritmo[0] : 1) * this.rand(0.85, 1.2); } else if ((d > A * 0.85 || !ve) && l > 6) { ax = (px - s.x) / l; ay = (py - s.y) / l; }
      }
    }
    s.quer = [ax, ay]; const k = Math.min(1, 9 * dt); s.vx += (ax * vel - s.vx) * k; s.vy += (ay * vel - s.vy) * k; s.x += s.vx * dt; s.y += s.vy * dt; s.walk += raiz(s.vx, s.vy) * dt * 0.09;
    this.cercar(s); if (this.over === null) { const c = Math.floor((s.x - ARENA.x) / CELL), r = Math.floor((s.y - 4 - ARENA.y) / CELL); if (c >= 0 && c < COLS && r >= 0 && r < ROWS) this.cells[r * COLS + c] = s.team; }
  }
  cercar(s) { // dentro da arena e fora da água: o rio só se passa pela ponte
    super.cercar(s); if (this.over !== null || s.margem === undefined) return; const M = this.mapa, L = PONTES.rio, B = PONTES.ponte, eu = DEITADO ? 'x' : 'y', ev = DEITADO ? 'y' : 'x', d = s[eu] - M.rio;
    if (Math.abs(d) >= L) { s.ponte = -1; const m = d < 0 ? 0 : 1; if (m !== s.margem && !s.passou) { s[eu] = M.rio + (s.margem ? 1 : -1) * L; return; } s.margem = m; s.passou = false; return; } // passou: veio pela ponte
    if (s.ponte < 0) { if (Math.abs(s[ev] - M.meio) >= B) { s[eu] = M.rio + (s.margem ? 1 : -1) * L; return; } s.ponte = 0; s.passou = true; }
    s[ev] = clamp(s[ev], M.meio - B + 18, M.meio + B - 18);
  }
  contornar(dt) { // ninguém atravessa uma torre de pé: dá a volta
    for (const h of this.torres) if (h.vivo) { const rx = PONTES.rx * h.e, ry = PONTES.ry * h.e; for (const s of this.soldados) {
      if (s.sai > 0 && s.casa === h.casa) continue; const dx = (s.x - h.tx) / rx, dy = (s.y - h.ty + 12 * h.e) / ry, d = raiz(dx, dy) || 0.01; if (d >= 1) continue; s.x = h.tx + (dx / d) * rx; s.y = h.ty - 12 * h.e + (dy / d) * ry;
      if (s.quer && (s.quer[0] || s.quer[1])) { const c = s.quer[0] * dy - s.quer[1] * dx, g = Math.abs(c) > 0.12 ? Math.sign(c) : s.i % 2 ? 1 : -1; s.x += (dy / d) * g * 120 * dt; s.y -= (dx / d) * g * 120 * dt; } this.cercar(s); } }
  }

  // ---- golpes ----
  atirar(s, a, d) {
    const fogo = s.classe === 'mago', T = eTorre(a) ? a : null, dur = fogo ? 0.25 + d / 520 : 0.3 + d / 640, erro = T ? 26 : fogo ? 14 : 22;
    this.tiros.push({ fogo, team: s.team, torre: T, x0: s.x + s.face * 14, y0: s.y - (fogo ? 58 : 32), x1: (T ? T.tx : a.x + a.vx * dur * 0.8) + this.rand(-erro, erro), y1: (T ? T.ty - 96 * T.e : a.y + a.vy * dur * 0.8) + this.rand(-erro, erro), t: 0, dur, alto: d * (fogo ? 0.14 : 0.3) }); this.emit(fogo ? 'bola' : 'flecha', { x: s.x, y: s.y, team: s.team });
  }
  voar(dt) {
    for (const f of this.tiros) {
      f.t += dt; if (f.t < f.dur || this.over !== null) continue; f.fim = true; const dano = f.fogo ? TROPA.mago.dano : TROPA.arco.dano, a = Math.atan2(f.y1 - f.y0, f.x1 - f.x0);
      if (f.fogo) this.emit('fogo', { x: f.x1, y: f.y1, team: f.team }); if (f.torre) { if (!f.fogo) this.emit('lasca', { x: f.x1, y: f.y1, team: f.team, a, leve: true }); this.ferir(f.torre, f.team, this.rand(...dano), a); continue; }
      if (f.fogo) { let n = 0; for (const e of this.soldados) if (e.vivo && e.team !== f.team && n < 5) { const dx = e.x - f.x1, dy = e.y - f.y1, d = raiz(dx, dy); if (d < PONTES.raio) { n++; e.vx += (dx / (d || 1)) * 200; e.vy += (dy / (d || 1)) * 200; this.ferir(e, f.team, this.rand(...dano), Math.atan2(dy, dx)); } } continue; }
      let alvo = null, bs = 34; for (const e of this.soldados) if (e.vivo && e.team !== f.team) { const d = raiz(e.x - f.x1, e.y - f.y1); if (d < bs) { bs = d; alvo = e; } } if (!alvo) continue;
      if (this.r() < TROPA[alvo.classe].flecha) this.emit('apara', { x: alvo.x, y: alvo.y - 26, leve: true }); else this.ferir(alvo, f.team, this.rand(...dano), a);
    }
    this.tiros = this.tiros.filter((f) => !f.fim && f.t < f.dur);
  }
  ferir(e, team, dano, a) { if (!e.vivo || this.over !== null) return; if (eTorre(e)) return this.rachar(e, team, dano); e.hp -= dano; e.hurt = 1; if (e.hp <= 0) this.cair(e, a); }
  cair(s, a) { s.vivo = false; this.vivos[s.team]--; this.emit('baixa', { x: s.x, y: s.y, team: s.team, classe: s.classe, a, face: s.face }); }
  rachar(h, team, dano) {
    const G = PONTES.garra, R = PONTES.reforco; dano *= PONTES.ritmo[1] * (1 + G[2] * clamp((this.t - G[0]) / (G[1] - G[0]), 0, 1)); h.hp -= dano; h.treme = 1; this.emit('golpe', { x: h.tx, y: h.ty, team: h.team, por: team, n: Math.round(dano) });
    if (h.hp > 0) { if (h.hp < h.max * h.marcos[0]) this.emit('racha', { x: h.tx, y: h.ty, team: h.team, resta: h.marcos.shift() }); if (h.hp < h.max * h.pede[0]) { const resta = h.pede.shift(), n = Math.round(this.rand(...R.quantos)); this.soltar(h, n, 0.1, { reforco: true }); this.emit('reforco', { x: h.tx, y: h.ty, team: h.team, casa: h.casa, n, resta }); } return; }
    h.hp = 0; h.vivo = false; h.caiu = this.t; h.fila = []; this.kills[team]++; this.emit('torrecai', { x: h.tx, y: h.ty, team: h.team, por: team }); this.ondas.push({ x: h.tx, y: h.ty, r: -180, de: h.team, para: team }); this.fim(this.torres[1 - h.casa]);
  }
  fim(h) {
    if (!this.soldados.some((s) => s.vivo && s.team === h.team)) this.nascer(h, { classe: 'espada' }); /* sempre sobra alguém para receber o prêmio */ this.over = h.team; this.resumo = `Torre com ${Math.max(1, Math.round((h.hp / h.max) * 100))}% de vida`; this.slow = 45; this.freeze = 10; this.tiros = []; h.fila = []; { const o = this.torres[1 - h.casa]; this.final = { x: o.tx + o.dir * 60, y: o.ty }; } /* a câmera vai para a torre que caiu, onde está a tropa campeã */ this.emit('win', { x: h.tx, y: h.ty, team: h.team });
  }
}
