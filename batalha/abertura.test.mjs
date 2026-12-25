// Confere que uma luta nova não repete a abertura da anterior e que os rivais trocam durante a luta: node abertura.test.mjs
import assert from 'node:assert/strict'; import { criar, aberturaNova, sortear, roteiro, avaliar, CORES, FINAL } from './luta.js'; import { MELHORIAS } from './masmorra.js'; import { CLASSES, FORMACOES } from './guerra.js'; import { ARENA } from './sim.js'; import { planejar } from './som.js'; import fs from 'node:fs';
import { fork } from 'node:child_process';
const parte = process.argv[2], so = (l) => l.filter((m) => m === parte); // cada modo é testado num processo, todos ao mesmo tempo
if (!parte) { const r = await Promise.all(['arena', 'demonios', 'masmorra', 'guerra', 'duplas', 'magos', 'torres'].map((m) => new Promise((ok) => fork(import.meta.filename, [m]).on('exit', ok)))); if (r.some(Boolean)) process.exit(1); console.log('tudo ok'); process.exit(0); }
if (parte === 'arena') {
const n = 4000, par = Array.from({ length: 4 }, () => [0, 0, 0, 0]), perto = (v, p, m) => assert.ok(Math.abs(v / n - p) < 0.03, m), duplas = {};
for (let i = 1; i <= n; i++) {
  const s = criar('arena', i); s.rival.forEach((r, t) => { par[t][r]++; assert.equal(s.rival[r], t, 'rivais em dupla'); assert.equal(s.warriors[t].target.team, r); });
  for (const w of s.warriors) assert.ok(w.x > 150 && w.x < 930 && w.y > 480 && w.y < 1420, 'nasce dentro da arena'); for (const a of s.warriors) for (const b of s.warriors) assert.ok(a === b || Math.hypot(a.x - b.x, a.y - b.y) > 400, 'ninguém nasce colado');
  assert.ok(criar('demonios', i).warriors.every((w) => !w.target)); const d = criar('masmorra', i).dupla; assert.notEqual(d[0], d[1]); duplas[[...d].sort().join('')] = (duplas[[...d].sort().join('')] ?? 0) + 1;
}
par.forEach((p, t) => p.forEach((c, r) => (r === t ? assert.equal(c, 0) : perto(c, 1 / 3, 'cada cor contra cada cor')))); assert.equal(Object.keys(duplas).length, 6); Object.values(duplas).forEach((c) => perto(c, 1 / 6, 'cada dupla'));
let variados = 0; for (let i = 1; i <= 200; i++) { const s = criar('arena', i), V = new Set([s.rival[0]]); while (s.alive().length === 4 && s.t < 60) { s.step(); V.add(s.rival[0]); } if (V.size === 3 || s.t < 14) variados++; } assert.ok(variados > 150, 'os quatro se enfrentam: ' + variados);
console.log('lutas em que cada cor enfrentou as três:', variados + '/200');
{ const a = roteiro(5, 'arena'); for (let i = 1; i < 200; i++) if (aberturaNova(i, 'arena', a)) assert.notEqual(criar('arena', i).fala, a.fala); }
}
if (parte === 'masmorra') {
for (let i = 1; i <= 120; i++) { const s = criar('masmorra', i), [a, b] = s.dupla; let mortes = 0; while (s.over === null) { s.step(); for (const e of s.events) { if (e.type === 'death') mortes++; if (e.type === 'cartas') for (const o of Object.values(s.ofertas)) assert.deepEqual(o.tres.map((k) => MELHORIAS[k].tipo), ['Ataque', 'Defesa', 'Velocidade']); } assert.ok(s.frame < 9000); } assert.equal(mortes, 0, 'ninguém morre no roguelike'); assert.equal(s.alive().length, 2); assert.equal(s.kills[s.over], Math.max(s.kills[a], s.kills[b]), 'ganha quem matou mais'); }
const x = roteiro(5, 'masmorra'), y = roteiro(5, 'masmorra'); assert.deepEqual(x, y, 'mesmo número, mesma luta');
}
if (parte === 'guerra') {
for (const [nome, f] of Object.entries(FORMACOES)) { const l = f(), c = {}; for (const [k] of l) c[k] = (c[k] ?? 0) + 1; assert.equal(l.length, 100, nome); for (const k in CLASSES) assert.equal(c[k], CLASSES[k].quantos, nome + ' ' + k); }
for (let i = 1; i <= 24; i++) {
  const s = criar('guerra', i), [A, B] = s.exercitos; A.forEach((a, j) => { assert.equal(a.classe, B[j].classe); assert.ok(Math.abs(a.x - B[j].x) < 1e-6 && Math.abs(a.y + B[j].y - (A[0].y + B[0].y)) < 1e-6, 'formação espelhada'); assert.ok(a.y > ARENA.y + 50 && B[j].y < ARENA.y + ARENA.h, 'dentro da arena'); });
  assert.ok(s.herois.every((h, l) => h.classe === 'heroi' && h.team === s.dupla[l] && h.hp > 5 * CLASSES.escudo.hp && CLASSES.heroi.dano[0] > 2 * CLASSES.espada.dano[1]), 'um herói mais forte de cada lado'); while (s.over === null) { s.step(); assert.ok(s.frame < 7200); } const v = s.dupla.indexOf(s.over); assert.equal(s.herois[1 - v].vivo, false); assert.equal(s.vivos[1 - v], 0); assert.equal(s.vivos[v], s.exercitos[v].filter((q) => q.vivo).length); assert.equal(s.vivos[v], Object.values(s.cont[v]).reduce((a, b) => a + b));
}
for (let i = 1; i <= 60; i++) { // antes da guerra: herói, grito, herói, grito e só então avançam, sem demorar
  const s = criar('guerra', i), L = []; let y = s.soldados[0].y; assert.ok(s.falas.length === 2 && s.falas.every((f) => f && !f.includes('{') && f.length <= 25), s.falas.join()); while (!s.marchou) { assert.equal(s.soldados[0].y, y); s.step(); L.push(...s.events); }
  assert.deepEqual(L.map((e) => e.type + (e.lado ?? '')), ['heroi0', 'grito0', 'heroi1', 'grito1', 'marchar']); assert.ok(L.at(-1).frame / 60 < 6.2);
}
{ const g = roteiro(5, 'guerra'); for (let i = 1; i < 40; i++) if (aberturaNova(i, 'guerra', g)) { const s = criar('guerra', i); assert.notEqual(s.formacao, g.formacao); assert.ok(!s.dupla.every((t) => g.dupla.includes(t))); } }
}
if (parte === 'duplas') {
  let dois = 0; for (let i = 1; i <= 150; i++) { // parceiro nunca fere parceiro, e a luta só acaba quando uma cor inteira caiu
    const s = criar('duplas', i), par = (t) => t >> 1; assert.deepEqual(s.cores, [s.par[0], s.par[0], s.par[1], s.par[1]]); assert.notEqual(s.par[0], s.par[1]); assert.ok([...s.cells].every((c) => s.par.includes(c)));
    while (s.over === null || s.overFrames < FINAL * 60) { const vida = s.warriors.map((w) => w.hp); s.step(); for (const e of s.events) if (e.type === 'hit') assert.notEqual(par(e.team), par(e.victim)); for (const w of s.warriors) if (w.alive && w.target?.alive && s.over === null) assert.notEqual(par(w.target.team), par(w.team)); assert.ok(s.frame < 9000); }
    const V = s.alive(); assert.ok(V.length && V.every((w) => par(w.team) === par(s.over))); assert.equal((s.festa.pares ?? [1]).length, V.length, 'uma princesa para cada herói vivo'); for (const p of s.festa.pares ?? []) assert.ok(p.w.alive && Math.abs(p.w.x - p.x) < 1); if (V.length === 2) dois++;
    if (i <= 40) assert.equal(avaliar(i, 'duplas').vence, CORES[roteiro(i, 'duplas').vencedor]);
  } assert.ok(dois > 20 && dois < 130, 'nem sempre sobra a mesma quantidade: ' + dois); console.log('dupla inteira de pé:', dois + '/150');
}
if (parte === 'magos') for (let i = 1; i <= 150; i++) { // o placar é verdadeiro: ganha quem tem mais chão, e só acaba quando não sobra chão livre
  const s = criar('magos', i), [a, b] = s.dupla; let menor = s.total; while (s.over === null) { s.step(); assert.ok(s.restam <= menor, 'o chão livre só diminui'); menor = s.restam; assert.ok(s.frame < 6000); } const c = [0, 0, 0, 0, 0]; for (const t of s.cells) c[t]++; assert.equal(c[4], 0); assert.equal(c[a] + c[b], s.total); assert.equal(s.over, c[a] > c[b] ? a : b); assert.equal(s.feitos, 2, 'dois duelos de raios'); if (i <= 40) assert.equal(avaliar(i, 'magos').vence, CORES[roteiro(i, 'magos').vencedor]);
}
if (parte === 'torres') { const tipos = {}, cantos = [0, 0, 0, 0]; let semFim = 0, boas = 0, perto = 0, largou = 0; for (let i = 1; i <= 120; i++) { const nota = avaliar(i, 'torres'); if (!nota) { semFim++; continue; } boas += nota.valida; const golpes = [0, 0, 0, 0], V = [[], [], [], []]; // luta que não acaba fica fora do sorteio // sai gente de 3 em 3, sorteada; torre no chão, cor fora; vence a última de pé
  const s = criar('torres', i), caiu = [false, false, false, false], levas = [0, 0, 0, 0], sai = [0, 0, 0, 0]; assert.equal(new Set(s.torres.map((h) => h.tx + ',' + h.ty)).size, 4, 'uma torre em cada canto');
  while (s.over === null) { s.step(); assert.ok(s.frame < 9000);
    for (const e of s.events) { if (e.type === 'leva') { assert.ok(!caiu[e.team]); levas[e.team]++; } if (e.type === 'sai') { assert.ok(!caiu[e.team], 'torre caída não solta ninguém'); sai[e.team]++; tipos[e.classe] = (tipos[e.classe] ?? 0) + 1; } if (e.type === 'torrecai') { assert.ok(!caiu[e.team]); caiu[e.team] = true; if (nota.valida) { assert.ok(golpes[e.team] >= 25, 'a torre cai apanhando: ' + golpes[e.team]); assert.ok(s.soldados.filter((q) => q.vivo && q.team !== e.team && s.ate(q, s.torres[e.team]) < 240).length >= 2, 'tem inimigo em volta'); } } if (e.type === 'golpe') { golpes[e.team]++; assert.ok(!caiu[e.por], 'cor que caiu não bate mais'); } }
    if (s.over === null && s.frame % 10 === 0) for (const h of s.torres) if (h.vivo && s.soldados.some((q) => q.vivo && !caiu[q.team] && q.team !== h.team && s.ate(q, h) < 200)) for (const q of s.soldados) if (q.vivo && q.team === h.team && s.ate(q, h) < 380 && q.st > 0.7) { perto++; if (q.alvo?.max) largou++; } // torre atacada: quem está perto defende, não vai atacar outra
    for (const h of s.torres) { const L = V[h.team]; L.push(h.hp / h.max); if (L.length > 60 && nota.valida) assert.ok(L.shift() - h.hp / h.max < 0.35, 'a torre não some de uma vez'); }
    for (const q of s.soldados) { assert.ok(q.vivo && (!caiu[q.team] || s.t - s.torres[q.team].caiu < 2.5), 'sem torre, a cor inteira cai logo depois'); assert.ok(q.x > ARENA.x && q.x < ARENA.x + ARENA.w && q.y > ARENA.y && q.y < ARENA.y + ARENA.h, 'dentro da arena'); } assert.deepEqual(s.vivos, [0, 1, 2, 3].map((t) => s.soldados.filter((q) => q.team === t).length), 'a conta do placar é verdadeira'); }
  assert.equal(caiu.filter(Boolean).length, 3); assert.equal(caiu[s.over], false); assert.ok(s.torres[s.over].hp > 0); levas.forEach((n, t) => assert.ok(sai[t] <= n * 3 && sai[t] >= n * 3 - 3, `de 3 em 3: ${sai[t]} em ${n} levas`)); cantos[s.lugar[s.over]]++; if (i <= 40) assert.equal(avaliar(i, 'torres').vence, CORES[roteiro(i, 'torres').vencedor]);
  } const T = Object.values(tipos), m = T.reduce((a, b) => a + b) / 4; assert.equal(T.length, 4); for (const n of T) assert.ok(Math.abs(n / m - 1) < 0.1, JSON.stringify(tipos)); assert.ok(Math.min(...cantos) > 12, 'nenhum canto perde sempre: ' + cantos); assert.ok(semFim <= 3 && boas > 30, `${semFim} sem fim, ${boas} boas`); assert.ok(perto > 10000 && largou / perto < 0.02, `${largou} de ${perto} largaram a torre`); console.log('largaram a torre atacada:', largou, 'de', perto, '| lutas boas para o sorteio:', boas, 'soldados por tipo:', tipos, 'vitórias por canto:', cantos.join());
}
for (const modo of so(['arena', 'demonios', 'masmorra', 'duplas', 'magos', 'torres'])) {
  let antes = roteiro(7, modo); for (let k = 0; k < 8; k++) { const seed = await sortear(k % 4, modo, antes, 150), a = roteiro(seed, modo); assert.equal(a.vencedor, k % 4); assert.ok(aberturaNova(seed, modo, antes)); if (modo === 'arena') assert.ok(a.rival.every((r, i) => r !== antes.rival[i])); if (a.dupla) assert.ok(!a.dupla.every((t) => antes.dupla.includes(t))); antes = a; }
}
for (const [modo, n] of [['arena', 4], ['demonios', 4], ['masmorra', 2], ['duplas', 4], ['magos', 2], ['torres', 4]].filter(([m]) => m === parte)) for (let i = 1; i <= 60; i++) { // nos outros modos: todos falam, gritam juntos, e ninguém se mexe antes disso
  const s = criar(modo, i), L = [], pos = () => JSON.stringify((s.torres ?? s.warriors).map((w) => [w.x, w.y, w.hp])), P = pos(); assert.equal(s.falas.length, n); assert.equal(new Set(s.falantes).size, n); assert.ok(s.falas.every((f) => f && !f.includes('{') && f.length <= 25), s.falas.join());
  for (let k = 0; k < s.abre.dura * 60; k++) { s.step(); L.push(...s.events); assert.equal(pos(), P); } assert.deepEqual(L.map((e) => e.type), [...Array(n).fill('heroi'), 'grito', ...(modo === 'demonios' ? ['roar'] : [])]); s.step(); assert.ok(s.t > 0); assert.ok(s.abre.dura < 5);
}
for (const modo of so(['arena', 'demonios', 'masmorra', 'guerra', 'duplas', 'magos', 'torres'])) for (let i = 1; i <= 12; i++) { const R = roteiro(i, modo); for (const m of ['sangue', 'cavalgada', 'requiem', 'esperanca', 'norte', 'areias']) { // cada música termina exatamente na vitória, quase sem mudar de velocidade
  const T = JSON.parse(fs.readFileSync(new URL(`musica/${m}.json`, import.meta.url))), p = planejar(R, 60, T.bpm); assert.ok(p.trechos.every((q) => T.trechos[q])); assert.ok(p.vel >= 0.95 && p.vel <= 1.05, 'velocidade ' + p.vel); assert.ok(p.entra >= 0.3 && p.entra < 9, 'entrada ' + p.entra); assert.ok(Math.abs(p.entra + (p.trechos.length * 4 + p.resto) * p.compasso - p.win) < 1e-6); assert.equal(p.trechos.at(-1), 'X');
} }
for (const modo of so(['demonios', 'masmorra'])) for (let i = 1; i <= 60; i++) { // a contagem na tela é verdadeira: desce de um em um e a luta só acaba no último
  const s = criar(modo, i); let n = s.total, menor = n; const avisos = []; assert.ok(n > 70); while (s.over === null) { s.step(); const mortos = s.events.filter((e) => e.type === 'dkill').length; assert.equal(s.restam, n - mortos); n = s.restam; for (const e of s.events) if (e.type === 'faltam') { assert.equal(e.n, n); avisos.push(n); } assert.ok(s.nascidos <= s.total); }
  if (s.over < 4) { assert.equal(s.restam, 0, 'acabou no último'); assert.equal(s.demons.length, 0); assert.ok(avisos.length >= 3, avisos.join()); }
}
for (const modo of so(['arena', 'demonios', 'masmorra', 'guerra', 'duplas', 'magos', 'torres'])) for (let i = 1; i <= 40; i++) { // especial: só com a barra cheia, um de cada vez, e o golpe sempre sai
  const s = criar(modo, i), P = [false, false, false, false]; let solto = 0, armado = 0; while (s.over === null) { s.step(); for (const e of s.events) { if (e.type === 'cheio' || e.type === 'vinganca') P[e.team] = true; if (e.type === 'especial') { assert.ok(P[e.team], 'só com a barra cheia'); P[e.team] = false; armado++; assert.ok((s.herois ?? s.warriors).filter((w) => w.alive && w.state === 'especial').length === 1); } if (e.type === 'solta') solto++; } } assert.equal(armado - solto, 0); assert.ok(solto >= 1 || (modo === 'torres' && avaliar(i, modo).valida === false), modo + ' ' + i); // luta de torres sem nenhum especial fica fora do sorteio
}
const eles = (s) => s.herois ?? s.warriors, dono = (s, e) => (s.exercitos ? s.exercitos[s.dupla ? s.dupla.indexOf(e.team) : e.team][e.i] : s.warriors[e.team]);
for (const modo of so(['arena', 'demonios', 'masmorra', 'guerra', 'duplas', 'magos', 'torres'])) for (let i = 1; i <= 25; i++) { // balõezinhos: curtos, só de quem está vivo, nunca no meio de um especial; e no fim a festa inteira
  const s = criar(modo, i), T = {}; let n = 0, ult = -9; while (s.over === null || s.overFrames < FINAL * 60) { s.step(); for (const e of s.events) { T[e.type] = (T[e.type] ?? 0) + 1; if (e.type !== 'fala') continue; n++; assert.equal(s.over, null); assert.ok(e.s.length <= 24 && !/[{}]|undefined/.test(e.s), e.s); assert.ok(eles(s).every((w) => !w.alive || w.state !== 'especial')); const w = dono(s, e); assert.ok(w.alive !== false && w.vivo !== false); assert.ok(e.frame / 60 - ult > 0.55); ult = e.frame / 60; } }
  assert.ok(n >= 6, modo + ' falas ' + n); if (s.over > 3) { assert.ok(!T.beijo); continue; } const F = s.festa; for (const k of ['moedas', 'bau', 'princesa', 'beijo']) assert.equal(T[k], F.pares && /p|j/.test(k) ? 2 : 1, modo + ' ' + k); if (F.pares) continue; assert.equal(F.w.team, s.over); assert.ok(F.w.vivo ?? F.w.alive); assert.ok(Math.abs(F.w.x - F.x) < 1 && Math.abs(F.w.y - F.y) < 1); if (modo === 'guerra' && s.herois.some((h) => h.vivo)) assert.equal(F.w.classe, 'heroi');
}
console.log(parte, 'ok');
