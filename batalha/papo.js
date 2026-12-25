// Balõezinhos de provocação durante a luta. Só leem a luta e têm sorteio próprio: não mudam o resultado.
import { rng, RULES, conta } from './sim.js';
const COR = ['vermelho', 'azul', 'verde', 'amarelo'];
const RITMO = { arena: [1.3, 2.3], demonios: [1.1, 2], masmorra: [1.4, 2.4], guerra: [0.7, 1.2], duplas: [1.3, 2.3], magos: [1.2, 2.1], torres: [0.8, 1.4], pontes: [0.8, 1.4], campo: [0.8, 1.4] }; // segundos entre uma fala e outra
export const FALAS = { // {r}: a cor do rival. Máximo de 24 letras.
  bateu: ['Doeu?', 'Toma essa!', 'Sente o aço!', 'Quer mais?', 'Essa foi de leve!', 'Anota essa, {r}!'], levou: ['Foi cócega!', 'Só isso, {r}?', 'Vou devolver!', 'Minha avó bate mais!', 'Agora me irritei!', 'Você me paga, {r}!'],
  defendeu: ['Nem arranhou!', 'Bate direito, {r}!', 'Hoje não!', 'Tenta de novo!'], caiu: ['Menos um!', 'Quem é o próximo?', 'Tchau, {r}!', 'Um já foi!'], fraco: ['Ainda estou de pé!', 'Não caio fácil!', 'Só um arranhão!', 'Ainda não acabou!'], pegou: ['Valeu, escudeiro!', 'Agora sim!', 'Chegou reforço!'],
  matou: ['Mais um!', 'Esse foi meu!', 'Próximo!', 'Volta pro inferno!', 'Fácil demais!', 'Conta mais um!'], frente: ['Estou na frente!', 'Me alcança, {r}!', 'Come poeira, {r}!', 'Conta direito, {r}!'], atras: ['Vou virar isso!', 'Te alcanço, {r}!', 'Aproveita agora!', 'Já te passo, {r}!'],
  magia: ['Tonto, {r}?', 'Na sua barba!', 'Abracadabra!', 'Vira sapo, {r}!', 'Zap!', 'Olha o raio!'], tonto: ['Isso foi trapaça!', 'Estragou meu chapéu!', 'Vou te transformar!', 'Só fez cócega!', 'Você me paga, {r}!'], duelou: ['Meu raio é maior!', 'Sente o poder, {r}!', 'Sai da frente, {r}!'],
  pinta: ['Esse chão é meu!', 'Pintei tudo!', 'Cadê a tinta, {r}?', 'Que cor linda!'], despinta: ['Vou pintar por cima!', 'Já tomo de volta!', 'Aproveita, {r}!', 'Ainda vou virar!'], sozinho: ['Isso é por ele!', 'Vocês me pagam!', 'Venham os dois!', 'Agora é pessoal!'],
  torre: ['Defendam a torre!', 'Daqui eu não saio!', 'A torre do {r} cai!', 'Mais três pra luta!', 'Derruba aquela, tropa!', 'Mira no {r}!'], ferida: ['Segurem a porta!', 'Minha torre não!', 'Rachou, mas não caiu!', 'Tirem eles daqui!'], derrubou: ['Menos uma torre!', 'Quem é o próximo?', 'Tchau, {r}!', 'Virou entulho!'],
  circulo: ['Todos pro círculo!', 'Ninguém sai do círculo!', 'Quero mais gente aí!', 'A catapulta é nossa!', 'Encham o círculo!', 'Empurra o {r}!'], pedra: ['Fogo nessa torre!', 'Carrega outra pedra!', 'Olha a pedra, {r}!', 'Mira no {r}!', 'Solta essa pedra!'], rachada: ['Minha torre não!', 'Rachou, mas não caiu!', 'Parem essa catapulta!', 'Tomem a catapulta!'],
  ponte: ['Fechem as pontes!', 'Todos para a ponte!', 'Protejam a torre!', 'Derrubem a guarda!', 'A torre do {r} cai!', 'Daqui eu não saio!'], defende: ['Volta pra sua margem!', 'Aqui não, {r}!', 'Protege a torre!', 'Invasor!', 'Daqui não passa!'], avanca: ['Pela ponte!', 'Por aqui, rápido!', 'Vamos passar!', 'Mira na torre!', 'Segue comigo!'],
  heroi: ['Comigo, tropa!', 'Ninguém recua!', 'Vem me pegar, {r}!', 'Abram caminho!'], duelo: ['Só eu e você, {r}!', 'Vem, herói de lata!', 'Cansou, {r}?'], poucos: ['Ainda dá!', 'Até o último!', 'Sem recuar!'], ganhando: ['Estamos ganhando!', 'Eles vão cair!'],
  escudo: ['Daqui não passa!', 'Segura a linha!', 'Bate mais forte!', 'Muralha!'], espada: ['É hoje, {r}!', 'Cai fora, {r}!', 'Pra cima deles!', 'Vem cá, {r}!'], arco: ['Na mosca!', 'Lá vai flecha!', 'Parado aí, {r}!', 'Olha pra cima!'], mago: ['Vai esquentar!', 'Queima, {r}!', 'Fogo neles!', 'Abracadabra!'],
};
export const PARES = { // provocação e resposta
  arena: [['Vem, {r}!', 'Já estou indo!'], ['Foge não, {r}!', 'Quem está fugindo?'], ['Você é lento, {r}!', 'E você é feio!'], ['Está com medo, {r}?', 'De você? Nunca!'], ['Desiste, {r}!', 'Desiste você!'], ['Vou te achatar!', 'Tenta a sorte!'], ['Esse capacete é feio!', 'Feio é você!'], ['Sua hora chegou!', 'A sua já passou!'], ['Isso é um golpe?', 'Espera o próximo!'], ['Chora, {r}!', 'Só se for de rir!']],
  duplas: [['Vem, {r}!', 'Já estou indo!'], ['Foge não, {r}!', 'Quem está fugindo?'], ['Cadê seu parceiro?', 'Atrás de você!'], ['Está com medo, {r}?', 'De você? Nunca!'], ['Desistam, {r}!', 'Desistam vocês!'], ['Dupla de palhaços!', 'E você é o circo!'], ['Isso é um golpe?', 'Espera o próximo!'], ['Chora, {r}!', 'Só se for de rir!']],
  parceiros: [['Cobre minhas costas!', 'Deixa comigo!'], ['Pega o da esquerda!', 'Qual esquerda?'], ['Estamos juntos!', 'Até o fim!'], ['Precisa de ajuda?', 'Eu? Jamais!'], ['Boa, parceiro!', 'Aprendi com você!'], ['Cansou, parceiro?', 'Só aquecendo!']],
  magos: [['Truque barato, {r}!', 'Funcionou em você!'], ['Cadê sua magia?', 'Embaixo do seu pé!'], ['Chapéu ridículo!', 'Inveja é feio!'], ['Aprendeu na escola?', 'Eu sou o professor!'], ['Vai varrer meu chão!', 'Só com a sua barba!'], ['Desiste, {r}!', 'Desiste você!'], ['Seu cajado falhou!', 'Olha para trás!']],
  demonios: [['Quantos matou, {r}?', 'Perdi a conta!'], ['Sai da frente, {r}!', 'Sai você!'], ['Esse era meu!', 'Chegou tarde!'], ['Cansou, {r}?', 'Nem comecei!'], ['Me ajuda aqui, {r}!', 'Se vira!']],
  masmorra: [['Sai da frente, {r}!', 'Sai você!'], ['Esse era meu!', 'Chegou tarde!'], ['Cansou, {r}?', 'Nem comecei!'], ['Está perdido, {r}?', 'Perdido está você!'], ['Olha e aprende!', 'Com você? Nunca!']],
};

export function tagarelar(sim, fps) {
  const P = (sim.papo ??= { r: rng(sim.seed * 7 + 3), livre: 0, fila: [], ditas: [], ate: {} }), { modo } = sim, agora = sim.frame / fps, torres = modo === 'torres' || modo === 'campo', pontes = modo === 'pontes', guerra = modo === 'guerra' || torres || pontes;
  if (sim.over !== null || (guerra ? !sim.contato : sim.t < 0.6) || sim.ofertas || (sim.herois ?? sim.warriors).some((w) => w.alive && w.state === 'especial') || sim.duelo) { P.livre = Math.max(P.livre, agora + 0.5); P.fila = []; P.rec = []; return; }
  const cor = (t) => COR[sim.cores?.[t] ?? t], um = (L) => L[Math.floor(P.r() * L.length)], pode = (w) => w && w.alive !== false && w.vivo !== false && !((P.ate[w.team + '.' + (w.i ?? '')] ?? 0) > agora);
  const diz = (w, s, r) => { s = s.replace('{r}', cor(r)); P.ate[w.team + '.' + (w.i ?? '')] = agora + 1.7; P.ditas.push(s); if (P.ditas.length > 14) P.ditas.shift(); sim.emit('fala', { x: w.x, y: w.y, team: w.team, i: w.i, s }); P.livre = agora + RITMO[modo][0] + P.r() * (RITMO[modo][1] - RITMO[modo][0]); };
  const nova = (k, r) => { const L = FALAS[k].filter((s) => !P.ditas.includes(s.replace('{r}', cor(r)))); return L.length ? um(L) : null; };
  if (P.fila.length && P.fila[0].t <= agora) { const f = P.fila.shift(), w = sim.warriors[f.team]; if (pode(w) && sim.warriors[f.r].alive) diz(w, f.s, f.r); return; }
  const alive = guerra ? [] : sim.warriors.filter((w) => w.alive); if (!guerra) P.rec = [...(P.rec ?? []).filter((e) => e.frame > sim.frame - 30), ...sim.events.filter((e) => e.type !== 'fala')];
  if (P.fila.length || agora < P.livre) return;
  if (pontes) { // o herói comanda da principal; quem defende e quem ataca fala coisas diferentes
    const caiu = sim.torres.find((o) => !o.vivo && sim.t - o.caiu < 2), h = caiu ? sim.herois[1 - caiu.casa] : um(sim.herois); let w = (caiu || P.r() < 0.35) && pode(h) ? h : null;
    for (let k = 0; !w && k < 12; k++) { const s = um(sim.soldados); if (s && pode(s) && s.vivo && !(P.xy && conta.hypot(s.x - P.xy.x, s.y - P.xy.y) < 280)) w = s; } if (!w) return; const r = sim.dupla[1 - w.casa];
    const s = nova(w === h ? (caiu ? 'derrubou' : h.hp < h.max * 0.5 && P.r() < 0.6 ? 'ferida' : 'ponte') : P.r() < 0.45 ? (w.defende ? 'defende' : 'avanca') : w.classe, r); if (s) { P.xy = { x: w.x, y: w.y }; diz(w, s, r); } return;
  }
  if (torres) { // o herói fala lá de cima; os soldados, no meio da briga
    const V = sim.torres.filter((h) => h.vivo), h = um(V), caiu = sim.torres.find((o) => !o.vivo && sim.t - o.caiu < 2), campo = modo === 'campo', manda = campo && sim.dono === h.team && sim.mira, r = caiu ?? (manda || um(V.filter((o) => o !== h))); let w = (caiu || P.r() < 0.4) && pode(h) ? h : null;
    for (let k = 0; !w && k < 12; k++) { const s = um(sim.soldados); if (s && pode(s) && s.vivo && s.team !== r.team && !(P.xy && conta.hypot(s.x - P.xy.x, s.y - P.xy.y) < 280)) w = s; } if (!w) return;
    const s = nova(w === h ? (caiu ? 'derrubou' : h.hp < h.max * 0.4 && !manda && P.r() < 0.6 ? (campo ? 'rachada' : 'ferida') : manda ? 'pedra' : campo ? 'circulo' : 'torre') : w.classe, r.team); if (s) { P.xy = { x: w.x, y: w.y }; diz(w, s, r.team); } return;
  }
  if (guerra) { // um soldado qualquer, longe de quem falou por último; o herói fala mais
    const lado = P.r() < 0.5 ? 0 : 1, E = sim.exercitos[lado], h = sim.herois[lado], r = sim.dupla[1 - lado], outro = sim.herois[1 - lado], n = sim.vivos; let w = P.r() < 0.28 && pode(h) ? h : null;
    for (let k = 0; !w && k < 12; k++) { const s = um(E); if (pode(s) && s !== h && !(P.xy && conta.hypot(s.x - P.xy.x, s.y - P.xy.y) < 280)) w = s; } if (!w) return;
    const s = nova(w === h ? (outro.vivo && conta.hypot(h.x - outro.x, h.y - outro.y) < 170 ? 'duelo' : 'heroi') : n[lado] <= 12 && P.r() < 0.6 ? 'poucos' : n[lado] - n[1 - lado] >= 12 && P.r() < 0.4 ? 'ganhando' : w.classe, r); if (s) { P.xy = { x: w.x, y: w.y }; diz(w, s, r); } return;
  }
  const vivos = alive, rival = (w) => (w.target?.alive && w.target.team !== undefined && !sim.aliado(w, w.target) && sim.warriors[w.target.team] === w.target ? w.target : um(vivos.filter((o) => !sim.aliado(o, w)))) ?? w, L = [];
  for (const e of P.rec) { // reage ao que acabou de acontecer
    const w = sim.warriors[e.team], v = sim.warriors[e.victim]; if (e.type === 'hit') { if (e.crit) L.push([w, 'bateu', v]); L.push([v, 'levou', w]); } if (e.type === 'atinge') L.push([w, 'magia', v], [v, 'tonto', w]); if (e.type === 'duelofim') L.push([w, 'duelou', v], [w, 'duelou', v]); if (e.type === 'impacto') L.push([w, 'pinta', rival(w)]); if (e.type === 'vinganca') { const s = nova('sozinho', rival(w).team); if (s && pode(w)) { diz(w, s, rival(w).team); return; } } if (e.type === 'block' && (modo === 'arena' || modo === 'duplas')) L.push([w, 'defendeu', rival(w)]); if (e.type === 'dkill') L.push([w, 'matou', w]); if (e.type === 'flag' || e.type === 'buff') L.push([w, 'pegou', w]); if (e.type === 'death' && (modo === 'arena' || modo === 'duplas')) { const o = um(vivos.filter((o) => !sim.aliado(o, w))); if (o) L.push([o, 'caiu', w]); }
  }
  const K = L.filter(([w]) => pode(w)); if (K.length && P.r() < 0.6) { const [w, k, r] = um(K), s = nova(k, r.team); if (s) { diz(w, s, r.team); return; } }
  if (agora < P.livre + 0.2 || vivos.length < 2) return; const w = um(vivos), r = rival(w); if (!pode(w) || r === w) return; const sorte = P.r();
  if (w.hp < (w.max ?? RULES.hp) * 0.25 && modo !== 'masmorra' && sorte < 0.5) { const s = nova('fraco', r.team); if (s) diz(w, s, r.team); return; }
  if (sim.kills && sorte < 0.5) { const m = Math.max(...vivos.map((o) => sim.kills[o.team])), eu = sim.kills[w.team], outros = vivos.filter((o) => o !== w), alvo = eu === m ? outros.reduce((a, b) => (sim.kills[b.team] > sim.kills[a.team] ? b : a)) : outros.find((o) => sim.kills[o.team] === m); if (eu !== sim.kills[alvo.team] && m > 5) { const s = nova(sim.magos ? (eu === m ? 'pinta' : 'despinta') : eu === m ? 'frente' : 'atras', alvo.team); if (s) diz(w, s, alvo.team); return; } }
  const irmao = modo === 'duplas' && vivos.find((o) => o !== w && sim.aliado(o, w)); if (irmao && pode(irmao) && P.r() < 0.35) { const p = um(PARES.parceiros.filter((p) => !P.ditas.includes(p[0]))); if (p) { diz(w, p[0], r.team); P.fila.push({ t: agora + 0.75, team: irmao.team, r: w.team, s: p[1] }); P.livre += 0.7; return; } }
  const p = um(PARES[modo === 'duplas' && vivos.length < 4 ? 'arena' : modo].filter((p) => !P.ditas.includes(p[0].replace('{r}', cor(r.team))))); if (p) { diz(w, p[0], r.team); P.fila.push({ t: agora + 0.75, team: r.team, r: w.team, s: p[1] }); P.livre += 0.7; }
}
