import "pixi.js/unsafe-eval";
import { Application, Container } from "pixi.js";
import { Sound } from "./audio";
import { createInspector } from "./inspector";
import { buildArena } from "./render/arena";
import { loadAtlas } from "./render/atlas";
import { Camera } from "./render/camera";
import { UnitViews } from "./render/unitViews";
import { BattleSim } from "./sim/battle";
import { HordeView, MAP } from "./render/hordeView";
import { TICK, WORLD } from "./sim/config";
import { HORDE } from "./sim/horde";
import { War } from "./warController";

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

async function main(): Promise<void> {
  const stage = $("stage");
  const app = new Application();
  await app.init({
    resizeTo: stage,
    background: "#6b5c4a",
    antialias: false,
    autoDensity: true,
    resolution: Math.min(devicePixelRatio, 2),
    preference: "webgl",
  });
  stage.prepend(app.canvas);

  const world = new Container();
  const ground = new Container();
  const shadows = new Container();
  const actors = new Container({ sortableChildren: true });
  const bars = new Container();
  world.addChild(ground, shadows, actors, bars);
  app.stage.addChild(world);
  await buildArena(ground, actors);

  const textures = await loadAtlas();
  const views = new UnitViews(textures, shadows, actors, bars);
  const camera = new Camera(world, app.canvas);

  const hordeView = await HordeView.create(textures);
  hordeView.root.visible = false;
  app.stage.addChild(hordeView.root);
  let war: War | null = null;
  const sound = new Sound();
  sound.suspendWhenHidden();
  const startButton = $<HTMLButtonElement>("start");
  const size = $<HTMLSelectElement>("size");
  let sim!: BattleSim;
  let prev = new Float32Array(0);
  let running = false;
  let speed = 1;
  let accumulator = 0;

  const savePositions = () => {
    sim.units.forEach((u, i) => {
      prev[i * 2] = u.x;
      prev[i * 2 + 1] = u.y;
    });
  };

  function reset(): void {
    const seed = (Math.random() * 2 ** 32) >>> 0;
    const wasWar = war !== null;
    war?.dispose();
    war = size.value === "war" ? new War(seed, onWarUpdate) : null;
    // no modo guerra a arena fica vazia e parada
    sim = new BattleSim({ seed, perSide: war ? 0 : Number(size.value) });
    world.visible = !war;
    hordeView.root.visible = !!war;
    $("front").hidden = !war;
    if (war) {
      // o retrato anterior não pode ficar na tela enquanto a nova tropa é montada
      hordeView.update(war.cells);
      camera.setMap(hordeView.root, MAP.width, MAP.height, 2.2);
      // começa na mesma distância da batalha da praça, de frente para a linha de combate
      camera.focus(MAP.width / 2, MAP.height / 2, Math.max(0.42, Math.min(0.6, stage.clientWidth / 2400)));
    }
    else if (wasWar) camera.setMap(world, WORLD.width, WORLD.height, 2.2);
    prev = new Float32Array(sim.units.length * 2);
    savePositions();
    running = false;
    sound.setMusic(false);
    accumulator = 0;
    $("result").hidden = true;
    startButton.textContent = "Iniciar batalha";
    startButton.disabled = !!war;
    if (war) startButton.textContent = "Reunindo 1 milhão…";
    updateHud();
  }

  function onWarUpdate(): void {
    hordeView.update(war!.cells);
    if (war!.tick === 0) {
      startButton.textContent = "Iniciar batalha";
      startButton.disabled = false;
    }
  }

  function updateHud(): void {
    const [blue, red] = (war ?? sim).alive;
    $("blue").textContent = blue.toLocaleString("pt-BR");
    $("red").textContent = red.toLocaleString("pt-BR");
    $("balance").style.width = `${(blue / Math.max(1, blue + red)) * 100}%`;
  }

  function showResult(): void {
    const names = ["A facção Azul venceu!", "A facção Vermelha venceu!"];
    const { winner } = war ?? sim;
    $("result-text").textContent = winner === "draw" ? "Empate!" : names[winner as number];
    $("result").dataset.winner = String(winner);
    $("result").hidden = false;
    startButton.textContent = "Batalha encerrada";
    startButton.disabled = true;
    sound.setMusic(false);
    sound.play("victory");
  }

  startButton.onclick = () => {
    sound.unlock();
    const first = (war ?? sim).tick === 0;
    running = !running;
    sound.setMusic(running);
    if (running && first) sound.play("start");
    startButton.textContent = running ? "Pausar" : "Continuar";
  };
  $("restart").onclick = reset;
  $("again").onclick = reset;
  size.onchange = reset;
  $("zoom-in").onclick = () => camera.zoomAt(1.3);
  $("zoom-out").onclick = () => camera.zoomAt(1 / 1.3);
  $("zoom-fit").onclick = () => camera.fit();
  const speedButtons = [...document.querySelectorAll<HTMLButtonElement>("[data-speed]")];
  for (const button of speedButtons) {
    button.onclick = () => {
      speed = Number(button.dataset.speed);
      for (const b of speedButtons) b.setAttribute("aria-pressed", String(b === button));
    };
  }
  const toggle = (id: string, label: string, on: boolean) => {
    $(id).textContent = `${label}: ${on ? "sim" : "não"}`;
    $(id).setAttribute("aria-pressed", String(on));
  };
  $("music").onclick = () => {
    sound.unlock();
    sound.toggleMusic();
    toggle("music", "Música", sound.musicOn);
  };
  $("effects").onclick = () => {
    sound.unlock();
    sound.effectsOn = !sound.effectsOn;
    toggle("effects", "Efeitos", sound.effectsOn);
  };
  document.querySelector("footer")!.addEventListener("click", () => sound.play("click"));
  const inspector = $("inspector");
  createInspector(inspector);
  $("frames").onclick = () => (inspector.hidden = false);
  $("close-frames").onclick = () => (inspector.hidden = true);

  // leva a câmera ao combate (ou à vanguarda) mais próximo do centro do mapa
  $("front").onclick = () => {
    if (!war) return;
    const { columns, rows, cell } = HORDE;
    let best = -1;
    let bestScore = Infinity;
    for (let i = 0; i < war.cells.length; i++) {
      const c = war.cells[i];
      if (!c) continue;
      const fighting = ((c >> 2) & 7) === 2;
      const score = Math.abs((i % columns) - columns / 2) + Math.abs(((i / columns) | 0) - rows / 2) / 4 + (fighting ? 0 : 10_000);
      if (score < bestScore) {
        best = i;
        bestScore = score;
      }
    }
    if (best >= 0) camera.focus(((best % columns) + 0.5) * cell, (((best / columns) | 0) + 0.5) * cell, 0.55);
  };

  reset();
  camera.fit();

  let announced: object | null = null;
  let heard = 0;
  app.ticker.add(({ deltaMS }) => {
    const dt = Math.min(deltaMS / 1000, 0.1);
    camera.update(dt);
    if (running && war) {
      war.advance(dt * speed);
    } else if (running) {
      // Depois da vitória a simulação segue um instante para os derrotados sumirem.
      accumulator += dt * speed;
      while (accumulator >= TICK) {
        savePositions();
        sim.step();
        sound.playEvents(sim.events);
        // passos da tropa em marcha
        if (sim.tick % 9 === 0) {
          const walker = sim.units.find((u) => u.action === "walk");
          if (walker) sound.play("step", walker.x);
        }
        accumulator -= TICK;
      }
    }
    if (running) {
      updateHud();
      const current = war ?? sim;
      if (current.winner !== null && announced !== current) {
        announced = current;
        showResult();
      }
    }
    if (war) {
      const events = hordeView.draw(war.cells, running ? war.alpha : 0, camera.rect(), war.tick !== heard);
      heard = war.tick;
      // no máximo alguns de cada tipo por passo; o áudio já limita a repetição
      sound.playEvents(events.sort(() => Math.random() - 0.5).slice(0, 12));
    }
    else views.sync(sim.units, prev, running ? accumulator / TICK : 1);
    $("fps").textContent = `${Math.round(app.ticker.FPS)} fps`;
  });
}

main().catch((error) => {
  console.error(error);
  $("result-text").textContent = `Não foi possível iniciar o jogo: ${error.message}`;
  $("again").hidden = true;
  $("result").hidden = false;
});
