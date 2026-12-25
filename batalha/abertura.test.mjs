// Confere que uma luta nova não repete a abertura da anterior e que os rivais trocam durante a luta: node abertura.test.mjs
import assert from 'node:assert/strict'; import { criar, aberturaNova, sortear, roteiro } from './luta.js'; import { MELHORIAS } from './masmorra.js';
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
const x = roteiro(5, 'masmorra'), y = roteiro(5, 'masmorra'); assert.deepEqual(x, y, 'mesmo número, mesma luta');
console.log('aberturas ok; lutas em que cada cor enfrentou as três:', variados + '/200');
