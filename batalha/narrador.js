// O narrador: pede as falas ao ElevenLabs pela conta da própria pessoa, traz o som para a página, mistura com a luta e troca o som do vídeo já gravado.
import { narrar } from './narra.js';
import { SR } from './som.js';

const CONTA = 'Elevenlabs MCP', VOZ = 'VTOydm0boYf1E4rUz1Qx' /* Vilaca, narrador brasileiro de e-sports */, MODELO = 'eleven_v4', POR_LETRA = 0.5 /* créditos */, FOLGA = 30 /* créditos para juntar o som */, LETRAS = 900, PEDACO = 7900; // o ElevenLabs corta cada resposta em 8.000 letras
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const falha = (amigavel) => Object.assign(new Error(amigavel), { amigavel });
const AVISOS = { needs_reauth: 'A conexão com o ElevenLabs venceu. Conecte de novo nas configurações do Claude e volte aqui.', server_not_connected: 'O ElevenLabs não está conectado a este Claude. Conecte nas configurações e volte aqui.', selection_required: 'Escolha qual conta do ElevenLabs usar e toque de novo.', not_in_manifest: 'Esta página está sem permissão para usar o ElevenLabs. Recarregue e tente de novo.', blocked_by_policy: 'O uso do ElevenLabs está bloqueado para esta página.', approval_required: 'Faltou permitir o uso do ElevenLabs. Toque de novo e escolha Permitir.', server_unavailable: 'O ElevenLabs não respondeu. Espere um pouco e toque de novo: o que já foi pago fica guardado.' };

// guarda no aparelho o que já foi pago, para nunca pagar duas vezes pela mesma luta
const banco = () => new Promise((ok, no) => { const p = indexedDB.open('narracoes', 1); p.onupgradeneeded = () => p.result.createObjectStore('n'); p.onsuccess = () => ok(p.result); p.onerror = () => no(p.error); });
const mexer = async (tipo, f) => { try { const d = await banco(); return await new Promise((ok, no) => { const q = f(d.transaction('n', tipo).objectStore('n')); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }); } catch { return undefined; } }, memoria = new Map();
const ler = async (k) => memoria.get(k) ?? (await mexer('readonly', (s) => s.get(k))), salvar = (k, v) => { memoria.set(k, v); return mexer('readwrite', (s) => s.put(v, k)); };

let mcp; async function conectar() { mcp ??= window.claude?.use ? await window.claude.use('mcp').catch(() => null) : null; if (!mcp) { mcp = undefined; throw falha('A narração só funciona nesta página aberta dentro do Claude, com o ElevenLabs conectado à sua conta.'); } }
async function pedir(tool, input) {
  let r; try { r = await mcp.callTool(CONTA, tool, input); } catch (e) { throw Object.assign(e instanceof Error ? e : new Error(String(e?.message ?? e)), { amigavel: AVISOS[e?.code] ?? 'O ElevenLabs recusou o pedido. Espere um pouco e toque de novo: o que já foi pago fica guardado.', codigo: e?.code }); }
  let p = r?.payload ?? r?.content?.find((c) => c.type === 'text')?.text; if (typeof p === 'string') try { p = JSON.parse(p); } catch { throw falha('O ElevenLabs respondeu de um jeito inesperado. Tente de novo mais tarde.'); } if (!p) throw falha('O ElevenLabs respondeu vazio. Tente de novo.'); return p;
}

const chave = (l) => `${l.modo}-${l.seed}-1`; // muda o número quando o roteiro mudar
export const temPronta = async (l) => !!(await ler(chave(l)))?.som; // já paga e guardada
// Diz quanto vai custar, sem gastar nada
export async function orcar(l) {
  const g = await ler(chave(l)); if (g?.som) return { custo: 0, g }; await conectar(); const u = await pedir('account_get_usage', {}), sobra = u.character_limit - u.character_count; let falas = g?.falas;
  const volta = u.next_character_count_reset_unix ? ` Eles voltam em ${new Date(u.next_character_count_reset_unix * 1000).toLocaleDateString('pt-BR')}.` : ''; if (!Number.isFinite(sobra)) throw falha('Não consegui ver os seus créditos do ElevenLabs. Tente de novo.');
  if (!falas) { const cabe = Math.min(LETRAS, (sobra - FOLGA) / POR_LETRA); if (cabe < 300) throw falha(`Sobraram só ${sobra} créditos no ElevenLabs, não dá para narrar uma luta.${volta}`); falas = narrar(l.seed, l.modo, cabe); }
  const preco = () => Math.ceil(falas.filter((f) => !f.sid).reduce((a, f) => a + f.s.length * POR_LETRA, 0)) + FOLGA; if (preco() > sobra && falas.filter((f) => f.sid).length >= 6) falas = falas.filter((f) => f.sid); /* segue só com as que já estão pagas */ const custo = preco(); if (custo > sobra) throw falha(`Faltam créditos no ElevenLabs: precisa de ${custo} e sobraram ${sobra}.${volta}`); return { custo, sobra, g: { ...g, falas } };
}

const JUNTAR = `cat > p.py <<'E'
import sys,json,subprocess,base64
import numpy as np
from concurrent.futures import ThreadPoolExecutor
S=48000; V=json.loads(sys.argv[1])
def som(a,f): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',a,'-af',f,'-ac','1','-ar',str(S),'-f','f32le','-'],capture_output=True).stdout,'<f4')
def fala(p):
    i,v=p; a='in/%d.mp3'%i; corta='silenceremove=start_periods=1:start_threshold=-42dB,areverse,silenceremove=start_periods=1:start_threshold=-42dB,areverse'
    k=min(1.3,max(1.08,len(som(a,corta))/S/v))
    x=som(a,corta+',atempo=%.3f,highpass=f=90,acompressor=threshold=-20dB:ratio=3:attack=5:release=120'%k); q=x[np.abs(x)>0.02]; return np.tanh(x*(0.2/np.sqrt(np.mean(q**2)))) if len(q) else x
P=[];T=[];n=0
with ThreadPoolExecutor(4) as e:
    for x in e.map(fala,enumerate(V)): P+=[x,np.zeros(S//5,'f4')]; T.append([round(n/S,3),round(len(x)/S,3)]); n+=len(x)+S//5
np.concatenate(P).astype('<f4').tofile('t.raw')
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(S),'-ac','1','-i','t.raw','-c:a','libopus','-b:a','20k','-application','audio','t.ogg'],check=True)
b=base64.b64encode(open('t.ogg','rb').read()).decode(); open('t.b64','w').write(b); print(json.dumps({'n':len(b),'T':T}))
E
python3 p.py `;
async function oficina(g, command, description, mais = {}) { let r = await pedir('creative_execute_sandbox', { flow_id: g.flow, command, description, wait_seconds: 25, ...mais }); for (let i = 0; r.status === 'running' && i < 8; i++) r = await pedir('creative_get_sandbox_run', { flow_id: g.flow, run_id: r.run_id, wait_seconds: 25 }); if (r.status !== 'done' || r.exit_code) { console.error(r.stderr || r.errors); throw falha('O ElevenLabs não conseguiu juntar as falas. Toque de novo: elas já estão pagas e guardadas.'); } return r; }

// Gera o que falta e devolve { falas, som } com o som ainda comprimido
export async function gerar(l, orc, avisar) {
  const k = chave(l), g = orc.g; if (g.som) return g; await conectar(); let parou = null;
  for (const [i, f] of g.falas.entries()) { // uma de cada vez: o ElevenLabs põe na fila e a permissão só é pedida uma vez
    if (f.sid) continue; avisar(`Narrador gravando a fala ${i + 1} de ${g.falas.length}…`, (i / g.falas.length) * 0.5);
    try { const r = await pedir('creative_generate_speech', { prompt: f.s, model_id: MODELO, voice_id: VOZ, generations_count: 1, ...(g.flow && { flow_id: g.flow }) }); if (r.results?.[0]?.success === false || !r.session_ids?.length) throw falha('O ElevenLabs não aceitou uma das falas. Confira os seus créditos e toque de novo.'); g.flow = r.flow_id; f.sid = r.session_ids[0]; await salvar(k, g); }
    catch (e) { parou = e; break; } // nunca repete sozinho: cada pedido é cobrado
  }
  const feitas = g.falas.filter((f) => f.sid); if (parou) throw parou;
  for (let i = 0; ; i++) {
    const r = await pedir('creative_get_flow_run_status', { flow_id: g.flow, session_ids: feitas.map((f) => f.sid) }), prontas = (r.generations ?? []).filter((x) => x.status === 'completed'); avisar(`Recebendo as falas: ${prontas.length} de ${feitas.length}…`, 0.5 + (prontas.length / feitas.length) * 0.2);
    for (const f of feitas) f.gid = prontas.find((x) => x.prompt === f.s && !feitas.some((o) => o !== f && o.gid === x.id))?.id ?? f.gid; if (r.all_completed || (r.has_failures && !r.status_counts?.pending && !r.status_counts?.generating)) break; if (i > 45) throw falha('O ElevenLabs está demorando demais. Toque de novo daqui a pouco: as falas já estão pagas e guardadas.'); await espera(4000);
  }
  const boas = feitas.filter((f) => f.gid); if (boas.length < feitas.length * 0.6) { for (const f of feitas) if (!f.gid) delete f.sid; await salvar(k, g); throw falha('Várias falas não saíram no ElevenLabs. Toque de novo para pedir só as que faltaram.'); }
  avisar('Juntando as falas…', 0.72); const vagas = boas.map((f, i) => +((boas[i + 1]?.t ?? f.t + 6.4) - f.t - 0.15).toFixed(2)), r = await oficina(g, `${JUNTAR}'${JSON.stringify(vagas)}'`, 'Juntar as falas do narrador', { inputs: boas.map((f, i) => ({ generation_id: f.gid, filename: i + '.mp3' })) }), { n, T } = JSON.parse(r.stdout.trim().split('\n').at(-1)); let b = '';
  while (b.length < n) { const i = b.length, p = await oficina(g, `f(){ tail -c +$(($1+1)) t.b64 | head -c ${PEDACO}; }; f ${i}; f ${i + PEDACO} >&2`, 'Trazer o som para a página', { session_id: r.session_id }), t = p.stdout.trim() + p.stderr.trim(); if (t.length !== Math.min(2 * PEDACO, n - i)) throw falha('O som da narração chegou incompleto. Toque de novo: ela já está paga e guardada.'); b += t; avisar('Trazendo a narração…', 0.76 + (b.length / n) * 0.2); }
  const pronto = { falas: boas.map((f, i) => ({ t: f.t, s: f.s, de: T[i][0], dura: T[i][1] })), som: Uint8Array.from(atob(b), (c) => c.charCodeAt(0)) }; await salvar(k, pronto); return pronto;
}

// A luta com o narrador por cima: a música e as espadas abaixam enquanto ele fala
export async function dublar(buffer, g) {
  const v = (await new OfflineAudioContext(1, 1, SR).decodeAudioData(g.som.slice().buffer)).getChannelData(0), N = buffer.length, voz = new Float32Array(N), L = []; let livre = 0;
  for (const f of g.falas) { const a = Math.round(Math.max(f.t, livre) * SR), t = v.subarray(Math.round(f.de * SR), Math.round((f.de + f.dura) * SR)).subarray(0, Math.max(0, N - a)); voz.set(t, a); livre = a / SR + f.dura + 0.05; L.push([a / SR, a / SR + f.dura]); }
  const b = new AudioBuffer({ length: N, numberOfChannels: 2, sampleRate: SR }), passo = 480, alvo = (t) => (L.some(([x, y]) => t > x - 0.12 && t < y + 0.3) ? 0.36 : 1);
  for (const c of [0, 1]) { const e = buffer.getChannelData(c), s = b.getChannelData(c); let h = 1; for (let i = 0; i < N; i += passo) { const q = alvo(i / SR), h2 = h + (q - h) * (q < h ? 0.16 : 0.035), f = Math.min(N, i + passo); for (let j = i; j < f; j++) { const x = e[j] * (h + ((h2 - h) * (j - i)) / passo) + voz[j] * 1.25, m = Math.abs(x); s[j] = m < 0.7 ? x : Math.sign(x) * (0.7 + 0.25 * Math.tanh((m - 0.7) / 0.25)); } h = h2; } }
  return b;
}

// Copia a imagem do vídeo pronto, sem gravar de novo, e põe o som novo
export async function trocarSom(video, buffer, taxaSom, porPartes) {
  const M = window.Mediabunny, entrada = new M.Input({ source: new M.BlobSource(video), formats: M.ALL_FORMATS }), faixa = await entrada.getPrimaryVideoTrack(), config = await faixa.getDecoderConfig(), saida = new M.Output({ format: new M.Mp4OutputFormat({ fastStart: 'in-memory' }), target: new M.BufferTarget() });
  const V = new M.EncodedVideoPacketSource('avc'), A = new M.AudioBufferSource({ codec: 'aac', bitrate: taxaSom }); saida.addVideoTrack(V); saida.addAudioTrack(A); await saida.start();
  try { await Promise.all([porPartes(A, buffer).then(() => A.close()), (async () => { let um = true; for await (const p of new M.EncodedPacketSink(faixa).packets()) { await V.add(p, um ? { decoderConfig: config } : undefined); um = false; } V.close(); })()]); await saida.finalize(); } catch (e) { await saida.cancel().catch(() => {}); throw e; } finally { entrada.dispose?.(); }
  return new Blob([saida.target.buffer], { type: 'video/mp4' });
}
