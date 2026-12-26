// Visual: lê o estado da simulação e desenha. Guerreiros, armas e escudos vêm da folha de desenhos (arte.js); o que ainda não está nela é desenhado aqui.
import { W, H, FPS, ARENA, CELL, COLS, ROWS, DEITADO, RULES, rng, noMundo } from './sim.js';
import { filmar, enquadrar, estradas, setas, bosques, pedras, eventoMapa, aVista } from './mapa.js';
import { TIPOS } from './demonios.js';
import { Arte } from './monstros.js';
import { MELHORIAS, CARTAS } from './masmorra.js';
import { CLASSES, GUERRA } from './guerra.js';
import { simbolo, aoEspecial, passar, noChao, carregando, barraPoder, medalha } from './brasoes.js';
import { soldado, emblema, CAIXA, POSES } from './exercito.js';
import { mago, chaoMagico, noAr, dueloDeRaios, eventoMagico, hudMagos } from './magia.js';
import { torres, eventoTorre, hudTorres, vidaTorres } from './castelo.js';
import { caminhos, rio, eventoPonte, passarSetas, vidaPontes, hudPontes } from './travessia.js';
import { chaoDaFila, cerca, pulo, queda, escurece, camera, comCamera, tensao, forcas, ameaca, eventoTorneio, hudTorneio, cartaz, classificacao, corpoNegro, espadaNegra, fimDoTorneio } from './justa.js';
import { eventoDuelo, passarDuelo, chaoDoDuelo, rastro, porCima, placarFinal } from './duelo.js';
import { rounds, resultado, sombraDoTexto } from './placar.js';
import { temArte, peca, guerreiro, mao } from './arte.js';
import { FESTA, comecar, objetos, coracoes, contador, calmo } from './festa.js';
let chao = null, pintado = {}; const CLARO = 1.6; // o chão desenhado (cenario/pedra.webp): a pedra comum vale 1/CLARO, para dar para clarear e escurecer
export function usarChao(imagem) { chao = imagem; pintado = {}; }
export const TEAMS = [
  { name: 'Vermelho', c: '#ff4354', l: '#ffb3b0', d: '#8e1626', floor: [74, 16, 28] },
  { name: 'Azul', c: '#3d8bff', l: '#b5d6ff', d: '#173f94', floor: [14, 40, 88] },
  { name: 'Verde', c: '#2fd873', l: '#b6ffd0', d: '#0f6a37', floor: [11, 64, 38] },
  { name: 'Amarelo', c: '#ffc928', l: '#fff0ae', d: '#966a06', floor: [88, 66, 10] },
  { name: 'Demônios', c: '#a39cb3', l: '#ded8ea', d: '#3a3645', floor: [30, 27, 37] },
  { name: 'Cavaleiro Negro', c: '#a86bff', l: '#e3d2ff', d: '#33204f', floor: [38, 18, 62], mao: '#3b3548' }, // só no torneio, onde é o guerreiro número 4
];
const PLURAL = ['Vermelhos', 'Azuis', 'Verdes', 'Amarelos'];
const INK = '#0c0a10', STEEL = '#cfd6e2', STEEL2 = '#8d97a9', SKIN = '#f0b98d', WOOD = '#7a4a26', GOLD = '#ffd35a';
const BALAO = { vida: 1.85, letra: 56, soldado: 46 };
const FONT = 'Germania One', TAU = Math.PI * 2;
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (t) => 1 - Math.pow(1 - clamp(t), 3), back = (t) => { t = clamp(t) - 1; return 1 + 2.7 * t * t * t + 1.7 * t * t; };

export class View {
  constructor(ctx, scale = 1) {
    this.g = ctx; this.k = scale; this.T = this.TEAMS = TEAMS; this.r = rng(99); this.parts = []; this.texts = []; this.rings = []; this.arcs = []; this.marks = [];
    this.shake = 0; this.flash = 0; this.banner = null; this.hp = [1, 1, 1, 1, 1]; this.f = 0; this.gain = [null, null, null, null]; this.pop = [0, 0, 0, 0, 0]; this.claws = []; this.bolts = []; this.max = [1000, 1000, 1000, 1000];
    this.lente = 1; this.gente = 1; // no mapa grande: quanto as letras crescem quando a câmera está longe, e o tamanho dos soldados
    this.noise = Array.from({ length: 4000 }, () => this.r());
    this.glow = {};
  }
  vestir(sim) { if (sim.cores && this.T === TEAMS) this.T = sim.cores.map((c) => TEAMS[c]); if (sim.negro && this.T === TEAMS) this.T = [...TEAMS.slice(0, 4), TEAMS[5]]; } // duplas: o número do guerreiro não é a cor
  id(t) { return this.T === TEAMS ? t : TEAMS.indexOf(this.T[t]); } // número do guerreiro -> cor
  alto(w, sim) { return sim.magos ? 256 : (temArte('corpo-' + this.id(w.team)) ? 228 : 205) * (w.porte ?? 1); } // altura da barra de vida
  boneco(w, sim) { if (w.porte) { const g = this.g; g.save(); g.translate(w.x, w.y); g.scale(w.porte, w.porte); g.translate(-w.x, -w.y); this.fighter(w, sim); g.restore(); return; } if (w.esc) this.heroi(w, sim); else if (sim.magos) mago(this, w, sim); else this.fighter(w, sim); }
  sprite(color) { // brilho pré-renderizado: muito mais rápido que shadowBlur
    if (this.glow[color]) return this.glow[color];
    const c = new OffscreenCanvas(128, 128), g = c.getContext('2d'), k = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    k.addColorStop(0, color + 'ff'); k.addColorStop(0.35, color + '66'); k.addColorStop(1, color + '00');
    g.fillStyle = k; g.fillRect(0, 0, 128, 128); return (this.glow[color] = c);
  }
  halo(x, y, r, color, a = 1) { const g = this.g; g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha *= a; g.drawImage(this.sprite(color), x - r, y - r, r * 2, r * 2); g.restore(); }
  burst(x, y, n, color, sp, o = {}) {
    for (let i = 0; i < n; i++) {
      const a = o.a !== undefined ? o.a + (this.r() - 0.5) * (o.spread ?? 1.4) : this.r() * TAU, v = sp * (0.25 + this.r());
      this.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.up || 0), life: 1, d: 1 / (o.t ?? 0.5) / (0.6 + this.r() * 0.8), s: (o.s ?? 6) * (0.5 + this.r()), color, g: o.g ?? 500, kind: o.kind || 'spark', rot: this.r() * 6 });
    }
  }
  text(s, x, y, color, size, o = {}) { this.texts.push({ s, x, y, color, size, t: 0, life: o.life ?? 0.9, m: o.m, vx: (this.r() - 0.5) * 60 }); }

  update(sim) { if (sim.grande) noMundo(() => { this.gente = 1.2; this.efeitos(sim); filmar(this, sim, 1 / FPS); }); else this.efeitos(sim); }
  efeitos(sim) { // efeitos visuais a partir dos eventos; roda uma vez por frame
    this.f++; this.modo = sim.modo; const dt = 1 / FPS;
    this.vestir(sim); if (sim.pontes) passarSetas(this, sim, dt); for (const e of sim.events) {
      if (sim.magos && eventoMagico(this, e, sim)) continue; if (sim.pontes && eventoPonte(this, e, sim)) continue; if (sim.grande && eventoMapa(this, e, sim)) continue; if (sim.torres && eventoTorre(this, e, sim)) continue; if (sim.negro && eventoTorneio(this, e, sim)) continue; if (sim.nivel !== undefined && eventoDuelo(this, e, sim)) continue;
      const T = this.T[e.team];
      switch (e.type) {
        case 'hit':
          this.burst(e.x, e.y, e.crit ? 26 : 14, this.T[e.victim].c, 620, { a: e.a, s: 8, t: 0.55 });
          this.burst(e.x, e.y, 8, '#ffffff', 700, { a: e.a, s: 5, t: 0.3 });
          this.text('-' + e.dmg, e.tx + Math.cos(e.a) * 45, e.ty - 235, T.c, e.crit ? 84 : 58);
          this.rings.push({ x: e.x, y: e.y, r: 10, v: e.crit ? 520 : 330, a: 1, c: '#ffffff', w: 8 });
          this.shake = Math.max(this.shake, e.crit ? 17 : 8); break;
        case 'block': case 'clash': case 'superblock': {
          const big = e.type === 'superblock';
          this.burst(e.x, e.y, big ? 34 : 20, '#fff1b0', 800, { s: 5, t: 0.4 });
          this.rings.push({ x: e.x, y: e.y, r: 14, v: big ? 700 : 380, a: 1, c: big ? '#9fe8ff' : '#fff1b0', w: big ? 14 : 7 });
          if (e.type !== 'clash') this.text('Bloqueio!', e.x, e.y - 95, '#ffffff', big ? 60 : 42, { life: 0.7 });
          this.shake = Math.max(this.shake, big ? 13 : 7); break; }
        case 'dhit': this.burst(e.x, e.y, e.crit ? 14 : 8, '#8d86a0', 480, { a: e.a, s: 8, t: 0.45 }); this.burst(e.x, e.y, 5, T.l, 560, { a: e.a, s: 5, t: 0.3 }); this.shake = Math.max(this.shake, e.crit ? 7 : 3); break;
        case 'dkill': {
          const big = e.tipo === 'fera' || e.tipo === 'chefe';
          this.burst(e.x, e.y - 40 * e.s, big ? 46 : 16, T.c, 620, { s: 9, t: 0.7 }); this.burst(e.x, e.y - 40 * e.s, big ? 24 : 8, '#4a4654', 230, { s: 26, t: 0.8, g: -120, kind: 'dust' }); this.burst(e.x, e.y - 60 * e.s, 4, '#ff2020', 420, { s: 7, t: 0.6 });
          this.rings.push({ x: e.x, y: e.y - 30, r: 12, v: big ? 900 : 420, a: 1, c: T.c, w: big ? 18 : 9 }); this.text('+' + (e.vale ?? 1), e.x, e.y - 90 * e.s, T.c, e.vale ? 170 : big ? 110 : 74, { life: e.vale ? 1.3 : 0.8 });
          this.shake = Math.max(this.shake, big ? 24 : 6); this.pop[e.team] = 1; (this.tombos ??= []).push({ tipo: e.tipo, s: e.s, x: e.x, y: e.y, a: e.a, vira: e.vira, t: 0, vida: big ? 1.3 : 0.75 }); break; }
        case 'bote': this.burst(e.x, e.y, 7, '#6b6478', 260, { s: 18, t: 0.45, g: -120, kind: 'dust' }); break;
        case 'pisa': this.burst(e.x, e.y, e.forte ? 14 : 8, '#6b6478', 340, { s: 22, t: 0.55, g: -120, kind: 'dust' }); if (e.forte || e.s > 1.2) { this.rings.push({ x: e.x, y: e.y, r: 14, v: 480, a: 0.9, c: '#ff5a3a', w: 10 }); this.shake = Math.max(this.shake, e.s > 1.2 ? 16 : 9); } break;
        case 'claw':
          this.burst(e.x, e.y, e.forte ? 20 : 9, this.T[e.victim].c, 520, { a: e.a, s: 7, t: 0.5 }); if (e.dmg) this.text('-' + e.dmg, e.tx, e.ty - 215, '#ffffff', e.forte ? 60 : 40, { life: 0.7 }); else if (e.tonto) this.text('Tonto!', e.tx, e.ty - 200, '#fff1b0', 48, { life: 0.8 });
          this.claws.push({ x: e.x, y: e.y, a: e.a, k: e.forte ? 1.7 : 1, t: 0 }); this.shake = Math.max(this.shake, e.forte ? 18 : 6); break;
        case 'raio': this.bolts.push({ p: e.pontos, c: T.l, t: 0 }); for (const [x, y] of e.pontos.slice(1)) this.burst(x, y, 6, '#fff7b0', 420, { s: 6, t: 0.35 }); this.shake = Math.max(this.shake, 7); break;
        case 'furia': this.text('Fúria', e.x, e.y - 165, GOLD, 52, { life: 0.9 }); this.burst(e.x, e.y - 40, 18, '#ff8a2a', 420, { s: 9, t: 0.6 }); break;
        case 'portal': this.burst(e.x, e.y, 10, '#ff5a2a', 330, { s: 7, t: 0.6, up: 200 }); this.burst(e.x, e.y, 6, '#4a4654', 190, { s: 20, t: 0.6, g: -120, kind: 'dust' }); break;
        case 'explode': this.burst(e.x, e.y, 20, '#ff9a2a', 620, { s: 13, t: 0.5 }); this.burst(e.x, e.y, 8, '#4a4654', 260, { s: 26, t: 0.7, g: -160, kind: 'dust' }); this.rings.push({ x: e.x, y: e.y, r: e.r * 0.35, v: e.r * 5, a: 1, c: '#ffb04a', w: 20 }); this.shake = Math.max(this.shake, 12); break;
        case 'sala': this.marks = []; this.texts = []; this.parts = []; this.rings = []; if (e.n > 1) this.banner = { s: e.chefe ? 'Chefão vale 5!' : 'Sala ' + e.n, c: e.chefe ? '#ff4354' : '#fff', t: 0, life: 1.3 }; if (e.chefe) this.shake = 24; break;
        case 'limpa': this.banner = { s: 'Sala limpa!', c: '#7dff9b', t: 0, life: 0.95 }; break;
        case 'escolha': this.pop[e.team] = 1; this.novo = { team: e.team, kind: e.kind, f: this.f }; break;
        case 'faltam': { // na reta final, conta e diz quem está na frente
          const L = this.T[e.lider], vale = e.n === 1 && e.chefe ? 'Vale 5! ' : ''; this.banner = { s: e.n > 10 ? `Faltam ${e.n}!` : e.n > 1 ? `Só mais ${e.n}!` : e.chefe ? 'Só falta o chefão!' : 'Falta só 1!', c: e.n > 10 ? '#fff' : '#ff4354', sub: e.dif === null || !L ? '' : vale + (e.dif ? `${L.name} na frente por ${e.dif}` : 'Tudo empatado!'), subC: e.dif ? L?.c : GOLD, t: 0, life: e.n > 5 || vale ? 1.6 : 1.1 }; break; }
        case 'roar': this.shake = Math.max(this.shake, 16); this.rings.push({ x: e.x, y: e.y, r: 30, v: 800, a: 1, c: '#ff2020', w: 16 }); break;
        case 'poof': this.burst(e.x, e.y - 45 * e.s, 16, '#4a4654', 260, { s: 26, t: 1, g: -200, kind: 'dust' }); this.burst(e.x, e.y - 45 * e.s, 8, '#ff2020', 420, { s: 6, t: 0.7 }); break;
        case 'charge': this.burst(e.x, e.y, 10, '#cfc4b5', 190, { s: 18, t: 0.6, g: -40, kind: 'dust' }); break;
        case 'knock': this.burst(e.x, e.y - 20, 10, '#cfc4b5', 240, { s: 14, t: 0.5, g: -40, kind: 'dust' }); break;
        case 'spawn': this.rings.push({ x: e.x, y: e.y, r: 130, v: -240, a: 1, c: e.kind === 'flag' ? '#ffffff' : GOLD, w: 6 }); break;
        case 'grab': this.burst(e.x, e.y - 30, 12, e.kind === 'flag' ? '#ffffff' : GOLD, 280, { s: 6, t: 0.5 }); break;
        case 'flag':
          this.gain[e.team] = { kind: 'heart', s: e.heal > 0 ? '+' + e.heal + ' vida' : 'Vida cheia', c: '#7dff9b', t: 0 };
          if (e.heal > 0) this.text('+' + e.heal, e.x, e.y - 140, '#7dff9b', 82, { life: 1.3 });
          this.burst(e.x, e.y - 40, 30, '#7dff9b', 260, { s: 9, t: 1, g: -320 });
          this.rings.push({ x: e.x, y: e.y - 30, r: 20, v: 360, a: 1, c: '#7dff9b', w: 12 }); break;
        case 'buff':
          this.gain[e.team] = { kind: e.kind, s: { weapon: 'Arma gigante', shield: 'Escudo x' + RULES.shieldBlocks, fury: 'Fúria' }[e.kind], c: GOLD, t: 0 };
          this.text({ weapon: 'Arma gigante', shield: 'Escudo de aço', fury: 'Fúria' }[e.kind], e.x, e.y - 165, GOLD, 56, { life: 1.2 });
          this.burst(e.x, e.y - 40, 24, GOLD, 420, { s: 8, t: 0.7 });
          this.rings.push({ x: e.x, y: e.y - 30, r: 20, v: 420, a: 1, c: GOLD, w: 12 }); break;
        case 'death':
          this.burst(e.x, e.y - 40, 70, T.c, 950, { s: 13, t: 1 }); this.burst(e.x, e.y - 40, 26, '#ffffff', 700, { s: 7, t: 0.6 });
          this.rings.push({ x: e.x, y: e.y, r: 20, v: 1100, a: 1.3, c: T.c, w: 22 });
          this.marks.push({ x: e.x, y: e.y, team: e.team, t: 0 }); this.shake = 32; this.flash = 0.55;
          this.banner = { s: sim.cores ? 'Um ' + T.name.toLowerCase() + ' caiu' : T.name + ' caiu', c: T.c, t: 0, life: 1.5 }; break;
        case 'vinganca': if (this.banner) Object.assign(this.banner, { sub: 'O parceiro quer vingança!', subC: GOLD, life: 1.9 }); this.text('Vingança!', e.x, e.y - 175, T.l, 62, { life: 1.2 }); this.burst(e.x, e.y - 40, 26, '#ff8a2a', 460, { s: 10, t: 0.8 }); this.rings.push({ x: e.x, y: e.y - 50, r: 220, v: -320, a: 1.2, c: T.c, w: 16 }); break;
        // 100 contra 100
        case 'heroi': this.shake = Math.max(this.shake, 5); break;
        case 'grito': this.shake = 15; this.berro = { ...e, t: 0 }; if (sim.torres) { for (const h of sim.pontes ? sim.herois : sim.torres) this.rings.push({ x: h.x, y: h.y - 60, r: 30, v: 520, a: 1, c: this.T[h.team].c, w: 12 }); } else if (!sim.soldados) { for (const w of sim.warriors) if (w.alive) { this.burst(w.x, w.y, 9, '#cfc4b5', 170, { s: 18, t: 0.6, g: -50, kind: 'dust' }); this.rings.push({ x: w.x, y: w.y - 40, r: 30, v: 520, a: 1, c: this.T[w.team].c, w: 12 }); } } else for (let i = 0; i < 26; i++) this.burst(...(DEITADO ? [e.x + (e.lado ? -1 : 1) * 170 + (this.r() - 0.5) * 460, 360 + i * 25] : [110 + i * 34, e.y + (this.r() - 0.5) * 300 + 20]), 1, '#cfc4b5', 90, { s: 20, t: 0.7, g: -50, kind: 'dust' }); break;
        case 'marchar': this.shake = 14; this.banner = { s: sim.pontes ? 'Às pontes!' : sim.torres ? 'Abram os portões!' : 'Avançar!', c: '#fff', t: 0, life: 0.9, y: DEITADO ? 660 : 922 }; break;
        case 'choque': this.shake = 26; this.burst(e.x, e.y - 20, 40, '#fff1b0', 900, { s: 7, t: 0.5 }); this.rings.push({ x: e.x, y: e.y, r: 20, v: 1100, a: 1, c: '#fff1b0', w: 14 }); break;
        case 'toque': this.burst(e.x, e.y, 3, T.l, 360, { a: e.a, s: 5, t: 0.25 }); break;
        case 'apara': this.burst(e.x, e.y, e.leve ? 2 : 4, '#fff1b0', 380, { s: 4, t: 0.25 }); break;
        case 'fogo': this.burst(e.x, e.y - 10, 14, '#ff9a2a', 420, { s: 10, t: 0.45 }); this.burst(e.x, e.y - 10, 5, '#4a4654', 170, { s: 20, t: 0.6, g: -160, kind: 'dust' }); this.rings.push({ x: e.x, y: e.y - 8, r: 18, v: 420, a: 0.9, c: T.c, w: 12 }); this.shake = Math.max(this.shake, 5); break;
        case 'baixa': this.burst(e.x, e.y - 30, 7, T.c, 420, { a: e.a, s: 6, t: 0.5 }); (this.quedas ??= []).push({ ...e, t: 0 }); this.pop[e.team] = Math.min(1, this.pop[e.team] + 0.35); this.shake = Math.max(this.shake, 3); break;
        case 'marco': this.banner = { s: e.n === 50 ? 'Metade do ' + T.name + ' caiu' : `${T.name}: só ${e.n}!`, c: T.c, t: 0, life: 1.4 }; this.shake = 14; break;
        case 'cheio': this.text('Poder cheio!', e.x, e.y - 175, T.l, 50, { life: 0.8 }); this.rings.push({ x: e.x, y: e.y - 50, r: 150, v: -300, a: 1, c: T.c, w: 10 }); break;
        case 'especial': aoEspecial(this, e, false); break;
        case 'solta': aoEspecial(this, e, true); break;
        case 'win': this.banner = null; this.winAt = this.f; this.winner = e.team; this.baloes = []; break;
        case 'fala': { const w = sim.exercitos ? sim.exercitos[sim.torres ? e.team : sim.dupla.indexOf(e.team)][e.i] : sim.warriors[e.team]; (this.baloes = (this.baloes ?? []).filter((b) => b.w !== w)).push({ w, s: e.s, team: e.team, t: 0, fim: e.fim && !!(sim.festa || sim.negro), dura: e.dura ?? BALAO.vida }); break; }
        case 'heroicaiu': this.burst(e.x, e.y - 40, 60, T.c, 900, { s: 12, t: 0.9 }); this.rings.push({ x: e.x, y: e.y, r: 20, v: 1000, a: 1.2, c: T.c, w: 20 }); this.shake = 28; this.flash = 0.4; this.banner = { s: `Herói ${T.name} caiu!`, c: T.c, t: 0, life: 1.5 }; break;
        case 'moedas': comecar(this, sim); break;
        case 'bau': this.shake = 12; this.burst(e.x, e.y, 14, '#cfc4b5', 260, { s: 20, t: 0.6, g: -50, kind: 'dust' }); break;
        case 'beijo': this.rings.push({ x: e.x + e.lado * 45 * sim.festa.esc, y: e.y - 110 * sim.festa.esc, r: 10, v: 620, a: 1.2, c: '#ff7ec4', w: 14 }); this.flash = 0.22; break;
      }
    }
    if (this.baloes) { for (const b of this.baloes) b.t += dt; this.baloes = this.baloes.filter((b) => b.t < b.dura && b.w.alive !== false && b.w.vivo !== false); }
    for (const w of sim.torres && !sim.pontes ? sim.torres : sim.herois ?? sim.warriors) {
      this.hp[w.team] += (w.hp / (w.max ?? RULES.hp) - this.hp[w.team]) * 0.07;
      if (!w.alive) continue;
      if (w.state === 'charge' && this.f % 3 === 0) this.burst(w.x, w.y, 1, '#cfc4b5', 60, { s: 16, t: 0.5, g: -60, kind: 'dust' });
      if (w.fury > 0 && this.f % 2 === 0) this.burst(w.x + (this.r() - 0.5) * 70, w.y - 20, 1, '#ff8a2a', 60, { s: 11, t: 0.5, g: -500 });
    }
    if (this.winAt && (this.f - this.winAt) % 5 === 0 && !(sim.negro && this.winner === 4)) { const c = this.T[this.winner]; const q = this.cam?.topo; this.burst(q ? q.x + (this.r() - 0.5) * q.w : lerp(60, W - 60, this.r()), q ? q.y : ARENA.y + 5, 3, [c.c, c.l, GOLD][this.f % 3], 160, { s: 13, t: 2.4, g: 420, kind: 'paper' }); }
    for (const p of this.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.965; p.vy = p.vy * 0.965 + p.g * dt; p.life -= p.d * dt; p.rot += dt * 7; }
    this.parts = this.parts.filter((p) => p.life > 0);
    for (const t of this.texts) t.t += dt; this.texts = this.texts.filter((t) => t.t < t.life);
    for (const r of this.rings) { r.r = Math.max(0, r.r + r.v * dt); r.v *= 0.95; r.a -= dt * 2.4; } this.rings = this.rings.filter((r) => r.a > 0);
    for (const m of this.marks) m.t += dt;
    if (this.berro && (this.berro.t += dt) > 0.95) this.berro = null;
    if (this.tombos) { for (const q of this.tombos) q.t += dt; this.tombos = this.tombos.filter((q) => q.t < q.vida); }
    if (this.quedas) { for (const q of this.quedas) { q.t += dt; if (q.t >= 0.45) this.tombar(q); } this.quedas = this.quedas.filter((q) => q.t < 0.45); }
    if (this.setas && sim.grande) { for (const s of this.setas) s.t += dt; this.setas = this.setas.filter((s) => s.t < s.dura); }
    for (const b of this.bolts) b.t += dt; this.bolts = this.bolts.filter((b) => b.t < 0.24);
    passar(this, dt); for (const c of this.claws) c.t += dt; this.claws = this.claws.filter((c) => c.t < 0.28); this.pop = this.pop.map((p) => p * 0.88);
    this.gain.forEach((n, i) => { if (n && (n.t += dt) > 1.8) this.gain[i] = null; });
    if (this.banner && (this.banner.t += dt) > this.banner.life) this.banner = null;
    if (sim.negro) camera(this, sim); if (sim.nivel !== undefined) passarDuelo(this, sim, dt); this.shake *= 0.88; this.flash *= 0.86;
  }

  path(fill, fn, lw = 7) { const g = this.g; g.beginPath(); fn(g); g.closePath(); g.lineJoin = 'round'; if (lw) { g.lineWidth = lw; g.strokeStyle = INK; g.stroke(); } g.fillStyle = fill; g.fill(); }

  lajes(t) { // o desenho do chão tingido com a cor de quem domina; fica guardado para os outros rounds
    if (pintado.larg !== ARENA.w) pintado = { larg: ARENA.w }; if (pintado[t]) return pintado[t];
    const { w, h } = ARENA, c = (pintado[t] = new OffscreenCanvas(w, h)), g = c.getContext('2d'), [a, b] = DEITADO ? [chao.width, chao.height] : [chao.height, chao.width], s = Math.max(w / a, h / b);
    g.fillStyle = `rgb(${TEAMS[t].floor.map((f) => Math.min(255, f * CLARO) | 0)})`; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'multiply'; g.translate(w / 2, h / 2); if (!DEITADO) g.rotate(Math.PI / 2); g.scale(s, s); g.drawImage(chao, -chao.width / 2, -chao.height / 2); return c; // em pé, a imagem vira de lado para caber inteira
  }
  floor(sim) { // chão em cache: só as lajes que mudaram de dono são redesenhadas
    const { x, y, w, h } = ARENA, C = sim.cells;
    if (!this.tiles) {
      this.tiles = new OffscreenCanvas(w, h); this.base = new OffscreenCanvas(w, h); this.own = new Int8Array(C.length).fill(-1);
      this.vig = new OffscreenCanvas(w, h); const g = this.vig.getContext('2d'), v = g.createRadialGradient(w / 2, h / 2, 380, w / 2, h / 2, DEITADO ? 1080 : 850);
      v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.5)'); g.fillStyle = v; g.fillRect(0, 0, w, h);
    }
    if (sim.soldados && this.own[0] >= 0 && this.f % 4) { this.g.drawImage(this.base, x, y); return; } // muita gente andando: o chão atualiza 15 vezes por segundo
    const t = this.tiles.getContext('2d'); let changed = false;
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const i = r * COLS + c; if (this.own[i] === C[i]) continue; this.own[i] = C[i]; changed = true;
      const o = r >> 1 & 1, X = c * CELL, Y = r * CELL; if (chao) { t.drawImage(this.lajes(C[i]), X, Y, CELL, CELL, X, Y, CELL, CELL); continue; } const f = TEAMS[C[i]].floor, k = 0.86 + this.noise[(r >> 1) * COLS + ((c + o) >> 1)] * 0.3; // lajes de pedra 2x2
      t.fillStyle = `rgb(${f[0] * k | 0},${f[1] * k | 0},${f[2] * k | 0})`; t.fillRect(X, Y, CELL, CELL); t.fillStyle = 'rgba(0,0,0,.22)';
      t.fillRect(X, r % 2 ? Y + CELL - 1.5 : Y, CELL, 1.5); t.fillRect((c + o) % 2 ? X + CELL - 1.5 : X, Y, 1.5, CELL);
    }
    if (changed) {
      const g = this.base.getContext('2d'); g.drawImage(this.tiles, 0, 0);
      // fronteiras acesas entre as cores
      const P = TEAMS.map(() => new Path2D()), n = 3;
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
        const a = C[r * COLS + c], X = c * CELL, Y = r * CELL;
        if (c + 1 < COLS) { const b = C[r * COLS + c + 1]; if (b !== a) { P[a].moveTo(X + CELL - n, Y); P[a].lineTo(X + CELL - n, Y + CELL); P[b].moveTo(X + CELL + n, Y); P[b].lineTo(X + CELL + n, Y + CELL); } }
        if (r + 1 < ROWS) { const b = C[(r + 1) * COLS + c]; if (b !== a) { P[a].moveTo(X, Y + CELL - n); P[a].lineTo(X + CELL, Y + CELL - n); P[b].moveTo(X, Y + CELL + n); P[b].lineTo(X + CELL, Y + CELL + n); } }
      }
      g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'square';
      P.forEach((p, i) => { g.strokeStyle = TEAMS[i].c; g.globalAlpha = 0.14; g.lineWidth = 20; g.stroke(p); g.globalAlpha = 0.95; g.lineWidth = 4; g.stroke(p); });
      g.restore(); g.drawImage(this.vig, 0, 0);
    }
    this.g.drawImage(this.base, x, y);
  }
  walls() {
    const g = this.g, { x, y, w, h } = ARENA; g.lineJoin = 'round';
    g.strokeStyle = '#17141d'; g.lineWidth = 34; g.strokeRect(x - 15, y - 15, w + 30, h + 30);
    g.strokeStyle = '#4c4657'; g.lineWidth = 22; g.strokeRect(x - 15, y - 15, w + 30, h + 30);
    g.strokeStyle = '#17141d'; g.lineWidth = 4; g.beginPath();
    for (let i = x; i < x + w; i += 66) { g.moveTo(i, y - 26); g.lineTo(i, y - 4); g.moveTo(i + 33, y + h + 4); g.lineTo(i + 33, y + h + 26); }
    for (let i = y; i < y + h; i += 66) { g.moveTo(x - 26, i); g.lineTo(x - 4, i); g.moveTo(x + w + 4, i + 33); g.lineTo(x + w + 26, i + 33); } g.stroke();
  }

  // ---- peças dos guerreiros (origem do corpo = pés; arma e escudo = mão) ----
  body(team, T, run, hurt) {
    const g = this.g, s = Math.sin(run), leg = (dx, k) => this.path('#2b2733', (g) => g.roundRect(dx - 13, -30 - Math.max(0, k) * 12, 26, 30, 8));
    if (temArte('corpo-' + team)) guerreiro(g, team, run); else if (team === 5) corpoNegro(this, T, run); else {
    leg(-19, s); leg(19, -s);
    this.path(T.d, (g) => { g.moveTo(-30, -88); g.quadraticCurveTo(-66, -40, -52 - s * 6, -14); g.lineTo(-14, -22); g.lineTo(0, -80); }); // capa
    this.path(T.c, (g) => { g.moveTo(-34, -92); g.quadraticCurveTo(0, -108, 34, -92); g.lineTo(38, -28); g.quadraticCurveTo(0, -14, -38, -28); }); // túnica
    g.fillStyle = T.d; g.fillRect(-37, -48, 74, 12); g.fillStyle = GOLD; g.fillRect(-2, -51, 19, 18);
    g.save(); g.translate(5, -116);
    if (team === 0) { // viking: elmo com chifres e barba
      this.path('#f3ead8', (g) => { g.moveTo(-34, -14); g.quadraticCurveTo(-68, -22, -58, -62); g.quadraticCurveTo(-44, -36, -24, -32); });
      this.path('#f3ead8', (g) => { g.moveTo(34, -14); g.quadraticCurveTo(68, -22, 58, -62); g.quadraticCurveTo(44, -36, 24, -32); });
      this.path(SKIN, (g) => g.roundRect(-34, -26, 68, 52, 20));
      this.path('#d9622b', (g) => { g.moveTo(-35, 0); g.quadraticCurveTo(0, 12, 36, 0); g.quadraticCurveTo(38, 40, 8, 54); g.quadraticCurveTo(-36, 40, -35, 0); });
      this.path(STEEL2, (g) => { g.moveTo(-38, -10); g.quadraticCurveTo(-36, -52, 0, -52); g.quadraticCurveTo(36, -52, 38, -10); }); g.fillStyle = GOLD; g.fillRect(-37, -19, 74, 8);
      this.eyes(6, -3, 13);
    } else if (team === 1) { // cavaleiro: elmo fechado e penacho
      this.path(T.c, (g) => { g.moveTo(-4, -44); g.quadraticCurveTo(-10, -84, -52, -70); g.quadraticCurveTo(-66, -44, -42, -26); g.quadraticCurveTo(-30, -48, -4, -44); });
      this.path(STEEL, (g) => { g.moveTo(-36, 22); g.lineTo(-38, -22); g.quadraticCurveTo(0, -66, 38, -22); g.lineTo(36, 20); g.quadraticCurveTo(0, 38, -36, 22); });
      g.fillStyle = INK; g.fillRect(-14, -14, 50, 13); g.fillStyle = STEEL2; g.fillRect(8, 0, 6, 28); g.fillStyle = T.l; g.fillRect(-2, -11, 11, 7); g.fillRect(19, -11, 11, 7);
      g.fillStyle = INK; for (const a of [[20, 8], [28, 8], [20, 17], [28, 17]]) g.fillRect(a[0], a[1], 4, 4);
    } else if (team === 2) { // caçador: capuz e máscara
      this.path(SKIN, (g) => g.roundRect(-30, -30, 62, 56, 22)); this.path('#28432f', (g) => { g.moveTo(-28, 4); g.lineTo(34, 2); g.quadraticCurveTo(30, 34, 2, 34); g.quadraticCurveTo(-26, 32, -28, 4); });
      this.path(T.c, (g) => { g.moveTo(-40, 34); g.quadraticCurveTo(-52, -36, -26, -52); g.lineTo(-40, -74); g.quadraticCurveTo(28, -66, 38, -16); g.quadraticCurveTo(10, -36, -14, -18); g.quadraticCurveTo(-24, 6, -14, 34); });
      this.eyes(8, -8, 12);
    } else { // rei: coroa e barba branca
      this.path(SKIN, (g) => g.roundRect(-34, -30, 68, 56, 20));
      this.path('#f4f1ec', (g) => { g.moveTo(-36, -14); g.lineTo(-22, 4); g.quadraticCurveTo(6, 10, 36, 2); g.quadraticCurveTo(38, 42, 6, 58); g.quadraticCurveTo(-40, 40, -36, -14); });
      this.path(GOLD, (g) => { g.moveTo(-37, -20); g.lineTo(-42, -62); g.lineTo(-20, -42); g.lineTo(0, -70); g.lineTo(20, -42); g.lineTo(42, -62); g.lineTo(37, -20); });
      g.fillStyle = '#d42a3c'; g.beginPath(); g.arc(0, -34, 6, 0, TAU); g.fill(); this.eyes(6, -7, 13);
    }
    g.restore(); }
    if (hurt > 0.05) { g.save(); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = hurt * 0.85; g.fillStyle = '#fff'; g.fillRect(-120, -260, 240, 280); g.restore(); }
  }
  eyes(x, y, gap) { // sobrancelha franzida: sangue nos olhos
    const g = this.g; g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x - gap, y, 8, 7, 0, 0, TAU); g.ellipse(x + gap, y, 8, 7, 0, 0, TAU); g.fill();
    g.fillStyle = '#c3121f'; g.beginPath(); g.arc(x - gap + 3, y + 1, 4, 0, TAU); g.arc(x + gap + 3, y + 1, 4, 0, TAU); g.fill();
    g.strokeStyle = INK; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - gap - 9, y - 12); g.lineTo(x - gap + 8, y - 5); g.moveTo(x + gap + 9, y - 12); g.lineTo(x + gap - 8, y - 5); g.stroke();
  }
  weapon(team) { // ponta para a direita
    if (temArte('arma-' + team)) peca(this.g, 'arma-' + team); else if (team === 5) espadaNegra(this, TEAMS[5]); else if (team === 0) { /* a lâmina grande fica do lado de baixo, que é o que chega primeiro no inimigo */ this.path(WOOD, (g) => g.roundRect(-18, -6, 122, 12, 5)); this.path(STEEL, (g) => { g.moveTo(68, 8); g.quadraticCurveTo(62, 36, 50, 48); g.quadraticCurveTo(92, 60, 122, 34); g.quadraticCurveTo(100, 24, 98, 6); }); this.path(STEEL2, (g) => { g.moveTo(72, -6); g.lineTo(66, -24); g.lineTo(96, -24); g.lineTo(94, -6); }); }
    else if (team === 1) { this.path(STEEL, (g) => { g.moveTo(16, -10); g.lineTo(112, -9); g.lineTo(134, 0); g.lineTo(112, 9); g.lineTo(16, 10); }); this.g.fillStyle = STEEL2; this.g.fillRect(20, -2, 92, 4); this.path(GOLD, (g) => g.roundRect(8, -26, 12, 52, 5)); this.path(WOOD, (g) => g.roundRect(-20, -6, 28, 12, 4)); }
    else if (team === 2) { this.path(STEEL, (g) => { g.moveTo(14, -7); g.quadraticCurveTo(74, -2, 124, -36); g.quadraticCurveTo(112, 16, 14, 13); }); this.path(GOLD, (g) => g.roundRect(6, -18, 11, 38, 5)); this.path('#3c2a1c', (g) => g.roundRect(-20, -5, 27, 12, 4)); }
    else { this.path(WOOD, (g) => g.roundRect(-18, -6, 104, 12, 5)); this.path(STEEL2, (g) => { for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, r = i % 2 ? 24 : 37; g.lineTo(98 + Math.cos(a) * r, Math.sin(a) * r); } }); this.path(STEEL, (g) => g.arc(98, 0, 20, 0, TAU), 0); }
  }
  shield(T, steel) {
    if (temArte('escudo-' + TEAMS.indexOf(T))) { peca(this.g, 'escudo-' + TEAMS.indexOf(T), 1, steel); return; }
    const g = this.g, f = (k) => (g) => { g.moveTo(-32 * k, -38 * k); g.quadraticCurveTo(0, -50 * k, 32 * k, -38 * k); g.quadraticCurveTo(38 * k, 18 * k, 0, 50 * k); g.quadraticCurveTo(-38 * k, 18 * k, -32 * k, -38 * k); };
    this.path(steel ? '#e6fbff' : STEEL, f(1)); this.path(steel ? '#7fd9ff' : T.c, f(0.76), 0); g.save(); g.translate(0, -3); g.scale(0.84, 0.84); this.brasao(T, steel); g.restore();
  }
  brasao(T, steel) { simbolo(this, TEAMS.indexOf(T), 4, steel); }

  punho(T, giro, r = 12) { const t = TEAMS.indexOf(T); if (temArte('mao-' + t)) mao(this.g, t, giro); else this.path(T.mao ?? SKIN, (g) => g.arc(0, 0, r, 0, TAU)); } // a mão que segura a arma
  weaponAngle(w) { // ângulo da arma em relação à mira
    const q = (w.fury > 0 ? 1.55 : 1) * (w.ritmo ?? 1);
    switch (w.state) {
      case 'windup': return lerp(-1.0, -2.25, ease(w.st / (RULES.windup * (w.charged ? 0.6 : 1) / q)));
      case 'swing': return lerp(-2.25, 1.25, ease(w.st / (RULES.swing * 0.75)));
      case 'pulo': return lerp(-2.5, 1.1, ease((w.st / w.dur - 0.72) / 0.28)); case 'esquiva': return -2.2; case 'final': return w.fin?.tipo === 'salto' ? lerp(-2.5, 1.2, ease((w.st - 0.4) / 0.1)) : w.st < 0.16 ? -2.3 : 0.9;
      case 'recover': return lerp(1.25, -1.0, clamp((w.st - 0.08) / 0.3));
      case 'trava': return -0.72 + Math.sin(this.f * 1.7 + w.team) * 0.05; case 'charge': return -1.75; case 'block': return -1.9; case 'stun': return -0.2;
      default: return -1.0 + Math.sin(w.walk) * 0.12;
    }
  }
  fighter(w, sim) {
    const g = this.g, T = this.T[w.team], S = 1.0, moving = ['run', 'charge', 'block', 'retreat'].includes(w.state), sp = Math.hypot(w.vx, w.vy);
    let hop = moving ? Math.abs(Math.sin(w.walk)) * Math.min(1, sp / 200) * 11 : 0;
    if (w.state === 'win') w.pulo = hop = Math.abs(Math.sin(this.f * 0.13)) * 34 * (1 - (w.calma ?? 0)); if (w.livre && sim.cerca) hop += pulo(sim, w.y); hop += w.voa ?? 0;
    g.fillStyle = 'rgba(0,0,0,.42)'; g.beginPath(); g.ellipse(w.x, w.y, Math.max(20, 50 - hop * 0.4), 16, 0, 0, TAU); g.fill();
    this.halo(w.x, w.y - 50 - (w.voa ?? 0), 150, T.c, 0.3);
    if (w.fury > 0) this.halo(w.x, w.y - 60, 165, '#ff7a1a', 0.75);
    if (w.shield > 0) this.halo(w.x, w.y - 60, 155, '#7fdcff', 0.7);
    if (w.big > 0) this.halo(w.x, w.y - 60, 155, '#ffd35a', 0.55);
    const F = w.face, loc = F > 0 ? w.aim : Math.PI - w.aim; // mira no espaço espelhado do boneco
    const aim = Math.atan2(Math.sin(loc), Math.cos(loc)), up = Math.sin(aim) < -0.55;
    const lean = { esquiva: 0.5, pulo: 0.22, final: 0.3, trava: 0.2 + Math.sin(this.f * 1.3 + w.team * 2) * 0.03, charge: 0.24, windup: -0.16, swing: 0.24, stun: -0.28, block: -0.05 }[w.state] ?? Math.min(0.3, sp / 2600);
    g.save(); g.translate(w.x, w.y - hop); g.scale(F * S, S); if (w.deita > 0.02) { g.translate(62 * w.deita, -26 * w.deita); g.rotate(-1.5 * w.deita); } else g.rotate(lean);
    const wa = w.state === 'especial' ? -Math.PI / 2 + Math.sin(this.f * 0.9) * 0.08 : w.state === 'win' ? -Math.PI / 2 + Math.sin(this.f * 0.2) * 0.3 : aim + this.weaponAngle(w), ws = w.big > 0 ? 1.62 : 1.06;
    const ext = w.state === 'swing' ? 24 : 0, N = temArte('corpo-' + TEAMS.indexOf(T)), hx = (N ? -8 : -16) + Math.cos(aim) * ext + Math.cos(wa) * 24, hy = (N ? -70 : -62) + Math.sin(aim) * ext + Math.sin(wa) * 20;
    const drawW = () => { g.save(); g.translate(hx, hy); g.rotate(wa); g.save(); g.scale(ws, ws); this.weapon(TEAMS.indexOf(T)); g.restore(); this.punho(T, wa); g.restore(); };
    const guard = w.state === 'block', sx = guard ? 26 + Math.cos(aim) * 34 : N ? 40 : 34, sy = guard ? -66 + Math.sin(aim) * 34 : N ? -50 : -46, ss = (w.shield > 0 ? 1.28 : N ? 0.86 : 0.92) * (guard ? 1.15 : 1);
    const drawS = () => { g.save(); g.translate(sx, sy); g.rotate(guard ? aim * 0.25 : 0.12); g.scale(ss, ss); this.shield(T, w.shield > 0); g.restore(); };
    if (up) drawW(); if (up && guard) drawS();
    this.offBody(w, T);
    if (!(up && guard)) drawS(); if (!up) drawW();
    g.restore();
    if (w.state === 'swing' || (w.state === 'recover' && w.st < 0.1)) this.slash(w, T);
  }
  offBody(w, T) { // corpo em camada própria para o clarão de dano pegar só nele
    if (!this.tmp) { this.tmp = new OffscreenCanvas(280, 300); this.tg = this.tmp.getContext('2d'); }
    const g = this.g; if (w.hurt <= 0.05) { this.body(TEAMS.indexOf(T), T, w.walk, 0); return; }
    this.tg.clearRect(0, 0, 280, 300); this.tg.save(); this.tg.translate(140, 270); this.g = this.tg; this.body(TEAMS.indexOf(T), T, w.walk, w.hurt); this.tg.restore(); this.g = g; g.drawImage(this.tmp, -140, -270);
  }
  slash(w, T) {
    const g = this.g, k = w.state === 'swing' ? ease(w.st / (RULES.swing * 0.75)) : 1, a = w.state === 'swing' ? 1 : 1 - w.st / 0.1, R = (w.big > 0 ? 235 : 165), F = w.face;
    const from = w.aim - F * 1.5, to = w.aim + F * lerp(-1.5, 1.2, k), n = 12; g.save(); g.globalCompositeOperation = 'lighter'; g.translate(w.x, w.y - 45);
    for (let i = 0; i < n; i++) { const t = i / n; g.globalAlpha = a * t * t * 0.75; g.fillStyle = i > n - 3 ? T.l : T.c; g.beginPath(); const a0 = lerp(from, to, t), a1 = lerp(from, to, t + 1 / n + 0.01); g.arc(0, 0, R, a0, a1, F < 0); g.arc(0, 0, lerp(R * 0.9, R * 0.5, t), a1, a0, F > 0); g.fill(); }
    g.restore();
  }
  poseDemonio(tipo, pose, k, claro) { // desenha cada pose uma vez só e guarda pronta
    const key = tipo + pose + k + claro, C = (this.poses ??= new Map()); if (C.has(key)) return C.get(key);
    const e = this.k * TIPOS[tipo].s * (this.modo === 'demonios' ? 1.35 : 1), c = new OffscreenCanvas(Math.ceil(310 * e), Math.ceil(290 * e)), g = c.getContext('2d'); g.scale(e, e); g.translate(155, 252); const nome = TIPOS[tipo].arte ?? tipo, folha = pose[0] === 'q';
    const luz = this.sprite('#ff2020'), arte = new Arte(g, (x, y, r, a) => { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha *= a; g.drawImage(luz, x - r, y - r, r * 2, r * 2); g.restore(); });
    if (folha) peca(g, `${nome}-${pose}`); else arte[nome](pose === 'atk' ? { atk: k / 3 } : pose === 'hit' ? { atk: 1 - k / 3, hit: k / 3 } : { m: Math.sin((k / 8) * TAU) });
    if (claro) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(255,245,250,.72)'; g.fillRect(-155, -252, 310, 290); }
    if (folha && !claro) { const d = new OffscreenCanvas(c.width, c.height); d.getContext('2d').drawImage(c, 0, 0); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'screen'; g.globalAlpha = 0.3; g.drawImage(d, 0, 0); g.restore(); } // um pouco mais claro que no desenho original
    // contorno claro fininho: separa o cinza escuro do chão escuro
    const o = new OffscreenCanvas(c.width, c.height), og = o.getContext('2d'), r = 3 * e; for (let i = 0; i < 12; i++) og.drawImage(c, Math.cos((i / 12) * TAU) * r, Math.sin((i / 12) * TAU) * r);
    og.globalCompositeOperation = 'source-in'; og.fillStyle = folha ? '#b7a3ec' : '#8f87a3'; og.fillRect(0, 0, o.width, o.height); og.globalCompositeOperation = 'source-over'; og.drawImage(c, 0, 0);
    C.set(key, o); return o;
  }
  jeito(d) { // a pose e o jeito do corpo em cada momento: { pose, k } e gira (para a frente), sx, sy (amassa e estica), dx, dy
    const nome = TIPOS[d.tipo].arte ?? d.tipo, folha = temArte(nome + '-q1'), voa = d.tipo === 'espectro', v = Math.hypot(d.vx, d.vy), f = (d.walk * (folha ? 1.5 : 1.2)) / TAU, m = Math.sin(d.walk * 1.2), corre = clamp(v / 260);
    const Q = (n, o = {}) => ({ pose: 'q' + n, k: 0, gira: 0, sx: 1, sy: 1, dx: 0, dy: 0, ...o }), P = (pose, k, o = {}) => ({ pose, k, gira: 0, sx: 1, sy: 1, dx: 0, dy: 0, ...o }), treme = Math.sin(this.f * 2.3) * 3.5;
    switch (d.state) {
      case 'agacha': { const q = ease(clamp(d.st / 0.14)), o = { sx: 1 + 0.1 * q, sy: 1 - (folha ? 0.08 : 0.2) * q, dx: treme * 0.6 }; return folha ? Q(4, o) : P('atk', Math.round(q * 3), { ...o, gira: 0.12 * q }); }
      case 'salto': { const q = clamp(d.st / d.voo.dur), g = voa ? (folha ? 0.08 : 0.42) : lerp(-0.42, 0.4, q), o = { gira: g, sx: 1.1, sy: 0.94 }; return folha ? Q(5, { ...o, dy: 40 * d.s, gira: g * 0.9 }) : P(q < 0.55 ? 'atk' : 'hit', q < 0.55 ? 3 : 0, o); }
      case 'ruge': { const q = back(clamp(d.st / 0.22)), o = { sx: 1 + 0.05 * q, sy: 1 + 0.07 * q, dx: treme }; return folha ? Q(6, o) : P('atk', 3, { ...o, gira: -0.12 }); }
      case 'windup': { const q = ease(clamp(d.st / 0.16)); return folha ? Q(d.braco > 0 ? 7 : 10, { gira: -0.07 * q, dx: -10 * q }) : P('atk', Math.round(clamp(d.st / 0.18) * 3), { gira: -0.16 * q, dx: -12 * q, sy: 1 + 0.05 * q }); }
      case 'claw': { const q = clamp(d.st / 0.2); return folha ? Q(d.st < 0.08 ? 8 : 9, { gira: 0.08 * (1 - q), sx: 1.12 - 0.12 * q, dx: 22 * (1 - q) }) : P('hit', Math.round(clamp(d.st / 0.1) * 3), { gira: 0.2 * (1 - q), sx: 1.2 - 0.2 * q, sy: 0.92 + 0.08 * q, dx: 26 * (1 - q) }); }
      case 'stun': { const q = 1 - clamp(d.st / 0.26); return folha ? Q(11, { gira: -0.16 * q, dx: -8 * q }) : P('anda', 0, { gira: -0.34 * q, sx: 1 - 0.08 * q, sy: 1 + 0.06 * q }); }
    }
    if (folha) { if (corre < 0.5) return Q(4, { dy: -Math.abs(m) * 5, gira: m * 0.03, sy: 1 + m * 0.02 }); const n = Math.floor((f - Math.floor(f)) * 4); return Q([1, 2, 3, 2][n], { gira: 0.1 * corre, dy: -Math.abs(Math.sin(f * TAU)) * 10 }); }
    return P('anda', Math.floor((f - Math.floor(f)) * 8) % 8, { gira: (voa ? 0.3 : 0.16) * corre + m * 0.05, dy: voa ? -8 - m * 7 : -Math.abs(m) * 13, sy: 1 + m * 0.035, sx: 1 - m * 0.03 }); // corre inclinado para a presa
  }
  carimba(d, x, y, vira, J, claro) { const g = this.g; g.save(); g.translate(x + J.dx * vira * d.s, y + J.dy * d.s); g.rotate(J.gira * vira); g.scale(vira * d.s * J.sx, d.s * J.sy); g.drawImage(this.poseDemonio(d.tipo, J.pose, J.k, claro), -155, -252, 310, 290); g.restore(); }
  demon(d) { // espectro (rápido), gárgula (forte) e fera (muita vida)
    const g = this.g, voa = d.tipo === 'espectro', z = d.z ?? 0, nova = temArte((TIPOS[d.tipo].arte ?? d.tipo) + '-q1'), c = Math.cos(d.aim), J = this.jeito(d);
    if (Math.abs(c) > 0.18 || !d.olha) d.olha = c < 0 ? -1 : 1; const vira = nova ? d.olha : d.braco; // olha para quem ele ataca
    const s0 = d.surge > 0 ? ease(1 - d.surge / (d.tipo === 'chefe' ? 1.1 : 0.55)) : 1;
    if (s0 < 1) { // buraco em brasa por onde o demônio sobe
      const a = clamp((1 - s0) * 4) * clamp(s0 * 5 + 0.3); g.save(); g.globalAlpha = a; g.fillStyle = '#0a0306'; g.beginPath(); g.ellipse(d.x, d.y, 82 * d.s, 25 * d.s, 0, 0, TAU); g.fill(); g.strokeStyle = '#ff3a20'; g.lineWidth = 7; g.stroke(); this.halo(d.x, d.y, 150 * d.s, '#ff3a20', 0.8); g.restore();
    }
    g.save(); if (s0 < 1) { g.beginPath(); g.rect(0, 0, W, d.y + 12 * d.s); g.clip(); } else { const q = 1 - clamp(z / 420) * 0.5; g.fillStyle = `rgba(0,0,0,${0.45 * q})`; g.beginPath(); g.ellipse(d.x, d.y, (voa ? 40 : 58) * d.s * q, 15 * d.s * q, 0, 0, TAU); g.fill(); }
    this.halo(d.x, d.y - z - 70 * d.s, (d.state === 'agacha' || d.state === 'ruge' ? 190 : 130) * d.s, '#ff2020', d.state === 'agacha' || d.state === 'ruge' ? 0.6 : d.raiva ? 0.5 : 0.26); const y = d.y - z + (1 - s0) * 215 * d.s;
    if (d.state === 'salto') for (const [t, a] of [[0.09, 0.16], [0.045, 0.3]]) { const V = d.voo, k = clamp((d.st - t) / V.dur), K = clamp(d.st / V.dur); g.save(); g.globalAlpha = a; this.carimba(d, d.x - d.vx * (K - k) * V.dur, d.y - d.vy * (K - k) * V.dur - 4 * V.alto * k * (1 - k), vira, J, false); g.restore(); } // rastro do bote
    else if (voa && d.state === 'walk' && Math.hypot(d.vx, d.vy) > 200) for (const [t, a] of [[0.09, 0.14], [0.045, 0.24]]) { g.save(); g.globalAlpha = a; this.carimba(d, d.x - d.vx * t, y - d.vy * t, vira, J, false); g.restore(); }
    this.carimba(d, d.x, y, vira, J, d.hurt > 0.45);
    if (d.state === 'claw' && d.st < 0.17) { // três riscos no ar por onde a garra passou
      const k = d.st / 0.17, C = Math.cos(d.aim), S = Math.sin(d.aim); g.save(); g.globalCompositeOperation = 'lighter'; g.translate(d.x + C * 62 * d.s, d.y - z - 62 * d.s + S * 34 * d.s); g.rotate(vira > 0 ? 0 : Math.PI); g.scale(1, d.braco); g.lineCap = 'round';
      for (let i = 0; i < 3; i++) { const R = (44 + i * 17) * d.s, a0 = -1.25 + k * 0.9, a1 = lerp(-1.25, 1.2, ease(clamp(k * 1.8))); for (const [w, cor] of [[13, '#ff2020'], [4, '#ffd0c0']]) { g.globalAlpha = (1 - k) * (w > 5 ? 0.55 : 0.95); g.strokeStyle = cor; g.lineWidth = w * d.s * (1 - k * 0.6); g.beginPath(); g.arc(0, 0, R, Math.min(a0, a1), Math.max(a0, a1)); g.stroke(); } } g.restore();
    }
    if (d.tipo === 'fera' && s0 === 1 && this.modo !== 'demonios') { const Y = y - 215 * d.s; this.path('#1d1924', (g) => g.roundRect(d.x - 60, Y, 120, 13, 5), 6); g.fillStyle = '#ff2424'; g.fillRect(d.x - 58, Y + 2, 116 * clamp(d.hp / d.max), 9); }
    g.restore();
  }
  tomba(q) { // o demônio abatido voa para trás, cai de costas e some
    const g = this.g, k = clamp(q.t / 0.34), folha = temArte((TIPOS[q.tipo].arte ?? q.tipo) + '-q12'), L = 150 / q.s, x = clamp(q.x + Math.cos(q.a) * L * ease(k), ARENA.x + 40, ARENA.x + ARENA.w - 40), y = q.y + Math.sin(q.a) * L * 0.6 * ease(k), z = 4 * 62 * k * (1 - k);
    g.save(); g.globalAlpha = clamp((q.vida - q.t) * 4); g.fillStyle = 'rgba(0,0,0,.4)'; g.beginPath(); g.ellipse(x, y, 62 * q.s, 15 * q.s, 0, 0, TAU); g.fill();
    if (folha) this.carimba(q, x, y - z, q.vira, { pose: k < 0.35 ? 'q11' : 'q12', k: 0, gira: k < 0.35 ? -0.3 : -0.25 * (1 - k), sx: 1, sy: 1, dx: 0, dy: 0 }, q.t < 0.05); else { g.translate(x, y - z - 40 * q.s * k); this.carimba(q, 0, 0, q.vira, { pose: 'anda', k: 0, gira: -1.45 * ease(k), sx: 1, sy: 1, dx: 0, dy: 0 }, q.t < 0.05); }
    g.restore();
  }
  bolt(b) { // raio entre os inimigos
    const g = this.g, k = 1 - b.t / 0.24; g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = k; g.lineJoin = 'round'; g.lineCap = 'round';
    for (const [w, c] of [[22, b.c], [7, '#ffffff']]) { g.strokeStyle = c; g.lineWidth = w * k; g.globalAlpha = k * (w > 10 ? 0.45 : 1); g.beginPath(); b.p.forEach(([x, y], i) => { if (!i) return g.moveTo(x, y); const [X, Y] = b.p[i - 1]; for (let n = 1; n < 5; n++) { const z = ((n * 37 + i * 53 + (this.f >> 1) * 29) % 50) - 25; g.lineTo(lerp(X, x, n / 5) + z, lerp(Y, y, n / 5) - z); } g.lineTo(x, y); }); g.stroke(); } g.restore();
  }
  clawMark(c) { // três riscos no ar
    const g = this.g, k = c.t / 0.28; g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 1 - k; g.translate(c.x, c.y); g.rotate(c.a + 0.7); g.scale(c.k, c.k); g.lineCap = 'round';
    for (const o of [-20, 0, 20]) { const e = ease(k * 2.4); g.strokeStyle = '#ff5a5a'; g.lineWidth = 11 * (1 - k); g.beginPath(); g.moveTo(-46, o - 8); g.quadraticCurveTo(0, o + 10, -46 + 92 * e, o - 8); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 4 * (1 - k); g.stroke(); } g.restore();
  }
  vidaChefe(sim) {
    const g = this.g, c = sim.chefe, x = W / 2 - 300;
    if (c && !sim.ofertas) { this.path('#1d1924', (g) => g.roundRect(x, 392, 600, 30, 9), 9); g.fillStyle = '#ff2424'; g.fillRect(x + 4, 396, 592 * clamp(c.hp / c.max), 22); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(x + 4, 396, 592 * clamp(c.hp / c.max), 7); }
  }
  melhoria(kind, x, y, k) { // ícone de cada melhoria, centrado
    if (kind === 'furia') return this.icon('fury', x, y, k); if (kind === 'escudo') return this.icon('shield', x, y, k); if (kind === 'gigante') return this.icon('weapon', x, y, k * 1.15);
    const g = this.g; g.save(); g.translate(x, y); g.scale(k, k);
    if (temArte(kind)) peca(g, kind);
    else if (kind === 'forca') { g.rotate(-Math.PI / 4); g.translate(-58, 0); g.scale(0.95, 0.95); this.weapon(1); }
    else if (kind === 'rapidez') for (const d of [-26, 4]) this.path('#6fe3ff', (g) => { g.moveTo(d - 18, -38); g.lineTo(d + 6, -38); g.lineTo(d + 34, 0); g.lineTo(d + 6, 38); g.lineTo(d - 18, 38); g.lineTo(d + 10, 0); }, 8);
    else if (kind === 'critico') { for (const r of [46, 28]) { this.path(r > 40 ? '#ff4354' : '#fff', (g) => g.arc(0, 0, r, 0, TAU), 7); } this.path('#ff4354', (g) => g.arc(0, 0, 11, 0, TAU), 5); }
    else if (kind === 'armadura') { this.path(STEEL, (g) => { g.moveTo(-44, -40); g.lineTo(-18, -46); g.quadraticCurveTo(0, -26, 18, -46); g.lineTo(44, -40); g.lineTo(38, -4); g.lineTo(30, 40); g.quadraticCurveTo(0, 54, -30, 40); g.lineTo(-38, -4); }, 8); this.path(STEEL2, (g) => { g.moveTo(-4, -22); g.lineTo(4, -22); g.lineTo(4, 42); g.lineTo(-4, 42); }, 0); this.path(STEEL2, (g) => g.rect(-32, 12, 64, 7), 0); }
    else if (kind === 'botas') { for (const l of [0, 1, 2]) { g.fillStyle = '#6fe3ff'; g.fillRect(-56 + l * 5, -26 + l * 20, 24, 7); } this.path('#b5743a', (g) => { g.moveTo(-16, -46); g.lineTo(18, -46); g.lineTo(18, 4); g.quadraticCurveTo(48, 8, 48, 34); g.lineTo(-16, 34); }, 8); this.path(GOLD, (g) => g.rect(-20, -48, 42, 13), 6); this.path('#5a3418', (g) => g.rect(-18, 30, 68, 12), 5); }
    else if (kind === 'raio') this.path('#ffe14a', (g) => { g.moveTo(14, -52); g.lineTo(-30, 8); g.lineTo(-4, 8); g.lineTo(-14, 52); g.lineTo(32, -12); g.lineTo(6, -12); }, 8);
    else if (kind === 'explosao') { const e = (R, q) => (g) => { for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU, r = i % 2 ? R * q : R; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } }; this.path('#ff6a1a', e(50, 0.62), 8); this.path('#ffd35a', e(30, 0.6), 0); }
    else { for (let i = 0; i < 8; i++) { g.save(); g.rotate((i / 8) * TAU); this.path('#d9d3e6', (g) => { g.moveTo(18, -11); g.lineTo(50, 0); g.lineTo(18, 11); }, 7); g.restore(); } this.path('#7d758f', (g) => g.arc(0, 0, 25, 0, TAU), 7); }
    g.restore();
  }
  cartas(sim) { // escolha entre salas: 3 cartas por guerreiro
    const g = this.g, t = sim.faseT, { x, y, w, h } = ARENA, V = sim.dupla.filter((i) => sim.ofertas[i]), some = clamp((CARTAS.dura - t) * 6), abre = clamp(t * 6);
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.globalAlpha = 0.93 * abre; g.fillStyle = '#0d0a12'; g.fillRect(x, y, w, h); g.globalAlpha = some; const D = DEITADO; this.label('Escolha a melhoria', W / 2, y + (D ? 62 : 120), D ? 74 : 84, '#fff');
    V.forEach((team, c) => {
      const o = sim.ofertas[team], T = this.T[team], cx = V.length > 1 ? x + w * (c ? 0.745 : 0.255) : W / 2, cw = 450, ch = 236; this.label(T.name, cx, y + (D ? 82 : 232), 62, T.c);
      o.tres.forEach((kind, i) => {
        const M = MELHORIAS[kind], cy = D ? y + 228 + i * 204 : y + 412 + i * 268, foi = o.feita && i === o.escolha, k = back((t - 0.12 - i * 0.1 - c * 0.05) / 0.25); if (t < 0.12 + i * 0.1 + c * 0.05) return;
        const q = o.feita ? clamp((t - CARTAS.escolhe[sim.dupla.indexOf(team)]) * 6) : 0; g.save(); g.globalAlpha = some * (o.feita && !foi ? 1 - 0.75 * q : 1); g.translate(cx, cy); const s = k * (foi ? 1 + 0.07 * q : 1) * (D ? 0.83 : 1); g.scale(s, s);
        if (foi) this.halo(0, 0, 330, T.c, 0.7 * q); const borda = foi ? T.c : M.rara ? GOLD : '#5b5468';
        this.path(borda, (g) => g.roundRect(-cw / 2, -ch / 2, cw, ch, 22), 8); this.path('#241f2d', (g) => g.roundRect(-cw / 2 + 8, -ch / 2 + 8, cw - 16, ch - 16, 15), 0);
        this.path('#15111b', (g) => g.arc(-cw / 2 + 84, -14, 60, 0, TAU), 0); this.melhoria(kind, -cw / 2 + 84, -14, 0.88); const n = sim.melhorias[team][kind] ?? 0, antes = n - (foi ? 1 : 0);
        this.label(M.nome, 66, -40, M.nome.length > 13 ? 38 : 44, M.rara ? GOLD : '#fff', { lw: 0.01 }); this.label(M.tipo + (M.rara ? ' raro' : antes > 0 ? ' nível ' + (antes + 1) : ''), 66, 10, 33, { Ataque: '#ff8a7a', Defesa: '#7fd9ff', Velocidade: '#ffe14a' }[M.tipo], { lw: 0.01 });
        this.label(M.texto, 0, 78, 35, '#cfc7dc', { lw: 0.01 }); g.restore();
      });
    }); g.restore();
  }
  hudDupla(sim) { // placar grande de dois, com as melhorias de cada um e o cabo de guerra das mortes
    const g = this.g, bw = 470, gap = 36, x0 = (W - bw * 2 - gap) / 2, y = 204;
    sim.dupla.forEach((i, c) => {
      const w = sim.warriors[i], T = this.T[i], x = x0 + c * (bw + gap), n = sim.kills[i], s = 1 + this.pop[i] * 0.3, lider = w.alive && n > 0 && sim.dupla.every((o) => sim.kills[o] <= n); g.save(); if (!w.alive) g.globalAlpha = 0.42;
      this.label(T.name, x + 2, y, 56, w.alive ? T.c : '#8b8794', { align: 'left' }); g.save(); g.translate(x + bw - 40, y - 4); g.scale(s, s); this.label(String(n), 0, 0, 76, lider ? GOLD : '#fff'); g.restore();
      if (!sim.melhorias) this.gains(sim, w, x + bw / 2 - 20);
      Object.entries(sim.melhorias?.[i] ?? {}).forEach(([kind, q], k) => { const N = this.novo, z = N?.team === i && N.kind === kind ? back((this.f - N.f) / 18) : 1, X = x + 34 + k * 78; g.save(); g.translate(X, y - 82); g.scale(z, z); this.path('#1d1924', (g) => g.arc(0, 0, 33, 0, TAU)); this.melhoria(kind, 0, 0, 0.47); if (q > 1) this.label('x' + q, 24, 24, 34, '#fff'); g.restore(); });
      g.restore();
    });
    if (!this.winAt) sim.dupla.forEach((i, c) => medalha(this, i, c ? x0 + bw * 2 + gap - 50 : x0 + 50, 336, sim.warriors[i].poder, this.T[i].c));
    const [a, b] = sim.dupla, A = sim.kills[a], B = sim.kills[b], L = bw * 2 + gap, alvo = clamp(0.5 + (A - B) * (sim.total < 50 ? 0.075 : 0.028), 0.1, 0.9); this.cabo = lerp(this.cabo ?? 0.5, alvo, 0.12); const m = x0 + L * this.cabo; // quem está na frente empurra a barra
    this.path('#1d1924', (g) => g.roundRect(x0, y + 38, L, 30, 8), 8); g.fillStyle = this.T[a].c; g.fillRect(x0 + 3, y + 41, m - x0 - 3, 24); g.fillStyle = this.T[b].c; g.fillRect(m, y + 41, x0 + L - 3 - m, 24); this.path('#fff', (g) => g.roundRect(m - 5, y + 33, 10, 40, 4), 5);
  }
  faltam(sim) { // placa pendurada no muro: quantos demônios ainda faltam, com a barra esvaziando
    const g = this.g, n = sim.nivel !== undefined ? sim.naOnda : sim.restam, fim = sim.nivel !== undefined ? sim.nivel === 2 : n <= 10; if (this.conta !== n) { this.conta = n; this.contaF = this.f; } const p = 1 + (fim ? 0.2 : 0.06) * (1 - ease((this.f - this.contaF) / 18)), sala = sim.nivel !== undefined ? `Onda ${sim.nivel + 1} de 3` : sim.sala === undefined ? '' : sim.sala === 4 ? 'Chefão' : `Sala ${sim.sala + 1} de 5`, w = sala ? 620 : 380;
    g.save(); g.translate(W / 2, 326); this.path('#4c4657', (g) => g.roundRect(-w / 2, -46, w, 96, 16)); this.path('#1d1924', (g) => g.roundRect(-w / 2 + 10, -36, w - 20, 76, 11), 0);
    const k = clamp(n / (sim.nivel !== undefined ? sim.restam && 4 + (sim.nivel === 2) : sim.total) || 0); g.fillStyle = '#3a3345'; g.fillRect(-w / 2 + 22, 24, w - 44, 9); g.fillStyle = fim ? '#ff4354' : '#c9b8ff'; g.fillRect(-w / 2 + 22, 24, (w - 44) * k, 9);
    if (sala) this.label(sala, -w / 2 + 32, -6, 46, sim.sala === 4 ? '#ff4354' : '#b9b2c6', { align: 'left', lw: 0.01 });
    g.translate(sala ? w / 2 - 158 : 0, -6); g.scale(p, p); this.label(n === 0 && sim.nivel !== undefined ? 'Vencida!' : n === 1 ? 'Falta 1' : 'Faltam ' + n, 0, 0, 58, fim ? '#ff4354' : '#fff', { lw: 0.01 }); g.restore();
  }
  poseSoldado(team, classe, pose, k, claro) { // cada pose é desenhada uma vez só e guardada pronta
    const key = team + classe + pose + k + claro, C = (this.tropas ??= new Map()); if (C.has(key)) return C.get(key);
    const e = this.k * CAIXA.s * 1.25, c = new OffscreenCanvas(Math.ceil(CAIXA.w * e), Math.ceil(CAIXA.h * e)), cg = c.getContext('2d'), g = this.g; cg.scale(e, e); cg.translate(CAIXA.x, CAIXA.y);
    this.g = cg; soldado(this, this.T[team], team, classe, pose, k); this.g = g; if (claro) { cg.globalCompositeOperation = 'source-atop'; cg.fillStyle = 'rgba(255,255,255,.5)'; cg.fillRect(-CAIXA.x, -CAIXA.y, CAIXA.w, CAIXA.h); }
    const o = new OffscreenCanvas(c.width, c.height), og = o.getContext('2d'), r = 5 * e; for (let i = 0; i < 12; i++) og.drawImage(c, Math.cos((i / 12) * TAU) * r, Math.sin((i / 12) * TAU) * r); // contorno na cor do exército
    og.globalCompositeOperation = 'source-in'; og.fillStyle = this.T[team].c; og.fillRect(0, 0, o.width, o.height); og.globalCompositeOperation = 'source-over'; og.drawImage(c, 0, 0); C.set(key, o); return o;
  }
  heroi(s, sim) { // o herói do exército usa o boneco grande; o golpe dele é traduzido para as poses de ataque
    const g = this.g, A = GUERRA.golpe, urra = this.grita && this.grita[s.lado] > 0 && this.grita[s.lado] < 0.95, [state, st] = this.winAt || urra ? ['win', 0] : s.state !== 'ataque' ? [s.state === 'especial' ? 'especial' : 'run', s.st] : s.st < A ? ['windup', (s.st / A) * RULES.windup] : s.st < A + 0.14 ? ['swing', ((s.st - A) / 0.14) * RULES.swing] : ['recover', s.st - A - 0.14 + 0.02];
    const w = { ...s, state, st, big: 0, fury: 0, shield: 0 }; if (s.face * Math.cos(s.aim) < 0) w.face = -s.face; g.save(); g.translate(s.x, s.y - (s.alto ?? 0)); g.scale(s.esc, s.esc); g.translate(-s.x, -s.y); this.halo(s.x, s.y - 60, 190, this.T[s.team].c, 0.75); this.fighter(w, sim); g.restore(); s.pulo = (w.pulo ?? 0) * s.esc;
  }
  balao(b, sim) { // balãozinho preso em cima de quem fala
    const g = this.g, w = b.w, peq = sim.soldados && !w.max, z = (peq ? BALAO.soldado : BALAO.letra) * this.lente, topo = w.y - (peq ? 88 : sim.magos ? 262 : w.max && w.esc ? 212 : 224 * (w.porte ?? 1)), k = back(b.t / 0.16) * clamp((BALAO.vida - b.t) * 8); if (k <= 0.02) return; g.font = `${z}px "${FONT}"`; const l = g.measureText(b.s).width + z * 0.9, h = z * 1.42, x = clamp(w.tx ? w.x + w.dir * (l / 2 + 74) : w.x, (sim.grande ? this.cam.topo.x - this.cam.topo.w / 2 : this.vista?.[0] ?? ARENA.x) + l / 2 + 6, (sim.grande ? this.cam.topo.x + this.cam.topo.w / 2 : this.vista?.[1] ?? ARENA.x + ARENA.w) - l / 2 - 6), px = clamp(w.x - x, -l / 2 + 24, l / 2 - 24), alvo = w.tx ? w.y - 78 : Math.max(topo, (this.vista?.[2] ?? ARENA.y) + (sim.dupla || sim.kills || sim.negro ? 140 : 90)); let sobe = 0; for (const o of this.postos) if (Math.abs(o.x - x) < (o.l + l) / 2 + 8 && Math.abs(o.y - alvo) < h + 14) sobe = alvo - o.y + h + 18; if (alvo - sobe < ARENA.y + 90) sobe = 0; b.sobe = b.sobe === undefined ? sobe : lerp(b.sobe, sobe, 0.15); let y = alvo - b.sobe; if (sim.grande) { const q = this.cam.topo; if (peq && !aVista(this, w.x, w.y, 60)) return; y = clamp(y, q.y + h + 30, q.y + q.h - 46 * this.lente); } /* herói fora da tela: a voz dele vem da beirada */ if (this.banner && y < ARENA.y + 320) return; // o aviso grande tem preferência this.postos.push({ x, y, l }); // dois balões juntos: um sobe
    const f = (g) => { g.roundRect(-l / 2, -h - 16, l, h, h * 0.36); g.moveTo(px - 13, -19); g.lineTo(px, 2); g.lineTo(px + 13, -19); }; g.save(); g.translate(x, y); g.translate(px, 0); g.scale(k, k); g.translate(-px, 0); this.path('#fff', f, 9); this.path('#fff', f, 0); this.label(b.s, 0, -h / 2 - 14, z, this.T[b.team].d, { lw: 0.01 }); g.restore();
  }
  balaoFinal(b) { // a frase do campeão: embaixo dele, longe do letreiro
    if (!b.tela) return; const g = this.g, m = g.getTransform(), z = 66, k = back(b.t / 0.16) * clamp((b.dura - b.t) * 8), X = (b.tela[0] - m.e) / m.a, y = (b.tela[1] - m.f) / m.d + 34; if (k <= 0.02) return; g.font = `${z}px "${FONT}"`; const l = g.measureText(b.s).width + z, h = z * 1.42, x = clamp(X, l / 2 + 24, W - l / 2 - 24), p = clamp(X - x, -l / 2 + 40, l / 2 - 40);
    const f = (g) => { g.roundRect(-l / 2, 18, l, h, h * 0.36); g.moveTo(p - 16, 21); g.lineTo(p, -4); g.lineTo(p + 16, 21); }; g.save(); g.translate(x + p, y); g.scale(k, k); g.translate(-p, 0); this.path('#fff', f, 9); this.path('#fff', f, 0); this.label(b.s, 0, 18 + h / 2 + 2, z, this.T[b.team].d, { lw: 0.01 }); g.restore();
  }
  tropa(s, venceu) { // o soldado campeão cresce na festa das torres
    if (s.max) { this.heroi(s, this.sim); return; }
    const G = this.grita?.[s.lado] ?? -1, u = G - Math.hypot(s.x - (s.lado ? W : 0), 0) / 4500, urra = u > 0 && u < 0.95; // o grito corre pela tropa, a partir do herói
    if (urra) { const g = this.g, w = Math.abs(Math.sin(u * 9.9)); g.save(); g.translate(s.x, s.y - w * 17); g.scale(s.face * CAIXA.s, CAIXA.s); g.drawImage(this.poseSoldado(s.team, s.classe, 'ataque', s.classe === 'escudo' ? Math.round(w * 3) : s.classe === 'mago' ? 2 : s.classe === 'arco' ? 0 : w > 0.5 ? 0 : 1, false), -CAIXA.x, -CAIXA.y, CAIXA.w, CAIXA.h); g.restore(); return; }
    const F = this.sim?.festa, z = this.gente * (F?.w === s && this.sim.torres ? 1 + 0.65 * clamp((this.f - this.winAt) / 70) : 1); const g = this.g, bate = s.state === 'ataque', k = bate ? Math.min(POSES.ataque - 1, Math.floor((s.st / 0.4) * POSES.ataque)) : Math.floor(((s.walk / TAU) % 1) * POSES.anda), hop = venceu ? (s.pulo = Math.abs(Math.sin(this.f * 0.14 + (s.i ?? 0))) * 20 * (1 - (s.calma ?? 0))) : bate ? 0 : Math.abs(Math.sin(s.walk)) * Math.min(1, Math.hypot(s.vx, s.vy) / 80) * 5;
    g.save(); g.translate(s.x, s.y - hop); g.scale(s.face * CAIXA.s * z, CAIXA.s * z); g.drawImage(this.poseSoldado(s.team, s.classe, bate ? 'ataque' : 'anda', k, s.hurt > 0.7), -CAIXA.x, -CAIXA.y, CAIXA.w, CAIXA.h); g.restore();
  }
  sombras(L) { const g = this.g; g.fillStyle = 'rgba(0,0,0,.4)'; g.beginPath(); for (const s of L) { g.moveTo(s.x + 21, s.y); g.ellipse(s.x, s.y, 21, 7, 0, 0, TAU); } g.fill(); }
  queda(q) { if (q.classe === 'heroi') q = { ...q, classe: 'espada', gr: 1.8 }; const g = this.g, k = q.t / 0.45, a = Math.cos(q.a) >= 0 ? 1 : -1; g.save(); g.globalAlpha = clamp((1 - k) * 2.5); g.translate(q.x + a * 34 * ease(k), q.y - Math.sin(k * Math.PI) * 30); g.rotate(a * 1.6 * ease(k * 1.3)); g.scale(q.face * CAIXA.s * (q.gr ?? 1), CAIXA.s * (q.gr ?? 1)); g.drawImage(this.poseSoldado(q.team, q.classe, 'anda', 0, k < 0.2), -CAIXA.x, -CAIXA.y, CAIXA.w, CAIXA.h); g.restore(); }
  tombar(q) { // o que caiu fica no chão: a arma de quem saiu da luta
    const { x, y, w, h } = ARENA, e = this.k; if (!this.restos) this.restos = new OffscreenCanvas(Math.ceil(w * e), Math.ceil(h * e)); const g = this.g, c = this.restos.getContext('2d'); c.setTransform(e, 0, 0, e, 0, 0); c.translate(q.x - x, q.y - y); { const e = q.classe === 'heroi' ? 0.9 : 0.44; c.scale(e, e); } c.rotate(q.a + ((q.x * 7) % 3)); c.globalAlpha = 0.62; this.g = c; emblema(this, this.T[q.team], q.team, q.classe === 'heroi' ? 'espada' : q.classe); this.g = g;
  }
  tiro(f) {
    const g = this.g, k = clamp(f.t / f.dur), pos = (u) => [lerp(f.x0, f.x1, u), lerp(f.y0, f.y1, u) - Math.sin(u * Math.PI) * f.alto], [x, y] = pos(k), [X, Y] = pos(Math.max(0, k - 0.04)), a = Math.atan2(y - Y, x - X), T = this.T[f.team];
    if (f.fogo) { for (const [d, r] of [[0.1, 15], [0.05, 20]]) { const [p, q] = pos(Math.max(0, k - d)); this.halo(p, q, r, '#ff7a1a', 0.6); } this.halo(x, y, 42, '#ff8a2a', 0.95); g.fillStyle = T.c; g.beginPath(); g.arc(x, y, 11, 0, TAU); g.fill(); g.fillStyle = '#fff3c0'; g.beginPath(); g.arc(x, y, 6.5, 0, TAU); g.fill(); return; }
    const c = Math.cos(a) * 15, s = Math.sin(a) * 15; g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = 7; g.beginPath(); g.moveTo(x - c, y - s); g.lineTo(x + c, y + s); g.stroke(); g.strokeStyle = T.l; g.lineWidth = 3.4; g.stroke();
  }
  hudGuerra(sim) { // quantos restam de cada lado, por classe, e a barra que o maior exército empurra
    const g = this.g, bw = 470, gap = 36, x0 = (W - bw * 2 - gap) / 2, y = 204, [A, B] = sim.vivos, L = bw * 2 + gap;
    sim.dupla.forEach((i, c) => {
      const T = this.T[i], x = x0 + c * (bw + gap), n = sim.vivos[c], s = 1 + this.pop[i] * 0.16; this.label(T.name, x + 2, y, 60, T.c, { align: 'left' }); g.save(); g.translate(x + bw - 62, y - 5); g.scale(s, s); this.label(String(n), 0, 0, 92, n >= sim.vivos[1 - c] ? '#fff' : '#ffb0b0'); g.restore();
      Object.keys(CLASSES).filter((k) => k !== 'heroi').forEach((k, j) => { const q = sim.cont[c][k], X = x + 28 + j * 118; g.save(); if (!q) g.globalAlpha = 0.3; g.save(); g.translate(X, y - 84); g.scale(0.5, 0.5); emblema(this, T, i, k); g.restore(); this.label(String(q), X + 34, y - 82, 42, '#fff', { align: 'left' }); g.restore(); });
    });
    this.cabo = lerp(this.cabo ?? 0.5, A + B ? clamp(A / (A + B), 0.04, 0.96) : 0.5, 0.12); const m = x0 + L * this.cabo; this.path('#1d1924', (g) => g.roundRect(x0, y + 38, L, 30, 8), 8);
    g.fillStyle = this.T[sim.dupla[0]].c; g.fillRect(x0 + 3, y + 41, m - x0 - 3, 24); g.fillStyle = this.T[sim.dupla[1]].c; g.fillRect(m, y + 41, x0 + L - 3 - m, 24); this.path('#fff', (g) => g.roundRect(m - 5, y + 33, 10, 40, 4), 5);
    if (!this.winAt) sim.herois.forEach((h, c) => { // a vida e o poder de cada herói
      const T = this.T[h.team], mx = c ? x0 + L - 46 : x0 + 46, bx = c ? x0 + L - 266 : x0 + 104, w = 162; g.save(); if (!h.vivo) g.globalAlpha = 0.4; medalha(this, h.team, mx, 332, h.poder, T.c); this.label(h.vivo ? 'Herói' : 'Caiu', c ? bx + w : bx, 310, 36, h.vivo ? T.c : '#ff7a86', { align: c ? 'right' : 'left' });
      this.path('#1d1924', (g) => g.roundRect(bx - 3, 332, w + 6, 22, 6), 7); const r = clamp(h.hp / h.max), q = clamp(this.hp[h.team]); g.fillStyle = '#fff'; g.fillRect(c ? bx + w * (1 - q) : bx, 335, w * q, 16); g.fillStyle = T.c; g.fillRect(c ? bx + w * (1 - r) : bx, 335, w * r, 16); g.restore(); });
    if (!this.winAt) { const s = 'Formação ' + sim.formacao; g.save(); g.translate(W / 2, 322); this.path('#4c4657', (g) => g.roundRect(-196, -34, 392, 68, 14)); this.path('#1d1924', (g) => g.roundRect(-187, -26, 374, 52, 9), 0); this.label(s, 0, 3, 37, '#fff', { lw: 0.01 }); g.restore(); }
  }
  herois(sim) { // antes da luta: o herói de cada lado aparece no canto e provoca o outro
    const g = this.g, A = sim.abre, t = sim.frame / FPS, sai = ease((t - A.some) / 0.22); if (t > A.dura + 3) return;
    if (sai < 1) sim.falantes.forEach((team, l) => {
      const u = t - A.heroi[l]; if (u < 0) return; const T = this.T[team], [d, base] = A.lugares[l], x = (d < 0 ? W - 172 : 172) - d * 380 * (1 - Math.min(back(u / 0.28), 1.06) + sai), G = t - (A.grito[l] ?? 99), urra = G > 0 && G < 0.95, fala = u > 0.12 && u < 0.8 ? Math.abs(Math.sin(u * 15)) : 0;
      g.save(); g.translate(x, base); g.scale(d, 1); this.halo(0, -140, 260, T.c, 0.55);
      this.path(T.c, (g) => g.roundRect(-138, -252, 276, 252, 30), 14); this.path(T.d, (g) => g.roundRect(-124, -238, 248, 224, 20), 0);
      g.save(); g.beginPath(); g.rect(-400, -600, 800, 562); g.roundRect(-124, -60, 248, 46, 20); g.clip(); const N = temArte((sim.magos ? 'mago-' : 'corpo-') + this.id(team)); if (N) { g.beginPath(); g.rect(-400, -600, 800, 390); g.rect(-131, -215, 600, 215); g.clip(); } g.translate(N ? 2 : -14, 62 - fala * 9 - (urra ? Math.abs(Math.sin(G * 10)) * 16 : 0)); g.scale(2.05, 2.05); g.rotate(urra ? -0.05 : fala * 0.04);
      const a = urra ? -1.25 + Math.sin(G * 20) * 0.12 : lerp(-0.95, -1.05, fala); if (sim.magos) { g.scale(0.92, 0.92); g.translate(-6, -4); soldado(this, T, team, 'mago', urra ? 'ataque' : 'anda', urra ? 2.2 : 0); } else { this.body(TEAMS.indexOf(T), T, 0, 0); g.translate(48, urra ? -86 : -66); g.rotate(a); this.weapon(TEAMS.indexOf(T)); this.punho(T, a, 13); } g.restore();
      g.restore();
    });
    if (sai < 1) sim.falantes.forEach((team, l) => { // as falas por cima de tudo
      const u = t - A.heroi[l], T = this.T[team], [d, , y] = A.lugares[l], dir = d < 0, b = back((u - 0.1) / 0.22) * (1 - sai); if (u < 0.1 || b <= 0.02) return; const s = sim.falas[l]; let z = 70; g.font = `${z}px "${FONT}"`; const tw = g.measureText(s).width; z = Math.min(z, (z * 610) / tw); const w = Math.min(tw, 610) + 74, x0 = dir ? W - 336 - w : 336;
      g.save(); g.translate(dir ? x0 + w : x0, y); g.scale(b, b); g.translate(dir ? -w : 0, 0); this.path('#fff', (g) => { g.roundRect(0, -58, w, 116, 26); const q = dir ? w : 0; g.moveTo(q + d * 2, -26); g.lineTo(q - d * 34, 14); g.lineTo(q + d * 2, 20); }, 14); this.path('#fff', (g) => g.roundRect(0, -58, w, 116, 26), 0); this.label(s, w / 2, 4, z, T.d, { lw: 0.01 }); g.restore();
    });
    if (this.berro) { const B = this.berro, k = back(B.t / 0.14) * (1 + B.t * 0.18); g.save(); g.globalAlpha = clamp((0.95 - B.t) * 5); const tropa = sim.soldados && !sim.torres; if (DEITADO) g.translate(tropa ? W * (B.lado ? 0.68 : 0.32) : W / 2, tropa ? 500 : 675); else if (tropa) g.translate(B.lado ? 420 : 660, B.y - (B.lado ? -20 : 40)); else g.translate(W / 2, sim.dupla && !sim.magos ? 760 : 930); g.rotate((B.lado ? 0.05 : -0.05) + Math.sin(this.f * 1.7) * 0.012); g.scale(k, k); this.label('RAAAH!', 0, 0, tropa ? 168 : 230, tropa ? this.T[B.team].c : '#fff'); g.restore(); }
  }
  squireDraw(s) {
    const g = this.g, T = this.T[s.team]; if (s.fade <= 0) return; g.save(); g.globalAlpha = s.fade;
    g.fillStyle = 'rgba(0,0,0,.4)'; g.beginPath(); g.ellipse(s.x, s.y, 27, 9, 0, 0, TAU); g.fill();
    if (s.carry) this.halo(s.x, s.y - 40, 95, s.carry.kind === 'flag' ? '#ffffff' : GOLD, 0.55);
    const hop = s.down > 0 ? 0 : Math.abs(Math.sin(s.walk * 1.3)) * 9 + (s.livre && this.sim.cerca ? pulo(this.sim, s.y) : 0); g.translate(s.x, s.y - hop); g.scale(s.face, 1);
    if (s.down > 0) { g.translate(0, -12); g.rotate(-1.45 * clamp(s.down * 5)); }
    if (temArte('esc-corpo-' + this.id(s.team))) guerreiro(g, this.id(s.team), s.down > 0 ? 0 : s.walk * 1.3, 'esc-'); else this.escudeiro(s, T);
    if (s.carry) { g.save(); g.translate(6, -52); this.itemArt(s.carry.kind, 0.72, T); g.restore(); }
    g.restore();
  }
  escudeiro(s, T) { // o desenho antigo, em código
    const g = this.g, k = Math.sin(s.walk * 1.3) * 7; this.path('#2b2733', (g) => g.roundRect(-15, -17 - Math.max(0, k), 12, 17, 4), 5); this.path('#2b2733', (g) => g.roundRect(4, -17 - Math.max(0, -k), 12, 17, 4), 5);
    this.path(T.c, (g) => { g.moveTo(-17, -50); g.lineTo(17, -50); g.lineTo(21, -14); g.lineTo(-21, -14); }, 5); g.fillStyle = WOOD; g.fillRect(-19, -28, 38, 6);
    this.path(SKIN, (g) => g.arc(2, -64, 20, 0, TAU), 5); this.path(T.d, (g) => { g.moveTo(-20, -66); g.quadraticCurveTo(-16, -92, 6, -88); g.quadraticCurveTo(24, -84, 23, -68); }, 5); // boina
    this.path(T.l, (g) => { g.moveTo(-10, -84); g.quadraticCurveTo(-34, -104, -40, -88); g.quadraticCurveTo(-26, -86, -14, -76); }, 4);
    g.fillStyle = INK; if (s.down > 0) { g.lineWidth = 3; g.strokeStyle = INK; for (const x of [4, 15]) { g.beginPath(); g.moveTo(x - 3, -65); g.lineTo(x + 3, -59); g.moveTo(x + 3, -65); g.lineTo(x - 3, -59); g.stroke(); } } else { g.beginPath(); g.arc(6, -62, 3.4, 0, TAU); g.arc(16, -62, 3.4, 0, TAU); g.fill(); }
  }
  itemArt(kind, k, T) {
    const g = this.g, n = { flag: 'bandeira', heart: 'vida', weapon: 'gigante', shield: 'escudo', fury: 'furia' }[kind]; g.scale(k, k);
    if (temArte(n)) { if (kind === 'flag') g.rotate(Math.sin(this.f * 0.16) * 0.05); else g.translate(0, -48); peca(g, n); }
    else if (kind === 'flag') { this.path(WOOD, (g) => g.roundRect(-5, -118, 10, 126, 4)); const u = Math.sin(this.f * 0.16) * 9; this.path('#ffffff', (g) => { g.moveTo(5, -114); g.quadraticCurveTo(36, -126 + u, 84, -108 + u); g.lineTo(66, -84 + u); g.lineTo(84, -60 + u); g.quadraticCurveTo(36, -72 + u, 5, -58); }); this.path('#e0263a', (g) => { g.moveTo(40, -72 + u * 0.6); g.bezierCurveTo(12, -90 + u * 0.6, 24, -108 + u * 0.6, 40, -95 + u * 0.6); g.bezierCurveTo(56, -108 + u * 0.6, 68, -90 + u * 0.6, 40, -72 + u * 0.6); }, 0); }
    else if (kind === 'heart') { g.translate(0, -48); this.path('#ff4354', (g) => { g.moveTo(0, 44); g.bezierCurveTo(-74, -6, -42, -62, 0, -24); g.bezierCurveTo(42, -62, 74, -6, 0, 44); }); this.path('#ffb3b0', (g) => g.ellipse(-20, -18, 9, 6, -0.7, 0, TAU), 0); }
    else if (kind === 'weapon') { g.translate(-26, -14); g.rotate(-Math.PI / 4); g.scale(0.85, 0.85); this.path('#ffe9a0', (g) => { g.moveTo(16, -16); g.lineTo(96, -15); g.lineTo(122, 0); g.lineTo(96, 15); g.lineTo(16, 16); }); this.path(GOLD, (g) => g.roundRect(6, -32, 14, 64, 5)); this.path(WOOD, (g) => g.roundRect(-24, -7, 30, 14, 4)); }
    else if (kind === 'shield') { g.translate(0, -48); this.shield(TEAMS[1], true); }
    else { g.translate(0, -44); this.path('#ff6a1a', (g) => { g.moveTo(0, 42); g.bezierCurveTo(-52, 38, -38, -8, -20, -22); g.bezierCurveTo(-16, -4, -8, -4, -6, -14); g.bezierCurveTo(-8, -40, 6, -56, 14, -62); g.bezierCurveTo(12, -34, 40, -20, 38, 12); g.bezierCurveTo(36, 34, 18, 42, 0, 42); }); this.path('#ffe066', (g) => { g.moveTo(0, 36); g.bezierCurveTo(-24, 32, -18, 6, 4, -10); g.bezierCurveTo(4, 6, 22, 8, 20, 22); g.bezierCurveTo(18, 34, 8, 36, 0, 36); }, 0); }
  }
  ground(it) {
    if (!it || it.by || (it.age > 6 && this.modo === 'demonios' && this.f % 14 < 5)) return; const g = this.g, k = back(it.age / 0.35), b = Math.sin(this.f * 0.09) * 6; g.fillStyle = 'rgba(0,0,0,.4)'; g.beginPath(); g.ellipse(it.x, it.y, 34, 11, 0, 0, TAU); g.fill();
    this.halo(it.x, it.y - 45, 135, it.kind === 'flag' ? '#ffffff' : GOLD, 0.5 + Math.sin(this.f * 0.12) * 0.12); g.save(); g.translate(it.x, it.y - (it.kind === 'flag' ? 0 : 8 + b)); this.itemArt(it.kind, Math.max(0.01, k)); g.restore();
  }
  label(s, x, y, size, color, o = {}) { const g = this.g; g.font = `${size}px "${FONT}"`; g.textAlign = o.align || 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = o.lw ?? size * 0.2; g.strokeStyle = INK; g.strokeText(s, x, y); g.fillStyle = color; g.fillText(s, x, y); }
  icon(kind, x, y, k) { // ícone centrado em x, y
    const g = this.g; g.save(); g.translate(x, y); g.scale(k, k);
    if (kind === 'heart') this.path('#ff4354', (g) => { g.moveTo(0, 44); g.bezierCurveTo(-74, -6, -42, -62, 0, -24); g.bezierCurveTo(42, -62, 74, -6, 0, 44); }, 12);
    else { g.translate(kind === 'flag' ? -30 : 0, kind === 'flag' ? 58 : 45); this.itemArt(kind, 1); }
    g.restore();
  }
  gains(sim, w, cx) { // o que o guerreiro ganhou, em cima do nome da cor dele
    const g = this.g, y = 146, n = this.gain[w.team]; if (!w.alive) return;
    if (n) { // acabou de ganhar: aviso grande
      g.font = `36px "${FONT}"`; const tw = g.measureText(n.s).width, bw = tw + 84, s = back(n.t / 0.25) * Math.min(1, 236 / bw);
      g.save(); g.globalAlpha = clamp((1.8 - n.t) * 6); g.translate(cx, y); this.halo(0, 0, 150, n.c, 0.5 * clamp(1.2 - n.t)); g.scale(s, s);
      this.path(n.c, (g) => g.roundRect(-bw / 2, -32, bw, 64, 16)); this.path('#1d1924', (g) => g.roundRect(-bw / 2 + 5, -27, bw - 10, 54, 12), 0);
      this.icon(n.kind, -bw / 2 + 38, 0, 0.46); this.label(n.s, -bw / 2 + 66, 2, 36, n.c, { align: 'left', lw: 0.01 }); g.restore(); return;
    }
    const L = []; // itens ativos (com o tempo acabando em volta) e o que o escudeiro está trazendo
    if (w.big > 0) L.push(['weapon', w.big / RULES.bigWeaponTime]); if (w.shield > 0) L.push(['shield', w.shield / RULES.shieldBlocks, w.shield]); if (w.fury > 0) L.push(['fury', w.fury / RULES.furyTime]);
    for (const it of [sim.flag, sim.item]) if (it?.by?.team === w.team) L.push([it.kind, 0, 0, true]);
    L.forEach(([kind, f, q, vindo], i) => {
      const x = cx + (i - (L.length - 1) / 2) * 66; g.save(); if (vindo) { g.globalAlpha = 0.85 + Math.sin(this.f * 0.2) * 0.15; g.translate(0, Math.sin(this.f * 0.2) * 4); }
      this.path('#1d1924', (g) => g.arc(x, y, 27, 0, TAU)); if (f > 0) { g.strokeStyle = GOLD; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.arc(x, y, 28, -TAU / 4, -TAU / 4 + TAU * f); g.stroke(); }
      this.icon(kind, x, y, kind === 'flag' ? 0.34 : 0.4); if (q) this.label(String(q), x + 22, y + 20, 32, '#fff'); g.restore();
    });
  }
  hud(sim) { // placar: 4 brasões com vida
    const g = this.g, bw = 228, gap = 20, x0 = (W - bw * 4 - gap * 3) / 2, y = 208;
    sim.warriors.forEach((w, i) => { const T = this.T[i], x = x0 + i * (bw + gap) + (sim.cores ? (i < 2 ? -18 : 18) : 0); g.save(); if (!w.alive) g.globalAlpha = 0.38;
      this.gains(sim, w, x + bw / 2);
      if (sim.kills) { // placar de demônios mortos; a coroa marca quem está na frente
        const n = sim.kills[i], lider = w.alive && n > 0 && n === Math.max(...sim.warriors.filter((o) => o.alive).map((o) => sim.kills[o.team])), s = 1 + this.pop[i] * 0.45;
        this.label(T.name, x + 2, y + 5, 32, w.alive ? T.c : '#8b8794', { align: 'left' }); g.save(); g.translate(x + bw - 32, y - 1); g.scale(s, s); this.label(String(n), 0, 0, 60, lider ? GOLD : '#fff'); g.restore();
        if (lider && !this.gain[i]) this.path(GOLD, (g) => { const cx = x + bw - 32, cy = y - 36; g.moveTo(cx - 19, cy + 8); g.lineTo(cx - 23, cy - 13); g.lineTo(cx - 9, cy - 4); g.lineTo(cx, cy - 19); g.lineTo(cx + 9, cy - 4); g.lineTo(cx + 23, cy - 13); g.lineTo(cx + 19, cy + 8); }, 5);
      } else this.label(T.name + (sim.cores ? ' ' + ((i % 2) + 1) : ''), x + bw / 2, y, 38, w.alive ? T.c : '#8b8794'); this.path('#1d1924', (g) => g.roundRect(x, y + 28, bw, 24, 7), 8);
      const real = clamp(w.hp / RULES.hp); if (this.hp[i] > 0.01) { g.fillStyle = '#fff'; g.fillRect(x + 3, y + 31, (bw - 6) * clamp(this.hp[i]), 18); } g.fillStyle = T.c; g.fillRect(x + 3, y + 31, (bw - 6) * real, 18); g.restore();
      if (w.alive) barraPoder(this, i, x + 3, y + 60, bw - 6, 9, w.poder, '#fff0ae'); if (!w.alive && sim.kills) this.label('morreu', x + bw / 2, y + 41, 28, '#ff7a86');
      if (!w.alive && !sim.kills) { g.strokeStyle = '#ff4354'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(x + bw / 2 - 26, y - 22); g.lineTo(x + bw / 2 + 26, y + 24); g.moveTo(x + bw / 2 + 26, y - 22); g.lineTo(x + bw / 2 - 26, y + 24); g.stroke(); } });
  }
  marca(x, y, size, o = {}) { // o nome do jogo: cada letra de Chromus numa das quatro cores, War em branco
    const g = this.g, a = 'Chromus', s = a + ' War'; this.label(s, x, y, size, '#fff', o); const x0 = x - g.measureText(s).width / 2; g.textAlign = 'left';
    [...a].forEach((l, i) => { g.fillStyle = TEAMS[i % 4].c; g.fillText(l, x0 + g.measureText(a.slice(0, i)).width, y); });
  }
  placa() { const g = this.g, k = DEITADO ? 1 : 1.1; g.save(); g.translate(W / 2, ARENA.y + ARENA.h + (DEITADO ? -4 : 14)); g.scale(k, k); this.path('#4c4657', (g) => g.roundRect(-150, -31, 300, 62, 14)); this.path('#1d1924', (g) => g.roundRect(-141, -23, 282, 46, 9), 0); this.marca(0, 2, 42, { lw: 0.01 }); g.restore(); } // plaquinha com o nome no muro de baixo, o vídeo todo
  draw(sim) {
    const g = this.g; g.setTransform(this.k, 0, 0, this.k, 0, 0); g.globalAlpha = 1; g.fillStyle = '#0a080e'; g.fillRect(0, 0, W, H);
    g.save(); const q = this.f * 2.1; g.translate(Math.sin(q) * this.shake, Math.cos(q * 1.3) * this.shake);
    this.sim = sim; const T = (this.f - this.winAt) / FPS; let z = 0; if (sim.grande) { const tela = ARENA, F = sim.festa; if (this.winAt) { z = ease((this.f - this.winAt - 25) / 60); if (F) { F.w.calma = calmo(T); if (F.w.calma) F.w.face = F.lado; } } g.save(); g.beginPath(); g.rect(lerp(tela.x, 0, z), lerp(tela.y, 0, z), lerp(tela.w, W, z), lerp(tela.h, H - tela.y, z)); g.clip(); this.gente = 1.2; noMundo(() => { enquadrar(this, tela, z, F); this.cena(sim, T, z); }); g.restore(); if (z < 1) { g.globalAlpha = 1 - z; this.walls(); this.placa(); g.globalAlpha = 1; } } else if (this.winAt) { const F = sim.festa, w = F?.w ?? (DEITADO ? sim.final ?? sim.warriors[sim.over] : sim.negro ? sim.warriors[sim.over] : { x: W / 2, y: 900 }); z = ease((this.f - this.winAt - 25) / 60); const s = 1 + z * (F ? 0.5 / Math.sqrt(F.esc) : 0.32), foco = F ? lerp(F.x0, F.x + F.lado * 30 * F.esc, z) : w.x, cx = clamp(foco, W / 2 / s, W - W / 2 / s), cy = (F ? lerp(F.y0, F.y, z) : w.y) - 60 * (F?.esc ?? 1); if (DEITADO) { g.translate(lerp(foco, Math.max(W * (F?.pares ? 0.73 : 0.69), W - 160 - (ARENA.x + ARENA.w - foco) * s), z), lerp(cy, Math.min(780, ARENA.y + 120 + (cy - ARENA.y) * s), z)); g.scale(s, s); g.translate(-foco, -cy); } else { g.translate(cx, lerp(cy, F ? 1080 : 1010, z)); g.scale(s, s); g.translate(-cx, -cy); } for (const p of F ? F.pares ?? [F] : []) { p.w.calma = calmo(T - (p.atraso ?? 0)); if (p.w.calma) p.w.face = p.lado; } } // a câmera chega perto do campeão
    if ((sim.negro || sim.nivel !== undefined) && !this.winAt) comCamera(this, sim, () => this.cena(sim, T, z)); else if (!sim.grande) this.cena(sim, T, z); g.restore(); this.frente(sim, z);
  }
  cena(sim, T, z) { // tudo o que está dentro da arena
    const g = this.g; this.floor(sim); if (sim.grande) estradas(this, sim); if (sim.sala) { g.globalAlpha = 0.17; g.fillStyle = ['', '#1f6f96', '#2f8a3a', '#7a2fb0', '#c01a1a'][sim.sala]; g.fillRect(ARENA.x, ARENA.y, ARENA.w, ARENA.h); g.globalAlpha = 1; } // cada sala tem a sua luz
    if (sim.pontes) caminhos(this, sim); if (sim.negro) chaoDaFila(this, sim); if (sim.nivel !== undefined) chaoDoDuelo(this, sim);
    for (const m of this.marks) { const T = this.T[m.team], k = back(m.t / 0.4); g.save(); g.globalAlpha = 0.85; g.translate(m.x, m.y); g.scale(k, k); g.fillStyle = 'rgba(0,0,0,.4)'; g.beginPath(); g.ellipse(0, 0, 40, 12, 0, 0, TAU); g.fill(); g.rotate(0.12); g.translate(0, -78); g.rotate(Math.PI / 2); g.scale(0.72, 0.72); this.weapon(TEAMS.indexOf(T)); g.restore(); }
    if (this.restos) g.drawImage(this.restos, ARENA.x, ARENA.y, ARENA.w, ARENA.h); if (sim.pontes) rio(this, sim); if (sim.soldados) this.sombras(sim.soldados);
    if (sim.grande) setas(this); else if (!this.vista) this.walls(); if (z < 1 && !sim.grande && !this.vista) { g.globalAlpha = 1 - z; this.placa(); g.globalAlpha = 1; }
    const urra = this.berro && !sim.soldados && sim.frame <= sim.abre.dura * FPS, pula = (x) => Math.abs(Math.sin(this.berro.t * 11 + x)) * 22; // guerreiros e escudeiros gritam de arma erguida
    if (sim.magos) chaoMagico(this, sim); if (sim.torres) { g.save(); g.beginPath(); g.rect(ARENA.x, ARENA.y, ARENA.w, ARENA.h); g.clip(); noChao(this); g.restore(); } else noChao(this); const list = [...(sim.torres ? torres(this, sim) : []), ...(sim.grande ? bosques(this, sim) : []), ...(sim.negro ? [[sim.cerca, () => cerca(this, sim)], ...(sim.etapa === 'chega' && !sim.negro.alive ? [[sim.negro.y, () => queda(this, sim)]] : [])] : []), ...sim.warriors.filter((w) => w.alive).map((w) => [w.y, () => { if (sim.nivel !== undefined) rastro(this, w, sim); this.boneco(urra ? { ...w, state: 'win' } : w, sim); }]), ...sim.squires.map((s) => [s.y, () => this.squireDraw(urra ? { ...s, y: s.y - pula(s.x) } : s)]), ...(sim.demons ?? []).map((d) => [d.y, () => this.demon(d)]), ...(sim.soldados ?? []).map((s) => [s.y, () => this.tropa(s, this.winAt)]), ...(this.quedas ?? []).map((q) => [q.y, () => this.queda(q)]), ...(this.tombos ?? []).map((q) => [q.y - 30, () => this.tomba(q)]), ...(this.winAt ? objetos(this, sim, T) : []), [sim.flag?.y, () => this.ground(sim.flag)], [sim.item?.y, () => this.ground(sim.item)]];
    if (sim.soldados) this.grita = sim.frame < sim.abre.some * FPS ? (sim.torres ? [0, 1, 2, 3] : sim.abre.grito).map((x) => sim.frame / FPS - (sim.torres ? sim.abre.grito[0] : x)) : null;
    list.sort((a, b) => (a[0] || 0) - (b[0] || 0)); for (const l of list) l[1](); if (sim.pontes) vidaPontes(this, sim); else if (sim.torres) vidaTorres(this, sim); if (sim.pedras) pedras(this, sim); for (const f of sim.tiros ?? []) this.tiro(f); if (sim.magos) { noAr(this, sim); dueloDeRaios(this, sim); }
    for (const p of this.parts) { const s = p.s * (p.kind === 'dust' ? 1.6 - p.life * 0.6 : p.life); g.globalAlpha = clamp(p.life * (p.kind === 'dust' ? 0.4 : 1.6)); g.fillStyle = p.color; if (p.kind === 'spark') { g.strokeStyle = p.color; g.lineWidth = s; g.lineCap = 'round'; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03); g.stroke(); } else if (p.kind === 'paper') { g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.fillRect(-9, -6 * Math.cos(p.rot * 2), 18, 12 * Math.cos(p.rot * 2)); g.restore(); } else { g.beginPath(); g.arc(p.x, p.y, s, 0, TAU); g.fill(); } } g.globalAlpha = 1;
    for (const r of this.rings) { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = clamp(r.a); g.strokeStyle = r.c; g.lineWidth = r.w * clamp(r.a); g.beginPath(); g.arc(r.x, r.y, r.r, 0, TAU); g.stroke(); g.restore(); }
    for (const c of this.claws) this.clawMark(c); for (const b of this.bolts) this.bolt(b); carregando(this, sim, ARENA); if (sim.nivel !== undefined) { if (!this.winAt) porCima(this, sim); forcas(this, sim); tensao(this, sim); } if (sim.negro) { forcas(this, sim); tensao(this, sim); escurece(this, sim); }
    if (sim.dupla) { for (const w of sim.warriors) if (w.alive && w.state === 'stun') for (let i = 0; i < 3; i++) { const a = this.f * 0.16 + (i * TAU) / 3, X = w.x + Math.cos(a) * 48, Y = w.y - 182 + Math.sin(a) * 13; this.path(GOLD, (g) => { for (let n = 0; n < 10; n++) { const q = (n / 10) * TAU - TAU / 4, r = n % 2 ? 6 : 15; g.lineTo(X + Math.cos(q) * r, Y + Math.sin(q) * r); } }, 5); } } // estrelas de tontura
    if (!sim.dupla && !this.winAt) for (const w of sim.negro ? (sim.etapa === 'luta' ? sim.alive() : []) : sim.warriors) if (w.alive) { // vida em cima do boneco
      const T = this.T[w.team], y = w.y - this.alto(w, sim), r = clamp(w.hp / (w.max ?? RULES.hp)), low = r < 0.25 && this.f % 20 < 10; this.path('#1d1924', (g) => g.roundRect(w.x - 56, y, 112, 15, 5), 6); g.fillStyle = '#fff'; g.fillRect(w.x - 54, y + 2, 108 * clamp(this.hp[w.team]), 11); g.fillStyle = low ? '#fff' : T.c; g.fillRect(w.x - 54, y + 2, 108 * r, 11); if (sim.cores) this.label(String((w.team % 2) + 1), w.x - 76, y + 8, 40, T.c); }
    if (!sim.soldados && !this.winAt) for (const w of sim.negro ? (sim.etapa === 'luta' ? sim.alive() : []) : sim.warriors) if (w.alive) barraPoder(this, w.team, w.x - 53, w.y - this.alto(w, sim) + 20, 106, 6, w.poder, '#fff0ae');
    for (const t of this.texts) { if (this.sim?.grande && !aVista(this, t.x, t.y, 70)) continue; const k = t.t / t.life, s = back(t.t / 0.16); g.save(); g.globalAlpha = clamp((1 - k) * 3); const m = (t.m ?? 150) * this.lente, [xa, xb] = this.sim?.grande ? [this.cam.topo.x - this.cam.topo.w / 2, this.cam.topo.x + this.cam.topo.w / 2] : this.vista ?? [0, W]; g.translate(clamp(t.x + t.vx * t.t, xa + m, xb - m), Math.max(sim.nivel !== undefined ? (this.vista?.[2] ?? ARENA.y) + 105 : ARENA.y + 35, t.y - ease(k) * 70)); g.scale(s * this.lente, s * this.lente); this.label(t.s, 0, 0, t.size, t.color); g.restore(); }
    if (sim.marchou && !sim.torres && !this.winAt) for (const h of sim.herois) if (h.vivo) { const y = h.y - (temArte('corpo-' + this.id(h.team)) ? 196 : 176), r = clamp(h.hp / h.max); this.path('#1d1924', (g) => g.roundRect(h.x - 46, y, 92, 13, 5), 6); g.fillStyle = '#fff'; g.fillRect(h.x - 44, y + 2, 88 * clamp(this.hp[h.team]), 9); g.fillStyle = this.T[h.team].c; g.fillRect(h.x - 44, y + 2, 88 * r, 9); barraPoder(this, h.team, h.x - 43, y + 18, 86, 5, h.poder, '#fff0ae'); }
    this.postos = []; if (!(sim.grande && this.banner)) for (const b of this.baloes ?? []) if (b.fim) { const m = this.g.getTransform(); b.tela = [m.a * b.w.x + m.e, m.d * b.w.y + m.f]; } else this.balao(b, sim); // no mapa grande o letreiro não divide a tela com os balões
    if (this.winAt) coracoes(this, sim, T);
    if (sim.negro && !this.winAt) { ameaca(this, sim); cartaz(this, sim); classificacao(this, sim); }
    if (sim.ofertas) { this.cartas(sim); this.placa(); }
  }
  frente(sim, z) { // o que fica na tela: placar, avisos e resultado
    const g = this.g;
    if (this.flash > 0.01) { g.globalAlpha = this.flash; g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
    g.save(); if (DEITADO) { if (z > 0) { sombraDoTexto(this, z); const v = g.createLinearGradient(0, 0, 0, ARENA.y); v.addColorStop(0.86, '#0a080e'); v.addColorStop(1, 'rgba(10,8,14,0)'); g.globalAlpha = z; g.fillStyle = v; g.fillRect(0, 0, W, ARENA.y); g.globalAlpha = 1; } if (sim.serie) rounds(this, sim); g.translate(0, -80); } // deitado: o placar da luta sobe um pouco e fica no meio dos rounds
    if (sim.kills) { // no fim o placar continua na tela
      if (z > 0 && !DEITADO) { g.globalAlpha = z; const v = g.createLinearGradient(0, 0, 0, 330); v.addColorStop(0, '#0a080e'); v.addColorStop(0.82, '#0a080e'); v.addColorStop(1, 'rgba(10,8,14,0)'); g.fillStyle = v; g.fillRect(0, 0, W, 330); g.globalAlpha = 1; }
      if (sim.pontes) hudPontes(this, sim); else if (sim.torres) hudTorres(this, sim); else if (sim.soldados) this.hudGuerra(sim); else if (sim.magos) hudMagos(this, sim, medalha); else if (sim.dupla) { const some = sim.nivel !== undefined && this.winAt ? 1 - (this.f - this.winAt) / 24 : 1; if (some > 0) { g.globalAlpha = some; this.hudDupla(sim); g.globalAlpha = 1; } if (!this.winAt) { this.faltam(sim); this.vidaChefe(sim); } } else { this.hud(sim); if (!this.winAt) this.faltam(sim); }
    } else { g.globalAlpha = DEITADO ? 1 : 1 - z; if (z < 1 || DEITADO) sim.negro ? hudTorneio(this, sim) : this.hud(sim); }
    g.restore();
    if (sim.abre && !this.winAt) this.herois(sim);
    const T0 = this.f / FPS, some = sim.abre ? sim.abre.heroi[0] + 0.05 : 2.3; if (T0 < some && !sim.serie) { const k = back(T0 / 0.25 + 0.55); g.save(); g.globalAlpha = clamp((some - T0) * (sim.abre ? 9 : 4)); g.translate(W / 2, sim.torres && !sim.pontes ? 900 : sim.soldados ? 922 : sim.magos ? 900 : sim.dupla ? 600 : 880); g.scale(k, k); this.label('Escolha sua cor', 0, -46, 112, '#fff'); this.label(sim.pontes ? 'Quem derruba a torre?' : sim.torres ? 'A última torre vence' : sim.soldados ? '100 contra 100' : sim.magos ? 'Quem domina mais chão?' : sim.negro ? 'Quem vence o torneio?' : sim.cores ? 'Dupla contra dupla' : sim.kills ? 'Quem mata mais demônios?' : 'Só 1 sai vivo', 0, 62, sim.kills ? 74 : 84, '#ff4354'); g.restore(); }
    if (this.banner) { const b = this.banner, k = back(b.t / 0.22); g.save(); g.globalAlpha = clamp((b.life - b.t) * 5); g.translate(W / 2, b.y ?? ARENA.y + 140); g.scale(k, k); this.label(b.s, 0, 0, b.z ?? 104, b.c); if (b.sub) this.label(b.sub, 0, 88, 62, b.subC); g.restore(); }
    for (const b of this.baloes ?? []) if (b.fim) this.balaoFinal(b);
    if (this.winAt) { const k = (this.f - this.winAt - 35) / FPS; if (k > 0 && sim.serie) resultado(this, sim, k, sim.cores ? PLURAL[this.id(this.winner)] : null); else if (k > 0) { const T = this.T[this.winner]; if (sim.negro) fimDoTorneio(this, sim, k); else { g.save(); g.translate(W / 2, sim.nivel !== undefined ? 235 : sim.kills ? 470 : 400); const s = back(k / 0.35); g.scale(s, s); this.label(sim.cores ? PLURAL[TEAMS.indexOf(T)] : T.name, 0, -60, 170, T.c); this.label(this.winner === 4 || sim.cores ? 'venceram!' : 'venceu!', 0, 70, 120, '#fff'); if ((sim.kills || sim.cores) && this.winner < 4 && sim.nivel === undefined) this.label(sim.resumo ?? sim.kills[this.winner] + ' demônios mortos', 0, 168, 64, GOLD); g.restore(); } if (sim.nivel !== undefined && !sim.serie) placarFinal(this, sim, k); if (sim.festa) contador(this, W / 2, sim.nivel !== undefined ? 642 : sim.kills ? 716 : sim.cores || sim.negro ? 646 : 575, (this.f - this.winAt) / FPS); if (k > 1) { g.save(); g.globalAlpha = clamp((k - 1) * 4); g.translate(W / 2, 1490); const m = back((k - 1) / 0.3); g.scale(m, m); this.marca(0, 0, 128); g.restore(); } const c = sim.festa ? 3.7 : 0.9; if (k > c) { g.globalAlpha = clamp((k - c) * 4); this.label(sim.negro && this.winner === 4 ? 'Quem derruba ele na próxima?' : 'Acertou? Comenta sua cor', W / 2, 1377, 66, '#fff'); g.globalAlpha = 1; } } }
  }
}
