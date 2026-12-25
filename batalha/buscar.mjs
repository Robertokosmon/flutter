// Simula muitas lutas (em paralelo) e lista as mais emocionantes: node buscar.mjs [quantidade]
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'; import os from 'node:os';
import { avaliar, CORES } from './luta.js';
if (!isMainThread) { const r = []; for (let i = workerData.a; i <= workerData.n; i += workerData.k) { const l = avaliar(i); if (l) r.push(l); } parentPort.postMessage(r); }
else {
  const n = +process.argv[2] || 1000, k = os.cpus().length;
  const all = (await Promise.all(Array.from({ length: k }, (_, i) => new Promise((r, j) => new Worker(new URL(import.meta.url), { workerData: { a: i + 1, n, k } }).on('message', r).on('error', j))))).flat();
  const pct = (key, p) => all.map((x) => x[key]).sort((a, b) => a - b)[Math.floor(p * all.length)];
  console.log(`${all.length}/${n} lutas terminaram |`, CORES.map((c) => `${c} ${all.filter((x) => x.vence === c).length}`).join(', '), '| duração p10/50/90', pct('dur', 0.1), pct('dur', 0.5), pct('dur', 0.9), '| amontoado p50', pct('bolo', 0.5));
  console.table(all.sort((a, b) => b.nota - a.nota).slice(0, 8));
}
