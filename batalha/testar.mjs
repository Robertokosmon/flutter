// Teste da página num navegador de verdade: toca, sorteia, grava e salva o MP4. node testar.mjs <pasta>
import { createRequire } from 'node:module'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import assert from 'node:assert';
const { chromium } = createRequire(import.meta.url)('playwright'), root = import.meta.dirname, out = process.argv[2] || 'saida'; fs.mkdirSync(out, { recursive: true });
const mime = { '.html': 'text/html', '.js': 'text/javascript' };
const srv = http.createServer((q, s) => { const f = path.join(root, path.normalize(new URL(q.url, 'http://x').pathname)); fs.readFile(f, (e, d) => (e ? s.writeHead(404).end() : s.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }).end(d))); });
await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const url = `http://localhost:${srv.address().port}/index.html`, b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
async function abrir(op) { const p = await b.newPage(op), erros = []; p.on('pageerror', (e) => erros.push(e.message)); p.on('console', (m) => m.type() === 'error' && !/favicon|404/.test(m.text()) && erros.push(m.text())); await p.goto(url); await p.waitForSelector('body.pronto'); return { p, erros }; }
const celular = { viewport: { width: 412, height: 800 }, hasTouch: true, isMobile: true };
await Promise.all([
  (async () => { // controles
    const { p, erros } = await abrir(celular); await p.screenshot({ path: out + '/celular.png' });
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, 'sem rolagem lateral');
    await p.click('#playzao'); await p.waitForTimeout(2500); const t = await p.$eval('#tempo', (e) => +e.value); assert(t > 40, 'player anda: ' + t);
    await p.click('#play'); const a = await p.$eval('#tempo', (e) => +e.value); await p.waitForTimeout(400); assert.equal(await p.$eval('#tempo', (e) => +e.value), a, 'pausa');
    await p.$eval('#tempo', (e) => { e.value = 1200; e.dispatchEvent(new Event('input')); e.dispatchEvent(new Event('change')); }); assert.match(await p.textContent('#relogio'), /^0:20/);
    for (const cor of [0, 1, 2, 3]) { const n = await p.textContent('#numero'); await p.check('#v-' + cor); await p.waitForFunction(() => /pronta/.test(document.getElementById('estado').textContent) && !document.getElementById('nova').disabled, null, { timeout: 60000 }); const m = await p.textContent('#numero'); assert.notEqual(m, n); const v = await p.evaluate(async (s) => (await import('./luta.js')).roteiro(s).vencedor, +m.match(/\d+/)[0]); assert.equal(v, cor, 'vencedor escolhido'); }
    await p.check('#v-s'); await p.waitForFunction(() => !document.getElementById('nova').disabled); await p.click('#t-demonios'); await p.waitForFunction(() => /pronta/.test(document.getElementById('estado').textContent) && !document.getElementById('nova').disabled, null, { timeout: 60000 });
    assert.equal(await p.evaluate(() => JSON.parse(localStorage.batalha).modo), 'demonios', 'modo guardado'); await p.reload(); await p.waitForSelector('body.pronto'); assert.equal(await p.isChecked('#t-demonios'), true, 'reabre no mesmo modo'); await p.click('#nova'); await p.waitForFunction(() => /pronta/.test(document.getElementById('estado').textContent) && !document.getElementById('nova').disabled, null, { timeout: 60000 });
    const n = await p.textContent('#numero'); await p.click('#anterior'); assert.notEqual(await p.textContent('#numero'), n); await p.click('#gravar'); await p.waitForFunction(() => /Gravando/.test(document.getElementById('estado').textContent)); await p.screenshot({ path: out + '/gravando.png' }); await p.click('#gravar'); await p.waitForFunction(() => /cancelada/.test(document.getElementById('estado').textContent)); assert.equal(await p.isDisabled('#nova'), false);
    console.log('controles ok; frames em 2,5 s de player:', t, 'som (ms):', await p.evaluate(async () => { const m = await import('./som.js'), l = (await import('./luta.js')).roteiro(1211), t = performance.now(); m.mixar(m.compor(l, 60), true); return Math.round(performance.now() - t); }), 'erros', erros.filter((e) => !/cancelado/.test(e)));
  })(),
  (async () => { // gravação completa
    const { p, erros } = await abrir({ viewport: { width: 1200, height: 800 }, acceptDownloads: true }); await p.screenshot({ path: out + '/computador.png' }); if (process.argv[3] === '30') await p.click('.op:nth-child(2)'); if (process.argv[4]) { await p.evaluate(([seed, modo]) => localStorage.setItem('batalha', JSON.stringify({ seed, modo, fluido: false })), [+process.argv[4], process.argv[5]]); await p.reload(); await p.waitForSelector('body.pronto'); }
    const t = Date.now(); await p.click('#gravar'); await p.waitForFunction(() => document.getElementById('gravar').textContent === 'Salvar vídeo' || document.querySelector('.erro'), null, { timeout: 500000 }); console.log(await p.textContent('#estado'), (Date.now() - t) / 1000 + 's', erros);
    const [d] = await Promise.all([p.waitForEvent('download'), p.click('#gravar')]); await d.saveAs(path.join(out, 'video.mp4')); console.log('baixou', d.suggestedFilename());
  })(),
]); await b.close(); srv.close();
