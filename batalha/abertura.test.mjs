// Confere que as posições e os primeiros rivais mudam de uma luta para a outra: node abertura.test.mjs
import assert from 'node:assert/strict'; import { criar, aberturaNova, sortear, roteiro } from './luta.js';
for (const modo of ['arena', 'demonios']) {
  const n = 6000, lugar = Array.from({ length: 4 }, () => [0, 0, 0, 0]), par = Array.from({ length: 4 }, () => [0, 0, 0, 0]);
  for (let i = 1; i <= n; i++) { const s = criar(modo, i); s.lugar.forEach((l, t) => lugar[t][l]++); s.rival?.forEach((r, t) => { par[t][r]++; assert.equal(s.rival[r], t, 'rivais em dupla'); assert.equal(s.warriors[t].target.team, r); }); if (modo === 'demonios') assert.ok(s.warriors.every((w) => !w.target)); }
  for (const l of lugar.flat()) assert.ok(Math.abs(l / n - 0.25) < 0.03, 'cada cor em cada lugar'); if (modo === 'arena') par.forEach((p, t) => p.forEach((c, r) => assert.ok(r === t ? c === 0 : Math.abs(c / n - 1 / 3) < 0.03, 'cada cor contra cada cor')));
  let antes = roteiro(7, modo); for (let k = 0; k < 8; k++) { const seed = await sortear(k % 4, modo, antes, 150), a = roteiro(seed, modo); assert.equal(a.vencedor, k % 4); assert.ok(aberturaNova(seed, modo, antes)); assert.ok(a.lugar.every((l, i) => l !== antes.lugar[i])); if (modo === 'arena') assert.ok(a.rival.every((r, i) => r !== antes.rival[i])); console.log(modo, seed, 'lugares', a.lugar.join(''), 'rivais', a.rival?.join('') ?? '-'); antes = a; }
}
console.log('aberturas ok');
