# Batalha medieval (vídeos verticais)

Quatro guerreiros lutam até sobrar um. Cada um tem um escudeiro que busca a bandeira (vida) e os itens. Gera MP4 1080x1920 a 60 fps com som.

```
node buscar.mjs 2000            # simula lutas e lista as mais emocionantes
node render.mjs 1211 luta.mp4   # renderiza a luta de número (seed) 1211
```

Precisa de Node 22+, Playwright com Chromium, ffmpeg e Python 3 com numpy.

- `sim.js`: regras da luta. Vida, dano, tempos e velocidades ficam em `RULES`.
- `draw.js`: visual. Os bonecos são provisórios (`body`, `weapon`, `shield`, `squireDraw`).
- `audio.py`: trilha e efeitos, sintetizados a partir dos eventos da luta.

Mudar `RULES` muda o resultado de cada seed: rode `buscar.mjs` de novo. Fonte: Germania One (OFL).
