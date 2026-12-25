// O roteiro do narrador: assiste à luta inteira antes e escolhe o que contar e quando, só com o que aconteceu de verdade.
import { FPS, rng } from './sim.js';
import { criar } from './luta.js';

export const NARRADOS = ['campo']; // os modos que o narrador já conhece
const NOME = ['Vermelho', 'Azul', 'Verde', 'Amarelo'], TORRE = ['vermelha', 'azul', 'verde', 'amarela'], GRITO = NOME.map((n) => n.toUpperCase());
const VOZ = 16; // letras por segundo de um narrador empolgado: serve para prever quanto dura cada fala
export const letras = (s) => s.replace(/\[[^\]]*\]\s*/g, '').length, dura = (s) => letras(s) / VOZ + 0.35;

// {a} quem fez, {A} gritado, {t} a torre atingida, {b} de quem é a torre, {n} e {m} quantos tem no círculo o primeiro e o segundo, {p} vida que sobrou, {x} e {y} os dois finalistas
const FRASES = {
  abre: ['[excited] Começa o Chromus War! Quatro reinos, um círculo... e só UM sai campeão!', '[excited] Está valendo! Quatro exércitos, uma catapulta, e muita gente querendo mandar nela!', '[excited] Bem-vindos ao Chromus War! Hoje o círculo vai pegar FOGO!'],
  choque: ['[shouting] BATERAM DE FRENTE! É espada contra escudo!', '[shouting] CHOCOU! Que pancadaria no meio do círculo!', '[shouting] Chegaram TODOS juntos! Agora é no braço!'],
  toma: ['[shouting] DOMINOU! A catapulta é do {a}!', '[shouting] É DO {A}! O {a} toma a catapulta!'],
  vira: ['[shouting] VIROU! Agora quem manda é o {a}!', '[excited] {n} contra {m} no círculo... a catapulta é do {a}!', '[shouting] Tomou! TOMOU! O {a} está no comando!', '[excited] Empurrou todo mundo e dominou! {a} na catapulta!', '[shouting] Olha o {a}! Olha o {a}! Roubou a catapulta!', '[excited] Mudou de dono de novo! É a vez do {a}!'],
  pedra: ['[excited] Pedra na torre {t}... NO ALVO!', '[shouting] PEGOU EM CHEIO na torre {t}!', '[excited] Que pancada na torre {t}!', '[excited] Mais uma pedra! O {b} está sofrendo!', '[excited] Balança a torre {t}!'],
  fio: ['[nervous] A torre {t} está por um fio! Mais uma pedra e acabou!', '[nervous] Segura, {b}! Só {p} por cento de torre!', '[nervous] Ai, ai, ai, {b}... a torre está desmanchando!'],
  cai: ['[shouting] CAIU! CAIU A TORRE {T}! O {a} derrubou!', '[shouting] DESABOU! Adeus, {b}! Obra do {a}!', '[shouting] VEIO ABAIXO! O {b} está FORA da guerra!'],
  dois: ['[excited] Sobraram dois! {x} contra {y}! É tudo ou nada!', '[excited] Agora é final! {x} e {y}, frente a frente!'],
  inteira: ['[surprised] E a torre {t}, minha gente? Nem um arranhão!', '[surprised] O {b} está quietinho... com a torre inteira!'],
  aperto: ['[excited] {n} do {a} contra {m} do {b}! Está lotado esse círculo!', '[excited] Ninguém arreda o pé! {n} a {m} para o {a}!'],
  vence: ['[shouting] ACABOU! O {A} É CAMPEÃO! [excited] Com {p} por cento de torre! Que guerra, minha gente!', '[shouting] É CAMPEÃO! É DO {A}! [excited] Sobrou {p} por cento da torre! Que batalha!'],
};
const PESO = { vence: 100, abre: 90, cai: 80, dois: 60, fio: 45, toma: 70, choque: 50, vira: 30, inteira: 26, pedra: 18, aperto: 12 };

export function narrar(seed, modo = 'campo', limite = 1100) { // limite: quantas letras cabem nos créditos. Devolve [{ t, s, tipo }], t em segundos de vídeo
  const s = criar(modo, seed), r = rng(seed * 11 + 7), L = [], vez = {}, T = (h) => ({ t: TORRE[h], T: TORRE[h].toUpperCase(), b: NOME[h] }); let donos = 0, falouInteira = false, passou = 0;
  const frase = (tipo, d) => { const F = FRASES[tipo]; let i = (vez[tipo] = (vez[tipo] ?? Math.floor(r() * F.length)) + 1) % F.length; if (tipo === 'fio' && !i && d.p > 12) i = ++vez[tipo] % F.length; /* só diz que falta uma pedra quando falta mesmo */ return F[i].replace(/\{(\w)\}/g, (_, k) => d[k]); }, por = (tipo, t, d = {}, folga = 1.2, extra = 0) => L.push({ tipo, t, d, folga, peso: PESO[tipo] + extra }), vida = (h) => Math.max(1, Math.round((h.hp / h.max) * 100));
  por('abre', 0.3); while (s.over === null) {
    s.step(); const t = s.frame / FPS, O = s.dentro.map((n, k) => [n, k]).sort((a, b) => b[0] - a[0]), n = { n: O[0][0], m: O[1][0] };
    for (const e of s.events) {
      if (e.type === 'choque') por('choque', t, {}, 2); if (e.type === 'centro') { por(donos++ ? 'vira' : 'toma', t, { a: NOME[e.team], A: GRITO[e.team], n: s.dentro[e.team], m: Math.max(...s.dentro.filter((_, k) => k !== e.team)) }, 1.4); }
      if (e.type === 'pedrada' && s.torres[e.para].vivo) { const h = s.torres[e.para]; if (h.hp / h.max < 0.2) por('fio', t + 0.3, { ...T(e.para), p: vida(h) }, 1.5); else por('pedra', t + 0.05, T(e.para), 0.7, (1 - h.hp / h.max) * 6); }
      if (e.type === 'torrecai' && s.over === null) { por('cai', t, { ...T(e.team), a: NOME[e.por] }, 1); const V = s.torres.filter((h) => h.vivo); if (V.length === 2) por('dois', t + 3.4, { x: NOME[V[0].team], y: NOME[V[1].team] }, 3); }
      if (e.type === 'win') por('vence', t + 0.25, { a: NOME[e.team], A: GRITO[e.team], p: vida(s.torres[e.team]) }, 1);
    }
    if (s.over === null && s.t > 12 && t - passou > 5) { passou = t; const h = s.torres.find((h) => h.vivo && h.hp === h.max); if (h && !falouInteira && s.t > 28) { falouInteira = true; por('inteira', t, T(h.team), 6); } else if (n.n > n.m && n.n + n.m > 16) por('aperto', t, { ...n, a: NOME[O[0][1]], b: NOME[O[1][1]] }, 2); }
  }
  // escolhe pelo peso: cada fala precisa caber no silêncio entre as outras, atrasando no máximo a sua folga
  const E = []; let gasto = 0; for (const f of L.sort((a, b) => b.peso - a.peso || a.t - b.t)) {
    f.s = frase(f.tipo, f.d); const d = dura(f.s); if (gasto + f.s.length > limite) continue; let t = f.t; for (const o of E) if (t < o.t + dura(o.s) + 0.3 && t + d + 0.3 > o.t) t = o.t + dura(o.s) + 0.3; // empurra para depois de quem já está lá
    if (t - f.t > f.folga || E.some((o) => t < o.t + dura(o.s) + 0.25 && t + d + 0.25 > o.t)) continue; E.push({ ...f, t }); gasto += f.s.length; E.sort((a, b) => a.t - b.t);
  }
  return E.map(({ t, s, tipo }) => ({ t: +t.toFixed(2), s, tipo }));
}
