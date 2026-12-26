// Tela: assistir, sortear outra luta e gravar em MP4. O vídeo é gerado no próprio aparelho.
import { W, H, FPS, formato, cede } from './sim.js';
import { sortear } from './luta.js';
import { usarChao } from './draw.js';
import { usarArte } from './arte.js';
import { Filme, avulsa, montar, sortearSerie, DE_DOIS } from './serie.js';
import { NARRADOS } from './narra.js';
import { orcar, gerar, dublar, trocarSom, temPronta } from './narrador.js';
import { LEVE, drive, pasta, idDaPasta, aplicativo, instalar } from './destino.js';
import { amostra, compor, mixar, comporSerie, carregarTrilha, MUSICAS, SR } from './som.js';

const $ = (id) => document.getElementById(id), tela = $('tela'), ctx = tela.getContext('2d', { alpha: false });
const guarda = { ler() { try { return JSON.parse(localStorage.getItem('batalha') || '{}'); } catch { return {}; } }, gravar(d) { try { localStorage.setItem('batalha', JSON.stringify({ ...this.ler(), ...d })); } catch { /* sem memória local, segue sem lembrar */ } } };
const pausa = (ms = 0) => (ms ? new Promise((r) => setTimeout(r, ms)) : cede());
const K = 2 / 3; // prévia em resolução menor, para rodar liso no celular; o vídeo sai em 1080x1920 ou 1920x1080

let luta, filme, som, mix, buffer, ac, fonte, tocando = false, inicio = 0, base = 0, ocupado = false, cancelar = false, video = null;
let entregue = null; // o vídeo da tela que já foi sozinho para o Drive ou para a pasta
let narrado = null, bufferVoz = null, oferta = null; // o mesmo vídeo com o narrador, o som dele e o preço que a pessoa ainda vai aceitar
const comVoz = () => !!narrado && $('voz-com').checked, semVideo = () => { video = narrado = bufferVoz = oferta = entregue = null; };
const historico = []; let pedido = 0; // só o último toque no play vale
const downloads = window.claude?.use ? window.claude.use('downloads').catch(() => null) : Promise.resolve(undefined);

const quadro = () => Math.min(luta.total, base + (tocando ? Math.max(0, Math.floor((ac.currentTime - inicio) * FPS)) : 0));
function irPara(n) {
  filme ??= new Filme(luta, ctx, K); filme.ir(n); filme.draw();
}
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function mostrarTempo(n) { const p = $('tempo'); p.value = n; p.style.setProperty('--p', (n / luta.total) * 100 + '%'); p.setAttribute('aria-valuetext', mmss(n / FPS)); $('relogio').textContent = `${mmss(n / FPS)} / ${mmss(luta.total / FPS)}`; }
function estado(t, erro = false) { $('estado').textContent = t; $('estado').classList.toggle('erro', erro); }
function botoes() {
  document.body.classList.toggle('tocando', tocando); $('play').setAttribute('aria-label', tocando ? 'Pausar' : 'Assistir');
  $('playzao').hidden = tocando || ocupado; for (const e of document.querySelectorAll('.ctl')) e.disabled = !!ocupado; $('anterior').disabled = !!ocupado || !historico.length;
  const g = $('gravar'); g.disabled = ocupado === 'sorteio' || ocupado === 'voz'; g.textContent = ocupado === 'video' ? 'Cancelar' : aSalvar() ? 'Salvar vídeo' : quantos() > 1 ? `Gravar ${quantos()} vídeos` : 'Gravar vídeo';
  const n = $('narrar'); n.hidden = !video || !!narrado || !!luta?.n || !NARRADOS.includes(luta?.modo); n.disabled = !!ocupado; n.textContent = ocupado === 'voz' ? 'Narrando…' : oferta ? (oferta.custo ? `Confirmar: usar ${oferta.custo} créditos` : 'Pôr a narração') : 'Narrar com ElevenLabs'; $('voz').hidden = !narrado;
}

const quantos = () => +document.querySelector('input[name=quantos]:checked').value, destino = () => document.querySelector('input[name=destino]:checked').value; // aparelho, drive ou pasta
const aSalvar = () => { const v = comVoz() ? narrado : video; return quantos() === 1 && v && v !== entregue && !(leve() && v.size > LEVE.maximo) ? v : null; }; // grande demais para o Drive: grava de novo, mais leve

const escolhida = () => document.querySelector('input[name=musica]:checked').value; // '' varia, 'nenhuma' desliga
let saco = []; // as seis tocam antes de alguma repetir
function proxima() { const e = escolhida(); if (MUSICAS[e]) return e; if (!saco.length) { saco = Object.keys(MUSICAS); for (let i = 5; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [saco[i], saco[j]] = [saco[j], saco[i]]; } if (saco.at(-1) === luta?.musicas?.at(-1)) saco.unshift(saco.pop()); } return saco.pop(); }
function legenda() { const m = luta.musicas; $('numero').textContent = `${luta.n ? `Melhor de ${luta.n} nº ${luta.seed}` : `Luta nº ${luta.seed}`}${escolhida() === 'nenhuma' ? '' : ' · ' + (new Set(m).size > 1 ? 'uma música por round' : MUSICAS[m[0]])}`; }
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
  const { modo, n = 0 } = receita; pausar(); vestir(n); $('f-' + n).checked = true; luta = n ? montar(receita) : avulsa(receita.seed, modo); luta.musicas = receita.musicas; luta.receita = receita; $('t-' + modo).checked = true; filme = null; som = mix = buffer = null; semVideo(); base = 0; $('tempo').max = luta.total; $(fluido[n ? 1 : 0] ? 'q-60' : 'q-30').checked = true; tamanhos(); irPara(0); mostrarTempo(0); guarda.gravar({ seed: luta.seed, modo, toca: luta.musicas[0], serie: n ? receita : null }); legenda(); carregarTrilha(luta.musicas[0]);
}
async function nova() {
  if (ocupado) return; pausar(); ocupado = 'sorteio'; botoes(); const n = rodadas(); if (n && !DE_DOIS.includes(tipo())) $('t-duplas').checked = true;
  estado(n ? `Sorteando uma melhor de ${n} com as mesmas duas cores…` : 'Sorteando uma luta boa…'); await pausa(30);
  try { await sortearNova(); estado(n ? `Série nova pronta: melhor de ${n}, acaba em ${luta.rounds.length} rounds, ${mmss(luta.total / FPS)}. Aperte play.` : 'Luta nova pronta. Aperte play.'); } finally { ocupado = false; botoes(); }
}
async function sortearNova(usadas = null) { // usadas: as lutas que já saíram nesta leva
  const n = rodadas(), v = document.querySelector('input[name=vence]:checked').value, vence = v === '' ? null : +v, antes = luta, modo = tipo(); let pronto = false;
  try { formato(!!n); let s; for (let k = 0; k < 20 && (!s || usadas?.has(s.seed ?? s.seeds[0])); k++) s = n ? await sortearSerie(vence, modo, n, antes) : { modo, seed: await sortear(vence, modo, antes.n ? null : antes) }; abrir({ ...s, musicas: musicas(s.seeds?.length ?? 1) }); historico.push(antes.receita); pronto = true; } finally { if (!pronto) abrir(antes.receita); }
}

const script = (src) => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('não carregou ' + src)); document.head.append(s); });
const TETO = 160e6, LIMITE = 195e6; // bytes: o aplicativo do Claude no Android não salva arquivos com mais de 200 MB. Mira no TETO; se o aparelho exagerar e for passar do LIMITE, recomeça mais leve
const leve = () => destino() === 'drive', SOM = 160e3, somVai = () => (leve() ? LEVE.som : SOM), segundos = () => luta.total / FPS, taxa = (fps) => Math.min(luta.n ? (fps === 60 ? 7.5e6 : 5e6) : fps === 60 ? 8e6 : 6e6, ((leve() ? LEVE.teto : TETO) * 8) / segundos() - somVai()); // bits por segundo
const longo = () => luta.n || segundos() > 125; // em 7 MB, um vídeo desses sairia borrado
function tamanhos() { for (const q of [30, 60]) $('mb-' + q).textContent = leve() ? (q === 60 || longo() ? 'não cabe no Drive' : 'cerca de 6 MB, até 720p') : `cerca de ${Math.round(((taxa(q) + SOM) * segundos()) / 8e6)} MB`; }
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
let folga = 1, lado = 2 / 3; // para o Drive: quanto o aparelho exagera no tamanho e se é preciso diminuir a imagem. O que se aprende num vídeo vale para os próximos
async function gravarUm(rotulo = '') { // grava a luta da tela e devolve o MP4
  let saida, pronto = null; estado(rotulo + 'Preparando a gravação…'); $('barra').value = 0; await pausa(30);
  try {
    if (!window.Mediabunny) await script('libs/mediabunny.js');
    const M = window.Mediabunny;
    if (!(await M.canEncodeAudio('aac', { numberOfChannels: 2, sampleRate: SR, bitrate: 160e3 })) && !window.MediabunnyAacEncoder) { await script('libs/mediabunny-aac-encoder.js'); window.MediabunnyAacEncoder.registerAacEncoder(); }
    if (!(await M.canEncodeVideo('avc', { width: W, height: H, bitrate: 8e6 }))) throw Object.assign(new Error('h264'), { amigavel: 'Este navegador não gera MP4 em alta resolução. Tente no Chrome atualizado ou em outro aparelho.' });
    if (!(await preparaSom())) throw new Error('som');
    const fps = leve() ? 30 : +document.querySelector('input[name=quadros]:checked').value, limite = leve() ? LEVE.limite : LIMITE, teto = leve() ? LEVE.teto : TETO, passo = FPS / fps, n = Math.floor(luta.total / passo), som = somVai();
    for (let vez = 0, ajuste = leve() ? folga : 1; !pronto; vez++) { // quase sempre uma vez só
      const k = leve() ? lado : 1, cv = new OffscreenCanvas(W * k, H * k), g = cv.getContext('2d', { alpha: false }), f = new Filme(luta, g, k), pedacos = luta.n ? new Pedacos() : null; let bytes = 0, passou = 0;
      saida = new M.Output(pedacos ? { format: new M.Mp4OutputFormat({ fastStart: false }), target: new M.StreamTarget(pedacos.fluxo(), { chunked: true, chunkSize: 8 << 20 }) } : { format: new M.Mp4OutputFormat({ fastStart: 'in-memory' }), target: new M.BufferTarget() });
      const faixaV = new M.CanvasSource(cv, { codec: 'avc', bitrate: Math.floor(taxa(fps) * ajuste), keyFrameInterval: 2, onEncodedPacket: (p) => { bytes += p.byteLength; } }), faixaA = new M.AudioBufferSource({ codec: 'aac', bitrate: som });
      saida.addVideoTrack(faixaV, { frameRate: fps }); saida.addAudioTrack(faixaA); await saida.start();
      const audio = porPartes(faixaA, buffer).then(() => faixaA.close()); audio.catch(() => {});
      const t0 = performance.now(); let ult = t0;
      for (let i = 0; i < n; i++) {
        for (let k = 0; k < passo; k++) f.step();
        f.draw(); await faixaV.add(i / fps, 1 / fps);
        const agora = performance.now();
        if (agora - ult > 120) {
          ult = agora; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.drawImage(cv, 0, 0, tela.width, tela.height); mostrarTempo(f.frame);
          const falta = ((agora - t0) / (i + 1)) * (n - i - 1) / 1000; $('barra').value = (i + 1) / n; estado(`${rotulo}Gravando ${Math.floor(((i + 1) / n) * 100)}%${agora - t0 > 1500 ? `, faltam ${falta > 90 ? Math.ceil(falta / 60) + ' min' : Math.ceil(falta) + ' s'}` : ''}. Não deixe a tela apagar nem troque de aplicativo.`);
          await pausa(); if (cancelar) throw Object.assign(new Error('cancelado'), { amigavel: 'Gravação cancelada.', calmo: true });
          const preve = (bytes / (i + 1)) * n + (som * segundos()) / 8; if (vez < 3 && i > n * 0.08 && preve > limite) { passou = preve; break; }
        }
      }
      if (passou) { ajuste *= (teto / passou) * 0.95; if (leve()) { folga = ajuste; if (vez) { lado = 0.5; folga = ajuste = 1; } } await saida.cancel().catch(() => {}); saida = null; estado(rotulo + 'O arquivo ia passar do limite. Recomeçando mais leve…'); await pausa(900); continue; }
      faixaV.close(); await audio; estado(rotulo + 'Fechando o arquivo…'); await saida.finalize();
      pronto = pedacos ? pedacos.arquivo() : new Blob([saida.target.buffer], { type: 'video/mp4' }); saida = null;
    }
    return pronto;
  } catch (e) { if (saida) await saida.cancel().catch(() => {}); throw e; }
}

const leva = []; let fila = Promise.resolve(); // os vídeos desta leva, com a situação de cada um, e os envios, um de cada vez
const ENTREGA = { drive: { ...drive, vai: 'Enviando ao Drive…', foi: 'No Google Drive', onde: 'no Google Drive', pronto: () => drive.preparar($('link').value) }, pasta: { ...pasta, vai: 'Salvando na pasta…', foi: 'Na pasta', onde: 'na pasta', pronto: () => pasta.preparar($('caminho').value) } };
function mostrarLeva() {
  $('leva').hidden = !leva.length; const prontos = leva.filter((x) => x.fase === 'pronto' || x.fase === 'falhou');
  $('lista').replaceChildren(...leva.map((x) => {
    const li = document.createElement('li'), t = document.createElement('span'), s = document.createElement('small'); t.textContent = x.titulo; s.textContent = x.texto; t.append(s); li.append(t); li.className = x.fase;
    const botao = (nome, faz) => { const b = document.createElement('button'); b.textContent = nome; b.setAttribute('aria-label', `${nome}: ${x.titulo}`); b.onclick = faz; li.append(b); };
    if (x.fase === 'falhou' && x.via) botao('Tentar de novo', () => despachar(x)); if (x.fase === 'pronto' || x.fase === 'falhou') botao('Salvar', () => salvarItem(x)); return li;
  }));
  $('todos').hidden = prontos.length < 2; $('todos').textContent = `Salvar todos (${prontos.length})`;
}
const muda = (x, fase, texto) => { Object.assign(x, { fase, texto }); mostrarLeva(); };
function novoItem() { const x = { titulo: `${$('t-' + luta.modo).parentElement.querySelector('b').textContent} · nº ${luta.seed}`, nome: nomeDoArquivo(false), fase: 'gravando', texto: 'Gravando…', blob: null, via: null }; leva.push(x); mostrarLeva(); return x; }
function despachar(x) { // manda para o Drive ou para a pasta sem parar a gravação do próximo
  const { modo, alvo } = x.via, E = ENTREGA[modo]; muda(x, 'enviando', 'Na fila para salvar…');
  fila = fila.then(async () => { try { muda(x, 'enviando', E.vai); await E.entregar(alvo, x.blob, x.nome); x.blob = null; muda(x, 'feito', E.foi); } catch (e) { muda(x, 'falhou', e.amigavel ?? 'Não consegui salvar este vídeo.'); } }).then(() => { if (!ocupado) resumo(modo); }); return fila;
}
function resumo(modo) { const v = leva.filter((x) => x.via?.modo === modo), ok = v.filter((x) => x.fase === 'feito').length, ruim = v.filter((x) => x.fase === 'falhou').length, vai = v.length - ok - ruim; estado(ruim && !vai ? `${ok} de ${v.length} salvos ${ENTREGA[modo].onde}. Na lista, toque em Tentar de novo nos que faltam.` : vai ? `${ok} de ${v.length} salvos ${ENTREGA[modo].onde}. Não feche a página ainda.` : ok === 1 ? `Vídeo salvo ${ENTREGA[modo].onde}.` : `${ok} vídeos salvos ${ENTREGA[modo].onde}.`, !!ruim && !vai); }
async function salvarItem(x) { const certo = await salvarNoAparelho(x.blob, x.nome); if (certo) { x.blob = null; muda(x, 'feito', 'Salvo neste aparelho'); } return certo; }

async function gravar() {
  if (ocupado === 'video') { cancelar = true; return; }
  calarMusica();
  if (aSalvar()) return salvar();
  if (ocupado) return;
  if (!('VideoEncoder' in window)) { estado('Este navegador não grava vídeo. Abra esta página no Chrome atualizado.', true); return; }
  const total = quantos(), modo = destino(), E = ENTREGA[modo];
  if (modo === 'drive' && longo()) { estado((luta.n ? 'O vídeo deitado' : 'O torneio') + ' é longo demais para ir direto ao Drive. Em Onde salvar, escolha a pasta do computador ou este aparelho.', true); return; }
  pausar(); ocupado = 'video'; cancelar = false; botoes(); estado(E ? 'Conferindo onde salvar…' : 'Preparando a gravação…'); $('barra').hidden = false; $('barra').value = 0;
  let trava, x = null, volta = base; const usadas = new Set(), desta = [];
  try {
    const alvo = E && (await E.pronto()); trava = await navigator.wakeLock?.request('screen').catch(() => null);
    for (let i = leva.length - 1; i >= 0; i--) if (leva[i].fase === 'feito') leva.splice(i, 1); mostrarLeva(); // os que faltam salvar continuam na lista
    for (let i = 0; i < total; i++) {
      const rotulo = total > 1 ? `Vídeo ${i + 1} de ${total}. ` : ''; if (cancelar) throw Object.assign(new Error('cancelado'), { amigavel: 'Gravação cancelada.', calmo: true });
      if (i) { estado(rotulo + 'Sorteando a luta…'); $('barra').value = 0; await pausa(30); await sortearNova(usadas); volta = 0; } usadas.add(luta.seed); semVideo();
      if (E || total > 1) desta.push((x = novoItem()));
      const v = await gravarUm(rotulo); if (total === 1) video = v;
      if (x) { x.blob = v; if (E) { x.via = { modo, alvo }; despachar(x); if (total === 1) entregue = v; } else muda(x, 'pronto', `Pronto, ${Math.round(v.size / 1e6)} MB`); x = null; }
      base = volta; filme = null;
    }
    if (E) resumo(modo); else if (total > 1) estado(`${total} vídeos prontos. Toque em Salvar todos.`);
    else { const narra = !luta.n && NARRADOS.includes(luta.modo); if (narra && (await temPronta(luta))) oferta = { custo: 0 };
      estado(`Vídeo pronto (${Math.round(video.size / 1e6)} MB). Toque em Salvar vídeo${narra ? (oferta ? ' ou ponha a narração que você já tem desta luta, sem gastar' : ' ou ponha um narrador antes') : ''}.`); }
  } catch (e) {
    console.error(e); if (x) leva.splice(leva.indexOf(x), 1); mostrarLeva(); const prontos = desta.filter((y) => y !== x).length;
    estado((e.amigavel || 'A gravação falhou. Feche outros aplicativos e tente de novo, ou escolha 30 quadros por segundo.') + (prontos ? ` ${prontos === 1 ? 'O vídeo que já estava pronto está' : `Os ${prontos} que já estavam prontos estão`} na lista.` : ''), !e.calmo);
  } finally { trava?.release?.(); ocupado = false; $('barra').hidden = true; base = volta; filme = null; irPara(base); mostrarTempo(base); botoes(); if (desta.length > 1) $('leva').scrollIntoView({ block: 'center' }); }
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
function nomeDoArquivo(voz = comVoz()) { return `chromus-war-${luta.n ? `youtube-md${luta.n}-` : ''}${{ demonios: 'demonios-', masmorra: 'roguelike-', guerra: '100x100-', duplas: 'duplas-', magos: 'magos-', torres: 'torres-', campo: 'mapa-grande-', torneio: 'torneio-', pontes: 'pontes-' }[luta.modo] ?? ''}${luta.seed}${voz ? '-narrado' : ''}.mp4`; }
async function salvar() {
  const modo = destino(), E = ENTREGA[modo], v = aSalvar(); if (!E) return salvarNoAparelho(v, nomeDoArquivo());
  estado('Conferindo onde salvar…'); try { const alvo = await E.pronto(), x = Object.assign(novoItem(), { nome: nomeDoArquivo(), blob: v, via: { modo, alvo } }); await despachar(x); if (x.fase === 'feito') entregue = v; else leva.splice(leva.indexOf(x), 1); mostrarLeva(); if (x.fase !== 'feito') estado(x.texto, true); botoes(); } catch (e) { estado(e.amigavel ?? 'Não consegui salvar o vídeo.', true); }
}
async function salvarNoAparelho(arquivo, filename) { // devolve true se salvou
  const d = await downloads;
  if (d === undefined) { const a = document.createElement('a'); a.href = URL.createObjectURL(arquivo); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); estado('Vídeo enviado para os downloads.'); return true; }
  if (!d) { estado('Não dá para salvar por aqui. Abra esta página no Chrome, com a sua conta do Claude.', true); return false; }
  try { await d.save({ filename, data: arquivo }); estado('Vídeo salvo. No celular, abra a Galeria e procure o álbum Download.'); return true; }
  catch (e) {
    estado({ declined: 'Você não confirmou. O vídeo continua pronto, toque em Salvar vídeo.', too_large: 'O vídeo passou do limite deste aplicativo. Escolha 30 quadros por segundo e grave de novo, ou use o Chrome.', rate_limited: 'Já tem um pedido aberto. Espere um pouco e toque em Salvar vídeo.', host_unavailable: 'Este aplicativo não salva arquivos. Abra esta mesma página no Chrome do celular.' }[e?.code] || 'Não consegui salvar por aqui. Abra esta mesma página no Chrome.', e?.code !== 'declined' && e?.code !== 'rate_limited'); return false;
  }
}

const cfg = guarda.ler(); { const m = cfg.escolha ?? (cfg.musica === false ? 'nenhuma' : ''); ($('m-' + m) ?? $('m-')).checked = true; }
const fluido = [cfg.fluido ?? true, cfg.fluidoLargo ?? false]; // a escolha de cada formato: em pé começa em 60; deitado, em 30, porque o vídeo é longo
$('play').onclick = $('playzao').onclick = () => (tocando ? pausar() : tocar()); tela.onclick = () => (tocando ? pausar() : tocar());
$('inicio').onclick = () => { const t = tocando; pausar(); base = 0; irPara(0); mostrarTempo(0); if (t) tocar(); };
$('tempo').oninput = () => { const t = tocando, n = +$('tempo').value; pausar(); base = n; irPara(n); mostrarTempo(n); if (t) $('tempo').dataset.volta = '1'; };
$('tempo').onchange = () => { if ($('tempo').dataset.volta) { delete $('tempo').dataset.volta; tocar(); } };
for (const e of document.querySelectorAll('input[name=formato]')) e.onchange = nova; // o tipo de luta fica logo abaixo: a página não se mexe
for (const e of document.querySelectorAll('input[name=quantos]')) e.onchange = botoes;
$('todos').onclick = async () => { $('todos').disabled = true; for (const x of [...leva]) if ((x.fase === 'pronto' || x.fase === 'falhou') && !(await salvarItem(x))) break; $('todos').disabled = false; };
addEventListener('beforeunload', (e) => { if (leva.some((x) => x.blob)) e.preventDefault(); }); // vídeo pronto e ainda não salvo
const minha = fetch('minha-pasta.json').then((r) => (r.ok ? r.json() : {})).catch(() => ({})); // { link, nome } da pasta do Drive de quem usa: fica só na página, fora do repositório
async function arrumarDestino(tocou) {
  const modo = destino(), app = await aplicativo(); $('caixa-drive').hidden = modo !== 'drive'; $('caixa-pasta').hidden = modo !== 'pasta' || !app; $('caixa-app').hidden = modo !== 'pasta' || !!app; tamanhos(); if (tocou) { guarda.gravar({ destino: modo }); botoes(); }
  if (modo === 'drive' && !$('link').value) $('link').value = (await minha).link ?? '';
  if (modo === 'pasta' && app && tocou && !$('caminho').value) try { const p = await pasta.sugerir((await minha).nome); $('caminho').value = p.caminho; guarda.gravar({ pasta: p.caminho }); $('dica-pasta').textContent = p.drive ? 'Achei a sua pasta do Google Drive neste computador. O que cair nela sobe para o Drive sozinho, em qualidade cheia.' : 'Se você usa o Google Drive para computador, cole aqui o caminho da sua pasta do Drive: o vídeo sobe sozinho.'; } catch (e) { estado(e.amigavel, true); }
  if (tocou && modo !== 'aparelho') $(modo === 'drive' ? 'caixa-drive' : app ? 'caixa-pasta' : 'caixa-app').scrollIntoView({ block: 'nearest' });
  if (modo === 'pasta' && !app) { const i = await instalar(), b = $('instalar'); b.hidden = i.estado === 'unavailable'; b.textContent = i.estado === 'installed' ? 'Abrir o aplicativo' : 'Instalar no computador'; b.onclick = () => (i.estado === 'installed' ? i.abrir?.() : i.pedir())?.catch((e) => { console.error(e); estado('Não consegui instalar por aqui.', true); }); }
}
for (const e of document.querySelectorAll('input[name=destino]')) e.onchange = () => arrumarDestino(true);
$('link').onchange = () => { const id = idDaPasta($('link').value); guarda.gravar({ link: $('link').value.trim() }); if (!id) estado('Esse link não parece ser de uma pasta do Google Drive.', true); };
$('caminho').onchange = () => guarda.gravar({ pasta: $('caminho').value.trim() });
$('link').value = cfg.link ?? ''; $('caminho').value = cfg.pasta ?? ''; ($('d-' + cfg.destino) ?? $('d-aparelho')).checked = true;
$('nova').onclick = nova; $('gravar').onclick = gravar; $('narrar').onclick = narrarVideo;
for (const e of document.querySelectorAll('input[name=voz]')) e.onchange = () => { const t = tocando; pausar(); estado(comVoz() ? 'O vídeo vai com a narração.' : 'O vídeo vai sem a narração.'); if (t) tocar(); }; // troca o som sem sair do ponto em que está
$('anterior').onclick = () => { const h = historico.pop(); abrir(h); estado('Voltou para a luta anterior.'); botoes(); };
for (const e of document.querySelectorAll('input[name=vence]')) e.onchange = nova;
const mostrarTela = () => { if ($('palco').getBoundingClientRect().top < 0) scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }; // no celular, volta para a tela para a pessoa ver a luta que escolheu
for (const e of document.querySelectorAll('input[name=tipo]')) e.onchange = async () => { await nova(); mostrarTela(); };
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
const figura = (n, usar) => fetch(`cenario/${n}.webp`).then((r) => (r.ok ? r.blob() : Promise.reject(new Error(n + ' ' + r.status)))).then(createImageBitmap).then(usar).catch((e) => console.warn(e)), cenario = Promise.all([figura('pedra', usarChao), figura('arte', usarArte)]); // sem as imagens, valem os desenhos feitos em código
await Promise.race([Promise.all([document.fonts.load('40px "Germania One"'), cenario]), pausa(6000)]);
const salva = Number.isInteger(cfg.seed) && cfg.seed > 0, S = cfg.serie, boa = S && [3, 5].includes(S.n) && DE_DOIS.includes(S.modo) && S.seeds?.length > S.n / 2 && S.seeds.length <= S.n && S.seeds.every(Number.isInteger) && S.par?.length === 2 && S.musicas?.length === S.seeds.length && S.musicas.every((m) => MUSICAS[m]);
abrir(boa ? S : { seed: salva ? cfg.seed : 140, modo: salva && $('t-' + cfg.modo) ? cfg.modo : 'arena', musicas: [MUSICAS[cfg.toca] ? cfg.toca : 'sangue'] }); ocupado = false; botoes(); estado('Aperte play para assistir ou grave direto.');
document.body.classList.add('pronto');
arrumarDestino(false);
aplicativo().then(async (d) => { // instalada como aplicativo: o ícone são os quatro guerreiros, cada um na sua cor
  if (!d) return; const c = Object.assign(document.createElement('canvas'), { width: 256, height: 256 }), g = c.getContext('2d'); g.beginPath(); g.roundRect(8, 8, 240, 240, 54); g.clip();
  await Promise.all(['#a3202e', '#1f4fa8', '#1c7a43', '#b98a10'].map(async (cor, i) => { const x = (i % 2) * 128, y = (i >> 1) * 128, m = new Image(); m.src = `cenario/heroi-${i}.webp`; await m.decode(); g.fillStyle = cor; g.fillRect(x, y, 128, 128); g.drawImage(m, x + 6, y + 6, 116, 116); }));
  await d.app.dock.setIcon(c.toDataURL('image/png'));
}).catch((e) => console.warn(e));
