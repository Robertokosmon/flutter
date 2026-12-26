// Modo "Dupla contra dupla": dois guerreiros de uma cor contra dois de outra. As regras são as do todos contra todos,
// só que parceiro não bate em parceiro. Os guerreiros são numerados de 0 a 3 e `cores` diz a cor de cada um.
import { Sim, DEITADO } from './sim.js';
export const VINGANCA = { poder: 100, vida: 260, forca: 1.35, couro: 0.62 }; // o que ganha quem perde o parceiro e fica sozinho contra dois

export class SimDuplas extends Sim {
  constructor(seed, par) {
    super(seed); this.modo = 'duplas'; let a = Math.floor(this.r() * 4), b = (a + 1 + Math.floor(this.r() * 3)) % 4; if (par) [a, b] = par; this.cores = [a, a, b, b]; this.par = [a, b]; this.rival0 = this.rival;
    for (let i = 0; i < this.cells.length; i++) this.cells[i] = this.cores[this.cells[i]]; // o chão guarda a cor, não o número
  }
  lugares() { if (DEITADO) return this.r() < 0.5 ? [1, 2, 0, 3] : [2, 1, 3, 0]; const g = Math.floor(this.r() * 4), v = this.r() < 0.5 ? 1 : 3; return [0, 1, 2, 3].map((k) => (g + k * v) % 4); } // parceiros sempre lado a lado; deitado, uma cor sai da esquerda e a outra da direita
  duplas() { this.rival = !this.rival ? (this.r() < 0.5 ? [2, 3, 0, 1] : [3, 2, 1, 0]) : this.rival[0] === 2 ? [3, 2, 1, 0] : [2, 3, 0, 1]; this.trocaT = this.rand(5, 7.5); }
  aliado(a, b) { return a.team >> 1 === b.team >> 1; }
  paint(x, y, rad, team, test) { super.paint(x, y, rad, this.cores ? this.cores[team] : team, test); }
  resumir() { const n = this.alive().length; this.resumo = n === 2 ? 'Os dois de pé!' : 'Só um sobrou de pé'; }
  onda(o, w) { if (this.alive().some((e) => this.aliado(e, o))) return; this.waves.push({ x: o.x, y: o.y, r: 0, from: this.cores[o.team], to: w.team }); } // o chão só muda de dono quando a dupla inteira cai
  caiu(o) { // o parceiro que ficou se enche de raiva
    const p = this.alive().find((e) => this.aliado(e, o)); if (!p || this.over !== null) return; p.vinga = true; p.poder = VINGANCA.poder; p.cheio = 0; p.hp = Math.min(1000, p.hp + VINGANCA.vida);
    this.emit('vinganca', { x: p.x, y: p.y, team: p.team });
  }
  dano(w, o, d) { return d * this.peso * (w.vinga ? VINGANCA.forca : 1) * (o.vinga ? VINGANCA.couro : 1); }
}
