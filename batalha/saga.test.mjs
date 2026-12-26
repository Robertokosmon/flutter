// Confere os episódios da saga: falas que dão tempo de ler, vida que bate com a história, eventos em ordem e um casal de som e imagem do mesmo tamanho. node saga.test.mjs
import assert from 'node:assert'; import { EPISODIOS, abrirSaga } from './saga/saga.js'; import { TEAMS } from './draw.js'; import { limpa } from './saga/baloes.js'; import { compor, mixar, planejar, SR } from './som.js';
for (const n of Object.keys(EPISODIOS)) {
  const L = abrirSaga(+n), seg = L.total / 60; assert.ok(seg > 60 && seg < 180, 'duração ' + seg);
  for (const f of L.falas) { assert.ok(f.t >= 0 && f.t + f.dura <= f.cena.dur + 1e-6, `"${f.s}" passa do fim da cena`); const letras = limpa(f.s).length; assert.ok(f.dura >= 0.75 + letras * 0.026, `"${f.s}" some antes de dar para ler (${f.dura}s)`); }
  for (const f of L.falas) for (const h of L.falas) if (f !== h && f.cena === h.cena && f.x === undefined && h.t >= f.t && h.t < f.t + f.dura) assert.ok(h.t + 0.35 >= f.t + f.dura || [].concat(f.quem)[0] !== [].concat(h.quem)[0], `"${f.s}" e "${h.s}" ao mesmo tempo`);
  for (let i = 1; i < L.eventos.length; i++) assert.ok(L.eventos[i].frame >= L.eventos[i - 1].frame, 'eventos em ordem'); assert.ok(L.eventos.at(-1).frame < L.total);
  const vida = {}; for (const e of L.eventos) if (e.dano) vida[e.em.nome] = (vida[e.em.nome] ?? 100) - e.dano; const heroi = vida[TEAMS[L.heroi].name]; assert.equal(vida[L.guardiao.name], 0, 'o guardião cai no golpe final'); assert.ok(heroi > 0 && heroi <= 15, 'o herói sofre, mas fica de pé: ' + heroi);
  assert.equal(L.eventos.filter((e) => e.type === 'win').length, 1); for (const bpm of [100, 112, 140]) { const p = planejar(L, 60, bpm); assert.ok(Math.abs(p.entra - L.entra) < 1.4, 'a música explode no choque: ' + p.entra + ' ' + L.entra); }
  const s = mixar(compor(L, 60), true); assert.equal(s[0].length, Math.floor(seg * SR)); assert.ok(s[0].every(Number.isFinite)); console.log(`Casa ${n}: ${seg.toFixed(1)} s, ${L.falas.length} falas, ${L.eventos.length} eventos, vida`, vida);
}
