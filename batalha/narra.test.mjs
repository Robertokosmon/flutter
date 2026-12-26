// O narrador só pode contar o que aconteceu. node --test narra.test.mjs
import test from 'node:test'; import assert from 'node:assert';
import { narrar, dura } from './narra.js'; import { criar } from './luta.js'; import { PRONTAS } from './prontas.js';
const NOME = ['Vermelho', 'Azul', 'Verde', 'Amarelo'];
test('narração do mapa grande', () => {
  const seeds = [515, 807, ...PRONTAS.campo.flatMap((L) => L.slice(0, 10))]; for (const seed of seeds) {
    const s = criar('campo', seed), quedas = [], donos = []; while (s.over === null) { s.step(); for (const e of s.events) { if (e.type === 'torrecai') quedas.push([s.frame / 60, e.team]); if (e.type === 'centro') donos.push([s.frame / 60, e.team]); } }
    const L = narrar(seed, 'campo', 900), diz = L.map((l) => l.s).join(' '); assert.deepEqual(L, narrar(seed, 'campo', 900), 'sempre igual'); assert.ok(L.length >= 10 && L.length <= 20, `${seed}: ${L.length} falas`); assert.ok(L.reduce((a, l) => a + l.s.length, 0) <= 900, 'cabe no preço'); assert.ok(!/\{|undefined|NaN/.test(diz), diz);
    assert.equal(L[0].tipo, 'abre'); const f = L.at(-1); assert.equal(f.tipo, 'vence'); assert.ok(f.s.includes(NOME[s.over].toUpperCase()), 'campeão certo'); for (let i = 1; i < L.length; i++) assert.ok(L[i].t >= L[i - 1].t + dura(L[i - 1].s) + 0.2, `${seed}: falas atropeladas em ${L[i].t}`);
    for (const l of L) { if (l.tipo === 'cai') assert.ok(quedas.some(([t, k]) => l.t >= t && l.t < t + 1.5 && new RegExp(NOME[k], 'i').test(l.s) || new RegExp(['vermelha', 'azul', 'verde', 'amarela'][k], 'i').test(l.s)), l.s); if (l.tipo === 'toma' || l.tipo === 'vira') assert.ok(donos.some(([t, k]) => l.t >= t && l.t < t + 2 && new RegExp(NOME[k], 'i').test(l.s)), l.s); }
  }
});
