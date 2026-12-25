// Confere que uma luta nova não repete a abertura da anterior e que os rivais trocam durante a luta: node abertura.test.mjs
import assert from 'node:assert/strict'; import { criar, aberturaNova, sortear, roteiro } from './luta.js'; import { MELHORIAS } from './masmorra.js'; import { CLASSES, FORMACOES } from './guerra.js'; import { ARENA } from './sim.js'; import { planejar } from './som.js'; import fs from 'node:fs';
const n = 4000, par = Array.from({ length: 4 }, () => [0, 0, 0, 0]), perto = (v, p, m) => assert.ok(Math.abs(v / n - p) < 0.03, m), duplas = {};
for (let i = 1; i <= n; i++) {
  const s = criar('arena', i); s.rival.forEach((r, t) => { par[t][r]++; assert.equal(s.rival[r], t, 'rivais em dupla'); assert.equal(s.warriors[t].target.team, r); });
  for (const w of s.warriors) assert.ok(w.x > 150 && w.x < 930 && w.y > 480 && w.y < 1420, 'nasce dentro da arena'); for (const a of s.warriors) for (const b of s.warriors) assert.ok(a === b || Math.hypot(a.x - b.x, a.y - b.y) > 400, 'ninguém nasce colado');
  assert.ok(criar('demonios', i).warriors.every((w) => !w.target)); const d = criar('masmorra', i).dupla; assert.notEqual(d[0], d[1]); duplas[[...d].sort().join('')] = (duplas[[...d].sort().join('')] ?? 0) + 1;
}
par.forEach((p, t) => p.forEach((c, r) => (r === t ? assert.equal(c, 0) : perto(c, 1 / 3, 'cada cor contra cada cor')))); assert.equal(Object.keys(duplas).length, 6); Object.values(duplas).forEach((c) => perto(c, 1 / 6, 'cada dupla'));
let variados = 0; for (let i = 1; i <= 200; i++) { const s = criar('arena', i), V = new Set([s.rival[0]]); while (s.alive().length === 4 && s.t < 60) { s.step(); V.add(s.rival[0]); } if (V.size === 3 || s.t < 14) variados++; } assert.ok(variados > 150, 'os quatro se enfrentam: ' + variados);
for (const modo of ['arena', 'demonios', 'masmorra']) {
  let antes = roteiro(7, modo); for (let k = 0; k < 8; k++) { const seed = await sortear(k % 4, modo, antes, 150), a = roteiro(seed, modo); assert.equal(a.vencedor, k % 4); assert.ok(aberturaNova(seed, modo, antes)); if (modo === 'arena') assert.ok(a.rival.every((r, i) => r !== antes.rival[i])); if (modo === 'masmorra') assert.ok(!a.dupla.every((t) => antes.dupla.includes(t))); antes = a; }
}
for (let i = 1; i <= 120; i++) { const s = criar('masmorra', i), [a, b] = s.dupla; let mortes = 0; while (s.over === null) { s.step(); for (const e of s.events) { if (e.type === 'death') mortes++; if (e.type === 'cartas') for (const o of Object.values(s.ofertas)) assert.deepEqual(o.tres.map((k) => MELHORIAS[k].tipo), ['Ataque', 'Defesa', 'Velocidade']); } assert.ok(s.frame < 9000); } assert.equal(mortes, 0, 'ninguém morre no roguelike'); assert.equal(s.alive().length, 2); assert.equal(s.kills[s.over], Math.max(s.kills[a], s.kills[b]), 'ganha quem matou mais'); }
for (const [nome, f] of Object.entries(FORMACOES)) { const l = f(), c = {}; for (const [k] of l) c[k] = (c[k] ?? 0) + 1; assert.equal(l.length, 100, nome); for (const k in CLASSES) assert.equal(c[k], CLASSES[k].quantos, nome + ' ' + k); }
for (let i = 1; i <= 24; i++) {
  const s = criar('guerra', i), [A, B] = s.exercitos; A.forEach((a, j) => { assert.equal(a.classe, B[j].classe); assert.ok(Math.abs(a.x - B[j].x) < 1e-6 && Math.abs(a.y + B[j].y - (A[0].y + B[0].y)) < 1e-6, 'formação espelhada'); assert.ok(a.y > ARENA.y + 50 && B[j].y < ARENA.y + ARENA.h, 'dentro da arena'); });
  while (s.over === null) { s.step(); assert.ok(s.frame < 7200); } const v = s.dupla.indexOf(s.over); assert.equal(s.vivos[1 - v], 0); assert.equal(s.vivos[v], s.exercitos[v].filter((q) => q.vivo).length); assert.equal(s.vivos[v], Object.values(s.cont[v]).reduce((a, b) => a + b));
}
for (let i = 1; i <= 60; i++) { // antes da guerra: herói, grito, herói, grito e só então avançam, sem demorar
  const s = criar('guerra', i), L = []; let y = s.soldados[0].y; assert.ok(s.falas.length === 2 && s.falas.every((f) => f && !f.includes('{') && f.length <= 25), s.falas.join()); while (!s.marchou) { assert.equal(s.soldados[0].y, y); s.step(); L.push(...s.events); }
  assert.deepEqual(L.map((e) => e.type + (e.lado ?? '')), ['heroi0', 'grito0', 'heroi1', 'grito1', 'marchar']); assert.ok(L.at(-1).frame / 60 < 5.2);
}
for (const [modo, n] of [['arena', 4], ['demonios', 4], ['masmorra', 2]]) for (let i = 1; i <= 60; i++) { // nos outros modos: todos falam, gritam juntos, e ninguém se mexe antes disso
  const s = criar(modo, i), L = [], pos = () => JSON.stringify(s.warriors.map((w) => [w.x, w.y, w.hp])), P = pos(); assert.equal(s.falas.length, n); assert.equal(new Set(s.falantes).size, n); assert.ok(s.falas.every((f) => f && !f.includes('{') && f.length <= 25), s.falas.join());
  for (let k = 0; k < s.abre.dura * 60; k++) { s.step(); L.push(...s.events); assert.equal(pos(), P); } assert.deepEqual(L.map((e) => e.type), [...Array(n).fill('heroi'), 'grito', ...(modo === 'demonios' ? ['roar'] : [])]); s.step(); assert.ok(s.t > 0); assert.ok(s.abre.dura < 4);
}
{ const a = roteiro(5, 'arena'); for (let i = 1; i < 200; i++) if (aberturaNova(i, 'arena', a)) assert.notEqual(criar('arena', i).fala, a.fala); }
{ const g = roteiro(5, 'guerra'); for (let i = 1; i < 40; i++) if (aberturaNova(i, 'guerra', g)) { const s = criar('guerra', i); assert.notEqual(s.formacao, g.formacao); assert.ok(!s.dupla.every((t) => g.dupla.includes(t))); } }
for (const modo of ['arena', 'demonios', 'masmorra', 'guerra']) for (let i = 1; i <= 12; i++) { const R = roteiro(i, modo); for (const m of ['sangue', 'cavalgada', 'requiem', 'esperanca', 'norte', 'areias']) { // cada música termina exatamente na vitória, quase sem mudar de velocidade
  const T = JSON.parse(fs.readFileSync(new URL(`musica/${m}.json`, import.meta.url))), p = planejar(R, 60, T.bpm); assert.ok(p.trechos.every((q) => T.trechos[q])); assert.ok(p.vel >= 0.95 && p.vel <= 1.05, 'velocidade ' + p.vel); assert.ok(p.entra >= 0.3 && p.entra < 9, 'entrada ' + p.entra); assert.ok(Math.abs(p.entra + (p.trechos.length * 4 + p.resto) * p.compasso - p.win) < 1e-6); assert.equal(p.trechos.at(-1), 'X');
} }
for (const modo of ['demonios', 'masmorra']) for (let i = 1; i <= 60; i++) { // a contagem na tela é verdadeira: desce de um em um e a luta só acaba no último
  const s = criar(modo, i); let n = s.total, menor = n; const avisos = []; assert.ok(n > 70); while (s.over === null) { s.step(); const mortos = s.events.filter((e) => e.type === 'dkill').length; assert.equal(s.restam, n - mortos); n = s.restam; for (const e of s.events) if (e.type === 'faltam') { assert.equal(e.n, n); avisos.push(n); } assert.ok(s.nascidos <= s.total); }
  if (s.over < 4) { assert.equal(s.restam, 0, 'acabou no último'); assert.equal(s.demons.length, 0); assert.ok(avisos.length >= 3, avisos.join()); }
}
for (const modo of ['arena', 'demonios', 'masmorra']) for (let i = 1; i <= 40; i++) { // especial: só com a barra cheia, um de cada vez, e o golpe sempre sai
  const s = criar(modo, i), P = [false, false, false, false]; let solto = 0, armado = 0; while (s.over === null) { s.step(); for (const e of s.events) { if (e.type === 'cheio') P[e.team] = true; if (e.type === 'especial') { assert.ok(P[e.team], 'só com a barra cheia'); P[e.team] = false; armado++; assert.ok(s.warriors.filter((w) => w.alive && w.state === 'especial').length === 1); } if (e.type === 'solta') solto++; } } assert.equal(armado - solto, 0); assert.ok(solto >= 1, modo + ' ' + i);
}
const x = roteiro(5, 'masmorra'), y = roteiro(5, 'masmorra'); assert.deepEqual(x, y, 'mesmo número, mesma luta');
console.log('aberturas ok; lutas em que cada cor enfrentou as três:', variados + '/200');
