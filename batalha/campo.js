// Guerra de torres no mapa grande: cada torre tem um caminho só, que leva ao centro; dos lados é tudo floresta. Os exércitos se encontram no centro, e quem toma o centro parte de lá para atacar uma torre.
import { ARENA, noMundo, conta } from './sim.js';
import { SimTorres, TORRE, TROPA } from './torres.js';

const raiz = (x, y) => Math.sqrt(x * x + y * y), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const CAMPO = {
  ...TORRE, hp: 850, alto: 245, rx: 108, ry: 56, chega: 140, limite: 32, cada: 2.4, onda: 2700, olho: 2.1,
  furia: [30, 75], garra: [15, 70, 1.4], ritmo: [0.55, 1.4], defesa: { vigia: 330, volta: 520, sobra: 1.15 },
  exercito: { primeiro: 4, cada: 9, menos: 7, vista: 0.42 }, // a tropa se junta na frente da torre e parte de uma vez para o centro. menos: com menos gente que isso ninguém sai
  centro: { vista: 330, precisa: 6, segura: 2.5, hp: 2.8, vel: 1.12 }, // toma o centro quem tem mais gente lá (pelo menos "precisa") por uns "segura" segundos; hp e vel: o embalo de quem parte do centro para o ataque
  guarda: [4, 1], solta: [55, 95], // quantos ficam de guarda em casa no começo e no fim, e entre que segundos a guarda vai diminuindo
};
export const CENTRO = { x: 870, y: 1470, r: 300 }, CAMINHO = 118, CASA = 285, FUNDO = 0.85; // a praça do meio, meia largura da estrada e a clareira de cada torre. FUNDO: as clareiras são mais largas que fundas

export class SimCampo extends SimTorres {
  constructor(seed) { noMundo(() => super(seed)); this.larg = 1740; this.grande = true; for (const h of this.torres) { h.parte = CAMPO.exercito.primeiro; h.e = 1.25; h.esc = 1; } this.dono = -1; this.conquista = [0, 0, 0, 0]; }
  step() { noMundo(() => { super.step(); if (this.t <= 0 || this.over !== null || this.frame % 6) return; for (const h of this.torres) if (h.vivo) this.partir(h); this.disputa(); }); }
  get K() { return CAMPO; }
  get nome() { return 'campo'; }
  canto(l) { const { x, y, w, h } = ARENA; return [l % 2 ? x + w - 190 : x + 190, l < 2 ? y + 480 : y + h - 150]; }
  preparar(seed) { super.preparar(seed); for (const h of this.torres) for (let i = 0; i < 4; i++) { this.nascer(h, { classe: ['escudo', 'espada', 'arco', 'mago'][i], rumo: null }); const s = this.soldados.at(-1); s.guarda = true; [s.x, s.y] = this.lugarDaGuarda(s, h); s.vx = 0; s.sai = 0; } this.events = []; }

  guardas() { const [a, b] = CAMPO.solta; return Math.round(CAMPO.guarda[0] + (CAMPO.guarda[1] - CAMPO.guarda[0]) * clamp((this.t - a) / (b - a), 0, 1)); }
  nascer(h, f) { super.nascer(h, f); const s = this.soldados.at(-1); s.posto = Math.floor(s.i % 5); s.desvio = this.rand(-1, 1); if (this.t > 0 && this.r() < 0.5 && this.soldados.filter((q) => q.guarda && q.vivo && q.team === s.team).length < this.guardas()) s.guarda = true; }
  lugarDaGuarda(s, h) { // a guarda ronda em volta da torre; o resto se junta mais à frente, na boca da estrada
    const a = conta.atan2(CENTRO.y - h.ty, CENTRO.x - h.tx) + (s.guarda ? (s.posto - 2) * 0.5 + conta.sin(this.t * 0.35 + s.posto) * 0.16 : s.desvio * 0.42), d = s.guarda ? 175 : 235 + (s.i % 4) * 32; return [h.tx + conta.cos(a) * d, h.ty + 10 + conta.sin(a) * d * 0.88];
  }
  lugarNoCentro(s) { const h = this.torres[s.team], a = conta.atan2(h.ty - CENTRO.y, h.tx - CENTRO.x) + s.desvio * 1.1, d = 55 + (s.i % 4) * 30; return [CENTRO.x + conta.cos(a) * d, CENTRO.y + conta.sin(a) * d * FUNDO]; }
  noCentro(s) { return raiz(s.x - CENTRO.x, (s.y - CENTRO.y) / FUNDO) < CENTRO.r; }

  escolher(team) { // do centro todas as torres ficam à mesma distância: quase sempre vai na mais fraca
    const L = this.torres.filter((h) => h.vivo && h.team !== team); if (!L.length) return null; const P = L.map((h) => 1 + (CAMPO.foco / 2) * (1 - h.hp / h.max)); let q = this.r() * P.reduce((a, b) => a + b); for (let i = 0; i < L.length; i++) if ((q -= P[i]) <= 0) return L[i]; return L.at(-1);
  }
  partir(h) { // todo mundo que estava reunido marcha junto para o centro
    const E = CAMPO.exercito; if (this.t < h.parte || h.invasores?.length > 2) return; const L = this.soldados.filter((s) => s.vivo && s.team === h.team && !s.guarda && !s.fase && !s.defende); if (L.length < E.menos) return;
    h.parte = this.t + E.cada * this.rand(0.85, 1.1); for (const s of L) { s.fase = 'centro'; s.alvo = null; s.re = 0; } this.emit('exercito', { x: h.tx, y: h.ty, team: h.team, para: -1, n: L.length });
  }
  disputa() { // quem tem mais gente na praça vai enchendo o círculo com a sua cor; completou, o centro é dele e a tropa parte para o ataque
    const C = CAMPO.centro, dt = 0.1, n = [0, 0, 0, 0]; for (const s of this.soldados) if (s.vivo && this.noCentro(s)) n[s.team]++; const m = n.indexOf(Math.max(...n)), total = n.reduce((a, b) => a + b); this.noMeio = n;
    for (let t = 0; t < 4; t++) this.conquista[t] = Math.max(0, this.conquista[t] + (t === m && n[m] >= C.precisa ? (dt / C.segura) * clamp((n[m] / total) * 2, 0.6, 2) : n[t] ? -dt / 14 : -dt / 5)); if (this.conquista[m] < 1) return;
    const L = this.soldados.filter((s) => s.vivo && s.team === m && s.fase === 'centro' && !s.defende && raiz(s.x - CENTRO.x, s.y - CENTRO.y) < CENTRO.r + 120); if (L.length < C.precisa) return; const rumo = this.escolher(m), novo = this.dono !== m; this.dono = m; this.conquista = [0, 0, 0, 0];
    for (const s of L) { s.fase = 'ataque'; s.rumo = rumo; s.alvo = null; s.re = 0; s.hp = Math.max(s.hp, TROPA[s.classe].hp) * C.hp; s.gana *= C.vel; } this.emit('centro', { x: CENTRO.x, y: CENTRO.y, team: m, novo }); this.emit('exercito', { x: CENTRO.x, y: CENTRO.y, team: m, para: rumo.team, n: L.length });
  }
  vigiar() { // defender vem antes: primeiro quem está em casa, depois quem está na estrada; quem já está batendo numa torre é o último a ser chamado
    if (this.frame % 4) return; const D = CAMPO.defesa; for (const h of this.torres) {
      if (!h.vivo) { h.invasores = []; continue; } const V = (h.invasores = this.soldados.filter((s) => s.vivo && s.team !== h.team && this.torres[s.team].vivo && this.ate(s, h) < D.vigia)), meus = this.soldados.filter((s) => s.vivo && s.team === h.team); if (!V.length) { for (const s of meus) s.defende = false; continue; }
      const quer = Math.ceil(V.length * D.sobra); meus.map((s) => [this.ate(s, h) + (s.alvo?.max && this.ate(s, s.alvo) < 300 ? 1500 : 0), s]).sort((a, b) => a[0] - b[0]).forEach(([d, s], i) => { const sim = d < D.volta || i < quer; if (sim && !s.defende) s.re = 0; s.defende = sim; });
    }
  }

  mirar(s) {
    if (s.defende) { super.mirar(s); return; } if (s.fase === 'ataque') { const { olho } = CAMPO; CAMPO.olho = CAMPO.exercito.vista * olho; super.mirar(s); CAMPO.olho = olho; return; }
    const h = this.torres[s.team], casa = !s.fase, meu = this.braco(s.x, s.y); let best = null, bs = casa ? 280 : CAMPO.centro.vista; s.re = this.rand(0.3, 0.6); // em casa só enfrenta quem chega perto da torre; a caminho do centro, quem estiver na frente
    for (const e of this.soldados) if (e.vivo && e.team !== s.team) { const v = raiz(e.x - s.x, e.y - s.y); if (v < bs && (casa ? this.ate(e, h) < 460 : this.vizinhos(meu, this.braco(e.x, e.y)))) { bs = v; best = e; } } s.alvo = best;
  }
  soldado(s, dt) {
    if (s.vivo && !s.defende && s.fase !== 'ataque' && this.over === null && this.torres[s.team].vivo) {
      if (s.re <= 0 || (s.alvo && !s.alvo.vivo)) this.mirar(s); if (!s.alvo) { this.andar(s, dt, ...(s.fase ? this.lugarNoCentro(s) : this.lugarDaGuarda(s, this.torres[s.team]))); return; }
    }
    super.soldado(s, dt);
  }
  andar(s, dt, x, y) { // sem inimigo por perto, vai para o seu lugar
    s.re -= dt; s.cd -= dt; s.st += dt; s.sai -= dt; s.hurt = Math.max(0, s.hurt - dt * 5); if (s.state === 'ataque' && s.st > 0.4) this.setState(s, 'anda');
    const dx = x - s.x, dy = y - s.y, d = raiz(dx, dy) || 1, vel = d > 90 ? TROPA[s.classe].vel : d > 12 ? 45 : 0, [ux, uy] = this.rumar(s, { x, y }, dx / d, dy / d, d), k = Math.min(1, 9 * dt); if (vel && Math.abs(ux) > 0.1) s.face = ux > 0 ? 1 : -1;
    s.vx += (ux * vel - s.vx) * k; s.vy += (uy * vel - s.vy) * k; s.x += s.vx * dt; s.y += s.vy * dt; s.walk += raiz(s.vx, s.vy) * dt * 0.09; this.cercar(s); if (s.fase) this.pisar(s);
  }

  rachar(h, team, dano) { if (h.hp < 170 && this.soldados.filter((s) => s.vivo && s.team !== h.team && this.ate(s, h) < 260).length < 2) return; super.rachar(h, team, dano); } // a torre só cai com inimigo na porta, nunca por uma flecha perdida

  // ---- o mapa: quatro estradas que só se encontram no centro
  braco(x, y) { return raiz(x - CENTRO.x, (y - CENTRO.y) / FUNDO) < CENTRO.r * 0.8 ? -1 : (x < CENTRO.x ? 0 : 1) + (y < CENTRO.y ? 0 : 2); } // -1: no centro; senão, em que estrada
  vizinhos(a, b) { return a === b || a < 0 || b < 0; }
  rumar(s, a, ux, uy, q) { // para ir de uma estrada a outra, só passando pelo centro
    const x = a.max ? a.tx : a.x, y = a.max ? a.ty : a.y; if (q < 60 || this.vizinhos(this.braco(s.x, s.y), this.braco(x, y))) return [ux, uy]; const X = CENTRO.x + s.desvio * 70 - s.x, Y = CENTRO.y + s.desvio * 45 - s.y, d = raiz(X, Y) || 1; return [X / d, Y / d];
  }
  contornar() { super.contornar(); for (const s of this.soldados) { const p = naTrilha(this.torres, s.x, s.y); if (p.fora > 0) { s.x = p.x; s.y = p.y; this.cercar(s); } } }
}
export function naTrilha(torres, x, y) { // quanto o ponto está fora do chão livre (negativo: dentro) e qual é o lugar livre mais perto
  let m = { fora: Infinity }; const ver = (cx, cy, r, f) => { const dx = x - cx, dy = (y - cy) / f, d = raiz(dx, dy) || 0.01; if (d - r < m.fora) m = { fora: d - r, x: cx + (dx / d) * r, y: cy + (dy / d) * r * f }; }; ver(CENTRO.x, CENTRO.y, CENTRO.r, FUNDO);
  for (const { tx, ty } of torres) { ver(tx, ty, CASA, FUNDO); const X = CENTRO.x - tx, Y = CENTRO.y - ty, u = clamp(((x - tx) * X + (y - ty) * Y) / (X * X + Y * Y), 0, 1); ver(tx + X * u, ty + Y * u, CAMINHO, 1); } return m;
}
