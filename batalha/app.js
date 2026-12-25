// Tela: assistir, sortear outra luta e gravar em MP4. O vídeo é gerado no próprio aparelho.
import { W, H, FPS } from './sim.js';
import { View } from './draw.js';
import { roteiro, sortear, criar } from './luta.js';
import { compor, mixar, carregarTrilha, MUSICAS, SR } from './som.js';

const $ = (id) => document.getElementById(id), tela = $('tela'), ctx = tela.getContext('2d', { alpha: false });
const guarda = { ler() { try { return JSON.parse(localStorage.getItem('batalha') || '{}'); } catch { return {}; } }, gravar(d) { try { localStorage.setItem('batalha', JSON.stringify({ ...this.ler(), ...d })); } catch { /* sem memória local, segue sem lembrar */ } } };
const pausa = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const K = tela.width / W; // prévia em resolução menor, para rodar liso no celular; o vídeo sai em 1080x1920

let luta, sim, view, som, mix, buffer, ac, fonte, tocando = false, inicio = 0, base = 0, ocupado = false, cancelar = false, video = null;
const historico = []; let pedido = 0; // só o último toque no play vale
const downloads = window.claude?.use ? window.claude.use('downloads').catch(() => null) : Promise.resolve(undefined);

const quadro = () => Math.min(luta.total, base + (tocando ? Math.max(0, Math.floor((ac.currentTime - inicio) * FPS)) : 0));
function irPara(n) {
  if (!sim || n < sim.frame) { sim = criar(luta.modo, luta.seed); view = new View(ctx, K); }
  while (sim.frame < n) { sim.step(); view.update(sim); }
  view.draw(sim);
}
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function mostrarTempo(n) { const p = $('tempo'); p.value = n; p.style.setProperty('--p', (n / luta.total) * 100 + '%'); p.setAttribute('aria-valuetext', mmss(n / FPS)); $('relogio').textContent = `${mmss(n / FPS)} / ${mmss(luta.total / FPS)}`; }
function estado(t, erro = false) { $('estado').textContent = t; $('estado').classList.toggle('erro', erro); }
function botoes() {
  document.body.classList.toggle('tocando', tocando); $('play').setAttribute('aria-label', tocando ? 'Pausar' : 'Assistir');
  $('playzao').hidden = tocando || ocupado; for (const e of document.querySelectorAll('.ctl')) e.disabled = !!ocupado; $('anterior').disabled = !!ocupado || !historico.length;
  const g = $('gravar'); g.disabled = ocupado === 'sorteio'; g.textContent = ocupado === 'video' ? 'Cancelar' : video ? 'Salvar vídeo' : 'Gravar vídeo';
}

const escolhida = () => document.querySelector('input[name=musica]:checked').value; // '' varia, 'nenhuma' desliga
let saco = []; // as seis tocam antes de alguma repetir
function proxima() { const e = escolhida(); if (MUSICAS[e]) return e; if (!saco.length) { saco = Object.keys(MUSICAS); for (let i = 5; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [saco[i], saco[j]] = [saco[j], saco[i]]; } if (saco.at(-1) === luta?.musica) saco.unshift(saco.pop()); } return saco.pop(); }
function legenda() { $('numero').textContent = `Luta nº ${luta.seed}${escolhida() === 'nenhuma' ? '' : ' · ' + MUSICAS[luta.musica]}`; }
async function preparaSom() { // só compõe quando precisa
  if (!som) { const l = luta, m = l.musica, t = await carregarTrilha(m); if (l === luta && m === l.musica) som ??= compor(l, FPS, t); else return preparaSom(); }
  mix ??= mixar(som, escolhida() !== 'nenhuma');
  if (!buffer) { buffer = new AudioBuffer({ length: mix[0].length, numberOfChannels: 2, sampleRate: SR }); mix.forEach((c, i) => buffer.copyToChannel(c, i)); }
}
function calar() { if (fonte) { fonte.onended = null; try { fonte.stop(); } catch { /* já parou */ } fonte = null; } }
function pausar() { pedido++; if (!tocando) return; base = quadro(); tocando = false; calar(); botoes(); }
async function tocar() {
  if (ocupado || tocando) return; ac ??= new AudioContext(); ac.resume(); const l = luta, vez = ++pedido;
  if (!som) { const e = $('estado').textContent; estado('Afinando a orquestra…'); await pausa(20); await preparaSom(); estado(e); } else await preparaSom();
  if (vez !== pedido || l !== luta || ocupado || tocando || document.hidden) return;
  if (base >= luta.total) base = 0;
  fonte = ac.createBufferSource(); fonte.buffer = buffer; fonte.connect(ac.destination); inicio = ac.currentTime + 0.05; fonte.start(inicio, base / FPS); tocando = true; botoes(); requestAnimationFrame(ciclo);
}
function ciclo() { if (!tocando) return; const n = quadro(); if (n !== sim.frame) irPara(n); mostrarTempo(n); if (n >= luta.total) { pausar(); return; } requestAnimationFrame(ciclo); }

const tipo = () => document.querySelector('input[name=tipo]:checked').value;
function abrir(seed, modo = 'arena', musica = proxima()) {
  pausar(); luta = roteiro(seed, modo); luta.musica = musica; $('t-' + modo).checked = true; sim = null; som = mix = buffer = video = null; base = 0; $('tempo').max = luta.total; irPara(0); mostrarTempo(0); guarda.gravar({ seed, modo, toca: musica }); legenda(); carregarTrilha(musica);
}
async function nova() {
  if (ocupado) return; pausar(); ocupado = 'sorteio'; botoes(); estado('Sorteando uma luta boa…'); await pausa(30);
  const v = document.querySelector('input[name=vence]:checked').value, antes = { seed: luta.seed, modo: luta.modo, musica: luta.musica }, modo = tipo();
  try { const s = await sortear(v === '' ? null : +v, modo, luta); historico.push(antes); abrir(s, modo); estado('Luta nova pronta. Aperte play.'); } finally { ocupado = false; botoes(); }
}

const script = (src) => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('não carregou ' + src)); document.head.append(s); });
async function gravar() {
  if (ocupado === 'video') { cancelar = true; return; }
  if (video) return salvar();
  if (ocupado) return;
  if (!('VideoEncoder' in window)) { estado('Este navegador não grava vídeo. Abra esta página no Chrome atualizado.', true); return; }
  pausar(); ocupado = 'video'; cancelar = false; botoes(); estado('Preparando a gravação…'); $('barra').hidden = false; $('barra').value = 0; await pausa(30);
  let trava, saida; const volta = base;
  try {
    trava = await navigator.wakeLock?.request('screen').catch(() => null);
    if (!window.Mediabunny) await script('libs/mediabunny.js');
    const M = window.Mediabunny;
    if (!(await M.canEncodeAudio('aac', { numberOfChannels: 2, sampleRate: SR, bitrate: 160e3 })) && !window.MediabunnyAacEncoder) { await script('libs/mediabunny-aac-encoder.js'); window.MediabunnyAacEncoder.registerAacEncoder(); }
    if (!(await M.canEncodeVideo('avc', { width: W, height: H, bitrate: 8e6 }))) throw Object.assign(new Error('h264'), { amigavel: 'Este navegador não gera MP4 em alta resolução. Tente no Chrome atualizado ou em outro aparelho.' });
    await preparaSom();
    const fps = $('fluido').checked ? 60 : 30, passo = FPS / fps, n = Math.floor(luta.total / passo), cv = new OffscreenCanvas(W, H), g = cv.getContext('2d', { alpha: false }), s = criar(luta.modo, luta.seed), v = new View(g);
    saida = new M.Output({ format: new M.Mp4OutputFormat({ fastStart: 'in-memory' }), target: new M.BufferTarget() });
    const faixaV = new M.CanvasSource(cv, { codec: 'avc', bitrate: fps === 60 ? 8e6 : 6e6, keyFrameInterval: 2 }), faixaA = new M.AudioBufferSource({ codec: 'aac', bitrate: 160e3 });
    saida.addVideoTrack(faixaV, { frameRate: fps }); saida.addAudioTrack(faixaA); await saida.start();
    const audio = faixaA.add(buffer).then(() => faixaA.close()); audio.catch(() => {});
    const t0 = performance.now(); let ult = t0;
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < passo; k++) { s.step(); v.update(s); }
      v.draw(s); await faixaV.add(i / fps, 1 / fps);
      const agora = performance.now();
      if (agora - ult > 120) {
        ult = agora; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.drawImage(cv, 0, 0, tela.width, tela.height); mostrarTempo(s.frame);
        const falta = ((agora - t0) / (i + 1)) * (n - i - 1) / 1000; $('barra').value = (i + 1) / n; estado(`Gravando ${Math.floor(((i + 1) / n) * 100)}%${agora - t0 > 1500 ? `, faltam ${Math.ceil(falta)} s` : ''}. Não deixe a tela apagar nem troque de aplicativo.`);
        await pausa(); if (cancelar) throw Object.assign(new Error('cancelado'), { amigavel: 'Gravação cancelada.', calmo: true });
      }
    }
    faixaV.close(); await audio; estado('Fechando o arquivo…'); await saida.finalize();
    video = new Blob([saida.target.buffer], { type: 'video/mp4' }); saida = null;
    estado(`Vídeo pronto (${Math.round(video.size / 1e6)} MB). Toque em Salvar vídeo.`);
  } catch (e) {
    console.error(e); if (saida) await saida.cancel().catch(() => {});
    estado(e.amigavel || 'A gravação falhou. Feche outros aplicativos e tente de novo, ou desligue os 60 quadros por segundo.', !e.calmo);
  } finally { trava?.release?.(); ocupado = false; $('barra').hidden = true; base = volta; sim = null; irPara(base); mostrarTempo(base); botoes(); }
}
async function salvar() {
  const filename = `batalha-${{ demonios: 'demonios-', masmorra: 'roguelike-', guerra: '100x100-', duplas: 'duplas-', magos: 'magos-' }[luta.modo] ?? ''}${luta.seed}.mp4`, d = await downloads;
  if (d === undefined) { const a = document.createElement('a'); a.href = URL.createObjectURL(video); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); estado('Vídeo enviado para os downloads.'); return; }
  if (!d) { estado('Não dá para salvar por aqui. Abra esta página no Chrome, com a sua conta do Claude.', true); return; }
  try { await d.save({ filename, data: video }); estado('Vídeo salvo. No celular, abra a Galeria e procure o álbum Download.'); }
  catch (e) {
    estado({ declined: 'Você não confirmou. O vídeo continua pronto, toque em Salvar vídeo.', rate_limited: 'Já tem um pedido aberto. Espere um pouco e toque em Salvar vídeo.', host_unavailable: 'Este aplicativo não salva arquivos. Abra esta mesma página no Chrome do celular.' }[e?.code] || 'Não consegui salvar por aqui. Abra esta mesma página no Chrome.', e?.code !== 'declined' && e?.code !== 'rate_limited');
  }
}

const cfg = guarda.ler(); { const m = cfg.escolha ?? (cfg.musica === false ? 'nenhuma' : ''); ($('m-' + m) ?? $('m-')).checked = true; } $('fluido').checked = cfg.fluido ?? true;
$('play').onclick = $('playzao').onclick = () => (tocando ? pausar() : tocar()); tela.onclick = () => (tocando ? pausar() : tocar());
$('inicio').onclick = () => { const t = tocando; pausar(); base = 0; irPara(0); mostrarTempo(0); if (t) tocar(); };
$('tempo').oninput = () => { const t = tocando, n = +$('tempo').value; pausar(); base = n; irPara(n); mostrarTempo(n); if (t) $('tempo').dataset.volta = '1'; };
$('tempo').onchange = () => { if ($('tempo').dataset.volta) { delete $('tempo').dataset.volta; tocar(); } };
$('nova').onclick = nova; $('gravar').onclick = gravar;
$('anterior').onclick = () => { const h = historico.pop(); abrir(h.seed, h.modo, h.musica); estado('Voltou para a luta anterior.'); botoes(); };
for (const e of document.querySelectorAll('input[name=vence], input[name=tipo]')) e.onchange = nova;
for (const e of document.querySelectorAll('input[name=musica]')) e.onchange = () => { // a luta é a mesma, só muda a música
  const t = tocando, m = escolhida(); pausar(); if (MUSICAS[m] && m !== luta.musica) { luta.musica = m; som = null; carregarTrilha(m); } mix = buffer = video = null; guarda.gravar({ escolha: m, toca: luta.musica }); legenda(); botoes(); if (t) tocar(); };
$('fluido').onchange = () => { video = null; guarda.gravar({ fluido: $('fluido').checked }); botoes(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) pausar(); });
await Promise.race([document.fonts.load('40px "Germania One"'), pausa(3000)]);
const salva = Number.isInteger(cfg.seed) && cfg.seed > 0; abrir(salva ? cfg.seed : 140, salva && $('t-' + cfg.modo) ? cfg.modo : 'arena', MUSICAS[cfg.toca] ? cfg.toca : 'sangue'); ocupado = false; botoes(); estado('Aperte play para assistir ou grave direto.');
document.body.classList.add('pronto');
