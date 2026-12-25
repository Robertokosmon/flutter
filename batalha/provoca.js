// Antes da luta: os heróis aparecem nos cantos, se provocam e gritam. Tempos em segundos desde o começo do vídeo.
// lugares: [lado (1 esquerda, -1 direita), base do retrato, altura da fala]. dura: quanto isso atrasa a luta.
const DOIS = [[1, 882, 800], [-1, 1186, 1010]];
export const ABERTURA = {
  arena: { dura: 3.6, heroi: [0.9, 1.35, 1.8, 2.25], some: 3, grito: [3.05], lugares: [[1, 680, 575], [-1, 930, 825], [1, 1180, 1075], [-1, 1430, 1325]] },
  demonios: { dura: 3.9, heroi: [0.9, 1.35, 1.8, 2.25], some: 3, grito: [3], roar: [3.4], lugares: [[1, 680, 575], [-1, 930, 825], [1, 1180, 1075], [-1, 1430, 1325]] }, // os demônios respondem ao grito
  masmorra: { dura: 3.5, heroi: [1, 1.85], some: 2.9, grito: [2.95], lugares: DOIS },
  guerra: { dura: 2.7, heroi: [1.2, 2.9], some: 4.75, grito: [2, 3.7], lugares: DOIS }, // aqui cada tropa grita na sua vez
};
export const FRASES = { // {r} vira a cor de quem fala em seguida (ou do rival)
  arena: [
    ['Hoje eu venço!', 'Nem em sonho!', 'Três? Fácil!', 'Falem menos!'], ['A coroa é minha!', 'É minha!', 'Ninguém me segura!', 'Quero ver!'], ['Quem vem primeiro?', 'Eu!', 'Não, eu!', 'Venham todos!'],
    ['Só um sai vivo!', 'Serei eu!', 'Coitado!', 'Adeus, amigos!'], ['Cuidado comigo!', 'Com você?', 'Que medo!', 'Chega de papo!'], ['Vou pegar todos!', 'Pega nada!', 'Já ganhei!', 'Já perdeu!'],
    ['Sem piedade!', 'Sem medo!', 'Sem perdão!', 'Sem chance!'], ['Corram, covardes!', 'Corre você!', 'Daqui não saio!', 'Nem eu!'], ['Esse chão é meu!', 'Era seu!', 'Agora é meu!', 'Vem tirar!'], ['O {r} cai primeiro!', 'Cai nada!', 'Cai sim!', 'Caem todos!'],
  ],
  demonios: [
    ['Voltem pro inferno!', 'Eu mando 50!', 'Eu mando mais!', 'Podem vir!'], ['São só 100?', 'Dá 25 para cada!', 'Deixa que eu mato!', 'Quem mata mais?'], ['Daqui não passam!', 'Nenhum passa!', 'Eu seguro o meio!', 'Eu mato mais!'],
    ['Que bichos feios!', 'Parecem com você!', 'Foco, {r}!', 'Lá vêm eles!'], ['Quem tem medo?', 'Eu não!', 'Medo têm eles!', 'Então prova!'], ['A coroa é minha!', 'Só se matar mais!', 'Fica olhando!', 'Falem menos!'],
    ['Escudos em pé!', 'Lâminas prontas!', 'Sem recuar!', 'Até o último!'], ['Hoje eu mato 30!', 'Eu mato 40!', 'Eu mato todos!', 'Quero ver!'], ['Pelo reino!', 'Pela glória!', 'Pela minha cor!', 'Por mim mesmo!'], ['Conta comigo, {r}!', 'Eu trabalho só!', 'Não me atrapalhem!', 'Atacar!'],
  ],
  masmorra: [
    ['Esse chefão é meu!', 'Só por cima de mim!'], ['Come poeira, {r}!', 'Quem come é você!'], ['Eu mato mais!', 'Duvido, {r}!'], ['Fica atrás de mim!', 'Eu vou é na frente!'], ['Conta os meus golpes!', 'Eu conto os mortos!'],
    ['Demônio é fácil!', 'Então me acompanha!'], ['Está com medo, {r}?', 'Medo tem o chefão!'], ['São 5 salas, {r}!', 'Eu limpo as 5!'], ['O chefão vale 5!', 'Vai valer para mim!'], ['Tenta me alcançar!', 'Já estou na frente!'],
  ],
  guerra: [
    ['Hoje o {r} cai!', 'Vem tentar, {r}!'], ['Isso é um exército?', 'É o seu pesadelo!'], ['Ninguém passa por nós!', 'Passamos por cima!'], ['Volta pra casa, {r}!', 'Só depois de vencer!'],
    ['Corre enquanto dá!', 'Quem corre é o {r}!'], ['Sem piedade, guerreiros!', 'Sem medo, guerreiros!'], ['Esse chão é nosso!', 'Então vem buscar!'], ['Vai ter sangue, {r}!', 'Só se for o de vocês!'],
    ['Eu quero a sua coroa!', 'Vem pegar, {r}!'], ['Último aviso, {r}!', 'Seu último erro!'], ['Escudos para a frente!', 'Quebrem esses escudos!'], ['Vai doer, {r}!', 'Vai doer é em você!'],
    ['Quero todos no chão!', 'De pé até o fim!'], ['Vocês são só 100?', 'Só preciso de 10!'],
  ],
};
const COR = ['Vermelho', 'Azul', 'Verde', 'Amarelo'];
export function provocar(sim, modo, seed) { // a frase sai do número da luta, sem mexer no sorteio: o resultado não muda
  sim.abre = ABERTURA[modo]; const F = FRASES[modo]; sim.fala = (Math.imul(seed, 2654435761) >>> 16) % F.length;
  sim.falantes = sim.dupla ?? (modo === 'demonios' ? [0, 2, 1, 3].map((k) => sim.lugar.indexOf(k)) : null) ?? ((w) => [...w.slice(0, 2).sort((a, b) => a.x - b.x), ...w.slice(2).sort((a, b) => a.x - b.x)].map((o) => o.team))([...sim.warriors].sort((a, b) => a.y - b.y)); // na arena, cada um fala do lado em que nasceu
  sim.falas = F[sim.fala].map((f, i) => f.replace('{r}', COR[sim.falantes[(i + 1) % sim.falantes.length]])); return sim;
}
export function avisar(sim, fps) { for (const type of ['heroi', 'grito', 'roar']) sim.abre[type]?.forEach((t, lado) => { if (sim.frame === Math.round(t * fps)) sim.emit(type, type === 'roar' ? { x: 540, y: 470 } : { lado, team: sim.falantes[lado], x: sim.abre.lugares[lado][0] > 0 ? 280 : 800, y: lado ? 1290 : 590 }); }); }
