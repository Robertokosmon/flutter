// node render.mjs <seed> <saida.mp4>          -> vídeo completo
// node render.mjs <seed> <pasta> 60,300,900   -> só esses frames em JPG
import { createRequire } from 'node:module'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { spawn, execFileSync } from 'node:child_process';
import { Sim, FPS } from './sim.js';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = import.meta.dirname, seed = +process.argv[2] || 1, out = process.argv[3] || 'batalha.mp4', only = process.argv[4]?.split(',').map(Number), TAIL = 3.6, WORKERS = 4;
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2' };
const srv = http.createServer((q, s) => { const f = path.join(root, path.normalize(new URL(q.url, 'http://x').pathname)); fs.readFile(f, (e, d) => (e ? s.writeHead(404).end() : s.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }).end(d))); });
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${srv.address().port}/index.html?render&seed=${seed}`;
const browser = await chromium.launch(), open = async () => { const p = await browser.newPage(); p.on('pageerror', (e) => { console.error(e); process.exit(1); }); await p.goto(url); await p.waitForFunction('window.ready'); return p; };
if (only) { fs.mkdirSync(out, { recursive: true }); const p = await open(); for (const n of only) fs.writeFileSync(path.join(out, `f${String(n).padStart(5, '0')}.jpg`), Buffer.from(await p.evaluate((n) => frameAt(n), n), 'base64')); }
else {
  const sim = new Sim(seed), ev = []; while (sim.over === null || sim.overFrames < TAIL * FPS) { sim.step(); ev.push(...sim.events); }
  const total = sim.frame, tmp = fs.mkdtempSync('/tmp/batalha-'); fs.writeFileSync(tmp + '/ev.json', JSON.stringify({ total, fps: FPS, events: ev }));
  execFileSync('python3', [path.join(root, 'audio.py'), tmp + '/ev.json', tmp + '/a.wav'], { stdio: 'inherit' });
  const cut = (i) => Math.round((i * total) / WORKERS);
  await Promise.all(Array.from({ length: WORKERS }, async (_, i) => {
    const p = await open(), ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', FPS, '-c:v', 'mjpeg', '-i', '-', '-vf', 'scale=in_range=pc:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '21', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-threads', '1', `${tmp}/p${i}.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] });
    for (let n = cut(i) + 1; n <= cut(i + 1); n++) { const b = Buffer.from(await p.evaluate((n) => frameAt(n), n), 'base64'); if (!ff.stdin.write(b)) await new Promise((r) => ff.stdin.once('drain', r)); }
    ff.stdin.end(); await new Promise((r, j) => ff.on('close', (c) => (c ? j(new Error('ffmpeg ' + c)) : r()))); console.log('parte', i + 1, 'ok');
  }));
  fs.writeFileSync(tmp + '/l.txt', Array.from({ length: WORKERS }, (_, i) => `file 'p${i}.mp4'`).join('\n'));
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-i', tmp + '/l.txt', '-i', tmp + '/a.wav', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out]); fs.rmSync(tmp, { recursive: true });
  console.log(out, (total / FPS).toFixed(1) + 's');
}
await browser.close(); srv.close();
