# Chromus War (vídeos de batalha medieval, em pé e deitados)

Página para assistir e gravar batalhas: quatro guerreiros lutam até sobrar um, e cada um tem um escudeiro que busca a bandeira (vida) e os itens. O vídeo sai em MP4 com som, gerado no próprio navegador: 1080x1920 com uma luta, ou 1920x1080 com uma melhor de 3 ou de 5 rounds entre as mesmas duas cores.

Para rodar no computador, sirva a pasta (`npx serve .`) e abra no Chrome. Abrir o `index.html` direto não funciona, por causa dos módulos.

- `sim.js`: regras da luta. Vida, dano, tempos e velocidades ficam em `RULES`.
- `demonios.js`: a base dos modos com demônios (Contra demônios e Roguelike): os três bichos (`TIPOS`), como andam, saltam e batem (`CAOS`), e a regra de que ninguém morre: quem apanha fica tonto (`TONTO`). O desenho de cada momento sai de `jeito()` em `draw.js`: cada demônio tem uma folha de 12 poses (`fera-q1` a `fera-q12` em `arte.js`, e o mesmo para `gargula` e `espectro`); sem os desenhos carregados, inclina e estica o boneco simples.
- `ondas.js`: o modo Contra demônios. Três ondas (`ONDAS.levas`), um guerreiro contra um demônio de cada vez, com muita vida (`ONDAS.vida`). Combo de três golpes, esquiva, contra-ataque, salto, medição de forças e o golpe final de cada cor (`FINAIS`). São 13 demônios, então nunca empata.
- `duelo.js`: o desenho das ondas: letreiros, câmera, cortes no ar, rastros, vida do demônio e o placar do fim.
- `masmorra.js`: roguelike de duas cores, em que ninguém morre e ganha quem matar mais. Salas em `SALAS`, melhorias em `MELHORIAS`, força delas em `PODER`.
- `guerra.js`: 100 contra 100, sempre com a mesma formação espelhada. Classes em `CLASSES`, formações em `FORMACOES`. Os bonecos ficam em `exercito.js`.
- `duplas.js`: dupla contra dupla da mesma cor, com as regras do todos contra todos. Quem perde o parceiro ganha o que está em `VINGANCA`.
- `magos.js`: mago contra mago. O chão começa sem dono, cada magia pinta um pedaço e ganha quem dominar mais quando não sobrar chão livre. Força e ritmo das magias em `MAGIA`; o desenho fica em `magia.js`.
- `capas.mjs`: refaz as capas dos tipos de luta e os retratos dos heróis (`cenario/modo-*.webp`, `cenario/heroi-*.webp`) com os desenhos do jogo. Rode de novo se o visual mudar.
- `torres.js`: guerra de torres. Uma torre em cada canto solta soldados sorteados, de 3 em 3; torre no chão, cor fora. É só exército contra exército, sem herói nem especial (vale também para o mapa grande). Ritmo e força em `TORRE`, soldados em `TROPA`; o desenho fica em `castelo.js`.
- `campo.js` e `mapa.js`: o modo "Torres: mapa grande", num mapa maior que a tela, mostrado por uma câmera. Cada torre tem um caminho só, até o círculo do centro. Só espada e escudo, e só se luta dentro do círculo: a cor com mais gente lá domina a catapulta, a única coisa que derruba torre. Ajustes em `CAMPO`.
- `prontas.js`: lutas do mapa grande já simuladas e aprovadas, para a página não esperar. Mudou uma regra desse modo, rode `node prontas.mjs` de novo.
- `contas.js`: seno, cosseno etc. feitos só com contas básicas, usados no mapa grande para a mesma semente dar a mesma luta em qualquer aparelho.
- `pontes.js`: batalha das pontes, de duas cores (em pé e deitada). Um rio com duas pontes; de cada lado, a torre principal e duas guardas. A principal só pode ser atacada depois que cai uma guarda. Quando ela cai, o herói pula de lá e luta sozinho (`PONTES.sozinho`); se derrubar a outra principal, a batalha termina num duelo de heróis. Ritmo, investidas, escolha do caminho e defesa em `PONTES`; o desenho fica em `travessia.js`.
- `monstros.js`: desenho do espectro, da gárgula e da fera.
- `torneio.js` e `justa.js`: o torneio (só em pé). Seis duelos, um de cada par de cores; o primeiro da tabela enfrenta o Cavaleiro Negro. Tempos e força em `TORNEIO` e `VILAO`; a chance de ele vencer no sorteio livre fica em `SORTE`, no `luta.js`. Os escudeiros entram com os seus guerreiros: buscam itens e podem se jogar na frente do golpe fatal (`salva`); as armas podem travar (`trava`); na metade da vida do Cavaleiro Negro, os quatro escudeiros ajudam o campeão. Cada duelo dura de 35 a 55 segundos (`duelo`) e o vídeo, de 5 a 6 minutos. `justa.js` desenha a cerca, os cartazes, a tabela, o Cavaleiro Negro e a câmera que se aproxima nos grandes momentos.
- `draw.js`: desenho dos guerreiros, da arena e dos efeitos.
- `arte.js` e `cenario/arte.webp`: os desenhos feitos no ChatGPT (guerreiros, Cavaleiro Negro, escudeiros, soldados, magos, demônios, torres, catapulta, princesas, baú e itens), recortados numa folha só, com o ponto de apoio e o tamanho de cada peça. Falta uma peça na lista `FOLHA`? Vale o desenho em código.
- `cenario/pedra.webp`: o chão da arena (imagem feita no ChatGPT e clareada, com a pedra comum em 1/`CLARO` do `draw.js`). Cada cor tinge a mesma imagem; no vídeo em pé ela vira de lado. Sem o arquivo, aparecem as lajes simples.
- `provoca.js`: antes da luta, os heróis se provocam nos cantos e gritam. Tempos em `ABERTURA`, frases em `FRASES`. A luta fica parada nesse tempo, então o resultado não muda.
- `som.js`: efeitos a partir dos eventos (os gravados de `musica/efeitos`; se o arquivo não carregar, os sintetizados), e a trilha montada do tamanho exato de cada luta (o primeiro choque e a vitória caem no compasso).
- `especial.js` e `brasoes.js`: o golpe especial (quanto cada ação enche a barra e a força do golpe ficam em `ESPECIAL`) e os símbolos de cada cor, no escudo e no golpe.
- `papo.js`: os balõezinhos durante a luta (frases em `FALAS` e `PARES`; tamanho em `BALAO`, no `draw.js`); não mudam o resultado. As frases do campeão no fim ("Já era para você!", "Eu ganhei!") ficam em `RECADO` e `GLORIA`, com os tempos em `CORADO`.
- `festa.js`: o fim da luta, com as moedas, o baú e o beijo da princesa, uma para cada campeão vivo nas duplas (tempos em `FESTA`). A plateia joga rosas a partir do beijo (`jogar`).
- Tocar numa música na página escolhe e já toca uma amostra dela (`amostra`, em `som.js`); tocar de novo para.
- `musica/`: as seis músicas, os gritos e os efeitos. `efeitos.py` corta, equaliza e junta num arquivo só os sons gerados no ElevenLabs. `compor.py` tem os instrumentos, a mesa de som e a primeira; `temas.py` tem as outras cinco e grava tudo. Para somar uma, é só descrever em `TEMAS` e pôr o nome em `MUSICAS` (`som.js`). Origem e licenças em `musica/LICENCAS.md`.
- O nome do jogo aparece na plaquinha do muro de baixo, no cartão do primeiro round (deitado) e na tela do campeão (`marca` e `placa`, em `draw.js`).
- `serie.js` e `placar.js`: o vídeo deitado. `sortearSerie` escolhe os rounds e quando a série acaba (as chances de 2 a 0, 3 a 1 etc. ficam em `PERDEDOR`), `Filme` toca tudo em sequência, `CARTAO` tem o tempo dos cartões e `placar.js` desenha os cartões e os rounds vencidos. O tamanho do quadro e da arena muda em `formato()`, no `sim.js`. Em `app.js`, `TETO` e `LIMITE` controlam o tamanho do arquivo, porque o aplicativo do Claude no Android não salva mais de 200 MB: se o aparelho gerar bytes demais, a gravação recomeça mais leve sozinha. O deitado começa em 30 quadros por segundo.
- `narra.js` e `narrador.js` (teste, só no mapa grande): o narrador. `narra.js` simula a luta e escolhe as falas (frases em `FRASES`, importância em `PESO`), só com o que aconteceu. `narrador.js` pede as vozes ao ElevenLabs pela conta de quem está usando a página, mistura e troca o som do vídeo já gravado, sem mexer na imagem. O que foi pago fica guardado no aparelho, por luta.
- `destino.js`: para onde vão os vídeos. O Google Drive usa o conector do Claude (o Google só aceita uns 7 MB por arquivo, por isso o vídeo vai até 720p; ver `LEVE`). A pasta do computador só funciona com a página instalada como aplicativo do Claude, sem limite de tamanho. O link da pasta de quem usa fica em `minha-pasta.json` (`{ "link", "nome" }`), que não vai para o repositório. A leva de 3, 5 ou 10 vídeos está em `gravar`, no `app.js`.
- `luta.js`: sorteio e nota das lutas. `app.js`: a tela e a gravação.
- `node buscar.mjs 2000 arena` (ou `demonios`, `masmorra`, `guerra`, `duplas`, `magos`, `torres`, `campo`, `pontes`, `torneio`): confere o equilíbrio entre as cores.
- `node abertura.test.mjs` e `node serie.test.mjs`: conferem as regras das lutas e das séries.
- `node testar-serie.mjs pasta`: testa a página com o vídeo deitado.
- `node --test narra.test.mjs` e `node testar-narra.mjs pasta`: o roteiro do narrador e a página com um ElevenLabs de mentira (precisa de ffmpeg e de Python com numpy).
- `node testar-leva.mjs pasta` (ou só `aparelho`, `drive` ou `pasta` no fim): vários vídeos de uma vez, com um Drive e um computador de mentira.
- `node testar.mjs pasta 30`: testa a página inteira, inclusive gravar e baixar (precisa de Playwright).

Mudar `RULES` muda o resultado de cada número de luta. `libs/` traz o Mediabunny (MPL 2.0) e o codificador AAC do FFmpeg (LGPL). Fonte: Germania One (OFL).
