# TERRA ZERO — primeiro protótipo de batalha

Estratégia territorial pós-apocalíptica: facção Azul (chifres) contra facção Vermelha (espinhos), numa praça abandonada inspirada em Campinas.

## Rodar

```bash
npm install
npm run dev      # desenvolvimento
npm run build    # gera dist/index.html, um arquivo único que abre com duplo clique
npm test         # testes da simulação
```

Controles: arrastar ou WASD/setas movem a câmera; roda do mouse ou pinça dão zoom.

## Estrutura

| Pasta | Conteúdo |
| --- | --- |
| `art/` | folhas de sprites originais |
| `tools/build_arena.py` | prepara o piso e os objetos da praça |
| `tools/build_audio.py` | converte os sons escolhidos para MP3 |
| `tools/build_atlas.py` | recorta os 32 frames, aplica as âncoras dos pés e gera o atlas |
| `src/sim/` | regras do combate, sem PixiJS; passo fixo de 30 Hz e aleatoriedade com semente |
| `src/render/` | sprites, animações, arena e câmera |
| `tests/` | término, reprodutibilidade e equilíbrio entre as facções |

## Guerra com 1 milhão de soldados

Na opção **Tropas > Guerra: 1 milhão**, cada um dos 1.000.000 de soldados é individual (`src/sim/horde.ts`) e segue as mesmas regras da batalha da praça: 100 de vida, golpe, golpe giratório, reação ao dano, queda e a mesma velocidade. De perto são desenhados com o mesmo código (`unitViews.ts`), com barra de vida, sobre o mesmo piso e com os mesmos objetos. De longe, cada soldado é um ponto. A simulação roda num Web Worker.

Diferenças que restam: os soldados andam de célula em célula, e o alcance é o das oito células vizinhas. Por causa da escala, a guerra inteira é longa: depois de 15 minutos em 1x ainda restam cerca de 290 mil de cada lado. O 4x fica limitado pelo tempo de cálculo de cada passo (cerca de 2x nos testes).

## Multiplayer no futuro

`src/sim/` pode rodar num servidor Node sem alterações. Uma partida é definida por `BattleSetup` (semente e tamanho). A recomendação é o servidor ser a autoridade e enviar o estado, porque cálculos de ponto flutuante podem divergir entre máquinas. Comandos do jogador ainda não existem.

## Problemas conhecidos nas folhas de sprites

1. **Caminhada:** não há passos alternados; os quadros 1 e 3 mostram a mesma perna à frente. O código acrescenta um balanço para disfarçar.
2. **Giro vermelho:** o quadro 3 não é uma visão de costas, ao contrário do azul. O jogo usa a pose de costas da linha de rotação no lugar.
3. **Direções:** caminhada e ataque só existem voltados para a direita. A esquerda é espelhada, o que troca a mão do bastão e do escudo.
4. **Para cima e para baixo:** não há ciclo de caminhada de costas; é usada uma pose parada com balanço.
5. **Dano e derrota:** não há frames próprios; são feitos com cor, achatamento, inclinação e desaparecimento.
6. **Altura:** o recorte vermelho é cerca de 9% mais alto e foi reduzido para igualar.

O piso tem 1536x1024 pixels e é ampliado para o mapa de 2400x1600, então perde um pouco de nitidez no zoom máximo.

## Créditos de áudio

Todos sob CC0 (domínio público), sem exigência de crédito.

| Uso | Origem | Obtido em |
| --- | --- | --- |
| Golpes, quedas, passos | Kenney, Impact Sounds | github.com/mge372585-png/kenney-audio-packs |
| Clique | Kenney, Interface Sounds | github.com/mge372585-png/kenney-audio-packs |
| Movimento do bastão | Kenney, RPG Audio | github.com/Boyquotes/kenney-rpg-audio-for-godot |
| Vinhetas de início e vitória | Kenney, Music Jingles | github.com/Boyquotes/kenney-music-jingles-for-godot |
| Música | HydroGene, "16-bit Battle Theme I" (opengameart.org/content/16-bit-battle-theme-i) | github.com/zuujis-cc0/opengameart-music |

Os repositórios do GitHub são cópias feitas por terceiros. Antes de um lançamento comercial, confirme as licenças em kenney.nl e opengameart.org.
