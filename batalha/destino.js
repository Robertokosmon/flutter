// Para onde vão os vídeos prontos: Google Drive (pelo conector do Claude de quem usa a página) ou uma pasta do computador (só com a página instalada como aplicativo).
// Cada destino tem preparar(), chamado no toque em Gravar para pedir as permissões antes de começar, e entregar(video, nome).
const MB = 2 ** 20, CONECTOR = 'Google Drive', cap = (n) => (window.claude?.use ? window.claude.use(n).catch(() => null) : Promise.resolve(null));
export const LEVE = { teto: 6.1e6, limite: 6.8e6, maximo: 7e6, som: 96e3 }; // bytes: o conector do Google Drive recusa arquivos com mais de uns 7 MB
const triste = (amigavel, resto) => Object.assign(new Error(amigavel), { amigavel, ...resto });
export const idDaPasta = (t) => String(t ?? '').match(/folders\/([\w-]{10,})/)?.[1] ?? String(t ?? '').match(/[?&]id=([\w-]{10,})/)?.[1] ?? (/^[\w-]{20,}$/.test(String(t ?? '').trim()) ? t.trim() : null);

const DRIVE = { // códigos de erro do conector: cada um tem o seu conserto
  server_not_connected: 'O Google Drive não está conectado ao seu Claude. Conecte em Configurações, Conectores, e tente de novo.', needs_reauth: 'O Google Drive pediu para entrar de novo. Reconecte em Configurações, Conectores.',
  approval_required: 'Faltou você permitir o envio ao Drive.', consent_required: 'Faltou você permitir o Google Drive nesta página.', not_in_manifest: 'O Google Drive está desligado para esta página.', blocked_by_policy: 'A sua conta não deixa esta página usar o Google Drive.',
  server_unavailable: 'O Drive não confirmou. Veja na pasta se o vídeo chegou antes de tentar de novo.', upstream_error: 'O Drive não confirmou. Veja na pasta se o vídeo chegou antes de tentar de novo.', capability_disabled: 'Este aplicativo não envia arquivos ao Drive. Abra a página no Chrome.',
};
export const drive = {
  async preparar(link) {
    const id = idDaPasta(link); if (!id) throw triste('Cole o link da pasta do Google Drive em Onde salvar.');
    const [mcp, permissoes] = await Promise.all([cap('mcp'), cap('permissions')]); if (!mcp) throw triste('Não dá para falar com o Google Drive por aqui. Abra a página no Claude, com a sua conta.');
    await permissoes?.request?.(['mcp:' + CONECTOR]).catch(() => {}); // se a pessoa disser não, o envio avisa
    const pode = await mcp.listTools().catch(() => null); if (pode && !pode.fileArgs) throw triste(DRIVE.capability_disabled);
    return { mcp, id };
  },
  async entregar({ mcp, id }, video, nome) {
    if (video.size > LEVE.maximo) throw triste('O vídeo passou de 7 MB, o limite para ir direto ao Drive. Salve neste aparelho.');
    try { await mcp.callTool(CONECTOR, 'create_file', { title: nome, parentId: id, contentMimeType: 'video/mp4', disableConversionToGoogleType: true, base64Content: { $file: { data: video, name: nome, type: 'video/mp4' } } }); }
    catch (e) { console.error(e); throw triste(DRIVE[e?.code] ?? 'O Drive recusou o vídeo. Confira se a pasta ainda existe e se você pode gravar nela.'); }
  },
};

const PASTA = { EPERM: 'Falta permitir o acesso às pastas. Abra as permissões do aplicativo e ligue o acesso.', ENOTSUP: 'Deixe a janela do aplicativo aberta e tente de novo.', ENOSPC: 'O disco está cheio.', EACCES: 'O computador não deixa gravar nessa pasta. Escolha outra.', EROFS: 'O computador não deixa gravar nessa pasta. Escolha outra.' };
const daPasta = (e) => (e.amigavel ? e : (console.error(e), triste(PASTA[String(e?.message).match(/^[A-Z]+/)?.[0]] ?? 'Não consegui gravar nessa pasta. Confira o caminho.')));
const junta = (p, n) => p.replace(/[\\/]+$/, '') + (/^[A-Z]:\\|\\/i.test(p) ? '\\' : '/') + n;
export const aplicativo = async () => { const d = await cap('desktop'); return d?.fs ? d : null; };
export const instalar = async () => { const i = (await cap('desktop'))?.install; return i ? { estado: await i.state().catch(() => 'unavailable'), pedir: () => i.request(), abrir: i.open && (() => i.open()) } : { estado: 'unavailable' }; };
export const pasta = {
  // A melhor pasta para sugerir: a do Google Drive para computador, se ela estiver lá (o que cai nela sobe sozinho), ou a de vídeos.
  async sugerir(nome) {
    const d = await aplicativo(); if (!d) return null;
    try {
      const so = await d.os.platform(), ha = (p) => d.fs.exists(p).catch(() => false), raizes = [];
      if (so === 'darwin') { const L = await d.fs.readdir('~/Library/CloudStorage').catch(() => []); for (const x of L) if (/^GoogleDrive-/.test(x.name)) raizes.push('~/Library/CloudStorage/' + x.name); }
      if (so === 'win32') for (const l of 'GHIJKLMNOPQRSTUVWXYZDEF') raizes.push(l + ':');
      raizes.push('~'); if (nome) for (const r of raizes) for (const m of ['Meu Drive', 'My Drive', 'Google Drive']) { const p = so === 'win32' && r !== '~' ? `${r}\\${m}\\${nome}` : `${r}/${m}/${nome}`; if (await ha(p)) return { caminho: p, drive: true }; }
      return { caminho: so === 'darwin' ? '~/Movies/Chromus War' : '~/Videos/Chromus War', drive: false };
    } catch (e) { throw daPasta(e); }
  },
  async preparar(caminho) {
    const d = await aplicativo(); if (!d) throw triste('Para salvar numa pasta do computador, instale esta página como aplicativo. Veja como em Onde salvar.');
    if (!caminho?.trim()) throw triste('Escreva o caminho da pasta em Onde salvar.');
    try { await d.fs.mkdir(caminho.trim(), { recursive: true }); } catch (e) { throw daPasta(e); }
    return { d, caminho: caminho.trim() };
  },
  async entregar({ d, caminho }, video, nome) { // escreve em pedaços num arquivo provisório e só no fim dá o nome certo, para o Drive não subir um vídeo pela metade
    try {
      const [, corpo, fim] = nome.match(/^(.*)(\.\w+)$/); let certo = junta(caminho, nome); for (let i = 2; await d.fs.exists(certo); i++) certo = junta(caminho, `${corpo} (${i})${fim}`);
      const meio = certo + '.parte'; for (let i = 0; i < video.size; i += 4 * MB) { const b = new Uint8Array(await video.slice(i, i + 4 * MB).arrayBuffer()); await (i ? d.fs.appendFile(meio, b) : d.fs.writeFile(meio, b)); }
      const s = await d.fs.stat(meio); if (s.size !== video.size) throw triste('O vídeo não foi gravado inteiro na pasta.'); await d.fs.rename(meio, certo);
    } catch (e) { throw daPasta(e); }
  },
};
