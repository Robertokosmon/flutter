// Simula muitas lutas (em paralelo), confere o equilíbrio e lista as melhores: node buscar.mjs [quantidade] [arena|duplas|demonios|masmorra|guerra|magos|torres|campo|pontes|torneio]
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'; import os from 'node:os';
import { avaliar, CORES } from './luta.js';
if (!isMainThread) { const r = []; for (let i = workerData.a; i <= workerData.n; i += workerData.k) { const l = avaliar(i, workerData.modo); if (l) r.push(l); } parentPort.postMessage(r); }
else {
  const n = +process.argv[2] || 1000, modo = process.argv[3] || 'arena', k = os.cpus().length;
  const all = (await Promise.all(Array.from({ length: k }, (_, i) => new Promise((r, j) => new Worker(new URL(import.meta.url), { workerData: { a: i + 1, n, k, modo } }).on('message', r).on('error', j))))).flat();
  const pct = (key) => { const v = all.map((x) => x[key]).sort((a, b) => a - b); return [0.1, 0.5, 0.9].map((p) => v[Math.floor(p * v.length)]).join('/'); };
  console.log(`${all.length}/${n} lutas terminaram |`, [...CORES, 'demonios', 'negro'].map((c) => `${c} ${all.filter((x) => x.vence === c).length}`).join(', '), '| p10/50/90:', (modo === 'arena' ? ['dur', 'bolo'] : modo === 'duplas' ? ['dur', 'first', 'bolo', 'trocas', 'vivos', 'virou', 'solta'] : modo === 'magos' ? ['dur', 'dif', 'maior', 'trocas', 'ultima', 'esfera', 'relampago', 'impacto', 'atinge', 'solta', 'teleporte', 'choquemagia'] : modo === 'guerra' ? ['dur', 'sobram', 'maior', 'trocas', 'ultima', 'lado', 'solta', 'heroi1', 'heroiVence'] : modo === 'pontes' ? ['dur', 'fim', 'queda1', 'caidas', 'dele', 'cerco', 'trocas', 'ultima', 'solta', 'lado'] : modo === 'torres' || modo === 'campo' ? ['dur', 'fim', 'queda1', 'queda2', 'trocas', 'ultima', 'gente', 'solta', 'canto'] : modo === 'torneio' ? ['dur', 'duelo', 'curto', 'longo', 'final', 'resta', 'aberta', 'igual', 'solta', 'flag', 'buff'] : modo === 'masmorra' ? ['dur', 'dif', 'decide', 'chefeEm', 'trocas', 'ultima'] : ['dur', 'vivos', 'dif', 'decide', 'trocas', 'morte1']).map((c) => c + ' ' + pct(c)).join(', '));
  console.table(all.sort((a, b) => b.nota - a.nota).slice(0, 6));
}
