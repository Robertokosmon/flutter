// Vídeo deitado (YouTube): melhor de 3 ou de 5 rounds, sempre com as mesmas duas cores. Quem ganha mais lutas ganha a série.
// Aqui também fica o Filme, que passa qualquer vídeo quadro a quadro: uma luta só, em pé, ou a série inteira.
import { FPS } from './sim.js';
import { View } from './draw.js';
import { avaliar, criar, roteiro, CORES } from './luta.js';
import { cartao, apagar } from './placar.js';
export const DE_DOIS = ['duplas', 'magos', 'masmorra', 'guerra', 'pontes']; // só os modos de duas cores têm rounds
const CARTAO = { primeiro: 3, outros: 2.2, decisivo: 2.7 }; // segundos do cartão antes de cada round
const PERDEDOR = { 3: [0, 1, 1], 5: [0, 1, 1, 2, 2, 2] }; // quantos rounds o perdedor ganha: em 3, um terço acaba em 2 a 0; em 5, um sexto em 3 a 0 e um terço em 3 a 1

// receita: { modo, n, par: [esquerda, direita], seeds, fala }. A mesma receita dá sempre o mesmo vídeo.
export function montar({ modo, n, par, seeds, fala }) {
  const placar = [0, 0], rounds = []; let ini = 0;
  seeds.forEach((seed, vez) => { // decide e quase (quem está a um round do título) vêm só do placar: o cartão não entrega que a série vai acabar
    const final = vez === seeds.length - 1, m = (n + 1) / 2, decide = placar.every((q) => q === m - 1), quase = decide ? -1 : placar.indexOf(m - 1), serie = { par, n, vez, placar: [...placar], final, decide, quase, fala, modo }, R = roteiro(seed, modo, serie), card = Math.round(FPS * (vez === 0 ? CARTAO.primeiro : decide ? CARTAO.decisivo : CARTAO.outros));
    placar[par.indexOf(R.vencedor)]++; rounds.push({ seed, serie, roteiro: R, card, ini, total: card + R.total }); ini += card + R.total;
  });
  return { modo, n, par, seeds, fala, seed: seeds[0], dupla: par, rounds, placar, total: ini, vencedor: rounds.at(-1).roteiro.vencedor };
}
export const avulsa = (seed, modo) => { const R = roteiro(seed, modo); return { ...R, rounds: [{ seed, serie: null, roteiro: R, card: 0, ini: 0, total: R.total }] }; }; // a luta única, em pé

// Sorteia as cores e simula lutas até ter boas vitórias para os dois lados. A série acaba quando um lado chega à maioria: pode ser 2 a 0 ou 2 a 1, 3 a 0, 3 a 1 ou 3 a 2.
export async function sortearSerie(vencedor, modo, n, antes = null, ms = n * (modo === 'guerra' || modo === 'pontes' ? 1000 : 600), perde = null) {
  const um = (L) => L[Math.floor(Math.random() * L.length)], velha = antes?.dupla ?? []; let v, p;
  do { v = vencedor ?? Math.floor(Math.random() * 4); p = um([0, 1, 2, 3].filter((c) => c !== v)); } while (velha.includes(v) && velha.includes(p)); // nunca a mesma dupla de cores duas vezes seguidas
  const par = Math.random() < 0.5 ? [v, p] : [p, v], boas = { [CORES[v]]: [], [CORES[p]]: [] }, quer = { [CORES[v]]: (n + 1) / 2, [CORES[p]]: perde ?? um(PERDEDOR[n]) }, t0 = performance.now(), total = quer[CORES[v]] + quer[CORES[p]], poucas = (c) => modo === 'guerra' && quer[c] > 0 && performance.now() - t0 < ms * 3 && new Set(boas[c].map((l) => l.formacao)).size < total, falta = () => Object.keys(quer).some((c) => boas[c].length < quer[c] || poucas(c)); // no 100 contra 100, insiste até ter formações diferentes para todos os rounds
 
  for (let k = 1; k < 3000 && (falta() || performance.now() - t0 < ms); k++) { const l = avaliar(1 + Math.floor(Math.random() * 1e9), modo, par); if (l && l.valida !== false) boas[l.vence].push(l); if (modo === 'guerra' || modo === 'pontes' || k % 3 === 0) await new Promise((r) => setTimeout(r)); }
  const usadas = new Set(), tira = (c) => { const L = boas[CORES[c]].sort((a, b) => b.nota - a.nota), i = Math.max(0, L.findIndex((l) => !l.formacao || !usadas.has(l.formacao))), [l] = L.splice(i, 1); usadas.add(l.formacao); return l.seed; }; // no 100 contra 100, cada round tem outra formação
  const ultimo = tira(v), resto = [...Array(quer[CORES[v]] - 1).fill(v), ...Array(quer[CORES[p]]).fill(p)].map(tira); for (let i = resto.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [resto[i], resto[j]] = [resto[j], resto[i]]; }
  return { modo, n, par, seeds: [...resto, ultimo], fala: 1 + Math.floor(Math.random() * 1e6) }; // a melhor luta do campeão fica para o fim
}

export class Filme {
  constructor(luta, g, k = 1) { this.luta = luta; this.g = g; this.k = k; this.frame = 0; this.entrar(0); }
  entrar(i) {
    const R = (this.R = this.luta.rounds[i]), velha = this.view; this.i = i; this.sim = criar(this.luta.modo, R.seed, R.serie); this.view = new View(this.g, this.k); this.view.vestir(this.sim);
    if (velha) for (const c of ['tropas', 'poses', 'glow', 'ouro']) if (velha[c]) this.view[c] = velha[c]; // bonecos já desenhados servem para o round seguinte
  }
  step() {
    if (this.frame - this.R.ini >= this.R.total && this.luta.rounds[this.i + 1]) this.entrar(this.i + 1);
    this.frame++; if (this.frame - this.R.ini > this.R.card) { this.sim.step(); this.view.update(this.sim); }
  }
  ir(n) {
    let i = this.luta.rounds.findLastIndex((R) => n > R.ini); if (i < 0) i = 0;
    if (n < this.frame || i !== this.i) { this.entrar(i); this.frame = this.R.ini; } while (this.frame < n) this.step();
  }
  draw() {
    const { R, view, sim } = this, l = this.frame - R.ini; view.draw(sim); if (!R.serie) return;
    if (l <= R.card) cartao(view, R.serie, l / FPS, R.card / FPS); else if (!R.serie.final) apagar(view, 1 - (R.total - l) / 16);
  }
}
