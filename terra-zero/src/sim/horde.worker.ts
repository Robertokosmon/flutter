/** Roda a guerra fora da thread da tela. */
import { Horde } from "./horde";

export type ToWorker = { type: "new"; seed: number; buffer: ArrayBuffer } | { type: "step"; buffer: ArrayBuffer };

export interface FromWorker {
  buffer: ArrayBuffer;
  tick: number;
  alive: [number, number];
  winner: 0 | 1 | "draw" | null;
  fighting: number;
}

let horde: Horde | null = null;

onmessage = ({ data }: MessageEvent<ToWorker>) => {
  if (data.type === "new") horde = new Horde(data.seed);
  else horde?.step();
  if (!horde) return;
  horde.snapshot(new Uint32Array(data.buffer));
  const reply: FromWorker = { buffer: data.buffer, tick: horde.tick, alive: horde.alive, winner: horde.winner, fighting: horde.fighting };
  postMessage(reply, { transfer: [data.buffer] });
};
