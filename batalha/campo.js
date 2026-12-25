// Guerra de torres no mapa grande: cada torre tem um caminho só, que leva a um círculo no centro. É tudo corpo a corpo, dentro do círculo: a cor com mais gente lá domina a catapulta, e só a catapulta derruba torre.
import { ARENA, noMundo, conta } from './sim.js';
import { SimTorres, TORRE, TROPA } from './torres.js';

const raiz = (x, y) => Math.sqrt(x * x + y * y), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const CAMPO = {
  ...TORRE, hp: 1000, alto: 245, rx: 108, ry: 56, onda: 2700, ritmo: [1, 1], garra: [0, 1, 0],
  tipos: ['espada', 'espada', 'escudo'], limite: 16, cada: 2.2, reforco: 0.9, // só quem luta de perto. limite: o máximo de cada cor em campo
  marcha: { primeiro: 0.8, cada: 4, menos: 4 }, // a tropa se junta na frente da torre e parte de uma vez para o círculo. menos: com menos gente que isso ninguém sai
  circulo: { precisa: 3, segura: 2.4, folga: 0.18 }, // domina a cor com mais gente dentro (pelo menos "precisa"): leva até "segura" segundos para encher, e é mais rápido quanto maior a folga sobre a segunda
  catapulta: { primeiro: 1.2, cada: 2.4, voo: 1.2, dano: [120, 165], raio: 190, rx: 66, ry: 40 }, // segundos até o primeiro tiro e entre um e outro, tempo da pedra no ar, estrago na torre, e até onde ela empurra quem está perto; rx e ry: o espaço que ela ocupa
};
export const CENTRO = { x: 870, y: 1470, r: 262 }, CAMINHO = 104, CASA = 285, FUNDO = 0.85; // o círculo, meia largura da estrada e a clareira de cada torre. FUNDO: círculo e clareiras são mais largos que fundos

export class SimCampo extends SimTorres {
  constructor(seed) { noMundo(() => super(seed)); this.larg = 1740; this.grande = true; for (const h of this.torres) { h.parte = CAMPO.marcha.primeiro; h.e = 1.25; h.esc = 1; h.invasores = []; } this.dono = -1; this.conquista = [0, 0, 0, 0]; this.dentro = [0, 0, 0, 0]; this.pedras = []; this.mira = null; this.tiro = 0; }
  step() { noMundo(() => { super.step(); if (this.t <= 0 || this.over !== null || this.frame % 6) return; for (const h of this.torres) if (h.vivo) this.partir(h); this.disputa(); this.atirarPedra(); }); }
  get K() { return CAMPO; }
  get nome() { return 'campo'; }
  canto(l) { const { x, y, w, h } = ARENA; return [l % 2 ? x + w - 190 : x + 190, l < 2 ? y + 480 : y + h - 150]; }
  preparar(seed) { super.preparar(seed); for (const h of this.torres) for (let i = 0; i < 6; i++) { this.nascer(h, { classe: i % 3 === 2 ? 'escudo' : 'espada', rumo: null }); const s = this.soldados.at(-1); [s.x, s.y] = this.lugarEmCasa(s, h); s.vx = 0; s.sai = 0; } this.events = []; }

  // ---- as torres só soltam gente: o herói não atira e ninguém precisa defender, porque ninguém ataca
  torre(h, dt) { h.treme = Math.max(0, h.treme - dt * 5); h.st += dt; if (h.vivo && this.over === null) this.levas(h, dt); }
  vigiar() {}
  encher() {}
  nascer(h, f) { super.nascer(h, f); const s = this.soldados.at(-1); s.desvio = this.rand(-1, 1); }

  lugarEmCasa(s, h) { const a = conta.atan2(CENTRO.y - h.ty, CENTRO.x - h.tx) + s.desvio * 0.42, d = 225 + (s.i % 3) * 34; return [h.tx + conta.cos(a) * d, h.ty + 10 + conta.sin(a) * d * 0.88]; } // na boca da estrada
  lugarNoCirculo(s) { // quem domina fecha a roda em volta da catapulta; os outros entram pelo seu lado
    const h = this.torres[s.team], a = s.team === this.dono ? s.i * 2.4 : conta.atan2(h.ty - CENTRO.y, h.tx - CENTRO.x) + s.desvio * 0.8, d = 112 + (s.i % 3) * 34; return [CENTRO.x + conta.cos(a) * d, CENTRO.y + conta.sin(a) * d * FUNDO];
  }
  noCirculo(s) { return raiz(s.x - CENTRO.x, (s.y - CENTRO.y) / FUNDO) < CENTRO.r; }

  partir(h) { // todo mundo que estava reunido marcha junto para o círculo
    const M = CAMPO.marcha; if (this.t < h.parte) return; const L = this.soldados.filter((s) => s.vivo && s.team === h.team && !s.marcha); if (L.length < M.menos) return;
    if (h.parte === M.primeiro) this.emit('exercito', { x: h.tx, y: h.ty, team: h.team, n: L.length }); h.parte = this.t + M.cada * this.rand(0.8, 1.2); for (const s of L) s.marcha = true;
  }
  disputa() { // conta quem está dentro; a cor com mais gente vai enchendo a barra, e quando completa a catapulta é dela
    const C = CAMPO.circulo, dt = 0.1, n = (this.dentro = [0, 0, 0, 0]); for (const s of this.soldados) if (s.vivo && this.noCirculo(s)) n[s.team]++; if (this.dono >= 0 && !this.torres[this.dono].vivo) this.dono = -1;
    const max = Math.max(...n), L = n.filter((k) => k === max).length === 1 && max >= C.precisa ? n.indexOf(max) : -1, vice = Math.max(...n.filter((_, t) => t !== L)); for (let t = 0; t < 4; t++) this.conquista[t] = clamp(this.conquista[t] + (t === L && t !== this.dono ? (dt / C.segura) * (0.8 + (max - vice) * C.folga) : -dt / 5), 0, 1);
    if (L < 0 || this.conquista[L] < 1 || !this.torres[L].vivo) return; this.dono = L; this.conquista = [0, 0, 0, 0]; this.mira = this.escolher(L); this.tiro = Math.max(this.tiro, this.t + CAMPO.catapulta.primeiro); this.emit('centro', { x: CENTRO.x, y: CENTRO.y, team: L });
  }
  escolher(team) { // a catapulta alcança todas: quase sempre mira na mais fraca
    const L = this.torres.filter((h) => h.vivo && h.team !== team); if (!L.length) return null; const P = L.map((h) => 1 + CAMPO.foco * (1 - h.hp / h.max)); let q = this.r() * P.reduce((a, b) => a + b); for (let i = 0; i < L.length; i++) if ((q -= P[i]) <= 0) return L[i]; return L.at(-1);
  }
  atirarPedra() {
    const K = CAMPO.catapulta, d = this.dono; for (const p of this.pedras) if (this.t >= p.cai) { p.fim = true; if (!p.h.vivo) continue; this.emit('pedrada', { x: p.h.tx, y: p.h.ty, team: p.team, para: p.h.team });
      for (const s of this.soldados) if (s.vivo && s.team === p.h.team && this.ate(s, p.h) < K.raio) { const a = conta.atan2(s.y - p.h.ty, s.x - p.h.tx); s.vx += conta.cos(a) * 420; s.vy += conta.sin(a) * 420; } this.rachar(p.h, p.team, this.rand(...K.dano)); if (this.over !== null) return; } this.pedras = this.pedras.filter((p) => !p.fim);
    if (d < 0) return; if (!this.mira?.vivo || this.mira.team === d) this.mira = this.escolher(d); if (!this.mira || this.t < this.tiro) return; this.tiro = this.t + K.cada; this.pedras.push({ h: this.mira, team: d, sai: this.t, cai: this.t + K.voo }); this.emit('catapulta', { x: CENTRO.x, y: CENTRO.y, team: d, para: this.mira.team });
  }

  mirar(s) { s.re = this.rand(0.3, 0.6); s.alvo = null; if (!this.noCirculo(s)) return; let bs = Infinity; for (const e of this.soldados) if (e.vivo && e.team !== s.team && this.noCirculo(e)) { const v = raiz(e.x - s.x, e.y - s.y); if (v < bs) { bs = v; s.alvo = e; } } } // só se luta dentro do círculo
  soldado(s, dt) {
    if (s.vivo && this.over === null && this.torres[s.team].vivo) { if (s.re <= 0 || !s.alvo?.vivo) this.mirar(s); if (!s.alvo) { this.andar(s, dt, ...(s.marcha ? this.lugarNoCirculo(s) : this.lugarEmCasa(s, this.torres[s.team]))); return; } }
    super.soldado(s, dt);
  }
  andar(s, dt, x, y) { // sem inimigo por perto, vai para o seu lugar
    s.re -= dt; s.cd -= dt; s.st += dt; s.sai -= dt; s.hurt = Math.max(0, s.hurt - dt * 5); if (s.state === 'ataque' && s.st > 0.4) this.setState(s, 'anda');
    const dx = x - s.x, dy = y - s.y, d = raiz(dx, dy) || 1, vel = d > 90 ? TROPA[s.classe].vel : d > 12 ? 45 : 0, k = Math.min(1, 9 * dt); if (vel && Math.abs(dx) > 14) s.face = dx > 0 ? 1 : -1;
    s.vx += ((dx / d) * vel - s.vx) * k; s.vy += ((dy / d) * vel - s.vy) * k; s.x += s.vx * dt; s.y += s.vy * dt; s.walk += raiz(s.vx, s.vy) * dt * 0.09; this.cercar(s); if (s.marcha) this.pisar(s);
  }
  contornar() { super.contornar(); const { rx, ry } = CAMPO.catapulta; for (const s of this.soldados) {
    const X = s.x - CENTRO.x, Y = s.y - CENTRO.y, d = raiz(X / rx, Y / ry) || 0.01; if (d < 1) { const g = s.desvio < 0 ? -2 : 2; s.x = CENTRO.x + X / d - (Y / ry / d) * g; s.y = CENTRO.y + Y / d + (X / rx / d) * g; } // ninguém pisa na catapulta
    const q = raiz(X, Y / FUNDO), R = CENTRO.r - 3; if (q < R) s.entrou = true; else if (s.entrou) { s.x = CENTRO.x + (X / q) * R; s.y = CENTRO.y + (Y / q) * R; } // quem entrou no círculo só sai morto
    const p = naTrilha([this.torres[s.team]], s.x, s.y); /* fora do círculo, só na própria estrada: ninguém dá a volta pela beirada */ if (p.fora > 0) { s.x = p.x; s.y = p.y; this.cercar(s); } } }
}
export function naTrilha(torres, x, y) { // quanto o ponto está fora do chão livre (negativo: dentro) e qual é o lugar livre mais perto
  let m = { fora: Infinity }; const ver = (cx, cy, r, f) => { const dx = x - cx, dy = (y - cy) / f, d = raiz(dx, dy) || 0.01; if (d - r < m.fora) m = { fora: d - r, x: cx + (dx / d) * r, y: cy + (dy / d) * r * f }; }; ver(CENTRO.x, CENTRO.y, CENTRO.r, FUNDO);
  for (const { tx, ty } of torres) { ver(tx, ty, CASA, FUNDO); const X = CENTRO.x - tx, Y = CENTRO.y - ty, u = clamp(((x - tx) * X + (y - ty) * Y) / (X * X + Y * Y), 0, 1); ver(tx + X * u, ty + Y * u, CAMINHO, 1); } return m;
}
