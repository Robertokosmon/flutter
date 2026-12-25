// Simula muitas lutas (em paralelo) e lista as mais emocionantes: node buscar.mjs [quantidade]
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'; import os from 'node:os';
import { Sim, RULES, FPS } from './sim.js';
const CORES = ['vermelho', 'azul', 'verde', 'amarelo'], KEYS = ['flag', 'weapon', 'shield', 'fury', 'block', 'clash', 'superblock', 'hit'];
function luta(seed) {
  const s = new Sim(seed), c = Object.fromEntries(KEYS.map((k) => [k, 0])); let lead = -1, trocas = 0, first = 0, clump = 0, n = 0;
  while (s.over === null && s.frame < FPS * 120) {
    s.step(); for (const e of s.events) { if (e.type in c) c[e.type]++; if (e.type === 'buff') c[e.kind]++; if (e.type === 'death' && !first) first = s.frame / FPS; }
    if (s.frame % 10) continue; const al = s.alive(), l = al.reduce((a, b) => (b.hp > a.hp + 60 ? b : a)).team; if (l !== lead) { lead = l; trocas++; }
    if (al.length > 2) { n++; const X = al.map((w) => w.x), Y = al.map((w) => w.y); if (Math.hypot(Math.max(...X) - Math.min(...X), Math.max(...Y) - Math.min(...Y)) < 420) clump++; }
  }
  if (s.over === null) return null; const dur = s.frame / FPS, fim = s.warriors[s.over].hp / RULES.hp, bolo = clump / n;
  const nota = (dur >= 30 && dur <= 45 ? 4 : 0) + (1 - fim) * 4 + Math.min(trocas, 10) * 0.25 + Math.min(c.flag, 5) * 0.5 + ['weapon', 'shield', 'fury'].filter((k) => c[k]).length + (first > 10 && first < 22 ? 2 : 0) + Math.min(c.clash, 6) * 0.2 + Math.min(c.superblock, 3) * 0.3 - bolo * 6;
  return { seed, nota: +nota.toFixed(2), dur: +dur.toFixed(1), first: +first.toFixed(1), vence: CORES[s.over], fim: +fim.toFixed(2), bolo: +bolo.toFixed(2), trocas, ...c };
}
if (!isMainThread) { const r = []; for (let i = workerData.a; i <= workerData.n; i += workerData.k) { const l = luta(i); if (l) r.push(l); } parentPort.postMessage(r); }
else {
  const n = +process.argv[2] || 1000, k = os.cpus().length;
  const all = (await Promise.all(Array.from({ length: k }, (_, i) => new Promise((r, j) => new Worker(new URL(import.meta.url), { workerData: { a: i + 1, n, k } }).on('message', r).on('error', j))))).flat();
  const pct = (key, p) => all.map((x) => x[key]).sort((a, b) => a - b)[Math.floor(p * all.length)];
  console.log(`${all.length}/${n} lutas terminaram |`, CORES.map((c) => `${c} ${all.filter((x) => x.vence === c).length}`).join(', '), '| duração p10/50/90', pct('dur', 0.1), pct('dur', 0.5), pct('dur', 0.9), '| amontoado p50', pct('bolo', 0.5));
  console.table(all.sort((a, b) => b.nota - a.nota).slice(0, 8));
}
