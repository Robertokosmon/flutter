// Antes da luta: os heróis aparecem nos cantos, se provocam e gritam. Tempos em segundos desde o começo do vídeo.
// lugares: [lado (1 esquerda, -1 direita), base do retrato, altura da fala]. dura: quanto isso atrasa a luta.
import { W, DEITADO } from './sim.js';
const DOIS = [[1, 882, 800], [-1, 1186, 1010]];
const LARGO = { 2: [[1, 880, 700], [-1, 880, 830]], 4: [[1, 640, 490], [-1, 640, 600], [1, 980, 830], [-1, 980, 940]] }; // no vídeo deitado, um time de cada lado
export const ABERTURA = {
  arena: { dura: 4.6, heroi: [0.9, 1.35, 1.8, 2.25], some: 4, grito: [4.05], lugares: [[1, 680, 575], [-1, 930, 825], [1, 1180, 1075], [-1, 1430, 1325]] },
  demonios: { dura: 4.9, heroi: [0.9, 1.35, 1.8, 2.25], some: 4, grito: [4], roar: [4.4], lugares: [[1, 680, 575], [-1, 930, 825], [1, 1180, 1075], [-1, 1430, 1325]] }, // os demônios respondem ao grito
  torneio: { dura: 4.6, heroi: [0.9, 1.35, 1.8, 2.25], some: 4, grito: [4.05], lugares: [[1, 680, 575], [-1, 930, 825], [1, 1180, 1075], [-1, 1430, 1325]] },
  duplas: { dura: 4.6, heroi: [0.9, 1.35, 1.8, 2.25], some: 4, grito: [4.05], lugares: [[1, 680, 575], [-1, 930, 825], [1, 1180, 1075], [-1, 1430, 1325]] },
  torres: { dura: 4.6, heroi: [0.9, 1.35, 1.8, 2.25], some: 4, grito: [4.05], lugares: [[1, 680, 575], [-1, 930, 825], [1, 1180, 1075], [-1, 1430, 1325]] },
  campo: { dura: 4.6, heroi: [0.9, 1.35, 1.8, 2.25], some: 4, grito: [4.05], lugares: [[1, 680, 575], [-1, 930, 825], [1, 1180, 1075], [-1, 1430, 1325]] },
  pontes: { dura: 4.5, heroi: [1, 1.85], some: 3.9, grito: [3.95], lugares: DOIS },
  magos: { dura: 4.5, heroi: [1, 1.85], some: 3.9, grito: [3.95], lugares: DOIS },
  masmorra: { dura: 4.5, heroi: [1, 1.85], some: 3.9, grito: [3.95], lugares: DOIS },
  guerra: { dura: 3.7, heroi: [1.2, 2.9], some: 5.75, grito: [2, 3.7], lugares: DOIS }, // aqui cada tropa grita na sua vez
};
export const FRASES = { // {r} vira a cor de quem fala em seguida (ou do rival)
  arena: [
    ['Hoje eu venço!', 'Nem em sonho!', 'Três? Fácil!', 'Falem menos!'], ['A coroa é minha!', 'É minha!', 'Ninguém me segura!', 'Quero ver!'], ['Quem vem primeiro?', 'Eu!', 'Não, eu!', 'Venham todos!'],
    ['Só um sai vivo!', 'Serei eu!', 'Coitado!', 'Adeus, amigos!'], ['Cuidado comigo!', 'Com você?', 'Que medo!', 'Chega de papo!'], ['Vou pegar todos!', 'Pega nada!', 'Já ganhei!', 'Já perdeu!'],
    ['Sem piedade!', 'Sem medo!', 'Sem perdão!', 'Sem chance!'], ['Corram, covardes!', 'Corre você!', 'Daqui não saio!', 'Nem eu!'], ['Esse chão é meu!', 'Era seu!', 'Agora é meu!', 'Vem tirar!'], ['O {r} cai primeiro!', 'Cai nada!', 'Cai sim!', 'Caem todos!'],
  ],
  torneio: [
    ['Eu pego o Negro!', 'Passa por mim antes!', 'E por mim também!', 'A vaga é minha!'], ['São 3 vitórias!', 'Eu conto as minhas!', 'Conta as derrotas!', 'Quem é o primeiro?'], ['Um de cada vez!', 'Pode ser você?', 'Eu começo!', 'E eu termino!'], ['O campeão chegou!', 'Obrigado, sou eu!', 'Fala baixo, {r}!', 'Fala na luta!'],
    ['Só 1 vai à final!', 'Já estou lá!', 'Vai é assistir!', 'Guardem o lugar!'], ['Venço os três!', 'Perde dos três!', 'Perde de mim!', 'Vamos à luta!'], ['Tabela? Sou o 1º!', 'De baixo pra cima!', 'Boa, {r}!', 'Riam depois!'], ['Essa espada vence!', 'Essa? Enferrujada!', 'A minha é nova!', 'Falem menos!'],
  ],
  demonios: [
    ['Voltem pro inferno!', 'Eu mando 50!', 'Eu mando mais!', 'Podem vir!'], ['São só 100?', 'Dá 25 para cada!', 'Deixa que eu mato!', 'Quem mata mais?'], ['Daqui não passam!', 'Nenhum passa!', 'Eu seguro o meio!', 'Eu mato mais!'],
    ['Que bichos feios!', 'Parecem com você!', 'Foco, {r}!', 'Lá vêm eles!'], ['Quem tem medo?', 'Eu não!', 'Medo têm eles!', 'Então prova!'], ['A coroa é minha!', 'Só se matar mais!', 'Fica olhando!', 'Falem menos!'],
    ['Escudos em pé!', 'Lâminas prontas!', 'Sem recuar!', 'Até o último!'], ['Hoje eu mato 30!', 'Eu mato 40!', 'Eu mato todos!', 'Quero ver!'], ['Pelo reino!', 'Pela glória!', 'Pela minha cor!', 'Por mim mesmo!'], ['Conta comigo, {r}!', 'Eu trabalho só!', 'Não me atrapalhem!', 'Atacar!'],
  ],
  duplas: [ // fala um de cada dupla, alternando; {r} é sempre a cor de fora
    ['Dois contra dois!', 'Dois contra nada!', 'Ninguém nos separa!', 'Eu separo!'], ['Hoje o {r} cai!', 'Vem tentar, {r}!', 'Eu pego o da frente!', 'Pega nada!'], ['Somos irmãos!', 'E nós somos fortes!', 'Juntos até o fim!', 'O fim está perto!'], ['Cobre o meu lado!', 'Cobre a sua cova!', 'Deixa comigo!', 'Venham os dois!'],
    ['Escolhe o seu, irmão!', 'Eu escolho os dois!', 'Fico com o da coroa!', 'Fica no chão!'], ['Um por todos!', 'E tchau para vocês!', 'Todos por um!', 'Que bonitinho!'], ['Vai sobrar pra vocês!', 'Vai nada!', 'Já ganhamos!', 'Já perderam!'], ['Esse chão é nosso!', 'Era de vocês!', 'Agora é meu!', 'Vem tirar!'],
  ],
  torres: [
    ['Minha torre não cai!', 'A minha é maior!', 'Maior é o tombo!', 'Vou derrubar as 3!'], ['Bela torre, {r}!', 'Tira o olho!', 'Vai virar entulho!', 'A sua primeiro!'], ['Abram os portões!', 'Fechem os portões!', 'Tarde demais!', 'Lá vou eu!'], ['Daqui eu vejo tudo!', 'Vê a derrota?', 'Vejo a sua!', 'Eu vejo ouro!'],
    ['Tropa, em fila!', 'De 3 em 3!', 'A minha é melhor!', 'Quero ver!'], ['Quem cai primeiro?', 'O {r}!', 'Cai nada!', 'Caem os três!'], ['Trouxe a escada?', 'Trouxe o machado!', 'Trouxe fogo!', 'Trouxe pena!'], ['Essa torre é minha!', 'Por enquanto!', 'Já era!', 'Silêncio, tropa!'],
  ],
  campo: [
    ['O círculo é meu!', 'Cabe a minha tropa!', 'E a minha também!', 'Vai ficar apertado!'], ['A catapulta é minha!', 'Só se eu deixar!', 'Já escolhi o alvo!', 'Tomara que erre!'], ['Quem manda no meio?', 'Eu mando!', 'Eu também!', 'Vamos ver, então!'],
    ['Ninguém me empurra!', 'Quer apostar?', 'Eu empurro os dois!', 'Venham, venham!'], ['Cuidado com a pedra!', 'Pedra em quem?', 'Na sua torre, {r}!', 'Na minha não!'], ['Trouxe quantos?', 'Mais que você!', 'Eu trouxe todos!', 'Vai voltar sozinho!'],
    ['Entrou, não sai mais!', 'Saio só vencendo!', 'Vai sair voando!', 'Quero ver, {r}!'], ['Sem flecha, sem magia!', 'Só no braço!', 'Do jeito que eu gosto!', 'Então vem, {r}!'],
  ],
  pontes: [
    ['Essa ponte é minha!', 'Então vem buscar!'], ['Sua torre cai hoje!', 'A sua cai primeiro!'], ['Trouxe barco, {r}?', 'Vou pela ponte mesmo!'], ['Ninguém atravessa!', 'Já estou do seu lado!'], ['Guardas, atenção!', 'Tropa, derruba tudo!'],
    ['Sabe nadar, {r}?', 'Sei derrubar torre!'], ['Qual ponte, {r}?', 'Vou pelas duas!'], ['Daqui não passa!', 'Passo e ainda volto!'], ['Belo castelo, {r}!', 'Olha de longe!'], ['Só tem duas pontes!', 'Só preciso de uma!'],
  ],
  magos: [
    ['Esse campo é meu!', 'Vou pintar tudo!'], ['Cadê o coelho, {r}?', 'Você vai virar um!'], ['Sinta o meu poder!', 'Só senti cócega!'], ['Seu cajado é de feira!', 'E a sua barba é falsa!'], ['Vou te apagar, {r}!', 'Traz um balde!'], ['Mil anos de magia!', 'E ainda erra o alvo!'], ['Ajoelha, {r}!', 'Só para rir de você!'], ['Abracadabra, {r}!', 'Decorou só essa?'],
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
export function provocar(sim, modo, seed, vez = 0) { // vez: o round, para nenhum repetir a provocação de outro
  // a frase sai do número da luta, sem mexer no sorteio: o resultado não muda
  sim.abre = ABERTURA[modo]; if (DEITADO) sim.abre = { ...sim.abre, lugares: LARGO[sim.abre.lugares.length] }; const F = FRASES[modo]; sim.fala = (Math.imul(seed, 2654435761) >>> 16) % F.length; sim.fala = (sim.fala + vez) % F.length;
  sim.falantes = sim.cores ? [0, 2, 1, 3] : sim.dupla ?? (modo === 'demonios' ? [0, 2, 1, 3].map((k) => sim.lugar.indexOf(k)) : null) ?? ((w) => [...w.slice(0, 2).sort((a, b) => a.x - b.x), ...w.slice(2).sort((a, b) => a.x - b.x)].map((o) => o.team))([...(sim.torres ?? sim.warriors.slice(0, 4))].sort((a, b) => a.y - b.y)); // na arena, cada um fala do lado em que nasceu
  sim.falas = F[sim.fala].map((f, i) => f.replace('{r}', ((t) => COR[sim.cores?.[t] ?? t])(sim.falantes[(i + 1) % sim.falantes.length]))); return sim;
}
export function avisar(sim, fps) { for (const type of ['heroi', 'grito', 'roar']) sim.abre[type]?.forEach((t, lado) => { if (sim.frame === Math.round(t * fps)) sim.emit(type, type === 'roar' ? { x: W / 2, y: 470 } : { lado, team: sim.falantes[lado], x: sim.abre.lugares[lado][0] > 0 ? 280 : W - 280, y: DEITADO ? 675 : lado ? 1290 : 590 }); }); }
