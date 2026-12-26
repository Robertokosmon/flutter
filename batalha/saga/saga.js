// A saga "As 12 Casas": a lista de episódios e o projetor, que toca as cenas quadro a quadro como as outras lutas.
import { W, H, FPS, rng } from '../sim.js';
import { TEAMS, View } from '../draw.js';
import { balao } from './baloes.js';
import { montar, COR_DE, clamp, GOLD } from './diretor.js';
import { CASA1 } from './casa1.js';
import { CASA2 } from './casa2.js';
import { CASA3 } from './casa3.js';
export const EPISODIOS = { 1: CASA1, 2: CASA2, 3: CASA3 };
export const abrirSaga = (n) => montar(EPISODIOS[n] ?? CASA1);

export class FilmeSaga {
  constructor(luta, g, k = 1) { this.luta = luta; this.v = new View(g, k); this.v.T = [...TEAMS.slice(0, 4), luta.guardiao]; this.zerar(); }
  zerar() { const v = this.v; this.frame = 0; this.prox = 0; v.f = 0; v.r = rng(99); v.parts = []; v.rings = []; v.texts = []; v.shake = v.flash = 0; v.bocas = {}; this.cena = this.luta.cenas[0]; }
  achar(f) { const t = f / FPS; return this.luta.cenas.findLast((c) => c.ini <= t + 1e-6) ?? this.luta.cenas[0]; }
  step() {
    const v = this.v, dt = 1 / FPS; this.frame++; v.f++; const c = this.achar(this.frame); if (c !== this.cena) { this.cena = c; v.parts = []; v.rings = []; v.texts = []; v.shake = 0; v.bocas = {}; if (c.corte) v.flash = c.corte; }
    for (const E = this.luta.eventos; this.prox < E.length && E[this.prox].frame <= this.frame; this.prox++) this.efeito(E[this.prox]);
    for (const p of v.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.965; p.vy = p.vy * 0.965 + p.g * dt; p.life -= p.d * dt; p.rot += dt * 7; } v.parts = v.parts.filter((p) => p.life > 0);
    for (const t of v.texts) t.t += dt; v.texts = v.texts.filter((t) => t.t < t.life); for (const r of v.rings) { r.r = Math.max(0, r.r + r.v * dt); r.v *= 0.95; r.a -= dt * 2.4; } v.rings = v.rings.filter((r) => r.a > 0); v.shake *= 0.88; v.flash *= 0.86;
  }
  efeito(e) {
    const v = this.v, k = e.em?.esc ?? 1.4, y = e.y - 85 * k, de = e.de ? v.T[e.de.team] : null; switch (e.type) {
      case 'hit': { const T = v.T[e.em.team], a = Math.atan2(0, e.x - (e.de?.em(e.at ?? e.t).x ?? e.x - 1)); v.burst(e.x, y, e.crit ? 34 : 16, T.faisca ?? T.l, e.crit ? 900 : 620, { a, s: 11, t: 0.6 }); v.burst(e.x, y, e.crit ? 16 : 7, '#fff', 520, { s: 7, t: 0.35 }); v.shake = Math.max(v.shake, e.crit ? 24 : 10); if (e.crit) { v.flash = 0.3; v.rings.push({ x: e.x, y, r: 20, v: 900, a: 1, c: de?.c ?? '#fff', w: 18 }); } if (e.dano) v.text('-' + e.dano * 10, e.x, e.y - 250 * k, e.crit ? GOLD : '#fff', e.crit ? 100 : 72); break; }
      case 'block': case 'clash': v.burst((e.x + (e.de?.em(e.at ?? e.t).x ?? e.x)) / 2, y, e.type === 'clash' ? 40 : 18, '#ffe9a8', e.type === 'clash' ? 1000 : 640, { s: 9, t: 0.4 }); v.shake = Math.max(v.shake, e.type === 'clash' ? 20 : 7); if (e.type === 'clash') { v.flash = 0.35; v.rings.push({ x: e.x, y, r: 20, v: 1000, a: 1, c: '#fff', w: 16 }); } break;
      case 'racha': v.burst(e.x, y, 30, '#cfd6e2', 800, { s: 14, t: 0.8 }); v.shake = 22; v.flash = 0.25; break;
      case 'solta': { const [a, b] = e.cores ?? ['#ff8a2a', '#ffd23a']; v.shake = 34; v.flash = 0.7; for (const [c, q] of [[e.cores ? a : '#ff7a1a', 1250], [b, 900], ['#fff', 620]]) v.rings.push({ x: e.x, y, r: 20, v: q, a: 1.2, c, w: 24 }); v.burst(e.x, y, 70, a, 1200, { s: 15, t: 0.9, g: -300 }); v.burst(e.x, y, 40, b, 900, { s: 9, t: 0.8, g: -400 }); break; }
      case 'surge': v.rings.push({ x: e.x, y, r: 10, v: 700, a: 1, c: e.cor ?? '#ff9cc8', w: 16 }); v.burst(e.x, y, 26, e.cor ?? '#ff9cc8', 560, { s: 12, t: 0.7, g: 200 }); break;
      case 'esmaga': v.shake = 30; v.flash = Math.max(v.flash, 0.2); v.rings.push({ x: e.x, y: e.y, r: 20, v: 900, a: 1, c: '#ffb35a', w: 16 }); v.burst(e.x, e.y, 26, e.cor ?? '#ff8a2a', 900, { s: 11, t: 0.6 }); v.burst(e.x, e.y, 16, '#cfc4b5', 480, { s: 24, t: 0.8, g: -60, kind: 'dust' }); break;
      case 'jorro': v.shake = Math.max(v.shake, 13); v.burst(e.x, e.y, 18, '#ffb52a', 800, { s: 10, t: 0.7, g: 600 }); break;
      case 'estilhaca': v.shake = 30; v.burst(e.x, y, 46, '#a29dab', 1100, { s: 22, t: 1, g: 900 }); v.burst(e.x, y, 26, e.cor ?? '#7dff9b', 800, { s: 9, t: 0.8 }); break;
      case 'errou': v.text('Errou!', e.x, e.y, '#ffd35a', e.big ? 128 : 96); break;
      case 'raio': v.shake = Math.max(v.shake, 6); v.burst(e.x, e.y - 90, 12, '#ffe98a', 620, { s: 8, t: 0.4 }); break;
      case 'treme': v.shake = Math.max(v.shake, e.forca ?? 16); break;
      case 'brota': v.shake = Math.max(v.shake, 9); v.burst(e.x, e.y, 14, '#7dff9b', 420, { s: 8, t: 0.7, g: -200 }); break;
      case 'porta': v.shake = 20; v.burst(e.x, e.y, 26, '#cfc4b5', 420, { s: 26, t: 0.8, g: -60, kind: 'dust' }); break;
      case 'baque': v.shake = 14; v.burst(e.x, e.y, 12, '#cfc4b5', 260, { s: 22, t: 0.6, g: -60, kind: 'dust' }); break;
      case 'poeira': v.burst(e.x, e.y, 8, '#cfc4b5', 200, { s: 20, t: 0.5, g: -60, kind: 'dust' }); break;
      case 'acende': v.flash = 0.25; v.rings.push({ x: e.x, y: e.y, r: 30, v: 1100, a: 1.2, c: e.cor, w: 24 }); v.burst(e.x, e.y, 50, e.cor, 900, { s: 12, t: 1 }); break;
      case 'coracao': v.shake = Math.max(v.shake, 7); break;
    }
  }
  ir(n) { if (n < this.frame) this.zerar(); while (this.frame < n) this.step(); }
  draw() {
    const v = this.v, g = v.g, c = this.cena, T = this.frame / FPS, t = T - c.ini; g.setTransform(v.k, 0, 0, v.k, 0, 0); g.globalAlpha = 1; g.fillStyle = '#0a080e'; g.fillRect(0, 0, W, H);
    const F = this.luta.falas.filter((f) => f.cena === c && t >= f.t && t < f.t + f.dura); v.falando = {}; for (const f of F) for (const q of [].concat(f.quem)) v.falando[q] = clamp((f.t + f.dura - 0.35 - t) * 6);
    g.save(); c.desenha(v, t); g.restore(); g.setTransform(v.k, 0, 0, v.k, 0, 0); if (v.flash > 0.01) { g.globalAlpha = clamp(v.flash); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
    this.placar(c, t); for (const f of F) { const [x, y] = f.x !== undefined ? [f.x, f.y] : v.bocas[[].concat(f.quem)[0]] ?? [W / 2, 900]; balao(v, (f.b = { ...f, linhas: f.b?.linhas, larg: f.b?.larg, t: t - f.t, x, y }), COR_DE[[].concat(f.quem)[0]] ?? this.luta.guardiao); } c.frente?.(v, t);
    const fim = this.luta.total / FPS - T; if (fim < 0.3) { g.globalAlpha = 1 - fim / 0.3; g.fillStyle = '#07050c'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
  }
  placar(c, t) { // o número da casa, os degraus, a vida dos dois e o convite para comentar
    const v = this.v, g = v.g, L = this.luta, som = g.createLinearGradient(0, 0, 0, 300); som.addColorStop(0, 'rgba(7,5,12,.82)'); som.addColorStop(1, 'rgba(7,5,12,0)'); g.fillStyle = som; g.fillRect(0, 0, W, 300);
    const selo = (x, w, f) => { v.path('#f1ecf7', (g) => g.roundRect(x, 116, w, 66, 18), 8); v.path('#1d1924', (g) => g.roundRect(x + 5, 121, w - 10, 56, 14), 0); f(x + w / 2); };
    selo(44, 300, (x) => { v.label('CASA', x - 62, 151, 42, '#fff', { lw: 0.01 }); v.label(`${L.casa}/12`, x + 62, 151, 48, L.guardiao.c, { lw: 0.01 }); }); const d = Math.round(c.degrau?.(t) ?? 100 * (L.casa - 1)); selo(604, 432, (x) => { v.label(`Degrau ${d} de 1.200`, x, 151, 42, '#fff', { lw: 0.01 }); });
    if (c.vida) c.vida(t).forEach(([T, q, branco], i) => { const x = i ? 564 : 44, w = 472; v.label(T.name, i ? x + w : x, 222, 50, T.c, { align: i ? 'right' : 'left' }); v.path('#1d1924', (g) => g.roundRect(x, 250, w, 32, 9), 9); const barra = (k, cor) => { g.fillStyle = cor; const l = (w - 8) * clamp(k); g.fillRect(i ? x + w - 4 - l : x + 4, 254, l, 24); }; barra(branco, '#fff'); barra(q, q < 0.25 && v.f % 20 < 10 ? '#fff' : T.c); });
    if (c.folego) { const [k, nome, cor] = c.folego(t); v.path('#1d1924', (g) => g.roundRect(44, 292, 330, 26, 8), 7); g.fillStyle = k < 0.2 && v.f % 16 < 8 ? '#ff4354' : cor; g.fillRect(48, 296, 322 * clamp(k), 18); v.label(nome, 386, 305, 38, cor, { align: 'left' }); }
    if (c.comente !== false) { g.save(); g.translate(W / 2, 1610); v.label('Comente sua cor', -118, 0, 50, '#fff'); for (let i = 0; i < 4; i++) { const T = TEAMS[i]; g.save(); g.translate(104 + i * 70, 0 + Math.sin(v.f * 0.08 + i) * 4); g.scale(0.62, 0.62); v.shield(T); g.restore(); } g.restore(); }
  }
}
