import assert from "node:assert/strict";
import { test } from "node:test";
import { decode, Horde, HORDE } from "../src/sim/horde";

test("1 milhão de soldados individuais, cada um na sua célula", () => {
  const war = new Horde(1);
  const cells = new Uint32Array(HORDE.columns * HORDE.rows);
  const living = () => {
    war.snapshot(cells);
    let n = 0;
    for (const c of cells) if (c && decode(c).action !== 4) n++;
    return n;
  };
  assert.equal(living(), 1_000_000);
  const start = performance.now();
  while (war.tick < 600) war.step();
  console.log(`${((performance.now() - start) / 600).toFixed(1)} ms por passo; após 60 s restam ${war.alive}, ${war.fighting} golpeando`);
  assert.equal(living(), war.alive[0] + war.alive[1]);
  assert.ok(war.alive[0] < 500_000 && war.alive[1] < 500_000);
});

test("guerra menor termina, é reproduzível e não favorece um lado", () => {
  const run = (seed: number) => {
    const war = new Horde(seed, 1500);
    while (war.winner === null && war.tick < 30_000) war.step();
    assert.notEqual(war.winner, null, `semente ${seed} travou: ${war.alive}`);
    return `${war.tick}:${war.winner}:${war.alive}`;
  };
  assert.equal(run(5), run(5));
  const winners = new Set(Array.from({ length: 10 }, (_, i) => run(i + 1).split(":")[1]));
  assert.ok(winners.has("0") && winners.has("1"), [...winners].join());
});
