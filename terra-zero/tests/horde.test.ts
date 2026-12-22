import assert from "node:assert/strict";
import { test } from "node:test";
import { Horde, HORDE } from "../src/sim/horde";

test("1 milhão de soldados individuais, cada um na sua célula", () => {
  const war = new Horde(1);
  const cells = new Uint16Array(HORDE.columns * HORDE.rows);
  const occupied = () => {
    war.snapshot(cells);
    let n = 0;
    for (const c of cells) if (c) n++;
    return n;
  };
  assert.equal(occupied(), 1_000_000);
  const start = performance.now();
  while (war.winner === null && war.tick < 30_000) {
    war.step();
    if (war.tick % 500 === 0) console.log(`passo ${war.tick}: ${war.alive} em combate ${war.fighting}`);
  }
  console.log(`fim no passo ${war.tick}, ${((performance.now() - start) / war.tick).toFixed(1)} ms por passo, restantes ${war.alive}`);
  assert.equal(occupied(), war.alive[0] + war.alive[1]);
  assert.notEqual(war.winner, null);
});

test("mesma semente produz a mesma guerra, e nenhum lado sempre vence", () => {
  const run = (seed: number) => {
    const war = new Horde(seed, 3000);
    while (war.winner === null && war.tick < 20_000) war.step();
    return `${war.tick}:${war.winner}:${war.alive}`;
  };
  assert.equal(run(5), run(5));
  const winners = new Set(Array.from({ length: 12 }, (_, i) => run(i + 1).split(":")[1]));
  assert.ok(winners.has("0") && winners.has("1"), [...winners].join());
});
