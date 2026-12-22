import { WORLD } from "./sim/config";
import type { SimEvent } from "./sim/types";

const FILES = import.meta.glob<string>("./assets/audio/*.mp3", { eager: true, query: "?inline", import: "default" });

/** Para cada efeito: variações, volume e intervalo mínimo (s) para não virar ruído com muita tropa. */
const EFFECTS = {
  swing: { names: ["swing1", "swing2"], volume: 0.25, gap: 0.09 },
  hit: { names: ["hit1", "hit2", "hit3", "wood1", "wood2"], volume: 0.5, gap: 0.06 },
  spin: { names: ["spin"], volume: 0.65, gap: 0.18 },
  death: { names: ["death1", "death2"], volume: 0.55, gap: 0.12 },
  step: { names: ["step1", "step2"], volume: 0.18, gap: 0.16 },
  click: { names: ["click"], volume: 0.5, gap: 0.03 },
  start: { names: ["start"], volume: 0.6, gap: 0 },
  victory: { names: ["victory"], volume: 0.8, gap: 0 },
} as const;

type Effect = keyof typeof EFFECTS;
const MUSIC_VOLUME = 0.3;

function bytes(dataUrl: string): ArrayBuffer {
  // decodificado à mão porque a página hospedada bloqueia fetch() de data:
  const binary = atob(dataUrl.slice(dataUrl.indexOf(",") + 1));
  return Uint8Array.from(binary, (c) => c.charCodeAt(0)).buffer;
}

export class Sound {
  musicOn = true;
  effectsOn = true;
  private context: AudioContext | null = null;
  private buffers = new Map<string, AudioBuffer>();
  private music: GainNode | null = null;
  private musicWanted = false;
  private lastPlayed = new Map<Effect, number>();

  /** Só pode ser chamado a partir de um toque ou clique (regra dos navegadores). */
  unlock(): void {
    if (this.context) {
      void this.context.resume();
      return;
    }
    const context = new AudioContext();
    this.context = context;
    void Promise.all(
      Object.entries(FILES).map(async ([path, url]) => {
        const name = path.slice(path.lastIndexOf("/") + 1, -4);
        this.buffers.set(name, await context.decodeAudioData(bytes(url)));
        if (name === "music") this.startMusic();
        if (name === "start" && this.musicWanted) this.play("start");
      }),
    ).catch((error) => console.warn("Sem som:", error));
  }

  private startMusic(): void {
    const context = this.context!;
    const buffer = this.buffers.get("music")!;
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    // pula o silêncio que o MP3 acrescenta nas pontas, para o loop não falhar
    const data = buffer.getChannelData(0);
    let first = 0;
    let last = data.length - 1;
    while (first < last && Math.abs(data[first]) < 0.002) first++;
    while (last > first && Math.abs(data[last]) < 0.002) last--;
    source.loopStart = first / buffer.sampleRate;
    source.loopEnd = (last + 1) / buffer.sampleRate;
    this.music = context.createGain();
    this.music.gain.value = 0;
    source.connect(this.music).connect(context.destination);
    source.start(0, source.loopStart);
    this.setMusic(this.musicWanted);
  }

  setMusic(wanted: boolean): void {
    this.musicWanted = wanted;
    if (!this.music || !this.context) return;
    this.music.gain.setTargetAtTime(wanted && this.musicOn ? MUSIC_VOLUME : 0, this.context.currentTime, 0.25);
  }

  toggleMusic(): void {
    this.musicOn = !this.musicOn;
    this.setMusic(this.musicWanted);
  }

  play(effect: Effect, x: number = WORLD.width / 2): void {
    const context = this.context;
    if (!context || !this.effectsOn || document.hidden) return;
    const { names, volume, gap } = EFFECTS[effect];
    const now = context.currentTime;
    if (now - (this.lastPlayed.get(effect) ?? -1) < gap) return;
    const buffer = this.buffers.get(names[Math.floor(Math.random() * names.length)]);
    if (!buffer) return;
    this.lastPlayed.set(effect, now);
    const source = context.createBufferSource();
    source.buffer = buffer;
    if (effect !== "start" && effect !== "victory") source.playbackRate.value = 0.9 + Math.random() * 0.2;
    const gain = context.createGain();
    gain.gain.value = volume;
    const pan = context.createStereoPanner();
    pan.pan.value = ((x / WORLD.width) * 2 - 1) * 0.6;
    source.connect(gain).connect(pan).connect(context.destination);
    source.start();
  }

  playEvents(events: readonly SimEvent[]): void {
    for (const e of events) this.play(e.type, e.x);
  }

  suspendWhenHidden(): void {
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) void this.context?.suspend();
      else void this.context?.resume();
    });
  }
}
