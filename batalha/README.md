# Batalha medieval (vídeos verticais)

Página para assistir e gravar batalhas: quatro guerreiros lutam até sobrar um, e cada um tem um escudeiro que busca a bandeira (vida) e os itens. O vídeo sai em MP4 1080x1920 com som, gerado no próprio navegador.

Para rodar no computador, sirva a pasta (`npx serve .`) e abra no Chrome. Abrir o `index.html` direto não funciona, por causa dos módulos.

- `sim.js`: regras da luta. Vida, dano, tempos e velocidades ficam em `RULES`.
- `demonios.js`: modo em que os guerreiros defendem o rodapé e ganha quem matar mais demônios. A horda tem tamanho fixo (`CAOS.total`) e a luta acaba no último. Dificuldade em `CAOS`, `TIPOS` (especialidade de cada demônio) e `FERAS` (posição delas na fila).
- `masmorra.js`: roguelike de duas cores, em que ninguém morre e ganha quem matar mais. Salas em `SALAS`, melhorias em `MELHORIAS`, força delas em `PODER`.
- `guerra.js`: 100 contra 100, sempre com a mesma formação espelhada. Classes em `CLASSES`, formações em `FORMACOES`. Os bonecos ficam em `exercito.js`.
- `duplas.js`: dupla contra dupla da mesma cor, com as regras do todos contra todos. Quem perde o parceiro ganha o que está em `VINGANCA`.
- `magos.js`: mago contra mago. O chão começa sem dono, cada magia pinta um pedaço e ganha quem dominar mais quando não sobrar chão livre. Força e ritmo das magias em `MAGIA`; o desenho fica em `magia.js`.
- `monstros.js`: desenho do espectro, da gárgula e da fera.
- `draw.js`: desenho dos guerreiros, da arena e dos efeitos.
- `provoca.js`: antes da luta, os heróis se provocam nos cantos e gritam. Tempos em `ABERTURA`, frases em `FRASES`. A luta fica parada nesse tempo, então o resultado não muda.
- `som.js`: efeitos a partir dos eventos (os gravados de `musica/efeitos`; se o arquivo não carregar, os sintetizados), e a trilha montada do tamanho exato de cada luta (o primeiro choque e a vitória caem no compasso).
- `especial.js` e `brasoes.js`: o golpe especial (quanto cada ação enche a barra e a força do golpe ficam em `ESPECIAL`) e os símbolos de cada cor, no escudo e no golpe.
- `papo.js`: os balõezinhos durante a luta (frases em `FALAS` e `PARES`; tamanho em `BALAO`, no `draw.js`); não mudam o resultado.
- `festa.js`: o fim da luta, com as moedas, o baú e o beijo da princesa, uma para cada campeão vivo nas duplas (tempos em `FESTA`).
- `musica/`: as seis músicas, os gritos e os efeitos. `efeitos.py` corta, equaliza e junta num arquivo só os sons gerados no ElevenLabs. `compor.py` tem os instrumentos, a mesa de som e a primeira; `temas.py` tem as outras cinco e grava tudo. Para somar uma, é só descrever em `TEMAS` e pôr o nome em `MUSICAS` (`som.js`). Origem e licenças em `musica/LICENCAS.md`.
- `luta.js`: sorteio e nota das lutas. `app.js`: a tela e a gravação.
- `node buscar.mjs 2000 arena` (ou `demonios`, `masmorra`, `guerra`, `duplas`, `magos`): confere o equilíbrio entre as cores.
- `node testar.mjs pasta 30`: testa a página inteira, inclusive gravar e baixar (precisa de Playwright).

Mudar `RULES` muda o resultado de cada número de luta. `libs/` traz o Mediabunny (MPL 2.0) e o codificador AAC do FFmpeg (LGPL). Fonte: Germania One (OFL).
