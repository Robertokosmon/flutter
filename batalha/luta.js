// Tipos de luta e sorteio: simula sem desenhar e dá nota para a emoção.
import { Sim, RULES, FPS } from './sim.js';
import { SimDemonios } from './demonios.js';
import { SimMasmorra } from './masmorra.js';
export const CORES = ['vermelho', 'azul', 'verde', 'amarelo'];
export const FINAL = 3.6; // segundos de comemoração depois da vitória
export const MODOS = { arena: Sim, demonios: SimDemonios, masmorra: SimMasmorra };
export const criar = (modo, seed) => new MODOS[modo](seed);
const KEYS = ['flag', 'weapon', 'shield', 'fury', 'block', 'clash', 'superblock', 'hit'];

function avaliarArena(seed) {
  const s = new Sim(seed), c = Object.fromEntries(KEYS.map((k) => [k, 0])); let lead = -1, trocas = 0, first = 0, clump = 0, n = 0;
  while (s.over === null && s.frame < FPS * 120) {
    s.step(); for (const e of s.events) { if (e.type in c) c[e.type]++; if (e.type === 'buff') c[e.kind]++; if (e.type === 'death' && !first) first = s.frame / FPS; }
    if (s.frame % 10) continue; const al = s.alive(), l = al.reduce((a, b) => (b.hp > a.hp + 60 ? b : a)).team; if (l !== lead) { lead = l; trocas++; }
    if (al.length > 2) { n++; const X = al.map((w) => w.x), Y = al.map((w) => w.y); if (Math.hypot(Math.max(...X) - Math.min(...X), Math.max(...Y) - Math.min(...Y)) < 420) clump++; }
  }
  if (s.over === null) return null; const dur = s.frame / FPS, fim = s.warriors[s.over].hp / RULES.hp, bolo = clump / n;
  const nota = (dur >= 30 && dur <= 45 ? 4 : 0) + (1 - fim) * 4 + Math.min(trocas, 10) * 0.25 + Math.min(c.flag, 5) * 0.5 + ['weapon', 'shield', 'fury'].filter((k) => c[k]).length + (first > 10 && first < 22 ? 2 : 0) + Math.min(c.clash, 6) * 0.2 + Math.min(c.superblock, 3) * 0.3 - bolo * 6;
  return { seed, nota: +nota.toFixed(2), dur: +dur.toFixed(1), first: +first.toFixed(1), vence: CORES[s.over], fim: +fim.toFixed(2), bolo: +bolo.toFixed(2), trocas, ...c };
}

function avaliarDemonios(seed) {
  const s = new SimDemonios(seed), c = { flag: 0, weapon: 0, shield: 0, fury: 0 }, mortes = []; let lead = -1, trocas = 0;
  while (s.over === null && s.frame < FPS * 120) {
    s.step(); for (const e of s.events) { if (e.type === 'flag') c.flag++; if (e.type === 'buff') c[e.kind]++; if (e.type === 'death') mortes.push(s.t); }
    const m = Math.max(...s.kills), l = s.kills.indexOf(m); if (l !== lead && s.kills[l] > (s.kills[lead] ?? -1)) { lead = l; trocas++; }
  }
  const dur = s.frame / FPS, vivos = s.alive(), dem = s.over === 4, k = vivos.map((w) => s.kills[w.team]).sort((a, b) => b - a), dif = k.length > 1 ? k[0] - k[1] : 9;
  const nota = [0, 1, 4, 5, 2][vivos.length] + (dif === 0 ? 1.5 : Math.max(0, 4 - dif)) + Math.min(trocas, 8) * 0.4 + Object.values(c).filter(Boolean).length * 0.6 + (mortes[0] > 14 ? 1.5 : 0);
  // se os quatro morrem não há cor vencedora: essas lutas ficam fora do sorteio
  return { seed, nota: +nota.toFixed(2), valida: !dem, dur: +dur.toFixed(1), vence: dem ? 'demonios' : CORES[s.over], vivos: vivos.length, mortos: s.kills.join('/'), total: s.kills.reduce((a, b) => a + b), dif, trocas, morte1: +(mortes[0] ?? 0).toFixed(1), ...c };
}

function avaliarMasmorra(seed) {
  const s = new SimMasmorra(seed), mortes = []; let lead = -1, trocas = 0; const salas = [0];
  while (s.over === null && s.frame < FPS * 150) {
    s.step(); for (const e of s.events) { if (e.type === 'death') mortes.push(s.t); if (e.type === 'limpa') salas.push(+s.t.toFixed(1)); }
    const [a, b] = s.dupla, l = s.kills[a] === s.kills[b] ? lead : s.kills[a] > s.kills[b] ? a : b; if (l !== lead) { lead = l; trocas++; }
  }
  if (s.over === null) return null;
  const dur = s.frame / FPS, vivos = s.alive(), [a, b] = s.dupla, dif = Math.abs(s.kills[a] - s.kills[b]), fim = vivos.length ? vivos[0].hp / vivos[0].max : 0;
  const nota = [0, 3, 2.5, 6, 7][s.sala] + (s.venceuChefe ? 3 : 0) + (vivos.length === 2 ? Math.max(0, 4 - dif) : mortes[0] / dur > 0.6 ? 3 : 0) + (1 - fim) * 3 + Math.min(trocas, 8) * 0.4 + (dur < 72 ? 2 : 0) - (dur > 85 ? 4 : 0);
  return { seed, nota: +nota.toFixed(2), dur: +dur.toFixed(1), vence: CORES[s.over], dupla: s.dupla.map((t) => CORES[t]).join(' x '), sala: s.sala + 1, chefe: !!s.venceuChefe, vivos: vivos.length, mortos: s.dupla.map((t) => s.kills[t]).join('/'), dif, trocas, morte1: +(mortes[0] ?? 0).toFixed(1), salas: salas.join(' ') };
}
export const avaliar = (seed, modo) => ({ arena: avaliarArena, demonios: avaliarDemonios, masmorra: avaliarMasmorra })[modo](seed);

// Luta inteira de uma vez: duração, vencedor e todos os eventos (o som precisa saber o futuro).
export function roteiro(seed, modo = 'arena') {
  const s = criar(modo, seed), eventos = [], { rival } = s, inicio = saida(s);
  while (s.over === null || s.overFrames < FINAL * FPS) { s.step(); eventos.push(...s.events); if (s.frame > FPS * 150) break; }
  return { seed, modo, saida: inicio, rival, dupla: s.dupla, total: s.frame, vencedor: s.over, eventos };
}

const saida = (s) => s.warriors.map((w) => (w.fora ? null : [w.x, w.y]));
// Uma abertura é nova quando toda cor sai de outro lugar e, na arena, ninguém repete o primeiro rival.
export function aberturaNova(seed, modo, antes) {
  if (!antes) return true; const s = criar(modo, seed), P = saida(s), mesmo = modo === antes.modo;
  if (modo === 'masmorra') return !mesmo || !s.dupla.every((t) => antes.dupla.includes(t)); // outra dupla de cores
  return P.every((p, i) => !p || !antes.saida[i] || Math.hypot(p[0] - antes.saida[i][0], p[1] - antes.saida[i][1]) > 230) && (modo !== 'arena' || !mesmo || s.rival.every((r, i) => r !== antes.rival[i]));
}

// Sorteia lutas por ~1 segundo e devolve a melhor. vencedor: 0 a 3, ou null para surpresa. antes: roteiro da luta anterior.
export async function sortear(vencedor = null, modo = 'arena', antes = null, ms = 1000) {
  const t0 = performance.now(); let best = null, n = 0;
  while (n < 5000 && (!best || performance.now() - t0 < ms)) {
    const seed = 1 + Math.floor(Math.random() * 1e9); if (!aberturaNova(seed, modo, antes)) continue;
    const l = avaliar(seed, modo); n++;
    if (l && l.valida !== false && (vencedor === null || l.vence === CORES[vencedor]) && (!best || l.nota > best.nota)) best = l;
    if (n % 3 === 0) await new Promise((r) => setTimeout(r));
  }
  return best.seed;
}
