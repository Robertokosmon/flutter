// Desenha todos os quadros com um canvas de mentira que reclama como o de verdade (raio negativo, número inválido): node desenho.test.mjs
import { fork } from 'node:child_process'; import { formato, W } from './sim.js'; import { usarChao } from './draw.js'; import { Filme, avulsa, sortearSerie, DE_DOIS } from './serie.js';
const TAREFAS = [...DE_DOIS.flatMap((m) => [[m, 3, 0], [m, 3, 1]]), ['magos', 5, 1], ...['arena', 'torneio', 'demonios', 'torres', 'campo', ...DE_DOIS].map((m) => [m, 0])];
if (!process.argv[2]) { const fila = [...TAREFAS]; let ruim = 0; await Promise.all([0, 1, 2].map(async () => { while (fila.length) { const [m, n, p = 0] = fila.shift(); if (await new Promise((ok) => fork(import.meta.filename, [m, n, p]).on('exit', ok))) ruim = 1; } })); if (ruim) process.exit(1); console.log('tudo ok'); process.exit(0); }
const RAIOS = { arc: [2], ellipse: [2, 3], arcTo: [4], createRadialGradient: [2, 5] }, nada = () => {}, metodo = (nome) => (...a) => {
  for (const x of a) if (typeof x === 'number' && !Number.isFinite(x)) throw new Error(`${nome}: número inválido em ${a}`);
  for (const i of RAIOS[nome] ?? []) if (a[i] < 0) throw new Error(`${nome}: raio negativo ${a[i]}`);
  if (/Gradient|Pattern/.test(nome)) return { addColorStop: (p, c) => { if (!(p >= 0 && p <= 1) || /NaN|undefined/.test(c)) throw new Error(`parada ${p} ${c}`); }, setTransform: nada };
  if (nome === 'measureText') return { width: String(a[0]).length * 12, actualBoundingBoxAscent: 20, actualBoundingBoxDescent: 5 }; if (nome === 'getImageData' || nome === 'createImageData') return { data: new Uint8ClampedArray(4 * a.at(-1) * a.at(-2)) }; if (nome === 'getTransform') return { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
};
const M = {}, falso = () => new Proxy({ globalAlpha: 1, lineWidth: 1 }, { get: (o, k) => (k in o ? o[k] : typeof k === 'string' ? (M[k] ??= metodo(k)) : undefined), set: (o, k, v) => { if (typeof v === 'number' && Number.isNaN(v)) throw new Error(k + ' = NaN'); o[k] = v; return true; } });
globalThis.OffscreenCanvas = class { constructor(w, h) { this.width = w; this.height = h; this.g = falso(); } getContext() { return this.g; } }; globalThis.Path2D = class { constructor() { return falso(); } };
usarChao({ width: 1672, height: 941 }); const [, , modo, n, perde] = process.argv; formato(+n > 0); const L = +n ? await sortearSerie(null, modo, +n, null, 300, +(perde ?? 1)).then(async (r) => (await import('./serie.js')).montar(r)) : avulsa(21, modo), f = new Filme(L, falso(), 1); let q = 0;
try { while (q < L.total) { f.step(); f.draw(); q++; } console.log(modo, +n ? L.rounds.length + ' rounds' : 'em pé', q, 'quadros ok', W); } catch (e) { console.error(modo, n, 'quadro', q, e.stack.split('\n').slice(0, 6).join('\n')); process.exit(1); }
