// Tipos de luta e sorteio: simula sem desenhar e dá nota para a emoção.
import { Sim, RULES, FPS, W, DEITADO, noMundo, conta, cede } from './sim.js';
import { PRONTAS } from './prontas.js';
import { SimDemonios } from './demonios.js';
import { SimMasmorra } from './masmorra.js';
import { SimGuerra } from './guerra.js';
import { SimDuplas } from './duplas.js';
import { SimMagos } from './magos.js';
import { SimTorres, TORRE } from './torres.js';
import { SimCampo } from './campo.js';
import { SimPontes, PONTES } from './pontes.js';
import { SimTorneio, NEGRO, TORNEIO } from './torneio.js';
import { FRASES, provocar } from './provoca.js';
import { FESTA, festejar } from './festa.js';
import { coroar, tagarelar } from './papo.js';
export const CORES = ['vermelho', 'azul', 'verde', 'amarelo'];
export const FINAL = FESTA.fim; // segundos de festa depois da vitória
const SEM_FESTA = 5; // quando o Cavaleiro Negro vence não há ouro nem princesa
export const RESULTADO = 3.6; // segundos entre a vitória e o round seguinte, numa série
const SORTE = 0.25; // torneio surpresa: a chance de o Cavaleiro Negro vencer
const MAXIMO = 200, LONGO = 480, [curtoD, longoD] = TORNEIO.duelo; // segundos: nenhuma luta passa de MAXIMO; o torneio, de LONGO
export const MODOS = { arena: Sim, demonios: SimDemonios, masmorra: SimMasmorra, guerra: SimGuerra, duplas: SimDuplas, magos: SimMagos, torres: SimTorres, campo: SimCampo, pontes: SimPontes, torneio: SimTorneio };
export const corDe = (s, i = s.over) => s.cores?.[i] ?? i; // no modo de duplas os guerreiros são numerados à parte
export const criar = (modo, seed, serie = null) => { // serie: { par, vez, final, ... } quando a luta é um dos rounds de um vídeo deitado
  const s = new MODOS[modo](seed, serie?.par), passo = s.step.bind(s); s.seed = seed; s.serie = serie; if (serie || (FRASES[modo] && !s.abre)) provocar(s, modo, serie ? serie.fala : seed, serie?.vez); // a guerra já provoca sozinha
  const f = () => { passo(); tagarelar(s, FPS); if (!serie || serie.final) festejar(s, FPS); coroar(s, FPS); }; s.step = s.grande ? () => noMundo(f) : f; return s; // só o último round tem festa
};
const KEYS = ['solta', 'flag', 'weapon', 'shield', 'fury', 'block', 'clash', 'superblock', 'hit'];

const entre = (v, deitado, emPe) => { const [a, b] = DEITADO ? deitado : emPe; return v > a && v < b; }; // a boa duração muda com o formato: a luta única, em pé, é mais longa que um round
function avaliarArena(seed, par, S = Sim) {
  const s = new S(seed, par), c = Object.fromEntries(KEYS.map((k) => [k, 0])); let lead = -1, trocas = 0, first = 0, clump = 0, n = 0, sozinho = -1;
  while (s.over === null && s.frame < FPS * 150) {
    s.step(); for (const e of s.events) { if (e.type in c) c[e.type]++; if (e.type === 'buff') c[e.kind]++; if (e.type === 'death' && !first) { first = s.frame / FPS; sozinho = e.team; } }
    if (s.frame % 10) continue; const al = s.alive(), l = s.par ? ((v) => (Math.abs(v) < 120 ? lead : v > 0 ? 0 : 1))(s.warriors[0].hp + s.warriors[1].hp - s.warriors[2].hp - s.warriors[3].hp) : al.reduce((a, b) => (b.hp > a.hp + 60 ? b : a)).team; if (l !== lead) { lead = l; trocas++; }
    if (al.length > 2) { n++; const X = al.map((w) => w.x), Y = al.map((w) => w.y); if (conta.hypot(Math.max(...X) - Math.min(...X), Math.max(...Y) - Math.min(...Y)) < 420) clump++; }
  }
  if (s.over === null) return null; const dur = s.frame / FPS, vivos = s.alive(), fim = vivos.reduce((a, w) => a + w.hp, 0) / RULES.hp / (s.par ? 2 : 1), virou = s.par && sozinho >> 1 === s.over >> 1 ? 1 : 0, bolo = clump / n;
  const nota = (entre(dur, [30, 45], [66, 88]) ? 4 : 0) - (DEITADO ? 0 : Math.max(0, dur - 90) * 0.3) + (1 - fim) * 4 + Math.min(trocas, 10) * 0.25 + Math.min(c.flag, 5) * 0.5 + ['weapon', 'shield', 'fury'].filter((k) => c[k]).length + (entre(first, [10, 22], [20, 48]) ? 2 : 0) + Math.min(c.clash, 6) * 0.2 + Math.min(c.superblock, 3) * 0.3 + Math.min(c.solta, 5) * 0.6 - bolo * 6 + virou * 2;
  return { seed, nota: +nota.toFixed(2), dur: +dur.toFixed(1), first: +first.toFixed(1), vence: CORES[corDe(s)], vivos: vivos.length, virou, fim: +fim.toFixed(2), bolo: +bolo.toFixed(2), trocas, ...c };
}

// Quantos demônios ainda faltavam quando ninguém mais podia alcançar o líder (0: decidida no último).
const decidida = (s, times) => { const k = times.map((t) => s.kills[t]).sort((a, b) => b - a); return k.length > 1 && k[0] - k[1] <= s.restam + (s.demons.some((d) => d.tipo === 'chefe') || (s.sala ?? 9) < 4 ? 4 : 0); };
function avaliarDemonios(seed, par) { // ninguém morre: vence quem matar mais
  const s = new SimDemonios(seed, par), [a, b] = s.dupla, D = []; let lead = -1, trocas = 0, ultima = 0, decide = 99, solta = 0, ini = 0;
  while (s.over === null && s.frame < FPS * 150) {
    s.step(); if (decidida(s, s.dupla)) decide = s.restam; for (const e of s.events) { if (e.type === 'solta') solta++; if (e.type === 'acerto') ini = s.t; if (e.type === 'acertou') D.push(+(s.t - ini).toFixed(1)); }
    const l = s.kills[a] === s.kills[b] ? lead : s.kills[a] > s.kills[b] ? a : b; if (l !== lead) { lead = l; trocas++; ultima = s.t; }
  }
  if (s.over === null) return null; const dur = s.frame / FPS, dif = Math.abs(s.kills[a] - s.kills[b]); // boa disputa: apertada, com viradas, e com os dois acertos de contas num tamanho bom
  const nota = (dif ? Math.max(0, 8 - dif * 1.5) : 1) + Math.min(trocas, 8) * 0.5 + (ultima / dur) * 4 + Math.max(0, 4 - decide) + Math.min(solta, 5) * 0.4 + (dur > 72 && dur < 92 ? 3 : 0) + D.filter((x) => x > 4 && x < 10).length;
  return { seed, nota: +nota.toFixed(2), valida: dur > 60 && dur < 105, dur: +dur.toFixed(1), vence: CORES[s.over], dupla: s.dupla.map((t) => CORES[t]).join(' x '), lado: s.dupla.indexOf(s.over), mortos: s.dupla.map((t) => s.kills[t]).join('/'), dif, decide, trocas, ultima: +ultima.toFixed(1), solta, acerto1: D[0], acerto2: D[1] };
}

function avaliarMasmorra(seed, par) {
  const s = new SimMasmorra(seed, par), salas = [0], [a, b] = s.dupla; let lead = -1, trocas = 0, ultima = 0, antesChefe = 0, decide = 100, chefeEm = 0;
  while (s.over === null && s.frame < FPS * 150) {
    s.step(); if (decidida(s, s.dupla)) decide = s.restam; for (const e of s.events) { if (e.tipo === 'chefe') chefeEm = s.restam; if (e.type === 'limpa') salas.push(+s.t.toFixed(1)); if (e.type === 'sala' && e.chefe) antesChefe = Math.abs(s.kills[a] - s.kills[b]); }
    const l = s.kills[a] === s.kills[b] ? lead : s.kills[a] > s.kills[b] ? a : b; if (l !== lead) { lead = l; trocas++; ultima = s.t; }
  }
  if (s.over === null) return null;
  const dur = s.frame / FPS, dif = Math.abs(s.kills[a] - s.kills[b]); // boa corrida: apertada, com viradas, e a última perto do fim
  const nota = (dif ? Math.max(0, 8 - dif) : 0) + Math.max(0, 3 - antesChefe * 0.4) + Math.min(trocas, 12) * 0.35 + (ultima / dur) * 4 + (dur < (DEITADO ? 62 : 94) ? 2 : 0) - (dur > (DEITADO ? 75 : 106) ? 4 : 0) + Math.max(0, 5 - decide * 0.7);
  return { seed, nota: +nota.toFixed(2), dur: +dur.toFixed(1), vence: CORES[s.over], dupla: s.dupla.map((t) => CORES[t]).join(' x '), mortos: s.dupla.map((t) => s.kills[t]).join('/'), dif, decide, chefeEm, antesChefe, trocas, ultima: +ultima.toFixed(1), salas: salas.join(' ') };
}
function avaliarGuerra(seed, par) {
  const s = new SimGuerra(seed, par); let lead = -1, trocas = 0, ultima = 0, maior = 0, solta = 0; const herois = [];
  while (s.over === null && s.frame < FPS * 120) { s.step(); for (const e of s.events) { if (e.type === 'solta') solta++; if (e.type === 'heroicaiu') herois.push(+s.t.toFixed(1)); } const d = s.vivos[0] - s.vivos[1], l = d > 1 ? 0 : d < -1 ? 1 : lead; maior = Math.max(maior, Math.abs(d)); if (l !== lead) { lead = l; trocas++; ultima = s.t; } }
  if (s.over === null) return null;
  const dur = s.t, sobram = Math.max(...s.vivos); // boa guerra: poucos de pé no fim, com viradas, e a última tarde
  const nota = Math.max(0, 9 - sobram * 0.6) + Math.min(trocas, 8) * 0.5 + (ultima / dur) * 5 + (entre(dur, [26, 40], [60, 80]) ? 2 : 0) + Math.min(solta, 5) * 0.5 + (herois.length && herois[0] < (DEITADO ? 14 : 28) ? -2 : 0);
  return { seed, nota: +nota.toFixed(2), dur: +dur.toFixed(1), vence: CORES[s.over], dupla: s.dupla.map((t) => CORES[t]).join(' x '), formacao: s.formacao, sobram, solta, heroi1: herois[0] ?? 99, heroiVence: s.herois.some((h) => h.team === s.over && h.vivo) ? 1 : 0, maior, trocas, ultima: +ultima.toFixed(1), lado: s.over === s.dupla[0] ? 0 : 1 };
}
function avaliarMagos(seed, par) {
  const s = new SimMagos(seed, par), [a, b] = s.dupla, c = { esfera: 0, relampago: 0, impacto: 0, atinge: 0, solta: 0, teleporte: 0, choquemagia: 0 }; let lead = -1, trocas = 0, ultima = 0, maior = 0;
  while (s.over === null && s.frame < FPS * 120) { s.step(); for (const e of s.events) if (e.type in c) c[e.type]++; const d = s.campo[a] - s.campo[b], l = d > 12 ? a : d < -12 ? b : lead; maior = Math.max(maior, Math.abs(d)); if (l !== lead) { lead = l; trocas++; ultima = s.t; } }
  if (s.over === null) return null; const dur = s.t, dif = Math.abs(s.campo[a] - s.campo[b]) / (s.total / 100); // bom duelo: decidido por pouco, com viradas até o fim
  return { seed, nota: +(Math.max(0, 8 - dif * 0.8) + Math.min(trocas, 8) * 0.6 + (ultima / dur) * 5 + (entre(dur, [30, 50], [60, 82]) ? 2 : 0) + Math.min(c.solta, 4) * 0.5).toFixed(2), dur: +dur.toFixed(1), vence: CORES[s.over], dupla: s.dupla.map((t) => CORES[t]).join(' x '), dif: +dif.toFixed(1), maior: +(maior / (s.total / 100)).toFixed(0), trocas, ultima: +ultima.toFixed(1), ...c };
}
function avaliarTorres(seed) {
  const s = new SimTorres(seed), quedas = [], c = { racha: 0, levas: 99, perto: 99 }, levas = [0, 0, 0, 0], H = [[], [], [], []]; let tombo = 0, lead = -1, trocas = 0, ultima = 0, gente = 0;
  while (s.over === null && s.frame < FPS * 150) {
    s.step(); for (const e of s.events) { if (e.type in c) c[e.type]++; if (e.type === 'leva') levas[e.team] += s.torres[e.team].hp < s.K.hp * 0.9; if (e.type === 'torrecai') { quedas.push(+s.t.toFixed(1)); c.levas = Math.min(c.levas, levas[e.team]); c.perto = Math.min(c.perto, s.soldados.filter((q) => q.vivo && q.team !== e.team && s.ate(q, s.torres[e.team]) < 240).length); } } gente = Math.max(gente, s.soldados.length);
    for (const h of s.torres) { const L = H[h.team]; L.push(h.hp); if (L.length > 60) tombo = Math.max(tombo, (L.shift() - h.hp) / h.max); } // a maior queda de vida em 1 segundo
    const V = s.torres.filter((h) => h.vivo), m = V.reduce((a, b) => (b.hp > a.hp ? b : a)); if (m.team !== lead && m.hp > (s.torres[lead]?.vivo ? s.torres[lead].hp + 25 : 0)) { lead = m.team; trocas++; ultima = s.t; }
  }
  if (s.over === null) return null; const dur = s.t, w = s.torres[s.over], fim = w.hp / w.max; // boa guerra: as torres caem uma de cada vez, quem vence quase caiu e já esteve atrás
  const nota = (dur > 74 && dur < 98 ? 4 : 0) - Math.max(0, dur - 100) * 0.5 + (1 - fim) * 5 + Math.min(trocas, 8) * 0.4 + (ultima / dur) * 3 + (quedas[0] > 28 && quedas[0] < 60 ? 1.5 : 0) + Math.min(quedas[1] - quedas[0], quedas[2] - quedas[1], 6) * 0.5;
  return { seed, nota: +nota.toFixed(2), valida: c.levas >= 3 && c.perto >= 2 && tombo < 0.34, // só vale luta em que toda torre caiu num cerco: gente em volta batendo, soldado ainda saindo dela, e a vida descendo aos poucos
    dur: +dur.toFixed(1), vence: CORES[s.over], canto: s.lugar[s.over], fim: +fim.toFixed(2), queda1: quedas[0], queda2: quedas[1], trocas, ultima: +ultima.toFixed(1), gente, ...c };
}
function avaliarCampo(seed) { // boa disputa: a catapulta troca de mão, todas as cores têm a sua vez, e quem vence quase caiu
  const s = new SimCampo(seed), quedas = [], T = [], pedras = [0, 0, 0, 0]; let gente = 0, cheio = 0; while (s.over === null && s.frame < FPS * MAXIMO) { s.step(); for (const e of s.events) { if (e.type === 'centro') T.push([s.t, e.team]); if (e.type === 'catapulta') pedras[e.team]++; if (e.type === 'torrecai') quedas.push(+s.t.toFixed(1)); } gente = Math.max(gente, s.soldados.length); cheio = Math.max(cheio, s.dentro.reduce((a, b) => a + b)); }
  if (s.over === null) return null; const dur = s.t, w = s.torres[s.over], fim = w.hp / w.max, donos = new Set(T.map((x) => x[1])).size, trocas = T.length, ultima = T.at(-1)[0], salto = Math.min(quedas[1] - quedas[0], quedas[2] - quedas[1]);
  return { seed, nota: +((dur > 62 && dur < 92 ? 4 : 0) + (1 - fim) * 6 + Math.min(trocas, 12) * 0.3 + donos + Math.min(salto, 12) * 0.2 - (Math.max(...pedras) / pedras.reduce((a, b) => a + b)) * 5).toFixed(2), valida: donos >= 3 && trocas >= 5 && fim < 0.8 && dur > 55 && dur < 105 && quedas[0] < 58 && salto > 3,
    dur: +dur.toFixed(1), vence: CORES[s.over], canto: s.lugar[s.over], fim: +fim.toFixed(2), queda1: quedas[0], queda2: quedas[1], trocas, donos, ultima: +ultima.toFixed(1), gente, cheio };
}
function avaliarPontes(seed, par) {
  const s = new SimPontes(seed, par), quedas = [], forca = (c) => s.sede[c].hp / PONTES.principal.hp * 1.6 + s.guardas[c].reduce((a, g) => a + g.hp / PONTES.guarda.hp, 0) * 0.7; let solta = 0, lead = -1, trocas = 0, ultima = 0, maior = 0, cerco = 0, inicio = 0, desce = 0, duelo = 0, abates = 0;
  while (s.over === null && s.frame < FPS * 200) {
    s.step(); for (const e of s.events) { if (e.type === 'solta') solta++; if (e.type === 'torrecai') quedas.push([+s.t.toFixed(1), s.dupla.indexOf(e.team), e.guarda]); if (e.type === 'pula') { if (e.duelo) duelo = s.t; else desce = s.t; } if (e.type === 'baixa' && desce && !duelo && s.desceu[1 - s.dupla.indexOf(e.team)]) abates++; }
    const d = forca(0) - forca(1), l = d > 0.12 ? 0 : d < -0.12 ? 1 : lead; maior = Math.max(maior, Math.abs(d)); if (l !== lead) { lead = l; trocas++; ultima = s.t; } if (!inicio && s.sede.some((h) => h.hp < h.max * 0.95)) inicio = s.t;
  }
  if (s.over === null) return null; const dur = s.t, v = s.dupla.indexOf(s.over), w = s.herois[v], fim = w.hp / w.max, G = quedas.filter((q) => q[2]), dele = G.filter((q) => q[1] === v).length, so = (duelo || dur) - desce, virada = quedas.find((q) => !q[2])[1] === v ? 1 : 0; cerco = desce - inicio; // boa batalha: cai guarda dos dois lados, a frente troca de mão e a principal de quem vence também apanha
  const teto = DEITADO ? 80 : 105, nota = (dur > teto * 0.67 && dur < teto ? 4 : 0) - Math.max(0, dur - teto - 3) * 0.5 + (1 - fim) * 4 + dele * 2.5 + Math.min(trocas, 6) * 0.5 + (ultima / dur) * 3 + Math.min(solta, 6) * 0.5 + Math.min(abates, 20) * 0.1 + (duelo ? 1.5 : 0);
  return { seed, nota: +nota.toFixed(2), valida: solta > 0 && dele > 0 && cerco > 5 && so > 8 && dur < 118, // só vale batalha em que os dois lados perderam alguma torre, houve especial, a principal não caiu num piscar de olhos e o herói deu trabalho no chão
    dur: +dur.toFixed(1), vence: CORES[s.over], dupla: s.dupla.map((t) => CORES[t]).join(' x '), lado: v, fim: +fim.toFixed(2), queda1: quedas[0][0], caidas: quedas.length, dele, cerco: +cerco.toFixed(1), so: +so.toFixed(1), duelo: duelo ? +(dur - duelo).toFixed(1) : 0, virada, abates, trocas, ultima: +ultima.toFixed(1), solta };
}
function avaliarTorneio(seed, quer = null) { // bom torneio: a vaga só se decide no último duelo, ninguém dispara e a final é apertada
  const s = new SimTorneio(seed), c = { solta: 0, flag: 0, buff: 0, crit: 0, salvou: 0, trava: 0, virada: 0 }, D = [], salvos = new Set(); let golpes = 0, ini = 0, aberta = false, menor = 1, igual = false, final0 = 0;
  while (s.over === null && s.frame < FPS * LONGO) {
    s.step(); for (const e of s.events) {
      if (e.final && e.type === 'lutem') golpes = 0; if (e.type === 'hit' && s.final && e.team !== NEGRO) golpes++; if (e.type in c) c[e.type]++; if (e.type === 'salvou') salvos.add(e.team); if ((e.type === 'derruba' && salvos.has(e.by)) || (e.type === 'win' && salvos.has(e.team))) c.virada++; if (e.type === 'lutem') { salvos.clear(); ini = s.frame; if (e.final) final0 = s.frame; if (s.n === 5) aberta = s.jogos[5].some((t, i) => { const T = s.tabela, o = s.jogos[5][1 - i], fora = T.filter((x) => x.team !== t && x.team !== o); return T[t].v + 1 >= Math.max(...fora.map((x) => x.v)) && T[t].v <= Math.max(T[o].v, ...fora.map((x) => x.v)); }); }
      if (e.type === 'derruba') { D.push((s.frame - ini) / FPS); if (quer !== null && (D.at(-1) < curtoD || D.at(-1) > longoD)) return null; } if (e.type === 'classifica') { const [a, b] = s.classificacao(); igual = a.v === b.v; if ((igual && Math.round(a.vida / 3) === Math.round(b.vida / 3)) || (quer !== null && ((quer !== NEGRO && a.team !== quer)))) return null; }
    } if (final0 && s.negro.alive) menor = Math.min(menor, s.negro.hp / s.negro.max);
  }
  if (s.over === null) return null; const dur = s.frame / FPS, fim = (s.frame - final0) / FPS, w = s.warriors[s.over], resta = w.hp / w.max, curto = Math.min(...D), longo = Math.max(...D), negro = s.over === NEGRO;
  return { seed, nota: +((aberta ? 4 : 0) + (igual ? 0 : 1.5) + (1 - resta) * 5 + (negro ? (1 - menor) * 3 : 0) + (fim > 38 && fim < 52 ? 2 : 0) + Math.min(c.virada, 3) * 1.6 + Math.min(c.salvou, 4) * 0.5 + Math.min(c.trava, 6) * 0.25 + Math.min(c.solta, 8) * 0.15).toFixed(2), valida: curto >= curtoD && longo <= longoD && fim >= curtoD && fim < 60 && golpes >= 10 && resta < 0.75 && c.salvou > 0, golpes,
    dur: +dur.toFixed(1), vence: negro ? 'negro' : CORES[s.over], vaga: CORES[s.campeao], aberta: +aberta, igual: +igual, curto: +curto.toFixed(1), longo: +longo.toFixed(1), duelo: +(D.reduce((a, b) => a + b) / 6).toFixed(1), final: +fim.toFixed(1), resta: +resta.toFixed(2), ...c };
}
export const avaliar = (seed, modo, par = null) => ({ torneio: avaliarTorneio, pontes: avaliarPontes, torres: avaliarTorres, campo: avaliarCampo, magos: avaliarMagos, duplas: (n, p) => avaliarArena(n, p, SimDuplas), arena: avaliarArena, demonios: avaliarDemonios, masmorra: avaliarMasmorra, guerra: avaliarGuerra })[modo](seed, par);

// Luta inteira de uma vez: duração, vencedor e todos os eventos (o som precisa saber o futuro).
export function roteiro(seed, modo = 'arena', serie = null) {
  const s = criar(modo, seed, serie), fim = () => (s.over === NEGRO && modo === 'torneio' ? SEM_FESTA : !serie || serie.final ? FINAL : RESULTADO), eventos = [], { rival } = s, inicio = saida(s);
  while (s.over === null || s.overFrames < fim() * FPS) { s.step(); eventos.push(...s.events); if (s.frame > FPS * (modo === 'torneio' ? LONGO : MAXIMO)) break; }
  return { seed, modo, saida: inicio, rival, dupla: s.dupla ?? s.par, cores: s.cores, larg: s.larg ?? W, formacao: s.formacao, fala: s.fala, total: s.frame, vencedor: corDe(s), eventos };
}

const saida = (s) => (s.torres ?? s.warriors).map((w) => (w.fora ? null : [w.x, w.y]));
// Uma abertura é nova quando toda cor sai de outro lugar e, na arena, ninguém repete o primeiro rival.
export function aberturaNova(seed, modo, antes) {
  if (!antes) return true; const s = criar(modo, seed), P = saida(s), mesmo = modo === antes.modo;
  if (modo === 'guerra' && mesmo && s.formacao === antes.formacao) return false; // outra formação
  if (mesmo && s.abre && s.fala === antes.fala) return false; // outra provocação
  const par = s.dupla ?? s.par; if (par) return !mesmo || !par.every((t) => antes.dupla.includes(t)); // outra dupla de cores
  return P.every((p, i) => !p || !antes.saida[i] || conta.hypot(p[0] - antes.saida[i][0], p[1] - antes.saida[i][1]) > 230) && (modo !== 'arena' || !mesmo || s.rival.every((r, i) => r !== antes.rival[i]));
}

// Sorteia lutas por ~1 segundo e devolve a melhor. vencedor: 0 a 3, ou null para surpresa. antes: roteiro da luta anterior.
export async function sortear(vencedor = null, modo = 'arena', antes = null, ms = modo === 'torneio' ? 3500 : modo === 'torres' || modo === 'pontes' ? 3500 : modo === 'guerra' ? 2500 : 1000) {
  if (PRONTAS[modo]) { // lutas longas demais para simular na hora: a lista já vem conferida (node prontas.mjs)
    const L = PRONTAS[modo].flatMap((q, c) => (vencedor === null || c === vencedor ? q : [])); for (let k = 0; k < 400; k++) { const seed = L[Math.floor(Math.random() * L.length)]; if (seed !== antes?.seed && aberturaNova(seed, modo, antes)) return seed; }
  }
  const t0 = performance.now(), negro = modo === 'torneio' && vencedor === null && Math.random() < SORTE; let best = null, n = 0; // no torneio surpresa, às vezes quem ganha é o Cavaleiro Negro
  while (n < 5000 && (!best || performance.now() - t0 < ms)) {
    const seed = 1 + Math.floor(Math.random() * 1e9); if (!aberturaNova(seed, modo, antes)) continue; if (vencedor !== null && !['arena', 'torres', 'campo', 'torneio'].includes(modo)) { const s = criar(modo, seed); if (!(s.dupla ?? s.par).includes(vencedor)) continue; } // sem a cor pedida nem vale simular
    const l = avaliar(seed, modo, modo === 'torneio' ? (negro ? NEGRO : vencedor) : null); n++; // no torneio, larga logo a luta que não serve
    if (l && l.valida !== false && (modo === 'torneio' && vencedor === null ? (l.vence === 'negro') === negro : vencedor === null || l.vence === CORES[vencedor]) && (!best || l.nota > best.nota)) best = l;
    if (['guerra', 'torres', 'campo', 'pontes'].includes(modo) || n % 3 === 0) await cede();
  }
  return best.seed;
}
