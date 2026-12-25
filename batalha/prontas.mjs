// Refaz prontas.js: simula muitas lutas do mapa grande e guarda as sementes das boas, separadas por quem vence. Rode de novo sempre que mudar uma regra desse modo.
// node prontas.mjs [quantidade] [quantas por cor]
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'; import os from 'node:os'; import fs from 'node:fs';
import { avaliar, CORES } from './luta.js';
if (!isMainThread) { const r = []; for (let i = workerData.a; i <= workerData.n; i += workerData.k) { const l = avaliar(i, 'campo'); r.push(l ?? { seed: i }); } parentPort.postMessage(r); }
else {
  const n = +process.argv[2] || 1200, por = +process.argv[3] || 100, k = os.cpus().length, all = (await Promise.all(Array.from({ length: k }, (_, i) => new Promise((r, j) => new Worker(new URL(import.meta.url), { workerData: { a: i + 1, n, k } }).on('message', r).on('error', j))))).flat();
  const fim = all.filter((l) => l.vence), L = CORES.slice(0, 4).map((c) => fim.filter((l) => l.vence === c && l.valida).sort((a, b) => b.nota - a.nota).slice(0, por).map((l) => l.seed)), q = (c) => { const v = fim.map((l) => l[c]).sort((a, b) => a - b); return [0.1, 0.5, 0.9].map((p) => v[Math.floor(p * v.length)]).join('/'); };
  fs.writeFileSync(new URL('./prontas.js', import.meta.url), `// Gerado por prontas.mjs: lutas longas já simuladas e aprovadas, por vencedor (vermelho, azul, verde, amarelo).\nexport const PRONTAS = { campo: ${JSON.stringify(L)} };\n`);
  console.log(`${fim.length}/${n} acabaram, ${fim.filter((l) => l.valida).length} boas | vence ${CORES.slice(0, 4).map((c) => c + ' ' + fim.filter((l) => l.vence === c).length).join(', ')} | canto ${[0, 1, 2, 3].map((c) => fim.filter((l) => l.canto === c).length)} | guardadas ${L.map((x) => x.length)} |`, ['dur', 'queda1', 'queda2', 'fim', 'trocas', 'solta', 'gente', 'tombo'].map((c) => c + ' ' + q(c)).join(', '));
}
