import HordeWorker from "./sim/horde.worker?worker&inline";
import { HORDE } from "./sim/horde";
import type { FromWorker, ToWorker } from "./sim/horde.worker";

/** Conversa com o worker: pede um passo por vez e guarda o último retrato recebido. */
export class War {
  cells = new Uint16Array(HORDE.columns * HORDE.rows);
  ready = false;
  tick = 0;
  alive: [number, number] = [HORDE.perSide, HORDE.perSide];
  winner: FromWorker["winner"] = null;
  fighting = 0;
  /** quando chegou o último retrato e quanto durou o intervalo anterior (ms) */
  private arrived = 0;
  private interval = HORDE.tick * 1000;
  private pending = true;
  private spare = new ArrayBuffer(this.cells.byteLength);
  private worker = new HordeWorker();
  private accumulator = 0;

  constructor(seed: number, private onUpdate: () => void) {
    this.worker.onmessage = ({ data }: MessageEvent<FromWorker>) => this.receive(data);
    this.worker.onerror = (e) => console.error("Erro na simulação:", e.message);
    this.send({ type: "new", seed, buffer: new ArrayBuffer(this.cells.byteLength) });
  }

  private send(message: ToWorker): void {
    this.worker.postMessage(message, [message.buffer]);
  }

  private receive(data: FromWorker): void {
    const previous = this.cells.buffer as ArrayBuffer;
    this.cells = new Uint16Array(data.buffer);
    this.spare = previous;
    const now = performance.now();
    if (this.tick > 0) this.interval = Math.min(500, now - this.arrived);
    this.arrived = now;
    this.tick = data.tick;
    this.alive = data.alive;
    this.winner = data.winner;
    this.fighting = data.fighting;
    this.ready = true;
    this.pending = false;
    this.onUpdate();
  }

  /** `dt` em segundos já multiplicado pela velocidade. */
  advance(dt: number): void {
    this.accumulator = Math.min(this.accumulator + dt, HORDE.tick);
    if (this.pending || this.accumulator < HORDE.tick) return;
    this.accumulator = 0;
    this.pending = true;
    this.send({ type: "step", buffer: this.spare });
  }

  /** quanto do passo atual já passou na tela (0 a 1) */
  get alpha(): number {
    return Math.min(1, (performance.now() - this.arrived) / this.interval);
  }

  dispose(): void {
    this.worker.terminate();
  }
}
