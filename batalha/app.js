// Tela: assistir, sortear outra luta e gravar em MP4. O vídeo é gerado no próprio aparelho.
import { W, H, FPS, formato } from './sim.js';
import { sortear } from './luta.js';
import { usarChao } from './draw.js';
import { Filme, avulsa, montar, sortearSerie, DE_DOIS } from './serie.js';
import { abrirSaga, FilmeSaga } from './saga/saga.js';
import { NARRADOS } from './narra.js';
import { orcar, gerar, dublar, trocarSom, temPronta } from './narrador.js';
import { amostra, compor, mixar, comporSerie, carregarTrilha, MUSICAS, SR } from './som.js';

const $ = (id) => document.getElementById(id), tela = $('tela'), ctx = tela.getContext('2d', { alpha: false });
const guarda = { ler() { try { return JSON.parse(localStorage.getItem('batalha') || '{}'); } catch { return {}; } }, gravar(d) { try { localStorage.setItem('batalha', JSON.stringify({ ...this.ler(), ...d })); } catch { /* sem memória local, segue sem lembrar */ } } };
const pausa = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const K = 2 / 3; // prévia em resolução menor, para rodar liso no celular; o vídeo sai em 1080x1920 ou 1920x1080

let luta, filme, som, mix, buffer, ac, fonte, tocando = false, inicio = 0, base = 0, ocupado = false, cancelar = false, video = null;
let narrado = null, bufferVoz = null, oferta = null; // o mesmo vídeo com o narrador, o som dele e o preço que a pessoa ainda vai aceitar
const comVoz = () => !!narrado && $('voz-com').checked, semVideo = () => { video = narrado = bufferVoz = oferta = null; };
const historico = []; let pedido = 0; // só o último toque no play vale
const downloads = window.claude?.use ? window.claude.use('downloads').catch(() => null) : Promise.resolve(undefined);

const quadro = () => Math.min(luta.total, base + (tocando ? Math.max(0, Math.floor((ac.currentTime - inicio) * FPS)) : 0));
const novoFilme = (g, k) => (luta.saga ? new FilmeSaga(luta, g, k) : new Filme(luta, g, k));
function irPara(n) {
  filme ??= novoFilme(ctx, K); filme.ir(n); filme.draw();
}
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function mostrarTempo(n) { const p = $('tempo'); p.value = n; p.style.setProperty('--p', (n / luta.total) * 100 + '%'); p.setAttribute('aria-valuetext', mmss(n / FPS)); $('relogio').textContent = `${mmss(n / FPS)} / ${mmss(luta.total / FPS)}`; }
function estado(t, erro = false) { $('estado').textContent = t; $('estado').classList.toggle('erro', erro); }
function botoes() {
  document.body.classList.toggle('tocando', tocando); $('play').setAttribute('aria-label', tocando ? 'Pausar' : 'Assistir');
  $('playzao').hidden = tocando || ocupado; for (const e of document.querySelectorAll('.ctl')) e.disabled = !!ocupado; $('anterior').disabled = !!ocupado || !historico.length;
  const g = $('gravar'); g.disabled = ocupado === 'sorteio' || ocupado === 'voz'; g.textContent = ocupado === 'video' ? 'Cancelar' : video ? 'Salvar vídeo' : 'Gravar vídeo';
  const n = $('narrar'); n.hidden = !video || !!narrado || !!luta?.n || !NARRADOS.includes(luta?.modo); n.disabled = !!ocupado; n.textContent = ocupado === 'voz' ? 'Narrando…' : oferta ? (oferta.custo ? `Confirmar: usar ${oferta.custo} créditos` : 'Pôr a narração') : 'Narrar com ElevenLabs'; $('voz').hidden = !narrado;
}

const escolhida = () => document.querySelector('input[name=musica]:checked').value; // '' varia, 'nenhuma' desliga
let saco = []; // as seis tocam antes de alguma repetir
function proxima() { const e = escolhida(); if (MUSICAS[e]) return e; if (tipo() === 'saga') return 'esperanca'; if (!saco.length) { saco = Object.keys(MUSICAS); for (let i = 5; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [saco[i], saco[j]] = [saco[j], saco[i]]; } if (saco.at(-1) === luta?.musicas?.at(-1)) saco.unshift(saco.pop()); } return saco.pop(); }
function legenda() { const m = luta.musicas; $('numero').textContent = `${luta.n ? `Melhor de ${luta.n} nº ${luta.seed}` : luta.saga ? luta.titulo : `Luta nº ${luta.seed}`}${escolhida() === 'nenhuma' ? '' : ' · ' + (new Set(m).size > 1 ? 'uma música por round' : MUSICAS[m[0]])}`; }
const musicas = (n) => { const e = proxima(); return Array.from({ length: n }, (_, i) => (i && !MUSICAS[escolhida()] ? proxima() : e)); };
async function preparaSom() { // só compõe quando precisa. Devolve false se a pessoa trocou de luta no meio
  const l = luta, M = l.musicas, comMusica = escolhida() !== 'nenhuma'; if (l.n) { // a série é montada round a round, direto no som final, para caber na memória do celular
    if (buffer) return true; const b = new AudioBuffer({ length: Math.floor((l.total / FPS) * SR), numberOfChannels: 2, sampleRate: SR }), vale = () => l === luta && M === l.musicas && comMusica === (escolhida() !== 'nenhuma');
    const ok = await comporSerie(l, FPS, comMusica, (i) => carregarTrilha(M[i]), [b.getChannelData(0), b.getChannelData(1)], async (i) => { if (!vale()) return false; estado(`Afinando a orquestra: round ${i + 1} de ${l.rounds.length}…`); await pausa(20); return vale(); }); if (ok) buffer = b; return ok; }
  if (!som) { const m = M[0], t = await carregarTrilha(m); if (l === luta && M === l.musicas) som ??= compor(l, FPS, t); else return preparaSom(); }
  mix ??= mixar(som, escolhida() !== 'nenhuma');
  if (!buffer) { buffer = new AudioBuffer({ length: mix[0].length, numberOfChannels: 2, sampleRate: SR }); mix.forEach((c, i) => buffer.copyToChannel(c, i)); }
  return true;
}
function calar() { if (fonte) { fonte.onended = null; try { fonte.stop(); } catch { /* já parou */ } fonte = null; } }
function pausar() { pedido++; calarMusica(); if (!tocando) return; base = quadro(); tocando = false; calar(); botoes(); }
async function tocar() {
  if (ocupado || tocando) return; calarMusica(); ac ??= new AudioContext(); ac.resume(); const l = luta, vez = ++pedido;
  if (!som && !buffer) { const e = $('estado').textContent; estado('Afinando a orquestra…'); await pausa(20); const ok = await preparaSom(); if (l === luta) estado(e); if (!ok) return; } else await preparaSom();
  if (vez !== pedido || l !== luta || ocupado || tocando || document.hidden) return;
  if (base >= luta.total) base = 0;
  fonte = ac.createBufferSource(); fonte.buffer = comVoz() ? bufferVoz : buffer; fonte.connect(ac.destination); inicio = ac.currentTime + 0.05; fonte.start(inicio, base / FPS); tocando = true; botoes(); requestAnimationFrame(ciclo);
}
function ciclo() { if (!tocando) return; const n = quadro(); if (n !== filme.frame) irPara(n); mostrarTempo(n); if (n >= luta.total) { pausar(); return; } requestAnimationFrame(ciclo); }

const tipo = () => document.querySelector('input[name=tipo]:checked').value;
const rodadas = () => +document.querySelector('input[name=formato]:checked').value; // 0: em pé, uma luta só
function vestir(n) { // a página acompanha o formato: tela deitada e só os modos de duas cores
  formato(!!n); document.body.classList.toggle('deitado', !!n); if (tela.width !== W * K) { tela.width = W * K; tela.height = H * K; } for (const e of document.querySelectorAll('input[name=tipo]')) e.parentElement.hidden = !!n && !DE_DOIS.includes(e.value);
}
function abrir(receita) { // { seed, modo, musicas } ou uma série: { modo, n, par, seeds, fala, musicas }
  const { modo, n = 0 } = receita; pausar(); vestir(n); $('f-' + n).checked = true; luta = n ? montar(receita) : modo === 'saga' ? abrirSaga(receita.seed) : avulsa(receita.seed, modo); document.body.classList.toggle('saga', modo === 'saga'); if (luta.saga) $('c-' + luta.saga).checked = true; luta.musicas = receita.musicas; luta.receita = receita; $('t-' + modo).checked = true; filme = null; som = mix = buffer = null; semVideo(); base = 0; $('tempo').max = luta.total; $(fluido[n ? 1 : 0] ? 'q-60' : 'q-30').checked = true; tamanhos(); irPara(0); mostrarTempo(0); guarda.gravar({ seed: luta.seed, modo, toca: luta.musicas[0], serie: n ? receita : null }); legenda(); carregarTrilha(luta.musicas[0]);
}
async function nova() {
  if (ocupado) return; pausar(); if (tipo() === 'saga' && !rodadas()) { const casa = +document.querySelector('input[name=casa]:checked').value; if (luta.saga === casa) return; const antes = luta.receita; abrir({ modo: 'saga', seed: casa, musicas: musicas(1) }); historico.push(antes); botoes(); return estado(`Casa ${casa} pronta. Aperte play.`); }
  ocupado = 'sorteio'; botoes(); const n = rodadas(); if (n && !DE_DOIS.includes(tipo())) $('t-duplas').checked = true;
  estado(n ? `Sorteando uma melhor de ${n} com as mesmas duas cores…` : 'Sorteando uma luta boa…'); await pausa(30);
  const v = document.querySelector('input[name=vence]:checked').value, vence = v === '' ? null : +v, antes = luta, modo = tipo(); let pronto = false;
  try { formato(!!n); const s = n ? await sortearSerie(vence, modo, n, antes) : { modo, seed: await sortear(vence, modo, antes.n || antes.saga ? null : antes) }; abrir({ ...s, musicas: musicas(s.seeds?.length ?? 1) }); historico.push(antes.receita); pronto = true; estado(n ? `Série nova pronta: melhor de ${n}, acaba em ${luta.rounds.length} rounds, ${mmss(luta.total / FPS)}. Aperte play.` : 'Luta nova pronta. Aperte play.'); } finally { if (!pronto) abrir(antes.receita); ocupado = false; botoes(); }
}

const script = (src) => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('não carregou ' + src)); document.head.append(s); });
const TETO = 160e6, LIMITE = 195e6; // bytes: o aplicativo do Claude no Android não salva arquivos com mais de 200 MB. Mira no TETO; se o aparelho exagerar e for passar do LIMITE, recomeça mais leve
const SOM = 160e3, segundos = () => luta.total / FPS, taxa = (fps) => Math.min(luta.n ? (fps === 60 ? 7.5e6 : 5e6) : fps === 60 ? 8e6 : 6e6, (TETO * 8) / segundos() - SOM); // bits por segundo
function tamanhos() { for (const q of [30, 60]) $('mb-' + q).textContent = `cerca de ${Math.round(((taxa(q) + SOM) * segundos()) / 8e6)} MB`; }
class Pedacos { // guarda o vídeo longo em blocos, para não precisar dele inteiro na memória duas vezes
  constructor() { this.lista = []; }
  fluxo() { return new WritableStream({ write: ({ data, position }) => this.por(new Blob([data]), position) }); }
  por(b, p) { // no fim, o gravador volta e corrige alguns bytes do começo: o bloco novo entra por cima do velho
    const fim = p + b.size, L = []; for (const x of this.lista) { const f = x.p + x.b.size; if (f <= p || x.p >= fim) { L.push(x); continue; } if (x.p < p) L.push({ p: x.p, b: x.b.slice(0, p - x.p) }); if (f > fim) L.push({ p: fim, b: x.b.slice(fim - x.p) }); } L.push({ p, b }); this.lista = L;
  }
  arquivo() { this.lista.sort((a, b) => a.p - b.p); let p = 0; for (const x of this.lista) { if (x.p !== p) throw new Error('faltou um pedaço do vídeo'); p += x.b.size; } return new Blob(this.lista.map((x) => x.b), { type: 'video/mp4' }); }
}
async function porPartes(faixa, b) { // 20 segundos de som por vez
  const n = 20 * SR; for (let i = 0; i < b.length; i += n) { const t = Math.min(n, b.length - i), q = new AudioBuffer({ length: t, numberOfChannels: 2, sampleRate: SR }); for (const c of [0, 1]) q.copyToChannel(b.getChannelData(c).subarray(i, i + t), c); await faixa.add(q); }
}
async function gravar() {
  if (ocupado === 'video') { cancelar = true; return; }
  calarMusica();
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
    if (!(await preparaSom())) throw new Error('som');
    const fps = +document.querySelector('input[name=quadros]:checked').value, passo = FPS / fps, n = Math.floor(luta.total / passo), cv = new OffscreenCanvas(W, H), g = cv.getContext('2d', { alpha: false });
    for (let vez = 0, ajuste = 1; !video; vez++) { // quase sempre uma vez só
      const f = novoFilme(g, 1), pedacos = luta.n ? new Pedacos() : null; let bytes = 0, passou = 0;
      saida = new M.Output(pedacos ? { format: new M.Mp4OutputFormat({ fastStart: false }), target: new M.StreamTarget(pedacos.fluxo(), { chunked: true, chunkSize: 8 << 20 }) } : { format: new M.Mp4OutputFormat({ fastStart: 'in-memory' }), target: new M.BufferTarget() });
      const faixaV = new M.CanvasSource(cv, { codec: 'avc', bitrate: Math.floor(taxa(fps) * ajuste), keyFrameInterval: 2, onEncodedPacket: (p) => { bytes += p.byteLength; } }), faixaA = new M.AudioBufferSource({ codec: 'aac', bitrate: SOM });
      saida.addVideoTrack(faixaV, { frameRate: fps }); saida.addAudioTrack(faixaA); await saida.start();
      const audio = porPartes(faixaA, buffer).then(() => faixaA.close()); audio.catch(() => {});
      const t0 = performance.now(); let ult = t0;
      for (let i = 0; i < n; i++) {
        for (let k = 0; k < passo; k++) f.step();
        f.draw(); await faixaV.add(i / fps, 1 / fps);
        const agora = performance.now();
        if (agora - ult > 120) {
          ult = agora; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.drawImage(cv, 0, 0, tela.width, tela.height); mostrarTempo(f.frame);
          const falta = ((agora - t0) / (i + 1)) * (n - i - 1) / 1000; $('barra').value = (i + 1) / n; estado(`Gravando ${Math.floor(((i + 1) / n) * 100)}%${agora - t0 > 1500 ? `, faltam ${falta > 90 ? Math.ceil(falta / 60) + ' min' : Math.ceil(falta) + ' s'}` : ''}. Não deixe a tela apagar nem troque de aplicativo.`);
          await pausa(); if (cancelar) throw Object.assign(new Error('cancelado'), { amigavel: 'Gravação cancelada.', calmo: true });
          const preve = (bytes / (i + 1)) * n + (SOM * segundos()) / 8; if (vez < 3 && i > n * 0.08 && preve > LIMITE) { passou = preve; break; }
        }
      }
      if (passou) { ajuste *= (TETO / passou) * 0.95; await saida.cancel().catch(() => {}); saida = null; estado('O arquivo ia passar do limite do celular. Recomeçando mais leve…'); await pausa(900); continue; }
      faixaV.close(); await audio; estado('Fechando o arquivo…'); await saida.finalize();
      video = pedacos ? pedacos.arquivo() : new Blob([saida.target.buffer], { type: 'video/mp4' }); saida = null;
    }
    const narra = !luta.n && NARRADOS.includes(luta.modo); if (narra && (await temPronta(luta))) oferta = { custo: 0 };
    estado(`Vídeo pronto (${Math.round(video.size / 1e6)} MB). Toque em Salvar vídeo${narra ? (oferta ? ' ou ponha a narração que você já tem desta luta, sem gastar' : ' ou ponha um narrador antes') : ''}.`);
  } catch (e) {
    console.error(e); if (saida) await saida.cancel().catch(() => {});
    estado(e.amigavel || 'A gravação falhou. Feche outros aplicativos e tente de novo, ou escolha 30 quadros por segundo.', !e.calmo);
  } finally { trava?.release?.(); ocupado = false; $('barra').hidden = true; base = volta; filme = null; irPara(base); mostrarTempo(base); botoes(); }
}
async function narrarVideo() { // o primeiro toque mostra o preço; o segundo gera
  if (ocupado || !video || narrado) return; calarMusica(); pausar(); const l = luta, aceito = oferta; ocupado = 'voz'; botoes(); let trava;
  try {
    if (!aceito) { estado('Falando com o ElevenLabs…'); oferta = await orcar(l); if (oferta.custo) { estado(`Esta narração usa cerca de ${oferta.custo} dos seus ${oferta.sobra.toLocaleString('pt-BR')} créditos do ElevenLabs. Toque para confirmar ou salve sem ela.`); return; } }
    $('barra').hidden = false; $('barra').value = 0; trava = await navigator.wakeLock?.request('screen').catch(() => null); const orc = aceito?.g ? aceito : oferta?.g ? oferta : await orcar(l);
    const g = await gerar(l, orc, (t, p) => { estado(t + ' Não saia desta página.'); $('barra').value = p; }); estado('Colocando a voz no vídeo…'); $('barra').value = 0.97; await pausa(30); await preparaSom(); const b = await dublar(buffer, g); narrado = await trocarSom(video, b, SOM, porPartes); bufferVoz = b; $('voz-com').checked = true;
    base = 0; irPara(0); mostrarTempo(0); estado('Narração pronta. Aperte play para ouvir e escolha se ela fica no vídeo.'); mostrarTela();
  } catch (e) { console.error(e); oferta = null; estado(e.amigavel || 'Não consegui pôr a voz no vídeo. O vídeo sem narração continua pronto.', true); }
  finally { trava?.release?.(); ocupado = false; $('barra').hidden = true; botoes(); }
}
async function salvar() {
  const arquivo = comVoz() ? narrado : video;
  const filename = `chromus-war-${luta.n ? `youtube-md${luta.n}-` : ''}${{ demonios: 'demonios-', masmorra: 'roguelike-', guerra: '100x100-', duplas: 'duplas-', magos: 'magos-', torres: 'torres-', campo: 'mapa-grande-', pontes: 'pontes-', saga: 'saga-casa-' }[luta.modo] ?? ''}${luta.seed}${comVoz() ? '-narrado' : ''}.mp4`, d = await downloads;
  if (d === undefined) { const a = document.createElement('a'); a.href = URL.createObjectURL(arquivo); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); estado('Vídeo enviado para os downloads.'); return; }
  if (!d) { estado('Não dá para salvar por aqui. Abra esta página no Chrome, com a sua conta do Claude.', true); return; }
  try { await d.save({ filename, data: arquivo }); estado('Vídeo salvo. No celular, abra a Galeria e procure o álbum Download.'); }
  catch (e) {
    estado({ declined: 'Você não confirmou. O vídeo continua pronto, toque em Salvar vídeo.', too_large: 'O vídeo passou do limite deste aplicativo. Escolha 30 quadros por segundo e grave de novo, ou use o Chrome.', rate_limited: 'Já tem um pedido aberto. Espere um pouco e toque em Salvar vídeo.', host_unavailable: 'Este aplicativo não salva arquivos. Abra esta mesma página no Chrome do celular.' }[e?.code] || 'Não consegui salvar por aqui. Abra esta mesma página no Chrome.', e?.code !== 'declined' && e?.code !== 'rate_limited');
  }
}

const cfg = guarda.ler(); { const m = cfg.escolha ?? (cfg.musica === false ? 'nenhuma' : ''); ($('m-' + m) ?? $('m-')).checked = true; }
const fluido = [cfg.fluido ?? true, cfg.fluidoLargo ?? false]; // a escolha de cada formato: em pé começa em 60; deitado, em 30, porque o vídeo é longo
$('play').onclick = $('playzao').onclick = () => (tocando ? pausar() : tocar()); tela.onclick = () => (tocando ? pausar() : tocar());
$('inicio').onclick = () => { const t = tocando; pausar(); base = 0; irPara(0); mostrarTempo(0); if (t) tocar(); };
$('tempo').oninput = () => { const t = tocando, n = +$('tempo').value; pausar(); base = n; irPara(n); mostrarTempo(n); if (t) $('tempo').dataset.volta = '1'; };
$('tempo').onchange = () => { if ($('tempo').dataset.volta) { delete $('tempo').dataset.volta; tocar(); } };
for (const e of document.querySelectorAll('input[name=formato]')) e.onchange = nova; // o tipo de luta fica logo abaixo: a página não se mexe
$('nova').onclick = nova; $('gravar').onclick = gravar; $('narrar').onclick = narrarVideo;
for (const e of document.querySelectorAll('input[name=voz]')) e.onchange = () => { const t = tocando; pausar(); estado(comVoz() ? 'O vídeo vai com a narração.' : 'O vídeo vai sem a narração.'); if (t) tocar(); }; // troca o som sem sair do ponto em que está
$('anterior').onclick = () => { const h = historico.pop(); abrir(h); estado('Voltou para a luta anterior.'); botoes(); };
for (const e of document.querySelectorAll('input[name=vence]')) e.onchange = nova;
const mostrarTela = () => { if ($('palco').getBoundingClientRect().top < 0) scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }; // no celular, volta para a tela para a pessoa ver a luta que escolheu
for (const e of document.querySelectorAll('input[name=tipo],input[name=casa]')) e.onchange = async () => { await nova(); mostrarTela(); };
function trocarMusica(m) { // a luta é a mesma, só muda a música
  const t = tocando; pausar(); if (video) estado('Música trocada. Grave o vídeo de novo para sair com ela.'); if (MUSICAS[m] && luta.musicas.some((x) => x !== m)) { luta.musicas = luta.musicas.map(() => m); som = null; } else if (!m && luta.n) luta.musicas = musicas(luta.rounds.length); luta.receita.musicas = luta.musicas; mix = buffer = null; semVideo(); guarda.gravar({ escolha: m, toca: luta.musicas[0], ...(luta.n && { serie: luta.receita }) }); legenda(); botoes(); if (t && !MUSICAS[m]) tocar();
}
let ouvindo = null, musicaAtual = escolhida(); // a música que está tocando sozinha, para a pessoa conhecer
function calarMusica() { if (!ouvindo) return; const o = ouvindo; ouvindo = null; if (o.fonte) { o.fonte.onended = null; o.fonte.stop(); } $('m-' + o.m).parentElement.classList.remove('ouvindo'); estado(o.antes); }
async function ouvir(m) {
  pausar(); ac ??= new AudioContext(); ac.resume(); const o = (ouvindo = { m, antes: $('estado').textContent }); $('m-' + m).parentElement.classList.add('ouvindo'); estado(`Carregando ${MUSICAS[m]}…`);
  const T = await carregarTrilha(m); if (ouvindo !== o) return; if (!T) { calarMusica(); estado('Não consegui carregar a música. Confira a internet e toque nela de novo.', true); return; }
  const x = amostra(T), b = new AudioBuffer({ length: x[0].length, numberOfChannels: 2, sampleRate: SR }); x.forEach((c, i) => b.copyToChannel(c, i)); o.fonte = ac.createBufferSource(); o.fonte.buffer = b; o.fonte.connect(ac.destination); o.fonte.onended = calarMusica; o.fonte.start(); estado(`Tocando ${MUSICAS[m]}. Toque nela de novo para parar.`);
}
for (const e of document.querySelectorAll('input[name=musica]')) e.onclick = () => { // tocar numa música escolhe e já toca; tocar de novo para
  const m = e.value, era = ouvindo?.m; calarMusica(); if (m !== musicaAtual) { musicaAtual = m; trocarMusica(m); } if (MUSICAS[m] && m !== era) ouvir(m);
};
for (const q of [30, 60]) $('q-' + q).onchange = () => { semVideo(); fluido[luta.n ? 1 : 0] = q === 60; guarda.gravar({ [luta.n ? 'fluidoLargo' : 'fluido']: q === 60 }); botoes(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) pausar(); });
const cenario = fetch('cenario/pedra.webp').then((r) => (r.ok ? r.blob() : Promise.reject(new Error('chão ' + r.status)))).then(createImageBitmap).then(usarChao).catch((e) => console.warn(e)); // sem a imagem, valem as lajes simples
await Promise.race([Promise.all([document.fonts.load('40px "Germania One"'), cenario]), pausa(6000)]);
const salva = Number.isInteger(cfg.seed) && cfg.seed > 0, S = cfg.serie, boa = S && [3, 5].includes(S.n) && DE_DOIS.includes(S.modo) && S.seeds?.length > S.n / 2 && S.seeds.length <= S.n && S.seeds.every(Number.isInteger) && S.par?.length === 2 && S.musicas?.length === S.seeds.length && S.musicas.every((m) => MUSICAS[m]);
abrir(boa ? S : { seed: salva ? cfg.seed : 140, modo: salva && $('t-' + cfg.modo) ? cfg.modo : 'arena', musicas: [MUSICAS[cfg.toca] ? cfg.toca : 'sangue'] }); ocupado = false; botoes(); estado('Aperte play para assistir ou grave direto.');
document.body.classList.add('pronto');
