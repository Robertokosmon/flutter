import "pixi.js/unsafe-eval";
import { Application, Container } from "pixi.js";
import { Sound } from "./audio";
import { createInspector } from "./inspector";
import { buildArena } from "./render/arena";
import { loadAtlas } from "./render/atlas";
import { Camera } from "./render/camera";
import { UnitViews } from "./render/unitViews";
import { BattleSim } from "./sim/battle";
import { TICK } from "./sim/config";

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

  const views = new UnitViews(await loadAtlas(), shadows, actors, bars);
  const camera = new Camera(world, app.canvas);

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
    sim = new BattleSim({ seed: (Math.random() * 2 ** 32) >>> 0, perSide: Number(size.value) });
    prev = new Float32Array(sim.units.length * 2);
    savePositions();
    running = false;
    sound.setMusic(false);
    accumulator = 0;
    $("result").hidden = true;
    startButton.textContent = "Iniciar batalha";
    startButton.disabled = false;
    updateHud();
  }

  function updateHud(): void {
    const [blue, red] = sim.alive;
    $("blue").textContent = String(blue);
    $("red").textContent = String(red);
    $("balance").style.width = `${(blue / Math.max(1, blue + red)) * 100}%`;
  }

  function showResult(): void {
    const names = ["A facção Azul venceu!", "A facção Vermelha venceu!"];
    $("result-text").textContent = sim.winner === "draw" ? "Empate!" : names[sim.winner as number];
    $("result").dataset.winner = String(sim.winner);
    $("result").hidden = false;
    startButton.textContent = "Batalha encerrada";
    startButton.disabled = true;
    sound.setMusic(false);
    sound.play("victory");
  }

  startButton.onclick = () => {
    sound.unlock();
    const first = sim.tick === 0;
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

  reset();
  camera.fit();

  let announced: BattleSim | null = null;
  app.ticker.add(({ deltaMS }) => {
    const dt = Math.min(deltaMS / 1000, 0.1);
    camera.update(dt);
    if (running) {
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
      updateHud();
      if (sim.winner !== null && announced !== sim) {
        announced = sim;
        showResult();
      }
    }
    views.sync(sim.units, prev, running ? accumulator / TICK : 1);
    $("fps").textContent = `${Math.round(app.ticker.FPS)} fps`;
  });
}

main().catch((error) => {
  console.error(error);
  $("result-text").textContent = `Não foi possível iniciar o jogo: ${error.message}`;
  $("again").hidden = true;
  $("result").hidden = false;
});
